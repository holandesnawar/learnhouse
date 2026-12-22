"""
El chat del equipo (22/12/2026, EN PRUEBAS con los dos espacios).

Para dejar de hablar de trabajo por WhatsApp: canales solo del equipo de
clases (General, Clases, Contenido; el administrador crea más) y mensajes
entre dos compañeros. Es el MISMO chat de la comunidad (hilos, @menciones, notas
de voz, fotos, encuestas, fijados, editar 12 h…): un canal del equipo es una
fila de `community` con `equipo` puesto. No hay otro chat que mantener.

⚠️ LO QUE NO PUEDE FALLAR: que un alumno lea esto. Tres cierres:
1. `puerta` (llamada la PRIMERA en `check_resource_access`, por donde pasan
   leer, escribir, comentar, reaccionar y adjuntar): solo quien tiene el
   espacio de Trabajo (`espacios.ve`) y, si el canal tiene `miembros`, solo
   ellos. Un mensaje entre dos personas no lo abre nadie más, tampoco otro
   administrador. Ante un fallo, cerrado.
2. No salen en ninguna lista de la comunidad (`SIN_EQUIPO` en
   communities.py), ni en el buscador, ni en «Quién ve qué», ni en el regalo
   público, ni en el perfil.
3. La campana, «lo último» y los «sin leer» pasan por `_canales_que_ve`, que
   los quita a quien no le tocan.
Una lista NUEVA de canales o de mensajes tiene que filtrar por `equipo`.

Avisos: en el móvil (tipo `chat-equipo`), un mensaje directo o una @mención
siempre; lo demás de un canal, como mucho una vez cada 10 minutos por canal. En
la campana, en el espacio de Trabajo. Sin correos. En estos canales @all avisa
a todo el equipo del canal (en la comunidad, solo a los alumnos).
"""

from __future__ import annotations

import json
import logging
from datetime import datetime
from typing import Any, Iterable, Optional
from uuid import uuid4

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.communities.communities import Community
from src.db.users import AnonymousUser, APITokenUser, User
from src.services.equipo import espacios
from src.services.equipo.equipo import EquipoError

logger = logging.getLogger(__name__)

CANAL = "canal"
DIRECTO = "directo"
DE_SERIE = (
    ("General", "Lo del día a día del equipo."),
    ("Clases", "Quién da qué, cambios de última hora y cómo fue."),
    ("Contenido", "Lecciones, vídeos y material nuevo."),
)
MINUTOS_CANAL = 10


# ── Quién entra (puro) ──────────────────────────────────────────────────────


def es_del_equipo(canal: Any) -> bool:
    e = getattr(canal, "equipo", "")
    return isinstance(e, str) and bool(e.strip())


def leer_miembros(texto: Any) -> set[int]:
    try:
        v = json.loads(texto or "[]")
    except (TypeError, ValueError):
        return set()
    out: set[int] = set()
    for x in v if isinstance(v, list) else []:
        try:
            out.add(int(x))
        except (TypeError, ValueError):
            continue
    return out


def entra(equipo: str, miembros: Any, user_id: int, con_espacio: bool) -> bool:
    """¿Puede esta persona abrir este canal del equipo? Pura."""
    if not con_espacio or not user_id:
        return False
    quien = leer_miembros(miembros)
    if quien:
        return user_id in quien
    # Un directo sin sus dos personas está roto: no lo abre nadie.
    return equipo != DIRECTO


def ruta_del_canal(community_uuid: str) -> str:
    c = str(community_uuid or "")
    return "/equipo/chat/" + (c[len("community_"):] if c.startswith("community_") else c)


# ── La puerta ───────────────────────────────────────────────────────────────


async def puerta(canal: Any, current_user: Any, db: AsyncSession) -> Optional[bool]:
    """None = no es un canal del equipo (siguen las reglas de siempre)."""
    if canal is None or not es_del_equipo(canal):
        return None
    if isinstance(current_user, (AnonymousUser, APITokenUser)):
        return False
    uid = int(getattr(current_user, "id", 0) or 0)
    if not uid:
        return False
    try:
        return entra(canal.equipo, canal.miembros, uid, await espacios.ve(uid, int(canal.org_id), db))
    except Exception:  # noqa: BLE001 — en la duda, cerrado
        logger.exception("No se pudo comprobar un canal del equipo")
        return False


async def ocultos_para(user_id: int, org_ids: Iterable[int], db: AsyncSession) -> set[int]:
    """Los ids de los canales del equipo que esta persona NO abre."""
    ids = list(org_ids)
    if not ids:
        return set()
    filas = (
        await db.execute(
            select(Community.id, Community.equipo, Community.miembros, Community.org_id).where(
                Community.org_id.in_(ids), Community.equipo.is_not(None), Community.equipo != ""  # type: ignore
            )
        )
    ).all()
    if not filas:
        return set()
    con = {}
    for oid in {int(f[3]) for f in filas}:
        try:
            con[oid] = await espacios.ve(user_id, oid, db)
        except Exception:  # noqa: BLE001
            logger.exception("No se pudo saber si tiene el espacio de trabajo")
            con[oid] = False
    return {int(cid) for cid, eq, miembros, oid in filas if not entra(eq, miembros, user_id, con[int(oid)])}


