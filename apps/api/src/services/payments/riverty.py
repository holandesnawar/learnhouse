"""
Riverty por Mollie: entrar hoy y pagar después (24/12/2026).

El usuario activó Riverty en su cuenta de Mollie. Sus enlaces de pago hechos a
mano no lo ofrecen («Buy now, pay later-methoden zijn alleen beschikbaar voor
Payment Links die via de API zijn aangemaakt»), así que va por la API.

⚠️ Por Mollie, Riverty solo ofrece pagar en 30 días, en UN pago (comprobado por
el usuario con la clave de verdad el 24/12). «Betaal in 3» y «Deelbetalingen» de
riverty.com son otros productos, que se contratan aparte. Para 3 pagos por
Mollie está in3. A nosotros nos paga Mollie el total; el riesgo es de Riverty.

Cómo va
-------
1. El equipo crea el enlace en la ficha («Riverty · 597 €»). Es la reserva de
   siempre de «Otro importe» (`reservas.crear_enlace`) con `m: "riverty"`
   firmado en el enlace.
2. Al abrirlo, una página nuestra pide la dirección (Mollie la exige para
   Riverty) y `crear_pago` crea el pago en Mollie y lleva a la persona a su
   página, donde Riverty dice al momento si lo aprueba.
3. Mollie avisa (`POST /payments/mollie/aviso`, solo manda el id: el estado se
   le PREGUNTA a Mollie, así un aviso inventado no hace nada). Aprobado es
   `authorized`: aún no hay dinero, hay que COBRARLO («capture», solo entero).
   Cobrado es `paid`.
4. Con `paid` se apunta en la misma reserva (`reservas.atender_pago`): cuenta,
   correo de contraseña, venta… lo de siempre. Y la factura NAWAR-XXXX la emite
   Stripe marcada como pagada por fuera (`_create_post_hoc_invoice`).

Tres caminos llegan a `procesar`, y los tres pueden repetirse: el aviso, la
vuelta de la persona y la tarea diaria (`repasar`).

Lo que cuida
------------
- Antes de cobrar mira que la reserva siga pendiente: si ya pagó por otro lado,
  no se cobra y la autorización se suelta.
- La factura se reclama con `reserva_pago.factura` (UPDATE condicionado).
- En Países Bajos no se puede cobrar un recargo por este método.
- Sin `LEARNHOUSE_MOLLIE_API_KEY` no existe: el botón no sale. Con una clave de
  pruebas (`test_…`) solo lo ven los administradores: ese pago de mentira da
  acceso de verdad y sale como venta, pero no emite factura.

⚠️ La documentación de Mollie no se puede abrir desde el entorno de desarrollo
(solo lo que enseña el buscador) y no se ha probado contra Mollie de verdad.
Si algo falla, el motivo de Mollie sale tal cual en el registro.
"""

from __future__ import annotations

import asyncio
import logging
import os
import re
from datetime import datetime, timedelta, timezone
from typing import Any, Optional
from urllib.parse import quote

import httpx
from fastapi import HTTPException
from sqlalchemy import update
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.reservas import ReservaPago, ReservaPlaza

logger = logging.getLogger(__name__)

METODO = "riverty"
API = "https://api.mollie.com/v2"
MINIMO_CENTS = 500
#: Países que admite Riverty por Mollie y lo máximo en cada uno.
MAXIMO_CENTS = {"NL": 250_000, "BE": 125_000, "DE": 150_000, "AT": 150_000}
CONCEPTO = "Formación Nawar A0-A1"
TIPO_VUELTA = "riverty-vuelta"


def clave() -> str:
    return (os.environ.get("LEARNHOUSE_MOLLIE_API_KEY") or "").strip()


def en_pruebas() -> bool:
    return clave().startswith("test_")


def disponible(es_admin: bool) -> bool:
    return bool(clave()) and (es_admin or not en_pruebas())


# ── hablar con Mollie ──────────────────────────────────────────────────────


class FalloMollie(Exception):
    def __init__(self, status: int, detalle: str, campo: str = ""):
        super().__init__(f"{status} {detalle}")
        self.status, self.detalle, self.campo = status, detalle, campo


