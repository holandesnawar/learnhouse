"""
Salas en directo dentro de la escuela (Daily). La explicación entera está en
`src/services/salas/salas.py`.

- Ver la sala y entrar: quien puede ver el curso (la misma comprobación que la
  página del curso). El equipo entra como anfitrión.
- Encenderla, apagarla, grabar, el recuadro y bajar grabaciones: el equipo
  (administradores, moderadores y profes, desde el 02/11/2026). La etiqueta
  («Groep rood») solo los administradores.
"""

from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Request, Response, UploadFile
from pydantic import BaseModel
from sqlmodel import or_, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.courses.courses import Course
from src.db.users import AnonymousUser, PublicUser
from src.security.auth import get_current_user
from src.security.rbac.resource_access import check_resource_access
from src.security.rbac.types import AccessAction, AccessContext
from src.security.superadmin import is_user_superadmin
from src.services.courses.locks import is_org_admin, is_org_staff
from src.services.salas import salas
from src.services.salas import hoja_comun
from src.services.salas import presencia as _presencia  # noqa: F401  (registra la tabla sala_presencia)

router = APIRouter()


async def _curso(request: Request, course_uuid: str, current_user, db_session: AsyncSession) -> Course:
    """El curso, si esta persona puede verlo (si no, 401/403/404)."""
    # Sin sesión no se entra nunca, aunque el curso sea público: la entrada
    # lleva el nombre de quien entra y la sala es solo para alumnos.
    if isinstance(current_user, AnonymousUser) or not getattr(current_user, "id", 0):
        raise HTTPException(status_code=401, detail="Entra en la escuela para usar la sala")
    limpio = salas.uuid_curso(course_uuid)
    curso = (
        await db_session.execute(
            select(Course).where(or_(Course.course_uuid == f"course_{limpio}", Course.course_uuid == limpio))
        )
    ).scalars().first()
    if not curso:
        raise HTTPException(status_code=404, detail="No existe ese curso")
    decision = await check_resource_access(
        request, db_session, current_user, curso.course_uuid, AccessAction.READ,
        context=AccessContext.DASHBOARD, raise_on_deny=False,
    )
    if not decision.allowed:
        # La regla de los plazos sin pagar (pausa.py): en pausa no se entra
        # tampoco como invitado de la clase del otro grupo.
        from src.services.panel.pausa_formacion import MOTIVO as MOTIVO_PAUSA_FORMACION
        from src.services.payments.pausa import MOTIVO

        if decision.reason in (MOTIVO, MOTIVO_PAUSA_FORMACION):
            raise HTTPException(status_code=403, detail=decision.reason)
        # Una semana en la clase del otro grupo (08/11/2026,
        # services/tareas/cambio_semana.py): ese día puede entrar en su sala.
        from src.services.panel.tandas import hoy_nl
        from src.services.tareas.cambio_semana import invitado_hoy

        if await invitado_hoy(curso.course_uuid, current_user.id, hoy_nl(), db_session):
            return curso
        raise HTTPException(status_code=403, detail="No tienes acceso a este curso")
    return curso


async def _roles(
    current_user, org_id: int, db_session: AsyncSession, course_uuid: str | None = None
) -> tuple[bool, bool]:
    """(es del equipo, es administrador).

    Con `course_uuid`, es «del equipo EN ESA CLASE»: un monitor solo lo es en
    su Spreekclub. En la Masterclass y en la formación mira como un alumno
    (22/11/2026, `services/equipo/monitores.py`): no es anfitrión de la sala
    ni ve los botones del equipo."""
    superadmin = await is_user_superadmin(current_user.id, db_session)
    admin = superadmin or await is_org_admin(current_user.id, org_id, db_session)
    equipo = admin or await is_org_staff(current_user.id, org_id, db_session)
    if equipo and not admin and course_uuid:
        from src.services.equipo.monitores import fuera_de_sus_clases

        if await fuera_de_sus_clases(current_user.id, org_id, course_uuid, db_session):
            equipo = False
    return equipo, admin


def _error(exc: salas.SalaError) -> HTTPException:
    return HTTPException(status_code=exc.status if 400 <= exc.status < 600 else 502, detail=exc.mensaje)