# ── Canales y conversaciones ────────────────────────────────────────────────


def _nombre(u: Any) -> str:
    return " ".join(x for x in (u.first_name, u.last_name) if x).strip() or "Equipo Nawar"


async def nombres_directos(canales: Iterable[Any], user_id: int, db: AsyncSession) -> dict[int, dict]:
    """{id del canal: {id, nombre}} de la otra persona de cada directo."""
    otra: dict[int, int] = {}
    for c in canales:
        if getattr(c, "equipo", "") == DIRECTO:
            resto = leer_miembros(c.miembros) - {user_id}
            if resto:
                otra[c.id] = min(resto)
    if not otra:
        return {}
    gente = {u.id: u for u in (await db.execute(select(User).where(User.id.in_(set(otra.values()))))).scalars().all()}  # type: ignore
    from src.services.messages.direct import _avatar_path

    return {
        cid: {"id": uid, "nombre": _nombre(gente[uid]) if uid in gente else "Cuenta borrada", "avatar": _avatar_path(gente.get(uid))}
        for cid, uid in otra.items()
    }


async def _crear(org_id: int, nombre: str, descripcion: str, equipo: str, miembros: list[int], db: AsyncSession) -> Community:
    ahora = str(datetime.now())
    c = Community(
        name=nombre, description=descripcion, public=False, kind="chat", org_id=org_id,
        community_uuid=f"community_{uuid4()}", equipo=equipo,
        miembros=json.dumps(sorted(set(miembros))) if miembros else "",
        creation_date=ahora, update_date=ahora,
    )
    db.add(c)
    await db.commit()
    await db.refresh(c)
    return c


async def _asegurar_canales(org_id: int, db: AsyncSession) -> None:
    """Los tres canales de serie, una vez. Si se borran, no vuelven."""
    if (await espacios.ajuste(org_id, db))["canales"]:
        return
    fila = await espacios._fila(org_id, db, bloquear=True)
    if fila is None or espacios.leer(fila.config)["canales"]:
        await db.commit()
        return
    await espacios.guardar(org_id, db, canales=True)
    for nombre, descripcion in DE_SERIE:
        await _crear(org_id, nombre, descripcion, CANAL, [], db)


async def personas(org_id: int, user_id: int, db: AsyncSession) -> list[dict]:
    """A quién se le puede escribir: los compañeros que también tienen el chat."""
    ids = [i for i in await espacios.con_espacio(org_id, db) if i != user_id]
    if not ids:
        return []
    from src.services.equipo import equipo as E

    return [m for m in await E.miembros(org_id, db) if m["id"] in ids]


async def lista(org_id: int, current_user: Any, db: AsyncSession) -> dict:
    """Todo el chat de una vez: canales, conversaciones, sin leer y lo último."""
    from src.services.communities.engagement import get_unread, ultimos_por_canal

    uid = int(current_user.id)
    await _asegurar_canales(org_id, db)
    canales = [
        c
        for c in (
            await db.execute(select(Community).where(Community.org_id == org_id, Community.equipo.is_not(None), Community.equipo != ""))  # type: ignore
        ).scalars().all()
        if entra(c.equipo, c.miembros, uid, True)
    ]
    otras = await nombres_directos(canales, uid, db)
    sin_leer = {r.community_uuid: r for r in await get_unread(None, current_user, db)}  # type: ignore[arg-type]
    ultimos = {u["community_uuid"]: u for u in await ultimos_por_canal(current_user, db)}
    out = []
    for c in canales:
        r, u = sin_leer.get(c.community_uuid), ultimos.get(c.community_uuid)
        otra = otras.get(c.id)
        out.append(
            {
                "uuid": c.community_uuid, "tipo": c.equipo, "nombre": otra["nombre"] if otra else c.name,
                "descripcion": "" if otra else (c.description or ""), "persona": otra,
                "miembros": sorted(leer_miembros(c.miembros)),
                "sin_leer": r.unread if r else 0, "menciones": r.mentions if r else 0,
                "ultimo": {"autor": u["autor"], "texto": u["texto"], "at": u["at"]} if u else None,
                "creado": c.creation_date,
            }
        )
    canales_ = sorted([c for c in out if c["tipo"] == CANAL], key=lambda c: c["creado"] or "")
    directos = sorted([c for c in out if c["tipo"] == DIRECTO], key=lambda c: (c["ultimo"] or {}).get("at") or c["creado"] or "", reverse=True)
    return {"canales": canales_, "directos": directos, "personas": await personas(org_id, uid, db)}


