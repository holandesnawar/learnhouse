"""
«Qué ve y qué le llega» a cada alumno (24/12/2026).

Pedido del usuario: «a veces gente que no le aparece la clase y luego
mágicamente sí… estaría mejor si por usuario pudiéramos activar lo que ve y lo
que no… en grupos no me fío mucho ya que no sé bien qué ven y por qué no».

Cómo va:
- **Los grupos siguen dando lo normal** al entrar. Encima, un administrador
  enciende o apaga UNA clase en directo o UN chat a UN alumno (tabla
  `acceso_persona`), y **lo puesto a mano manda**.
- Poner a mano lo mismo que ya le dan sus grupos borra la fila: solo se guarda
  lo que es distinto de lo normal.
- Solo para alumnos (rol 4 y nada más). Al equipo, a los closers y a la cuenta
  de auditoría no se les aplica nunca, aunque hubiera una fila.
- La formación (el curso grabado) NO va aquí: eso es «Parar acceso»
  (`acceso_cerrado.py`). Esas pausas ganan a todo lo de este archivo.
- Encender una clase sin publicar no la enseña: sigue siendo un borrador.

⚠️ **Dónde se decide quién ve una clase o un canal.** Todo pasa por estos
sitios y en todos se aplica `regla` / `reglas_de` / `ajustar_ids`. **Una lista
nueva de clases, canales o «los alumnos de esta clase» tiene que hacerlo
también**, o el interruptor diría una cosa y la pantalla otra:
- abrir cualquier cosa: `security/rbac/resource_access.py` (`check_access`);
- la lista de cursos y el buscador: `courses/courses.py` (`filtro_cursos`);
- la lista de canales y sus permisos: `communities/communities.py`;
- la campana, los «sin leer» y lo último: `communities/engagement.py`;
- los alumnos de una clase (seguimiento, lista, avisos): `tareas/tareas.py`;
- Organizar clases y Grupos: `panel/organizar.py`, `panel/tandas.py`;
- el correo de un aviso que sale de un canal: `notifications/broadcast.py`.

Las reglas se guardan un minuto en memoria (la API es un solo proceso) y se
olvidan al cambiar una. Si no se pueden leer, valen los grupos: nunca se
cierra ni se abre nada por un fallo.
"""

from __future__ import annotations

import logging
import os
import time
from datetime import datetime, timezone
from typing import Any, Iterable, Optional

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.acceso_persona import AccesoPersona

logger = logging.getLogger(__name__)

ROL_ALUMNO = 4
MOTIVO = "Esta clase o este chat no está en tu acceso."


class AccesoError(Exception):
    def __init__(self, mensaje: str, status: int = 400):
        super().__init__(mensaje)
        self.mensaje, self.status = mensaje, status


# ── lógica pura (con test) ─────────────────────────────────────────────────


def de_serie(publico: bool, grupos_recurso: Iterable[int], mis_grupos: Iterable[int], colabora: bool = False) -> bool:
    """Lo que ve sin nada puesto a mano: las reglas de la lista de cursos y de
    canales (público o sin grupos, todos; con grupos, los suyos)."""
    g = set(grupos_recurso)
    return bool(publico) or not g or bool(g & set(mis_grupos)) or bool(colabora)


def _y(nombres: list[str]) -> str:
    return " y ".join(nombres) if len(nombres) < 3 else ", ".join(nombres[:-1]) + " y " + nombres[-1]


def por_que(
    publico: bool, grupos_recurso: dict[int, str], mis_grupos: Iterable[int], colabora: bool = False
) -> str:
    """Por qué lo ve o no lo ve sin nada puesto a mano, en una frase."""
    if publico or not grupos_recurso:
        return "Para toda la escuela"
    mios = [n for g, n in grupos_recurso.items() if g in set(mis_grupos)]
    if mios:
        nombres = _y([f"«{n}»" for n in sorted(mios)])
        return f"Por {'su grupo' if len(mios) == 1 else 'sus grupos'} {nombres}"
    if colabora:
        return "Es colaborador de esta clase"
    return f"No está en {_y([f'«{n}»' for n in sorted(grupos_recurso.values())])}"


def normalizar(recurso: Any) -> str:
    """El uuid con su prefijo, o vacío si no es una clase ni un canal."""
    t = str(recurso or "").strip()
    return t if t.startswith(("course_", "community_")) and len(t) > 10 else ""


