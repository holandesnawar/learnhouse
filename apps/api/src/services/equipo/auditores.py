"""
La cuenta de auditoría (14/12/2026).

Para la certificación de calidad de ARP: «necesitamos acceso completo al
programa formativo, con todos los módulos y contenidos desbloqueados, sin
restricciones de navegación». El usuario: «ellos quieren ver más el
ambiente».

Un auditor es una cuenta con rol de **alumno** (rol 4: ve la escuela como la ve
un alumno, con su barra, su Inicio y su comunidad) que está además en el grupo
de usuarios **«Auditores»** (vale «Auditor», «Auditoría», sin mayúsculas ni
acentos). Al auditor:

- **La formación entera, sin candados**: ni apertura por avance ni fechas
  (`drip_locks_detalle` en `services/courses/locks.py`, como al monitor).
- **Todas las clases en directo publicadas** (Conversatieles de cada grupo,
  Masterclass, Spreek Club), con sus semanas, presentaciones y grabaciones,
  aunque estén cerradas a un grupo (`get_courses_orgslug` y
  `_equipo_en_curso(escribir=False)` en `security/rbac/resource_access.py`).
- **Todos los canales de la comunidad, solo para leer**: no publica ni comenta
  (`closer_solo_mira` en `services/panel/tandas.py` también lo para a él).
- **Nada del equipo ni del dinero**: no tiene panel (es rol de alumno), ni sala
  de profesores, ni datos de otros alumnos más allá de lo que ve cualquier
  alumno en la comunidad.
- **No cuenta en ningún número ni recibe correos de alumno**: está en
  «fuera de los números» (`metric_exclusion`, motivo `auditor`) y cuenta como
  tester (`testers.ids_testers` lo incluye): no le llegan avisos, módulo
  abierto ni recordatorios, y no sale en Progreso ni en Seguimiento.

**Cuentas para Apple y Google (24/12/2026)**: quien revisa la app en las tiendas
tiene que poder probarlo todo, también escribir en la comunidad, reportar,
bloquear y borrar la cuenta; con la de auditoría le salía «puedes leer este
canal, pero no escribir» y eso es motivo de rechazo. Van en el grupo «Revisión
de la app»: ven lo mismo que un auditor y tampoco cuentan en nada, pero ESCRIBEN
(`solo_mira`). Una para cada tienda: si una la borra, la otra sigue.

Se crea desde Panel → Ajustes → Auditoría (`crear_cuenta`), que da la
contraseña para pegarla en el formulario de ARP. Nada se guarda aparte: sale
del nombre del grupo. Un administrador nunca es auditor.
"""

from __future__ import annotations

import logging
import secrets
import unicodedata
from datetime import datetime, timezone
from uuid import uuid4

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

#: Los nombres del grupo que valen (sin mayúsculas ni acentos).
GRUPOS_AUDITORES = {"auditores", "auditor", "auditoria", "auditorias", "auditoras", "auditora"}
NOMBRE_GRUPO = "Auditores"
#: Quien revisa la app para Apple o Google: como un auditor, pero escribe.
GRUPOS_REVISION = {"revision de la app", "revision app", "app review"}
NOMBRE_GRUPO_REVISION = "Revisión de la app"
EMAIL_ARP = "certificaciones@arpcertificate.com"
#: Letras sin las que se confunden (0/O, 1/l/I) para que se copie bien a mano.
_LETRAS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def normalizar(texto: str) -> str:
    sin = unicodedata.normalize("NFKD", str(texto or "")).encode("ascii", "ignore").decode("ascii")
    return " ".join(sin.lower().replace("-", " ").replace("_", " ").split())


def es_grupo_auditores(nombre: str) -> bool:
    """Pura, con test."""
    return normalizar(nombre) in GRUPOS_AUDITORES or es_grupo_revision(nombre)


def es_grupo_revision(nombre: str) -> bool:
    """Pura, con test."""
    return normalizar(nombre) in GRUPOS_REVISION


def contrasena_nueva() -> str:
    """Tres trozos de cuatro, fácil de copiar: «Kp7m-Rt3x-9Hwq»."""
    return "-".join("".join(secrets.choice(_LETRAS) for _ in range(4)) for _ in range(3))


