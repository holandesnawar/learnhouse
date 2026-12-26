"""
El tablón de consultas visto desde el panel de la escuela.

Quién puede hacer qué, y por qué:

· **Leer el tablón y responder** — el equipo: administradores, moderadores y
  **profes**. Un profe entra al panel y atiende alumnos (mensajes, comunidad,
  fichas); contestar una consulta es exactamente lo mismo, así que va con el
  mismo grupo de roles que ya decide quién ve la bandeja del equipo
  (`STAFF_ROLE_IDS`). Antes esto no se podía: la pantalla de responder vivía
  fuera, con su propia contraseña.

· **Borrar cualquier consulta** — solo administradores y moderadores, con el
  mismo permiso que mandar un aviso o ver las estadísticas. Borrar lo que ha
  escrito otra persona es moderación, no atención, y el rol de profe deja
  fuera a propósito los permisos sobre la organización.

· **Ver el tablón, preguntar, y cambiar o borrar lo suyo** — cualquiera de la
  escuela, con su cuenta (`/tablon`, services/consultas/tablon.py).
"""

import logging

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.organizations import Organization
from src.db.user_organizations import UserOrganization
from src.db.users import AnonymousUser, PublicUser
from src.security.auth import get_current_user
from src.security.rbac.constants import STAFF_ROLE_IDS
from src.security.superadmin import is_user_superadmin
from src.services.consultas.admin import (
    avisar_consulta_nueva,
    ultima_respondida,
    answer_consulta,
    delete_consulta,
    list_consultas,
)
from src.services.orgs.orgs import rbac_check

logger = logging.getLogger(__name__)

router = APIRouter()


class RespuestaBody(BaseModel):
    respuesta: str = Field(..., min_length=1, max_length=20000)


async def _org_or_404(org_id: int, db_session: AsyncSession) -> Organization:
    org = (
        await db_session.execute(select(Organization).where(Organization.id == org_id))
    ).scalars().first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    return org


