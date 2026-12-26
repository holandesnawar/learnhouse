"""
El Estudio (10/11/2026): la pizarra y el banco de ideas. La explicación
entera, en `src/services/estudio/estudio.py`.

Puerta: la de contactos (administradores y closer). El closer ve y escribe
solo en el área de ventas; se decide en el servicio.
"""

import mimetypes
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.users import PublicUser
from src.routers.contactos import _es_admin
from src.security.auth import get_current_user
from src.services.estudio import estudio as E
from src.services.estudio import planificador as P
from src.services.orgs.acceso import exigir_acceso

router = APIRouter()


def _error(exc: E.EstudioError) -> HTTPException:
    return HTTPException(status_code=exc.status, detail=exc.mensaje)


async def _puerta(request: Request, org_id: int, current_user, db_session: AsyncSession) -> bool:
    """Pasa quien entra al panel de ventas. Devuelve si es administrador."""
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return await _es_admin(current_user, org_id, db_session)


class ItemIn(BaseModel):
    tipo: Optional[str] = None
    area: Optional[str] = None
    titulo: Optional[str] = None
    texto: Optional[str] = None
    formato: Optional[str] = None
    objetivo: Optional[str] = None
    estado: Optional[str] = None
    fijada: Optional[bool] = None
    fecha: Optional[str] = None
    canales: Optional[dict] = None
    # Del Planificador (solo administradores).
    hora: Optional[str] = None
    campana_id: Optional[int] = None
    listo: Optional[bool] = None
    responsable: Optional[str] = None
    enlaces: Optional[list[dict]] = None


class VariasIn(BaseModel):
    texto: str = ""
    area: Optional[str] = None
    formato: Optional[str] = None
    objetivo: Optional[str] = None


