"""
Lo nuevo al estilo Circle (04/12/2026, EN PRUEBAS): Novedades, Guardado y el
perfil. Todo lo que importa está en `services/novedades/novedades.py`.
"""

import logging
from typing import Literal, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, File, HTTPException, Request, UploadFile
from pydantic import BaseModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.novedades import Guardado, Novedad, NovedadLeida  # noqa: F401 — que create_all vea las tablas
from src.db.users import AnonymousUser, PublicUser
from src.security.auth import get_current_user, solo_mira
from src.services.novedades import novedades as N

router = APIRouter()
logger = logging.getLogger(__name__)


def _con_sesion(user) -> None:
    if isinstance(user, AnonymousUser) or not getattr(user, "id", None):
        raise HTTPException(status_code=401, detail="Tienes que entrar en la escuela")


async def _solo_admin(user, org_id: int, db: AsyncSession) -> None:
    _con_sesion(user)
    if not await N.es_admin(user.id, org_id, db):
        raise HTTPException(status_code=403, detail="Solo administradores")


async def _solo_lo_nuevo(user, org_id: int, db: AsyncSession) -> None:
    _con_sesion(user)
    if not await N.ve_lo_nuevo(user.id, org_id, db):
        raise HTTPException(status_code=403, detail="Esto aún está en pruebas")


def _nombre(user) -> str:
    return " ".join(x for x in [getattr(user, "first_name", ""), getattr(user, "last_name", "")] if x).strip() or getattr(user, "username", "")


class NovedadDatos(BaseModel):
    titulo: Optional[str] = None
    resumen: Optional[str] = None
    cuerpo: Optional[str] = None
    portada: Optional[str] = None
    para: Optional[Literal["pruebas", "todos"]] = None
    publicar: Optional[bool] = None


class Pruebas(BaseModel):
    pruebas: Optional[list[int]] = None
    # True = lo nuevo para toda la escuela (06/12/2026).
    todos: Optional[bool] = None


class GuardarDatos(BaseModel):
    tipo: str
    ref: str
    titulo: str = ""
    extracto: str = ""
    url: str = ""


class EstadoGuardados(BaseModel):
    tipo: str = "post"
    refs: list[str] = []


