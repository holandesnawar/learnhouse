"""
Lo que va dirigido a alguien del EQUIPO en la comunidad, también al móvil
(28/12/2026). Usuario: «cualquier notificación a mí directamente… en la app».

Dos cosas, las mismas que ya salían en la campana (`_mention_items` y
`_comment_items` de engagement.py):
- te mencionan por tu nombre en una publicación o un mensaje de un canal (un
  @all no cuenta: es para los alumnos), y
- comentan una publicación tuya.

Solo al equipo: a los alumnos no les cambia nada. El chat del equipo tiene el
suyo (`equipo/chat_equipo.py`). Va en segundo plano y nunca rompe el envío.
"""

import logging
from typing import Any

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)
TIPO = "mencion"


async def equipo_con_movil(org_id: int, db: AsyncSession) -> set[int]:
    from src.db.avisos_movil import AvisoMovil
    from src.db.user_organizations import UserOrganization
    from src.security.rbac.constants import STAFF_ROLE_IDS

    return {
        int(u)
        for u in (
            await db.execute(
                select(UserOrganization.user_id)
                .where(
                    UserOrganization.org_id == org_id,
                    UserOrganization.role_id.in_(list(STAFF_ROLE_IDS)),  # type: ignore
                    UserOrganization.user_id.in_(select(AvisoMovil.user_id)),  # type: ignore
                )
            )
        ).scalars().all()
    }


async def _le_llega(uid: int, canal: Any, autor_id: int, db: AsyncSession) -> bool:
    """Ve ese canal y no ha bloqueado a quien escribe (como en la campana)."""
    from src.services.communities.engagement import _canales_que_ve
    from src.services.moderacion.moderacion import bloqueados_de

    vistos = await _canales_que_ve(uid, [canal.org_id], db)
    if vistos is not None and canal.id not in vistos:
        return False
    return autor_id not in await bloqueados_de(uid, db)


async def de_la_publicacion(publicacion_id: int, db: AsyncSession) -> int:
    """A quien se menciona por su nombre en esa publicación. Devuelve a cuántos."""
    from src.db.communities.communities import Community
    from src.db.communities.discussions import Discussion
    from src.db.users import User
    from src.services.avisos_movil.avisos_movil import avisar_usuario
    from src.services.communities.engagement import mentions_user, message_text, ruta_de, texto_para_menciones

    fila = (
        await db.execute(
            select(Discussion, Community, User)
            .join(Community, Community.id == Discussion.community_id)  # type: ignore
            .join(User, User.id == Discussion.author_id)  # type: ignore
            .where(Discussion.id == publicacion_id)
        )
    ).first()
    if not fila or fila[1].equipo:
        return 0
    d, canal, autor = fila
    destinos = await equipo_con_movil(canal.org_id, db) - {autor.id}
    if not destinos:
        return 0
    gente = (await db.execute(select(User).where(User.id.in_(destinos)))).scalars().all()  # type: ignore
    texto = texto_para_menciones(d)
    # Lo que hace falta, leído ya: cada aviso guarda y suelta lo que tenía cargado.
    titulo = f"{(autor.first_name or autor.username or 'Alguien').strip()} te ha mencionado en {canal.name or 'la comunidad'}"
    extracto = " ".join(message_text(d.content).split())[:160] or d.title or ""
    url, clave, autor_id = ruta_de(canal), f"{TIPO}:{d.discussion_uuid}", autor.id
    n = 0
    for uid in [u.id for u in gente if mentions_user(texto, u, con_all=False)]:
        if await _le_llega(uid, canal, autor_id, db):
            await avisar_usuario(uid, TIPO, titulo, extracto, url, clave, db)
            n += 1
    return n


async def del_comentario(comentario_id: int, db: AsyncSession) -> int:
    """A quien escribió la publicación, si es del equipo y comenta otra persona."""
    from src.db.communities.communities import Community
    from src.db.communities.discussion_comments import DiscussionComment
    from src.db.communities.discussions import Discussion
    from src.db.users import User
    from src.services.avisos_movil.avisos_movil import avisar_usuario
    from src.services.communities.engagement import message_text, ruta_canal

    fila = (
        await db.execute(
            select(DiscussionComment, Discussion, Community, User)
            .join(Discussion, Discussion.id == DiscussionComment.discussion_id)  # type: ignore
            .join(Community, Community.id == Discussion.community_id)  # type: ignore
            .join(User, User.id == DiscussionComment.author_id)  # type: ignore
            .where(DiscussionComment.id == comentario_id)
        )
    ).first()
    if not fila:
        return 0
    c, d, canal, autor = fila
    if canal.equipo or d.author_id == c.author_id or d.author_id not in await equipo_con_movil(canal.org_id, db):
        return 0
    if not await _le_llega(d.author_id, canal, autor.id, db):
        return 0
    quien = (autor.first_name or autor.username or "Alguien").strip()
    await avisar_usuario(
        d.author_id, TIPO, f"{quien} ha comentado tu publicación",
        " ".join(message_text(c.content).split())[:160], ruta_canal(canal.community_uuid, d.discussion_uuid),
        f"comentario:{c.comment_uuid}", db,
    )
    return 1


def sin_esperar(que: Any, identificador: int) -> None:
    """`que` = `de_la_publicacion` o `del_comentario`, con su propia conexión."""
    from src.services.avisos_movil.avisos_movil import _en_segundo_plano, apagado

    if apagado() or not identificador:
        return

    async def _hacer() -> None:
        try:
            from src.core.events.database import _async_session_factory

            async with _async_session_factory() as db:
                await que(identificador, db)
        except Exception as e:  # noqa: BLE001 - un aviso nunca tira nada
            logger.warning("Aviso de la comunidad al móvil: %s", e)

    _en_segundo_plano(_hacer())
