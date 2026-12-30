"""
Plan de pagos propio: la formación en 3 pagos mensuales (14/10/2026).

Pedido del usuario: "un plan de pagos propio como backup, para los que no
conocen Klarna o en un momento no les funciona Klarna… con algo de riesgo pero
por un poco más de dinero, a 145 € 3 plazos… para el mismo producto y que dé
acceso también".

Cómo va
-------
1. El equipo crea en el panel un enlace de pago eligiendo «3 plazos» (la
   misma pieza de siempre, `Panel/EnlacePago.tsx`).
2. Al ABRIRLO, la escuela crea una sesión de pago de Stripe en modo
   SUSCRIPCIÓN, embebida en la caja de siempre: 145 € al mes, al mismo
   producto que la matrícula normal. El precio mensual se busca en Stripe por
   su `lookup_key` y, si aún no existe, se crea solo colgando del producto de
   `LEARNHOUSE_STRIPE_FORMACION_PRICE_ID`. No hay que tocar el panel de Stripe.
3. Con el PRIMER cobro llega `checkout.session.completed` y pasa lo de un pago
   normal (`_handle_checkout_session`): matrícula `paid`, cuenta, correo de
   crear contraseña, etiqueta del CRM. **El acceso se da desde el primer
   pago.** Además se apunta el plan (`PlanPagos`) y se le pone a la
   suscripción un CALENDARIO de Stripe (`SubscriptionSchedule`) que dura 3
   meses y la cancela al terminar: **la corta Stripe, no nosotros**.
4. Los cobros 2 y 3 los hace Stripe solo, con su factura NAWAR-XXXX cada uno.
   La escuela se entera por los avisos `invoice.paid` /
   `invoice.payment_failed` si están activados en el webhook de Stripe y, si
   no, por la tarea diaria (`sincronizar_planes`, desde `drip-diario`), que le
   pregunta a Stripe por cada plan vivo. Por eso los avisos son opcionales.
5. Si un cobro falla: Stripe lo reintenta (y le escribe a la persona si eso
   está activado en Stripe). La escuela marca el plan como «Cobro fallido» y
   manda UN correo a los administradores por factura. **No se quita el
   acceso solo**: lo decide el equipo.

3 o 4 pagos, a elegir por la persona (20/10/2026, "pago a 3 meses 497, y a 4
meses 540… que elijan desde la misma página si lo quieren en 3 o 4 plazos"):
`OPCIONES`. El enlace del equipo ya no lleva el número de pagos: al abrirlo,
la página de pago enseña las dos opciones y la sesión de Stripe se crea al
elegir (`/payments/pagar/{token}?cuotas=3|4`). 497 no se divide entre 3, así
que las cuotas son 165,67 · 165,67 · 165,66 (`reparto`): los céntimos que
sobran van en las primeras. Cada importe es su propio precio mensual en
Stripe, y el calendario lleva un tramo por importe (`tramos`): 2 meses a
165,67 y 1 a 165,66. Cuotas y total van en los metadatos de la sesión y en el
plan (`cuotas`, `total_cents`).

Los enlaces creados ANTES del 20/10 siguen como se mandaron: 3 pagos de 145 €
(435) o de 165,67 (497), el total firmado en el enlace (`pt`, `total_valido`).

A MEDIDA (22/10/2026, "en «Otro importe» poder poner 435 y que salga a
plazos"): el equipo fija el total y el número de pagos al crear el enlace
(`pv: 3`, con `pt` y `pn` firmados). La persona no elige nada: al abrirlo va
directa a la caja con esas cuotas. `a_medida` pone los límites (de 2 a 6
pagos, al menos 50 céntimos por cobro, que es el mínimo de Stripe, y como
mucho 3.000 € en total, para que una errata no cobre de más). El resto es
igual que los otros planes: el calendario corta al último pago.

Lo que cuida
------------
- Contar dos veces: cada cobro se apunta por el id de su factura
  (`PlanPagos.facturas`) y las cifras se recalculan de ahí.
- Cobrar una cuarta vez: además del calendario, si un plan llega a 3 pagos y
  la suscripción no tiene calendario, la tarea diaria le pone
  `cancel_at_period_end` (falta un mes entero para el siguiente cobro).
- Dos suscripciones a la vez: abrir el enlace con un plan ya en marcha, o
  siendo ya alumno, se rechaza; y como en la matrícula normal, la sesión
  anterior sin pagar se cierra.
- El registro de la tarea diaria sale en un repo PÚBLICO: solo números.
"""

from __future__ import annotations
import asyncio
from src.services.payments.nombre import NOMBRE_FORMACION, producto_al_dia
from src.services.email.utils import en_hilo

import calendar
import json
import logging
import os
from datetime import datetime, timedelta, timezone
from typing import Any, Optional
from urllib.parse import quote

from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlmodel import func, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.plan_pagos import PlanPagos

logger = logging.getLogger(__name__)

#: Estados en los que el plan aún tiene cobros por delante.
VIVOS = ("activo", "fallido")

NOMBRE_ESTADO = {
    "activo": "Al día",
    "fallido": "Cobro fallido",
    "completado": "Pagado entero",
    "cancelado": "Cancelado sin completar",
}


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat()


# ── condiciones ────────────────────────────────────────────────────────────


def cuotas() -> int:
    """Cuántos pagos. `LEARNHOUSE_PLAZOS_CUOTAS`, 3 de serie."""
    raw = (os.environ.get("LEARNHOUSE_PLAZOS_CUOTAS") or "").strip()
    return min(12, max(2, int(raw))) if raw.isdigit() else 3


def cuota_cents() -> int:
    """Lo que se cobra cada mes. `LEARNHOUSE_PLAZOS_CUOTA_CENTS`, 145 € de serie."""
    raw = (os.environ.get("LEARNHOUSE_PLAZOS_CUOTA_CENTS") or "").strip()
    return int(raw) if raw.isdigit() and int(raw) >= 50 else 14500


#: Lo que la persona elige en la página de pago: número de pagos → total
#: (20/10/2026). 4 × 135 € justos; 497 en 3, con los céntimos en las primeras.
OPCIONES: dict[int, int] = {3: 49700, 4: 54000}

#: Los plazos con nosotros: hoy 400 € y 3 pagos más, 797 € en total (pagos, total,
#: primer pago). ⚠️ El pago adelantado es SIEMPRE de 400 € («no a elegir», 30/12/2026):
#: solo un administrador puede poner otro (`adelanto_fijo`). Del 28 al 30/12 eran 300. El usuario: "la última opción
#: es financiar con nosotros… lo mejor es hacer el primer plazo un poco más alto".
#: Va como un plan a medida (`pv: 3`). Del 01/11 al 28/12 eran 3 de 230 € (690 €).
#: `OPCIONES` se queda para los enlaces de antes, que siguen ofreciendo 3 o 4.
PLAZOS_PANEL: tuple[int, int, int] = (4, 79700, 40000)

#: A medida: cuántos pagos se pueden poner y el total más alto, en céntimos.
CUOTAS_A_MEDIDA = range(2, 7)
TOTAL_A_MEDIDA_MAX = 300000


def a_medida(total: Any, n: Any, primero: Any = 0) -> Optional[tuple[int, ...]]:
    """(pagos, total) si el plan a medida vale, o (pagos, total, primer pago) si
    el primero es distinto; None si no vale. Función pura."""
    try:
        total, n, primero = int(total or 0), int(n or 0), int(primero or 0)
    except (TypeError, ValueError):
        return None
    if n not in CUOTAS_A_MEDIDA or total < 50 * n or total > TOTAL_A_MEDIDA_MAX:
        return None
    if primero:
        # Lo que quede tiene que dar para los demás pagos (Stripe: 0,50 € cada uno).
        if primero < 50 or total - primero < 50 * (n - 1):
            return None
        return n, total, primero
    return n, total


def euros_txt(cents: int) -> str:
    return f"{int(cents) / 100:.2f}".replace(".", ",").replace(",00", "") + " €"


def adelanto_fijo(primero: Any, es_admin: bool) -> None:
    """Un closer no elige cuánto se paga hoy: siempre el de `PLAZOS_PANEL`."""
    if not es_admin and int(primero or 0) != PLAZOS_PANEL[2]:
        raise HTTPException(
            status_code=400,
            detail=f"El pago adelantado es siempre de {PLAZOS_PANEL[2] // 100} €. Recarga la página y vuelve a crear el enlace.",
        )


#: El otro total que se podía elegir al crear el enlace (19/10). Solo para los
#: enlaces de antes del 20/10, que siguen cobrando lo que decían.
TOTAL_ALTO_CENTS = 49700


def condiciones_de(n: int, total: int, primero: int = 0) -> dict:
    lista = reparto(total, n, primero)
    return {"cuotas": n, "cuota_cents": lista[0], "ultima_cents": lista[-1], "total_cents": total, "moneda": "eur", "pagos": lista}


def opciones() -> list[dict]:
    """Las opciones de la página de pago, de menos a más pagos."""
    return [condiciones_de(n, total) for n, total in sorted(OPCIONES.items())]


def totales() -> list[int]:
    """Enlaces de antes del 20/10: el de serie (cuotas × cuota) y 497 €."""
    return sorted({cuotas() * cuota_cents(), TOTAL_ALTO_CENTS})


def total_valido(total: Any = None) -> int:
    """Enlaces de antes del 20/10: el total pedido si es uno de los de
    entonces; si no (o sin pedir), el de serie. Así un enlace con un total raro
    no cobra lo que no se ofreció."""
    try:
        pedido = int(total or 0)
    except (TypeError, ValueError):
        pedido = 0
    return pedido if pedido in totales() else cuotas() * cuota_cents()


def reparto(total_cents: int, n: int, primero: int = 0) -> list[int]:
    """Las cuotas de un total: iguales si se divide; si no, los céntimos que
    sobran van en las primeras (497 € en 3 → 16567, 16567, 16566). Con `primero`,
    ese es el primer pago y lo demás se reparte igual entre los otros."""
    n = max(1, int(n or 1))
    if primero and n > 1 and 0 < int(primero) < int(total_cents or 0):
        return [int(primero)] + reparto(int(total_cents) - int(primero), n - 1)
    base, resto = divmod(max(0, int(total_cents or 0)), n)
    return [base + 1] * resto + [base] * (n - resto)