@router.get("/org/{org_id}/yo", summary="¿Veo lo nuevo? (estilo Circle, en pruebas)")
async def api_yo(request: Request, org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    if isinstance(current_user, AnonymousUser) or not getattr(current_user, "id", None):
        return {"ve": False, "admin": False, "pruebas": False}
    admin = await N.es_admin(current_user.id, org_id, db_session)
    return {
        "ve": admin or await N.ve_lo_nuevo(current_user.id, org_id, db_session),
        "admin": admin,
        # En la lista de pruebas (o administrador): lo que se prueba antes de
        # abrirlo a nadie más (el repaso diario, 20/12/2026).
        "pruebas": admin or await N.en_pruebas(current_user.id, org_id, db_session),
    }


@router.get("/org/{org_id}/ajuste", summary="Quién prueba lo nuevo (administradores).")
async def api_ajuste(request: Request, org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(current_user, org_id, db_session)
    from src.services.puntos.puntos import _personas

    a = await N.ajuste(org_id, db_session)
    personas = await _personas(org_id, a["pruebas"], db_session)
    return {
        **a,
        "personas": [
            {"user_id": u, "nombre": (personas.get(u) or {}).get("nombre", ""), "email": (personas.get(u) or {}).get("email", "")}
            for u in a["pruebas"]
        ],
    }


@router.put("/org/{org_id}/ajuste", summary="Quién prueba lo nuevo (administradores).")
async def api_guardar_ajuste(request: Request, org_id: int, datos: Pruebas, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(current_user, org_id, db_session)
    return await N.guardar_ajuste(org_id, datos.pruebas, db_session, todos=datos.todos)


@router.get("/org/{org_id}", summary="Las novedades que veo.")
async def api_listar(request: Request, org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    _con_sesion(current_user)
    return await N.listar(current_user.id, org_id, db_session)


@router.get("/org/{org_id}/una/{novedad_id}", summary="Una novedad (la da por leída).")
async def api_una(request: Request, org_id: int, novedad_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    _con_sesion(current_user)
    return await N.obtener(current_user.id, org_id, novedad_id, db_session, marcar=not solo_mira(request))


@router.post("/org/{org_id}/una", summary="Escribir una novedad (administradores).")
async def api_crear(request: Request, org_id: int, datos: NovedadDatos, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(current_user, org_id, db_session)
    return await N.crear(org_id, datos.model_dump(exclude_none=True), current_user.id, _nombre(current_user), db_session)


@router.put("/org/{org_id}/una/{novedad_id}", summary="Cambiar una novedad (administradores).")
async def api_cambiar(request: Request, org_id: int, novedad_id: int, datos: NovedadDatos, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(current_user, org_id, db_session)
    return await N.cambiar(org_id, novedad_id, datos.model_dump(exclude_none=True), db_session)


@router.delete("/org/{org_id}/una/{novedad_id}", summary="Borrar una novedad (administradores).")
async def api_borrar(request: Request, org_id: int, novedad_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(current_user, org_id, db_session)
    return await N.borrar(org_id, novedad_id, db_session)


class CorreoDatos(BaseModel):
    prueba: bool = True


@router.post("/org/{org_id}/una/{novedad_id}/correo", summary="Mandar una novedad por correo: prueba a mí o a todos los alumnos (administradores).")
async def api_correo(
    request: Request,
    org_id: int,
    novedad_id: int,
    datos: CorreoDatos,
    background_tasks: BackgroundTasks,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(current_user, org_id, db_session)
    r = await N.enviar_correo(org_id, novedad_id, datos.prueba, current_user, db_session)
    if r.get("prueba"):
        return r
    # A todos: en segundo plano (la misma vía que los avisos del panel).
    from src.services.notifications.broadcast import _send_many
    from src.services.orgs.orgs import get_org_email_texts

    textos = await get_org_email_texts(org_id, db_session)
    background_tasks.add_task(_send_many, "news", r["destinatarios"], r["datos"], textos)
    return {"ok": True, "prueba": False, "n": r["n"]}


@router.post("/org/{org_id}/imagen", summary="Subir una foto para una novedad (administradores).")
async def api_imagen(request: Request, org_id: int, file: UploadFile = File(...), current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(current_user, org_id, db_session)
    return await N.subir_imagen(org_id, file, db_session)


@router.get("/org/{org_id}/guardado", summary="Lo que he guardado.")
async def api_guardados(request: Request, org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_lo_nuevo(current_user, org_id, db_session)
    return {"guardados": await N.guardados(current_user.id, org_id, db_session)}


@router.post("/org/{org_id}/guardado", summary="Guardar o quitar de Guardado.")
async def api_alternar(request: Request, org_id: int, datos: GuardarDatos, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_lo_nuevo(current_user, org_id, db_session)
    return await N.alternar(current_user.id, org_id, datos.model_dump(), db_session)


@router.post("/org/{org_id}/guardado/estado", summary="¿Cuáles de estas tengo guardadas?")
async def api_estado(request: Request, org_id: int, datos: EstadoGuardados, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    _con_sesion(current_user)
    if not await N.ve_lo_nuevo(current_user.id, org_id, db_session):
        return {"guardados": []}
    return {"guardados": await N.estado_guardados(current_user.id, datos.tipo, datos.refs, db_session)}


@router.get("/org/{org_id}/perfil", summary="Mi perfil: actividad, publicaciones y comentarios.")
async def api_perfil(request: Request, org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_lo_nuevo(current_user, org_id, db_session)
    return await N.perfil(current_user.id, org_id, db_session)
