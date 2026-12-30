"""
Pago adelantado con el resto a plazos, para quien ya pagó (30/12/2026).

El caso: una alumna pagó 300 € y el closer se los cobró como SEÑAL. Una señal solo
guarda la plaza: ni entra en la escuela ni queda nada para cobrarle los 497 € que
faltan. El usuario: «una señal es algo diferente de la financiación con nosotros
con un pago adelantado».

- **Señal**: guarda la plaza. Sin acceso hasta pagarlo todo (reservas.py).
- **Pago adelantado**: paga una parte hoy, entra hoy y el resto se cobra solo cada
  mes. Desde cero es el plan de siempre con un primer pago más alto (plazos.py).

Esto es el paso de una a otro cuando el dinero ya se cobró como señal:

1. `financiar` (botón «Financiar lo que falta» en su ficha): lo pagado pasa a ser el
   pago 1 de un plan, se crea su matrícula y se le da de alta (cuenta y correo de
   crear la contraseña, como en cualquier pago). La reserva queda «financiada».
2. Falta su tarjeta: el pago de la señal no la guardó. `crear_enlace` da un enlace
   para guardarla. Mientras no lo haga, el plan sale en Pagos a plazos, «Falta su tarjeta».
3. `abrir`: caja de Stripe en modo suscripción que HOY no cobra nada. El primer cobro
   cae un mes después de lo que ya pagó (`primer_cobro`).
4. `enlazar` (aviso de Stripe, o `mirar_sesion` si se perdió): apunta la suscripción en
   el plan y le pone el calendario que la corta al último pago (`asegurar_final`).
   A partir de ahí es un plan como los demás.
"""

from __future__ import annotations

import asyncio
import json
import logging
from datetime import datetime, timezone
from typing import Any, Optional
from urllib.parse import quote

from fastapi import HTTPException
from sqlalchemy import update
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.enrollment import Enrollment
from src.db.plan_pagos import PlanPagos
from src.db.reservas import ReservaPlaza
from src.services.payments import plazos as Z
from src.services.payments.nombre import NOMBRE_FORMACION

logger = logging.getLogger(__name__)

#: El enlace vale hasta después del primer cobro.
DIAS_ENLACE = 40
#: El pago adelantado es siempre de 400 € (`PLAZOS_PANEL`): desde este día, un closer no
#: financia una señal más pequeña. Las cobradas antes siguen valiendo tal cual.
ADELANTO_FIJO_DESDE = "2026-12-31"
#: Si el mes ya casi ha pasado, el primer cobro se va a un mes desde hoy.
MARGEN_DIAS = 7


def _ts(iso: str) -> int:
    try:
        d = datetime.fromisoformat((iso or "").replace("Z", "+00:00"))
    except ValueError:
        return 0
    return int((d if d.tzinfo else d.replace(tzinfo=timezone.utc)).timestamp())


def primer_cobro(pagado_at: str, ahora: Optional[int] = None) -> str:
    """El día del primer cobro del resto: un mes después de lo que ya pagó. Si eso
    cae dentro de una semana (o ya pasó), un mes desde hoy. Pura."""
    ahora = int(ahora if ahora is not None else datetime.now(timezone.utc).timestamp())
    toca = Z.mas_meses(_ts(pagado_at) or ahora, 1)
    if toca < ahora + MARGEN_DIAS * 86400:
        toca = Z.mas_meses(ahora, 1)
    return Z._iso(toca)


