"""
Puntos y sorteo del mes (29/11/2026, EN PRUEBAS). Todo lo que importa está en
`services/puntos/puntos.py`.
"""

import logging
from typing import Literal, Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.puntos import Sorteo  # noqa: F401 — que create_all vea la tabla
from src.db.users import AnonymousUser, PublicUser
from src.security.auth import get_current_user
from src.services.puntos import puntos as P

router = APIRouter()
logger = logging.getLogger(__name__)


def _con_sesion(user) -> None:
    if isinstance(user, AnonymousUser) or not getattr(user, "id", None):
        raise HTTPException(status_code=401, detail="Tienes que entrar en la escuela")


async def _solo_admin(user, org_id: int, db: AsyncSession) -> None:
    _con_sesion(user)
    if not await P.es_admin(user.id, org_id, db):
        raise HTTPException(status_code=403, detail="Solo administradores")


def _nombre(user) -> str:
    return " ".join(x for x in [getattr(user, "first_name", ""), getattr(user, "last_name", "")] if x).strip() or getattr(user, "username", "")


class Ajuste(BaseModel):
    pruebas: Optional[list[int]] = None
    # Cuentas que no compiten (clasificación, sorteo, anuncio).
    fuera: Optional[list[int]] = None
    premio: Optional[str] = None
    # «alumnos» = abierto a todos los alumnos; «pruebas» = solo la lista.
    para: Optional[Literal["pruebas", "alumnos"]] = None


class HacerSorteo(BaseModel):
    mes: str = ""


@router.get("/org/{org_id}/mios", summary="Mis puntos del mes, mi nivel y mis papeletas (si los veo).")
async def api_mios(
    request: Request, org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)
):
    _con_sesion(current_user)
    return await P.mios(current_user.id, org_id, db_session)


@router.get("/org/{org_id}/ranking", summary="Los mejores de la semana, del mes y de siempre (si los veo).")
async def api_ranking(
    request: Request, org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)
):
    _con_sesion(current_user)
    return await P.ranking(current_user.id, org_id, db_session)


@router.get("/org/{org_id}/niveles", summary="El nivel de cada uno, para el número sobre la foto (si los veo).")
async def api_niveles(
    request: Request, org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)
):
    _con_sesion(current_user)
    return await P.niveles_de(current_user.id, org_id, db_session)


@router.get("/org/{org_id}/panel", summary="Los puntos de todos, el ajuste y los sorteos (administradores).")
async def api_panel(
    request: Request, org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)
):
    await _solo_admin(current_user, org_id, db_session)
    return await P.panel(org_id, db_session)


@router.get("/org/{org_id}/buscar", summary="Buscar una cuenta para «Lo ven en pruebas».")
async def api_buscar(
    request: Request, org_id: int, q: str = "", current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)
):
    await _solo_admin(current_user, org_id, db_session)
    return {"cuentas": await P.buscar_cuentas(org_id, q, db_session)}


@router.put("/org/{org_id}/ajuste", summary="Quién lo ve en pruebas y el premio (administradores).")
async def api_ajuste(
    request: Request, org_id: int, datos: Ajuste, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)
):
    await _solo_admin(current_user, org_id, db_session)
    # Abrirlo a los alumnos solo con para="alumnos" (botón con «¿seguro?»).
    try:
        return await P.guardar_ajuste(org_id, datos.model_dump(exclude_none=True), db_session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/org/{org_id}/sorteo", summary="Hacer el sorteo del mes (administradores).")
async def api_sorteo(
    request: Request, org_id: int, datos: HacerSorteo, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)
):
    await _solo_admin(current_user, org_id, db_session)
    mes = (datos.mes or "").strip() or P.mes_del_sorteo()
    try:
        return await P.hacer_sorteo(org_id, mes, _nombre(current_user), db_session)
    except ValueError as e:
        raise HTTPException(status_code=409, detail=str(e))
