"""
El tablón de consultas del ALUMNO, servido por la escuela (26/12/2026).

Hasta hoy el navegador del alumno hablaba directamente con el Supabase donde
viven las consultas. Ahora todo pasa por aquí, con su sesión:

· **Leer** (`tablon`): las consultas con lo justo para pintarlas. El correo de
  quien pregunta NO sale nunca; en su lugar va `mia`. Las de personas que ha
  bloqueado no se mandan.
· **Preguntar** (`crear`): el nombre y el correo son los de su cuenta, no lo que
  escriba. Antes se podían cambiar, y con otro correo la persona ya no podía
  seguir la conversación (hilo.py la reconoce por él) ni le llegaba la respuesta.
· **Editar y borrar lo suyo** (`editar`, `borrar`): se reconoce por la cuenta.
  Antes hacía falta un permiso guardado en ESE navegador: quien preguntaba en el
  ordenador no podía corregirlo en el móvil. Solo mientras no esté respondida.

El tablón se recuerda `CACHE_SEG` segundos en memoria (lo abre todo el mundo y
el buscador de cada lección); cualquier cambio que pase por la escuela lo tira.

**Una pantalla nueva que enseñe consultas las pide aquí, no a Supabase.**
"""

from __future__ import annotations

import logging
import time
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import HTTPException
from sqlalchemy import delete as sql_delete
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.consulta_mensaje import ConsultaMensaje
from src.services.consultas import admin as A
from src.services.consultas.hilo import es_autor

logger = logging.getLogger(__name__)

CATEGORIAS = ("acceso", "gramatica", "comunidad", "recursos", "tecnico", "metodo")
TOPE_TITULO = 200
TOPE_TEXTO = 8000
MAX_AL_DIA = 15
CACHE_SEG = 30

_CAMPOS = ("id", "title", "content", "category", "author_name", "created_at", "resolved", "respuesta_nawar")
_cache: dict[str, Any] = {"version": -1, "at": 0.0, "filas": []}


def para_el_alumno(fila: dict, email: str) -> dict:
    """Lo que ve un alumno de una consulta: sin correos. Pura, con test."""
    return {**{c: fila.get(c) for c in _CAMPOS}, "mia": es_autor(fila, email)}


async def _todas() -> list[dict]:
    if _cache["version"] == A.version() and time.monotonic() - _cache["at"] < CACHE_SEG:
        return _cache["filas"]
    version = A.version()
    filas = await A.list_consultas()
    _cache.update(version=version, at=time.monotonic(), filas=filas)
    return filas


async def tablon(email: str, sin: set[str] | None = None) -> list[dict]:
    """`sin`: correos (en minúsculas) de quien ha bloqueado la persona que mira."""
    return [
        para_el_alumno(f, email)
        for f in await _todas()
        if not sin or (f.get("author_email") or "").strip().lower() not in sin
    ]


def _limpiar(titulo: Any, texto: Any, categoria: Any) -> dict:
    from src.services.moderacion.filtro import exigir_limpio

    t = " ".join(str(titulo or "").split())[:TOPE_TITULO]
    c = str(texto or "").strip()[:TOPE_TEXTO]
    if categoria not in CATEGORIAS or not t or not c:
        raise HTTPException(status_code=400, detail="Elige categoría, escribe un título y los detalles.")
    exigir_limpio(f"{t}\n{c}")
    return {"title": t, "content": c, "category": categoria}


def cuantas_hoy(filas: list[dict], email: str, ahora: datetime) -> int:
    """Las que ha publicado esa persona en las últimas 24 horas. Pura."""
    desde = ahora - timedelta(hours=24)
    n = 0
    for f in filas:
        d = A._fecha(f.get("created_at"))
        if d and d >= desde and es_autor(f, email):
            n += 1
    return n


