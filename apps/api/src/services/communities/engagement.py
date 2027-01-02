"""
No leídos, menciones y encuestas de la comunidad.

Los "no leídos" se calculan comparando la fecha de cada mensaje con la última
vez que el alumno abrió ese canal (tabla channel_read_state). Las menciones se
detectan sobre el texto del mensaje: @all y @nombre.
"""

import json
import logging
import re
from datetime import datetime, timezone
from types import SimpleNamespace
from typing import List, Optional, Tuple

from fastapi import HTTPException, Request
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.communities.communities import Community
from src.db.communities.discussions import Discussion
from src.db.community_engagement import (
    ChannelReadState,
    NotificationDismissed,
    NotificationFeed,
    NotificationItem,
    NotificationSeen,
    OrgNotification,
    PollVote,
    PollResults,
    UnreadCount,
)
from src.db.user_organizations import UserOrganization
from src.db.users import AnonymousUser, PublicUser, User

logger = logging.getLogger(__name__)

MENTION_ALL = "@all"
# «Nunca ha mirado los avisos de trabajo», distinto de "" (= la marca general).
ANTES_DE_TODO = "1970-01-01T00:00:00+00:00"


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def como_fecha_de_mensaje(marca: str) -> str:
    """La marca de «leído» (UTC con zona, «2026-11-09T07:00:00+00:00») en el
    formato en que se guardan los mensajes (`str(datetime.now())`, hora del
    servidor sin zona, «2026-11-09 07:00:00.123»), para poder compararlas
    como texto (09/11/2026). Antes se comparaban tal cual y la «T» frente al
    espacio hacía que un mensaje del mismo día nunca saliera como nuevo."""
    if not marca:
        return ""
    try:
        d = datetime.fromisoformat(str(marca).replace("Z", "+00:00"))
        if d.tzinfo is not None:
            d = d.astimezone().replace(tzinfo=None)
        return str(d)
    except (TypeError, ValueError):
        return str(marca)


def ruta_canal(community_uuid: str, discussion_uuid: str = "") -> str:
    """La dirección de un canal (o de una publicación suya) dentro de la
    escuela, SIN los prefijos `community_` / `discussion_`: la página se los
    pone (16/11/2026; antes los avisos llevaban «/community/community_…», la
    página lo doblaba y salía «no tienes acceso»). Función pura, con test."""
    c = str(community_uuid or "")
    c = c[len("community_"):] if c.startswith("community_") else c
    ruta = f"/community/{c}"
    if discussion_uuid:
        d = str(discussion_uuid)
        d = d[len("discussion_"):] if d.startswith("discussion_") else d
        ruta += f"/discussion/{d}"
    return ruta


def ruta_de(community) -> str:
    """La página de un canal: la de la comunidad o, si es del chat del equipo,
    la del espacio de Trabajo (22/12/2026)."""
    if getattr(community, "equipo", ""):
        from src.services.equipo.chat_equipo import ruta_del_canal

        return ruta_del_canal(community.community_uuid)
    return ruta_canal(community.community_uuid)