@router.get("/org/{org_id}", summary="El Estudio: las notas de la pizarra y las ideas de contenido.")
async def api_estudio(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _puerta(request, org_id, current_user, db_session)
    return {"items": await E.listar(org_id, admin, db_session), "admin": admin, "yo": current_user.id, **E.catalogo(admin)}


@router.post("/org/{org_id}/items", summary="Apuntar una nota o una idea.")
async def api_crear(
    request: Request,
    org_id: int,
    body: ItemIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _puerta(request, org_id, current_user, db_session)
    try:
        return await E.crear(org_id, body.model_dump(exclude_none=True), current_user, admin, db_session)
    except E.EstudioError as exc:
        raise _error(exc)


@router.post("/org/{org_id}/items/varias", summary="Pegar varias ideas de golpe, una por línea.")
async def api_varias(
    request: Request,
    org_id: int,
    body: VariasIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _puerta(request, org_id, current_user, db_session)
    try:
        datos = body.model_dump(exclude_none=True)
        texto = datos.pop("texto", "")
        return {"items": await E.crear_varias(org_id, texto, datos, current_user, admin, db_session)}
    except E.EstudioError as exc:
        raise _error(exc)


@router.put("/org/{org_id}/items/{item_id}", summary="Cambiar una nota o una idea (también marcar dónde se publicó).")
async def api_cambiar(
    request: Request,
    org_id: int,
    item_id: int,
    body: ItemIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _puerta(request, org_id, current_user, db_session)
    try:
        return await E.cambiar(org_id, item_id, body.model_dump(exclude_none=True), current_user.id, admin, db_session)
    except E.EstudioError as exc:
        raise _error(exc)


@router.delete("/org/{org_id}/items/{item_id}", summary="Borrar una nota o una idea.")
async def api_borrar(
    request: Request,
    org_id: int,
    item_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _puerta(request, org_id, current_user, db_session)
    try:
        await E.borrar(org_id, item_id, current_user.id, admin, db_session)
    except E.EstudioError as exc:
        raise _error(exc)
    return {"ok": True}


# ── El Planificador (25/12/2026): el calendario de campañas y contenido. Solo
#    administradores. Ver `src/services/estudio/planificador.py`. ─────────────


async def _solo_admin(request: Request, org_id: int, current_user, db_session: AsyncSession) -> None:
    if not await _puerta(request, org_id, current_user, db_session):
        raise HTTPException(status_code=403, detail="Solo los administradores")


class PlantillaIn(BaseModel):
    campana_id: int = 0
    plantilla: str = ""
    # Para unas semanas normales: desde qué lunes y cuántas.
    lunes: str = ""
    semanas: int = 1


class RepetirIn(BaseModel):
    de: int
    a: int


class MoverIn(BaseModel):
    dias: int


@router.get("/org/{org_id}/plan", summary="El Planificador: piezas, campañas, diario, clases y temas.")
async def api_plan(request: Request, org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(request, org_id, current_user, db_session)
    return await P.calendario(org_id, db_session)


@router.post("/org/{org_id}/plan/plantilla", summary="Poner en el calendario el esqueleto de una campaña o de unas semanas normales.")
async def api_plantilla(request: Request, org_id: int, body: PlantillaIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(request, org_id, current_user, db_session)
    try:
        if body.plantilla == "semanas":
            piezas = await P.semanas_normales(org_id, body.lunes, body.semanas, current_user, db_session)
        else:
            piezas = await P.con_plantilla(org_id, body.campana_id, body.plantilla, current_user, db_session)
    except E.EstudioError as exc:
        raise _error(exc)
    return {"creadas": len(piezas)}


@router.post("/org/{org_id}/plan/repetir", summary="Copiar las piezas de una campaña a otra, con los días corridos.")
async def api_repetir(request: Request, org_id: int, body: RepetirIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(request, org_id, current_user, db_session)
    try:
        return {"creadas": len(await P.repetir(org_id, body.de, body.a, current_user, db_session))}
    except E.EstudioError as exc:
        raise _error(exc)


@router.post("/org/{org_id}/plan/campana/{campana_id}/mover", summary="Correr los días de lo que falta por publicar de una campaña.")
async def api_mover(request: Request, org_id: int, campana_id: int, body: MoverIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(request, org_id, current_user, db_session)
    try:
        return {"movidas": await P.mover_campana(org_id, campana_id, body.dias, db_session)}
    except E.EstudioError as exc:
        raise _error(exc)


@router.post("/org/{org_id}/items/{item_id}/archivos", summary="Subir el material de una pieza (50 MB como mucho).")
async def api_subir(request: Request, org_id: int, item_id: int, archivo: UploadFile = File(...), current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(request, org_id, current_user, db_session)
    datos = await archivo.read(P.MAX_ARCHIVO_BYTES + 1)
    try:
        return await P.subir(org_id, item_id, archivo.filename or "", datos, current_user, db_session)
    except E.EstudioError as exc:
        raise _error(exc)


@router.get("/org/{org_id}/items/{item_id}/archivos/{archivo_id}", summary="Bajar un archivo de una pieza.")
async def api_bajar(request: Request, org_id: int, item_id: int, archivo_id: str, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(request, org_id, current_user, db_session)
    try:
        r = await P.archivo(org_id, item_id, archivo_id, db_session)
    except E.EstudioError as exc:
        raise _error(exc)
    if r is None:
        raise HTTPException(status_code=404, detail="Ese archivo no está")
    ruta, nombre = r
    return FileResponse(
        path=str(ruta),
        media_type=mimetypes.guess_type(nombre)[0] or "application/octet-stream",
        filename=nombre,
        headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"},
    )


@router.delete("/org/{org_id}/items/{item_id}/archivos/{archivo_id}", summary="Quitar un archivo de una pieza.")
async def api_quitar_archivo(request: Request, org_id: int, item_id: int, archivo_id: str, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(request, org_id, current_user, db_session)
    try:
        return await P.quitar_archivo(org_id, item_id, archivo_id, db_session)
    except E.EstudioError as exc:
        raise _error(exc)
