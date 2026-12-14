"""
Ayuda y soporte (14/12/2026): las solicitudes de ayuda de los alumnos, con
estado y tiempos de respuesta. La lógica y el porqué, en
`src/services/soporte/soporte.py`.

- El alumno (cualquier cuenta de la escuela): abrir, ver las suyas, contestar,
  darla por resuelta, valorar la respuesta.
- El equipo: solo los administradores contestan y ven las cifras.
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.user_organizations import UserOrganization
from src.db.users import AnonymousUser, PublicUser
from src.security.auth import get_current_user
from src.services.soporte import soporte as S

router = APIRouter()


async def _de_la_escuela(user, org_id: int, db_session: AsyncSession) -> None:
    if isinstance(user, AnonymousUser) or not getattr(user, "id", 0):
        raise HTTPException(status_code=401, detail="Entra a la escuela primero")
    fila = (
        await db_session.execute(
            select(UserOrganization.id).where(UserOrganization.user_id == user.id, UserOrganization.org_id == org_id)
        )
    ).first()
    if not fila:
        from src.security.superadmin import is_user_superadmin

        if not await is_user_superadmin(user.id, db_session):
            raise HTTPException(status_code=403, detail="No eres de esta escuela")


async def _solo_admin(user, org_id: int, db_session: AsyncSession) -> None:
    await _de_la_escuela(user, org_id, db_session)
    from src.security.superadmin import is_user_superadmin
    from src.services.courses.locks import is_org_admin

    if not (await is_user_superadmin(user.id, db_session) or await is_org_admin(user.id, org_id, db_session)):
        raise HTTPException(status_code=403, detail="Solo administradores")


async def _del_equipo(user, org_id: int, db_session: AsyncSession) -> None:
    """El equipo de clases (STAFF_ROLE_IDS): las consultas privadas las
    contesta quien contesta las consultas (14/12/2026)."""
    await _de_la_escuela(user, org_id, db_session)
    from src.security.rbac.constants import STAFF_ROLE_IDS
    from src.security.superadmin import is_user_superadmin

    if await is_user_superadmin(user.id, db_session):
        return
    m = (
        await db_session.execute(
            select(UserOrganization).where(UserOrganization.user_id == user.id, UserOrganization.org_id == org_id)
        )
    ).scalars().first()
    if not m or m.role_id not in STAFF_ROLE_IDS:
        raise HTTPException(status_code=403, detail="Solo el equipo")


class Nueva(BaseModel):
    tipo: str = "otro"
    asunto: str = ""
    texto: str = ""
    pagina: str = ""
    navegador: str = ""


class Texto(BaseModel):
    texto: str = ""
    resolver: bool = False


class Valoracion(BaseModel):
    valor: int = 0
    nota: str = ""


class EstadoIn(BaseModel):
    estado: str = ""


class Horario(BaseModel):
    horas: Optional[int] = None
    desde: Optional[int] = None
    hasta: Optional[int] = None


# ── El alumno ────────────────────────────────────────────────────────────────


@router.get("/org/{org_id}/mias", summary="Mis solicitudes de ayuda.")
async def api_mias(org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _de_la_escuela(current_user, org_id, db_session)
    return await S.mias(org_id, current_user.id, db_session)


@router.post("/org/{org_id}", summary="Abrir una solicitud de ayuda.")
async def api_crear(org_id: int, data: Nueva, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _de_la_escuela(current_user, org_id, db_session)
    return await S.crear(org_id, current_user, data.tipo, data.asunto, data.texto, data.pagina, data.navegador, db_session)


@router.post("/org/{org_id}/{sid}/responder", summary="El alumno contesta en su solicitud.")
async def api_responder(org_id: int, sid: int, data: Texto, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _de_la_escuela(current_user, org_id, db_session)
    return await S.responder_alumno(org_id, sid, current_user, data.texto, db_session)


@router.post("/org/{org_id}/{sid}/resuelta", summary="El alumno da su solicitud por resuelta.")
async def api_resuelta(org_id: int, sid: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _de_la_escuela(current_user, org_id, db_session)
    return await S.resolver_alumno(org_id, sid, current_user, db_session)


@router.post("/org/{org_id}/{sid}/valorar", summary="¿Te sirvió la respuesta?")
async def api_valorar(org_id: int, sid: int, data: Valoracion, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _de_la_escuela(current_user, org_id, db_session)
    return await S.valorar(org_id, sid, current_user, data.valor, data.nota, db_session)


@router.post("/org/{org_id}/{sid}/visto", summary="El alumno ha visto la respuesta (apaga el aviso).")
async def api_visto(org_id: int, sid: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _de_la_escuela(current_user, org_id, db_session)
    return await S.visto(org_id, sid, current_user, db_session)


# ── El equipo (administradores) ──────────────────────────────────────────────


@router.get("/org/{org_id}/equipo", summary="Todas las solicitudes y las cifras (administradores).")
async def api_equipo(org_id: int, estado: str = "", current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _del_equipo(current_user, org_id, db_session)
    # Las del tablón, para contar los tiempos de todas juntas (en blando).
    publicas = None
    try:
        from src.services.consultas.admin import list_consultas
        from src.services.consultas.hilo import resumenes

        publicas = S.planas_de_publicas(await list_consultas(None), await resumenes(org_id, db_session))
    except Exception:  # noqa: BLE001
        publicas = None
    return await S.para_el_equipo(org_id, db_session, estado, publicas)


@router.post("/org/{org_id}/{sid}/equipo/responder", summary="El equipo contesta (y, si quiere, la da por resuelta).")
async def api_equipo_responder(org_id: int, sid: int, data: Texto, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _del_equipo(current_user, org_id, db_session)
    return await S.responder_equipo(org_id, sid, current_user, data.texto, data.resolver, db_session)


@router.put("/org/{org_id}/{sid}/estado", summary="Cambiar el estado de una solicitud (administradores).")
async def api_estado(org_id: int, sid: int, data: EstadoIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _del_equipo(current_user, org_id, db_session)
    return await S.cambiar_estado(org_id, sid, data.estado, db_session)


@router.put("/org/{org_id}/horario", summary="El compromiso de respuesta: horas laborables y horario (administradores).")
async def api_horario(org_id: int, data: Horario, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(current_user, org_id, db_session)
    return await S.guardar_horario(org_id, data.horas, data.desde, data.hasta, db_session)
