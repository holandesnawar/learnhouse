"""Las reuniones del equipo (`services/equipo/reuniones.py`). Todo pide ser del
equipo, menos lo del enlace del correo, que va firmado."""

from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.users import AnonymousUser, PublicUser
from src.security.auth import get_current_user
from src.services.equipo import reuniones as R
from src.services.equipo.equipo import EquipoError

router = APIRouter()


def _error(exc: EquipoError) -> HTTPException:
    return HTTPException(status_code=exc.status, detail=exc.mensaje)


async def _yo(current_user: Any, org_id: int, db: AsyncSession) -> bool:
    """Alguien del equipo, closers incluidos (o 403). Devuelve si es dirección."""
    from src.services.equipo.procesos import quien_soy

    if isinstance(current_user, AnonymousUser) or not getattr(current_user, "id", 0):
        raise HTTPException(status_code=401, detail="Entra en la escuela")
    yo = await quien_soy(current_user, org_id, db)
    if not yo["equipo"]:
        raise HTTPException(status_code=403, detail="Solo el equipo de la escuela")
    return yo["admin"]


class ReunionIn(BaseModel):
    titulo: Optional[str] = None
    notas: Optional[str] = None
    lugar: Optional[str] = None
    duracion: Optional[int] = None
    personas: Optional[list[int]] = None
    invitados: Optional[list[str]] = None
    #: Hora de Países Bajos: «2027-01-05T18:00».
    opciones: Optional[list[str]] = None


class Respuesta(BaseModel):
    votos: Optional[dict[str, str]] = None
    va: str = ""
    #: Otra hora, si ninguna le va: «2027-01-05T18:00».
    propone: str = ""


class RespuestaEnlace(Respuesta):
    r: str = ""


class Elegida(BaseModel):
    opcion: str


@router.get("/org/{org_id}", summary="Las reuniones que ve esta persona y a quién puede invitar.")
async def api_listar(org_id: int, current_user: PublicUser = Depends(get_current_user), db: AsyncSession = Depends(get_db_session)):
    from src.services.equipo.procesos import miembros

    admin = await _yo(current_user, org_id, db)
    return {
        **await R.listar(org_id, current_user.id, admin, db),
        "equipo": await miembros(org_id, db),
        "yo": {"id": current_user.id, "admin": admin},
    }


@router.post("/org/{org_id}", summary="Proponer una reunión, con una hora o con varias.")
async def api_crear(org_id: int, body: ReunionIn, current_user: PublicUser = Depends(get_current_user), db: AsyncSession = Depends(get_db_session)):
    admin = await _yo(current_user, org_id, db)
    try:
        return R.a_dict(await R.crear(org_id, body.model_dump(exclude_none=True), current_user, db), current_user.id, admin)
    except EquipoError as exc:
        raise _error(exc)


@router.put("/org/{org_id}/{r_id}", summary="Cambiar una reunión (quien la creó o la dirección).")
async def api_cambiar(org_id: int, r_id: int, body: ReunionIn, current_user: PublicUser = Depends(get_current_user), db: AsyncSession = Depends(get_db_session)):
    admin = await _yo(current_user, org_id, db)
    try:
        return R.a_dict(await R.cambiar(org_id, r_id, body.model_dump(exclude_none=True), current_user.id, admin, db), current_user.id, admin)
    except EquipoError as exc:
        raise _error(exc)


@router.post("/org/{org_id}/{r_id}/elegir", summary="Elegir la hora: queda confirmada y avisa a todos.")
async def api_elegir(org_id: int, r_id: int, body: Elegida, current_user: PublicUser = Depends(get_current_user), db: AsyncSession = Depends(get_db_session)):
    admin = await _yo(current_user, org_id, db)
    try:
        return R.a_dict(await R.confirmar(org_id, r_id, body.opcion, current_user.id, admin, db), current_user.id, admin)
    except EquipoError as exc:
        raise _error(exc)


@router.post("/org/{org_id}/{r_id}/recordar", summary="Otro correo a quien no ha contestado.")
async def api_recordar(org_id: int, r_id: int, current_user: PublicUser = Depends(get_current_user), db: AsyncSession = Depends(get_db_session)):
    admin = await _yo(current_user, org_id, db)
    try:
        return {"avisados": await R.recordar(org_id, r_id, current_user.id, admin, db)}
    except EquipoError as exc:
        raise _error(exc)


@router.put("/org/{org_id}/{r_id}/respuesta", summary="Contestar desde la escuela.")
async def api_contestar(org_id: int, r_id: int, body: Respuesta, current_user: PublicUser = Depends(get_current_user), db: AsyncSession = Depends(get_db_session)):
    admin = await _yo(current_user, org_id, db)
    try:
        return R.a_dict(await R.contestar(r_id, f"u{current_user.id}", body.votos, body.va, db, org_id, body.propone), current_user.id, admin)
    except EquipoError as exc:
        raise _error(exc)


@router.delete("/org/{org_id}/{r_id}", summary="Cancelar una reunión y avisar a todos.")
async def api_cancelar(org_id: int, r_id: int, current_user: PublicUser = Depends(get_current_user), db: AsyncSession = Depends(get_db_session)):
    admin = await _yo(current_user, org_id, db)
    try:
        await R.cancelar(org_id, r_id, current_user.id, admin, db)
    except EquipoError as exc:
        raise _error(exc)
    return {"ok": True}


# ── El enlace del correo (público, firmado) ──────────────────────────────────


@router.get("/enlace", summary="Lo que enseña el enlace del correo. Mirar no contesta.")
async def api_enlace(request: Request, r: str = "", db: AsyncSession = Depends(get_db_session)):
    from src.routers.contactos import _con_tope

    _con_tope(request, "reunion-ver", 200)
    return await R.ver_por_enlace(r[:600], db)


@router.post("/enlace", summary="Contestar desde el enlace del correo.")
async def api_enlace_contestar(request: Request, body: RespuestaEnlace, db: AsyncSession = Depends(get_db_session)):
    from src.routers.contactos import _con_tope

    _con_tope(request, "reunion-contestar", 60)
    try:
        return await R.contestar_por_enlace(body.r[:600], body.votos, body.va, db, body.propone)
    except EquipoError as exc:
        raise _error(exc)


@router.get("/enlace/reunion.ics", summary="El evento para el calendario.")
async def api_ics(request: Request, r: str = "", db: AsyncSession = Depends(get_db_session)):
    from src.routers.contactos import _con_tope

    _con_tope(request, "reunion-ics", 60)
    texto = await R.ics_por_enlace(r[:600], db)
    if not texto:
        raise HTTPException(status_code=404, detail="Esta reunión no tiene hora todavía")
    return Response(texto, media_type="text/calendar; charset=utf-8", headers={"Content-Disposition": 'attachment; filename="reunion.ics"'})