async def _grupos(org_id: int, db_session: AsyncSession) -> list:
    from src.db.usergroups import UserGroup

    return [
        g
        for g in (await db_session.execute(select(UserGroup).where(UserGroup.org_id == org_id))).scalars().all()
        if es_grupo_auditores(g.name)
    ]


async def ids_auditores(org_id: int, db_session: AsyncSession) -> set[int]:
    """Las cuentas del grupo. En blando: si algo falla, nadie es auditor."""
    try:
        from src.db.usergroup_user import UserGroupUser

        grupos = [g.id for g in await _grupos(org_id, db_session) if g.id is not None]
        if not grupos:
            return set()
        return {
            int(u)
            for u in (
                await db_session.execute(
                    select(UserGroupUser.user_id).where(UserGroupUser.usergroup_id.in_(grupos))  # type: ignore[attr-defined]
                )
            ).scalars().all()
        }
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo leer el grupo de auditores (org %s)", org_id)
        return set()


async def es_auditor(user_id: int, org_id: int, db_session: AsyncSession) -> bool:
    """Si esta persona está en el grupo de auditores (o en el de revisión de la
    app) de esta escuela y no es administrador. En blando: ante un fallo, no lo es."""
    return any(es_grupo_auditores(n) for n in await _nombres_de_sus_grupos(user_id, org_id, db_session))


async def solo_mira(user_id: int, org_id: int, db_session: AsyncSession) -> bool:
    """El auditor no escribe ni entrega tareas; la cuenta con la que Apple o
    Google revisan la app, sí."""
    nombres = await _nombres_de_sus_grupos(user_id, org_id, db_session)
    return any(es_grupo_auditores(n) for n in nombres) and not any(es_grupo_revision(n) for n in nombres)


async def _nombres_de_sus_grupos(user_id: int, org_id: int, db_session: AsyncSession) -> list[str]:
    """Los grupos de esta persona (vacío si es administrador o si algo falla)."""
    if not user_id or not org_id:
        return []
    try:
        from src.db.user_organizations import UserOrganization
        from src.db.usergroup_user import UserGroupUser
        from src.db.usergroups import UserGroup
        from src.security.rbac.constants import ADMIN_OR_MAINTAINER_ROLE_IDS

        rol = (
            await db_session.execute(
                select(UserOrganization.role_id).where(
                    UserOrganization.user_id == user_id, UserOrganization.org_id == org_id
                )
            )
        ).scalars().first()
        if rol is None or rol in ADMIN_OR_MAINTAINER_ROLE_IDS:
            return []
        return list((
            await db_session.execute(
                select(UserGroup.name)
                .join(UserGroupUser, UserGroupUser.usergroup_id == UserGroup.id)
                .where(UserGroupUser.user_id == user_id)
                .where(UserGroup.org_id == org_id)
            )
        ).scalars().all())
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo mirar si es auditor (org %s)", org_id)
        return []


def ocultas_al_auditor(config_org, en_directo: set[str], del_programa: set[str]) -> set[str]:
    """Las clases en directo que el auditor NO ve (14/12/2026): las que no son
    del programa nuevo (las Conversatieles de la primera convocatoria, Groep
    rood / blauw). El auditor ve lo mismo que un alumno que entra hoy. Pura."""
    return {u for u in en_directo if u not in del_programa}


async def cursos_ocultos(org_id: int, db_session: AsyncSession) -> set[str]:
    """Lo mismo, leyendo la escuela. Si algo falla, nada oculto."""
    try:
        from src.db.courses.courses import Course
        from src.services.panel.tandas import _fila_config, clases_del_closer_de
        from src.services.salas.salas import es_clase_en_directo

        fila = await _fila_config(db_session, org_id)
        datos = fila.config if fila and isinstance(fila.config, dict) else {}
        uuids = (await db_session.execute(select(Course.course_uuid).where(Course.org_id == org_id))).scalars().all()
        en_directo = {str(u) for u in uuids if es_clase_en_directo(datos, str(u))}
        return ocultas_al_auditor(datos, en_directo, await clases_del_closer_de(org_id, db_session))
    except Exception:  # noqa: BLE001
        logger.exception("No se pudieron leer las clases que no ve el auditor")
        return set()


