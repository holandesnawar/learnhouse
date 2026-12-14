"""Lock-based access checks for chapters and activities.

Mirrors the Playground access-type pattern but keyed on chapter_uuid /
activity_uuid in ``usergroupresource``. Lock tiers:

- ``public``:        anyone, including anonymous, can read
- ``authenticated``: must be signed in
- ``restricted``:    must be in an assigned usergroup (or an org admin)

Batch helpers are provided for TOC-style reads where many resources need
to be checked at once without N+1 queries.
"""

import logging
from datetime import datetime, timedelta
from typing import Iterable

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.organization_config import OrganizationConfig
from src.db.user_organizations import UserOrganization
from src.db.usergroup_resources import UserGroupResource
from src.db.usergroup_user import UserGroupUser
from src.db.users import AnonymousUser, APITokenUser, PublicUser
from src.security.auth import resolve_acting_user_id
from src.security.rbac.constants import ADMIN_OR_MAINTAINER_ROLE_IDS, STAFF_ROLE_IDS

logger = logging.getLogger(__name__)


async def is_org_admin(user_id: int, org_id: int, db_session: AsyncSession) -> bool:
    """True if user is admin/maintainer on this org (bypasses all locks)."""
    uo = (await db_session.execute(
        select(UserOrganization).where(
            UserOrganization.user_id == user_id,
            UserOrganization.org_id == org_id,
        )
    )).scalars().first()
    return bool(uo and uo.role_id in ADMIN_OR_MAINTAINER_ROLE_IDS)


async def is_org_staff(user_id: int, org_id: int, db_session: AsyncSession) -> bool:
    """True si atiende alumnos en esta escuela: administrador, moderador o profe.

    Es el mismo grupo que decide quién ve la bandeja del equipo y quién puede
    responder consultas (`STAFF_ROLE_IDS`). Aquí sirve para una cosa concreta:
    **el goteo no se le aplica**. Un profe tiene que poder abrir el módulo 7 en
    octubre para preparar su clase, y con el candado puesto vería lo mismo que
    un alumno, que es justo lo contrario de lo que necesita.

    Ojo: esto NO le abre los candados por grupo de usuarios, que significan
    otra cosa (contenido de pago, VIP…). Solo el goteo.
    """
    uo = (await db_session.execute(
        select(UserOrganization).where(
            UserOrganization.user_id == user_id,
            UserOrganization.org_id == org_id,
        )
    )).scalars().first()
    return bool(uo and uo.role_id in STAFF_ROLE_IDS)


async def batch_accessible_restricted_uuids(
    user_id: int,
    resource_uuids: Iterable[str],
    db_session: AsyncSession,
) -> set[str]:
    """Return the subset of resource_uuids the user can access via usergroup."""
    uuids = [u for u in resource_uuids if u]
    if not uuids:
        return set()

    ugrs = (await db_session.execute(
        select(
            UserGroupResource.resource_uuid,
            UserGroupResource.usergroup_id,
        ).where(UserGroupResource.resource_uuid.in_(uuids))
    )).all()
    if not ugrs:
        return set()

    ug_ids = list({row[1] for row in ugrs})
    member_ug_ids = set(
        (await db_session.execute(
            select(UserGroupUser.usergroup_id).where(
                UserGroupUser.usergroup_id.in_(ug_ids),
                UserGroupUser.user_id == user_id,
            )
        )).scalars().all()
    )
    return {resource_uuid for resource_uuid, ug_id in ugrs if ug_id in member_ug_ids}


# ---------------------------------------------------------------------------
# Drip content (time-based unlocking)
#
# A chapter can be configured to unlock a number of days AFTER each student's
# enrollment date (the date they joined the org). Settings live in
# OrganizationConfig.config["drip_content"]:
#
#     {"enabled": true, "chapters": {"<chapter_uuid>": <day_offset:int>}}
#
# A day_offset of 0 (or a chapter absent from the map) means "open from day 1".
# This is an independent axis from the usergroup lock_type system above.
# ---------------------------------------------------------------------------


async def get_drip_settings(org_id: int, db_session: AsyncSession) -> dict:
    """Read drip-content settings from org config. Returns {} when disabled/absent."""
    row = (await db_session.execute(
        select(OrganizationConfig).where(OrganizationConfig.org_id == org_id)
    )).scalars().first()
    if not row or not isinstance(row.config, dict):
        return {}
    drip = row.config.get("drip_content") or {}
    if not isinstance(drip, dict) or not drip.get("enabled"):
        return {}
    return drip


