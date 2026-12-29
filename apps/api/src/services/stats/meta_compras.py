"""
Decirle a Meta quién ha comprado (29/12/2026).

Los alumnos pagan con un enlace del equipo en app.holandesnawar.com, donde no hay
píxel: Meta sabía quién deja sus datos y quién reserva, pero no quién compra. Con
esto se puede sacar a los alumnos del retargeting y ver qué anuncio trae ventas.

- **Solo con permiso.** La web manda con cada formulario de admisión si esa persona
  aceptó la publicidad en el aviso de cookies (`permiso` en `POST /contactos/evento`).
  Sin fila en `meta_permiso` no sale nada. Un «no» posterior la borra, y a los
  `CADUCA_DIAS` se borra sola.
- **Solo huellas** SHA-256 de correo, teléfono y nombre (`huellas`), normalizados
  igual que en la web (`nawar-web/src/lib/metaUsuario.ts`): si se cambia uno, el otro.
- **El evento** es `Purchase`, uno por matrícula pagada, con id `compra-<id>` y lo
  VENDIDO (con plazos, el total), la misma cifra del ROAS (`formulas.py`). Una señal a
  medias no es venta (`ventas.py`). Las pruebas y quien está fuera de los números, no.
- Sale al dar el alta tras el pago (`avisar_sin_esperar`) y se repasa cada mañana: vale
  también para plazos, Mollie, reservas y altas a mano. Meta no admite nada de hace más
  de 7 días.
- Clave en Railway: `LEARNHOUSE_META_CAPI_TOKEN` (la de la API de conversiones, NO la
  de leer el gasto). Sin ella no hace nada. `LEARNHOUSE_META_CAPI_TEST` manda a «Probar
  eventos»: quitarla al terminar.
- Nunca puede frenar un pago: va en segundo plano y se traga sus fallos. Al registro
  no va ningún dato de nadie.
"""

from __future__ import annotations

import asyncio
import hashlib
import logging
import os
import re
import unicodedata
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

import httpx
from sqlalchemy import delete, func
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.meta_compra import MetaCompra, MetaPermiso

logger = logging.getLogger(__name__)

PIXEL = "1410831147818099"  # «Hebben&Zijn», el de toda la web
PAGINA = "https://app.holandesnawar.com/auth/bienvenido"
CADUCA_DIAS = 180
DIAS_META = 6.5  # Meta tira lo de hace más de 7
MAX_INTENTOS = 6

_turno = asyncio.Lock()
_tareas: set[asyncio.Task] = set()


def _token() -> str:
    return (os.environ.get("LEARNHOUSE_META_CAPI_TOKEN") or "").strip()


def configurado() -> bool:
    return bool(_token())


def _url() -> str:
    base = (os.environ.get("LEARNHOUSE_META_ADS_URL") or "https://graph.facebook.com").rstrip("/")
    return f"{base}/{os.environ.get('LEARNHOUSE_META_ADS_VERSION') or 'v26.0'}/{PIXEL}/events"


# ── Lógica pura (con test) ─────────────────────────────────────────────────


def _sha(texto: str) -> str:
    return hashlib.sha256(texto.encode("utf-8")).hexdigest()


def huellas(email: str, telefono: str, nombre: str) -> dict[str, list[str]]:
    em = (email or "").strip().lower()
    ph = re.sub(r"\D", "", telefono or "").lstrip("0")
    fn = "".join(c for c in unicodedata.normalize("NFC", nombre or "").lower() if unicodedata.category(c)[0] not in "PS")
    fn = " ".join(fn.split())
    fuera: dict[str, list[str]] = {}
    if re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", em):
        fuera["em"] = [_sha(em)]
    if len(ph) >= 7:
        fuera["ph"] = [_sha(ph)]
    if fn:
        fuera["fn"] = [_sha(fn)]
    return fuera