async def abrir_directo(org_id: int, user_id: int, otra_id: int, db: AsyncSession) -> str:
    """La conversación con un compañero (la crea si no existe)."""
    if otra_id == user_id:
        raise EquipoError("No puedes escribirte a ti")
    if otra_id not in await espacios.con_espacio(org_id, db):
        raise EquipoError("Esa persona todavía no tiene el chat del equipo", 404)
    quienes = {user_id, otra_id}
    for c in (
        await db.execute(select(Community).where(Community.org_id == org_id, Community.equipo == DIRECTO))
    ).scalars().all():
        if leer_miembros(c.miembros) == quienes:
            return c.community_uuid
    return (await _crear(org_id, "Conversación", "", DIRECTO, sorted(quienes), db)).community_uuid


def _limpiar(nombre: Any) -> str:
    n = " ".join(str(nombre or "").split())[:60]
    if not n:
        raise EquipoError("Ponle un nombre al canal")
    return n


async def crear_canal(org_id: int, nombre: Any, descripcion: Any, miembros: Iterable[Any], user_id: int, db: AsyncSession) -> str:
    con = set(await espacios.con_espacio(org_id, db)) | {user_id}
    dentro = sorted({int(m) for m in (miembros or []) if int(m) in con})
    if dentro and user_id not in dentro:
        dentro.append(user_id)
    c = await _crear(org_id, _limpiar(nombre), " ".join(str(descripcion or "").split())[:200], CANAL, dentro, db)
    return c.community_uuid


async def _canal(org_id: int, uuid: str, user_id: int, db: AsyncSession) -> Community:
    c = (
        await db.execute(select(Community).where(Community.org_id == org_id, Community.community_uuid == uuid, Community.equipo == CANAL))
    ).scalars().first()
    if c is None or not entra(c.equipo, c.miembros, user_id, True):
        raise EquipoError("Ese canal no existe", 404)
    return c


async def cambiar_canal(org_id: int, uuid: str, nombre: Any, descripcion: Any, user_id: int, db: AsyncSession) -> None:
    c = await _canal(org_id, uuid, user_id, db)
    if nombre is not None:
        c.name = _limpiar(nombre)
    if descripcion is not None:
        c.description = " ".join(str(descripcion or "").split())[:200]
    c.update_date = str(datetime.now())
    db.add(c)
    await db.commit()


async def borrar_canal(org_id: int, uuid: str, user_id: int, db: AsyncSession) -> None:
    await db.delete(await _canal(org_id, uuid, user_id, db))
    await db.commit()


# ── El aviso en el móvil ────────────────────────────────────────────────────


def clave_aviso(uuid_canal: str, uuid_mensaje: str, seguro: bool, ahora: datetime) -> str:
    """La misma clave no avisa dos veces: un directo o una mención, una por
    mensaje; un canal, una cada `MINUTOS_CANAL` minutos. Pura."""
    if seguro:
        return f"chat-equipo:{uuid_mensaje}"
    return f"chat-equipo:{uuid_canal}:{int(ahora.timestamp() // (MINUTOS_CANAL * 60))}"


async def avisar(canal: Community, mensaje: Any, autor_id: int, db: AsyncSession) -> int:
    """A los del canal, menos a quien escribe. Nunca rompe el envío."""
    if not es_del_equipo(canal):
        return 0
    try:
        from src.services.avisos_movil.avisos_movil import avisar_usuario_sin_esperar
        from src.services.communities.engagement import extracto_ultimo, mentions_user, message_text, texto_para_menciones

        con = set(await espacios.con_espacio(canal.org_id, db))
        dentro = leer_miembros(canal.miembros)
        destino = (con & dentro if dentro else con) - {autor_id}
        if not destino:
            return 0
        gente = {u.id: u for u in (await db.execute(select(User).where(User.id.in_(destino | {autor_id})))).scalars().all()}  # type: ignore
        quien = _nombre(gente[autor_id]).split(" ")[0] if autor_id in gente else "Alguien"
        directo = canal.equipo == DIRECTO
        titulo = quien if directo else f"{quien} en {canal.name}"
        texto = " ".join(message_text(mensaje.content).split())[:160] or extracto_ultimo("", mensaje.content or "") or "Mensaje nuevo"
        para_menciones = texto_para_menciones(mensaje)
        ahora = datetime.now()
        for uid in destino:
            seguro = directo or (uid in gente and mentions_user(para_menciones, gente[uid]))
            avisar_usuario_sin_esperar(
                uid, "chat-equipo", titulo, texto, ruta_del_canal(canal.community_uuid),
                clave_aviso(canal.community_uuid, mensaje.discussion_uuid, seguro, ahora),
            )
        return len(destino)
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo avisar del mensaje del equipo")
        return 0
