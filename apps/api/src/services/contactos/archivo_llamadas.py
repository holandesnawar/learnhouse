"""
Grabaciones de llamadas: el archivo de todas las llamadas de venta (13/12/2026).

Pedido del usuario: "se acabó eso de pedir llamadas unos a otros… una página
donde automáticamente salgan las llamadas de la semana y, si se señaló algo que
no sea no show, salga fecha, nombre del lead y un espacio para pegar el link de
la llamada grabada; así todos tenemos siempre las llamadas de todos, y que se
pueda filtrar por nombre y por fechas".

Cómo va
-------
- **La lista se hace sola.** Al abrir la página (`listar`) la escuela lee la
  agenda de Calendly (la misma de Llamadas) y apunta en `llamada_archivo` cada
  llamada que ya empezó (`sincronizar`). Así una llamada no desaparece a los 45
  días, que es lo que mira hacia atrás la agenda. Las de antes de esta página
  salen de lo apuntado en «¿Qué pasó?» (`call_outcome`), que guarda el día.
- **Qué sale**: las llamadas con algo apuntado en «¿Qué pasó?» que no sea «No
  vino» (ni «Quitar del calendario»), y las de quien ya pagó aunque nadie
  apuntara nada (salen como «Pagó», igual que en Llamadas). Las canceladas y
  las de pruebas (fuera de los números), nunca.
- **Las que aún no tienen «¿Qué pasó?»** salen aparte, arriba («Falta apuntar
  qué pasó»): en cuanto se apunta, pasan a la lista (o desaparecen si fue «No
  vino»).
- **Lo único que se escribe a mano es el enlace de la grabación** (`poner_url`):
  cualquier closer o administrador, en cualquier llamada. Lo ve todo el equipo
  de ventas: es a propósito, para que nadie tenga que pedirle la llamada a otro.
- **Desde Drive, solo** (`desde_drive`): la copia de Zoom a Drive
  (`herramientas/zoom-a-drive.gs`) manda el enlace de la carpeta de cada llamada
  que ha identificado. Nunca pisa uno pegado a mano.
- El closer de cada fila se apunta la primera vez que se sabe (el de la tarjeta
  o, si no tenía, el anfitrión de Calendly) y ya no se cambia: es quien hizo la
  llamada, aunque luego el lead pase a otro.
"""

from __future__ import annotations

import logging
import re
from datetime import datetime, timezone
from typing import Any, Iterable, Optional
from urllib.parse import urlparse

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.archivo_llamadas import LlamadaArchivo

logger = logging.getLogger(__name__)

#: Lo apuntado en «¿Qué pasó?» que NO va al archivo.
ESCONDIDAS = {"no-vino", "quitada"}

NOMBRES = {
    "pagado": "Pagó",
    "compra": "Va a pagar",
    "piensa": "Lo piensa",
    "mas-adelante": "Más adelante",
    "no-encaja": "No encaja",
    "no-vino": "No vino",
}

_URL = re.compile(r"https?://[^\s<>\"']+", re.I)


class ArchivoError(Exception):
    def __init__(self, mensaje: str, status: int = 400):
        super().__init__(mensaje)
        self.mensaje = mensaje
        self.status = status


def _ahora() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def _instante(valor: Any) -> Optional[datetime]:
    try:
        d = datetime.fromisoformat(str(valor or "").replace("Z", "+00:00"))
    except ValueError:
        return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


# ── Lógica pura (con test) ──────────────────────────────────────────────────


def limpiar_url(texto: str) -> str:
    """El enlace que se pega: el primero que haya en el texto (se puede pegar
    con algo alrededor, como lo da Zoom al compartir). Vacío = quitar."""
    texto = (texto or "").strip()
    if not texto:
        return ""
    m = _URL.search(texto)
    if not m:
        raise ArchivoError("Eso no es un enlace. Pega la dirección entera, la que empieza por https://")
    url = m.group(0).rstrip(".,);]")
    if len(url) > 1000:
        raise ArchivoError("Ese enlace es demasiado largo")
    if not urlparse(url).netloc:
        raise ArchivoError("Eso no es un enlace. Pega la dirección entera, la que empieza por https://")
    return url