async def _mollie(metodo: str, ruta: str, cuerpo: Optional[dict] = None, idem: str = "") -> dict:
    cabeceras = {"Authorization": f"Bearer {clave()}"}
    if idem:
        cabeceras["Idempotency-Key"] = idem
    try:
        async with httpx.AsyncClient(timeout=20) as cliente:
            r = await cliente.request(metodo, f"{API}{ruta}", json=cuerpo, headers=cabeceras)
    except httpx.HTTPError as exc:
        raise FalloMollie(0, f"Mollie no contesta ({type(exc).__name__})") from exc
    try:
        datos = r.json() if r.content else {}
    except ValueError:
        datos = {}
    if r.status_code >= 400:
        raise FalloMollie(r.status_code, str(datos.get("detail") or datos.get("title") or r.reason_phrase), str(datos.get("field") or ""))
    return datos if isinstance(datos, dict) else {}


def _importe(cents: int, moneda: str = "eur") -> dict:
    return {"currency": moneda.upper(), "value": f"{int(cents) / 100:.2f}"}


def a_cents(importe: Any) -> int:
    try:
        return int(round(float((importe or {}).get("value") or 0) * 100))
    except (TypeError, ValueError, AttributeError):
        return 0


# ── los datos del formulario ───────────────────────────────────────────────


def limpiar_direccion(d: dict, importe_cents: int) -> dict:
    """Lo que Mollie exige para Riverty, limpio. ValueError con un texto que se
    le puede enseñar a la persona. Pura."""
    corto = lambda k, n: re.sub(r"\s+", " ", str(d.get(k) or "")).strip()[:n]  # noqa: E731
    nombre, apellidos = corto("nombre", 60), corto("apellidos", 60)
    calle, cp, ciudad = corto("calle", 100), corto("cp", 12).upper(), corto("ciudad", 80)
    pais = corto("pais", 2).upper()
    if not nombre or not apellidos:
        raise ValueError("Escribe tu nombre y tus apellidos, como en tu documento.")
    if not calle or not re.search(r"\d", calle):
        raise ValueError("Escribe la calle con el número de tu casa.")
    if not cp or not ciudad:
        raise ValueError("Falta el código postal o la ciudad.")
    if pais not in MAXIMO_CENTS:
        raise ValueError("Riverty solo está disponible si vives en Países Bajos, Bélgica, Alemania o Austria.")
    if pais == "NL":
        m = re.fullmatch(r"(\d{4})\s?([A-Z]{2})", cp)
        if not m:
            raise ValueError("El código postal de Países Bajos son 4 números y 2 letras, por ejemplo 1234 AB.")
        cp = f"{m.group(1)} {m.group(2)}"
    if not MINIMO_CENTS <= int(importe_cents) <= MAXIMO_CENTS[pais]:
        raise ValueError("Ese importe no se puede pagar con Riverty en tu país.")
    return {"givenName": nombre, "familyName": apellidos, "streetAndNumber": calle, "postalCode": cp, "city": ciudad, "country": pais}


def cuerpo_del_pago(*, importe_cents: int, moneda: str, direccion: dict, email: str, telefono: str, metadatos: dict, vuelta: str, aviso: str) -> dict:
    """Lo que se le manda a Mollie. Pura."""
    persona = {**direccion, "email": email}
    tel = re.sub(r"[^\d+]", "", telefono or "")
    # Solo en formato internacional: con otro, Mollie rechazaría el pago entero.
    if re.fullmatch(r"\+[1-9]\d{7,14}", tel):
        persona["phone"] = tel
    return {
        "method": METODO,
        "amount": _importe(importe_cents, moneda),
        "description": CONCEPTO,
        "captureMode": "manual",
        "redirectUrl": vuelta,
        "webhookUrl": aviso,
        "locale": "es_ES",
        "billingAddress": persona,
        "lines": [
            {
                "type": "digital",
                "description": CONCEPTO,
                "quantity": 1,
                "unitPrice": _importe(importe_cents, moneda),
                "totalAmount": _importe(importe_cents, moneda),
            }
        ],
        "metadata": metadatos,
    }


# ── la persona ─────────────────────────────────────────────────────────────


def _secreto() -> str:
    from config.config import get_learnhouse_config

    return get_learnhouse_config().security_config.auth_jwt_secret_key


def pagina(token: str, reserva: ReservaPlaza, importe_cents: int, otro: str, fallo: str = "") -> str:
    """La página de la escuela que pide la dirección. `otro`: el mismo enlace
    por la caja de siempre, para quien prefiera tarjeta, iDEAL o Klarna."""
    from src.services.payments.payments import _academy_url

    q = lambda v: quote(str(v or ""), safe="")  # noqa: E731
    return (
        f"{_academy_url()}/auth/matricula-formacion-nawar-a0-a1?riverty={q(token)}&otro={q(otro)}"
        f"&amt={importe_cents}&cur={reserva.currency or 'eur'}&em={q(reserva.email)}"
        f"&no={q(reserva.first_name)}&ap={q(reserva.last_name)}" + (f"&fallo={q(fallo)}" if fallo else "")
    )


