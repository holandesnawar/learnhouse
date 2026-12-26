"""
Avisos por email a los alumnos de la escuela.

Un aviso es algo que el equipo decide mandar: el horario de la clase semanal ya
confirmado, o una novedad importante publicada en la comunidad. NO son
notificaciones automáticas de cada mensaje: eso satura y acaba en spam.

El envío va SIEMPRE en segundo plano (BackgroundTasks): mandar 40 correos
tarda, y quien pulsa el botón no tiene por qué esperar. Cada correo se manda en
su propio try: si falla el de un alumno, los demás salen igual.
"""

import html as html_module
import logging
import re
from datetime import datetime, timezone
from typing import List, Optional, Tuple

from fastapi import HTTPException, Request
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.organizations import Organization
from src.db.user_organizations import UserOrganization
from src.db.users import AnonymousUser, PublicUser, User
from src.services.orgs.orgs import rbac_check

logger = logging.getLogger(__name__)


async def _org_or_404(org_id: int, db_session: AsyncSession) -> Organization:
    org = (
        await db_session.execute(select(Organization).where(Organization.id == org_id))
    ).scalars().first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    return org


# El rol de alumno. Mismo número que usa `services/stats/school.py`.
ROL_ALUMNO = 4


async def list_org_recipients(
    org_id: int, db_session: AsyncSession, grupos: Optional[List[int]] = None, canal: str = ""
) -> List[Tuple[str, str]]:
    """(email, nombre) de cada ALUMNO de la escuela.

    Antes cogía a **todos los miembros de la organización**: alumnos, profes,
    moderadores y administradores. O sea que un aviso de "esta semana toca la
    clase del jueves" le llegaba también al equipo, que ya lo sabe porque la
    da. Peor: cada prueba que hiciera el equipo se mandaba a sí misma, y con el
    tiempo eso enseña a ignorar los correos de la escuela justo a quien tiene
    que leerlos.
    """
    from src.services.panel.testers import ids_testers

    # Las cuentas del grupo Testers no reciben nada (services/panel/testers.py).
    testers = await ids_testers(org_id, db_session)
    rows = (
        await db_session.execute(
            select(User.email, User.first_name, User.username, User.id)
            .join(UserOrganization, UserOrganization.user_id == User.id)  # type: ignore
            .where(
                UserOrganization.org_id == org_id,
                UserOrganization.role_id == ROL_ALUMNO,
            )
        )
    ).all()

    # Solo los de esos grupos (25/10/2026: la beta y el programa nuevo).
    en_grupos: Optional[set] = None
    if grupos:
        from src.db.usergroup_user import UserGroupUser

        en_grupos = set(
            (
                await db_session.execute(
                    select(UserGroupUser.user_id).where(UserGroupUser.usergroup_id.in_(grupos))  # type: ignore[attr-defined]
                )
            ).scalars().all()
        )

    # Un aviso que sale de un canal: también a quien se le encendió a mano y
    # nunca a quien se le apagó (24/12/2026, services/panel/acceso_persona.py).
    if canal:
        from src.services.panel.acceso_persona import ajustar_ids

        en_grupos = await ajustar_ids(
            canal, en_grupos if en_grupos is not None else {uid for _, _, _, uid in rows}, db_session
        )

    recipients: List[Tuple[str, str]] = []
    seen = set()
    for email, first_name, username, uid in rows:
        if uid in testers:
            continue
        if en_grupos is not None and uid not in en_grupos:
            continue
        if not email or email in seen:
            continue
        seen.add(email)
        recipients.append((email, (first_name or username or "alumno/a")))
    return recipients


#: El botón del correo de novedades cuando no se escribe ninguno (13/10/2026):
#: "que lleve siempre un botón a la escuela para ver". Solo en los avisos a
#: alumnos; las automatizaciones pueden escribir a quien aún no tiene cuenta.
BOTON_POR_DEFECTO = "Entrar a la escuela"


def boton_del_aviso(label: str, url: str) -> Tuple[str, str]:
    """El botón de un aviso de novedades: el que se escribió, o a la escuela.
    Función pura."""
    from src.services.users.emails import ACADEMY_URL

    label = (label or "").strip()
    url = (url or "").strip()
    return (label or BOTON_POR_DEFECTO, url or ACADEMY_URL)


def _send_many(
    kind: str,
    recipients: List[Tuple[str, str]],
    payload: dict,
    textos: dict | None = None,
) -> None:
    """
    Se ejecuta en segundo plano. Nunca lanza: un fallo no puede tumbar nada.

    `textos` son los textos que la escuela haya cambiado desde el panel. Vienen
    como parámetro y no se leen aquí porque esto corre fuera de la petición: en
    segundo plano ya no hay sesión de base de datos que consultar.
    """
    from src.services.email.textos import usar_textos
    from src.services.users.emails import (
        send_announcement_email,
        send_class_scheduled_email,
        send_news_email,
    )

    with usar_textos(textos):
        _send_many_inner(kind, recipients, payload, send_announcement_email, send_class_scheduled_email, send_news_email)