# ── lo guardado ────────────────────────────────────────────────────────────

_TTL = 60.0
_cache: dict[str, Any] = {"hasta": 0.0, "mapa": None}


def olvidar() -> None:
    _cache["hasta"], _cache["mapa"] = 0.0, None


async def mapa(db_session: AsyncSession) -> dict[int, dict[str, bool]]:
    """{user_id: {recurso: ve}} de lo puesto a mano a los ALUMNOS. Nunca lanza."""
    if (
        _cache["mapa"] is not None
        and time.monotonic() < float(_cache["hasta"])
        and not os.environ.get("PYTEST_CURRENT_TEST")
    ):
        return _cache["mapa"]
    salida: dict[int, dict[str, bool]] = {}
    try:
        async with db_session.begin_nested():
            filas = (
                await db_session.execute(select(AccesoPersona.user_id, AccesoPersona.recurso, AccesoPersona.ve))
            ).all()
            if filas:
                alumnos = await _solo_alumnos({int(u) for u, _, _ in filas}, db_session)
                for u, r, v in filas:
                    if int(u) in alumnos:
                        salida.setdefault(int(u), {})[str(r)] = bool(v)
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo leer el acceso puesto a mano: valen los grupos")
        return {}
    _cache["mapa"], _cache["hasta"] = salida, time.monotonic() + _TTL
    return salida


async def _solo_alumnos(ids: set[int], db_session: AsyncSession) -> set[int]:
    """De estas cuentas, las que son alumno y nada más (tampoco la auditoría)."""
    from src.db.user_organizations import UserOrganization
    from src.services.equipo.auditores import es_auditor

    roles: dict[int, set] = {}
    org_de: dict[int, int] = {}
    for u, r, o in (
        await db_session.execute(
            select(UserOrganization.user_id, UserOrganization.role_id, UserOrganization.org_id).where(
                UserOrganization.user_id.in_(list(ids) or [0])  # type: ignore[attr-defined]
            )
        )
    ).all():
        roles.setdefault(int(u), set()).add(r)
        org_de[int(u)] = int(o)
    salida = set()
    for u, r in roles.items():
        if r == {ROL_ALUMNO} and not await es_auditor(u, org_de[u], db_session):
            salida.add(u)
    return salida


async def reglas_de(user_id: Any, db_session: AsyncSession) -> dict[str, bool]:
    """Lo puesto a mano a una persona: {recurso: ve}. Vacío = nada."""
    try:
        uid = int(user_id or 0)
    except (TypeError, ValueError):
        return {}
    return (await mapa(db_session)).get(uid, {}) if uid else {}


async def regla(user_id: Any, recurso: str, db_session: AsyncSession) -> Optional[bool]:
    """True = se le enciende a mano, False = se le apaga, None = lo normal."""
    return (await reglas_de(user_id, db_session)).get(recurso)


async def ajustar_ids(recurso: str, ids: Iterable[int], db_session: AsyncSession) -> set[int]:
    """Los alumnos que ven un recurso, con lo puesto a mano encima."""
    salida = {int(i) for i in ids}
    for uid, suyas in (await mapa(db_session)).items():
        v = suyas.get(recurso)
        if v is True:
            salida.add(uid)
        elif v is False:
            salida.discard(uid)
    return salida


async def filtro_cursos(user_id: Any, db_session: AsyncSession) -> tuple[list, list]:
    """Para las consultas de cursos: (condiciones que se SUMAN a lo que ve,
    condiciones que tienen que cumplirse siempre)."""
    from src.db.courses.courses import Course

    suyas = await reglas_de(user_id, db_session)
    si = sorted(r for r, v in suyas.items() if v and r.startswith("course_"))
    no = sorted(r for r, v in suyas.items() if not v and r.startswith("course_"))
    return (
        [(Course.published == True) & Course.course_uuid.in_(si)] if si else [],  # type: ignore[attr-defined]  # noqa: E712
        [Course.course_uuid.notin_(no)] if no else [],  # type: ignore[attr-defined]
    )


# ── la ficha (solo administradores) ────────────────────────────────────────


