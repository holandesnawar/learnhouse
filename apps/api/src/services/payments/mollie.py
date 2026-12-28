"""
Financiar por Mollie: in3 y Riverty (y Billink o Alma si se activan) (24/12/2026).

Empezó siendo solo Riverty. Los enlaces de pago hechos a mano en Mollie no
ofrecen estas formas de pago («Buy now, pay later-methoden zijn alleen
beschikbaar voor Payment Links die via de API zijn aangemaakt»): van por la API.

**Qué se ofrece lo decide la cuenta de Mollie**, no el código: se le pregunta
qué métodos tiene activos para ese importe y ese país (`metodos_para`) y la
persona elige en nuestra página. Activar otro en Mollie basta para que salga (si
está en `METODOS`). Billie y Mondu no están: son para empresas. Klarna tampoco:
va por Stripe, con Scalapay (decisión del usuario: cada una en un solo sitio).

⚠️ Por Mollie, Riverty es UN pago en 30 días (comprobado por el usuario con la
clave de verdad el 24/12). No es por el importe: «Betaal in 3» y
«Deelbetalingen» de riverty.com se contratan aparte. Para 3 pagos: in3.

Cómo va
-------
1. El equipo crea el enlace en la ficha con el importe que quiera. Es la reserva
   de siempre de «Otro importe» (`reservas.crear_enlace`) con `m: "mollie"`
   firmado en el enlace (los primeros llevan `m: "riverty"`: valen igual).
2. Al abrirlo, una página nuestra pide la dirección (Mollie la exige) y cómo
   quiere pagar; `crear_pago` crea el pago en Mollie y lleva a la persona allí,
   donde Riverty, in3… dicen al momento si lo aprueban.
3. Mollie avisa (`POST /payments/mollie/aviso`, solo manda el id: el estado se
   le PREGUNTA a Mollie, así un aviso inventado no hace nada). Con los de
   `manual`, aprobado es `authorized`: aún no hay dinero, hay que COBRARLO
   («capture», entero). in3 y Alma pasan a `paid` solos.
4. Con `paid` se apunta en la misma reserva (`reservas.atender_pago`): cuenta,
   correo de contraseña, venta… lo de siempre. Y la factura NAWAR-XXXX la emite
   Stripe marcada como pagada por fuera (`_create_post_hoc_invoice`).

Mollie nos paga el total; si la persona no paga, el riesgo es de quien financia.
Tres caminos llegan a `procesar`, y los tres pueden repetirse: el aviso, la
vuelta de la persona y la tarea diaria (`repasar`).

Lo que cuida
------------
- Antes de cobrar mira que la reserva siga pendiente: si ya pagó por otro lado,
  no se cobra y la autorización se suelta.
- La factura se reclama con `reserva_pago.factura` (UPDATE condicionado).
- En Países Bajos no se puede cobrar un recargo por estos métodos.
- Sin `LEARNHOUSE_MOLLIE_API_KEY` no existe: el botón no sale. Con una clave de
  pruebas (`test_…`) solo lo ven los administradores: ese pago de mentira da
  acceso de verdad y sale como venta, pero no emite factura.

⚠️ La documentación de Mollie no se puede abrir desde el entorno de desarrollo
(solo lo que enseña el buscador). Si algo falla, el motivo de Mollie sale tal
cual en el registro.
"""

from __future__ import annotations

import asyncio
import logging
import os
import re
import time
from datetime import datetime, timedelta, timezone
from typing import Any, Optional
from urllib.parse import quote, urlencode

import httpx
from src.services.payments.nombre import NOMBRE_FORMACION
from fastapi import HTTPException
from sqlalchemy import update
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.reservas import ReservaPago, ReservaPlaza

logger = logging.getLogger(__name__)

METODO = "mollie"
#: Lo que puede llevar firmado un enlace. "riverty": los del 24/12 por la mañana.
METODOS_DEL_ENLACE = ("mollie", "riverty")
API = "https://api.mollie.com/v2"
MINIMO_CENTS = 500
MAXIMO_CENTS = 500_000
CONCEPTO = NOMBRE_FORMACION
TIPO_VUELTA = "riverty-vuelta"