def enlace_normal(datos: dict) -> str:
    """El mismo enlace sin Riverty: abre la caja de Stripe."""
    from src.services.payments.enlace import TIPO_RESERVA, firmar

    return firmar({"r": datos.get("r"), "i": datos.get("i"), "e": datos.get("e"), "a": datos.get("a"), "t": TIPO_RESERVA}, _secreto())


async def cerrar_anterior(pago: ReservaPago) -> bool:
    """Cierra un pago de Mollie que se quedó a medias. False = no se ha podido
    (sigue contando si al final se paga)."""
    try:
        p = await _mollie("GET", f"/payments/{pago.stripe_session_id}")
        estado = p.get("status")
        if estado in ("authorized", "paid"):
            raise HTTPException(status_code=409, detail="Tu pago con Riverty ya está aprobado. Revisa tu correo en unos minutos")
        if estado in ("canceled", "expired", "failed"):
            return True
        if p.get("isCancelable"):
            await _mollie("DELETE", f"/payments/{pago.stripe_session_id}")
            return True
    except FalloMollie as exc:
        logger.warning("Riverty: no se pudo cerrar el pago anterior %s: %s", pago.id, exc)
    return False


async def crear_pago(token: str, formulario: dict, db_session: AsyncSession) -> str:
    """Crea el pago en Mollie y devuelve la dirección a la que ir."""
    from src.services.payments import reservas as R
    from src.services.payments.enlace import firmar
    from src.services.payments.payments import _academy_url

    if not clave():
        raise HTTPException(status_code=503, detail="Ahora mismo no se puede pagar con Riverty")
    datos, reserva, importe = await R.comprobar_enlace(token, db_session)
    if datos.get("m") != METODO:
        raise HTTPException(status_code=400, detail="Este enlace no es de Riverty")
    try:
        direccion = limpiar_direccion(formulario, importe)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    await R.cerrar_pendientes(reserva, db_session)
    await _cliente_para_la_factura(reserva, direccion)

    pago = ReservaPago(
        reserva_id=int(reserva.id or 0),
        tipo=R.tipo_de_pago(reserva.total_cents, reserva.pagado_cents, importe),
        importe_cents=importe,
        currency=reserva.currency or "eur",
        estado="pendiente",
        creado_por=str(datos.get("a") or "")[:120],
        created_at=R._ahora(),
    )
    db_session.add(pago)
    db_session.add(reserva)
    await db_session.commit()
    await db_session.refresh(pago)

    academy = _academy_url()
    # El enlace de la persona va dentro, para poder volver a él si no lo aprueban.
    vuelta = firmar({"rp": pago.id, "k": token, "t": TIPO_VUELTA}, _secreto())
    try:
        p = await _mollie(
            "POST",
            "/payments",
            cuerpo_del_pago(
                importe_cents=importe,
                moneda=reserva.currency or "eur",
                direccion=direccion,
                email=reserva.email,
                telefono=reserva.phone,
                metadatos={"reserva_pago_id": str(pago.id), "reserva_id": str(reserva.id)},
                vuelta=f"{academy}/api/v1/payments/riverty/vuelta/{vuelta}",
                aviso=f"{academy}/api/v1/payments/mollie/aviso",
            ),
            idem=f"nawar-reserva-pago-{pago.id}",
        )
        ir_a = ((p.get("_links") or {}).get("checkout") or {}).get("href") or ""
        if not p.get("id") or not ir_a:
            raise FalloMollie(502, "Mollie no ha devuelto la página de pago")
    except FalloMollie as exc:
        logger.error("Riverty: Mollie rechazó el pago %s: %s (campo: %s)", pago.id, exc, exc.campo)
        pago.estado = "caducado"
        db_session.add(pago)
        await db_session.commit()
        if exc.status == 422:
            texto = (
                "Riverty no acepta esa dirección. Revísala, por favor."
                if exc.campo.startswith("billingAddress")
                else "Riverty no puede aceptar este pago. Puedes pagar con tarjeta, iDEAL o Klarna."
            )
            raise HTTPException(status_code=400, detail=texto)
        raise HTTPException(status_code=502, detail="Riverty no contesta ahora mismo. Prueba en unos minutos o paga con otro método.")

    pago.stripe_session_id = str(p["id"])[:255]
    db_session.add(pago)
    await db_session.commit()
    return ir_a