async def financiar(reserva_id: int, meses: int, autor: str, es_admin: bool, db: AsyncSession) -> dict:
    """La señal pasa a ser un pago adelantado: acceso hoy y el resto en `meses` pagos."""
    from src.services.contactos.contactos import emails_que_pagaron
    from src.services.payments import payments as P
    from src.services.payments import reservas as R

    reserva = await R._reserva(reserva_id, db)
    pagado, total = int(reserva.pagado_cents or 0), int(reserva.total_cents or 0)
    if reserva.estado != "abierta" or pagado <= 0:
        raise HTTPException(status_code=409, detail="Esta reserva ya no está abierta o aún no ha pagado nada")
    if not es_admin and pagado < R.MINIMO_CLOSER_CENTS:
        raise HTTPException(
            status_code=400,
            detail=f"Con menos de {R.MINIMO_CLOSER_CENTS // 100} € pagados, pídeselo a un administrador",
        )
    adelanto = Z.PLAZOS_PANEL[2]
    if not es_admin and pagado < adelanto and str(reserva.created_at or "") >= ADELANTO_FIJO_DESDE:
        raise HTTPException(
            status_code=400,
            detail=(
                f"El pago adelantado es siempre de {adelanto // 100} €. Cóbrale antes {Z.euros_txt(adelanto - pagado)} más "
                "con «Enlace por lo que falta» y después financia el resto."
            ),
        )
    if Z.a_medida(total, int(meses or 0) + 1, pagado) is None:
        raise HTTPException(status_code=400, detail="El resto se puede repartir en 1 a 5 meses")
    email = (reserva.email or "").strip().lower()
    if email in await emails_que_pagaron(db):
        raise HTTPException(status_code=409, detail="Ya es alumno por otro pago: revisa sus pagos antes de financiar el resto")

    pagos = await R._pagos_de(int(reserva.id or 0), db)
    if any(p.estado == "pendiente" for p in pagos):
        # Un enlace viejo por lo que falta no puede cobrarse además de los plazos.
        P._usar_stripe()
        await R.cerrar_pendientes(reserva, db)
    pagado_at = max((str(p.paid_at or "") for p in pagos if p.estado == "pagado"), default="") or Z._ahora()

    # Dos clics a la vez: solo uno la convierte. Todo en la misma transacción.
    hecho = await db.execute(
        update(ReservaPlaza)
        .where(ReservaPlaza.id == reserva.id, ReservaPlaza.estado == "abierta")
        .values(estado="financiada", completada_at=Z._ahora(), updated_at=Z._ahora())
    )
    if not (hecho.rowcount or 0):
        await db.rollback()
        raise HTTPException(status_code=409, detail="Ya se ha hecho. Recarga la ficha")
    ahora = datetime.now().isoformat()
    matricula = Enrollment(
        email=email, first_name=reserva.first_name, last_name=reserva.last_name, phone=reserva.phone,
        status="paid", product=reserva.product or "formacion-a0-a1", amount_cents=pagado,
        currency=reserva.currency or "eur", paid_at=pagado_at, stripe_customer_id=reserva.stripe_customer_id,
        created_at=ahora, updated_at=ahora, utm_medium="reserva", recorrido="reserva",
    )
    db.add(matricula)
    await db.flush()
    plan = PlanPagos(
        email=email, first_name=reserva.first_name, last_name=reserva.last_name, phone=reserva.phone,
        product=reserva.product or "formacion-a0-a1", enrollment_id=matricula.id,
        stripe_customer_id=reserva.stripe_customer_id,
        stripe_subscription_id=f"{Z.SIN_TARJETA}{reserva.id}",
        cuotas=int(meses) + 1, cuota_cents=pagado, total_cents=total, primero_cents=pagado,
        cuotas_pagadas=1, pagado_cents=pagado, sub_desde=1,
        facturas=json.dumps({f"reserva:{reserva.id}": {"c": pagado, "f": pagado_at}}),
        currency=reserva.currency or "eur", proximo_cobro=primer_cobro(pagado_at),
        creado_por=(autor or "")[:120], created_at=Z._ahora(), updated_at=Z._ahora(),
    )
    db.add(plan)
    await db.execute(update(ReservaPlaza).where(ReservaPlaza.id == reserva.id).values(enrollment_id=matricula.id))
    await db.commit()
    await db.refresh(plan)
    await db.refresh(matricula)

    # El alta de siempre: cuenta, correo de crear la contraseña y etiqueta. El dinero
    # ya está apuntado: si algo de esto falla, se dice y se le da el enlace a mano.
    nombre = f"{reserva.first_name} {reserva.last_name}".strip()
    correo = False
    try:
        if await P._reclamar_matricula(matricula, db):
            alta = await P._provision_after_payment(email, nombre, db)
            correo = bool(alta.get("atendida_ahora"))
            if not correo:
                await P._soltar_matricula(matricula, db)
            elif alta.get("user_id") and alta.get("org_id"):
                from src.services.automations.engine import run_trigger

                await run_trigger(
                    "payment_completed", int(alta["org_id"]), int(alta["user_id"]), db,
                    extra={"importe": f"{pagado / 100:.2f} {(reserva.currency or 'eur').upper()}"},
                )
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo dar el alta tras financiar la reserva %s", reserva_id)
    await db.refresh(plan)
    await db.refresh(reserva)
    return {
        "plan": Z.resumen(plan), "correo": correo, **crear_enlace(plan),
        "reserva": R.resumen(reserva, await R._pagos_de(int(reserva.id or 0), db)),
    }