def tramos(lista: list[int]) -> list[tuple[int, int]]:
    """Las cuotas seguidas iguales, juntas: (importe, meses). Un tramo por
    precio en el calendario de Stripe."""
    salida: list[tuple[int, int]] = []
    for c in lista:
        if salida and salida[-1][0] == c:
            salida[-1] = (c, salida[-1][1] + 1)
        else:
            salida.append((c, 1))
    return salida


def condiciones(total_cents: Any = None) -> dict:
    """Enlaces de antes del 20/10 (3 pagos y su total)."""
    return condiciones_de(cuotas(), total_valido(total_cents))


def total_del_plan(plan: PlanPagos) -> int:
    """El total de un plan; los de antes del 19/10 no lo guardaban."""
    return int(plan.total_cents or 0) or int(plan.cuotas or 0) * int(plan.cuota_cents or 0)


def partes_de(plan: PlanPagos) -> list[int]:
    """Lo que cuesta cada pago de un plan, en orden."""
    return reparto(total_del_plan(plan), int(plan.cuotas or 0), int(getattr(plan, "primero_cents", 0) or 0)) or [
        int(plan.cuota_cents or 0)
    ]


# ── lectura de objetos de Stripe (dict del webhook o StripeObject) ─────────


def _v(obj: Any, clave: str, defecto: Any = None) -> Any:
    if obj is None:
        return defecto
    if isinstance(obj, dict):
        return obj.get(clave, defecto)
    try:
        valor = obj[clave]
    except Exception:  # noqa: BLE001
        valor = getattr(obj, clave, defecto)
    return defecto if valor is None else valor


def _id(obj: Any) -> str:
    """Un campo de Stripe que puede venir como id o como objeto expandido."""
    if isinstance(obj, str):
        return obj
    return str(_v(obj, "id", "") or "")


def _lista(obj: Any) -> list:
    datos = _v(obj, "data", None)
    return list(datos) if datos else []


def suscripcion_de_factura(inv: Any) -> str:
    """La suscripción de una factura. Desde la versión de la API de 2025 vive en
    `parent.subscription_details`; antes, en `subscription`. El webhook manda
    la forma de la versión con la que se creó, así que se miran las dos."""
    directa = _id(_v(inv, "subscription"))
    if directa:
        return directa
    detalles = _v(_v(inv, "parent"), "subscription_details")
    return _id(_v(detalles, "subscription"))


def cobrado_de(inv: Any) -> int:
    """Lo cobrado de una factura pagada. Una factura marcada «pagada fuera de
    Stripe» (transferencia, Tikkie…: `paid_out_of_band`) trae `amount_paid` a
    0: entonces cuenta su importe."""
    cobrado = int(_v(inv, "amount_paid", 0) or 0)
    if cobrado <= 0 and _v(inv, "status", "") == "paid" and _v(inv, "paid_out_of_band", False):
        cobrado = int(_v(inv, "total", 0) or _v(inv, "amount_due", 0) or 0)
    return cobrado


def _cobro_en_camino(inv: Any) -> bool:
    """¿Tiene esta factura un cobro «en camino» (una domiciliación SEPA que
    tarda días)? Mira los pagos de la factura: con la API de 2025 en adelante
    van en `payments`; antes, en `payment_intent`. Nunca lanza."""
    import stripe

    ids: list[str] = []
    viejo = _id(_v(inv, "payment_intent"))
    if viejo:
        ids.append(viejo)
    try:
        completa = stripe.Invoice.retrieve(_id(inv), expand=["payments"])
        for pago in _lista(_v(completa, "payments")):
            pid = _id(_v(_v(pago, "payment"), "payment_intent"))
            if pid:
                ids.append(pid)
    except Exception:  # noqa: BLE001
        logger.info("No se pudieron leer los pagos de la factura %s", _id(inv))
    for pid in dict.fromkeys(ids):
        try:
            if _v(stripe.PaymentIntent.retrieve(pid), "status", "") == "processing":
                return True
        except Exception:  # noqa: BLE001
            continue
    return False


# ── lógica pura (con test) ─────────────────────────────────────────────────


def leer_facturas(texto: str) -> dict:
    try:
        datos = json.loads(texto or "{}")
    except (TypeError, ValueError):
        return {}
    return datos if isinstance(datos, dict) else {}


def anotar_cobro(facturas: dict, factura_id: str, cents: int, fecha: str) -> dict:
    """Apunta un cobro por el id de su factura. Repetirlo no cambia nada."""
    if not factura_id or int(cents or 0) <= 0:
        return facturas
    nuevas = dict(facturas)
    if factura_id not in nuevas:
        nuevas[factura_id] = {"c": int(cents), "f": fecha or _ahora()}
    return nuevas


def cifras(facturas: dict) -> tuple[int, int]:
    """(pagos hechos, céntimos pagados)."""
    return len(facturas), sum(int((x or {}).get("c") or 0) for x in facturas.values())


def estado_del_plan(*, pagadas: int, cuotas: int, estado_stripe: str = "", fallida: bool = False) -> str:
    if pagadas >= cuotas:
        return "completado"
    if estado_stripe in ("canceled", "incomplete_expired"):
        return "cancelado"
    if fallida or estado_stripe in ("past_due", "unpaid"):
        return "fallido"
    return "activo"


def _fecha_corta(ts: Any) -> str:
    try:
        return datetime.fromtimestamp(int(ts), tz=timezone.utc).strftime("%d/%m/%Y")
    except (TypeError, ValueError, OverflowError, OSError):
        return ""


def mas_meses(ts: int, n: int) -> int:
    """El mismo día y hora, `n` meses después; si ese mes no llega (31), su último
    día. Igual que cuenta los meses Stripe."""
    d = datetime.fromtimestamp(int(ts), tz=timezone.utc)
    y, m = divmod(d.month - 1 + n, 12)
    y, m = d.year + y, m + 1
    return int(d.replace(year=y, month=m, day=min(d.day, calendar.monthrange(y, m)[1])).timestamp())


#: Un plan con el pago adelantado ya cobrado y sin tarjeta todavía: en lugar de la
#: suscripción lleva «pendiente:<reserva>» (la columna es única). 30/12/2026,
#: pago_adelantado.py.
SIN_TARJETA = "pendiente:"


def sin_tarjeta(plan: PlanPagos) -> bool:
    return (plan.stripe_subscription_id or "").startswith(SIN_TARJETA)


def _iso(ts: Any) -> str:
    try:
        return datetime.fromtimestamp(int(ts), tz=timezone.utc).isoformat()
    except (TypeError, ValueError, OverflowError, OSError):
        return ""


def _primer_intento(inv: Any) -> str:
    """Cuándo se intentó cobrar esa factura por primera vez: Stripe la cobra al
    emitirla (`finalized_at`); si no viene, cuando se creó."""
    return _iso(_v(_v(inv, "status_transitions"), "finalized_at")) or _iso(_v(inv, "created")) or _ahora()


def texto_fallo(numero: int, total: int, cents: int, siguiente_intento: Any) -> str:
    euros = f"{cents / 100:.2f}".replace(".", ",").replace(",00", "")
    base = f"No se pudo cobrar el pago {numero} de {total} ({euros} €)."
    cuando = _fecha_corta(siguiente_intento) if siguiente_intento else ""
    if cuando:
        return f"{base} Stripe lo vuelve a intentar el {cuando}."
    return f"{base} Stripe ya no lo va a reintentar solo."


def resumen(plan: PlanPagos) -> dict:
    pagos = sorted(
        (
            {
                "factura": k,
                "importe_cents": int(v.get("c") or 0),
                "fecha": v.get("f") or "",
                # Apuntado a mano: «ya ha pagado por otro sitio».
                "fuera": v.get("fuera") or None,
            }
            for k, v in leer_facturas(plan.facturas).items()
        ),
        key=lambda p: str(p["fecha"]),
    )
    total = total_del_plan(plan)
    return {
        "id": plan.id,
        "estado": plan.estado,
        "estado_nombre": NOMBRE_ESTADO.get(plan.estado, plan.estado),
        "cuotas": plan.cuotas,
        "cuota_cents": plan.cuota_cents,
        # Lo que cuesta cada pago: el primero puede ser más alto.
        "partes": partes_de(plan),
        "total_cents": total,
        "cuotas_pagadas": plan.cuotas_pagadas,
        "pagado_cents": plan.pagado_cents,
        "pendiente_cents": max(0, total - int(plan.pagado_cents or 0)),
        "moneda": plan.currency or "eur",
        "proximo_cobro": plan.proximo_cobro if plan.estado in VIVOS else "",
        "fallo": plan.fallo if plan.estado in ("fallido", "cancelado") else "",
        "creado_por": plan.creado_por,
        "created_at": plan.created_at,
        "completado_at": plan.completado_at,
        "sincronizado_at": plan.sincronizado_at,
        "pagos": [{**p, "numero": i + 1} for i, p in enumerate(pagos)],
        # La regla de los plazos sin pagar (pausa.py): «no pausar a esta persona».
        "sin_pausa": bool(plan.sin_pausa),
        # Un cobro por domiciliación que tarda días: no es un fallo.
        "en_camino": bool(getattr(plan, "en_camino", "") or ""),
        # Stripe cortó la suscripción sin estar pagado entero: lo que falta ya
        # no se cobra solo.
        "cortado": plan.estado == "cancelado" and int(plan.cuotas_pagadas or 0) < int(plan.cuotas or 0),
        # «Cobrar lo que falta»: los enlaces sueltos y los pagos que aún no
        # tienen ninguno.
        "cobros": [
            {"factura": k, "pagos": v.get("n") or [], "importe_cents": int(v.get("c") or 0), "url": v.get("url") or "",
             "at": v.get("at") or "", "por": v.get("por") or "", "estado": v.get("estado") or ""}
            for k, v in sorted(leer_extra(getattr(plan, "cobros_extra", "") or "{}").items(), key=lambda x: str(x[1].get("at") or ""))
            if v.get("estado") != "anulada"
        ],
        "sin_enlace": pagos_sin_factura(plan) if plan.estado == "cancelado" else [],
        # Pagó por adelantado y aún no ha guardado la tarjeta para el resto.
        "sin_tarjeta": sin_tarjeta(plan) and plan.estado != "completado",
        # «Cerrar el plan» (17/12/2026): {at, por, motivo} o None.
        "cerrado": leer_cerrado(getattr(plan, "cerrado", "") or ""),
    }