async def _cliente_para_la_factura(reserva: ReservaPlaza, direccion: dict) -> None:
    """El cliente de Stripe, para emitirle la factura al cobrar. En blando."""
    try:
        import stripe

        from src.services.payments.payments import _usar_stripe

        _usar_stripe()
        datos = {
            "email": reserva.email,
            "name": f"{direccion['givenName']} {direccion['familyName']}",
            "address": {
                "line1": direccion["streetAndNumber"], "postal_code": direccion["postalCode"],
                "city": direccion["city"], "country": direccion["country"],
            },
        }
        if reserva.stripe_customer_id:
            await asyncio.to_thread(stripe.Customer.modify, reserva.stripe_customer_id, **datos)
        else:
            c = await asyncio.to_thread(
                stripe.Customer.create, **datos, phone=reserva.phone or None,
                metadata={"source": "riverty", "reserva_id": str(reserva.id)},
            )
            reserva.stripe_customer_id = c.id
    except Exception:  # noqa: BLE001
        logger.exception("Riverty: no se pudo preparar el cliente de Stripe de la reserva %s", reserva.id)


# ── qué ha pasado ──────────────────────────────────────────────────────────


async def procesar(mollie_id: str, db_session: AsyncSession) -> str:
    """Le pregunta a Mollie cómo va un pago y hace lo que toque. Devuelve
    'pagado' | 'esperando' | 'fallido' (Riverty no lo aprueba) | 'cancelado'
    (la persona lo dejó o caducó) | 'desconocido'. Se puede repetir."""
    if not re.fullmatch(r"tr_[A-Za-z0-9]{4,60}", mollie_id or "") or not clave():
        return "desconocido"
    pago = (
        await db_session.execute(
            select(ReservaPago).where(ReservaPago.stripe_session_id == mollie_id).execution_options(populate_existing=True)
        )
    ).scalars().first()
    if pago is None:
        return "desconocido"
    pago_id = int(pago.id or 0)

    p = await _mollie("GET", f"/payments/{mollie_id}")
    if p.get("status") == "authorized":
        if not await _aun_hace_falta(pago, db_session):
            logger.error("Riverty: el pago %s se aprobó pero la reserva ya no lo necesita: no se cobra", pago_id)
            try:
                await _mollie("POST", f"/payments/{mollie_id}/release-authorization")
            except FalloMollie as exc:
                logger.warning("Riverty: no se pudo soltar la autorización de %s: %s", pago_id, exc)
            return "fallido"
        try:
            # Sin importe, Mollie cobra todo. Riverty no admite cobros parciales.
            await _mollie("POST", f"/payments/{mollie_id}/captures", {"description": CONCEPTO}, idem=f"nawar-cobro-{pago_id}")
        except FalloMollie as exc:
            # 422: ya se había cobrado (el aviso y la vuelta a la vez).
            if exc.status != 422:
                raise
            logger.warning("Riverty: el cobro de %s contestó %s", pago_id, exc)
        p = await _mollie("GET", f"/payments/{mollie_id}")

    estado = p.get("status")
    if estado == "paid":
        await _cobrado(pago_id, a_cents(p.get("amount")), db_session)
        return "pagado"
    if estado in ("canceled", "expired", "failed"):
        await db_session.execute(
            update(ReservaPago).where(ReservaPago.id == pago_id).where(ReservaPago.estado == "pendiente").values(estado="caducado")
        )
        await db_session.commit()
        return "fallido" if estado == "failed" else "cancelado"
    return "esperando"


async def _aun_hace_falta(pago: ReservaPago, db_session: AsyncSession) -> bool:
    from src.services.payments.payments import ya_pago_la_formacion

    r = (
        await db_session.execute(select(ReservaPlaza).where(ReservaPlaza.id == pago.reserva_id).execution_options(populate_existing=True))
    ).scalars().first()
    if r is None or r.estado != "abierta":
        return False
    if int(r.total_cents or 0) - int(r.pagado_cents or 0) < int(pago.importe_cents or 0):
        return False
    return not await ya_pago_la_formacion(r.email, db_session)


async def _cobrado(pago_id: int, cents: int, db_session: AsyncSession) -> None:
    from src.services.payments.reservas import atender_pago

    try:
        await atender_pago(pago_id, cents, db_session)
    finally:
        # Aunque el correo de bienvenida haya fallado (503 y Mollie repite el
        # aviso), la factura sale una vez.
        await _factura(pago_id, cents, db_session)


