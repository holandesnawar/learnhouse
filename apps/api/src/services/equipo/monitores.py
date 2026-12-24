"""
Los monitores (08/11/2026, rama diseno).

Pedido del usuario: "voy a meter a un nuevo profe, pero es monitor, por lo que
no tiene que ver nada de eso ahora, solo Spreken Club y listo. El grupo se
llama Monitores."

Un monitor es una cuenta con rol de **profe** (rol 5: así entra en la sala
como anfitrión y puede repartir a la gente en salas pequeñas) que está además
en el grupo de usuarios **«Monitores»** (Panel → Usuarios → Grupos; vale
también «Monitor», sin mayúsculas ni acentos). Al monitor:

- La lista de cursos solo le enseña las clases del **Spreekclub** (las clases
  en directo cuyo nombre lleva «spreek» o «spreken») (`es_clase_del_monitor`),
  desde el 10/11/2026 la **formación** (solo verla) y, desde el 22/11/2026,
  la **Masterclass** (solo verla: "el monitor también tiene que poder ver las
  masterclass"; `es_masterclass`). Las clases semanales, no
  (`get_courses_orgslug`).
- **Suyo, para dar la clase y cambiar cosas, solo el Spreekclub.** En la
  Masterclass y en la formación MIRA: abre la página, entra a la sala como un
  participante más (no como anfitrión) y ve las grabaciones publicadas, igual
  que un alumno. No crea ni cambia sesiones, no enciende ni apaga la sala, no
  abre la pizarra ni baja grabaciones (`_equipo_en_curso` en
  `security/rbac/resource_access.py` y `_roles` en `routers/salas.py`, las
  dos con `fuera_de_sus_clases`). Historia: la Masterclass se le abrió el
  09/11/2026 como una clase suya más y se quitó el 10/11 ("la masterclass no
  es para el monitor, por ahora solo el Spreken Club").
- La sala de profes le enseña solo esas clases y su archivo; ni el manual ni
  el resto. En la barra de la escuela tiene la sala, su Spreekclub, la
  formación, la comunidad y los mensajes (10/11/2026).

Nada se guarda: sale del nombre del grupo y del nombre del curso. Un
administrador nunca es monitor, aunque esté en el grupo.

**Que no vea nada antes de ser monitor** (09/11/2026, "antes de añadirlo al
grupo tiene que crearse cuenta y entrar… ¿entonces ya habrá visto la clase
semanal?"): quien entra con una invitación del grupo «Monitores» (Panel →
Usuarios → invitaciones, eligiendo el grupo) nace ya como profe y monitor
(`al_entrar_con_invitacion`, en `join.py` y `create_user_with_invite`), sin
pasar ni un momento como alumno.
"""

import unicodedata

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

#: Los nombres del grupo que valen (sin mayúsculas ni acentos).
GRUPOS_MONITORES = {"monitores", "monitor", "monitoras", "monitora"}


def normalizar(texto: str) -> str:
    sin = unicodedata.normalize("NFKD", str(texto or "")).encode("ascii", "ignore").decode("ascii")
    return " ".join(sin.lower().replace("-", " ").replace("_", " ").split())


def es_grupo_monitores(nombre: str) -> bool:
    return normalizar(nombre) in GRUPOS_MONITORES


def es_spreekclub(nombre: str) -> bool:
    """Las clases del monitor: las que llevan «spreek» o «spreken» en el
    nombre (Spreekclub, Spreken Club —así se llama en la escuela de verdad—,
    Spreekuur…)."""
    junto = normalizar(nombre).replace(" ", "")
    return "spreek" in junto or "spreken" in junto


def es_masterclass(nombre: str) -> bool:
    """La Masterclass, por su nombre («Masterclass», «Master class»)."""
    return "masterclass" in normalizar(nombre).replace(" ", "")


def es_clase_del_monitor(nombre: str) -> bool:
    """Las clases SUYAS (las da él: crea sesiones, sala, pizarra, corrige):
    solo el Spreekclub. La Masterclass la ve (22/11/2026), pero no es suya."""
    return es_spreekclub(nombre)


def la_ve_el_monitor(nombre: str) -> bool:
    """Las clases en directo que ve un monitor: el Spreekclub (suyo) y la
    Masterclass (solo mirar, 22/11/2026)."""
    return es_spreekclub(nombre) or es_masterclass(nombre)


def la_corrige_el_monitor(nombre: str, con_rubrica: bool) -> bool:
    """Las tareas que corrige: las de su Spreekclub y, con la rúbrica encendida
    (24/12/2026, «que el monitor corrija según la rúbrica»), también las de la
    Masterclass. SOLO corregir: allí sigue sin crear sesiones, poner tareas,
    pasar lista ni avisar."""
    return es_clase_del_monitor(nombre) or (con_rubrica and es_masterclass(nombre))


async def es_monitor(user_id: int, org_id: int, db_session: AsyncSession) -> bool:
    """Si esta persona está en el grupo «Monitores» de esta escuela y no es
    administrador."""
    if not user_id or not org_id:
        return False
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
    if rol in ADMIN_OR_MAINTAINER_ROLE_IDS:
        return False
    nombres = (
        await db_session.execute(
            select(UserGroup.name)
            .join(UserGroupUser, UserGroupUser.usergroup_id == UserGroup.id)
            .where(UserGroupUser.user_id == user_id)
            .where(UserGroup.org_id == org_id)
        )
    ).scalars().all()
    return any(es_grupo_monitores(n) for n in nombres)