def instante(fecha: str) -> datetime:
    """Una fecha de la campana como instante comparable (16/11/2026).

    Las fuentes no escriben igual: los mensajes van como
    `str(datetime.now())` («2026-11-16 09:00:00.1», hora del servidor sin
    zona) y la marca de «visto» y otros avisos en ISO con zona
    («2026-11-16T08:00:00+00:00»). Comparadas como texto, la «T» frente al
    espacio hacía que un mensaje del mismo día nunca encendiera el punto rojo.
    Sin zona = hora del servidor (como `como_fecha_de_mensaje`). Lo que no se
    entiende cuenta como lo más antiguo. Función pura, con test."""
    if not fecha:
        return datetime.min.replace(tzinfo=timezone.utc)
    try:
        d = datetime.fromisoformat(str(fecha).strip().replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return datetime.min.replace(tzinfo=timezone.utc)
    if d.tzinfo is None:
        d = d.astimezone()
    return d


def es_nuevo(fecha: str, visto: str) -> bool:
    """Si algo de la campana es posterior a la última vez que se abrió."""
    if not fecha:
        return False
    if not visto:
        return True
    return instante(fecha) > instante(visto)


def _user_id_or_401(current_user) -> int:
    uid = getattr(current_user, "id", None)
    if not uid:
        raise HTTPException(status_code=401, detail="Authentication required")
    return int(uid)


def message_text(content: Optional[str]) -> str:
    """El contenido va como JSON de ProseMirror; se saca el texto plano."""
    if not content:
        return ""
    try:
        doc = json.loads(content)
    except Exception:
        return str(content)

    out: List[str] = []

    def walk(node):
        if isinstance(node, dict):
            if node.get("type") == "text" and isinstance(node.get("text"), str):
                out.append(node["text"])
            for child in node.get("content") or []:
                walk(child)
        elif isinstance(node, list):
            for child in node:
                walk(child)

    walk(doc)
    return " ".join(out)


def mentions_in(text: str) -> Tuple[bool, List[str]]:
    """(¿menciona a todos?, nombres mencionados en minúsculas)."""
    low = (text or "").lower()
    all_flag = MENTION_ALL in low or "@todos" in low
    names = [m.group(1).lower() for m in re.finditer(r"@([\wáéíóúüñ.\-]{2,40})", text or "")]
    names = [n for n in names if n not in ("all", "todos")]
    return all_flag, names


def texto_para_menciones(discussion) -> str:
    """Donde se buscan las menciones: el título y el cuerpo.

    En los canales de tablón el título es un campo aparte (13/10: un «@all» en
    el título de una publicación no avisaba a nadie). En el chat el título es la
    primera línea del mensaje, así que leerlo dos veces no cambia nada.
    """
    return f"{getattr(discussion, 'title', '') or ''}\n{message_text(discussion.content)}"


def mentions_user(text: str, user: User, con_all: bool = True) -> bool:
    """`con_all=False`: un @all no cuenta (el equipo; solo avisa a alumnos)."""
    all_flag, names = mentions_in(text)
    if all_flag and con_all:
        return True
    candidates = {
        (user.username or "").lower(),
        (user.first_name or "").lower(),
        f"{(user.first_name or '').lower()}.{(user.last_name or '').lower()}".strip("."),
    }
    candidates.discard("")
    return any(n in candidates for n in names)


async def _community_or_404(community_uuid: str, db_session: AsyncSession) -> Community:
    community = (
        await db_session.execute(
            select(Community).where(Community.community_uuid == community_uuid)
        )
    ).scalars().first()
    if not community:
        raise HTTPException(status_code=404, detail="Community not found")
    return community


async def mark_channel_read(
    community_uuid: str,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> dict:
    user_id = _user_id_or_401(current_user)
    community = await _community_or_404(community_uuid, db_session)

    row = (
        await db_session.execute(
            select(ChannelReadState).where(
                ChannelReadState.user_id == user_id,
                ChannelReadState.community_id == community.id,
            )
        )
    ).scalars().first()

    now = _now()
    if row:
        row.last_read_at = now
    else:
        row = ChannelReadState(user_id=user_id, community_id=community.id, last_read_at=now)
    db_session.add(row)
    await db_session.commit()
    return {"community_uuid": community_uuid, "last_read_at": now}


async def get_read_states(
    current_user: PublicUser | AnonymousUser, db_session: AsyncSession
) -> dict:
    """{community_uuid: last_read_at} — lo usa el chat para la línea de nuevos."""
    user_id = _user_id_or_401(current_user)
    rows = (
        await db_session.execute(
            select(Community.community_uuid, ChannelReadState.last_read_at)
            .join(ChannelReadState, ChannelReadState.community_id == Community.id)  # type: ignore
            .where(ChannelReadState.user_id == user_id)
        )
    ).all()
    return {uuid: last for uuid, last in rows}


async def get_unread(
    request: Request,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> List[UnreadCount]:
    """
    Mensajes sin leer por canal, y cuántos de ellos te mencionan.

    Se traen solo los mensajes posteriores a la última lectura de cada canal, no
    el historial entero.
    """
    user_id = _user_id_or_401(current_user)

    user = (await db_session.execute(select(User).where(User.id == user_id))).scalars().first()
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")

    org_ids = [
        r for r in (
            await db_session.execute(
                select(UserOrganization.org_id).where(UserOrganization.user_id == user_id)
            )
        ).scalars().all()
    ]
    if not org_ids:
        return []

    communities = (
        await db_session.execute(
            select(Community).where(Community.org_id.in_(org_ids))  # type: ignore
        )
    ).scalars().all()
    vistos = await _canales_que_ve(user_id, org_ids, db_session)
    if vistos is not None:
        communities = [c for c in communities if c.id in vistos]
    if not communities:
        return []

    read_rows = (
        await db_session.execute(
            select(ChannelReadState.community_id, ChannelReadState.last_read_at).where(
                ChannelReadState.user_id == user_id
            )
        )
    ).all()
    read_map = {cid: last for cid, last in read_rows}
    alta = await _alta(user_id, db_session)

    # Un @all solo cuenta como mención para los alumnos, igual que en la
    # campana (16/11/2026): al equipo solo su nombre.
    es_alumno = await _es_alumno(user_id, org_ids, db_session)
    resumen = await _resumen_nuevos(
        user_id, communities, read_map, alta, db_session, user=user, con_all=es_alumno
    )

    out: List[UnreadCount] = []
    for community in communities:
        r = resumen.get(community.id)
        if not r:
            continue
        out.append(
            UnreadCount(
                community_uuid=community.community_uuid,
                unread=r["n"],
                mentions=r["menciones"],
                equipo=bool(community.equipo),
            )
        )
    return out


def extracto_ultimo(title: str, content: str) -> str:
    """El extracto del último mensaje de un canal para la lista de la app
    (19/12/2026): el título si es una publicación del tablón; si no, el texto;
    y si solo lleva un adjunto, qué es. Función pura, con test."""
    # La negrita de WhatsApp (*así*) no se pinta aquí: sin los asteriscos
    # (también en el título: en un chat, el título es la primera línea).
    def sin_negrita(t: str) -> str:
        return re.sub(r"\*(\S(?:[^*]*\S)?)\*", r"\1", t)

    titulo = sin_negrita(re.sub(r"\s+", " ", title or "").strip())
    if titulo:
        return _short(titulo, 120)
    texto = sin_negrita(re.sub(r"\s+", " ", message_text(content)).strip())
    if texto:
        return _short(texto, 120)
    tipos = []
    try:
        doc = json.loads(content or "")
        tipos = [str((a or {}).get("kind") or "") for a in (doc.get("attachments") or [])] if isinstance(doc, dict) else []
    except Exception:
        tipos = []
    if "image" in tipos:
        return "📷 Foto"
    if "audio" in tipos:
        return "🎤 Nota de voz"
    if tipos:
        return "📎 Archivo"
    return ""


async def ultimos_por_canal(current_user, db_session: AsyncSession) -> List[dict]:
    """El último mensaje de cada canal que esta persona ve (19/12/2026), para
    que la lista de Comunidad de la app sea como la de una app de chats:
    quién escribió, qué y cuándo. Dos consultas: la fecha del último por canal
    y esos mensajes con el nombre de quien los escribió."""
    from sqlalchemy import and_, func, or_

    user_id = _user_id_or_401(current_user)
    org_ids = await _user_org_ids(user_id, db_session)
    if not org_ids:
        return []
    communities = (
        await db_session.execute(select(Community).where(Community.org_id.in_(org_ids)))  # type: ignore
    ).scalars().all()
    vistos = await _canales_que_ve(user_id, org_ids, db_session)
    if vistos is not None:
        communities = [c for c in communities if c.id in vistos]
    if not communities:
        return []
    por_id = {c.id: c for c in communities}
    # Lo de quien has bloqueado no es «lo último» (22/12/2026).
    from src.services.moderacion.moderacion import bloqueados_de

    bloqueados = await bloqueados_de(user_id, db_session)
    maximos = (
        await db_session.execute(
            select(Discussion.community_id, func.max(Discussion.creation_date))
            .where(Discussion.community_id.in_(list(por_id)), Discussion.author_id.not_in(bloqueados))  # type: ignore
            .group_by(Discussion.community_id)
        )
    ).all()
    maximos = [(cid, m) for cid, m in maximos if m]
    if not maximos:
        return []
    filas = (
        await db_session.execute(
            select(
                Discussion.community_id,
                Discussion.creation_date,
                Discussion.title,
                Discussion.content,
                Discussion.author_id,
                User.first_name,
                User.username,
            )
            .join(User, User.id == Discussion.author_id, isouter=True)  # type: ignore
            .where(
                Discussion.author_id.not_in(bloqueados),  # type: ignore
                or_(*[and_(Discussion.community_id == cid, Discussion.creation_date == m) for cid, m in maximos]),
            )
        )
    ).all()
    out: dict = {}
    for cid, fecha, title, content, autor_id, nombre, usuario in filas:
        if cid in out:
            continue
        out[cid] = {
            "community_uuid": por_id[cid].community_uuid,
            "at": fecha or "",
            "autor": "Tú" if autor_id == user_id else ((nombre or usuario or "").strip().split(" ")[0]),
            "texto": extracto_ultimo(title or "", content or ""),
        }
    return list(out.values())


async def _es_alumno(user_id: int, org_ids: List[int], db_session: AsyncSession) -> bool:
    from src.security.rbac.constants import STUDENT_ROLE_ID

    roles = (
        await db_session.execute(
            select(UserOrganization.role_id).where(
                UserOrganization.user_id == user_id, UserOrganization.org_id.in_(org_ids)  # type: ignore
            )
        )
    ).scalars().all()
    return any(r == STUDENT_ROLE_ID for r in roles)


def _condicion_nuevos(user_id: int, communities, read_map: dict, alta: str, bloqueados=()):
    """La misma condición que `_nuevos_por_canal`: mensajes de otros, de cada
    canal, después de su última lectura (o del alta). None = sin canales."""
    from sqlalchemy import and_, or_

    condiciones = []
    for community in communities:
        desde = desde_cuando(read_map.get(community.id) or "", alta)
        condicion = Discussion.community_id == community.id
        if desde:
            condicion = and_(condicion, Discussion.creation_date > desde)  # type: ignore
        condiciones.append(condicion)
    if not condiciones:
        return None
    return and_(Discussion.author_id.not_in({user_id, *bloqueados}), or_(*condiciones))  # type: ignore


async def _resumen_nuevos(
    user_id: int,
    communities,
    read_map: dict,
    alta: str,
    db_session: AsyncSession,
    user=None,
    con_all: bool = True,
) -> dict:
    """Lo nuevo de cada canal, CONTADO en la base de datos (16/11/2026).

    Antes se traían los mensajes enteros (contenido incluido) solo para
    contarlos, y lo piden la barra y la campana de cada pestaña cada minuto.
    Ahora: una consulta cuenta y da la fecha del último por canal; otra trae
    solo título y texto de los que llevan una «@» (para las menciones, si se
    pasa `user`); y otra, el último mensaje de cada canal (para el extracto).

    Devuelve {id del canal: {"n", "ultima", "menciones", "ultimo"}}, con
    `ultimo` = (título, contenido) del último mensaje nuevo."""
    from sqlalchemy import and_, func, or_

    from src.services.moderacion.moderacion import bloqueados_de

    bloqueados = await bloqueados_de(user_id, db_session)
    condicion = _condicion_nuevos(user_id, communities, read_map, alta, bloqueados)
    if condicion is None:
        return {}
    filas = (
        await db_session.execute(
            select(
                Discussion.community_id,
                func.count(Discussion.id),
                func.max(Discussion.creation_date),
            )
            .where(condicion)
            .group_by(Discussion.community_id)
        )
    ).all()
    out: dict = {
        cid: {"n": int(n or 0), "ultima": ultima or "", "menciones": 0, "ultimo": ("", "")}
        for cid, n, ultima in filas
        if n
    }
    if not out:
        return {}

    del_equipo = {c.id for c in communities if getattr(c, "equipo", "")}
    if user is not None:
        candidatas = (
            await db_session.execute(
                select(Discussion.community_id, Discussion.title, Discussion.content).where(
                    condicion,
                    or_(Discussion.content.contains("@"), Discussion.title.contains("@")),  # type: ignore
                )
            )
        ).all()
        for cid, title, content in candidatas:
            # En el chat del equipo, @all es para el equipo (22/12/2026).
            if cid in out and mentions_user(
                texto_para_menciones(SimpleNamespace(title=title, content=content)), user, con_all=con_all or cid in del_equipo
            ):
                out[cid]["menciones"] += 1

    ultimos = (
        await db_session.execute(
            select(Discussion.community_id, Discussion.creation_date, Discussion.title, Discussion.content).where(
                Discussion.author_id.not_in({user_id, *bloqueados}),  # type: ignore
                or_(*[
                    and_(Discussion.community_id == cid, Discussion.creation_date == r["ultima"])  # type: ignore
                    for cid, r in out.items()
                ]),
            )
        )
    ).all()
    for cid, _fecha, title, content in ultimos:
        if cid in out:
            out[cid]["ultimo"] = (title or "", content or "")
    return out


async def _nuevos_por_canal(
    user_id: int, communities, read_map: dict, alta: str, db_session: AsyncSession
) -> dict:
    """
    Los mensajes de otros que esta persona aún no ha leído, por canal, en UNA
    sola consulta (10/11/2026).

    Antes se hacía una consulta por canal, y esto lo piden la barra («sin
    leer») y la campana de cada pestaña abierta, cada minuto: con diez canales
    eran veinte consultas por minuto y persona. El resultado es el mismo: la
    fecha de cada canal se sigue comparando en la base de datos, como antes
    (no en Python: el orden de los textos no es igual en los dos sitios).

    Devuelve {id del canal: [mensajes]}; un canal sin nada nuevo no sale.
    """
    from sqlalchemy import and_, or_

    condiciones = []
    for community in communities:
        desde = desde_cuando(read_map.get(community.id) or "", alta)
        condicion = Discussion.community_id == community.id
        if desde:
            condicion = and_(condicion, Discussion.creation_date > desde)  # type: ignore
        condiciones.append(condicion)
    if not condiciones:
        return {}
    rows = (
        await db_session.execute(
            select(Discussion).where(
                Discussion.author_id != user_id,  # lo tuyo no cuenta como nuevo
                or_(*condiciones),
            )
        )
    ).scalars().all()
    por_canal: dict = {}
    for d in rows:
        por_canal.setdefault(d.community_id, []).append(d)
    return por_canal


####################################################
# Qué canales ve cada uno (25/10/2026)
####################################################


def puede_ver_canal(publico: bool, grupos_del_canal: set, mis_grupos: set) -> bool:
    """Las mismas reglas que la lista de canales (communities.py): público, o
    sin grupos, o con un grupo del que soy. Función pura, con test."""
    return bool(publico) or not grupos_del_canal or bool(set(grupos_del_canal) & set(mis_grupos))


async def _canales_que_ve(user_id: int, org_ids: List[int], db_session: AsyncSession) -> Optional[set]:
    """Lo de `_canales_de_la_comunidad` y, además, los del chat del equipo
    (22/12/2026, services/equipo/chat_equipo.py): a quien no le tocan se le
    quitan SIEMPRE (también a un administrador un mensaje entre otros dos)."""
    from src.services.equipo.chat_equipo import ocultos_para

    vistos = await _canales_de_la_comunidad(user_id, org_ids, db_session)
    ocultos = await ocultos_para(user_id, org_ids, db_session)
    if vistos is None and not ocultos:
        return None
    filas = (
        await db_session.execute(
            select(Community.id, Community.equipo).where(Community.org_id.in_(org_ids))  # type: ignore
        )
    ).all()
    # Los del equipo no siguen las reglas de grupos: o le tocan o no.
    return {
        cid for cid, equipo in filas
        if cid not in ocultos and (bool(equipo) or vistos is None or cid in vistos)
    }


async def _canales_de_la_comunidad(user_id: int, org_ids: List[int], db_session: AsyncSession) -> Optional[set]:
    """Los ids de los canales que esta persona puede abrir; None = todos (los
    administradores). Con la comunidad separada por grupos (la beta y el
    programa nuevo, 25/10/2026), la campana y los «sin leer» de un alumno no
    pueden hablarle de canales que no ve: le saldría «15 mensajes nuevos en»
    un canal que al pulsar le da error."""
    from src.db.usergroup_resources import UserGroupResource
    from src.db.usergroup_user import UserGroupUser
    from src.security.rbac.constants import ADMIN_OR_MAINTAINER_ROLE_IDS
    from src.security.superadmin import is_user_superadmin

    roles = (
        await db_session.execute(
            select(UserOrganization.role_id).where(
                UserOrganization.user_id == user_id, UserOrganization.org_id.in_(org_ids)  # type: ignore
            )
        )
    ).scalars().all()
    if any(r in ADMIN_OR_MAINTAINER_ROLE_IDS for r in roles) or await is_user_superadmin(user_id, db_session):
        return None
    # Nawar (14/12/2026): la cuenta de auditoría ve todos los canales.
    from src.services.equipo.auditores import es_auditor

    for oid in org_ids:
        if await es_auditor(user_id, oid, db_session):
            return None
    mis_grupos = set(
        (
            await db_session.execute(select(UserGroupUser.usergroup_id).where(UserGroupUser.user_id == user_id))
        ).scalars().all()
    )
    # Nawar (10/11/2026): el closer ve los canales del programa nuevo.
    from src.services.panel.tandas import programa_del_closer

    for oid in org_ids:
        programa = await programa_del_closer(user_id, oid, db_session)
        if programa:
            mis_grupos.add(programa)
    grupos_de: dict = {}
    for uuid, gid in (
        await db_session.execute(
            select(UserGroupResource.resource_uuid, UserGroupResource.usergroup_id).where(
                UserGroupResource.org_id.in_(org_ids)  # type: ignore
            )
        )
    ).all():
        grupos_de.setdefault(uuid, set()).add(gid)
    canales = (
        await db_session.execute(
            select(Community.id, Community.community_uuid, Community.public).where(Community.org_id.in_(org_ids))  # type: ignore
        )
    ).all()
    # Lo puesto a mano a un alumno gana a sus grupos (24/12/2026).
    from src.services.panel.acceso_persona import reglas_de

    a_mano = await reglas_de(user_id, db_session)
    return {
        cid
        for cid, uuid, publico in canales
        if a_mano.get(uuid, puede_ver_canal(publico, grupos_de.get(uuid, set()), mis_grupos))
    }


####################################################
# Campana de notificaciones
####################################################


async def _alta(user_id: int, db_session: AsyncSession) -> str:
    """Cuándo entró esta persona en la escuela, en el formato de los mensajes.

    La campana y el «sin leer» cuentan desde aquí (10/11/2026, "¿por qué
    alguien nuevo tiene tantas notificaciones?"): a quien entra hoy no le son
    nuevos los 25 mensajes de hace semanas, los avisos de octubre ni un @all
    de antes de llegar. Sin fecha, "" (cuenta todo, como antes)."""
    fechas = [
        f for f in (
            await db_session.execute(
                select(UserOrganization.creation_date).where(UserOrganization.user_id == user_id)
            )
        ).scalars().all() if f
    ]
    return como_fecha_de_mensaje(min(fechas)) if fechas else ""


def desde_cuando(last_read: str, alta: str) -> str:
    """Desde qué momento cuentan los mensajes de un canal: la última lectura o,
    si nunca lo ha abierto, el día que entró (lo más reciente de las dos)."""
    leido = como_fecha_de_mensaje(last_read) if last_read else ""
    return max(leido, alta or "")


def antes_de_entrar(fecha: str, alta: str) -> bool:
    """Si algo pasó antes de que esta persona entrara en la escuela."""
    return bool(alta and fecha and como_fecha_de_mensaje(fecha) < alta)


async def _user_org_ids(user_id: int, db_session: AsyncSession) -> List[int]:
    return list(
        (
            await db_session.execute(
                select(UserOrganization.org_id).where(UserOrganization.user_id == user_id)
            )
        ).scalars().all()
    )


def _short(text: str, size: int = 160) -> str:
    text = (text or "").strip()
    return text if len(text) <= size else text[: size - 3].rstrip() + "…"


async def _mention_items(
    user: User, org_ids: List[int], db_session: AsyncSession
) -> List[dict]:
    """Mensajes de la comunidad que nombran al alumno (@nombre o @all)."""
    rows = (
        await db_session.execute(
            select(Discussion, Community, User)
            .join(Community, Community.id == Discussion.community_id)  # type: ignore
            .join(User, User.id == Discussion.author_id)  # type: ignore
            .where(
                Community.org_id.in_(org_ids),  # type: ignore
                Discussion.author_id != user.id,
            )
            .order_by(Discussion.creation_date.desc())  # type: ignore
            .limit(300)
        )
    ).all()

    vistos = await _canales_que_ve(user.id, org_ids, db_session)
    # Un @all es para los alumnos (16/11/2026, usuario: "cuando pongo @all no
    # debe coger a profes, sino a alumnos"). Al equipo solo le avisa su nombre.
    from src.security.rbac.constants import STUDENT_ROLE_ID

    roles = (
        await db_session.execute(
            select(UserOrganization.role_id).where(
                UserOrganization.user_id == user.id, UserOrganization.org_id.in_(org_ids)  # type: ignore
            )
        )
    ).scalars().all()
    es_alumno = any(r == STUDENT_ROLE_ID for r in roles)
    from src.services.moderacion.moderacion import bloqueados_de

    bloqueados = await bloqueados_de(user.id, db_session)
    out: List[dict] = []
    for discussion, community, author in rows:
        if discussion.author_id in bloqueados:
            continue
        if vistos is not None and community.id not in vistos:
            continue
        if not mentions_user(texto_para_menciones(discussion), user, con_all=es_alumno or bool(community.equipo)):
            continue
        text = message_text(discussion.content)
        # En un tablón lo que se lee primero es el título de la publicación.
        if getattr(community, "kind", "chat") == "posts" and discussion.title:
            text = f"{discussion.title}: {text}" if text else discussion.title
        who = author.first_name or author.username or "Alguien"
        out.append(
            {
                "id": f"mention:{discussion.discussion_uuid}",
                "kind": "mention",
                "title": f"{who} te ha mencionado" + ("" if community.equipo == "directo" else f" en {community.name or 'la comunidad'}"),
                "excerpt": _short(text),
                "url": ruta_de(community),
                "date": discussion.creation_date or "",
            }
        )
    return out


async def _channel_items(
    user: User, org_ids: List[int], db_session: AsyncSession
) -> List[dict]:
    """Cuántos mensajes nuevos hay en cada canal, uno por canal.

    Sustituye a los "Mensaje importante en …", que salían de `is_pinned`
    (decisión del usuario, sept 2026). Dos motivos: la palabra *importante* se
    gasta si se usa para cualquier cosa que el equipo fije —incluida una
    respuesta a alguien—, y sobre todo el fijado se queda ahí arriba **días**,
    así que la campana repetía el mismo aviso cada vez que se abría. Un fijado
    es algo que se consulta, no algo que acaba de pasar; y la campana es para lo
    que acaba de pasar. Los fijados se leen ahora en su propio sitio, dentro del
    canal (menú ⋮ → Ver los fijados).

    El identificador lleva la fecha del último mensaje sin leer: así, si el
    alumno descarta el aviso y luego llega otro mensaje, vuelve a salir. Con un
    id fijo por canal, descartarlo una vez lo callaría para siempre.
    """
    communities = (
        await db_session.execute(
            select(Community).where(Community.org_id.in_(org_ids))  # type: ignore
        )
    ).scalars().all()
    vistos = await _canales_que_ve(user.id, org_ids, db_session)
    if vistos is not None:
        communities = [c for c in communities if c.id in vistos]
    if not communities:
        return []

    read_rows = (
        await db_session.execute(
            select(ChannelReadState.community_id, ChannelReadState.last_read_at).where(
                ChannelReadState.user_id == user.id
            )
        )
    ).all()
    read_map = {cid: last for cid, last in read_rows}
    alta = await _alta(user.id, db_session)

    resumen = await _resumen_nuevos(user.id, communities, read_map, alta, db_session)
    from src.services.equipo.chat_equipo import nombres_directos

    directos = await nombres_directos([c for c in communities if c.id in resumen], user.id, db_session)

    out: List[dict] = []
    for community in communities:
        r = resumen.get(community.id)
        if not r:
            continue

        ultimo_titulo, ultimo_contenido = r["ultimo"]
        cuantos = r["n"]
        nombre = community.name or "la comunidad"
        titulo = (
            f"1 mensaje nuevo en {nombre}"
            if cuantos == 1
            else f"{cuantos} mensajes nuevos en {nombre}"
        )
        if community.id in directos:
            titulo = f"{directos[community.id]['nombre']} te ha escrito" + (f" ({cuantos} mensajes)" if cuantos > 1 else "")
        fecha = r["ultima"]

        out.append(
            {
                "id": f"channel:{community.community_uuid}:{fecha}",
                "kind": "channel",
                "title": titulo,
                "excerpt": _short(message_text(ultimo_contenido) or ultimo_titulo or ""),
                "url": ruta_de(community),
                "date": fecha,
            }
        )
    return out


def avisos_de_comentarios(filas, user_id: int) -> List[dict]:
    """«Ana ha comentado tu publicación» (16/11/2026), una línea por
    publicación con los comentarios de otros. `filas` = (comentario,
    publicación, canal, autor del comentario), de lo más nuevo a lo más viejo.
    El id lleva la fecha del último comentario, como los de los canales: si se
    quita y llega otro comentario, vuelve a salir. Función pura, con test."""
    por_post: dict = {}
    orden: List[str] = []
    for comentario, post, canal, autor in filas:
        if comentario.author_id == user_id or post.author_id != user_id:
            continue
        clave = post.discussion_uuid
        if clave not in por_post:
            por_post[clave] = {"post": post, "canal": canal, "ultimo": comentario, "nombres": []}
            orden.append(clave)
        nombre = (getattr(autor, "first_name", "") or getattr(autor, "username", "") or "Alguien").strip()
        if nombre not in por_post[clave]["nombres"]:
            por_post[clave]["nombres"].append(nombre)
    out: List[dict] = []
    for clave in orden:
        g = por_post[clave]
        nombres = g["nombres"]
        quien = nombres[0] if len(nombres) == 1 else (
            f"{nombres[0]} y {nombres[1]}" if len(nombres) == 2 else f"{nombres[0]} y {len(nombres) - 1} más"
        )
        verbo = "ha comentado" if len(nombres) == 1 else "han comentado"
        post = g["post"]
        titulo_post = (post.title or "").strip()
        fecha = g["ultimo"].creation_date or ""
        out.append(
            {
                "id": f"comment:{post.discussion_uuid}:{fecha}",
                "kind": "comment",
                "title": f"{quien} {verbo} tu publicación" + (f" «{_short(titulo_post, 60)}»" if titulo_post else ""),
                "excerpt": _short(message_text(g["ultimo"].content)),
                "url": ruta_canal(g["canal"].community_uuid, post.discussion_uuid),
                "date": fecha,
            }
        )
    return out


async def _comment_items(user: User, org_ids: List[int], db_session: AsyncSession) -> List[dict]:
    """Comentarios de otros en las publicaciones de tablón de esta persona.
    Solo campana, sin correo."""
    from src.db.communities.discussion_comments import DiscussionComment

    filas = (
        await db_session.execute(
            select(DiscussionComment, Discussion, Community, User)
            .join(Discussion, Discussion.id == DiscussionComment.discussion_id)  # type: ignore
            .join(Community, Community.id == Discussion.community_id)  # type: ignore
            .join(User, User.id == DiscussionComment.author_id)  # type: ignore
            .where(
                Discussion.author_id == user.id,
                DiscussionComment.author_id != user.id,
                Community.org_id.in_(org_ids),  # type: ignore
            )
            .order_by(DiscussionComment.creation_date.desc())  # type: ignore
            .limit(200)
        )
    ).all()
    vistos = await _canales_que_ve(user.id, org_ids, db_session)
    if vistos is not None:
        filas = [f for f in filas if f[2].id in vistos]
    from src.services.moderacion.moderacion import bloqueados_de

    bloqueados = await bloqueados_de(user.id, db_session)
    if bloqueados:
        filas = [f for f in filas if f[0].author_id not in bloqueados]
    return avisos_de_comentarios(filas, user.id)


async def _announcement_items(org_ids: List[int], db_session: AsyncSession) -> List[dict]:
    """Avisos que ha mandado la escuela (los mismos de la pantalla de Avisos)."""
    rows = (
        await db_session.execute(
            select(OrgNotification)
            .where(OrgNotification.org_id.in_(org_ids))  # type: ignore
            .order_by(OrgNotification.created_at.desc())  # type: ignore
            .limit(15)
        )
    ).scalars().all()

    labels = {
        "class": "Clase confirmada",
        "news": "Novedades de la escuela",
        "announcement": "Nuevo anuncio",
    }
    return [
        {
            "id": f"org:{row.id}",
            "kind": "announcement",
            "title": row.title or labels.get(row.kind, "Nuevo aviso"),
            "excerpt": _short(row.body or labels.get(row.kind, "")),
            "url": row.url or "/",
            "date": row.created_at or "",
        }
        for row in rows
    ]


async def _module_items(
    user_id: int, org_ids: List[int], db_session: AsyncSession
) -> List[dict]:
    """
    Módulos que se le han abierto al alumno hace poco (goteo de contenido).

    No hace falta guardar nada: la fecha de apertura es su fecha de alta más los
    días configurados, así que se calcula. Se muestran los de las últimas 3
    semanas — más atrás ya no es novedad.
    """
    from datetime import timedelta

    from src.db.courses.chapters import Chapter
    from src.db.courses.courses import Course
    from src.services.courses.locks import get_drip_settings

    out: List[dict] = []
    now = datetime.now()

    for org_id in org_ids:
        settings = await get_drip_settings(org_id, db_session)
        offsets = (settings or {}).get("chapters") or {}
        # ⚠️ Las FECHAS FIJAS de la convocatoria, que es como está montado el
        # goteo de esta escuela (módulo 3 el 21 de septiembre, el 4 el 5 de
        # octubre…). Esto faltaba: la campana solo miraba `chapters` —los días
        # desde el alta de cada alumno— así que con fechas fijas **no avisaba
        # nunca de un módulo abierto**, mientras el texto de la campana vacía
        # prometía justo eso.
        fechas = (settings or {}).get("fechas") or {}
        if not isinstance(offsets, dict):
            offsets = {}
        if not isinstance(fechas, dict):
            fechas = {}

        opened: dict[str, datetime] = {}

        # Los alumnos abren la formación por avance (desde el 02/11/2026, todos;
        # antes, solo quien entró desde el 10/10/2026)
        # (`services/courses/avance_modulos.py`): para él, las fechas fijas de
        # la formación NO valen —el 12/10 la campana le habría dicho "has
        # desbloqueado el módulo 4" con el módulo cerrado— y lo que se le
        # abre sale del cálculo. Los que abren al entrar (1 y 2) no son
        # novedad: ya los tiene desde el primer día.
        if settings:
            from src.services.courses.avance_modulos import estado_avance

            avance = await estado_avance(user_id, org_id, db_session, drip=settings)
            if avance:
                fechas = {k: v for k, v in fechas.items() if k not in avance}
                offsets = {k: v for k, v in offsets.items() if k not in avance}
                for chapter_uuid, paso in avance.items():
                    abre = paso.get("abre")
                    # Ni lo de entrada ni lo que ya había empezado son novedad.
                    if paso.get("abierto") and paso.get("como") not in ("entrada", "empezado") and abre is not None:
                        if abre <= now and (now - abre) <= timedelta(days=21):
                            opened[chapter_uuid] = abre

        if not offsets and not fechas and not opened:
            continue

        # Fecha fija: igual para todos, no depende del alta. Se resuelve antes
        # justamente por eso — si el alta no se pudiera leer, el desfase por
        # días se cae pero la fecha de la convocatoria sigue valiendo.
        for chapter_uuid, dia in fechas.items():
            try:
                abre = datetime.fromisoformat(str(dia)[:10])
            except (ValueError, TypeError):
                continue
            if abre <= now and (now - abre) <= timedelta(days=21):
                opened[chapter_uuid] = abre

        uo = (
            await db_session.execute(
                select(UserOrganization).where(
                    UserOrganization.user_id == user_id,
                    UserOrganization.org_id == org_id,
                )
            )
        ).scalars().first()
        enrolled_at = None
        if uo and uo.creation_date:
            try:
                enrolled_at = datetime.fromisoformat(uo.creation_date)
            except (ValueError, TypeError):
                enrolled_at = None

        if enrolled_at is not None:
            for chapter_uuid, offset in offsets.items():
                # La fecha fija manda: si un módulo tiene las dos cosas, la
                # decisión explícita de la convocatoria gana al valor por
                # defecto. Mismo criterio que los candados.
                if chapter_uuid in opened or chapter_uuid in fechas:
                    continue
                try:
                    days = int(offset or 0)
                except (ValueError, TypeError):
                    continue
                if days <= 0:
                    continue
                unlock_at = enrolled_at + timedelta(days=days)
                if unlock_at <= now and (now - unlock_at) <= timedelta(days=21):
                    opened[chapter_uuid] = unlock_at

        if not opened:
            continue

        rows = (
            await db_session.execute(
                select(Chapter, Course)
                .join(Course, Course.id == Chapter.course_id)  # type: ignore
                .where(Chapter.chapter_uuid.in_(list(opened.keys())))  # type: ignore
            )
        ).all()

        for chapter, course in rows:
            course_ref = (course.course_uuid or "").replace("course_", "")
            out.append(
                {
                    "id": f"module:{chapter.chapter_uuid}",
                    "kind": "module",
                    "title": f"Has desbloqueado {chapter.name}",
                    "excerpt": "Ya puedes entrar. Te toca seguir por aquí.",
                    # A la Formación si el capítulo no trae curso, no al
                    # índice `/courses`, que la escuela esconde.
                    "url": (
                        f"/course/{course_ref}"
                        if course_ref
                        else "/course/8a1d1fab-ffbb-44ef-8f21-04ef63676d6e"
                    ),
                    "date": opened[chapter.chapter_uuid].isoformat(),
                }
            )
    return out


async def _decidir_items(user_id: int, org_ids: List[int], db_session: AsyncSession) -> List[dict]:
    """Solo para administradores: cada alumno que ha pagado desde el día del
    cambio y aún no tiene grupo, para elegir si va al programa nuevo o a la
    beta (services/panel/tandas.py). En la escuela y no por correo: así lo
    pidió el usuario (25/10/2026). Desaparece sola al elegir."""
    from src.security.rbac.constants import ADMIN_OR_MAINTAINER_ROLE_IDS
    from src.security.superadmin import is_user_superadmin
    from src.services.panel.tandas import por_decidir

    roles = (
        await db_session.execute(
            select(UserOrganization.role_id).where(
                UserOrganization.user_id == user_id, UserOrganization.org_id.in_(org_ids)  # type: ignore
            )
        )
    ).scalars().all()
    if not (any(r in ADMIN_OR_MAINTAINER_ROLE_IDS for r in roles) or await is_user_superadmin(user_id, db_session)):
        return []
    out: List[dict] = []
    for org_id in org_ids:
        for a in await por_decidir(org_id, db_session, con_motivo=True):
            out.append(
                {
                    "id": f"tanda:{a['id']}",
                    "kind": "decidir",
                    "title": f"{a['nombre']} ha pagado: elige su grupo",
                    "excerpt": (
                        f"{a['motivo']} Te sugerimos la beta (clase de conversación)."
                        if a.get("motivo")
                        else "¿Programa nuevo o beta? Elígelo en Tandas y grupos."
                    ),
                    "url": "/dash/estadisticas?tab=tandas",
                    "date": a["entro"],
                }
            )
    return out


async def _venta_items(user_id: int, org_ids: List[int], db_session: AsyncSession) -> List[dict]:
    """«Venta nueva · 797 €», a los administradores (payments/aviso_venta.py)."""
    from src.services.payments.aviso_venta import para_la_campana

    return await para_la_campana(user_id, org_ids, db_session)


async def _reto_items(user_id: int, org_ids: List[int], db_session: AsyncSession) -> List[dict]:
    """El reto de la semana (services/opdracht/opdracht.py, 23/12/2026)."""
    from src.services.opdracht.opdracht import avisos_alumno, avisos_equipo

    out: List[dict] = []
    for org_id in org_ids:
        out.extend(await avisos_alumno(user_id, org_id, db_session))
        out.extend(await avisos_equipo(user_id, org_id, db_session))
    return out


async def _tareas_items(user_id: int, org_ids: List[int], db_session: AsyncSession) -> List[dict]:
    """Las tareas de las clases (services/tareas/tareas.py): al alumno, la
    presentación nueva de su clase y sus correcciones sin escuchar; al equipo,
    lo que queda por corregir y, a los
    administradores, los check-in de la semana. Sin correo (28/10/2026)."""
    from src.services.courses.locks import is_org_admin, is_org_staff
    from src.services.tareas.tareas import avisos_alumno, avisos_equipo
    from src.security.superadmin import is_user_superadmin

    out: List[dict] = list(await avisos_alumno(user_id, db_session))
    superadmin = await is_user_superadmin(user_id, db_session)
    for org_id in org_ids:
        admin = superadmin or await is_org_admin(user_id, org_id, db_session)
        equipo = admin or await is_org_staff(user_id, org_id, db_session)
        if not equipo:
            # La tarea de la semana (24/12/2026), con la rúbrica encendida.
            try:
                from src.services.tareas.pagina import avisos_de_tarea

                out.extend(await avisos_de_tarea(org_id, user_id, db_session))
            except Exception:  # noqa: BLE001
                await db_session.rollback()
        if equipo:
            out.extend(await avisos_equipo(org_id, admin, db_session, user_id))
            # «Hoy te toca escribir a 4 alumnos» (24/12/2026), si está encendido.
            try:
                from src.services.equipo.para_hoy import para_la_campana as _para_hoy

                out.extend(await _para_hoy(org_id, user_id, admin, db_session))
            except Exception:  # noqa: BLE001
                await db_session.rollback()
            # «N avisos de fallos en ejercicios» (23/11/2026), a los administradores.
            if admin:
                try:
                    from src.services.ejercicios.avisos import para_la_campana

                    out.extend(await para_la_campana(org_id, db_session))
                except Exception:  # noqa: BLE001
                    await db_session.rollback()
                # Reportes de la comunidad sin revisar (22/12/2026).
                try:
                    from src.services.moderacion.moderacion import avisos_campana as _reportes

                    out.extend(await _reportes(org_id, db_session))
                except Exception:  # noqa: BLE001
                    await db_session.rollback()
            # El mensaje del administrador para el profe de esa clase (09/11/2026).
            if not admin:
                try:
                    from src.services.tareas.material_profe import avisos_de_mensajes

                    out.extend(await avisos_de_mensajes(org_id, user_id, db_session))
                except Exception:  # noqa: BLE001
                    pass
                # «Te han asignado: Masterclass · jueves 26 nov» (23/11/2026).
                try:
                    from src.services.tareas.material_profe import avisos_de_asignacion

                    out.extend(await avisos_de_asignacion(org_id, user_id, db_session))
                except Exception:  # noqa: BLE001
                    pass
        # Ayuda y soporte (14/12/2026): al alumno, la respuesta del equipo;
        # a los administradores, las solicitudes sin responder. En blando.
        try:
            from src.services.soporte.soporte import avisos_campana as _avisos_soporte

            out.extend(await _avisos_soporte(user_id, org_id, superadmin or await is_org_admin(user_id, org_id, db_session), db_session))
        except Exception:  # noqa: BLE001
            await db_session.rollback()
        # Reseñas en vídeo (10/11/2026): al alumno invitado y, al
        # administrador, las que quedan por revisar. En blando.
        try:
            from src.services.resenas.resenas import avisos_para

            out.extend(await avisos_para(user_id, org_id, db_session))
        except Exception:  # noqa: BLE001
            pass
    return out


async def _procesos_items(user_id: int, org_ids: List[int], db_session: AsyncSession) -> List[dict]:
    """«Te han asignado un proceso» y «Ha cambiado el proceso…»: los SOP del
    equipo (24/11/2026, services/equipo/procesos.py). También al closer."""
    from src.services.equipo.procesos import avisos

    return await avisos(user_id, org_ids, db_session)


async def _reunion_items(user_id: int, org_ids: List[int], db_session: AsyncSession) -> List[dict]:
    """Las reuniones del equipo (28/12/2026, services/equipo/reuniones.py). También al closer."""
    from src.services.equipo.reuniones import avisos

    return await avisos(user_id, org_ids, db_session)


async def _tareas_equipo_items(user_id: int, org_ids: List[int], db_session: AsyncSession) -> List[dict]:
    """«Te han asignado una tarea» (03/12/2026): las tarjetas de los Tableros
    que alguien le asigna, para la sala de profes (produccion/tableros.py)."""
    from src.services.produccion.tableros import avisos

    return await avisos(user_id, org_ids, db_session)


async def _notas_llamada_items(user_id: int, db_session: AsyncSession) -> List[dict]:
    """«Diego ha dejado una nota en tu llamada con Ana» (13/12/2026): notas
    del equipo de ventas en Grabaciones (contactos/notas_llamada.py)."""
    from src.services.contactos.notas_llamada import avisos

    return await avisos(user_id, db_session)


async def _insignia_items(user_id: int, db_session: AsyncSession) -> List[dict]:
    """«Has superado el módulo 1»: la insignia de la formación (13/11/2026)."""
    from src.services.insignias.insignias import avisos

    return await avisos(user_id, db_session)


async def _nivel_items(user_id: int, org_ids: List[int], db_session: AsyncSession) -> List[dict]:
    """«Has llegado al nivel 2» (29/11/2026): solo a quien ve los puntos."""
    from src.services.puntos.puntos import avisos_de_nivel

    return await avisos_de_nivel(user_id, org_ids, db_session)


async def _lectura_items(org_ids: List[int], db_session: AsyncSession) -> List[dict]:
    """La lectura de la semana (Recursos), la semana en que sale (12/11/2026)."""
    from src.services.lecturas.lecturas import avisos

    out: List[dict] = []
    for org_id in org_ids:
        out.extend(await avisos(org_id, db_session))
    return out


async def _novedad_items(user_id: int, org_ids: List[int], db_session: AsyncSession) -> List[dict]:
    """«Novedad: título» (04/12/2026, en pruebas): las novedades de la escuela
    publicadas en los últimos 21 días que aún no ha leído."""
    from src.services.novedades.novedades import avisos

    return await avisos(user_id, org_ids, db_session)


async def list_notifications(
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
    limit: int = 20,
) -> NotificationFeed:
    """
    Todo lo que el alumno se puede perder, en una lista: menciones, mensajes
    nuevos por canal, avisos de la escuela y módulos que se le acaban de abrir.

    Nada de esto manda correo: la campana es justo para lo que no merece un
    email pero sí que se entere al entrar.
    """
    user_id = _user_id_or_401(current_user)

    user = (await db_session.execute(select(User).where(User.id == user_id))).scalars().first()
    if not user:
        raise HTTPException(status_code=401, detail="Authentication required")

    org_ids = await _user_org_ids(user_id, db_session)
    if not org_ids:
        return NotificationFeed(items=[], unseen=0)

    seen_row = (
        await db_session.execute(
            select(NotificationSeen).where(NotificationSeen.user_id == user_id)
        )
    ).scalars().first()
    last_seen = seen_row.last_seen_at if seen_row else ""
    last_seen_trabajo = (getattr(seen_row, "trabajo_at", "") or last_seen) if seen_row else ""

    raw: List[dict] = []
    # Cada fuente por separado: si una falla (config rara, tabla nueva sin
    # estrenar), la campana sigue enseñando el resto.
    for source in (
        _mention_items(user, org_ids, db_session),
        _channel_items(user, org_ids, db_session),
        _comment_items(user, org_ids, db_session),
        _announcement_items(org_ids, db_session),
        # Fuera los avisos de «Has desbloqueado el módulo N» (16/11/2026,
        # usuario: "quita eso de las notificaciones de todos"). `_module_items`
        # sigue aquí por si se quiere volver a encender.
        _decidir_items(user_id, org_ids, db_session),
        _venta_items(user_id, org_ids, db_session),
        _tareas_items(user_id, org_ids, db_session),
        _reto_items(user_id, org_ids, db_session),
        _lectura_items(org_ids, db_session),
        _insignia_items(user_id, db_session),
        _nivel_items(user_id, org_ids, db_session),
        _procesos_items(user_id, org_ids, db_session),
        _reunion_items(user_id, org_ids, db_session),
        _tareas_equipo_items(user_id, org_ids, db_session),
        _notas_llamada_items(user_id, db_session),
        _novedad_items(user_id, org_ids, db_session),
    ):
        try:
            raw.extend(await source)
        except Exception as e:  # noqa: BLE001
            logger.warning("Fuente de notificaciones no disponible: %s", e)
            # Un error de SQL deja la transacción abortada y las fuentes de
            # después fallaban todas (16/11/2026): se deshace y se vuelve a
            # leer el usuario (el rollback lo deja caducado).
            try:
                await db_session.rollback()
                await db_session.refresh(user)
            except Exception:  # noqa: BLE001
                logger.exception("No se pudo deshacer la transacción de la campana")

    # Lo de antes de entrar en la escuela no es nuevo para esta persona:
    # menciones (un @all de octubre) y avisos del panel. Lo de las clases y
    # tareas se calcula con su propia fecha y sigue saliendo.
    alta = await _alta(user_id, db_session)
    if alta:
        raw = [
            r for r in raw
            if not (r["kind"] in ("mention", "announcement", "channel", "comment") and antes_de_entrar(r.get("date") or "", alta))
        ]

    # Las que el alumno ha quitado a mano no vuelven.
    dismissed = set(
        (
            await db_session.execute(
                select(NotificationDismissed.item_id).where(
                    NotificationDismissed.user_id == user_id
                )
            )
        ).scalars().all()
    )
    if dismissed:
        raw = [r for r in raw if r["id"] not in dismissed]

    raw.sort(key=lambda r: instante(r.get("date") or ""), reverse=True)

    # Los de trabajo del equipo y los de la escuela, cada uno con su tope: que
    # una tarde de mensajes en la comunidad no se coma los del chat del equipo.
    from src.services.equipo.espacios import es_de_trabajo

    for r in raw:
        r["trabajo"] = es_de_trabajo(r["kind"], r["url"])
    primeros = {id(r) for t in (True, False) for r in [x for x in raw if x["trabajo"] is t][:limit]}
    lista = [r for r in raw if id(r) in primeros]

    items = [
        NotificationItem(
            id=r["id"],
            kind=r["kind"],
            title=r["title"],
            excerpt=r["excerpt"],
            url=r["url"],
            date=r["date"],
            is_new=es_nuevo(r["date"], last_seen_trabajo if r["trabajo"] else last_seen),
            course_uuid=str(r.get("course_uuid") or ""),
            trabajo=r["trabajo"],
        )
        for r in lista
    ]

    return NotificationFeed(items=items, unseen=sum(1 for i in items if i.is_new))


async def dismiss_notification(
    item_id: str, current_user: PublicUser | AnonymousUser, db_session: AsyncSession
) -> dict:
    """Quitar una notificación de la campana (la papelera de cada línea)."""
    user_id = _user_id_or_401(current_user)
    key = (item_id or "").strip()[:200]
    if not key:
        raise HTTPException(status_code=400, detail="Missing notification id")

    exists = (
        await db_session.execute(
            select(NotificationDismissed).where(
                NotificationDismissed.user_id == user_id,
                NotificationDismissed.item_id == key,
            )
        )
    ).scalars().first()
    if not exists:
        db_session.add(
            NotificationDismissed(user_id=user_id, item_id=key, created_at=_now())
        )
        await db_session.commit()
    return {"dismissed": key}


async def mark_notifications_seen(
    current_user: PublicUser | AnonymousUser, db_session: AsyncSession, espacio: str = ""
) -> dict:
    """Apaga el punto rojo de la campana. No marca los canales como leídos.
    Con `espacio` («trabajo» / «escuela», 22/12/2026), solo lo de ese."""
    user_id = _user_id_or_401(current_user)
    row = (
        await db_session.execute(
            select(NotificationSeen).where(NotificationSeen.user_id == user_id)
        )
    ).scalars().first()

    now = _now()
    if row is None:
        row = NotificationSeen(user_id=user_id, last_seen_at="")
    # Lo de trabajo tiene su propia marca; vacía, vale la general.
    if espacio == "trabajo":
        row.trabajo_at = now
    else:
        row.trabajo_at = (row.trabajo_at or row.last_seen_at or ANTES_DE_TODO) if espacio == "escuela" else ""
        row.last_seen_at = now
    db_session.add(row)
    await db_session.commit()
    return {"last_seen_at": now}


####################################################
# Encuestas
####################################################


async def vote_poll(
    discussion_uuid: str,
    option_index: int,
    request: Request,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> PollResults:
    user_id = _user_id_or_401(current_user)
    if option_index < 0 or option_index > 20:
        raise HTTPException(status_code=400, detail="Invalid option")

    discussion = (
        await db_session.execute(
            select(Discussion).where(Discussion.discussion_uuid == discussion_uuid)
        )
    ).scalars().first()
    if not discussion:
        raise HTTPException(status_code=404, detail="Message not found")
    await _solo_si_ve_el_canal(discussion, request, current_user, db_session)

    row = (
        await db_session.execute(
            select(PollVote).where(
                PollVote.user_id == user_id,
                PollVote.discussion_uuid == discussion_uuid,
            )
        )
    ).scalars().first()

    if row:
        row.option_index = option_index  # cambiar el voto es válido
    else:
        row = PollVote(
            user_id=user_id,
            discussion_uuid=discussion_uuid,
            option_index=option_index,
            created_at=_now(),
        )
    db_session.add(row)
    await db_session.commit()

    return await poll_results(discussion_uuid, request, current_user, db_session)


async def _solo_si_ve_el_canal(discussion: Discussion, request: Request, current_user, db_session: AsyncSession) -> None:
    from src.security.rbac import AccessAction, check_resource_access

    canal = (
        await db_session.execute(select(Community).where(Community.id == discussion.community_id))
    ).scalars().first()
    if not canal:
        raise HTTPException(status_code=404, detail="Message not found")
    await check_resource_access(request, db_session, current_user, canal.community_uuid, AccessAction.READ)


async def poll_results(
    discussion_uuid: str,
    request: Request,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> PollResults:
    user_id = getattr(current_user, "id", None)
    discussion = (
        await db_session.execute(select(Discussion).where(Discussion.discussion_uuid == discussion_uuid))
    ).scalars().first()
    if not discussion:
        raise HTTPException(status_code=404, detail="Message not found")
    await _solo_si_ve_el_canal(discussion, request, current_user, db_session)
    rows = (
        await db_session.execute(
            select(PollVote.user_id, PollVote.option_index).where(
                PollVote.discussion_uuid == discussion_uuid
            )
        )
    ).all()

    counts: List[int] = []
    my_vote: Optional[int] = None
    for uid, idx in rows:
        while len(counts) <= idx:
            counts.append(0)
        counts[idx] += 1
        if user_id and int(uid) == int(user_id):
            my_vote = int(idx)

    return PollResults(
        discussion_uuid=discussion_uuid,
        counts=counts,
        total=len(rows),
        my_vote=my_vote,
    )
