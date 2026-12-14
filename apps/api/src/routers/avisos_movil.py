"""
Avisos en el móvil (29/11/2026; abiertos a todos desde el 30/11/2026). Todo lo
que importa está en `services/avisos_movil/avisos_movil.py`.
"""

import logging
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.avisos_movil import AvisoMovil
from src.db.users import AnonymousUser, PublicUser
from src.security.auth import get_current_user
from src.services.avisos_movil import avisos_movil as AM

router = APIRouter()
logger = logging.getLogger(__name__)


def _firebase() -> bool:
    from src.services.avisos_movil import fcm

    return fcm.configurado()


def _con_sesion(user) -> None:
    if isinstance(user, AnonymousUser) or not getattr(user, "id", None):
        raise HTTPException(status_code=401, detail="Tienes que entrar en la escuela")


async def _solo_admin(user, org_id: int, db_session: AsyncSession) -> None:
    """Quien puede activarlos: los administradores y, cuando se abra
    (org_config `avisos_movil.para = "todos"`), todo el mundo."""
    _con_sesion(user)
    if not await AM.puede_activar(user.id, org_id, db_session):
        raise HTTPException(status_code=403, detail="Los avisos en el móvil no están abiertos en esta escuela")


class Suscripcion(BaseModel):
    endpoint: str
    p256dh: str
    auth: str
    dispositivo: str = ""


class SuscripcionApp(BaseModel):
    token: str
    plataforma: str = ""
    dispositivo: str = ""


class Quitar(BaseModel):
    endpoint: str


class Preferencias(BaseModel):
    apagados: list[str] = []


