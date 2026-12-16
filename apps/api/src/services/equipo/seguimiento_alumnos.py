"""
Seguimiento de cada alumno, semana a semana (03/12/2026).

Pedido del usuario: «en la página de alumnos, una nueva pestaña, Seguimiento,
donde salga cada alumno y ponga yo notas internas semana por semana para dar a
entender cómo avanzan cada alumno cada semana, con mis palabras, cómo los veo,
qué necesitan y qué les preocupa; esto solo lo debe ver Miguel el monitor para
enfocarse en ellos ahí».

- Una nota por alumno y semana (el lunes, hora de Países Bajos), con tres
  partes: cómo lo veo, qué necesita y qué le preocupa, y un estado opcional
  (va bien / regular / necesita atención) para que se vea de un vistazo.
- **La escriben los administradores** (Panel → Alumnos → Seguimiento).
- **La leen los administradores y los MONITORES** (cuenta con rol de profe y
  el grupo «Monitores», `monitores.es_monitor`): en la sala de profesores,
  pestaña «Alumnos». Ningún otro profe, ni closers, ni alumnos: nunca sale
  al alumno ni en su ficha.
- Los alumnos son los de Progreso: rol de alumno, sin pruebas (fuera de los
  números) ni Testers.
- Tabla `seguimiento_alumno` (`src/db/seguimiento_alumno.py`). Dejar las tres
  partes vacías y sin estado borra la nota de esa semana.
- **Desde el 06/12/2026 el monitor escribe también** («que el monitor pueda
  añadir cosas en el seguimiento, algo suyo desde su cuenta, y salga la fecha
  en la que lo hizo»): su PROPIA nota de cada alumno y semana (`tipo` =
  'monitor', una por monitor y semana, la de `por_id`), con su nombre y su
  fecha. No toca la de la dirección (`tipo` = ''), que siguen escribiendo los
  administradores; los administradores leen la del monitor, el monitor la de
  la dirección. Las notas de antes son todas de la dirección.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Any, Optional

from sqlmodel import func, or_, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.seguimiento_alumno import SeguimientoAlumno
from src.db.student_progress import StudentVisitDay
from src.db.user_organizations import UserOrganization
from src.db.usergroup_user import UserGroupUser
from src.db.usergroups import UserGroup
from src.db.users import User

STUDENT_ROLE_ID = 4
ESTADOS = ("", "bien", "regular", "atencion")
TOPE = 3000


class SeguimientoError(Exception):
    def __init__(self, mensaje: str, status: int = 400):
        super().__init__(mensaje)
        self.mensaje, self.status = mensaje, status


def lunes_de(valor: Any) -> str:
    """El lunes de la semana de esa fecha (AAAA-MM-DD). Vacío si no vale."""
    try:
        d = date.fromisoformat(str(valor or "")[:10])
    except ValueError:
        return ""
    return (d - timedelta(days=d.weekday())).isoformat()


def limpiar(texto: Any) -> str:
    return str(texto or "").strip()[:TOPE]


def vacia(como_va: str, necesita: str, preocupa: str, estado: str) -> bool:
    return not (como_va or necesita or preocupa or estado)


def como_dict(n: SeguimientoAlumno) -> dict:
    return {
        "id": n.id,
        "user_id": n.user_id,
        "semana": n.semana,
        "estado": n.estado,
        "como_va": n.como_va,
        "necesita": n.necesita,
        "preocupa": n.preocupa,
        "tipo": n.tipo or "",
        "por": n.por,
        "por_id": int(n.por_id or 0),
        "creado_at": n.creado_at,
        "cambiado_at": n.cambiado_at or n.creado_at,
    }


def _hoy_nl() -> date:
    from src.services.lecturas.lecturas import hoy_nl

    return hoy_nl()


async def _alumnos(org_id: int, db_session: AsyncSession) -> list[dict]:
    from src.services.contactos.metricas import ids_excluidos
    from src.services.equipo.equipo import _avatar
    from src.services.panel.testers import ids_testers

    fuera = await ids_excluidos(db_session) | await ids_testers(org_id, db_session)
    filas = (
        await db_session.execute(
            select(UserOrganization, User)
            .join(User, User.id == UserOrganization.user_id)
            .where(UserOrganization.org_id == org_id, UserOrganization.role_id == STUDENT_ROLE_ID)
        )
    ).all()
    gente = [(m, u) for m, u in filas if int(m.user_id) not in fuera]
    ids = [int(m.user_id) for m, _ in gente]
    if not ids:
        return []

    grupos: dict[int, list[str]] = {}
    for uid, nombre in (
        await db_session.execute(
            select(UserGroupUser.user_id, UserGroup.name)
            .join(UserGroup, UserGroup.id == UserGroupUser.usergroup_id)
            .where(UserGroupUser.user_id.in_(ids), UserGroup.org_id == org_id)  # type: ignore[attr-defined]
        )
    ).all():
        grupos.setdefault(int(uid), []).append(str(nombre or ""))

    ultima: dict[int, str] = {
        int(uid): str(dia or "")
        for uid, dia in (
            await db_session.execute(
                select(StudentVisitDay.user_id, func.max(StudentVisitDay.day))
                .where(StudentVisitDay.user_id.in_(ids))  # type: ignore[attr-defined]
                .group_by(StudentVisitDay.user_id)
            )
        ).all()
    }

    telefonos = await _telefonos([str(u.email or "").strip().lower() for _, u in gente], db_session)

    out = []
    for m, u in gente:
        nombre = f"{u.first_name or ''} {u.last_name or ''}".strip() or u.username or u.email or ""
        out.append(
            {
                "user_id": int(u.id),
                "nombre": nombre,
                "avatar": _avatar(u),
                "grupos": sorted(g for g in grupos.get(int(u.id), []) if g),
                "entro": str(m.creation_date or "")[:10],
                "ultima_vez": ultima.get(int(u.id), "")[:10],
                # Su WhatsApp, para que el monitor le escriba con un toque
                # (16/12/2026). Sale de su matrícula o, si no, de lo último
                # que dejó en un formulario.
                "telefono": telefonos.get(str(u.email or "").strip().lower(), ""),
            }
        )
    out.sort(key=lambda a: a["nombre"].lower())
    return out


async def _telefonos(correos: list[str], db_session: AsyncSession) -> dict[str, str]:
    """El teléfono de cada correo: el de su matrícula pagada (o cualquiera) y,
    si no hay, el último que dejó en un formulario de la web. En blando: si
    algo falla, sin teléfonos y la lista sale igual."""
    correos = [c for c in correos if c]
    if not correos:
        return {}
    out: dict[str, str] = {}
    try:
        async with db_session.begin_nested():
            return await _leer_telefonos(correos, db_session)
    except Exception:  # noqa: BLE001 — un extra: sin él, la lista sale igual
        return out


async def _leer_telefonos(correos: list[str], db_session: AsyncSession) -> dict[str, str]:
    out: dict[str, str] = {}
    if correos:
        from src.db.contact_event import ContactEvent
        from src.db.enrollment import Enrollment

        for email, tel in (
            await db_session.execute(
                select(ContactEvent.email, ContactEvent.phone)
                .where(func.lower(ContactEvent.email).in_(correos), ContactEvent.phone != "")  # type: ignore[attr-defined]
                .order_by(ContactEvent.id)  # type: ignore[arg-type]
            )
        ).all():
            if tel:
                out[str(email).strip().lower()] = str(tel).strip()
        # La matrícula manda: es el que dio al pagar.
        for email, tel, estado in (
            await db_session.execute(
                select(Enrollment.email, Enrollment.phone, Enrollment.status)
                .where(func.lower(Enrollment.email).in_(correos))  # type: ignore[attr-defined]
                .order_by(Enrollment.id)  # type: ignore[arg-type]
            )
        ).all():
            if tel and (estado == "paid" or str(email).strip().lower() not in out):
                out[str(email).strip().lower()] = str(tel).strip()
    return out


async def para_ver(org_id: int, db_session: AsyncSession, semanas: int = 26) -> dict:
    """Los alumnos y sus notas de las últimas `semanas` semanas (y lo que haya
    por delante), más la semana de hoy."""
    hoy = _hoy_nl()
    esta = lunes_de(hoy.isoformat())
    desde = (date.fromisoformat(esta) - timedelta(weeks=max(1, semanas))).isoformat()
    alumnos = await _alumnos(org_id, db_session)
    ids = {a["user_id"] for a in alumnos}
    notas: dict[str, list[dict]] = {}
    if ids:
        for n in (
            await db_session.execute(
                select(SeguimientoAlumno)
                .where(SeguimientoAlumno.org_id == org_id, SeguimientoAlumno.semana >= desde)
                .order_by(SeguimientoAlumno.semana.desc())  # type: ignore[attr-defined]
            )
        ).scalars().all():
            if int(n.user_id) in ids:
                notas.setdefault(str(n.user_id), []).append(como_dict(n))
    return {"alumnos": alumnos, "notas": notas, "esta_semana": esta, "hoy": hoy.isoformat()}


async def guardar(
    org_id: int,
    user_id: int,
    semana: Any,
    datos: dict,
    por: str,
    por_id: int,
    db_session: AsyncSession,
    como_monitor: bool = False,
) -> Optional[dict]:
    """Pone (o quita, si llega vacía) la nota de ese alumno esa semana: la de
    la dirección o, con `como_monitor`, la propia de ese monitor."""
    lunes = lunes_de(semana)
    if not lunes:
        raise SeguimientoError("Esa semana no vale")
    estado = str(datos.get("estado") or "")
    if estado not in ESTADOS:
        raise SeguimientoError("Ese estado no vale")
    como_va, necesita, preocupa = (limpiar(datos.get(k)) for k in ("como_va", "necesita", "preocupa"))

    es_alumno = (
        await db_session.execute(
            select(UserOrganization.id).where(
                UserOrganization.org_id == org_id,
                UserOrganization.user_id == int(user_id),
                UserOrganization.role_id == STUDENT_ROLE_ID,
            )
        )
    ).first()
    if not es_alumno:
        raise SeguimientoError("No es un alumno de la escuela", 404)

    tipo = "monitor" if como_monitor else ""
    consulta = select(SeguimientoAlumno).where(
        SeguimientoAlumno.org_id == org_id,
        SeguimientoAlumno.user_id == int(user_id),
        SeguimientoAlumno.semana == lunes,
    )
    if como_monitor:
        consulta = consulta.where(SeguimientoAlumno.tipo == "monitor", SeguimientoAlumno.por_id == int(por_id or 0))
    else:
        consulta = consulta.where(or_(SeguimientoAlumno.tipo == "", SeguimientoAlumno.tipo.is_(None)))  # type: ignore[union-attr]
    fila = (await db_session.execute(consulta)).scalars().first()
    ahora = datetime.now(timezone.utc).isoformat()

    if vacia(como_va, necesita, preocupa, estado):
        if fila is not None:
            await db_session.delete(fila)
            await db_session.commit()
        return None

    if fila is None:
        fila = SeguimientoAlumno(org_id=org_id, user_id=int(user_id), semana=lunes, tipo=tipo, creado_at=ahora)
    fila.estado, fila.como_va, fila.necesita, fila.preocupa = estado, como_va, necesita, preocupa
    fila.por, fila.por_id, fila.cambiado_at = por, int(por_id or 0), ahora
    db_session.add(fila)
    await db_session.commit()
    await db_session.refresh(fila)
    return como_dict(fila)