def _send_many_inner(
    kind: str,
    recipients: List[Tuple[str, str]],
    payload: dict,
    send_announcement_email,
    send_class_scheduled_email,
    send_news_email,
) -> None:
    sent = 0
    cta_label, cta_url = boton_del_aviso(payload.get("cta_label") or "", payload.get("cta_url") or "")
    for email, name in recipients:
        try:
            if kind == "news":
                send_news_email(
                    email=email,
                    name=name,
                    title=payload.get("title") or "Novedades",
                    body_html=payload.get("body_html") or "",
                    cta_label=cta_label,
                    cta_url=cta_url,
                )
            elif kind == "class":
                send_class_scheduled_email(
                    email=email,
                    name=name,
                    title=payload.get("title") or "Clase en vivo",
                    when_text=payload.get("when_text") or "",
                    join_url=payload.get("url") or "",
                    # Sin enlace de reunión, el botón lleva al evento concreto
                    # del calendario, no a la portada.
                    event_url=payload.get("event_url") or "",
                )
            else:
                send_announcement_email(
                    email=email,
                    name=name,
                    title=payload.get("title") or "Novedad en la escuela",
                    excerpt=payload.get("body") or "",
                    url=payload.get("url") or "",
                )
            sent += 1
        except Exception as e:  # noqa: BLE001
            logger.warning("Aviso no enviado a %s: %s", email, e)
    logger.info("Aviso '%s' enviado a %s/%s alumnos", kind, sent, len(recipients))


async def broadcast(
    request: Request,
    org_id: int,
    kind: str,
    payload: dict,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> dict:
    """Prepara el envío. Solo administradores de la organización."""
    org = await _org_or_404(org_id, db_session)
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    if kind not in ("announcement", "class", "news"):
        raise HTTPException(status_code=400, detail="Unknown notification kind")
    if not (payload.get("title") or "").strip():
        raise HTTPException(status_code=400, detail="A title is required")

    # Modo prueba: el aviso sale solo para quien lo escribe. Sirve para ver
    # cómo queda en una bandeja de verdad antes de mandarlo a los alumnos.
    if payload.get("test_only"):
        own_email = getattr(current_user, "email", None)
        if not own_email:
            raise HTTPException(status_code=400, detail="No email on the current user")
        own_name = getattr(current_user, "first_name", None) or "prueba"
        return {"recipients": [(own_email, own_name)], "count": 1, "test": True}

    grupos = await grupos_del_aviso(payload, db_session)

    # El aviso también se queda en la campana de la plataforma: el correo se
    # pierde en la bandeja, la campana sigue ahí cuando el alumno entra.
    # Uno solo para algunos grupos NO: la campana es la misma para todos y
    # le contaría a la beta lo del programa nuevo (o al revés).
    if not grupos:
        try:
            await _record_org_notification(org_id, kind, payload, db_session)
        except Exception as e:  # noqa: BLE001
            logger.warning("Aviso no guardado en la campana: %s", e)

    a_dedo = any(str(g).isdigit() for g in (payload.get("grupos") or []))
    canal = "" if a_dedo else (payload.get("community_uuid") or "").strip()
    recipients = await list_org_recipients(org_id, db_session, grupos=grupos, canal=canal)
    return {"recipients": recipients, "count": len(recipients)}


async def grupos_del_aviso(payload: dict, db_session: AsyncSession) -> List[int]:
    """A qué grupos va un aviso: los que se eligieron o, si sale de un canal
    de la comunidad, los del canal (si el canal es para todos, a todos).
    Lista vacía = a todos los alumnos."""
    grupos = [int(g) for g in (payload.get("grupos") or []) if str(g).isdigit()]
    uuid = (payload.get("community_uuid") or "").strip()
    if grupos or not uuid:
        return grupos
    from src.db.communities.communities import Community
    from src.db.usergroup_resources import UserGroupResource

    canal = (await db_session.execute(select(Community).where(Community.community_uuid == uuid))).scalars().first()
    if canal is not None and canal.equipo:
        from fastapi import HTTPException

        raise HTTPException(status_code=400, detail="Un canal del equipo no avisa a los alumnos")
    if canal is None or canal.public:
        return []
    return [
        int(g)
        for g in (
            await db_session.execute(
                select(UserGroupResource.usergroup_id).where(UserGroupResource.resource_uuid == uuid)
            )
        ).scalars().all()
    ]


def _plain_text(html_text: str) -> str:
    """Quita las etiquetas para dejar el resumen que se ve en la campana."""
    text = re.sub(r"<[^>]+>", " ", html_text or "")
    text = html_module.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


async def _record_org_notification(
    org_id: int, kind: str, payload: dict, db_session: AsyncSession
) -> None:
    from src.db.community_engagement import OrgNotification

    body = payload.get("body") or ""
    if kind == "news":
        body = _plain_text(payload.get("body_html") or "")
    elif kind == "class":
        body = payload.get("when_text") or body

    url = (
        payload.get("cta_url")
        or payload.get("event_url")
        or payload.get("url")
        or "/"
    )

    db_session.add(
        OrgNotification(
            org_id=org_id,
            kind=kind,
            title=(payload.get("title") or "Aviso de la escuela")[:300],
            body=body[:600],
            url=url,
            created_at=datetime.now(timezone.utc).isoformat(),
        )
    )
    await db_session.commit()