async def _grupo(org_id: int, db_session: AsyncSession, revision: bool = False):
    """El grupo de auditores (o el de revisión de la app); si no existe, se crea."""
    from src.db.usergroups import UserGroup

    grupos = [g for g in await _grupos(org_id, db_session) if es_grupo_revision(g.name) == revision]
    if grupos:
        return grupos[0]
    ahora = str(datetime.now())
    grupo = UserGroup(
        org_id=org_id,
        name=NOMBRE_GRUPO_REVISION if revision else NOMBRE_GRUPO,
        description=(
            "Las cuentas con las que Apple y Google revisan la app: ven toda la escuela y pueden escribir."
            if revision
            else "Cuentas de auditoría (certificación de calidad): ven toda la escuela, solo para mirar."
        ),
        usergroup_uuid=f"usergroup_{uuid4()}",
        creation_date=ahora,
        update_date=ahora,
    )
    db_session.add(grupo)
    await db_session.commit()
    await db_session.refresh(grupo)
    return grupo


def _login_url() -> str:
    from src.services.users.emails import _school_url

    return f"{_school_url().rstrip('/')}/login"


async def _ids_revision(org_id: int, db_session: AsyncSession) -> set[int]:
    from src.db.usergroup_user import UserGroupUser

    grupos = [g.id for g in await _grupos(org_id, db_session) if es_grupo_revision(g.name)]
    if not grupos:
        return set()
    q = select(UserGroupUser.user_id).where(UserGroupUser.usergroup_id.in_(grupos))  # type: ignore[attr-defined]
    return {int(u) for u in (await db_session.execute(q)).scalars().all()}


async def listar(org_id: int, db_session: AsyncSession) -> dict:
    from src.db.users import User

    ids = await ids_auditores(org_id, db_session)
    revision = await _ids_revision(org_id, db_session)
    cuentas = []
    if ids:
        for u in (await db_session.execute(select(User).where(User.id.in_(sorted(ids))))).scalars().all():  # type: ignore[attr-defined]
            cuentas.append(
                {
                    "id": u.id,
                    "email": u.email,
                    "nombre": f"{u.first_name or ''} {u.last_name or ''}".strip(),
                    "creada": u.creation_date or "",
                    "ultima_vez": getattr(u, "last_login_at", "") or "",
                    "revision": int(u.id or 0) in revision,
                }
            )
    return {"cuentas": cuentas, "login_url": _login_url(), "email_arp": EMAIL_ARP}