#: La formación: el monitor también la ve (10/11/2026, "no puede ver nada ni
#: abrir el Spreken Club ni ver la formación ni la comunidad; no es así el
#: monitor"). Solo verla: cambiar contenido es solo de las clases en directo.
FORMACION = "course_8a1d1fab-ffbb-44ef-8f21-04ef63676d6e"


async def cursos_del_monitor(org_id: int, db_session: AsyncSession) -> set[str]:
    """Los `course_uuid` (con «course_») que ve el monitor: el Spreekclub, la
    Masterclass (22/11/2026) y la formación. Escribir solo puede en el
    Spreekclub (`_equipo_en_curso` lo comprueba con `fuera_de_sus_clases`)."""
    from src.db.courses.courses import Course

    filas = (
        await db_session.execute(select(Course.course_uuid, Course.name).where(Course.org_id == org_id))
    ).all()
    return {u for u, n in filas if la_ve_el_monitor(n) or u == FORMACION}


async def fuera_de_sus_clases(user_id: int, org_id: int, course_uuid: str, db_session: AsyncSession) -> bool:
    """True si quien pregunta es monitor y esa clase NO es suya (16/11/2026).

    Las rutas del equipo que llegan por el número de una semana o de una
    entrega no pasan por el permiso del curso: sin esto, un monitor podía
    corregir, oír notas de voz, pasar lista o avisar en cualquier clase. Para
    tocar semanas, entregas y listas, lo suyo es solo el Spreekclub (la
    formación y la Masterclass las ve, pero no son suyas: 22/11/2026)."""
    if not await es_monitor(user_id, org_id, db_session):
        return False
    from src.db.courses.courses import Course

    uuid = course_uuid if str(course_uuid or "").startswith("course_") else f"course_{course_uuid}"
    nombre = (
        await db_session.execute(select(Course.name).where(Course.course_uuid == uuid))
    ).scalars().first()
    return not (nombre and es_clase_del_monitor(nombre))


async def no_la_corrige(user_id: int, org_id: int, course_uuid: str, db_session: AsyncSession) -> bool:
    """Como `fuera_de_sus_clases`, para abrir, oír y corregir una entrega."""
    if not await fuera_de_sus_clases(user_id, org_id, course_uuid, db_session):
        return False
    from src.db.courses.courses import Course
    from src.services.tareas import rubrica as R

    uuid = course_uuid if str(course_uuid or "").startswith("course_") else f"course_{course_uuid}"
    nombre = (await db_session.execute(select(Course.name).where(Course.course_uuid == uuid))).scalars().first()
    return not la_corrige_el_monitor(nombre or "", (await R.config(org_id, db_session))["activo"])


async def al_entrar_con_invitacion(user_id: int, org_id: int, usergroup_id, db_session: AsyncSession) -> bool:
    """Si la invitación era del grupo «Monitores», la cuenta pasa a profe
    (rol 5) en ese momento. Solo sube a quien está como alumno (rol 4): nunca
    toca a un administrador ni a otro papel. Devuelve si la cambió."""
    if not user_id or not org_id or not usergroup_id:
        return False
    from src.db.user_organizations import UserOrganization
    from src.db.usergroups import UserGroup

    grupo = (
        await db_session.execute(
            select(UserGroup).where(UserGroup.id == int(usergroup_id), UserGroup.org_id == org_id)
        )
    ).scalars().first()
    if not grupo or not es_grupo_monitores(grupo.name or ""):
        return False
    uo = (
        await db_session.execute(
            select(UserOrganization).where(UserOrganization.user_id == user_id, UserOrganization.org_id == org_id)
        )
    ).scalars().first()
    if not uo or uo.role_id != 4:
        return False
    uo.role_id = 5
    db_session.add(uo)
    await db_session.commit()
    try:
        from src.routers.users import _invalidate_session_cache

        _invalidate_session_cache(user_id)
    except Exception:  # noqa: BLE001
        pass
    return True


async def subir_monitores(db_session: AsyncSession) -> list[int]:
    """Los que están en «Monitores» con rol de alumno pasan a profe (10/11/2026).

    Antes, meter a alguien en el grupo desde el panel no le cambiaba el rol
    (solo la invitación lo hacía) y seguía viendo la escuela como alumno, sin
    el Spreekclub. Desde ese día el grupo da el rol (`sync_roles_for_group`);
    esto arregla a los que ya estaban dentro. Lo llama el arranque; repetirlo
    no cambia nada. Devuelve los usuarios que ha subido."""
    from src.db.user_organizations import UserOrganization
    from src.db.usergroup_user import UserGroupUser
    from src.db.usergroups import UserGroup

    grupos = [
        g for g in (await db_session.execute(select(UserGroup))).scalars().all()
        if es_grupo_monitores(g.name or "")
    ]
    subidos: list[int] = []
    for g in grupos:
        ids = (
            await db_session.execute(select(UserGroupUser.user_id).where(UserGroupUser.usergroup_id == g.id))
        ).scalars().all()
        for uid in ids:
            uo = (
                await db_session.execute(
                    select(UserOrganization).where(
                        UserOrganization.user_id == uid, UserOrganization.org_id == g.org_id
                    )
                )
            ).scalars().first()
            if uo and uo.role_id == 4:
                uo.role_id = 5
                db_session.add(uo)
                subidos.append(uid)
    if subidos:
        await db_session.commit()
        try:
            from src.routers.users import _invalidate_session_cache

            for uid in subidos:
                _invalidate_session_cache(uid)
        except Exception:  # noqa: BLE001
            pass
    return subidos