def origen_de_url(url: str) -> str:
    """Dónde está la grabación, para enseñarlo junto al enlace."""
    host = (urlparse(url or "").netloc or "").lower().removeprefix("www.")
    if not host:
        return ""
    for trozo, nombre in (
        ("drive.google", "Google Drive"),
        ("docs.google", "Google Drive"),
        ("meet.google", "Google Meet"),
        ("zoom.us", "Zoom"),
        ("loom.com", "Loom"),
        ("fathom.video", "Fathom"),
        ("tldv.io", "tl;dv"),
        ("youtu", "YouTube"),
        ("vimeo", "Vimeo"),
        ("mediadelivery.net", "Bunny"),
        ("dropbox", "Dropbox"),
        ("sharepoint", "OneDrive"),
        ("onedrive", "OneDrive"),
        ("1drv.ms", "OneDrive"),
    ):
        if trozo in host:
            return nombre
    return host


def resultado_de(cita_id: str, email: str, hechos: dict[str, dict], pagaron: set[str]) -> str:
    """Lo apuntado en «¿Qué pasó?»; sin nada y con el pago hecho, «pagado»."""
    r = (hechos.get(cita_id) or {}).get("resultado") or ""
    if not r and (email or "").lower() in pagaron:
        return "pagado"
    return r


def se_ve(fila: dict, fuera: set[str]) -> bool:
    """¿Va a la lista del archivo?"""
    if fila.get("cancelada") or (fila.get("email") or "").lower() in fuera:
        return False
    r = fila.get("resultado") or ""
    return bool(r) and r not in ESCONDIDAS


def sin_apuntar(fila: dict, fuera: set[str]) -> bool:
    """¿Falta apuntar qué pasó?"""
    if fila.get("cancelada") or (fila.get("email") or "").lower() in fuera:
        return False
    return not (fila.get("resultado") or "")


def nombre_de_eventos(filas: Iterable[Any]) -> dict[str, str]:
    """{correo: nombre} con el nombre más reciente que dejó cada uno."""
    salida: dict[str, tuple[str, str]] = {}
    for f in filas:
        email = (getattr(f, "email", "") or "").strip().lower()
        nombre = " ".join(x for x in ((getattr(f, "first_name", "") or "").strip(), (getattr(f, "last_name", "") or "").strip()) if x)
        if not email or not nombre:
            continue
        cuando = str(getattr(f, "created_at", "") or "")
        if email not in salida or cuando >= salida[email][1]:
            salida[email] = (nombre, cuando)
    return {e: v[0] for e, v in salida.items()}


# ── Base de datos ───────────────────────────────────────────────────────────


async def _filas(db_session: AsyncSession) -> dict[str, LlamadaArchivo]:
    salida: dict[str, LlamadaArchivo] = {}
    for f in (await db_session.execute(select(LlamadaArchivo))).scalars().all():
        if f.cita_id and f.cita_id not in salida:
            salida[f.cita_id] = f
    return salida