@router.get("/org/{org_id}", summary="La clave para suscribirse y los móviles de quien pregunta.")
async def api_estado(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    _con_sesion(current_user)
    # Quien aún no puede activarlos recibe solo eso (la pantalla no enseña nada).
    if not await AM.puede_activar(current_user.id, org_id, db_session):
        return {"puede": False}
    admin = await AM.es_admin(current_user.id, org_id, db_session)
    from src.security.rbac.constants import STUDENT_ROLE_ID
    from src.services.orgs.acceso import rol_en_la_escuela

    alumno = (await rol_en_la_escuela(current_user.id, org_id, db_session)) == STUDENT_ROLE_ID
    return {
        "puede": True,
        "admin": admin,
        # La ventana del Inicio «¿Te avisamos en el móvil?» es solo para alumnos.
        "alumno": alumno,
        "para": await AM.para_quien(org_id, db_session),
        "clave": AM.clave_publica(),
        "apagado": AM.apagado(),
        # La app de la escuela manda por Firebase: sin su clave en Railway, no
        # le llega nada (la pantalla lo dice).
        "firebase": _firebase(),
        "moviles": await AM.mios(current_user.id, db_session),
        "tipos": AM.tipos_para(admin, await AM.encendidos(org_id, db_session), equipo=await _es_equipo(current_user.id, org_id, db_session)),
        "apagados": sorted(await AM.apagados_de(current_user.id, db_session)),
    }


@router.put("/org/{org_id}/preferencias", summary="Los tipos de aviso que esta persona NO quiere.")
async def api_preferencias(
    request: Request,
    org_id: int,
    datos: Preferencias,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(current_user, org_id, db_session)
    return {"apagados": await AM.guardar_apagados(current_user.id, datos.apagados, db_session)}


@router.post("/org/{org_id}/suscribir", summary="Este móvil quiere recibir avisos.")
async def api_suscribir(
    request: Request,
    org_id: int,
    datos: Suscripcion,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(current_user, org_id, db_session)
    try:
        fila = await AM.suscribir(current_user.id, datos.endpoint, datos.p256dh, datos.auth, datos.dispositivo, db_session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"ok": True, "id": fila.id}


@router.post("/org/{org_id}/suscribir-app", summary="Este móvil, con la app de la escuela, quiere recibir avisos (Firebase).")
async def api_suscribir_app(
    request: Request,
    org_id: int,
    datos: SuscripcionApp,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(current_user, org_id, db_session)
    from src.services.avisos_movil import fcm

    try:
        fila = await AM.suscribir_app(current_user.id, datos.token, datos.plataforma, datos.dispositivo, db_session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"ok": True, "id": fila.id, "endpoint": fila.endpoint, "firebase": fcm.configurado()}


@router.post("/org/{org_id}/quitar", summary="Este móvil ya no quiere avisos.")
async def api_quitar(
    request: Request,
    org_id: int,
    datos: Quitar,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(current_user, org_id, db_session)
    return {"quitados": await AM.quitar(current_user.id, datos.endpoint, db_session)}


@router.post("/org/{org_id}/prueba", summary="Manda un aviso de prueba a los móviles de quien pregunta.")
async def api_prueba(
    request: Request,
    org_id: int,
    endpoint: Optional[str] = None,
    tipo: Optional[str] = None,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(current_user, org_id, db_session)
    consulta = select(AvisoMovil).where(AvisoMovil.user_id == current_user.id)
    if endpoint:
        consulta = consulta.where(AvisoMovil.endpoint == endpoint)
    filas = list((await db_session.execute(consulta)).scalars().all())
    if not filas:
        raise HTTPException(status_code=404, detail="Este móvil aún no tiene los avisos activados")
    # Con `tipo`, el aviso de ejemplo de ese tipo (para ver cómo le llegará a
    # un alumno); sin él, el de «los avisos funcionan». La prueba salta las
    # reglas (horario y tope): es para mirar.
    aviso = AM.ejemplo(tipo or "")
    if not tipo:
        aviso["url"] = "/dash" if await AM.es_admin(current_user.id, org_id, db_session) else "/"
    return await AM.mandar(filas, aviso, db_session)


class Encender(BaseModel):
    tipo: str
    encendido: bool


async def _de_admin(user, org_id: int, db_session: AsyncSession) -> None:
    _con_sesion(user)
    if not await AM.es_admin(user.id, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")


async def _escuela(org_id: int, db_session: AsyncSession) -> dict:
    from src.security.rbac.constants import STUDENT_ROLE_ID
    from src.services.orgs.acceso import rol_en_la_escuela

    encendidos = await AM.encendidos(org_id, db_session)
    con_movil = sorted({int(u) for u in (await db_session.execute(select(AvisoMovil.user_id))).scalars().all()})
    alumnos = 0
    for u in con_movil:
        if (await rol_en_la_escuela(u, org_id, db_session)) == STUDENT_ROLE_ID:
            alumnos += 1
    return {
        "alumnos_con_movil": alumnos,
        "tipos": [
            {
                "id": k,
                "nombre": v["nombre"],
                "descripcion": v["descripcion"],
                "encendido": k in encendidos,
                "de_serie": not v.get("apagado_de_serie"),
                "ejemplo": {"titulo": v["ejemplo"][0], "texto": v["ejemplo"][1]},
            }
            for k, v in AM.TIPOS.items()
            if v["para"] == "alumno"
        ],
    }


@router.get("/org/{org_id}/escuela", summary="Los avisos a los alumnos y cuáles tiene encendidos la escuela (administradores).")
async def api_escuela(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _de_admin(current_user, org_id, db_session)
    return await _escuela(org_id, db_session)


@router.put("/org/{org_id}/escuela", summary="Encender o apagar un aviso a los alumnos (administradores).")
async def api_escuela_guardar(
    request: Request,
    org_id: int,
    datos: Encender,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _de_admin(current_user, org_id, db_session)
    try:
        await AM.guardar_encendido(org_id, datos.tipo, datos.encendido, db_session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return await _escuela(org_id, db_session)


async def _es_equipo(user_id: int, org_id: int, db_session: AsyncSession) -> bool:
    """Equipo de clases (o con algún tablero compartido): ve el aviso de los Tableros."""
    try:
        from src.services.produccion import compartir as CO

        equipo, admin = await CO.roles(user_id, org_id, db_session)
        if equipo or admin:
            return True
        return bool(await CO.tableros_visibles(org_id, user_id, False, False, db_session))
    except Exception:  # noqa: BLE001
        await db_session.rollback()
        return False
