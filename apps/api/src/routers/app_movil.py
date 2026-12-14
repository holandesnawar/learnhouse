"""La app de la escuela (14/12/2026). Todo en `services/app_movil/app_movil.py`."""

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.users import AnonymousUser, PublicUser
from src.security.auth import get_current_user
from src.services.app_movil import app_movil as APP

router = APIRouter()


class Borrar(BaseModel):
    contrasena: str


@router.post("/borrar-cuenta", summary="El alumno borra su propia cuenta desde la app.")
async def api_borrar_cuenta(
    request: Request,
    datos: Borrar,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    if isinstance(current_user, AnonymousUser) or not getattr(current_user, "id", None):
        raise HTTPException(status_code=401, detail="Tienes que entrar en la escuela")
    return await APP.borrar_mi_cuenta(request, current_user, datos.contrasena, db_session)


@router.get("/apple-app-site-association", include_in_schema=False)
async def api_aasa():
    datos = APP.apple_app_site_association()
    if datos is None:
        raise HTTPException(status_code=404, detail="Sin configurar")
    return JSONResponse(datos, headers={"Cache-Control": "public, max-age=3600"})


@router.get("/assetlinks.json", include_in_schema=False)
async def api_assetlinks():
    datos = APP.assetlinks()
    if datos is None:
        raise HTTPException(status_code=404, detail="Sin configurar")
    return JSONResponse(datos, headers={"Cache-Control": "public, max-age=3600"})