def _parse_dt(value) -> "datetime | None":
    if not value or not isinstance(value, str):
        return None
    try:
        return datetime.fromisoformat(value)
    except (ValueError, TypeError):
        return None


async def drip_locked_chapters(
    chapter_uuids: Iterable[str],
    org_id: int,
    current_user: PublicUser | AnonymousUser | APITokenUser,
    db_session: AsyncSession,
    *,
    drip: dict | None = None,
    is_admin: bool = False,
) -> dict[str, str]:
    """Map ``{chapter_uuid: unlock_date_iso}`` for chapters still locked by drip.

    A chapter absent from the returned map is NOT drip-locked for this user.
    Con la apertura por avance la fecha puede no saberse todavía: entonces el
    valor es "" (sigue cerrado). El motivo está en `drip_locks_detalle`.
    """
    detalle = await drip_locks_detalle(
        chapter_uuids, org_id, current_user, db_session, drip=drip, is_admin=is_admin
    )
    return {cu: d.get("fecha") or "" for cu, d in detalle.items()}


async def drip_locks_detalle(
    chapter_uuids: Iterable[str],
    org_id: int,
    current_user: PublicUser | AnonymousUser | APITokenUser,
    db_session: AsyncSession,
    *,
    drip: dict | None = None,
    is_admin: bool = False,
) -> dict[str, dict]:
    """``{chapter_uuid: {"fecha": iso | None, "motivo": str | None}}`` de los
    capítulos que el goteo todavía le cierra a este usuario.

    Admins and chapters with offset <= 0 are never drip-locked. When the
    enrollment date can't be resolved we fail OPEN (no drip lock) so paying
    students never get accidentally shut out.

    Tres formas de abrir, por este orden:

    1. **Apertura por avance** (`services/courses/avance_modulos.py`): solo
       la formación y solo para quien entró desde la fecha de corte. Para
       ellos las fechas fijas y los días de abajo no cuentan en la formación.
    2. **Fecha fija** (`fechas`).
    3. **Días desde el alta** (`chapters`).
    """
    if is_admin:
        return {}
    settings = drip if drip is not None else await get_drip_settings(org_id, db_session)
    if not settings:
        return {}
    if isinstance(current_user, AnonymousUser):
        return {}

    chapter_uuids = [cu for cu in chapter_uuids if cu]
    locked: dict[str, dict] = {}
    acting_user_id = resolve_acting_user_id(current_user)

    # Los MONITORES ven la formación entera, sin candados (04/12/2026,
    # usuario: "dale acceso al monitor a todo el curso abierto de lecciones
    # grabadas"). Solo verla: escribir sigue siendo solo en su Spreekclub.
    # Aquí, y no en cada sitio que pregunta, para que la lista de módulos, la
    # clase y el recorrido digan lo mismo. Si falla, el goteo de siempre.
    try:
        from src.services.equipo.monitores import es_monitor

        if await es_monitor(acting_user_id, org_id, db_session):
            return {}
        # La cuenta de auditoría (14/12/2026, certificación ARP: «todos los
        # módulos y contenidos desbloqueados»), igual.
        from src.services.equipo.auditores import es_auditor

        if await es_auditor(acting_user_id, org_id, db_session):
            return {}
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo mirar si es monitor (org %s)", org_id)

    # 1. Apertura por avance. `estado_avance` devuelve None si a este alumno
    # no le toca (o si algo falla al leer: entonces, goteo de siempre).
    from src.services.courses.avance_modulos import estado_avance, para_el_navegador

    avance = await estado_avance(acting_user_id, org_id, db_session, drip=settings)
    if avance:
        resto: list[str] = []
        for cu in chapter_uuids:
            paso = avance.get(cu)
            if paso is None:
                resto.append(cu)
                continue
            if not paso["abierto"]:
                fecha = paso["abre"] if paso["motivo"] is None else paso["fecha_minima"]
                locked[cu] = {"fecha": para_el_navegador(fecha), "motivo": paso["motivo"]}
        chapter_uuids = resto

    offsets = settings.get("chapters") or {}
    # Fecha fija: `{chapter_uuid: "2026-09-15"}`.
    #
    # Existe porque una cohorte que empieza junta no se gobierna bien con "a los
    # X días de tu alta": el que pagó el martes y el que pagó el viernes abren el
    # módulo 2 en días distintos, y entonces la clase en vivo del jueves va sobre
    # algo que la mitad todavía no puede ver. Con fecha fija, el módulo abre para
    # todos a la vez y la clase semanal cuadra con el contenido.
    #
    # Manda sobre los días: poner una fecha es una decisión explícita para esta
    # convocatoria; el desfase por alta es el comportamiento por defecto.
    fechas = settings.get("fechas") or {}
    if not isinstance(offsets, dict):
        offsets = {}
    if not isinstance(fechas, dict):
        fechas = {}
    if not offsets and not fechas:
        return locked

    now = datetime.now()

    # Las fechas fijas se resuelven ANTES de mirar el alta, porque no la
    # necesitan: si el alta no se puede leer, el desfase por días falla abierto
    # pero la fecha de la cohorte sigue siendo válida.
    pendientes: list[str] = []
    for cu in chapter_uuids:
        fecha = _parse_dt(str(fechas.get(cu) or "")) if fechas.get(cu) else None
        if fecha is not None:
            if now < fecha:
                locked[cu] = {"fecha": fecha.isoformat(), "motivo": None}
            continue
        pendientes.append(cu)

    if not pendientes or not offsets:
        return locked

    # Enrollment date = when the user joined this org.
    uo = (await db_session.execute(
        select(UserOrganization).where(
            UserOrganization.user_id == acting_user_id,
            UserOrganization.org_id == org_id,
        )
    )).scalars().first()
    enrolled_at = _parse_dt(uo.creation_date) if uo else None
    if enrolled_at is None:
        return locked  # fail open para el desfase; las fechas fijas se quedan

    for cu in pendientes:
        try:
            offset = int(offsets.get(cu, 0) or 0)
        except (ValueError, TypeError):
            offset = 0
        if offset <= 0:
            continue
        unlock_at = enrolled_at + timedelta(days=offset)
        if now < unlock_at:
            locked[cu] = {"fecha": unlock_at.isoformat(), "motivo": None}
    return locked


