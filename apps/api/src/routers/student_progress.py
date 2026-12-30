"""Endpoints for per-student progress, streak, lesson completions, weak words."""

from typing import List

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.student_progress import (
    LessonCompletionCreate,
    LessonCompletionRead,
    StudentInsightsRead,
    StudentProgressPatch,
    StudentProgressRead,
    StudentVisitResponse,
    WeakWord,
)
from src.db.users import PublicUser
from src.security.auth import get_current_user
from src.db.lesson_highlights import (
    LessonHighlightCreate,
    LessonHighlightPatch,
    LessonHighlightRead,
)
from src.services.lesson_highlights.lesson_highlights import (
    create_highlight,
    delete_highlight,
    list_all_highlights,
    list_highlights_for_activity,
    patch_highlight,
)
from src.services.student_progress.student_progress import (
    modulos_bloqueados,
    modulos_del_curso,
    get_progress,
    get_student_insights,
    get_weak_words,
    list_lesson_completions,
    mark_lesson_completed,
    patch_progress,
    register_visit,
    reset_user_progress,
)


router = APIRouter()


# ── admin: zona de peligro ───────────────────────────────────────────────────

@router.post(
    "/admin/reset/{user_id}",
    summary="(Admin) Reiniciar todo el progreso de un usuario en la organización.",
)
async def api_admin_reset_progress(
    user_id: int,
    org_id: int,
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    return await reset_user_progress(request, db_session, current_user, user_id, org_id)


# ── progress ────────────────────────────────────────────────────────────────

@router.get(
    "/me",
    response_model=StudentProgressRead,
    summary="Get the current student's progress signals.",
)
async def api_get_progress(
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    return await get_progress(current_user, db_session)


@router.put(
    "/me",
    response_model=StudentProgressRead,
    summary="Patch any subset of the student's progress fields (theme, position, onboarding).",
)
async def api_patch_progress(
    data: StudentProgressPatch,
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    return await patch_progress(data, current_user, db_session)


@router.get(
    "/insights",
    response_model=StudentInsightsRead,
    summary="Progress + completions + attempts + weak words in one round trip.",
)
async def api_get_insights(
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    return await get_student_insights(current_user, db_session)


# ── visit / streak ──────────────────────────────────────────────────────────

@router.post(
    "/visit",
    response_model=StudentVisitResponse,
    summary="Register today's visit and recompute the streak.",
)
async def api_register_visit(
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    return await register_visit(current_user, db_session)


# ── lesson completions ─────────────────────────────────────────────────────

@router.put(
    "/lesson-completions/{lesson_id}",
    response_model=LessonCompletionRead,
    summary="Mark a lesson as completed (idempotent; accumulates time_seconds).",
)
async def api_mark_lesson_completed(
    lesson_id: str,
    data: LessonCompletionCreate,
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    return await mark_lesson_completed(lesson_id, data, current_user, db_session)


@router.get(
    "/lesson-completions",
    response_model=List[LessonCompletionRead],
    summary="List every lesson the current student has completed.",
)
async def api_list_lesson_completions(
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    return await list_lesson_completions(current_user, db_session)


# ── weak words ──────────────────────────────────────────────────────────────

@router.get(
    "/weak-words",
    response_model=List[WeakWord],
    summary="Top labels the student has failed the most, aggregated across attempts.",
)
async def api_weak_words(
    request: Request,
    limit: int = 20,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    return await get_weak_words(current_user, db_session, limit=limit)


# ── lesson highlights / notes ────────────────────────────────────────────────

@router.get(
    "/highlights",
    response_model=List[LessonHighlightRead],
    summary="List the student's highlights for one lesson (by activity_uuid).",
)
async def api_list_highlights(
    activity_uuid: str,
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    return await list_highlights_for_activity(activity_uuid, current_user, db_session)


@router.get(
    "/highlights/all",
    response_model=List[LessonHighlightRead],
    summary="List every highlight/note the student has saved (for 'Mis notas').",
)
async def api_list_all_highlights(
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    return await list_all_highlights(current_user, db_session)


@router.post(
    "/highlights",
    response_model=LessonHighlightRead,
    summary="Create a highlight (optionally with a note) on a lesson.",
)
async def api_create_highlight(
    data: LessonHighlightCreate,
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    return await create_highlight(data, current_user, db_session)


@router.put(
    "/highlights/{highlight_id}",
    response_model=LessonHighlightRead,
    summary="Update a highlight's colour or note.",
)
async def api_patch_highlight(
    highlight_id: int,
    data: LessonHighlightPatch,
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    return await patch_highlight(highlight_id, data, current_user, db_session)


@router.delete(
    "/highlights/{highlight_id}",
    summary="Delete a highlight.",
)
async def api_delete_highlight(
    highlight_id: int,
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    return await delete_highlight(highlight_id, current_user, db_session)


@router.get(
    "/module-locks",
    summary="Números de módulo que el goteo todavía no ha abierto para este alumno.",
)
async def api_module_locks(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    """Lo usa la pantalla de Repasar para no enseñar abierto lo que en la
    formación está cerrado."""
    return {"bloqueados": await modulos_bloqueados(org_id, current_user, db_session)}


@router.get(
    "/course-modules",
    summary="Los módulos de la formación, con su candado del goteo.",
)
async def api_course_modules(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    """La lista que pinta Repasar: viene del curso, no del contenido escrito."""
    return {"modulos": await modulos_del_curso(org_id, current_user, db_session)}


# ── grupos (25/10/2026: la beta y el programa nuevo) ───────────────────────


@router.get(
    "/insignias",
    summary="Las insignias de la formación de quien pregunta: una por módulo superado.",
)
async def api_insignias(
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.insignias.insignias import mis_insignias

    if not getattr(current_user, "id", None):
        raise HTTPException(status_code=401, detail="Authentication required")
    return await mis_insignias(current_user.id, db_session)


@router.get(
    "/acceso",
    summary="Si mi acceso a la formación y a las clases está en pausa por un pago a plazos, y cómo pagarlo.",
)
async def api_acceso(
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    # La regla de los plazos sin pagar (services/payments/pausa.py). Con la
    # regla apagada contesta siempre {"pausado": false} sin tocar los planes.
    from src.services.payments.pausa import acceso_de

    from src.services.panel.pausa_formacion import mi_pausa

    if not getattr(current_user, "id", None):
        raise HTTPException(status_code=401, detail="Authentication required")
    acceso = await acceso_de(current_user, db_session)
    if getattr(request.state, "ver_como_monitor", False) is True and acceso.get("pausado"):
        # El monitor mirando su pantalla: que está en pausa, sin decir por qué dinero.
        acceso = {"pausado": True, "cerrado": True}
    # La pausa de la formación (03/12/2026, services/panel/pausa_formacion.py):
    # la pantalla de las clases en directo enseña el aviso con el WhatsApp.
    pausa = await mi_pausa(current_user, db_session)
    if pausa:
        acceso = {**acceso, "formacion_pausa": pausa}
    return acceso


@router.post(
    "/acceso/comprobar",
    summary="«Ya he pagado»: se le pregunta a Stripe por MI plan (como mucho cada 30 s).",
)
async def api_acceso_comprobar(
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.payments.pausa import comprobar_mi_pago

    if not getattr(current_user, "id", None):
        raise HTTPException(status_code=401, detail="Authentication required")
    return await comprobar_mi_pago(current_user, db_session)


@router.get("/plan", summary="Mi objetivo y mis días de estudio, y cómo va esta semana.")
async def api_plan(
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.plan.plan import mi_plan

    if not getattr(current_user, "id", None):
        raise HTTPException(status_code=401, detail="Authentication required")
    return await mi_plan(current_user.id, db_session)


@router.put("/plan", summary="Guardar mi objetivo y mis días de estudio.")
async def api_plan_guardar(
    datos: dict,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.plan.plan import guardar

    if not getattr(current_user, "id", None):
        raise HTTPException(status_code=401, detail="Authentication required")
    try:
        return await guardar(current_user.id, datos, db_session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/repaso", summary="Mi repaso diario: si lo hice hoy, la racha y las palabras que fallo (20/12/2026).")
async def api_repaso(
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.repaso.repaso import mi_repaso

    if not getattr(current_user, "id", None):
        raise HTTPException(status_code=401, detail="Authentication required")
    return await mi_repaso(current_user.id, db_session)


@router.post("/repaso", summary="Apuntar el repaso de hoy: qué acerté, qué fallé y cuántas frases dije.")
async def api_repaso_guardar(
    datos: dict,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.repaso.repaso import guardar

    if not getattr(current_user, "id", None):
        raise HTTPException(status_code=401, detail="Authentication required")
    try:
        return await guardar(current_user.id, datos, db_session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/palabras", summary="Mis palabras: las que marqué «No la domino» y cuándo vuelven (20/12/2026).")
async def api_palabras(
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.palabras.palabras import mis_palabras

    if not getattr(current_user, "id", None):
        raise HTTPException(status_code=401, detail="Authentication required")
    return await mis_palabras(current_user.id, db_session)


@router.post("/palabras", summary="Mis palabras: añadir («No la domino»), apuntar un repaso o quitar.")
async def api_palabras_cambiar(
    datos: dict,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.palabras.palabras import cambiar

    if not getattr(current_user, "id", None):
        raise HTTPException(status_code=401, detail="Authentication required")
    try:
        return await cambiar(current_user.id, datos, db_session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/voz/corregir", summary="Corrección de la voz con IA (EN PRUEBAS, 20/12/2026): voz a texto y corrección de un profe.")
async def api_voz_corregir(
    org_id: int = Form(...),
    es: str = Form(...),
    nl: str = Form(...),
    audio: UploadFile = File(...),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    """Solo para quien está en pruebas (administradores y la lista de pruebas de
    Novedades). Ver services/voz/correccion.py."""
    from src.services.novedades.novedades import en_pruebas
    from src.services.voz import correccion as V

    uid = getattr(current_user, "id", None)
    if not uid:
        raise HTTPException(status_code=401, detail="Authentication required")
    if not await en_pruebas(uid, org_id, db_session):
        raise HTTPException(status_code=403, detail="La corrección con IA aún está en pruebas.")
    # La conexión a la base de datos no hace falta mientras se espera a la IA.
    try:
        await db_session.close()
    except Exception:
        pass
    if not V.gastar_una(uid):
        raise HTTPException(status_code=429, detail="Por hoy ya has usado todas las correcciones. Mañana más.")
    contenido = await audio.read(V.TOPE_BYTES + 1)
    try:
        return await V.corregir_voz(contenido, audio.content_type or "", es, nl)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except V.SinConfigurar as e:
        raise HTTPException(status_code=503, detail=str(e))
    except V.FalloServicio as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get("/bienvenida", summary="Si al alumno le toca la tarjeta del vídeo de bienvenida en el Inicio (24/11/2026).")
async def api_bienvenida(
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.student_progress.bienvenida import estado

    if not getattr(current_user, "id", None):
        return {"toca": False}
    return await estado(current_user.id, db_session)


@router.post("/bienvenida/visto", summary="«Ya lo he visto»: el vídeo de bienvenida deja de salir en el Inicio.")
async def api_bienvenida_visto(
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.student_progress.bienvenida import marcar_visto

    if not getattr(current_user, "id", None):
        raise HTTPException(status_code=401, detail="Authentication required")
    return await marcar_visto(current_user.id, db_session)


@router.get(
    "/mis-grupos",
    summary="Los grupos de usuarios de quien pregunta; al equipo, además, todos los de la escuela.",
)
async def api_mis_grupos(
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    """Para enseñar a cada alumno solo los eventos de su grupo (el calendario
    vive en la configuración de la escuela y lo lee el navegador). El equipo
    (administradores, moderadores y profes) los ve todos y recibe la lista de
    grupos para elegir a quién va cada evento."""
    from sqlmodel import select

    from src.db.user_organizations import UserOrganization
    from src.db.usergroup_user import UserGroupUser
    from src.db.usergroups import UserGroup
    from src.security.rbac.constants import ADMIN_OR_MAINTAINER_ROLE_IDS, STAFF_ROLE_IDS
    from src.security.superadmin import is_user_superadmin

    uid = getattr(current_user, "id", None)
    if not uid:
        return {"grupos": [], "equipo": False, "todos": []}
    mios = sorted(
        int(g)
        for g in (await db_session.execute(select(UserGroupUser.usergroup_id).where(UserGroupUser.user_id == uid))).scalars().all()
    )
    vinculos = (await db_session.execute(select(UserOrganization).where(UserOrganization.user_id == uid))).scalars().all()
    equipo = await is_user_superadmin(uid, db_session) or any(
        v.role_id in set(ADMIN_OR_MAINTAINER_ROLE_IDS) | set(STAFF_ROLE_IDS) for v in vinculos
    )
    todos = []
    if equipo and vinculos:
        todos = [
            {"id": g.id, "nombre": g.name}
            for g in (
                await db_session.execute(select(UserGroup).where(UserGroup.org_id.in_([v.org_id for v in vinculos])))  # type: ignore[attr-defined]
            ).scalars().all()
        ]
    return {"grupos": mios, "equipo": equipo, "todos": sorted(todos, key=lambda g: g["nombre"].lower())}