def limpiar_permiso(dato: Any) -> Optional[dict]:
    """Lo que manda la web: {publicidad: 'si'|'no', fbc, fbp, agente}. None si la
    persona aún no ha elegido en el aviso de cookies (no se toca lo que hubiera)."""
    if not isinstance(dato, dict) or dato.get("publicidad") not in ("si", "no"):
        return None
    texto = lambda k, n: str(dato.get(k) or "").strip()[:n]  # noqa: E731
    fbc, fbp = texto("fbc", 600), texto("fbp", 80)
    return {
        "acepta": dato["publicidad"] == "si",
        "fbc": fbc if re.fullmatch(r"fb\.\d\.\d+\.[\w-]+", fbc) else "",
        "fbp": fbp if re.fullmatch(r"fb\.\d\.\d+\.\d+", fbp) else "",
        "agente": texto("agente", 500),
    }


def instante(texto: str) -> Optional[datetime]:
    try:
        d = datetime.fromisoformat(str(texto or "").replace("Z", "+00:00"))
    except ValueError:
        return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def cuerpo(venta: dict, telefono: str, nombre: str, permiso: dict) -> dict:
    """Lo que recibe Meta de una venta."""
    persona: dict[str, Any] = huellas(venta["email"], telefono, nombre)
    persona["client_user_agent"] = permiso["agente"]
    for k in ("fbc", "fbp"):
        if permiso.get(k):
            persona[k] = permiso[k]
    cuando = instante(venta["fecha"]) or datetime.now(timezone.utc)
    prueba = (os.environ.get("LEARNHOUSE_META_CAPI_TEST") or "").strip()
    return {
        "data": [
            {
                "event_name": "Purchase",
                "event_time": int(cuando.timestamp()),
                "event_id": f"compra-{venta['id']}",
                "action_source": "website",
                "event_source_url": PAGINA,
                "user_data": persona,
                "custom_data": {
                    "currency": (venta.get("moneda") or "eur").upper(),
                    "value": round(int(venta["vendido_cents"]) / 100, 2),
                    "content_name": "Formación Nawar",
                },
            }
        ],
        **({"test_event_code": prueba} if prueba else {}),
    }


# ── El permiso, que llega de la web ────────────────────────────────────────


async def guardar_permiso(email: str, dato: Any, db: AsyncSession) -> None:
    p = limpiar_permiso(dato)
    correo = (email or "").strip().lower()[:255]
    if p is None or not correo:
        return
    filas = list((await db.execute(select(MetaPermiso).where(MetaPermiso.email == correo))).scalars().all())
    if not p["acepta"]:
        for f in filas:
            await db.delete(f)
        if filas:
            await db.commit()
        return
    fila = filas[0] if filas else MetaPermiso(email=correo)
    # El clic del anuncio se conserva aunque el siguiente paso ya no lo traiga.
    fila.fbc = p["fbc"] or fila.fbc
    fila.fbp = p["fbp"] or fila.fbp
    fila.agente = p["agente"] or fila.agente
    fila.at = datetime.now(timezone.utc).isoformat()
    db.add(fila)
    await db.commit()


async def borrar_permiso(email: str, db: AsyncSession) -> None:
    """Sin confirmar la transacción: lo hace quien llama."""
    await db.execute(delete(MetaPermiso).where(func.lower(MetaPermiso.email) == (email or "").strip().lower()))


# ── Avisar ─────────────────────────────────────────────────────────────────


async def _mandar(datos: dict) -> str:
    """'' si Meta lo acepta; si no, el motivo que da."""
    try:
        async with httpx.AsyncClient(timeout=8) as cliente:
            r = await cliente.post(_url(), json=datos, headers={"Authorization": f"Bearer {_token()}"})
    except httpx.HTTPError as e:
        return f"Meta no contesta ({type(e).__name__})"
    if r.status_code < 300:
        return ""
    try:
        return str((r.json().get("error") or {}).get("message") or r.status_code)[:300]
    except ValueError:
        return f"Meta contestó {r.status_code}"


