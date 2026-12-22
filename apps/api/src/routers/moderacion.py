"""
Reportar y bloquear (22/12/2026). La lógica y el porqué, en
`src/services/moderacion/moderacion.py`. Reportar y bloquear, cualquiera de la
escuela; ver y resolver los reportes, solo administradores.
"""

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.users import PublicUser
from src.routers.soporte import _de_la_escuela, _solo_admin
from src.security.auth import get_current_user
from src.services.moderacion import moderacion as M

router = APIRouter()


class ReporteIn(BaseModel):
    tipo: str = ""
    objeto: str = ""
    motivo: str = "otro"
    detalle: str = ""
    bloquear: bool = False


class AccionIn(BaseModel):
    accion: str = ""


@router.post("/org/{org_id}/reportes", summary="Reportar algo que ha escrito otra persona.")
async def api_reportar(org_id: int, data: ReporteIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _de_la_escuela(current_user, org_id, db_session)
    return await M.reportar(org_id, current_user, data.tipo, data.objeto, data.motivo, data.detalle, data.bloquear, db_session)


@router.get("/org/{org_id}/reportes", summary="Los reportes (administradores).")
async def api_reportes(org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(current_user, org_id, db_session)
    return await M.lista(org_id, db_session)


@router.put("/org/{org_id}/reportes/{rid}", summary="Quitar lo reportado o descartar el reporte (administradores).")
async def api_resolver(org_id: int, rid: int, data: AccionIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(current_user, org_id, db_session)
    return await M.resolver(org_id, rid, data.accion, current_user.id, db_session)


@router.get("/org/{org_id}/bloqueos", summary="A quién he bloqueado.")
async def api_bloqueos(org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _de_la_escuela(current_user, org_id, db_session)
    return await M.mis_bloqueos(current_user.id, db_session)


@router.get("/org/{org_id}/consultas-ocultas", summary="Las consultas del tablón de las personas que he bloqueado.")
async def api_consultas_ocultas(org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _de_la_escuela(current_user, org_id, db_session)
    return await M.consultas_ocultas(current_user.id, db_session)


@router.post("/org/{org_id}/bloqueos/{otro_id}", summary="Bloquear a una persona.")
async def api_bloquear(org_id: int, otro_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _de_la_escuela(current_user, org_id, db_session)
    return await M.bloquear(org_id, current_user.id, otro_id, db_session)


@router.delete("/org/{org_id}/bloqueos/{otro_id}", summary="Desbloquear a una persona.")
async def api_desbloquear(org_id: int, otro_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _de_la_escuela(current_user, org_id, db_session)
    return await M.desbloquear(current_user.id, otro_id, db_session)