#: Las financiaciones para personas que puede ofrecer Mollie, en el orden en que
#: se enseñan. `manual`: se aprueba primero y lo cobramos nosotros (Riverty y
#: Billink lo exigen). `linea`: lo que lee la persona.
METODOS: dict[str, dict] = {
    "in3": {"nombre": "in3", "linea": "En 3 pagos sin intereses: hoy, en 30 días y en 60 días.", "manual": False},
    "alma": {"nombre": "Alma", "linea": "En varios pagos, con tu tarjeta.", "manual": False},
    "riverty": {"nombre": "Riverty", "linea": "Un solo pago, dentro de 30 días.", "manual": True},
    "billink": {"nombre": "Billink", "linea": "Un solo pago, más adelante.", "manual": True},
}
PAISES = ("NL", "BE", "DE", "AT", "ES", "FR", "IT", "LU", "PT")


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


# ── qué hay activo en Mollie ───────────────────────────────────────────────

_CACHE: dict[tuple, tuple[float, list[dict]]] = {}
_CACHE_SEG = 300


def leer_metodos(datos: Any) -> list[dict]:
    """De la respuesta de Mollie, las financiaciones que ofrecemos. Pura."""
    vistos = {}
    for m in ((datos or {}).get("_embedded") or {}).get("methods") or []:
        if m.get("id") in METODOS and m.get("status") != "rejected":
            vistos[m["id"]] = {
                "id": m["id"],
                "nombre": METODOS[m["id"]]["nombre"],
                "linea": METODOS[m["id"]]["linea"],
                "min_cents": a_cents(m.get("minimumAmount")),
                "max_cents": a_cents(m.get("maximumAmount")),
            }
    return [vistos[k] for k in METODOS if k in vistos]


async def metodos_para(importe_cents: int = 0, pais: str = "") -> list[dict]:
    """Lo que Mollie deja financiar con ese importe y en ese país. Sin importe
    ni país, todo lo activo. FalloMollie si no contesta."""
    # La clave entra en la caché: al pasar de pruebas a real cambia la lista.
    marca = (clave(), int(importe_cents), pais)
    ahora = time.monotonic()
    guardado = _CACHE.get(marca)
    if guardado and ahora - guardado[0] < _CACHE_SEG:
        return guardado[1]
    q: dict[str, str] = {}
    if importe_cents:
        q |= {"amount[value]": _importe(importe_cents)["value"], "amount[currency]": "EUR"}
    if pais:
        q["billingCountry"] = pais
    lista = leer_metodos(await _mollie("GET", "/methods" + (f"?{urlencode(q)}" if q else "")))
    if len(_CACHE) > 200:
        _CACHE.clear()
    _CACHE[marca] = (ahora, lista)
    return lista


async def activos_en_blando() -> Optional[list[dict]]:
    """Para el panel. None = Mollie no contesta (no es lo mismo que ninguno)."""
    if not clave():
        return []
    try:
        return await metodos_para()
    except FalloMollie as exc:
        logger.warning("Mollie: no se pudo leer qué métodos hay activos: %s", exc)
        return None


def cabe(metodo: dict, cents: int) -> bool:
    return cents >= metodo["min_cents"] and (not metodo["max_cents"] or cents <= metodo["max_cents"])


async def comprobar_importe(cents: int) -> None:
    """Al crear el enlace: que haya alguna forma de financiar ese importe."""
    if not MINIMO_CENTS <= cents <= MAXIMO_CENTS:
        raise HTTPException(status_code=400, detail="Se puede financiar de 5 € a 5.000 €")
    activos = await activos_en_blando()
    if activos is None:
        return
    if not activos:
        raise HTTPException(status_code=400, detail="En Mollie no hay ninguna financiación activa todavía")
    if not any(cabe(m, cents) for m in activos):
        raise HTTPException(status_code=400, detail="Con ese importe no se puede usar ninguna de las financiaciones activas en Mollie")


async def metodos_del_enlace(token: str, pais: str, db_session: AsyncSession) -> list[dict]:
    """Lo que se le ofrece a la persona en nuestra página."""
    from src.services.payments import reservas as R

    datos, _reserva, importe = await R.comprobar_enlace(token, db_session)
    if datos.get("m") not in METODOS_DEL_ENLACE or not clave():
        raise HTTPException(status_code=400, detail="Este enlace no es para financiar el pago")
    if pais not in PAISES:
        return []
    try:
        lista = await metodos_para(importe, pais)
    except FalloMollie as exc:
        logger.error("Mollie: no se pudieron leer los métodos: %s", exc)
        raise HTTPException(status_code=502, detail="No se han podido cargar las opciones. Prueba otra vez en un momento.")
    return [{k: m[k] for k in ("id", "nombre", "linea")} for m in lista]


# ── los datos del formulario ───────────────────────────────────────────────