async def _recientes(db: AsyncSession, ahora: datetime) -> list[dict]:
    from src.services.stats.ventas import leer_ventas

    corte = ahora - timedelta(days=DIAS_META)
    return [v for v in await leer_ventas(db) if v["id"] and v["vendido_cents"] and (d := instante(v["fecha"])) and d >= corte]


async def repasar(db: AsyncSession, ahora: Optional[datetime] = None) -> dict:
    """Avisa de las ventas de los últimos días que falten. Devuelve solo cifras."""
    if not configurado():
        return {"configurado": False}
    ahora = ahora or datetime.now(timezone.utc)
    from src.db.enrollment import Enrollment

    async with _turno:  # dos avisos del mismo pago no la mandan a la vez
        ventas = await _recientes(db, ahora)
        hechas = {c.enrollment_id: c for c in (await db.execute(select(MetaCompra))).scalars().all()}
        permisos = {p.email.lower(): p.model_dump() for p in (await db.execute(select(MetaPermiso))).scalars().all()}
        r = {"configurado": True, "enviadas": 0, "sin_permiso": 0, "fallos": 0}
        lista = []
        for v in ventas:
            antes = hechas.get(v["id"])
            if antes and (antes.estado == "enviada" or antes.intentos >= MAX_INTENTOS):
                continue
            permiso = permisos.get(v["email"])
            if not permiso or not permiso["agente"]:
                r["sin_permiso"] += 1
                continue
            m = await db.get(Enrollment, v["id"])
            if m is None:
                continue
            lista.append((v, antes.intentos if antes else 0, cuerpo({**v, "moneda": m.currency}, m.phone, m.first_name, permiso)))
        await db.commit()  # se suelta la conexión mientras se habla con Meta
        for v, intentos, datos in lista:
            motivo = await _mandar(datos)
            fila = await db.get(MetaCompra, v["id"]) or MetaCompra(enrollment_id=v["id"])
            fila.estado = "error" if motivo else "enviada"
            fila.valor_cents = v["vendido_cents"]
            fila.intentos = intentos + 1
            fila.motivo = motivo
            fila.at = ahora.isoformat()
            db.add(fila)
            await db.commit()
            r["fallos" if motivo else "enviadas"] += 1
            if motivo:
                logger.warning("Meta no aceptó el aviso de una compra: %s", motivo)
        await db.execute(delete(MetaPermiso).where(MetaPermiso.at < (ahora - timedelta(days=CADUCA_DIAS)).isoformat()))  # type: ignore[arg-type]
        await db.commit()
    return r


def avisar_sin_esperar() -> None:
    """Tras un pago, en segundo plano y con su propia conexión. Nunca lanza."""
    if not configurado():
        return

    async def _hacer() -> None:
        try:
            from src.core.events.database import _async_session_factory

            async with _async_session_factory() as db:
                await repasar(db)
        except Exception as e:  # noqa: BLE001
            logger.warning("No se pudo avisar a Meta de una compra (%s)", type(e).__name__)

    try:
        t = asyncio.get_running_loop().create_task(_hacer())
        _tareas.add(t)
        t.add_done_callback(_tareas.discard)
    except RuntimeError:
        pass


async def estado(db: AsyncSession, desde: str, hasta: str) -> dict:
    """Para KPIs: ventas avisadas de las del periodo, y el último fallo."""
    if not configurado():
        return {"configurado": False, "avisadas": 0, "error": ""}
    from src.services.stats.kpis import dia_nl

    filas = [c for c in (await db.execute(select(MetaCompra))).scalars().all() if desde <= dia_nl(c.at) <= hasta]
    malas = sorted((c for c in filas if c.estado == "error"), key=lambda c: c.at)
    return {"configurado": True, "avisadas": sum(1 for c in filas if c.estado == "enviada"), "error": malas[-1].motivo if malas else ""}