async def is_locked_for_user(
    lock_type: str | None,
    resource_uuid: str,
    org_id: int,
    current_user: PublicUser | AnonymousUser | APITokenUser,
    db_session: AsyncSession,
    *,
    accessible_restricted_uuids: set[str] | None = None,
    is_admin: bool | None = None,
) -> bool:
    """True if the resource should be hidden from current_user.

    ``accessible_restricted_uuids`` and ``is_admin`` are pre-computed escape
    hatches for batch callers -- they avoid repeating the same queries for
    every row. When absent, this function resolves them on its own.
    """
    lt = (lock_type or "public").lower()
    if lt == "public":
        return False

    is_anon = isinstance(current_user, AnonymousUser)
    if lt == "authenticated":
        return is_anon

    if lt != "restricted":
        # Unknown value -- fail safe (treat as public to avoid accidentally
        # locking people out after a rename/migration mishap).
        return False

    if is_anon:
        return True

    acting_user_id = resolve_acting_user_id(current_user)
    admin = is_admin if is_admin is not None else await is_org_admin(acting_user_id, org_id, db_session)
    if admin:
        return False

    if accessible_restricted_uuids is not None:
        return resource_uuid not in accessible_restricted_uuids

    accessible = await batch_accessible_restricted_uuids(
        acting_user_id, [resource_uuid], db_session
    )
    return resource_uuid not in accessible


async def profes_ven_todo(org_id: int, db_session: AsyncSession) -> bool:
    """¿Ha decidido el administrador que los profes vean todo el curso?

    Lo decide UNA persona para TODA la escuela, desde el panel. No es una
    preferencia de cada profe: si cada uno se lo abriera por su cuenta, el
    administrador no podría saber qué está viendo su equipo en la clase del
    sábado, que es justo lo que quiere controlar.

    Nace en False: el profe ve la formación igual que un alumno, con los
    candados del goteo. Es lo que hace creíble la clase en vivo, porque el
    profe comparte pantalla y el alumno ve que a él tampoco se le abre.

    Falla hacia el lado seguro: si no se puede leer el ajuste, devuelve False
    (con candados), que es lo que no sorprende a nadie en mitad de una clase.
    """
    try:
        fila = (
            await db_session.execute(
                select(OrganizationConfig).where(OrganizationConfig.org_id == org_id)
            )
        ).scalars().first()
        if not fila or not isinstance(fila.config, dict):
            return False
        bloque = fila.config.get("acceso_profes") or {}
        return bool(bloque.get("ven_todo"))
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo leer el ajuste de acceso de los profes (org %s)", org_id)
        return False