# ── lectura ────────────────────────────────────────────────────────────────


async def _plan_por_suscripcion(sub_id: str, db_session: AsyncSession) -> Optional[PlanPagos]:
    if not sub_id:
        return None
    return (
        await db_session.execute(
            select(PlanPagos)
            .where(PlanPagos.stripe_subscription_id == sub_id)
            .execution_options(populate_existing=True)
        )
    ).scalars().first()


async def planes_de(email: str, db_session: AsyncSession) -> list[PlanPagos]:
    clave = (email or "").strip().lower()
    if not clave:
        return []
    return list(
        (
            await db_session.execute(
                select(PlanPagos).where(func.lower(PlanPagos.email) == clave).order_by(PlanPagos.id.desc())  # type: ignore[union-attr]
            )
        ).scalars().all()
    )


async def plan_de(email: str, db_session: AsyncSession) -> Optional[dict]:
    """Para la ficha: el plan vivo si lo hay; si no, el último."""
    filas = await planes_de(email, db_session)
    if not filas:
        return None
    elegido = next((p for p in filas if p.estado in VIVOS), filas[0])
    salida = resumen(elegido)
    try:
        from src.services.payments import pausa as PA

        _regla, pausas = await PA.para_el_panel([elegido], db_session)
        salida["pausa"] = pausas.get(int(elegido.id or 0))
        salida["regla"] = _regla
    except Exception:  # noqa: BLE001 — la ficha no se cae por esto
        logger.exception("No se pudo calcular la pausa del plan %s", elegido.id)
    return salida


def _recordatorios(p: PlanPagos) -> list[int]:
    try:
        from src.services.payments.avisos_cobro import avisos_de

        return avisos_de(p)
    except Exception:  # noqa: BLE001
        return []


#: Los correos de cobro, por su asunto (`emails.py`): qué es cada uno.
CORREOS_DE_COBRO = (
    ("No hemos podido cobrar tu pago", "No hemos podido cobrar"),
    ("Recordatorio:", "Recordatorio (día 3)"),
    ("Último aviso:", "Último aviso (día 7)"),
    ("Tu acceso está en pausa", "Acceso en pausa"),
)


def tipo_de_correo(asunto: str) -> str:
    """El nombre corto de un correo de cobro por su asunto, o '' si no lo es."""
    a = (asunto or "").strip()
    for empieza, nombre in CORREOS_DE_COBRO:
        if a.startswith(empieza) and ("pago" in a.lower() or "pausa" in a.lower()):
            return nombre
    return ""


async def correos_de_cobro(emails: list[str], db_session: AsyncSession) -> dict[str, list[dict]]:
    """{correo: [{fecha, que, asunto, ok}]} de los correos de cobro que la
    escuela ha mandado a esas personas (los últimos 90 días). Nunca lanza."""
    from sqlalchemy import or_

    from src.db.panel_negocio import EmailLog

    lista = sorted({(e or "").strip().lower() for e in emails if e})
    if not lista:
        return {}
    salida: dict[str, list[dict]] = {}
    try:
        desde = (datetime.now(timezone.utc) - timedelta(days=90)).isoformat()
        async with db_session.begin_nested():
            filas = (
                await db_session.execute(
                    select(EmailLog)
                    .where(
                        func.lower(EmailLog.email).in_(lista),  # type: ignore[attr-defined]
                        EmailLog.created_at >= desde,
                        or_(*[EmailLog.asunto.like(f"{e}%") for e, _ in CORREOS_DE_COBRO]),  # type: ignore[attr-defined]
                    )
                    .order_by(EmailLog.created_at)  # type: ignore[arg-type]
                )
            ).scalars().all()
        for f in filas:
            que = tipo_de_correo(f.asunto)
            if que:
                salida.setdefault((f.email or "").strip().lower(), []).append(
                    {"fecha": f.created_at, "que": que, "asunto": f.asunto, "ok": bool(f.ok), "proveedor_id": getattr(f, "proveedor_id", "") or ""}
                )
    except Exception:  # noqa: BLE001
        logger.exception("No se pudieron leer los correos de cobro")
    return salida


async def listar_planes(db_session: AsyncSession) -> dict:
    """Para Estadísticas → Pagos a plazos (20/10/2026: "en qué punto están del
    pago… quién tiene un pago aplazado"): todos los planes, los vivos primero
    (los de cobro fallido arriba), con la persona, en qué pago van, el próximo
    cobro y si Stripe tiene puesto el calendario que lo corta al último pago.
    Quien está fuera de los números (pruebas) sale marcado, no escondido."""
    from src.services.contactos.metricas import emails_excluidos

    fuera = await emails_excluidos(db_session)
    orden = {"fallido": 0, "activo": 1, "cancelado": 2, "completado": 3}
    filas = sorted(
        (await db_session.execute(select(PlanPagos))).scalars().all(),
        key=lambda p: (orden.get(p.estado, 9), p.proximo_cobro or "9999", -(p.id or 0)),
    )
    from src.services.payments import pausa as PA

    regla, pausas = await PA.para_el_panel(list(filas), db_session)
    correos = await correos_de_cobro([p.email for p in filas], db_session)
    # ¿Llegaron? Lo que dice Resend de cada uno (03/12/2026, services/email/entrega.py).
    try:
        from src.services.email import entrega

        ids = [c["proveedor_id"] for lista in correos.values() for c in lista if c.get("proveedor_id")]
        vistos = await entrega.estados(ids)
        for lista in correos.values():
            for c in lista:
                ev = vistos.get(c.get("proveedor_id") or "")
                c["entrega"] = ev or ""
                c["entrega_texto"] = entrega.texto_de(ev) if ev else ("Sin datos de entrega" if c.get("ok") else "No salió")
                c["entrega_mala"] = ev in entrega.MALOS or not c.get("ok")
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo saber si llegaron los correos de cobro")
    planes = []
    for p in filas:
        r = resumen(p)
        email = (p.email or "").strip().lower()
        planes.append(
            {
                **r,
                # La regla de los plazos sin pagar (23/11/2026, pausa.py).
                "pausa": pausas.get(int(p.id or 0)),
                "email": email,
                "nombre": f"{p.first_name} {p.last_name}".strip(),
                "telefono": p.phone,
                # El calendario de Stripe que corta la suscripción al último
                # pago. Sin él, la tarea diaria lo vuelve a intentar y, si llega
                # al último pago sin él, corta la suscripción (`_red_de_seguridad`).
                "calendario": bool(p.stripe_schedule_id),
                # Los recordatorios de pago que ya le han llegado de la cuota
                # que debe (avisos_cobro.py): [2] = el del día 3, [2, 3] = los dos.
                "recordatorios": _recordatorios(p),
                # Los correos de cobro que le han llegado DE VERDAD (lo que
                # apunta la escuela al mandarlos, `email_log`), con su día.
                "correos": correos.get(email, []),
                "fuera_de_metricas": email in fuera,
            }
        )
    vivos = [x for x in planes if x["estado"] in VIVOS and not x["fuera_de_metricas"] and not x.get("cerrado")]
    return {
        "planes": planes,
        # Apagada de serie. `afectaria` = a quién pausaría hoy (encendida o no).
        "regla": {
            **regla,
            "dias_min": PA.DIAS_MIN,
            "dias_max": PA.DIAS_MAX,
            "afectaria": sum(1 for x in planes if (x.get("pausa") or {}).get("cumple")),
            "en_pausa": sum(1 for x in planes if (x.get("pausa") or {}).get("en_pausa")),
        },
        "totales": {
            "vivos": len(vivos),
            "fallidos": sum(1 for x in vivos if x["estado"] == "fallido"),
            "completados": sum(1 for x in planes if x["estado"] == "completado" and not x["fuera_de_metricas"]),
            "cancelados": sum(1 for x in planes if x["estado"] == "cancelado" and not x["fuera_de_metricas"]),
            "cerrados": sum(1 for x in planes if x.get("cerrado")),
            "pendiente_cents": sum(int(x["pendiente_cents"] or 0) for x in vivos),
            "cobrado_cents": sum(int(x["pagado_cents"] or 0) for x in planes if not x["fuera_de_metricas"]),
            "sin_calendario": sum(1 for x in vivos if not x["calendario"]),
        },
    }


async def planes_por_email(db_session: AsyncSession) -> dict[str, dict]:
    """Para listas (Clientes, tablero): el último plan de cada correo."""
    salida: dict[str, dict] = {}
    for p in (await db_session.execute(select(PlanPagos).order_by(PlanPagos.id))).scalars().all():  # type: ignore[arg-type]
        salida[(p.email or "").strip().lower()] = resumen(p)
    return salida


# ── el precio mensual, en Stripe ───────────────────────────────────────────

_PRECIO: dict[str, str] = {}


def precio_plazos(cuota: Optional[int] = None) -> str:
    """El Price mensual de una cuota, en el MISMO producto que la matrícula.

    Se busca por `lookup_key` (lleva el importe: si se cambia la cuota, sale
    otro precio y el viejo sigue valiendo para los planes ya en marcha). Si no
    existe, se crea. Hay que haber llamado antes a `_usar_stripe()`."""
    import stripe

    from src.services.payments.payments import _formacion_price_id

    cuota = int(cuota or cuota_cents())
    clave = f"nawar-formacion-plazos-{cuota}-mes"
    if clave in _PRECIO:
        return _PRECIO[clave]

    def buscar() -> str:
        encontrados = _lista(stripe.Price.list(lookup_keys=[clave], active=True, limit=1))
        if not encontrados:
            return ""
        producto_al_dia(_id(_v(encontrados[0], "product")))
        return _id(encontrados[0])

    precio = buscar()
    if not precio:
        base = stripe.Price.retrieve(_formacion_price_id())
        producto = _id(_v(base, "product"))
        if not producto:
            raise HTTPException(status_code=500, detail="El precio de la formación en Stripe no tiene producto")
        producto_al_dia(producto)
        euros = f"{cuota / 100:.2f}".replace(".", ",").replace(",00", "")
        try:
            precio = _id(
                stripe.Price.create(
                    product=producto,
                    currency=str(_v(base, "currency", "eur") or "eur"),
                    unit_amount=cuota,
                    recurring={"interval": "month"},
                    lookup_key=clave,
                    nickname=f"Plazos: cuota de {euros} €",
                    metadata={"plan": "plazos"},
                )
            )
        except Exception:  # noqa: BLE001
            # Dos personas abriendo a la vez el primer enlace: el otro ya lo creó.
            precio = buscar()
            if not precio:
                raise
    _PRECIO[clave] = precio
    return precio