async def crear(user: Any, titulo: Any, texto: Any, categoria: Any) -> dict:
    datos = _limpiar(titulo, texto, categoria)
    email = (getattr(user, "email", "") or "").strip()
    if cuantas_hoy(await _todas(), email, datetime.now(timezone.utc)) >= MAX_AL_DIA:
        raise HTTPException(status_code=429, detail="Ya has publicado muchas consultas hoy. Sigue en una de ellas.")
    nombre = " ".join(x for x in [getattr(user, "first_name", ""), getattr(user, "last_name", "")] if x).strip()
    r = await A._llamar(
        "POST",
        json={**datos, "author_name": (nombre or getattr(user, "username", "") or "Alumno")[:160], "author_email": email},
    )
    filas = A._filas(r) if r.status_code < 400 else []
    if not filas:
        logger.error("Consultas: Supabase no guardó la consulta (%s): %s", r.status_code, r.text[:300])
        raise HTTPException(status_code=502, detail="No se ha podido publicar. Inténtalo de nuevo.")
    return para_el_alumno(filas[0], email)


async def _la_mia(consulta_id: str, email: str) -> dict:
    fila = await A.una_consulta(str(consulta_id))
    if not fila:
        raise HTTPException(status_code=404, detail="Esa consulta ya no existe.")
    if not es_autor(fila, email):
        raise HTTPException(status_code=403, detail="Esa consulta no es tuya.")
    if fila.get("resolved"):
        raise HTTPException(
            status_code=409, detail="Ya está respondida: escribe debajo, en la conversación, y seguimos ahí."
        )
    return fila


async def editar(consulta_id: str, email: str, titulo: Any, texto: Any, categoria: Any) -> dict:
    datos = _limpiar(titulo, texto, categoria)
    await _la_mia(consulta_id, email)
    # `resolved=false` también en el cambio: si el equipo responde justo ahora,
    # la pregunta respondida no se mueve.
    r = await A._llamar("PATCH", params={"id": f"eq.{consulta_id}", "resolved": "is.false"}, json=datos)
    if r.status_code >= 400:
        raise HTTPException(status_code=502, detail="No se ha podido guardar. Inténtalo de nuevo.")
    filas = A._filas(r)
    if not filas:
        raise HTTPException(status_code=409, detail="La acaban de responder: ya no se puede cambiar.")
    return para_el_alumno(filas[0], email)


async def borrar(consulta_id: str, email: str, db_session: AsyncSession) -> dict:
    await _la_mia(consulta_id, email)
    r = await A._llamar("DELETE", params={"id": f"eq.{consulta_id}", "resolved": "is.false"})
    if r.status_code >= 400:
        raise HTTPException(status_code=502, detail="No se ha podido borrar. Inténtalo de nuevo.")
    if not A._filas(r):
        raise HTTPException(status_code=409, detail="La acaban de responder: ya no se puede borrar.")
    await borrar_conversacion(consulta_id, db_session)
    return {"ok": True}


async def borrar_conversacion(consulta_id: str, db_session: AsyncSession) -> None:
    """Lo escrito debajo de una consulta que ya no existe."""
    await db_session.execute(sql_delete(ConsultaMensaje).where(ConsultaMensaje.consulta_id == str(consulta_id)))  # type: ignore[arg-type]
    await db_session.commit()


async def cambiar_correo(antes: str, ahora: str) -> int:
    """Sus consultas pasan a su correo nuevo (si no, dejan de ser suyas). En blando."""
    n = 0
    for c in {(antes or "").strip(), (antes or "").strip().lower()} - {""}:
        try:
            r = await A._llamar("PATCH", params={"author_email": f"eq.{c}"}, json={"author_email": ahora})
            if r.status_code < 400:
                n += len(A._filas(r))
            else:
                logger.warning("Consultas: no se pudo cambiar el correo de sus consultas (%s)", r.status_code)
        except Exception as e:  # noqa: BLE001
            logger.warning("Consultas: no se pudo cambiar el correo de sus consultas (%s)", type(e).__name__)
    return n