async def sincronizar(db_session: AsyncSession) -> str:
    """Apunta en el archivo las llamadas que ya empezaron. Devuelve un aviso
    si no se pudo leer Calendly (la lista sale igual con lo guardado)."""
    from src.services.contactos import agenda as A
    from src.services.contactos.contactos import emails_que_pagaron
    from src.services.contactos.resultado_llamada import resultados
    from src.services.panel.pipeline import guardadas
    from src.services.panel.reparto import closers_de_anfitriones

    aviso = ""
    citas: list[dict] = []
    try:
        datos = await A.agenda()
        citas = list(datos.get("citas") or [])
        if datos.get("error"):
            aviso = str(datos.get("error"))
    except Exception as exc:  # noqa: BLE001
        logger.warning("Archivo de llamadas: no se pudo leer Calendly. %s", exc)
        aviso = "No se pudo leer Calendly ahora: salen las llamadas ya guardadas."

    ahora = datetime.now(timezone.utc)
    pasadas = [c for c in citas if c.get("id") and (_instante(c.get("inicio")) or ahora) <= ahora]
    hechos = await resultados(db_session)
    pagaron = await emails_que_pagaron(db_session)
    try:
        repartidas = await guardadas(db_session)
    except Exception:  # noqa: BLE001
        repartidas = {}
    closer_de = await closers_de_anfitriones(pasadas, db_session) if pasadas else {}
    filas = await _filas(db_session)
    marca = _ahora()
    cambios = 0

    def _closer(email: str, anfitrion: str) -> tuple[int, str]:
        g = repartidas.get(email) or {}
        if g.get("closer_id"):
            return int(g["closer_id"]), str(g.get("closer") or "")
        suyo = closer_de.get((anfitrion or "").strip().lower()) or {}
        if suyo.get("id"):
            return int(suyo["id"]), str(suyo.get("nombre") or "")
        return 0, ""

    vistas: set[str] = set()
    for c in pasadas:
        cid = str(c["id"])
        vistas.add(cid)
        email = (c.get("email") or "").strip().lower()
        f = filas.get(cid)
        if f is None:
            f = LlamadaArchivo(cita_id=cid, email=email, created_at=marca)
            filas[cid] = f
        antes = (f.nombre, f.inicio, f.evento, f.plataforma, f.resultado, f.cancelada, f.closer_id)
        f.email = email or f.email
        f.nombre = (c.get("nombre") or f.nombre or "")[:200]
        f.inicio = (c.get("inicio") or f.inicio or "")[:40]
        f.evento = (c.get("titulo") or f.evento or "")[:200]
        f.plataforma = (c.get("plataforma") or f.plataforma or "")[:40]
        f.cancelada = c.get("estado") == "cancelada"
        f.resultado = resultado_de(cid, f.email, hechos, pagaron)[:20]
        if not f.closer_id:
            f.closer_id, f.closer = _closer(f.email, c.get("anfitrion_email") or "")
        if f.id is None or antes != (f.nombre, f.inicio, f.evento, f.plataforma, f.resultado, f.cancelada, f.closer_id):
            f.updated_at = marca
            db_session.add(f)
            cambios += 1

    # Lo apuntado en «¿Qué pasó?» de llamadas que la agenda ya no trae (las
    # de antes de los 45 días, o de antes de que existiera esta página).
    faltan = [cid for cid, h in hechos.items() if cid and cid not in vistas]
    nombres: dict[str, str] = {}
    if any(cid not in filas for cid in faltan):
        from src.db.contact_event import ContactEvent

        correos = {cid.split(":", 1)[-1].lower() for cid in faltan if cid not in filas}
        eventos = (await db_session.execute(select(ContactEvent).where(ContactEvent.email.in_(list(correos))))).scalars().all() if correos else []
        nombres = nombre_de_eventos(eventos)
    if faltan:
        from src.db.contact_seguimiento import CallOutcome

        por_cita = {
            o.cita_id: o
            for o in (await db_session.execute(select(CallOutcome).where(CallOutcome.cita_id.in_(faltan)))).scalars().all()
        }
        for cid in faltan:
            o = por_cita.get(cid)
            if o is None:
                continue
            email = (o.email or cid.split(":", 1)[-1]).strip().lower()
            f = filas.get(cid)
            nuevo = resultado_de(cid, email, hechos, pagaron)[:20]
            if f is None:
                if not o.inicio:
                    continue
                cid_closer = _closer(email, "")
                f = LlamadaArchivo(
                    cita_id=cid, email=email, nombre=nombres.get(email, ""),
                    inicio=o.inicio[:40], resultado=nuevo, closer_id=cid_closer[0], closer=cid_closer[1],
                    created_at=marca, updated_at=marca,
                )
                filas[cid] = f
                db_session.add(f)
                cambios += 1
            elif f.resultado != nuevo:
                f.resultado = nuevo
                f.updated_at = marca
                db_session.add(f)
                cambios += 1
    if cambios:
        await db_session.commit()
    return aviso


def _salida(f: LlamadaArchivo, hechos: dict[str, dict], pagaron: set[str]) -> dict:
    h = hechos.get(f.cita_id) or {}
    return {
        "cita_id": f.cita_id,
        "email": f.email,
        "nombre": f.nombre or f.email.split("@")[0],
        "inicio": f.inicio,
        "evento": f.evento,
        "plataforma": f.plataforma,
        "closer_id": f.closer_id,
        "closer": f.closer,
        "resultado": f.resultado,
        "resultado_nombre": NOMBRES.get(f.resultado, f.resultado),
        "nota": (h.get("nota") or "")[:600],
        "apuntado_por": h.get("autor") or "",
        "alumno": f.email in pagaron,
        "url": f.url,
        "url_origen": f.url_origen,
        "url_donde": origen_de_url(f.url),
        "url_por": f.url_por,
        "url_at": f.url_at,
    }