# ── la persona abre el enlace ──────────────────────────────────────────────


async def abrir_plazos(
    data,
    autor: str,
    db_session: AsyncSession,
    total_cents: Any = None,
    n_cuotas: Any = None,
    medida: Optional[tuple[int, ...]] = None,
) -> dict:
    """Guarda la matrícula y abre la caja de pago en modo suscripción. Devuelve
    lo mismo que `enroll_and_checkout_session` (con `payment_url`). `medida`:
    (pagos, total[, primer pago]) fijados por el equipo (`a_medida`). Si no, `n_cuotas` es lo
    que eligió la persona (`OPCIONES`); sin él, un enlace de antes del 20/10:
    3 pagos con el total firmado en el enlace (`total_valido`)."""
    import stripe

    from src.db.enrollment import Enrollment
    from src.services.contactos.contactos import emails_que_pagaron
    from src.services.payments import payments as P

    email = str(data.email).strip().lower()
    if any(p.estado in VIVOS or p.estado == "completado" for p in await planes_de(email, db_session)):
        raise HTTPException(status_code=409, detail="Ya tienes tu plan de pagos en marcha. Mira tu correo para entrar en la escuela")
    if email in await emails_que_pagaron(db_session):
        raise HTTPException(status_code=409, detail="Ya eres alumno de la formación. Mira tu correo para entrar en la escuela")
    await P.ensure_matricula_abierta(db_session)

    P._usar_stripe()
    academy = P._academy_url()
    full_name = f"{data.first_name} {data.last_name}".strip() or data.first_name or "Alumno"
    try:
        elegido = int(n_cuotas or 0)
    except (TypeError, ValueError):
        elegido = 0
    primero = 0
    if medida:
        n, total, *otro = medida
        primero = otro[0] if otro else 0
    elif elegido in OPCIONES:
        n, total = elegido, OPCIONES[elegido]
    else:
        n, total = cuotas(), total_valido(total_cents)
    cuotas_plan = reparto(total, n, primero)
    cuota = cuotas_plan[0]
    try:
        precio = await asyncio.to_thread(precio_plazos, cuota)
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        logger.exception("No se pudo preparar el precio de los plazos")
        raise HTTPException(status_code=502, detail=f"No se ha podido preparar el pago a plazos: {exc}")

    try:
        cliente = await asyncio.to_thread(
            stripe.Customer.create,
            email=email, name=full_name, phone=data.phone or None,
            metadata={"source": "plan-plazos"},
        )
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"No se ha podido preparar el pago: {exc}")

    ahora = datetime.now().isoformat()
    fila = await P._matricula_sin_pagar_reciente(email, db_session)
    if fila is not None:
        anterior = fila.stripe_session_id
        fila.first_name, fila.last_name, fila.phone = data.first_name, data.last_name, data.phone or ""
        fila.stripe_customer_id = _id(cliente)
        fila.updated_at = ahora
        if anterior:
            await asyncio.to_thread(P._cerrar_sesion_anterior, anterior)
            await asyncio.to_thread(P._cancelar_intento_anterior, anterior)
    else:
        fila = Enrollment(
            email=email, first_name=data.first_name, last_name=data.last_name, phone=data.phone or "",
            status="pending", stripe_customer_id=_id(cliente), stripe_session_id="",
            created_at=ahora, updated_at=ahora,
        )
    P._guardar_procedencia(fila, data)
    db_session.add(fila)
    await db_session.commit()
    await db_session.refresh(fila)

    euros = f"{total / 100:.2f}".replace(".", ",").replace(",00", "")
    metadatos = {
        "product": "formacion-a0-a1",
        "source": "plan-plazos",
        "plan": "plazos",
        "cuotas": str(n),
        "total_cents": str(total),
        "primero_cents": str(primero),
        "enrollment_id": str(fila.id or ""),
        "autor": (autor or "")[:60],
    }
    base = dict(
        ui_mode="embedded_page",
        mode="subscription",
        line_items=[{"price": precio, "quantity": 1}],
        customer=_id(cliente),
        return_url=f"{academy}/auth/bienvenido?session_id={{CHECKOUT_SESSION_ID}}",
        allow_promotion_codes=False,
        metadata=metadatos,
        subscription_data={
            "metadata": metadatos,
            "description": f"{NOMBRE_FORMACION} · {n} pagos, {euros} € en total (se acaba sola al pago {n})",
        },
    )
    # Tarjeta, iDEAL y Bancontact (los dos últimos dejan una domiciliación SEPA
    # para los cobros siguientes). Sin Klarna: esto es justo la alternativa. Si
    # la cuenta de Stripe no admite iDEAL en suscripciones, solo tarjeta.
    try:
        sesion = await asyncio.to_thread(
            stripe.checkout.Session.create, payment_method_types=["card", "ideal", "bancontact"], **base
        )
    except Exception:  # noqa: BLE001
        logger.warning("Plazos sin iDEAL/Bancontact: se reintenta solo con tarjeta", exc_info=True)
        try:
            sesion = await asyncio.to_thread(stripe.checkout.Session.create, payment_method_types=["card"], **base)
        except Exception as exc:  # noqa: BLE001
            logger.exception("No se pudo crear la sesión de los plazos")
            raise HTTPException(status_code=502, detail=f"No se ha podido abrir el pago a plazos: {exc}")

    fila.stripe_session_id = _id(sesion)
    fila.updated_at = datetime.now().isoformat()
    db_session.add(fila)
    await db_session.commit()

    secreto = _v(sesion, "client_secret", "")
    if not secreto:
        raise HTTPException(status_code=502, detail="Stripe no ha devuelto la caja de pago")
    pk = P._stripe_publishable()
    return {
        "enrollment_id": fila.id or 0,
        "client_secret": secreto,
        "publishable_key": pk,
        "amount": cuota,
        "currency": "eur",
        "payment_url": (
            f"{academy}/auth/matricula-formacion-nawar-a0-a1"
            f"?ei={fila.id or 0}&cs={quote(secreto, safe='')}&pk={quote(pk, safe='')}"
            f"&amt={cuota}&cur=eur&em={quote(email, safe='')}&nm={quote(full_name, safe='')}"
            f"&ph={quote(data.phone or '', safe='')}&cuotas={n}&tot={total}"
        ),
    }


# ── el calendario de Stripe que corta al tercer cobro ──────────────────────


def asegurar_final(plan: PlanPagos) -> str:
    """Le pone a la suscripción un calendario de `cuotas` meses que la cancela
    al terminar. Idempotente: si ya tiene uno, lo apunta y no toca nada.
    Devuelve el id del calendario. Hay que haber llamado a `_usar_stripe()`."""
    import stripe

    if plan.stripe_schedule_id or not plan.stripe_subscription_id or sin_tarjeta(plan):
        return plan.stripe_schedule_id
    sub = stripe.Subscription.retrieve(plan.stripe_subscription_id)
    ya = _id(_v(sub, "schedule"))
    if ya:
        plan.stripe_schedule_id = ya
        return ya
    calendario = stripe.SubscriptionSchedule.create(from_subscription=plan.stripe_subscription_id)
    fases = _v(calendario, "phases", []) or []
    if not fases:
        raise RuntimeError("Stripe devolvió un calendario sin fases")
    fase = fases[0]
    items = [
        {"price": _id(_v(it, "price")), "quantity": int(_v(it, "quantity", 1) or 1)}
        for it in (_v(fase, "items", []) or [])
    ]
    # Un tramo por importe: con 497 € en 3, dos meses a 165,67 (el precio con
    # el que se pagó el primero) y uno a 165,66. Con cuotas iguales, uno solo.
    desde = int(getattr(plan, "sub_desde", 0) or 0)
    partes = tramos(partes_de(plan)[desde:])
    if desde:
        # El pago adelantado se cobró aparte y la suscripción empieza sin cobrar
        # nada: los meses cuentan desde el primer cobro, no desde hoy.
        inicio = int(_v(fase, "start_date", 0) or 0)
        ancla = int(_v(sub, "trial_end", 0) or _v(sub, "billing_cycle_anchor", 0) or 0)
        ancla = max(ancla, inicio)
        fases_nuevas, hechos = [], 0
        for i, (importe, meses) in enumerate(partes):
            hechos += meses
            fases_nuevas.append(
                {
                    "items": items if i == 0 else [{"price": precio_plazos(importe), "quantity": 1}],
                    "end_date": mas_meses(ancla, hechos),
                    "proration_behavior": "none",
                    **({"start_date": inicio} if i == 0 else {}),
                    **({"trial_end": ancla} if i == 0 and _v(sub, "trial_end") else {}),
                }
            )
        stripe.SubscriptionSchedule.modify(_id(calendario), end_behavior="cancel", phases=fases_nuevas)
        plan.stripe_schedule_id = _id(calendario)
        return plan.stripe_schedule_id
    nuevas = [
        {
            "items": items,
            "start_date": _v(fase, "start_date"),
            "duration": {"interval": "month", "interval_count": partes[0][1]},
        }
    ]
    for importe, meses in partes[1:]:
        nuevas.append(
            {
                "items": [{"price": precio_plazos(importe), "quantity": 1}],
                "duration": {"interval": "month", "interval_count": meses},
                "proration_behavior": "none",
            }
        )
    stripe.SubscriptionSchedule.modify(_id(calendario), end_behavior="cancel", phases=nuevas)
    plan.stripe_schedule_id = _id(calendario)
    return plan.stripe_schedule_id