async def _alumno(org_id: int, user_id: int, db_session: AsyncSession):
    from src.db.user_organizations import UserOrganization
    from src.db.users import User

    socio = (
        await db_session.execute(
            select(UserOrganization).where(UserOrganization.org_id == org_id, UserOrganization.user_id == user_id)
        )
    ).scalars().first()
    persona = (await db_session.execute(select(User).where(User.id == user_id))).scalars().first()
    if socio is None or persona is None:
        raise AccesoError("Esa persona no es de la escuela", 404)
    return persona


async def ficha(org_id: int, user_id: int, db_session: AsyncSession) -> dict:
    """Cada clase en directo y cada chat: si lo ve, por qué y si es a mano."""
    from src.db.communities.communities import Community
    from src.db.courses.courses import Course
    from src.db.resource_authors import ResourceAuthor, ResourceAuthorshipStatusEnum
    from src.db.usergroup_resources import UserGroupResource
    from src.db.usergroup_user import UserGroupUser
    from src.db.usergroups import UserGroup
    from src.services.communities.communities import SIN_EQUIPO
    from src.services.panel.organizar import avisos_de
    from src.services.tareas import tareas

    persona = await _alumno(org_id, user_id, db_session)
    es_alumno = user_id in await _solo_alumnos({user_id}, db_session)
    nombres = {
        int(g.id): str(g.name)
        for g in (await db_session.execute(select(UserGroup).where(UserGroup.org_id == org_id))).scalars().all()
    }
    mios = {
        int(g)
        for g in (
            await db_session.execute(select(UserGroupUser.usergroup_id).where(UserGroupUser.user_id == user_id))
        ).scalars().all()
        if int(g) in nombres
    }
    grupos_de: dict[str, dict[int, str]] = {}
    for r, g in (
        await db_session.execute(
            select(UserGroupResource.resource_uuid, UserGroupResource.usergroup_id).where(
                UserGroupResource.org_id == org_id
            )
        )
    ).all():
        if int(g) in nombres:
            grupos_de.setdefault(str(r), {})[int(g)] = nombres[int(g)]
    colabora = {
        str(r)
        for r in (
            await db_session.execute(
                select(ResourceAuthor.resource_uuid).where(
                    ResourceAuthor.user_id == user_id,
                    ResourceAuthor.authorship_status == ResourceAuthorshipStatusEnum.ACTIVE,
                )
            )
        ).scalars().all()
    }
    filas = {
        f.recurso: f
        for f in (await db_session.execute(select(AccesoPersona).where(AccesoPersona.user_id == user_id))).scalars().all()
    }

    def una(recurso: str, nombre: str, publico: bool, publicado: bool) -> dict:
        suyos = grupos_de.get(recurso, {})
        normal = publicado and de_serie(publico, suyos, mios, recurso in colabora)
        f = filas.get(recurso) if es_alumno else None
        return {
            "recurso": recurso,
            "nombre": nombre,
            "ve": publicado and (bool(f.ve) if f is not None else normal),
            "normal": normal,
            "por_que": por_que(publico, suyos, mios, recurso in colabora) if publicado else "Sin publicar: no la ve ningún alumno",
            "publicado": publicado,
            "a_mano": {"por": f.por, "at": f.at} if f is not None else None,
        }

    cursos = {c.course_uuid: c for c in (await db_session.execute(select(Course).where(Course.org_id == org_id))).scalars().all()}
    clases = []
    ve_clases = []
    for c in await tareas.clases_en_directo(org_id, db_session):
        curso = cursos.get(f"course_{c['uuid']}")
        if curso is None:
            continue
        fila = una(curso.course_uuid, c["nombre"], bool(curso.public), bool(curso.published))
        clases.append(fila)
        if fila["ve"]:
            ve_clases.append({"base": curso.name})
    canales = [
        una(c.community_uuid, c.name, bool(c.public), True)
        for c in (
            await db_session.execute(select(Community).where(Community.org_id == org_id, SIN_EQUIPO))
        ).scalars().all()
    ]
    return {
        "es_alumno": es_alumno,
        "grupos": sorted(nombres[g] for g in mios),
        "clases": clases,
        "canales": sorted(canales, key=lambda c: c["nombre"].lower()),
        "aviso": avisos_de(ve_clases) if es_alumno else "",
        "parado": await _parado(persona, db_session),
    }