def limpiar_direccion(d: dict) -> dict:
    """La dirección que exige Mollie, limpia. ValueError con un texto que se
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
    if pais not in PAISES:
        raise ValueError("Elige el país donde vives.")
    if pais == "NL":
        m = re.fullmatch(r"(\d{4})\s?([A-Z]{2})", cp)
        if not m:
            raise ValueError("El código postal de Países Bajos son 4 números y 2 letras, por ejemplo 1234 AB.")
        cp = f"{m.group(1)} {m.group(2)}"
    return {"givenName": nombre, "familyName": apellidos, "streetAndNumber": calle, "postalCode": cp, "city": ciudad, "country": pais}


def cuerpo_del_pago(*, metodo: str, importe_cents: int, moneda: str, direccion: dict, email: str, telefono: str, metadatos: dict, vuelta: str, aviso: str) -> dict:
    """Lo que se le manda a Mollie. Pura."""
    persona = {**direccion, "email": email}
    tel = re.sub(r"[^\d+]", "", telefono or "")
    # Solo en formato internacional: con otro, Mollie rechazaría el pago entero.
    if re.fullmatch(r"\+[1-9]\d{7,14}", tel):
        persona["phone"] = tel
    return {
        "method": metodo,
        "amount": _importe(importe_cents, moneda),
        "description": CONCEPTO,
        **({"captureMode": "manual"} if METODOS[metodo]["manual"] else {}),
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


def pagina(token: str, reserva: ReservaPlaza, importe_cents: int, otro: str, fallo: str = "", metodo: str = "") -> str:
    """La página de la escuela que pide la dirección. `otro`: el mismo enlace
    por la caja de siempre, para quien prefiera tarjeta, iDEAL o Klarna."""
    from src.services.payments.payments import _academy_url

    q = lambda v: quote(str(v or ""), safe="")  # noqa: E731
    return (
        f"{_academy_url()}/auth/matricula-formacion-nawar-a0-a1?financiar={q(token)}&otro={q(otro)}"
        f"&amt={importe_cents}&cur={reserva.currency or 'eur'}&em={q(reserva.email)}"
        f"&no={q(reserva.first_name)}&ap={q(reserva.last_name)}" + (f"&fallo={q(fallo)}&met={q(metodo)}" if fallo else "")
    )


def enlace_normal(datos: dict) -> str:
    """El mismo enlace sin financiar: abre la caja de Stripe."""
    from src.services.payments.enlace import TIPO_RESERVA, firmar

    return firmar({"r": datos.get("r"), "i": datos.get("i"), "e": datos.get("e"), "a": datos.get("a"), "t": TIPO_RESERVA}, _secreto())


async def cerrar_anterior(pago: ReservaPago) -> bool:
    """Cierra un pago de Mollie que se quedó a medias. False = no se ha podido
    (sigue contando si al final se paga)."""
    try:
        p = await _mollie("GET", f"/payments/{pago.stripe_session_id}")
        estado = p.get("status")
        if estado in ("authorized", "paid"):
            raise HTTPException(status_code=409, detail="Tu pago ya está aprobado. Revisa tu correo en unos minutos")
        if estado in ("canceled", "expired", "failed"):
            return True
        if p.get("isCancelable"):
            await _mollie("DELETE", f"/payments/{pago.stripe_session_id}")
            return True
    except FalloMollie as exc:
        logger.warning("Mollie: no se pudo cerrar el pago anterior %s: %s", pago.id, exc)
    return False


async def crear_pago(token: str, formulario: dict, db_session: AsyncSession) -> str:
    """Crea el pago en Mollie y devuelve la dirección a la que ir."""
    from src.services.payments import reservas as R
    from src.services.payments.enlace import firmar
    from src.services.payments.payments import _academy_url

    if not clave():
        raise HTTPException(status_code=503, detail="Ahora mismo no se puede financiar el pago")
    datos, reserva, importe = await R.comprobar_enlace(token, db_session)
    if datos.get("m") not in METODOS_DEL_ENLACE:
        raise HTTPException(status_code=400, detail="Este enlace no es para financiar el pago")
    metodo = str(formulario.get("metodo") or "riverty")
    if metodo not in METODOS:
        raise HTTPException(status_code=400, detail="Elige cómo quieres pagar")
    nombre = METODOS[metodo]["nombre"]
    try:
        direccion = limpiar_direccion(formulario)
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
    vuelta = firmar({"rp": pago.id, "k": token, "m": metodo, "t": TIPO_VUELTA}, _secreto())
    try:
        p = await _mollie(
            "POST",
            "/payments",
            cuerpo_del_pago(
                metodo=metodo,
                importe_cents=importe,
                moneda=reserva.currency or "eur",
                direccion=direccion,
                email=reserva.email,
                telefono=reserva.phone,
                metadatos={"reserva_pago_id": str(pago.id), "reserva_id": str(reserva.id)},
                vuelta=f"{academy}/api/v1/payments/financiar/vuelta/{vuelta}",
                aviso=f"{academy}/api/v1/payments/mollie/aviso",
            ),
            idem=f"nawar-reserva-pago-{pago.id}",
        )
        ir_a = ((p.get("_links") or {}).get("checkout") or {}).get("href") or ""
        if not p.get("id") or not ir_a:
            raise FalloMollie(502, "Mollie no ha devuelto la página de pago")
    except FalloMollie as exc:
        logger.error("Mollie rechazó el pago %s con %s: %s (campo: %s)", pago.id, metodo, exc, exc.campo)
        pago.estado = "caducado"
        db_session.add(pago)
        await db_session.commit()
        if exc.status == 422:
            texto = (
                f"{nombre} no acepta esa dirección. Revísala, por favor."
                if exc.campo.startswith("billingAddress")
                else f"{nombre} no puede aceptar este pago. Elige otra forma de pagar."
            )
            raise HTTPException(status_code=400, detail=texto)
        raise HTTPException(status_code=502, detail=f"{nombre} no contesta ahora mismo. Prueba en unos minutos o elige otra forma de pagar.")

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
                metadata={"source": "mollie", "reserva_id": str(reserva.id)},
            )
            reserva.stripe_customer_id = c.id
    except Exception:  # noqa: BLE001
        logger.exception("Mollie: no se pudo preparar el cliente de Stripe de la reserva %s", reserva.id)


# ── qué ha pasado ──────────────────────────────────────────────────────────


async def procesar(mollie_id: str, db_session: AsyncSession) -> str:
    """Le pregunta a Mollie cómo va un pago y hace lo que toque. Devuelve
    'pagado' | 'esperando' | 'fallido' (quien financia no lo aprueba) | 'cancelado'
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
            logger.error("Mollie: el pago %s se aprobó pero la reserva ya no lo necesita: no se cobra", pago_id)
            try:
                await _mollie("POST", f"/payments/{mollie_id}/release-authorization")
            except FalloMollie as exc:
                logger.warning("Mollie: no se pudo soltar la autorización de %s: %s", pago_id, exc)
            return "fallido"
        try:
            # Sin importe, Mollie cobra todo. Riverty y Billink no admiten cobros parciales.
            await _mollie("POST", f"/payments/{mollie_id}/captures", {"description": CONCEPTO}, idem=f"nawar-cobro-{pago_id}")
        except FalloMollie as exc:
            # 422: ya se había cobrado (el aviso y la vuelta a la vez).
            if exc.status != 422:
                raise
            logger.warning("Mollie: el cobro de %s contestó %s", pago_id, exc)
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
        logger.error("Mollie: la factura del pago %s no ha salido: %s", pago_id, r.get("error"))
    marca = r.get("numero") or r.get("invoice_id") or "fallo"
    await db_session.execute(update(ReservaPago).where(ReservaPago.id == pago_id).values(factura=str(marca)[:60]))
    await db_session.commit()


async def vuelta(token: str, db_session: AsyncSession) -> str:
    """La persona vuelve de Mollie: a qué página va."""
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
        logger.exception("Mollie: la vuelta del pago %s no se pudo mirar", datos.get("rp"))
        como = "esperando"
    reserva = (
        await db_session.execute(select(ReservaPlaza).where(ReservaPlaza.id == reserva_id).execution_options(populate_existing=True))
    ).scalars().first()
    if como in ("fallido", "cancelado") and reserva is not None and reserva.estado == "abierta":
        suyo = verificar(str(datos.get("k") or ""), _secreto()) or {}
        if suyo.get("r") == reserva.id:
            falta = int(reserva.total_cents or 0) - int(reserva.pagado_cents or 0)
            return pagina(str(datos["k"]), reserva, min(int(suyo.get("i") or 0), falta), enlace_normal(suyo), fallo=como, metodo=str(datos.get("m") or "riverty"))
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
            logger.exception("Mollie: el repaso de un pago falló")
            await db_session.rollback()
            r = "error"
        cuenta[r] = cuenta.get(r, 0) + 1
    return cuenta