def _red_de_seguridad(plan: PlanPagos, sub: Any) -> None:
    """Pagado entero y sin calendario: que no haya un cuarto cobro."""
    import stripe

    if plan.estado != "completado" or plan.stripe_schedule_id or _id(_v(sub, "schedule")):
        return
    if _v(sub, "status") in ("canceled", "incomplete_expired") or _v(sub, "cancel_at_period_end") or _v(sub, "cancel_at"):
        return
    stripe.Subscription.modify(plan.stripe_subscription_id, cancel_at_period_end=True)


# ── apuntar cobros ─────────────────────────────────────────────────────────


async def _guardar(plan: PlanPagos, db_session: AsyncSession) -> None:
    """Recalcula las cifras desde las facturas y lleva lo pagado a la matrícula
    (las estadísticas leen `enrollment.amount_cents`)."""
    pagadas, pagado = cifras(leer_facturas(plan.facturas))
    plan.cuotas_pagadas, plan.pagado_cents = pagadas, pagado
    if pagadas >= int(plan.cuotas or 0) and not plan.completado_at:
        plan.completado_at = _ahora()
    plan.updated_at = _ahora()
    db_session.add(plan)
    if plan.enrollment_id and pagado > 0:
        from src.db.enrollment import Enrollment

        matricula = (
            await db_session.execute(select(Enrollment).where(Enrollment.id == plan.enrollment_id))
        ).scalars().first()
        if matricula is not None and int(matricula.amount_cents or 0) != pagado:
            matricula.amount_cents = pagado
            matricula.updated_at = datetime.now().isoformat()
            db_session.add(matricula)
    await db_session.commit()
    try:
        from src.services.payments.pausa import olvidar

        olvidar()
    except Exception:  # noqa: BLE001
        pass


async def registrar_primer_pago(obj: dict, enrollment, db_session: AsyncSession) -> Optional[PlanPagos]:
    """Lo llama `_handle_checkout_session` con el primer cobro (sesión en modo
    suscripción). Apunta el plan y le pone el calendario que lo corta. Nunca
    debe impedir el alta: quien llama lo envuelve en un try."""
    import stripe

    sub_id = _id(obj.get("subscription"))
    if not sub_id:
        logger.error("Sesión de plazos sin suscripción (%s)", obj.get("id"))
        return None
    meta = obj.get("metadata") or {}
    plan = await _plan_por_suscripcion(sub_id, db_session)
    if plan is None:
        detalles = obj.get("customer_details") or {}
        nombre = (detalles.get("name") or "").strip().split(" ", 1)
        plan = PlanPagos(
            email=((getattr(enrollment, "email", "") or detalles.get("email") or obj.get("customer_email") or "").strip().lower()),
            first_name=(getattr(enrollment, "first_name", "") or nombre[0])[:120],
            last_name=(getattr(enrollment, "last_name", "") or (nombre[1] if len(nombre) > 1 else ""))[:120],
            phone=(getattr(enrollment, "phone", "") or detalles.get("phone") or "")[:40],
            enrollment_id=getattr(enrollment, "id", None),
            stripe_customer_id=_id(obj.get("customer")),
            stripe_subscription_id=sub_id,
            cuotas=int(meta.get("cuotas") or 0) or cuotas(),
            cuota_cents=int(obj.get("amount_total") or 0) or cuota_cents(),
            # Los enlaces de antes del 19/10 no lo llevan: cuotas × cuota.
            total_cents=int(meta.get("total_cents") or 0),
            primero_cents=int(meta.get("primero_cents") or 0),
            currency=(obj.get("currency") or "eur").lower(),
            creado_por=str(meta.get("autor") or "")[:120],
            created_at=_ahora(),
            updated_at=_ahora(),
        )
        db_session.add(plan)
        try:
            await db_session.commit()
        except IntegrityError:
            # El mismo aviso entregado dos veces a la vez: el otro ya la creó.
            await db_session.rollback()
            plan = await _plan_por_suscripcion(sub_id, db_session)
            if plan is None:
                raise
        await db_session.refresh(plan)

    factura = _id(obj.get("invoice"))
    if not factura:
        try:
            factura = _id(_v(await asyncio.to_thread(stripe.Subscription.retrieve, sub_id), "latest_invoice"))
        except Exception:  # noqa: BLE001
            logger.warning("No se pudo leer la primera factura de %s", sub_id, exc_info=True)
    plan.facturas = json.dumps(anotar_cobro(leer_facturas(plan.facturas), factura, int(obj.get("amount_total") or 0), _ahora()))
    plan.estado = estado_del_plan(pagadas=cifras(leer_facturas(plan.facturas))[0], cuotas=plan.cuotas)
    await _guardar(plan, db_session)

    try:
        await asyncio.to_thread(asegurar_final, plan)
        await _guardar(plan, db_session)
    except Exception:  # noqa: BLE001
        # La tarea diaria lo vuelve a intentar; y si nunca sale, al tercer
        # pago se pone `cancel_at_period_end` (ver `_red_de_seguridad`).
        logger.exception("No se pudo poner el calendario al plan %s", plan.id)
    return plan


async def atender_factura(inv: dict, pagada: bool, db_session: AsyncSession) -> dict:
    """Avisos `invoice.paid` / `invoice.payment_failed` (si están activados en
    Stripe). Las facturas que no son de un plan se ignoran."""
    from src.services.payments import pausa as PA

    plan = await _plan_por_suscripcion(suscripcion_de_factura(inv), db_session)
    if plan is None:
        # Una factura suelta de «Cobrar lo que falta».
        suelta = str(((inv.get("metadata") or {}) if isinstance(inv, dict) else {}).get("plan_pagos_id") or "")
        if suelta.isdigit() and pagada:
            plan = (await db_session.execute(select(PlanPagos).where(PlanPagos.id == int(suelta)))).scalars().first()
            if plan is not None and _apuntar_extra_pagada(plan, _id(inv), inv):
                await _guardar(plan, db_session)
                await _sincronizar_en_blando(plan, db_session)
                return {"detail": "enlace suelto pagado", "estado": plan.estado, "pagadas": plan.cuotas_pagadas}
        return {"detail": "factura sin plan de pagos"}
    factura = _id(inv)
    facturas = leer_facturas(plan.facturas)
    plan.en_camino = ""
    if pagada:
        cobrado = cobrado_de(inv)
        fecha = _iso(((inv.get("status_transitions") or {}).get("paid_at"))) or _ahora()
        plan.facturas = json.dumps(anotar_cobro(facturas, factura, cobrado, fecha))
        plan.fallo = ""
        # Un plan CANCELADO en Stripe sigue cancelado aunque pague la cuota
        # que debía: lo que falta ya no se cobra solo (antes volvía a «activo»
        # y la tarea diaria lo cancelaba otra vez con otro correo de fallo).
        plan.estado = estado_del_plan(
            pagadas=cifras(leer_facturas(plan.facturas))[0], cuotas=plan.cuotas,
            estado_stripe="canceled" if plan.estado == "cancelado" else "",
        )
        # Si era la que se debía, ya no se debe (pausa.py): vuelve el acceso.
        if PA.leer_impago(plan.impago)["factura"] in ("", factura):
            plan.impago = PA.sin_impago()
    elif factura not in facturas:
        numero = len(facturas) + 1
        plan.fallo = texto_fallo(numero, plan.cuotas, int(inv.get("amount_due") or plan.cuota_cents), inv.get("next_payment_attempt"))
        plan.estado = "fallido"
        # Desde cuándo se debe: el PRIMER intento de esa factura (cuando se
        # emitió), no este reintento. Si ya se debía otra más antigua, manda esa.
        if not PA.leer_impago(plan.impago)["desde"] or PA.leer_impago(plan.impago)["factura"] == factura:
            plan.impago = PA.con_impago(
                plan.impago, factura, _primer_intento(inv),
                int(inv.get("amount_due") or plan.cuota_cents), str(inv.get("hosted_invoice_url") or ""),
            )
        if plan.fallo_avisado != factura:
            await _avisar_fallo(plan, numero, db_session, inv)
            plan.fallo_avisado = factura
    await _guardar(plan, db_session)
    if pagada and extras_abiertos(plan):
        # Pagó por la suscripción con un enlace suelto aún abierto: si era
        # para el mismo pago, se anula (no se le puede cobrar dos veces).
        await _sincronizar_en_blando(plan, db_session)
    return {"detail": "plan de pagos actualizado", "estado": plan.estado, "pagadas": plan.cuotas_pagadas}


async def _avisar_fallo(plan: PlanPagos, numero: int, db_session: AsyncSession, factura: Any = None) -> int:
    """Un correo a la alumna o alumno, con el botón para pagar esa cuota
    (20/10/2026: "que le llegue un mail"), y otro a cada administrador. Una
    vez por factura (lo controla quien llama con `fallo_avisado`). Nunca
    lanza. Devuelve cuántos correos salieron."""
    try:
        from src.services.contactos.llamadas import emails_de_administradores
        from src.services.users.emails import send_plazo_fallido_alumno_email, send_plazo_fallido_email

        nombre = f"{plan.first_name} {plan.last_name}".strip()
        enviados = 0
        alumno_avisado = False
        # Con la regla de los plazos ENCENDIDA (pausa.py), el correo dice
        # cuántos días tiene. Apagada, el correo es el de siempre.
        dias_pausa = 0
        try:
            from src.services.payments import pausa as PA

            r = await PA.regla(db_session)
            dias_pausa = r["dias"] if r["activa"] and not plan.sin_pausa else 0
        except Exception:  # noqa: BLE001
            dias_pausa = 0
        if plan.email:
            try:
                await en_hilo(send_plazo_fallido_alumno_email, plan.email, {
                    "dias_pausa": dias_pausa,
                    "nombre": nombre,
                    "numero": numero,
                    "cuotas": plan.cuotas,
                    "importe_cents": int(_v(factura, "amount_due", 0) or 0) or int(plan.cuota_cents or 0),
                    "reintento": _fecha_corta(_v(factura, "next_payment_attempt")) if factura is not None else "",
                    # La página de Stripe de esa factura: se paga con otra
                    # tarjeta o iDEAL y la suscripción sigue sola.
                    "pagar_url": str(_v(factura, "hosted_invoice_url", "") or ""),
                })
                enviados += 1
                alumno_avisado = True
            except Exception:  # noqa: BLE001
                logger.exception("No se pudo avisar a la persona del cobro fallido del plan %s", plan.id)
        for destino in await emails_de_administradores(db_session):
            try:
                await en_hilo(send_plazo_fallido_email, destino, {**resumen(plan), "email": plan.email,
                                                   "dias_pausa": dias_pausa,
                                                   "nombre": nombre, "alumno_avisado": alumno_avisado,
                                                   "telefono": plan.phone, "numero": numero, "fallo": plan.fallo})
                enviados += 1
            except Exception:  # noqa: BLE001
                logger.exception("No se pudo avisar del cobro fallido del plan %s", plan.id)
        return enviados
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo avisar del cobro fallido del plan %s", plan.id)
        return 0


