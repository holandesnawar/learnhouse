"""
Los temas de las clases en directo (25/12/2026): el banco, el plan semana a
semana y qué se ha visto. La explicación, en `src/services/temas/temas.py`.

Puerta: el equipo de clases (administradores, profes y monitores). Quién puede
cambiar qué se decide en el servicio y, aquí, con `_admin`.
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.users import PublicUser
from src.routers.equipo import _equipo
from src.security.auth import get_current_user
from src.services.equipo.monitores import es_monitor
from src.services.estudio.estudio import nombre_de
from src.services.temas import temas as T

router = APIRouter()


async def _admin(current_user, org_id: int, db_session: AsyncSession) -> None:
    if not await _equipo(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Esto lo lleva la dirección")


def _error(exc: T.TemaError) -> HTTPException:
    return HTTPException(status_code=exc.status, detail=exc.mensaje)


class TemaIn(BaseModel):
    titulo: Optional[str] = None
    titulo_nl: Optional[str] = None
    modulo: Optional[int] = None
    meses: Optional[str] = None
    masterclass: Optional[str] = None
    spreek: Optional[str] = None
    conversacion: Optional[str] = None
    contenido: Optional[str] = None
    enlaces: Optional[list[dict]] = None
    alias: Optional[str] = None
    estado: Optional[str] = None
    preparado: Optional[bool] = None
    revisado: Optional[bool] = None


class TextoIn(BaseModel):
    texto: str = ""


class SemanaIn(BaseModel):
    semana: str
    tema_id: int = 0
    tema: str = ""
    nota: Optional[str] = None


class SemanasIn(BaseModel):
    semanas: list[SemanaIn]


@router.get("/org/{org_id}", summary="Los temas, el plan de las próximas semanas y lo que se ha visto (el equipo).")
async def api_temas(org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    admin = await _equipo(current_user, org_id, db_session)
    return await T.pagina(org_id, admin, not admin and await es_monitor(current_user.id, org_id, db_session), db_session)


@router.post("/org/{org_id}/temas", summary="Añadir un tema (el equipo lo propone).")
async def api_crear(org_id: int, body: TemaIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    admin = await _equipo(current_user, org_id, db_session)
    try:
        return await T.crear(org_id, body.model_dump(exclude_none=True), nombre_de(current_user), admin, db_session)
    except T.TemaError as exc:
        raise _error(exc)


@router.put("/org/{org_id}/temas/{tema_id}", summary="Cambiar un tema (la dirección; un profe, solo si está preparado).")
async def api_cambiar(org_id: int, tema_id: int, body: TemaIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    admin = await _equipo(current_user, org_id, db_session)
    monitor = not admin and await es_monitor(current_user.id, org_id, db_session)
    try:
        return await T.cambiar(org_id, tema_id, body.model_dump(exclude_none=True), admin, monitor, db_session)
    except T.TemaError as exc:
        raise _error(exc)


@router.delete("/org/{org_id}/temas/{tema_id}", summary="Borrar un tema del banco (la dirección).")
async def api_borrar(org_id: int, tema_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _admin(current_user, org_id, db_session)
    try:
        await T.borrar(org_id, tema_id, db_session)
    except T.TemaError as exc:
        raise _error(exc)
    return {"ok": True}


@router.post("/org/{org_id}/temas/{tema_id}/aportes", summary="Dejar una nota en un tema (el equipo).")
async def api_aportar(org_id: int, tema_id: int, body: TextoIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _equipo(current_user, org_id, db_session)
    try:
        return await T.aportar(org_id, tema_id, body.texto, current_user.id, nombre_de(current_user), db_session)
    except T.TemaError as exc:
        raise _error(exc)


@router.delete("/org/{org_id}/temas/{tema_id}/aportes/{aporte_id}", summary="Quitar una nota (quien la escribió o la dirección).")
async def api_quitar_aporte(org_id: int, tema_id: int, aporte_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    admin = await _equipo(current_user, org_id, db_session)
    try:
        return await T.quitar_aporte(org_id, tema_id, aporte_id, current_user.id, admin, db_session)
    except T.TemaError as exc:
        raise _error(exc)


@router.post("/org/{org_id}/temas/{tema_id}/unir", summary="«Es este tema»: otro nombre con el que se ha dado (la dirección).")
async def api_unir(org_id: int, tema_id: int, body: TextoIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _admin(current_user, org_id, db_session)
    try:
        return await T.unir(org_id, tema_id, body.texto, db_session)
    except T.TemaError as exc:
        raise _error(exc)


@router.get("/org/{org_id}/propuesta", summary="Un tema sin ver para cada semana vacía. No guarda nada (la dirección).")
async def api_propuesta(org_id: int, semanas: int = 8, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _admin(current_user, org_id, db_session)
    return {"semanas": await T.propuesta(org_id, semanas, db_session)}


@router.put("/org/{org_id}/semanas", summary="Poner el tema de una o varias semanas (la dirección).")
async def api_semanas(org_id: int, body: SemanasIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _admin(current_user, org_id, db_session)
    try:
        return {"puestas": await T.poner_semanas(org_id, [s.model_dump() for s in body.semanas], nombre_de(current_user), db_session)}
    except T.TemaError as exc:
        raise _error(exc)


@router.post("/org/{org_id}/semanas/{semana}/clases", summary="Escribir el tema en las clases de esa semana que no lo tienen (la dirección).")
async def api_en_las_clases(org_id: int, semana: str, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _admin(current_user, org_id, db_session)
    try:
        return {"clases": await T.poner_en_las_clases(org_id, semana, db_session)}
    except T.TemaError as exc:
        raise _error(exc)


@router.get("/org/{org_id}/rueda", summary="La rueda de 16 temas con su tarea, en pruebas (solo se mira: no pone nada).")
async def api_rueda(org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    from src.services.novedades.novedades import en_pruebas
    from src.services.temas import rueda

    await _equipo(current_user, org_id, db_session)
    if not await en_pruebas(current_user.id, org_id, db_session):
        raise HTTPException(status_code=403, detail="Todavía está en pruebas")
    return await rueda.pagina(org_id, db_session)