async def _parado(persona: Any, db_session: AsyncSession) -> str:
    """Algo por encima de los interruptores que hoy le cierra las clases."""
    from src.db.users import PublicUser
    from src.services.panel import pausa_formacion
    from src.services.payments import pausa

    try:
        p = await pausa.pausa_de(PublicUser(**persona.model_dump()), db_session)
        if p:
            return "Tiene el acceso parado: no ve la formación ni ninguna clase, aunque aquí salga encendida."
        if int(persona.id) in await pausa_formacion.ids_en_pausa(db_session):
            return "Tiene la formación en pausa: no puede abrir las clases en directo hasta que termine, aunque aquí salgan encendidas."
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo mirar si el alumno está en pausa")
    return ""


async def poner(org_id: int, user_id: int, recurso: Any, ve: Optional[bool], quien: str, db_session: AsyncSession) -> dict:
    """Enciende (True), apaga (False) o devuelve a lo normal (None)."""
    r = normalizar(recurso)
    antes = await ficha(org_id, user_id, db_session)
    if not antes["es_alumno"]:
        raise AccesoError("Esto es solo para alumnos: el equipo ve las clases por su papel")
    actual = next((x for x in antes["clases"] + antes["canales"] if x["recurso"] == r), None)
    if actual is None:
        raise AccesoError("No existe esa clase o ese chat", 404)
    if ve and not actual["publicado"]:
        raise AccesoError("Esa clase está sin publicar: publícala primero en Cursos")
    fila = (
        await db_session.execute(
            select(AccesoPersona).where(AccesoPersona.user_id == user_id, AccesoPersona.recurso == r)
        )
    ).scalars().first()
    if ve is None or bool(ve) == actual["normal"]:
        if fila is not None:
            await db_session.delete(fila)
    else:
        fila = fila or AccesoPersona(org_id=org_id, user_id=user_id, recurso=r)
        fila.ve, fila.por, fila.at = bool(ve), str(quien or "")[:160], datetime.now(timezone.utc).isoformat()
        db_session.add(fila)
    await db_session.commit()
    olvidar()
    return await ficha(org_id, user_id, db_session)


# ── lo que le llega ────────────────────────────────────────────────────────


async def avisos(org_id: int, user_id: int, db_session: AsyncSession) -> dict:
    """Los avisos al móvil que le han salido, los que esperan y lo que tiene
    ahora mismo en la campana. Solo lee: no marca nada como visto."""
    import json

    from src.db.avisos_movil import AvisoMovil, AvisoMovilCola, AvisoMovilEnviado
    from src.db.users import PublicUser
    from src.services.avisos_movil import avisos_movil as AM
    from src.services.communities.engagement import list_notifications

    persona = await _alumno(org_id, user_id, db_session)
    datos = PublicUser(**persona.model_dump())
    moviles = (await db_session.execute(select(AvisoMovil).where(AvisoMovil.user_id == user_id))).scalars().all()

    def nombre(tipo: str) -> str:
        return str((AM.TIPOS.get(tipo) or {}).get("nombre") or tipo or "Aviso")

    enviados = [
        {"titulo": f.titulo or nombre(f.tipo), "texto": f.texto or "", "tipo": nombre(f.tipo), "at": f.at}
        for f in (
            await db_session.execute(
                select(AvisoMovilEnviado)
                .where(AvisoMovilEnviado.user_id == user_id, AvisoMovilEnviado.tipo != "")
                .order_by(AvisoMovilEnviado.at.desc())  # type: ignore[attr-defined]
                .limit(60)
            )
        ).scalars().all()
    ]
    esperan = []
    for f in (await db_session.execute(select(AvisoMovilCola).where(AvisoMovilCola.user_id == user_id))).scalars().all():
        try:
            a = json.loads(f.aviso or "{}")
        except ValueError:
            a = {}
        esperan.append({"titulo": str(a.get("titulo") or nombre(f.tipo)), "texto": str(a.get("texto") or ""), "tipo": nombre(f.tipo), "at": f.enviar_desde})
    salida = {
        "moviles": len(moviles),
        "apagados": sorted(nombre(t) for t in await AM.apagados_de(user_id, db_session)),
        "enviados": enviados,
        "esperan": esperan,
        "campana": None,
    }
    try:
        feed = await list_notifications(datos, db_session, limit=30)
        salida["campana"] = [
            {"titulo": i.title, "texto": i.excerpt, "at": i.date, "visto": not i.is_new} for i in feed.items
        ]
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo leer la campana del alumno")
    return salida