# ── preguntarle a Stripe (tarea diaria y botón «Comprobar ahora») ─────────


async def sincronizar(plan: PlanPagos, db_session: AsyncSession, avisar: bool = True) -> dict:
    """Pone el plan al día con lo que dice Stripe. Hay que haber llamado a
    `_usar_stripe()`. Con `avisar=False` (lo usa la regla de los plazos sin
    pagar, pausa.py) no manda el correo de «cobro fallido» ni toca su marca:
    eso sigue siendo cosa de la tarea diaria y del panel, como siempre."""
    import stripe

    if sin_tarjeta(plan):
        # Aún no hay suscripción: ¿ha guardado ya su tarjeta y se perdió el aviso?
        from src.services.payments.pago_adelantado import mirar_sesion

        if not await mirar_sesion(plan, db_session):
            plan.sincronizado_at = _ahora()
            await _guardar(plan, db_session)
            return resumen(plan)
    sub = await asyncio.to_thread(stripe.Subscription.retrieve, plan.stripe_subscription_id)
    facturas = leer_facturas(plan.facturas)
    fallidas = []
    lista = await asyncio.to_thread(stripe.Invoice.list, subscription=plan.stripe_subscription_id, limit=24)
    # Las que se deben y aún se pueden pagar (pausa.py): abiertas con algún
    # intento, y las que Stripe dio por incobrables (su página de pago sigue
    # valiendo). Las anuladas (void) no cuentan: no se pueden pagar.
    sin_pagar = []
    en_camino = []
    for inv in _lista(lista):
        estado = _v(inv, "status", "")
        cobrado = cobrado_de(inv)
        if estado == "paid" and cobrado > 0:
            pagada_el = _iso(_v(_v(inv, "status_transitions"), "paid_at")) or _ahora()
            facturas = anotar_cobro(facturas, _id(inv), cobrado, pagada_el)
        elif estado == "open" and int(_v(inv, "attempt_count", 0) or 0) > 0:
            # Una domiciliación SEPA tarda días: la factura sigue «abierta» con
            # el cobro en camino. Eso NO es un cobro fallido (03/12/2026: «me
            # dicen que ya han pagado y sigue sin salir pagado»).
            if await asyncio.to_thread(_cobro_en_camino, inv):
                en_camino.append(inv)
            else:
                fallidas.append(inv)
                sin_pagar.append(inv)
        elif estado == "uncollectible" and int(_v(inv, "amount_due", 0) or 0) > 0:
            sin_pagar.append(inv)
    plan.facturas = json.dumps(facturas)
    # Los enlaces sueltos de «Cobrar lo que falta».
    await _mirar_extras(plan)
    # El mismo pago con dos facturas (la de la suscripción y un enlace
    # suelto): si se pagó una, la otra se anula, y deja de contar como deuda.
    anuladas = await _anular_repetidas(plan, _lista(lista))
    if anuladas:
        sin_pagar = [i for i in sin_pagar if _id(i) not in anuladas]
        fallidas = [i for i in fallidas if _id(i) not in anuladas]
    pagadas = len(leer_facturas(plan.facturas))

    estado_stripe = str(_v(sub, "status", "") or "")
    if en_camino and not fallidas and estado_stripe in ("past_due", "unpaid"):
        estado_stripe = "active"
    plan.estado = estado_del_plan(pagadas=pagadas, cuotas=plan.cuotas, estado_stripe=estado_stripe, fallida=bool(fallidas))
    plan.en_camino = (
        _ahora() if en_camino and not fallidas and plan.estado not in ("completado",) else ""
    )

    # El próximo cobro: el final del periodo actual (desde 2025 vive en cada
    # línea de la suscripción, antes en la propia suscripción).
    items = _lista(_v(sub, "items"))
    fin = _v(items[0], "current_period_end") if items else None
    plan.proximo_cobro = _iso(fin or _v(sub, "current_period_end")) if plan.estado in VIVOS else ""

    if plan.estado in ("fallido", "cancelado") and pagadas < plan.cuotas:
        ultima = fallidas[0] if fallidas else None
        cents = int(_v(ultima, "amount_due", 0) or plan.cuota_cents)
        plan.fallo = texto_fallo(pagadas + 1, plan.cuotas, cents, _v(ultima, "next_payment_attempt") if ultima else None)
        clave = _id(ultima) if ultima else f"sub:{estado_stripe}"
        # Un plan que pasa de «cobro fallido» a cancelado (Stripe dejó de
        # reintentar) ya recibió su correo de esa cuota: no se le manda otro.
        ya_avisado_cancelado = plan.estado == "cancelado" and bool(plan.fallo_avisado)
        if avisar and plan.fallo_avisado != clave and not ya_avisado_cancelado:
            await _avisar_fallo(plan, pagadas + 1, db_session, ultima)
            plan.fallo_avisado = clave
    else:
        plan.fallo = ""

    # La factura que se debe y desde cuándo, para la regla de los plazos sin
    # pagar (pausa.py). La más antigua manda. No se mira POR QUÉ se canceló la
    # suscripción (Stripe da el mismo motivo si la cancela el equipo que si se
    # acaba el calendario del plan): mientras haya una factura que se puede
    # pagar, se debe. Para perdonarla: anularla en Stripe o «No pausar».
    from src.services.payments import pausa as PA

    if sin_pagar and plan.estado in PA.CON_DEUDA:
        vieja = min(sin_pagar, key=lambda i: int(_v(i, "created", 0) or 0))
        plan.impago = PA.con_impago(
            plan.impago, _id(vieja), _primer_intento(vieja),
            int(_v(vieja, "amount_due", 0) or plan.cuota_cents), str(_v(vieja, "hosted_invoice_url", "") or ""),
        )
    else:
        plan.impago = PA.sin_impago()

    if plan.estado in VIVOS:
        try:
            await asyncio.to_thread(asegurar_final, plan)
        except Exception:  # noqa: BLE001
            logger.exception("No se pudo poner el calendario al plan %s", plan.id)
    await asyncio.to_thread(_red_de_seguridad, plan, sub)

    plan.sincronizado_at = _ahora()
    await _guardar(plan, db_session)
    return resumen(plan)


async def apuntar_pago_fuera(plan_id: int, nota: str, por: str, db_session: AsyncSession) -> dict:
    """«Ya ha pagado por otro sitio» (03/12/2026): transferencia, Tikkie, en
    mano… Apunta como pagada la cuota que toca (la que debe o, si no debe
    ninguna, la siguiente) y, si en Stripe hay una factura sin pagar de esa
    cuota, la marca como «pagada fuera de Stripe» para que no se le vuelva a
    cobrar. La suscripción sigue: los pagos siguientes se cobran solos (salvo
    que Stripe ya la hubiera cortado). Devuelve el resumen y un aviso si Stripe
    no dejó marcar la factura."""
    from src.services.payments import pausa as PA

    plan = (await db_session.execute(select(PlanPagos).where(PlanPagos.id == plan_id))).scalars().first()
    if plan is None:
        raise HTTPException(status_code=404, detail="Plan de pagos no encontrado")
    facturas = leer_facturas(plan.facturas)
    pagadas = len(facturas)
    if pagadas >= int(plan.cuotas or 0):
        raise HTTPException(status_code=409, detail="Este plan ya está pagado entero")
    numero = pagadas + 1
    imp = PA.leer_impago(plan.impago)
    if not imp["factura"] and extras_abiertos(plan):
        raise HTTPException(
            status_code=409,
            detail="Tiene un enlace de «Cobrar lo que falta» sin pagar: anúlalo antes de apuntar un pago por otro sitio.",
        )
    partes = partes_de(plan)
    cents = imp["cents"] or partes[min(numero, len(partes)) - 1]
    aviso = ""
    if imp["factura"]:
        try:
            import stripe

            from src.services.payments.payments import _usar_stripe

            _usar_stripe()
            await asyncio.to_thread(stripe.Invoice.pay, imp["factura"], paid_out_of_band=True)
        except Exception as exc:  # noqa: BLE001
            logger.exception("No se pudo marcar como pagada fuera la factura del plan %s", plan.id)
            aviso = (
                "Apuntado en la escuela, pero Stripe no dejó marcar su factura como pagada "
                f"({str(exc)[:160]}). Márcala en Stripe a mano para que no se le cobre otra vez."
            )
    clave = imp["factura"] or f"fuera:{numero}"
    facturas = anotar_cobro(facturas, clave, cents, _ahora())
    if clave in facturas:
        facturas[clave] = {**facturas[clave], "fuera": {"por": por, "nota": (nota or "").strip()[:200]}}
    plan.facturas = json.dumps(facturas)
    plan.fallo = ""
    plan.en_camino = ""
    plan.impago = PA.sin_impago()
    plan.estado = estado_del_plan(
        pagadas=len(facturas), cuotas=plan.cuotas,
        estado_stripe="canceled" if plan.estado == "cancelado" else "",
    )
    if sin_tarjeta(plan):
        # Sin suscripción nadie mueve la fecha: el siguiente, un mes después.
        plan.proximo_cobro = (
            "" if plan.estado == "completado" or not plan.proximo_cobro
            else _iso(mas_meses(int(datetime.fromisoformat(plan.proximo_cobro).timestamp()), 1))
        )
    await _guardar(plan, db_session)
    return {**resumen(plan), "aviso": aviso}