@router.get("/course/{course_uuid}", summary="La sala de un curso: si está abierta y quién hay dentro.")
async def api_sala(
    request: Request,
    course_uuid: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    curso = await _curso(request, course_uuid, current_user, db_session)
    equipo, admin = await _roles(current_user, curso.org_id, db_session, curso.course_uuid)
    ajustes = await salas.config_de(curso.org_id, curso.course_uuid, db_session)
    con_clave = bool(salas.clave_api())
    course_uuid_, nombre = curso.course_uuid, curso.name
    # La conexión a la base de datos se devuelve ANTES de preguntar a Daily
    # (23/11/2026): si Daily tarda, que no se queden las conexiones ocupadas
    # esperando y el resto de la escuela en cola.
    await db_session.close()
    dentro = await salas.presentes(course_uuid_) if ajustes["activo"] and con_clave else []
    return {
        **ajustes,
        "curso": nombre,
        "con_clave": con_clave,
        "presentes": dentro,
        "equipo": equipo,
        "admin": admin,
    }


@router.post("/course/{course_uuid}/presencia", summary="«Sigo dentro de la llamada»: la sala lo avisa cada minuto (19/11/2026).")
async def api_presencia(
    request: Request,
    course_uuid: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    """Suma el rato que lleva dentro de la sala hoy. Con esto la escuela sabe
    quién fue a la clase y quién la dio sin depender de Daily
    (`services/salas/presencia.py`)."""
    from src.services.panel.tandas import hoy_nl
    from src.services.salas import presencia

    curso = await _curso(request, course_uuid, current_user, db_session)
    equipo, admin = await _roles(current_user, curso.org_id, db_session, curso.course_uuid)
    if isinstance(current_user, AnonymousUser):
        return {"ok": False, "segundos": 0}
    if not equipo:
        # Solo cuentan los alumnos (un closer que entra a mirar no «fue a clase»).
        from src.services.orgs.acceso import rol_en_la_escuela

        if await rol_en_la_escuela(current_user.id, curso.org_id, db_session) != 4:
            return {"ok": False, "segundos": 0}
    rol = 1 if admin else (5 if equipo else 4)
    seg = await presencia.apuntar(curso.org_id, curso.course_uuid, current_user, equipo, rol, hoy_nl(), db_session)
    return {"ok": True, "segundos": seg}


@router.post("/course/{course_uuid}/entrar", summary="La entrada a la sala, con el nombre de quien entra.")
async def api_entrar(
    request: Request,
    course_uuid: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    curso = await _curso(request, course_uuid, current_user, db_session)
    equipo, _ = await _roles(current_user, curso.org_id, db_session, curso.course_uuid)
    ajustes = await salas.config_de(curso.org_id, curso.course_uuid, db_session)
    if not ajustes["activo"]:
        raise HTTPException(status_code=409, detail="La sala de este curso no está abierta")
    course_uuid_, nombre = curso.course_uuid, curso.name
    await db_session.close()  # ver api_sala: no esperar a Daily con la conexión ocupada
    try:
        datos = await salas.entrar(course_uuid_, current_user, equipo, ajustes["grabar"])
    except salas.SalaError as exc:
        raise _error(exc) from exc
    # `grabar` es siempre verdad desde el 02/11: cualquiera que entra arranca
    # la grabación, sin botón ni aviso en la sala.
    return {**datos, "curso": nombre, "grabar": ajustes["grabar"]}


@router.post(
    "/course/{course_uuid}/pizarra",
    summary="La entrada de la pizarra del profe: un participante más que solo comparte la pizarra (equipo).",
)
async def api_pizarra(
    request: Request,
    course_uuid: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    curso = await _curso(request, course_uuid, current_user, db_session)
    equipo, _ = await _roles(current_user, curso.org_id, db_session, curso.course_uuid)
    if not equipo:
        raise HTTPException(status_code=403, detail="Solo el equipo de la escuela")
    ajustes = await salas.config_de(curso.org_id, curso.course_uuid, db_session)
    if not ajustes["activo"]:
        raise HTTPException(status_code=409, detail="La sala de este curso no está abierta")
    try:
        return await salas.entrar_pizarra(curso.course_uuid, current_user)
    except salas.SalaError as exc:
        raise _error(exc) from exc


class SalaIn(BaseModel):
    activo: Optional[bool] = None
    # Ya no se usa (se graba siempre, 02/11/2026); se acepta para no romper
    # una pestaña abierta con la pantalla vieja.
    grabar: Optional[bool] = None
    # Si la página enseña las clases grabadas (27/10).
    grabadas: Optional[bool] = None
    # Una etiqueta que solo ven los administradores («Groep rood»), para
    # distinguir dos copias de la misma clase (29/10). Vacía = sin etiqueta.
    etiqueta: Optional[str] = None
    # «Mira también» en el lateral: las grabaciones de la otra clase con el
    # mismo nombre (06/11/2026). Sin guardar, sí.
    mira_tambien: Optional[bool] = None


# ── «Enseñar a todas las salas» (01/12/2026, services/salas/hoja_comun.py) ──


async def _puede_ver_hoja(request: Request, course_uuid: str, current_user, db_session: AsyncSession) -> None:
    """El permiso de ver el curso, recordado 10 min: los alumnos preguntan cada
    5 s y no hace falta mirar la base de datos cada vez."""
    if isinstance(current_user, AnonymousUser) or not getattr(current_user, "id", 0):
        raise HTTPException(status_code=401, detail="Entra en la escuela")
    if hoja_comun.puede_ver(current_user.id, course_uuid):
        return
    await _curso(request, course_uuid, current_user, db_session)
    hoja_comun.recordar_permiso(current_user.id, course_uuid)


@router.post("/course/{course_uuid}/hoja-comun", summary="El profe enseña la página de la pizarra en todas las salas (equipo).")
async def api_hoja_comun_poner(
    request: Request,
    course_uuid: str,
    file: Optional[UploadFile] = File(None),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    curso = await _curso(request, course_uuid, current_user, db_session)
    equipo, _ = await _roles(current_user, curso.org_id, db_session, curso.course_uuid)
    if not equipo:
        raise HTTPException(status_code=403, detail="Solo el equipo de la escuela")
    if file is None:
        return hoja_comun.sigo_aqui(curso.course_uuid)
    datos = await file.read(hoja_comun.MAX_BYTES + 1)
    if len(datos) > hoja_comun.MAX_BYTES:
        raise HTTPException(status_code=413, detail="La página pesa demasiado")
    from src.services.communities.attachments import tipo_de_foto

    ext = tipo_de_foto(datos)
    if ext not in ("jpg", "png", "webp"):
        raise HTTPException(status_code=400, detail="Tiene que ser una imagen")
    tipo = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}[ext]
    por = (getattr(current_user, "first_name", "") or getattr(current_user, "username", "") or "").strip()
    return hoja_comun.poner(curso.course_uuid, datos, tipo, por)


@router.delete("/course/{course_uuid}/hoja-comun", summary="Dejar de enseñar la pizarra en todas las salas (equipo).")
async def api_hoja_comun_quitar(
    request: Request,
    course_uuid: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    curso = await _curso(request, course_uuid, current_user, db_session)
    equipo, _ = await _roles(current_user, curso.org_id, db_session, curso.course_uuid)
    if not equipo:
        raise HTTPException(status_code=403, detail="Solo el equipo de la escuela")
    hoja_comun.quitar(curso.course_uuid)
    return {"activo": False, "version": 0, "por": ""}


@router.get("/course/{course_uuid}/hoja-comun", summary="¿Hay una hoja del profe para todas las salas? (cada 5 s)")
async def api_hoja_comun_estado(
    request: Request,
    course_uuid: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _puede_ver_hoja(request, course_uuid, current_user, db_session)
    return hoja_comun.estado(course_uuid)


@router.get("/course/{course_uuid}/hoja-comun/{version}", summary="La foto de la hoja del profe.")
async def api_hoja_comun_foto(
    request: Request,
    course_uuid: str,
    version: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _puede_ver_hoja(request, course_uuid, current_user, db_session)
    f = hoja_comun.foto(course_uuid)
    if not f:
        raise HTTPException(status_code=404, detail="El profe ya no la está enseñando")
    datos, tipo, v = f
    # La versión va en la dirección: la de la memoria puede ser más nueva, y
    # entonces se manda esa (el navegador la pinta igual).
    return Response(content=datos, media_type=tipo, headers={"Cache-Control": "private, max-age=120", "X-Version": str(v)})


@router.put("/course/{course_uuid}", summary="Encender o apagar la sala de un curso y si se graba (equipo; la etiqueta, administradores).")
async def api_guardar(
    request: Request,
    course_uuid: str,
    body: SalaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    curso = await _curso(request, course_uuid, current_user, db_session)
    equipo, admin = await _roles(current_user, curso.org_id, db_session, curso.course_uuid)
    if not equipo:
        raise HTTPException(status_code=403, detail="Solo el equipo de la escuela")
    if body.etiqueta is not None and not admin:
        raise HTTPException(status_code=403, detail="La etiqueta solo la cambia un administrador")
    # La formación no es una clase en directo (16/11/2026): encenderle una sala
    # la convertiría en una (y el equipo podría cambiar su contenido).
    from src.services.courses.avance_modulos import FORMACION_UUID

    if not admin and salas.uuid_curso(curso.course_uuid) == FORMACION_UUID:
        raise HTTPException(status_code=403, detail="La formación no tiene sala: solo un administrador puede cambiar eso")
    try:
        return await salas.guardar_config(
            curso.org_id, curso.course_uuid, body.activo, body.grabar, db_session, grabadas=body.grabadas,
            etiqueta=body.etiqueta, mira_tambien=body.mira_tambien,
        )
    except salas.SalaError as exc:
        raise _error(exc) from exc


class RecuadroIn(BaseModel):
    subtitle: Optional[str] = ""
    live_url: Optional[str] = ""
    next_day: Optional[str] = ""
    next_weekday: Optional[str] = ""
    next_date: Optional[str] = ""
    schedule: Optional[str] = ""
    teacher: Optional[str] = ""
    duration: Optional[str] = ""


@router.put(
    "/course/{course_uuid}/recuadro",
    summary="El recuadro de una clase en directo: día, hora, profe… (equipo).",
)
async def api_recuadro(
    request: Request,
    course_uuid: str,
    body: RecuadroIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    curso = await _curso(request, course_uuid, current_user, db_session)
    equipo, _ = await _roles(current_user, curso.org_id, db_session, curso.course_uuid)
    if not equipo:
        raise HTTPException(status_code=403, detail="Solo el equipo de la escuela")
    try:
        return await salas.guardar_recuadro(curso.org_id, curso.course_uuid, body.model_dump(), db_session)
    except salas.SalaError as exc:
        raise _error(exc) from exc


@router.get("/course/{course_uuid}/grabaciones", summary="Las grabaciones de la sala (equipo).")
async def api_grabaciones(
    request: Request,
    course_uuid: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    curso = await _curso(request, course_uuid, current_user, db_session)
    equipo, _ = await _roles(current_user, curso.org_id, db_session, curso.course_uuid)
    if not equipo:
        raise HTTPException(status_code=403, detail="Solo el equipo de la escuela")
    try:
        return {"grabaciones": await salas.grabaciones(curso.course_uuid)}
    except salas.SalaError as exc:
        raise _error(exc) from exc


@router.get(
    "/course/{course_uuid}/grabaciones/{grabacion_id}/descarga",
    summary="Enlace para bajar una grabación (equipo; caduca al rato).",
)
async def api_descarga(
    request: Request,
    course_uuid: str,
    grabacion_id: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    curso = await _curso(request, course_uuid, current_user, db_session)
    equipo, _ = await _roles(current_user, curso.org_id, db_session, curso.course_uuid)
    if not equipo:
        raise HTTPException(status_code=403, detail="Solo el equipo de la escuela")
    try:
        return {"url": await salas.enlace_descarga(curso.course_uuid, grabacion_id)}
    except salas.SalaError as exc:
        raise _error(exc) from exc