async def listar(db_session: AsyncSession) -> dict:
    from src.services.contactos.contactos import emails_que_pagaron
    from src.services.contactos.metricas import emails_excluidos
    from src.services.contactos.resultado_llamada import resultados

    aviso = await sincronizar(db_session)
    filas = list((await _filas(db_session)).values())
    hechos = await resultados(db_session)
    pagaron = await emails_que_pagaron(db_session)
    fuera = await emails_excluidos(db_session)
    llamadas = [
        _salida(f, hechos, pagaron)
        for f in filas
        if se_ve({"cancelada": f.cancelada, "email": f.email, "resultado": f.resultado}, fuera)
    ]
    pendientes = [
        _salida(f, hechos, pagaron)
        for f in filas
        if sin_apuntar({"cancelada": f.cancelada, "email": f.email, "resultado": f.resultado}, fuera)
    ]
    llamadas.sort(key=lambda x: x["inicio"], reverse=True)
    pendientes.sort(key=lambda x: x["inicio"], reverse=True)
    # Las notas del equipo con sus preguntas (13/12/2026, notas_llamada.py).
    from src.services.contactos import notas_llamada as NL

    notas = await NL.todas(db_session)
    vistas = {x["cita_id"] for x in llamadas}
    for x in llamadas:
        x["notas"] = notas.get(x["cita_id"], [])
    return {
        "llamadas": llamadas,
        "sin_apuntar": pendientes[:50],
        "aviso": aviso,
        "preguntas": NL.PREGUNTAS,
        "objeciones": NL.OBJECIONES,
        "objeciones_mas": NL.resumen([n for c, ns in notas.items() if c in vistas for n in ns]),
    }


async def poner_url(cita_id: str, texto: str, quien: str, quien_id: int, db_session: AsyncSession) -> dict:
    url = limpiar_url(texto)
    f = (await db_session.execute(select(LlamadaArchivo).where(LlamadaArchivo.cita_id == cita_id))).scalars().first()
    if f is None:
        raise ArchivoError("Esa llamada no está en el archivo", 404)
    f.url = url
    f.url_por = (quien or "")[:120] if url else ""
    f.url_por_id = int(quien_id or 0) if url else 0
    f.url_at = _ahora() if url else ""
    f.url_origen = "mano" if url else ""
    f.updated_at = _ahora()
    db_session.add(f)
    await db_session.commit()
    return {"ok": True, "url": f.url, "url_donde": origen_de_url(f.url), "url_por": f.url_por, "url_at": f.url_at, "url_origen": f.url_origen}


async def desde_drive(items: list[dict], db_session: AsyncSession) -> dict:
    """Los enlaces de Drive que manda la copia de Zoom: [{cita_id, url}].
    Nunca pisa un enlace pegado a mano."""
    validos: dict[str, str] = {}
    for i in items or []:
        if not isinstance(i, dict):
            continue
        cid = str(i.get("cita_id") or "").strip()[:200]
        try:
            url = limpiar_url(str(i.get("url") or ""))
        except ArchivoError:
            continue
        if cid and url:
            validos[cid] = url
    if not validos:
        return {"puestos": 0}
    try:
        await sincronizar(db_session)
    except Exception as exc:  # noqa: BLE001
        logger.warning("Archivo de llamadas: no se pudo poner al día antes de Drive. %s", exc)
    puestos = 0
    filas = (await db_session.execute(select(LlamadaArchivo).where(LlamadaArchivo.cita_id.in_(list(validos))))).scalars().all()
    for f in filas:
        if f.url and f.url_origen != "drive":
            continue
        if f.url == validos[f.cita_id]:
            continue
        f.url = validos[f.cita_id]
        f.url_origen = "drive"
        f.url_por = "Copia de Zoom a Drive"
        f.url_por_id = 0
        f.url_at = _ahora()
        f.updated_at = f.url_at
        db_session.add(f)
        puestos += 1
    if puestos:
        await db_session.commit()
    return {"puestos": puestos}