async def _factura(pago_id: int, cents: int, db_session: AsyncSession) -> None:
    from src.services.payments.payments import _create_post_hoc_invoice

    res = await db_session.execute(
        update(ReservaPago).where(ReservaPago.id == pago_id).where(ReservaPago.factura == "").values(factura="emitiendo")
    )
    await db_session.commit()
    if not (res.rowcount or 0):
        return
    if en_pruebas():
        # Un pago de mentira no gasta un número de factura de verdad.
        await db_session.execute(update(ReservaPago).where(ReservaPago.id == pago_id).values(factura="prueba"))
        await db_session.commit()
        return
    cliente = (
        await db_session.execute(
            select(ReservaPlaza.stripe_customer_id).join(ReservaPago, ReservaPago.reserva_id == ReservaPlaza.id).where(ReservaPago.id == pago_id)  # type: ignore[arg-type]
        )
    ).scalar_one_or_none()
    if cliente:
        r = await asyncio.to_thread(_create_post_hoc_invoice, cliente, cents, "eur", CONCEPTO)
    else:
        r = {"ok": False, "error": "sin cliente de Stripe"}
    if not r.get("ok"):
        logger.error("Riverty: la factura del pago %s no ha salido: %s", pago_id, r.get("error"))
    marca = r.get("numero") or r.get("invoice_id") or "fallo"
    await db_session.execute(update(ReservaPago).where(ReservaPago.id == pago_id).values(factura=str(marca)[:60]))
    await db_session.commit()


async def vuelta(token: str, db_session: AsyncSession) -> str:
    """La persona vuelve de Riverty: a qué página va."""
    from src.services.payments.enlace import verificar
    from src.services.payments.payments import _academy_url

    academy = _academy_url()
    datos = verificar(token, _secreto()) or {}
    if datos.get("t") != TIPO_VUELTA:
        return f"{academy}/auth/bienvenido"
    pago = (await db_session.execute(select(ReservaPago).where(ReservaPago.id == int(datos.get("rp") or 0)))).scalars().first()
    if pago is None:
        return f"{academy}/auth/bienvenido"
    reserva_id = pago.reserva_id
    try:
        como = await procesar(pago.stripe_session_id, db_session)
    except Exception:  # noqa: BLE001 — el aviso de Mollie lo termina
        logger.exception("Riverty: la vuelta del pago %s no se pudo mirar", datos.get("rp"))
        como = "esperando"
    reserva = (
        await db_session.execute(select(ReservaPlaza).where(ReservaPlaza.id == reserva_id).execution_options(populate_existing=True))
    ).scalars().first()
    if como in ("fallido", "cancelado") and reserva is not None and reserva.estado == "abierta":
        suyo = verificar(str(datos.get("k") or ""), _secreto()) or {}
        if suyo.get("r") == reserva.id:
            falta = int(reserva.total_cents or 0) - int(reserva.pagado_cents or 0)
            return pagina(str(datos["k"]), reserva, min(int(suyo.get("i") or 0), falta), enlace_normal(suyo), fallo=como)
    if reserva is not None and reserva.estado == "abierta" and int(reserva.pagado_cents or 0) > 0:
        falta = int(reserva.total_cents or 0) - int(reserva.pagado_cents or 0)
        return f"{academy}/auth/bienvenido?reserva=1&pag={reserva.pagado_cents}&pend={falta}&cur={reserva.currency or 'eur'}"
    return f"{academy}/auth/bienvenido"


async def repasar(db_session: AsyncSession) -> dict:
    """La red de cada mañana: pagos a medias de los últimos 30 días, por si un
    aviso no llegó. Solo números."""
    if not clave():
        return {"mirados": 0}
    desde = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
    ids = [
        str(i)
        for i in (
            await db_session.execute(
                select(ReservaPago.stripe_session_id)
                .where(ReservaPago.estado == "pendiente")
                .where(ReservaPago.stripe_session_id.like("tr\\_%", escape="\\"))  # type: ignore[attr-defined]
                .where(ReservaPago.created_at >= desde)
            )
        ).scalars().all()
    ]
    cuenta: dict[str, int] = {"mirados": len(ids)}
    for i in ids:
        try:
            r = await procesar(i, db_session)
        except Exception:  # noqa: BLE001
            logger.exception("Riverty: el repaso de un pago falló")
            await db_session.rollback()
            r = "error"
        cuenta[r] = cuenta.get(r, 0) + 1
    return cuenta