async def crear_cuenta(org_id: int, email: str, nombre: str, db_session: AsyncSession, revision: bool = False) -> dict:
    """Crea la cuenta (o reaprovecha la que ya exista con ese correo), la deja
    como alumno de esta escuela, la mete en el grupo y fuera de los números, y
    le pone una contraseña nueva. Devuelve la contraseña: es la ÚNICA vez que
    se ve (no se guarda en claro)."""
    from src.db.user_organizations import UserOrganization
    from src.db.usergroup_user import UserGroupUser
    from src.db.users import User
    from src.security.rbac.constants import ADMIN_OR_MAINTAINER_ROLE_IDS, STAFF_ROLE_IDS
    from src.security.security import security_hash_password
    from src.services.contactos.metricas import excluir

    email = (email or "").strip().lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise ValueError("Escribe un correo válido.")
    nombre = " ".join((nombre or "").split())[:80] or ("App Review" if revision else "Auditoría ARP")
    clave = contrasena_nueva()
    ahora = str(datetime.now())

    usuario = (await db_session.execute(select(User).where(User.email == email))).scalars().first()
    # Antes de tocar nada: a alguien del equipo no se le cambia la contraseña.
    enlace = None
    if usuario is not None:
        enlace = (
            await db_session.execute(
                select(UserOrganization).where(UserOrganization.user_id == usuario.id, UserOrganization.org_id == org_id)
            )
        ).scalars().first()
        if enlace is not None and (enlace.role_id in ADMIN_OR_MAINTAINER_ROLE_IDS or enlace.role_id in STAFF_ROLE_IDS):
            raise ValueError("Ese correo es de alguien del equipo: usa otro para la auditoría.")
    if usuario is None:
        nom, _, ape = nombre.partition(" ")
        base = "".join(c for c in email.split("@")[0] if c.isalnum() or c in ".-_")[:24] or "auditor"
        usuario = User(
            user_uuid=f"user_{uuid4()}",
            username=f"{base}-{secrets.token_hex(2)}",
            email=email,
            first_name=nom,
            last_name=ape,
            password=security_hash_password(clave),
            email_verified=True,
            email_verified_at=datetime.now(timezone.utc).isoformat(),
            signup_method="auditoria",
            creation_date=ahora,
            update_date=ahora,
        )
        db_session.add(usuario)
        await db_session.commit()
        await db_session.refresh(usuario)
    else:
        usuario.password = security_hash_password(clave)
        usuario.update_date = ahora
        db_session.add(usuario)
        await db_session.commit()

    if enlace is None:
        db_session.add(
            UserOrganization(user_id=usuario.id or 0, org_id=org_id, role_id=4, creation_date=ahora, update_date=ahora)
        )
        await db_session.commit()

    grupo = await _grupo(org_id, db_session, revision)
    # Solo en uno de los dos grupos: crearla otra vez cambia de tipo.
    for otro in await _grupos(org_id, db_session):
        if otro.id != grupo.id and es_grupo_revision(otro.name) != revision:
            for f in (
                await db_session.execute(
                    select(UserGroupUser).where(UserGroupUser.usergroup_id == otro.id, UserGroupUser.user_id == usuario.id)
                )
            ).scalars().all():
                await db_session.delete(f)
            await db_session.commit()
    ya = (
        await db_session.execute(
            select(UserGroupUser).where(UserGroupUser.usergroup_id == grupo.id, UserGroupUser.user_id == usuario.id)
        )
    ).scalars().first()
    if ya is None:
        db_session.add(
            UserGroupUser(usergroup_id=grupo.id or 0, user_id=usuario.id or 0, org_id=org_id, creation_date=ahora, update_date=ahora)
        )
        await db_session.commit()
    await excluir(email, "auditor", db_session)
    return {"id": usuario.id, "email": email, "contrasena": clave, "login_url": _login_url()}


async def nueva_contrasena(org_id: int, user_id: int, db_session: AsyncSession) -> dict:
    from src.db.users import User
    from src.security.security import security_hash_password

    if user_id not in await ids_auditores(org_id, db_session):
        raise ValueError("Esa cuenta no es de auditoría.")
    usuario = await db_session.get(User, user_id)
    if usuario is None:
        raise ValueError("Esa cuenta ya no existe.")
    clave = contrasena_nueva()
    usuario.password = security_hash_password(clave)
    usuario.update_date = str(datetime.now())
    db_session.add(usuario)
    await db_session.commit()
    return {"id": user_id, "email": usuario.email, "contrasena": clave, "login_url": _login_url()}


async def quitar_acceso(org_id: int, user_id: int, db_session: AsyncSession) -> None:
    """Acaba la auditoría: fuera de la escuela (y del grupo). La cuenta se
    queda, sin escuela, por si hay que volver a darla."""
    from src.db.user_organizations import UserOrganization
    from src.db.usergroup_user import UserGroupUser

    if user_id not in await ids_auditores(org_id, db_session):
        raise ValueError("Esa cuenta no es de auditoría.")
    grupos = [g.id for g in await _grupos(org_id, db_session)]
    for f in (
        await db_session.execute(
            select(UserGroupUser).where(UserGroupUser.user_id == user_id, UserGroupUser.usergroup_id.in_(grupos))  # type: ignore[attr-defined]
        )
    ).scalars().all():
        await db_session.delete(f)
    for f in (
        await db_session.execute(
            select(UserOrganization).where(UserOrganization.user_id == user_id, UserOrganization.org_id == org_id, UserOrganization.role_id == 4)
        )
    ).scalars().all():
        await db_session.delete(f)
    await db_session.commit()