# ── su enlace para guardar la tarjeta ──────────────────────────────────────


def crear_enlace(plan: PlanPagos) -> dict:
    from config.config import get_learnhouse_config
    from src.services.payments.enlace import TIPO_RESTO, firmar
    from src.services.payments.payments import _academy_url

    token = firmar(
        {"pp": plan.id, "e": plan.email, "t": TIPO_RESTO},
        get_learnhouse_config().security_config.auth_jwt_secret_key, dias=DIAS_ENLACE,
    )
    return {"url": f"{_academy_url()}/api/v1/payments/resto/{token}", "dias": DIAS_ENLACE}


async def enlace_de(plan_id: int, db: AsyncSession) -> dict:
    plan = await Z._plan(plan_id, db)
    if not Z.sin_tarjeta(plan) or plan.estado not in Z.VIVOS or plan.cerrado:
        raise HTTPException(status_code=409, detail="Este plan no necesita enlace: los pagos ya se cobran solos o está cerrado")
    return crear_enlace(plan)


async def abrir(token: str, db: AsyncSession) -> str:
    """La persona abre su enlace: caja de Stripe para guardar cómo paga el resto.
    Hoy no se cobra nada. Devuelve la dirección de nuestra página de pago."""
    import stripe

    from config.config import get_learnhouse_config
    from src.services.payments import payments as P
    from src.services.payments.enlace import TIPO_RESTO, verificar

    datos = verificar(token, get_learnhouse_config().security_config.auth_jwt_secret_key)
    if not datos or datos.get("t") != TIPO_RESTO or not datos.get("pp"):
        raise HTTPException(status_code=410, detail="Este enlace ha caducado o no está completo")
    plan = (await db.execute(select(PlanPagos).where(PlanPagos.id == int(datos["pp"])))).scalars().first()
    if plan is None or plan.cerrado:
        raise HTTPException(status_code=410, detail="Este plan de pagos ya no está activo")
    if not Z.sin_tarjeta(plan) or plan.estado not in Z.VIVOS:
        raise HTTPException(status_code=409, detail="Ya tenemos guardado cómo pagas. No tienes que hacer nada más")

    P._usar_stripe()
    if await mirar_sesion(plan, db):
        raise HTTPException(status_code=409, detail="Ya tenemos guardado cómo pagas. No tienes que hacer nada más")
    matricula = (await db.execute(select(Enrollment).where(Enrollment.id == plan.enrollment_id))).scalars().first()
    # Abierto antes y sin terminar: ese intento se cierra, para no acabar con dos.
    if matricula is not None and matricula.stripe_session_id:
        await asyncio.to_thread(P._cerrar_sesion_anterior, matricula.stripe_session_id)

    nombre = f"{plan.first_name} {plan.last_name}".strip() or plan.email.split("@")[0]
    if not plan.stripe_customer_id:
        cliente = await asyncio.to_thread(
            stripe.Customer.create, email=plan.email, name=nombre, phone=plan.phone or None, metadata={"source": "plan-plazos"}
        )
        plan.stripe_customer_id = Z._id(cliente)
        db.add(plan)
        await db.commit()

    hechos = len(Z.leer_facturas(plan.facturas))
    quedan = Z.partes_de(plan)[hechos:]
    n, total = len(quedan), Z.total_del_plan(plan)
    try:
        precio = await asyncio.to_thread(Z.precio_plazos, quedan[0])
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        logger.exception("No se pudo preparar el precio del resto")
        raise HTTPException(status_code=502, detail=f"No se ha podido preparar el pago: {exc}")
    ahora = int(datetime.now(timezone.utc).timestamp())
    # La fecha ya pasó: el primer pago se cobra al guardar la tarjeta.
    ancla = _ts(plan.proximo_cobro)
    ancla = ancla if ancla > ahora + 3600 else 0
    dia = _dia(ancla)
    cuota = f"{quedan[0] / 100:.2f}".replace(".", ",").replace(",00", "")
    metadatos = {
        "product": plan.product or "formacion-a0-a1", "source": "plan-plazos", "plan": "resto",
        "resto_plan_id": str(plan.id), "hechos": str(hechos),
    }
    academy = P._academy_url()

    def base(como: str) -> dict:
        sub: dict[str, Any] = {
            "metadata": metadatos,
            "description": f"{NOMBRE_FORMACION} · {n} {'pago' if n == 1 else 'pagos'} (se acaba sola al último)",
        }
        if ancla and como == "ancla":
            sub.update(billing_cycle_anchor=ancla, proration_behavior="none")
        elif ancla:
            sub.update(trial_end=ancla)
        return dict(
            ui_mode="embedded_page", mode="subscription", line_items=[{"price": precio, "quantity": 1}],
            customer=plan.stripe_customer_id, payment_method_collection="always", allow_promotion_codes=False,
            return_url=f"{academy}/auth/bienvenido?resto={n}&cuota={quedan[0]}&dia={ancla or ''}",
            metadata=metadatos, subscription_data=sub,
            **({"custom_text": {"submit": {"message": f"Hoy no pagas nada. El primer pago, de {cuota} €, se cobra el {dia}."}}} if ancla else {}),
        )

    # Con iDEAL y Bancontact queda una domiciliación. Si Stripe no los admite, solo
    # tarjeta; y si no admite empezar otro día, lo mismo como periodo sin cobro.
    sesion, motivo = None, ""
    for como in ("ancla", "prueba") if ancla else ("ancla",):
        for metodos in (["card", "ideal", "bancontact"], ["card"]):
            try:
                sesion = await asyncio.to_thread(stripe.checkout.Session.create, payment_method_types=metodos, **base(como))
                break
            except Exception as exc:  # noqa: BLE001
                motivo = str(exc)[:300]
                logger.warning("El resto a plazos (%s, %s) no se pudo abrir", como, metodos, exc_info=True)
        if sesion is not None:
            break
    secreto = Z._v(sesion, "client_secret", "")
    if not secreto:
        raise HTTPException(status_code=502, detail=f"No se ha podido abrir el pago: {motivo or 'Stripe no contesta'}")
    if matricula is not None:
        matricula.stripe_session_id = Z._id(sesion)
        db.add(matricula)
        await db.commit()
    pk = P._stripe_publishable()
    return (
        f"{academy}/auth/matricula-formacion-nawar-a0-a1?cs={quote(secreto, safe='')}&pk={quote(pk, safe='')}"
        f"&amt={quedan[0]}&cur={plan.currency or 'eur'}&em={quote(plan.email, safe='')}&nm={quote(nombre, safe='')}"
        f"&ph={quote(plan.phone or '', safe='')}&resto={n}&tot={total}&prev={int(plan.pagado_cents or 0)}&dia={ancla or ''}"
    )


_MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()


def _dia(ts: int) -> str:
    from zoneinfo import ZoneInfo

    if not ts:
        return ""
    d = datetime.fromtimestamp(ts, tz=ZoneInfo("Europe/Amsterdam"))
    return f"{d.day} de {_MESES[d.month - 1]} de {d.year}"


# ── ha guardado su tarjeta ─────────────────────────────────────────────────


async def enlazar(obj: Any, db: AsyncSession) -> dict:
    """La sesión terminó: su suscripción pasa a ser la del plan. Repetirlo no cambia
    nada, y una segunda suscripción para el mismo plan se cancela."""
    import stripe

    meta = Z._v(obj, "metadata", {}) or {}
    plan = (await db.execute(select(PlanPagos).where(PlanPagos.id == int(Z._v(meta, "resto_plan_id", 0) or 0)))).scalars().first()
    sub_id = Z._id(Z._v(obj, "subscription"))
    if plan is None or not sub_id:
        logger.error("Resto a plazos sin plan o sin suscripción (%s)", Z._id(obj))
        return {"detail": "resto sin plan"}
    if not Z.sin_tarjeta(plan) and plan.stripe_subscription_id != sub_id:
        await asyncio.to_thread(stripe.Subscription.cancel, sub_id)
        logger.warning("Plan %s: segunda suscripción cancelada", plan.id)
        return {"detail": "ya tenía suscripción: la nueva se cancela"}
    if plan.cerrado:
        await asyncio.to_thread(stripe.Subscription.cancel, sub_id)
        return {"detail": "plan cerrado: la suscripción se cancela"}
    if Z.sin_tarjeta(plan):
        plan.stripe_subscription_id = sub_id
        plan.sub_desde = int(Z._v(meta, "hechos", 0) or 0) or 1
    cobrado = int(Z._v(obj, "amount_total", 0) or 0)
    if cobrado > 0 and Z._v(obj, "payment_status") == "paid":
        # La fecha ya había pasado: el primero del resto se ha cobrado ahora.
        plan.facturas = json.dumps(Z.anotar_cobro(Z.leer_facturas(plan.facturas), Z._id(Z._v(obj, "invoice")), cobrado, Z._ahora()))
        plan.estado = Z.estado_del_plan(pagadas=len(Z.leer_facturas(plan.facturas)), cuotas=plan.cuotas)
        plan.proximo_cobro = Z._iso(Z.mas_meses(_ts(Z._ahora()), 1)) if plan.estado in Z.VIVOS else ""
    await Z._guardar(plan, db)
    try:
        await asyncio.to_thread(Z.asegurar_final, plan)
        await Z._guardar(plan, db)
    except Exception:  # noqa: BLE001
        # La tarea diaria lo vuelve a intentar (`sincronizar`).
        logger.exception("No se pudo poner el calendario al plan %s", plan.id)
    return {"detail": "resto a plazos en marcha", "plan": plan.id}


async def mirar_sesion(plan: PlanPagos, db: AsyncSession) -> bool:
    """¿Terminó su última sesión aunque no llegara el aviso? Si sí, lo enlaza. Hay que
    haber llamado a `_usar_stripe()`. Nunca lanza."""
    import stripe

    try:
        matricula = (await db.execute(select(Enrollment).where(Enrollment.id == plan.enrollment_id))).scalars().first()
        sid = (getattr(matricula, "stripe_session_id", "") or "") if matricula is not None else ""
        if not sid.startswith("cs_"):
            return False
        sesion = await asyncio.to_thread(stripe.checkout.Session.retrieve, sid)
        if Z._v(sesion, "status") != "complete" or not Z._id(Z._v(sesion, "subscription")):
            return False
        await enlazar(sesion, db)
        return not Z.sin_tarjeta(plan)
    except Exception:  # noqa: BLE001
        logger.warning("No se pudo mirar la sesión del plan %s", plan.id, exc_info=True)
        return False