# ── «Cobrar lo que falta» (03/12/2026) ─────────────────────────────────────
#
# Cuando Stripe deja de reintentar una cuota, CANCELA la suscripción y los
# pagos que faltan ya no se cobran solos (caso Andrés). Este botón le hace a
# esa persona UNA factura suelta en Stripe por los pagos que no tienen factura
# (el siguiente o todos los que faltan) y devuelve su página para pagar
# (`hosted_invoice_url`: tarjeta, iDEAL o Bancontact), para copiarla o
# mandarla por WhatsApp. La factura se crea con `auto_advance=False` y nadie
# llama a `send_invoice`: Stripe NO le manda ningún correo por su cuenta.
#
# El pago que se debe de la suscripción (la factura que falló, `impago`) NO
# entra: esa ya tiene su propio enlace (EnlaceCuota) y meterla aquí sería
# cobrarla dos veces. Cada factura suelta apunta sus pagos en `facturas` con
# la clave «<factura>#<número>», así cada pago cuenta una vez. Se entera de
# que se pagó por el aviso `invoice.paid` (metadato `plan_pagos_id`) o al
# comprobar con Stripe (botón y tarea diaria).


def leer_extra(texto: str) -> dict:
    datos = leer_facturas(texto)
    return {k: v for k, v in datos.items() if isinstance(v, dict)}


def extras_abiertos(plan: PlanPagos) -> dict:
    return {k: v for k, v in leer_extra(getattr(plan, "cobros_extra", "") or "{}").items() if v.get("estado") == "abierta"}


def facturas_repetidas(facturas_sub: list, cobradas: dict, extras: dict, desde: int = 0) -> tuple[list[str], list[str]]:
    """Dos facturas para el MISMO pago (04/12/2026, caso Andrés): la de la
    suscripción que Stripe dejó sin cobrar y el enlace suelto de «Cobrar lo que
    falta». Cuando una de las dos se paga, la otra sobra y hay que anularla, o
    la persona podría pagar dos veces el mismo pago. Función pura.

    El número de pago de cada factura de la suscripción es su orden (por fecha)
    entre las que cuentan (pagadas, abiertas o incobrables): la suscripción
    factura un pago al mes. Los enlaces sueltos llevan sus números. `desde`: los
    pagos que se hicieron antes de que empezara la suscripción (`sub_desde`).

    Devuelve (facturas de la suscripción que anular, enlaces sueltos que anular).
    """
    validas = []
    for inv in facturas_sub:
        estado = str(_v(inv, "status", "") or "")
        if estado not in ("paid", "open", "uncollectible"):
            continue
        if not int(_v(inv, "amount_due", 0) or 0) and not int(_v(inv, "amount_paid", 0) or 0):
            continue
        validas.append(inv)
    validas.sort(key=lambda i: int(_v(i, "created", 0) or 0))
    por_numero = {n: inv for n, inv in enumerate(validas, start=1 + int(desde or 0))}
    pagados_suelto = set()
    for clave in (cobradas or {}):
        if "#" in str(clave):
            num = str(clave).rsplit("#", 1)[1]
            if num.isdigit():
                pagados_suelto.add(int(num))
    anular_sub = [
        _id(inv) for n, inv in por_numero.items()
        if n in pagados_suelto and str(_v(inv, "status", "")) in ("open", "uncollectible")
    ]
    anular_extra = []
    for fid, dato in (extras or {}).items():
        if not isinstance(dato, dict) or dato.get("estado") != "abierta":
            continue
        nums = [int(x) for x in (dato.get("n") or []) if str(x).isdigit()]
        if any(str(_v(por_numero.get(n), "status", "")) == "paid" for n in nums if n in por_numero):
            anular_extra.append(fid)
    return anular_sub, anular_extra


async def _anular_repetidas(plan: PlanPagos, facturas_sub: list) -> set[str]:
    """Anula en Stripe la factura que sobra cuando el mismo pago se pagó por
    el otro camino. Devuelve los ids anulados. Nunca lanza."""
    import stripe

    extras = leer_extra(plan.cobros_extra or "{}")
    if not extras:
        return set()
    anular_sub, anular_extra = facturas_repetidas(
        facturas_sub, leer_facturas(plan.facturas), extras, int(getattr(plan, "sub_desde", 0) or 0)
    )
    hechas: set[str] = set()
    for fid in anular_sub + anular_extra:
        try:
            await asyncio.to_thread(stripe.Invoice.void_invoice, fid)
            hechas.add(fid)
        except Exception:  # noqa: BLE001
            logger.info("No se pudo anular la factura repetida %s del plan %s", fid, plan.id)
    if any(f in hechas for f in anular_extra):
        for fid in anular_extra:
            if fid in hechas:
                extras[fid] = {**extras[fid], "estado": "anulada", "motivo": "ya pagado por la suscripción"}
        plan.cobros_extra = json.dumps(extras)
    return hechas


def pagos_sin_factura(plan: PlanPagos) -> list[int]:
    """Los números de pago que no están pagados, ni en la factura que se debe
    de la suscripción, ni en un enlace suelto ya abierto."""
    from src.services.payments import pausa as PA

    pagadas = len(leer_facturas(plan.facturas))
    cubiertos: set[int] = set()
    if PA.leer_impago(plan.impago)["factura"]:
        cubiertos.add(pagadas + 1)
    for v in extras_abiertos(plan).values():
        cubiertos.update(int(x) for x in (v.get("n") or []) if str(x).isdigit())
    return [n for n in range(pagadas + 1, int(plan.cuotas or 0) + 1) if n not in cubiertos]


def importe_de_pago(plan: PlanPagos, numero: int) -> int:
    partes = partes_de(plan)
    return int(partes[min(max(numero, 1), len(partes)) - 1])


def anotar_extra(facturas: dict, factura_id: str, numeros: list[int], cents: list[int], fecha: str) -> dict:
    """Apunta cada pago de una factura suelta por separado. Repetirlo no suma."""
    nuevas = dict(facturas)
    for n, c in zip(numeros, cents):
        nuevas = anotar_cobro(nuevas, f"{factura_id}#{n}", c, fecha)
    return nuevas


def _crear_factura_suelta(plan: PlanPagos, numeros: list[int]) -> Any:
    """En Stripe (síncrono: se llama en un hilo). Hay que haber llamado a
    `_usar_stripe()`. Si algo falla a medias, borra el borrador."""
    import stripe

    moneda = (plan.currency or "eur").lower()
    total = int(plan.cuotas or 0)
    que = f"pago {numeros[0]}" if len(numeros) == 1 else "pagos " + ", ".join(str(n) for n in numeros[:-1]) + f" y {numeros[-1]}"
    base = dict(
        customer=plan.stripe_customer_id,
        collection_method="send_invoice",
        days_until_due=14,
        auto_advance=False,
        currency=moneda,
        description=f"{NOMBRE_FORMACION} · {que} de {total}",
        metadata={"plan_pagos_id": str(plan.id), "pagos": ",".join(str(n) for n in numeros)},
    )
    try:
        inv = stripe.Invoice.create(
            **base,
            pending_invoice_items_behavior="exclude",
            payment_settings={"payment_method_types": ["card", "ideal", "bancontact"]},
        )
    except Exception:  # noqa: BLE001
        logger.info("Stripe no aceptó los métodos de pago de la factura suelta del plan %s: sin ellos", plan.id)
        inv = stripe.Invoice.create(**base, pending_invoice_items_behavior="exclude")
    try:
        for n in numeros:
            stripe.InvoiceItem.create(
                customer=plan.stripe_customer_id,
                invoice=_id(inv),
                amount=importe_de_pago(plan, n),
                currency=moneda,
                description=f"{NOMBRE_FORMACION} · pago {n} de {total}",
            )
        return stripe.Invoice.finalize_invoice(_id(inv), auto_advance=False)
    except Exception:
        try:
            stripe.Invoice.delete(_id(inv))
        except Exception:  # noqa: BLE001
            pass
        raise


async def _plan(plan_id: int, db_session: AsyncSession) -> PlanPagos:
    plan = (await db_session.execute(select(PlanPagos).where(PlanPagos.id == plan_id))).scalars().first()
    if plan is None:
        raise HTTPException(status_code=404, detail="Plan de pagos no encontrado")
    return plan


async def cobrar_lo_que_falta(plan_id: int, todas: bool, por: str, db_session: AsyncSession) -> dict:
    """Crea la factura suelta y devuelve el plan con `cobro` = {url, pagos,
    importe_cents}. Solo para planes que Stripe cortó."""
    plan = await _plan(plan_id, db_session)
    if plan.estado != "cancelado" or int(plan.cuotas_pagadas or 0) >= int(plan.cuotas or 0):
        raise HTTPException(
            status_code=409,
            detail="Este plan no está cortado: los pagos que faltan los sigue cobrando Stripe solo.",
        )
    if not plan.stripe_customer_id:
        raise HTTPException(status_code=409, detail="Este plan no tiene cliente de Stripe: cóbralo con un enlace de pago nuevo, desde su ficha.")
    # Primero, lo que dice Stripe ahora: si la suscripción ya tiene una factura
    # sin pagar de ese pago, no se crea otra para lo mismo (04/12/2026).
    await _sincronizar_en_blando(plan, db_session)
    faltan = pagos_sin_factura(plan)
    if not faltan:
        raise HTTPException(
            status_code=409,
            detail="No queda ningún pago sin enlace: el que debe ya tiene el suyo («Copiar enlace para pagar»).",
        )
    numeros = faltan if todas else faltan[:1]
    from src.services.payments.payments import _usar_stripe

    _usar_stripe()
    try:
        inv = await asyncio.to_thread(_crear_factura_suelta, plan, numeros)
    except Exception as exc:  # noqa: BLE001
        logger.exception("No se pudo crear la factura suelta del plan %s", plan.id)
        raise HTTPException(status_code=502, detail=f"Stripe no dejó crear la factura: {str(exc)[:300]}")
    url = str(_v(inv, "hosted_invoice_url", "") or "")
    importe = sum(importe_de_pago(plan, n) for n in numeros)
    extra = leer_extra(plan.cobros_extra or "{}")
    extra[_id(inv)] = {"n": numeros, "c": importe, "url": url, "at": _ahora(), "por": por, "estado": "abierta"}
    plan.cobros_extra = json.dumps(extra)
    await _guardar(plan, db_session)
    return {**resumen(plan), "cobro": {"url": url, "pagos": numeros, "importe_cents": importe}}