async def _staff_or_403(
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> None:
    """El equipo de la escuela: administrador, moderador o profe."""
    await _org_or_404(org_id, db_session)

    # El router se monta con `require_authenticated_user`, así que aquí ya solo
    # llegan sesiones de verdad. Se comprueba igualmente: el `id` de un token de
    # API es el del TOKEN, y buscar una membresía con él acabaría mirando la de
    # otra persona con ese mismo número. Si algún día se cambia el montaje, esto
    # se cae del lado seguro.
    if not isinstance(current_user, PublicUser):
        raise HTTPException(status_code=401, detail="Tienes que iniciar sesión")

    user_id = getattr(current_user, "id", None)
    if not user_id:
        raise HTTPException(status_code=401, detail="Tienes que iniciar sesión")

    if await is_user_superadmin(user_id, db_session):
        return

    membership = (
        await db_session.execute(
            select(UserOrganization).where(
                UserOrganization.user_id == user_id,
                UserOrganization.org_id == org_id,
            )
        )
    ).scalars().first()

    if not membership or membership.role_id not in STAFF_ROLE_IDS:
        raise HTTPException(
            status_code=403,
            detail="Solo el equipo de la escuela puede atender las consultas",
        )


async def _admin_or_403(
    request: Request,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> None:
    org = await _org_or_404(org_id, db_session)
    # Mismo permiso que mandar un aviso o ver las estadísticas.
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)


@router.get(
    "/org/{org_id}",
    summary="El tablón de consultas para el panel. Equipo de la escuela.",
)
async def api_list_consultas(
    org_id: int,
    status: str | None = Query(
        default=None,
        description="'pending', 'resolved' o nada para traerlas todas.",
    ),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _staff_or_403(org_id, current_user, db_session)
    return await list_consultas(status)


@router.put(
    "/org/{org_id}/{consulta_id}/respuesta",
    summary="Responde una consulta y la da por resuelta. Equipo de la escuela.",
)
async def api_answer_consulta(
    org_id: int,
    consulta_id: str,
    body: RespuestaBody,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _staff_or_403(org_id, current_user, db_session)
    # Queda apuntado quién contestó, que es lo que enseñaba la pantalla vieja.
    quien = getattr(current_user, "email", "") or getattr(current_user, "username", "")
    return await answer_consulta(consulta_id, body.respuesta, quien)


@router.delete(
    "/org/{org_id}/{consulta_id}",
    summary="Borra cualquier consulta del tablón. Solo administradores.",
)
async def api_delete_consulta(
    request: Request,
    org_id: int,
    consulta_id: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_or_403(request, org_id, current_user, db_session)
    hecho = await delete_consulta(consulta_id)
    from src.services.consultas.tablon import borrar_conversacion

    await borrar_conversacion(consulta_id, db_session)
    return hecho


async def _de_la_escuela_or_403(org_id: int, current_user, db_session: AsyncSession) -> None:
    """Cualquiera con sesión y sitio en la escuela (alumno incluido)."""
    await _org_or_404(org_id, db_session)
    if not isinstance(current_user, PublicUser) or not getattr(current_user, "id", None):
        raise HTTPException(status_code=401, detail="Tienes que iniciar sesión")
    if await is_user_superadmin(current_user.id, db_session):
        return
    m = (
        await db_session.execute(
            select(UserOrganization).where(UserOrganization.user_id == current_user.id, UserOrganization.org_id == org_id)
        )
    ).scalars().first()
    if not m:
        raise HTTPException(status_code=403, detail="No eres de esta escuela")


class ConsultaBody(BaseModel):
    titulo: str = Field(default="", max_length=400)
    texto: str = Field(default="", max_length=20000)
    categoria: str = Field(default="", max_length=40)


async def _puede_escribir_or_403(org_id: int, current_user, db_session: AsyncSession) -> None:
    await _de_la_escuela_or_403(org_id, current_user, db_session)
    from src.services.equipo.auditores import solo_mira

    if await solo_mira(current_user.id, org_id, db_session):
        raise HTTPException(status_code=403, detail="Esta cuenta solo puede mirar")


@router.get("/org/{org_id}/tablon", summary="El tablón que ven los alumnos: sin correos y con las suyas marcadas.")
async def api_tablon(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _de_la_escuela_or_403(org_id, current_user, db_session)
    from src.services.consultas.tablon import tablon
    from src.services.moderacion.moderacion import correos_bloqueados

    return {"consultas": await tablon(current_user.email, await correos_bloqueados(current_user.id, db_session))}


@router.post("/org/{org_id}/tablon", summary="Publica una consulta con la cuenta de quien pregunta.")
async def api_crear_consulta(
    org_id: int,
    body: ConsultaBody,
    segundo_plano: BackgroundTasks,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _puede_escribir_or_403(org_id, current_user, db_session)
    from src.services.consultas.tablon import crear
    from src.services.contactos.llamadas import emails_de_administradores

    nueva = await crear(current_user, body.titulo, body.texto, body.categoria)
    # Quien pregunta no espera a los correos del equipo.
    try:
        segundo_plano.add_task(avisar_consulta_nueva, str(nueva["id"]), await emails_de_administradores(db_session))
    except Exception:  # noqa: BLE001
        logger.exception("Consultas: no se pudo preparar el aviso de una consulta nueva")
    return nueva


@router.put("/org/{org_id}/tablon/{consulta_id}", summary="Cambia una consulta suya que aún no tiene respuesta.")
async def api_editar_consulta(
    org_id: int,
    consulta_id: str,
    body: ConsultaBody,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _puede_escribir_or_403(org_id, current_user, db_session)
    from src.services.consultas.tablon import editar

    return await editar(consulta_id, current_user.email, body.titulo, body.texto, body.categoria)


@router.delete("/org/{org_id}/tablon/{consulta_id}", summary="Borra una consulta suya que aún no tiene respuesta.")
async def api_borrar_consulta_mia(
    org_id: int,
    consulta_id: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _puede_escribir_or_403(org_id, current_user, db_session)
    from src.services.consultas.tablon import borrar

    return await borrar(consulta_id, current_user.email, db_session)


@router.post(
    "/org/{org_id}/nueva/{consulta_id}",
    summary="El navegador avisa de una consulta recién creada: correo a los administradores (una vez).",
)
async def api_consulta_nueva(
    org_id: int,
    consulta_id: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _de_la_escuela_or_403(org_id, current_user, db_session)
    from src.services.contactos.llamadas import emails_de_administradores

    destinos = await emails_de_administradores(db_session)
    return await avisar_consulta_nueva(consulta_id, destinos)


@router.get(
    "/org/{org_id}/ultima-respondida",
    summary="La última consulta respondida, si es de esta semana (para el Inicio).",
)
async def api_ultima_respondida(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _de_la_escuela_or_403(org_id, current_user, db_session)
    from src.services.moderacion.moderacion import correos_bloqueados

    try:
        return {"consulta": await ultima_respondida(await correos_bloqueados(current_user.id, db_session))}
    except HTTPException:
        return {"consulta": None}


# ── La conversación de cada consulta (14/12/2026, services/consultas/hilo.py) ──


class HiloBody(BaseModel):
    texto: str = Field(..., min_length=1, max_length=8000)


async def _es_del_equipo(org_id: int, current_user, db_session: AsyncSession) -> bool:
    try:
        await _staff_or_403(org_id, current_user, db_session)
        return True
    except HTTPException:
        return False


@router.get(
    "/org/{org_id}/hilos",
    summary="Qué consultas tienen conversación y si esperan al equipo. Equipo de la escuela.",
)
async def api_hilos(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _staff_or_403(org_id, current_user, db_session)
    from src.services.consultas.hilo import resumenes

    return {"hilos": await resumenes(org_id, db_session)}


@router.get(
    "/org/{org_id}/{consulta_id}/hilo",
    summary="La conversación de una consulta, y si quien mira puede contestar.",
)
async def api_hilo(
    org_id: int,
    consulta_id: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _de_la_escuela_or_403(org_id, current_user, db_session)
    from src.services.consultas.admin import una_consulta
    from src.services.consultas.hilo import es_autor, hilo

    equipo = await _es_del_equipo(org_id, current_user, db_session)
    puedo = equipo
    if not puedo:
        try:
            puedo = es_autor(await una_consulta(consulta_id), getattr(current_user, "email", ""))
        except HTTPException:
            puedo = False
    return {"mensajes": await hilo(org_id, consulta_id, db_session), "puedo_escribir": puedo, "equipo": equipo}


@router.post(
    "/org/{org_id}/{consulta_id}/hilo",
    summary="Escribe en la conversación de una consulta: el equipo o quien la hizo.",
)
async def api_escribir_hilo(
    org_id: int,
    consulta_id: str,
    body: HiloBody,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _puede_escribir_or_403(org_id, current_user, db_session)
    from src.services.consultas.hilo import escribir

    equipo = await _es_del_equipo(org_id, current_user, db_session)
    return await escribir(org_id, consulta_id, current_user, equipo, body.texto, db_session)