async def anular_cobro(plan_id: int, factura: str, db_session: AsyncSession) -> dict:
    """Anula en Stripe un enlace suelto aún sin pagar (para hacer otro)."""
    plan = await _plan(plan_id, db_session)
    extra = leer_extra(plan.cobros_extra or "{}")
    if factura not in extra or extra[factura].get("estado") != "abierta":
        raise HTTPException(status_code=404, detail="Ese enlace no está abierto")
    import stripe

    from src.services.payments.payments import _usar_stripe

    _usar_stripe()
    inv = await asyncio.to_thread(stripe.Invoice.retrieve, factura)
    if _v(inv, "status", "") == "paid":
        await _mirar_extras(plan)
        await _guardar(plan, db_session)
        raise HTTPException(status_code=409, detail="Ese enlace ya está pagado: no se puede anular.")
    try:
        await asyncio.to_thread(stripe.Invoice.void_invoice, factura)
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"Stripe no dejó anularlo: {str(exc)[:300]}")
    extra[factura] = {**extra[factura], "estado": "anulada"}
    plan.cobros_extra = json.dumps(extra)
    await _guardar(plan, db_session)
    return resumen(plan)


def _apuntar_extra_pagada(plan: PlanPagos, factura: str, inv: Any) -> bool:
    """Si esa factura suelta está pagada, apunta sus pagos. Devuelve si cambió."""
    extra = leer_extra(plan.cobros_extra or "{}")
    dato = extra.get(factura)
    if not dato or dato.get("estado") == "pagada":
        return False
    estado = _v(inv, "status", "")
    if estado == "paid":
        numeros = [int(n) for n in (dato.get("n") or [])]
        cents = [importe_de_pago(plan, n) for n in numeros]
        fecha = _iso(_v(_v(inv, "status_transitions"), "paid_at")) or _ahora()
        plan.facturas = json.dumps(anotar_extra(leer_facturas(plan.facturas), factura, numeros, cents, fecha))
        extra[factura] = {**dato, "estado": "pagada", "pagada_at": fecha}
    elif estado == "void":
        extra[factura] = {**dato, "estado": "anulada"}
    else:
        return False
    plan.cobros_extra = json.dumps(extra)
    if len(leer_facturas(plan.facturas)) >= int(plan.cuotas or 0):
        plan.estado = "completado"
        plan.fallo = ""
    return True


async def _mirar_extras(plan: PlanPagos) -> None:
    """Pregunta a Stripe por los enlaces sueltos abiertos. Hay que haber
    llamado a `_usar_stripe()`. Nunca lanza."""
    import stripe

    for factura in list(extras_abiertos(plan)):
        try:
            inv = await asyncio.to_thread(stripe.Invoice.retrieve, factura)
            _apuntar_extra_pagada(plan, factura, inv)
        except Exception:  # noqa: BLE001
            logger.info("No se pudo leer la factura suelta %s del plan %s", factura, plan.id)


async def _sincronizar_en_blando(plan: PlanPagos, db_session: AsyncSession) -> None:
    """Pone el plan al día con Stripe sin mandar correos (p. ej. para anular la
    factura repetida en cuanto se paga una). Nunca lanza."""
    try:
        from src.services.payments.payments import _usar_stripe

        if not plan.stripe_subscription_id:
            return
        _usar_stripe()
        await sincronizar(plan, db_session, avisar=False)
    except Exception:  # noqa: BLE001
        logger.info("No se pudo poner al día el plan %s", plan.id, exc_info=True)


async def comprobar_ahora(plan_id: int, db_session: AsyncSession) -> dict:
    from src.services.payments.payments import _usar_stripe

    plan = (await db_session.execute(select(PlanPagos).where(PlanPagos.id == plan_id))).scalars().first()
    if plan is None:
        raise HTTPException(status_code=404, detail="Plan de pagos no encontrado")
    _usar_stripe()
    try:
        return await sincronizar(plan, db_session)
    except Exception as exc:  # noqa: BLE001
        logger.exception("No se pudo comprobar el plan %s", plan_id)
        raise HTTPException(status_code=502, detail=f"Stripe no ha contestado: {exc}")


async def sincronizar_planes(db_session: AsyncSession) -> dict:
    """La tarea diaria. Solo NÚMEROS en lo que devuelve: sale en el registro
    de GitHub Actions, que es público."""
    from src.services.payments.payments import _usar_stripe

    hace_40 = (datetime.now(timezone.utc) - timedelta(days=40)).isoformat()
    from src.services.payments import pausa as PA

    planes = [
        p
        for p in (await db_session.execute(select(PlanPagos))).scalars().all()
        # Un plan cerrado a mano (devolución, baja: `cerrar_plan`) no se mira más.
        if not (getattr(p, "cerrado", "") or "")
        and (
            p.estado in VIVOS
            or (p.estado == "completado" and not p.stripe_schedule_id and (p.completado_at or "") >= hace_40)
            # Los cancelados que aún deben una cuota (03/12/2026): si la pagan por
            # su enlace, que se vea aunque los avisos de Stripe no estén puestos.
            or (p.estado == "cancelado" and PA.leer_impago(p.impago)["factura"])
            # Y los que tienen un enlace de «Cobrar lo que falta» sin pagar.
            or (p.estado == "cancelado" and extras_abiertos(p))
        )
    ]
    salida = {"revisados": 0, "al_dia": 0, "fallidos": 0, "completados": 0, "errores": 0}
    if not planes:
        return salida
    try:
        _usar_stripe()
    except Exception:  # noqa: BLE001
        salida["errores"] = len(planes)
        return salida
    for plan in planes:
        try:
            r = await sincronizar(plan, db_session, avisar=plan.estado != "cancelado")
            salida["revisados"] += 1
            clave = {"activo": "al_dia", "fallido": "fallidos", "completado": "completados"}.get(r["estado"])
            if clave:
                salida[clave] += 1
        except Exception:  # noqa: BLE001
            logger.exception("No se pudo sincronizar el plan %s", plan.id)
            salida["errores"] += 1
    return salida


# ── «Cerrar el plan» (17/12/2026) ──────────────────────────────────────────
#
# Pedido del usuario: «quita a Geannella, sale que no pagó pero ya está fuera
# de la formación, pausada y dinero devuelto». Un plan cerrado es un plan con
# el que ya no hay nada que hacer: no sale entre los que deben, no le llegan
# correos de cobro, la regla de los plazos no le pausa por él y la tarea diaria
# no le pregunta a Stripe por él. Se guarda quién y por qué (`plan.cerrado`).
#
# Con `en_stripe` (de serie, sí) además: para la suscripción si sigue viva
# (que no le cobre ni un pago más), anula las facturas de la suscripción que
# quedan sin pagar y los enlaces sueltos de «Cobrar lo que falta». Cada paso
# en blando: lo que Stripe no deje hacer se dice, y el plan se cierra igual.
# La devolución del dinero NO se hace aquí: eso es en Stripe.


def leer_cerrado(texto: str) -> Optional[dict]:
    try:
        d = json.loads(texto) if texto else None
    except (TypeError, ValueError):
        return None
    return d if isinstance(d, dict) and d.get("at") else None


async def cerrar_plan(plan_id: int, motivo: str, por: str, en_stripe: bool, db_session: AsyncSession) -> dict:
    plan = await _plan(plan_id, db_session)
    if leer_cerrado(getattr(plan, "cerrado", "") or ""):
        raise HTTPException(status_code=409, detail="Este plan ya está cerrado.")
    hecho: list[str] = []
    fallos: list[str] = []
    if en_stripe:
        import stripe

        from src.services.payments.payments import _usar_stripe

        _usar_stripe()
        sub_id = "" if sin_tarjeta(plan) else plan.stripe_subscription_id or ""
        if sub_id:
            try:
                sub = await asyncio.to_thread(stripe.Subscription.retrieve, sub_id)
                if _v(sub, "status", "") not in ("canceled", "incomplete_expired"):
                    await asyncio.to_thread(stripe.Subscription.cancel, sub_id)
                    hecho.append("Suscripción parada en Stripe: no se le cobra nada más.")
            except Exception as exc:  # noqa: BLE001
                fallos.append(f"No se pudo parar la suscripción: {str(exc)[:200]}")
            try:
                lista = await asyncio.to_thread(stripe.Invoice.list, subscription=sub_id, limit=24)
                for inv in _v(lista, "data", []) or []:
                    if _v(inv, "status", "") == "open":
                        try:
                            await asyncio.to_thread(stripe.Invoice.void_invoice, _id(inv))
                            hecho.append("Factura sin pagar anulada en Stripe.")
                        except Exception as exc:  # noqa: BLE001
                            fallos.append(f"No se pudo anular una factura: {str(exc)[:200]}")
            except Exception as exc:  # noqa: BLE001
                fallos.append(f"No se pudieron leer sus facturas: {str(exc)[:200]}")
        extra = leer_extra(plan.cobros_extra or "{}")
        for fid, v in extra.items():
            if v.get("estado") != "abierta":
                continue
            try:
                await asyncio.to_thread(stripe.Invoice.void_invoice, fid)
                extra[fid] = {**v, "estado": "anulada"}
                hecho.append("Enlace suelto de pago anulado.")
            except Exception as exc:  # noqa: BLE001
                fallos.append(f"No se pudo anular un enlace suelto: {str(exc)[:200]}")
        plan.cobros_extra = json.dumps(extra)
    plan.cerrado = json.dumps({"at": _ahora(), "por": por, "motivo": (motivo or "").strip()[:300]})
    plan.impago = "{}"
    plan.en_camino = ""
    await _guardar(plan, db_session)
    try:
        from src.services.payments import pausa as PA

        PA.olvidar()
    except Exception:  # noqa: BLE001
        pass
    return {"hecho": hecho, "fallos": fallos}


async def reabrir_plan(plan_id: int, db_session: AsyncSession) -> None:
    """Deshace «Cerrar el plan» en la escuela (lo de Stripe no vuelve)."""
    plan = await _plan(plan_id, db_session)
    plan.cerrado = ""
    await _guardar(plan, db_session)
