"""
Las semanas de las clases en directo, sus tareas y el seguimiento. La
explicación entera está en `src/services/tareas/tareas.py`.

- Ver las semanas, abrir una tarea y entregarla: quien puede ver la clase (la
  misma comprobación que la página del curso, `salas._curso`).
- Escuchar una nota de voz: el alumno las suyas; el equipo, todas.
- Corregir, el seguimiento semanal y los check-in: el equipo (administradores,
  moderadores y profes, `STAFF_ROLE_IDS`).
- Crear, cambiar y borrar semanas: administradores.
"""

from typing import Optional

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.courses.courses import Course
from src.db.users import AnonymousUser, PublicUser
from src.routers.salas import _curso, _roles
from src.security.auth import get_current_user
from src.security.rbac.resource_access import check_resource_access
from src.security.rbac.types import AccessAction, AccessContext
from src.services.tareas import rubrica as R
from src.services.tareas import tareas as T

router = APIRouter()


def _error(exc: T.TareaError) -> HTTPException:
    return HTTPException(status_code=exc.status, detail=exc.mensaje)


def _nombre(user) -> str:
    nombre = f"{getattr(user, 'first_name', '') or ''} {getattr(user, 'last_name', '') or ''}".strip()
    return nombre or getattr(user, "username", "") or "Equipo"


def _nombre_para_el_alumno(user) -> str:
    """Quién corrige, tal como lo lee el alumno: su nombre, nunca el usuario
    («admin»). Sin nombre en la cuenta, vacío y la pantalla dice «Corregida»."""
    return f"{getattr(user, 'first_name', '') or ''} {getattr(user, 'last_name', '') or ''}".strip()


def _con_sesion(current_user) -> None:
    if isinstance(current_user, AnonymousUser) or not getattr(current_user, "id", 0):
        raise HTTPException(status_code=401, detail="Entra en la escuela para ver tus tareas")


async def _equipo(current_user, org_id: int, db_session: AsyncSession, course_uuid: Optional[str] = None) -> bool:
    """El equipo (o 403). Devuelve si además es administrador.

    Con `course_uuid`, un monitor solo pasa si esa clase es suya (16/11/2026:
    por el número de una semana o de una entrega llegaba a cualquier clase)."""
    _con_sesion(current_user)
    equipo, admin = await _roles(current_user, org_id, db_session)
    if not equipo:
        raise HTTPException(status_code=403, detail="Solo el equipo de la escuela")
    if course_uuid and not admin:
        from src.services.equipo.monitores import fuera_de_sus_clases

        if await fuera_de_sus_clases(current_user.id, org_id, course_uuid, db_session):
            raise HTTPException(status_code=403, detail="Esa clase no es tuya")
    return admin


async def _corrige(current_user, org_id: int, db_session: AsyncSession, course_uuid: str) -> bool:
    """Quien puede abrir, oír y corregir una entrega de esa clase (o 403): el
    equipo y, el monitor, las de su Spreekclub y (con la rúbrica encendida) las
    de la Masterclass (24/12/2026)."""
    admin = await _equipo(current_user, org_id, db_session)
    if not admin:
        from src.services.equipo.monitores import no_la_corrige

        if await no_la_corrige(current_user.id, org_id, course_uuid, db_session):
            raise HTTPException(status_code=403, detail="Esa clase no es tuya")
    return admin


async def _admin(current_user, org_id: int, db_session: AsyncSession) -> None:
    if not await _equipo(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo los administradores")


async def _tarea_y_curso(request: Request, tarea_id: int, current_user, db_session: AsyncSession) -> tuple:
    try:
        t = await T.tarea(tarea_id, db_session)
    except T.TareaError as exc:
        raise _error(exc)
    curso = await _curso(request, t.course_uuid, current_user, db_session)
    return t, curso


async def _leer_audio(audio: Optional[UploadFile]) -> Optional[tuple[str, bytes]]:
    if audio is None:
        return None
    datos = await audio.read(T.MAX_AUDIO_BYTES + 1)
    if not datos:
        return None
    return (audio.filename or "nota.webm", datos)


# ── El alumno ───────────────────────────────────────────────────────────────


@router.get("/course/{course_uuid}/semanas", summary="Las semanas de una clase en directo, con lo que ha hecho quien pregunta.")
async def api_semanas(
    request: Request,
    course_uuid: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    curso = await _curso(request, course_uuid, current_user, db_session)
    equipo, admin = await _roles(current_user, curso.org_id, db_session, curso.course_uuid)
    datos = await T.semanas_para_alumno(curso, current_user.id, db_session, equipo=equipo, con_archivo=True)
    hermanas = await T.hermanas_para_el_equipo(curso, db_session) if equipo else []
    return {**datos, "equipo": equipo, "admin": admin, "hermanas": hermanas}


@router.get("/course/{course_uuid}/mira-tambien", summary="Las grabaciones de la otra clase con el mismo nombre (el otro grupo).")
async def api_mira_tambien(
    request: Request,
    course_uuid: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    curso = await _curso(request, course_uuid, current_user, db_session)
    equipo, _ = await _roles(current_user, curso.org_id, db_session, curso.course_uuid)
    return await T.mira_tambien(curso, db_session, equipo=equipo)


@router.get("/course/{course_uuid}/mira-tambien/{activity_uuid}/video", summary="El vídeo subido de una grabación de la otra clase.")
async def api_mira_tambien_video(
    request: Request,
    course_uuid: str,
    activity_uuid: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    curso = await _curso(request, course_uuid, current_user, db_session)
    ruta = await T.archivo_de_hermana(curso, activity_uuid, db_session)
    if ruta is None:
        raise HTTPException(status_code=404, detail="No existe esa grabación")
    return FileResponse(ruta)


@router.get("/mi-semana", summary="«Tu semana» del Inicio: la semana en curso de cada clase que ve y las correcciones sin escuchar.")
async def api_mi_semana(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    _con_sesion(current_user)

    async def puede_ver(course: Course) -> bool:
        if course.org_id != org_id:
            return False
        decision = await check_resource_access(
            request, db_session, current_user, course.course_uuid, AccessAction.READ,
            context=AccessContext.DASHBOARD, raise_on_deny=False,
        )
        return bool(decision.allowed)

    return await T.mi_semana(org_id, current_user.id, puede_ver, db_session)


@router.get("/tarea/{tarea_id}", summary="Una tarea y la entrega de quien pregunta.")
async def api_tarea(
    request: Request,
    tarea_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    t, curso = await _tarea_y_curso(request, tarea_id, current_user, db_session)
    equipo, admin = await _roles(current_user, curso.org_id, db_session, curso.course_uuid)
    # La rúbrica (21/12/2026): apagada, los administradores y quien la prueba.
    ve = R.puede_ver(await R.config(curso.org_id, db_session), equipo, admin)
    con = ve["preparar"] if equipo else await R.la_ve_como_alumno(current_user.id, curso.org_id, db_session)
    return {
        **await T.tarea_para(t, curso, current_user.id, db_session, equipo=equipo, con_rubrica=con),
        "equipo": equipo,
        "admin": admin,
    }


@router.post("/tarea/{tarea_id}/entrega", summary="Entrega (o cambia) la tarea: texto y/o nota de voz.")
async def api_entregar(
    request: Request,
    tarea_id: int,
    texto: str = Form(""),
    audio_seg: int = Form(0),
    quitar_audio: bool = Form(False),
    audio: Optional[UploadFile] = File(None),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    t, curso = await _tarea_y_curso(request, tarea_id, current_user, db_session)
    equipo, _admin_ok = await _roles(current_user, curso.org_id, db_session, curso.course_uuid)
    # La cuenta de auditoría (14/12/2026) solo mira: una entrega suya le
    # saldría al profe en «Por corregir».
    from src.services.equipo.auditores import solo_mira

    if not equipo and await solo_mira(current_user.id, curso.org_id, db_session):
        raise HTTPException(status_code=403, detail="La cuenta de auditoría solo puede mirar: la tarea se entrega con una cuenta de alumno.")
    try:
        return await T.entregar(
            t, current_user.id, texto, await _leer_audio(audio), audio_seg, quitar_audio, db_session, equipo=equipo
        )
    except T.TareaError as exc:
        raise _error(exc)


@router.post("/tarea/{tarea_id}/vista", summary="El alumno ha visto la corrección (apaga el aviso).")
async def api_vista(
    request: Request,
    tarea_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    t, _curso_ok = await _tarea_y_curso(request, tarea_id, current_user, db_session)
    return await T.marcar_vista(t, current_user.id, db_session)


@router.get("/audio/{entrega_id}/{cual}", summary="Una nota de voz de una entrega: la del alumno o la de la corrección.")
async def api_audio(
    entrega_id: int,
    cual: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    _con_sesion(current_user)
    try:
        e = await T.entrega(entrega_id, db_session)
        t = await T.tarea(e.tarea_id, db_session)
    except T.TareaError as exc:
        raise _error(exc)
    if e.user_id != current_user.id:
        equipo, _admin_ok = await _roles(current_user, t.org_id, db_session)
        if not equipo:
            raise HTTPException(status_code=403, detail="Esa nota de voz no es tuya")
        await _corrige(current_user, t.org_id, db_session, t.course_uuid)
    encontrado = T.audio_de(e, "correccion" if cual == "correccion" else "alumno")
    if encontrado is None:
        raise HTTPException(status_code=404, detail="No hay nota de voz")
    ruta, mime = encontrado
    return FileResponse(ruta, media_type=mime, headers={"Cache-Control": "private, no-store"})


# ── Semanas (administradores) ───────────────────────────────────────────────


class SemanaIn(BaseModel):
    chapter_uuid: Optional[str] = None
    tema: Optional[str] = None
    fecha: Optional[str] = None
    enunciado: Optional[str] = None
    fecha_limite: Optional[str] = None
    # Las casillas «avisar en la campana» (05/11/2026).
    avisar_presentacion: Optional[bool] = None
    avisar_grabacion: Optional[bool] = None


@router.post("/course/{course_uuid}/semanas", summary="Convierte un capítulo de la clase en una semana con su tarea (equipo).")
async def api_crear_semana(
    request: Request,
    course_uuid: str,
    data: SemanaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    curso = await _curso(request, course_uuid, current_user, db_session)
    # Desde el 02/11/2026 también los profes: preparan sus semanas.
    admin = await _equipo(current_user, curso.org_id, db_session, curso.course_uuid)
    if not admin:
        # Solo en clases en directo (16/11/2026): nunca en la formación.
        from src.services.salas.salas import es_clase_en_directo

        if not es_clase_en_directo(await T._config(curso.org_id, db_session), curso.course_uuid):
            raise HTTPException(status_code=403, detail="Las semanas solo se crean en las clases en directo")
    try:
        return await T.crear_semana(curso.org_id, curso, data.model_dump(exclude_unset=True), _nombre(current_user), db_session)
    except T.TareaError as exc:
        raise _error(exc)


class ClaseNuevaIn(BaseModel):
    fecha: str
    tema: Optional[str] = ""
    profe: Optional[str] = ""
    repetir: Optional[int] = 1
    tambien: Optional[bool] = False


@router.post("/course/{course_uuid}/clase", summary="Crea una clase desde el calendario: día, quién la da y, si se quiere, el tema (equipo).")
async def api_clase_nueva(
    request: Request,
    course_uuid: str,
    data: ClaseNuevaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.security.rbac import AccessAction, check_resource_access
    from src.services.tareas import clase_nueva as CN

    curso = await _curso(request, course_uuid, current_user, db_session)
    admin = await _equipo(current_user, curso.org_id, db_session, curso.course_uuid)
    # Lo mismo que pide crear un capítulo a mano: un monitor, solo en su Spreekclub.
    await check_resource_access(request, db_session, current_user, curso.course_uuid, AccessAction.CREATE)
    try:
        return await CN.crear_clases(curso, data.model_dump(), _nombre(current_user), admin, db_session)
    except T.TareaError as exc:
        raise _error(exc)


@router.put("/semana/{semana_id}", summary="Cambia el tema, el día o la tarea de una semana (equipo).")
async def api_editar_semana(
    semana_id: int,
    data: SemanaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    try:
        s = await T.tarea(semana_id, db_session)
        # Los profes ajustan los deberes (02/11/2026).
        await _equipo(current_user, s.org_id, db_session, s.course_uuid)
        return await T.editar_semana(s, data.model_dump(exclude_unset=True, exclude={"chapter_uuid"}), db_session)
    except T.TareaError as exc:
        raise _error(exc)


# ── El material del profe (09/11/2026, material_profe.py) ──────────────────


class NotasProfeIn(BaseModel):
    notas: str = ""


class QuienProfeIn(BaseModel):
    profe: str = ""


class MensajeProfeIn(BaseModel):
    mensaje: str = ""


class EnlaceProfeIn(BaseModel):
    nombre: str = ""
    url: str


async def _semana_equipo(semana_id: int, current_user, db_session: AsyncSession):
    try:
        s = await T.tarea(semana_id, db_session)
    except T.TareaError as exc:
        raise _error(exc)
    admin = await _equipo(current_user, s.org_id, db_session, s.course_uuid)
    return s, admin


# ── La misma semana en los dos grupos (10/11/2026, gemelas.py) ──────────────


async def _gemela(s, db_session: AsyncSession):
    """La semana gemela (la del otro grupo), su curso y su nombre con etiqueta."""
    from src.services.salas.salas import nombre_con_etiqueta
    from src.services.tareas import gemelas as G

    curso = await T.curso_de(s.course_uuid, db_session)
    if curso is None:
        return None, ""
    config = await T._config(curso.org_id, db_session)
    candidatas: list = []
    for h in await T.hermanas(curso, db_session, config):
        for o in await T.semanas_de(h.org_id, h.course_uuid, db_session):
            candidatas.append({"id": o.id, "tema": o.tema, "fecha": o.fecha, "fila": o, "curso": nombre_con_etiqueta(config, h.course_uuid, h.name)})
    elegida = G.elegir_gemela({"id": s.id, "tema": s.tema, "fecha": s.fecha}, candidatas)
    return (elegida["fila"], elegida["curso"]) if elegida else (None, "")


@router.get("/semana/{semana_id}/gemela", summary="La misma semana en la clase del otro grupo, si la hay (equipo).")
async def api_gemela(
    semana_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    s, _admin_ok = await _semana_equipo(semana_id, current_user, db_session)
    g, curso = await _gemela(s, db_session)
    if not g:
        return {"gemela": None}
    # Con temas distintos, la pantalla deja la casilla quitada (16/11/2026).
    mismo = T.mismo_tema(s.tema, g.tema) or (T.normal(s.tema) == T.normal(g.tema))
    # Para cambiar la presentación de los alumnos en los dos grupos a la vez
    # (18/11/2026): su capítulo, sus presentaciones y si su clase ya pasó
    # (entonces sus alumnos ya están con la versión de su clase).
    from sqlmodel import select

    from src.db.courses.chapters import Chapter
    from src.services.panel.tandas import hoy_nl

    capitulo = None
    if g.chapter_uuid:
        capitulo = (await db_session.execute(select(Chapter).where(Chapter.chapter_uuid == g.chapter_uuid))).scalars().first()
    clases = (await T._clases([g.chapter_uuid], db_session)).get(g.chapter_uuid, []) if g.chapter_uuid else []
    hoy = hoy_nl()
    return {
        "gemela": {
            "id": g.id,
            "tema": g.tema,
            "fecha": g.fecha,
            "curso": curso,
            "mismo_tema": mismo,
            "chapter_id": capitulo.id if capitulo is not None else None,
            "presentaciones": [{"activity_uuid": c["activity_uuid"], "nombre": c["nombre"]} for c in clases if c["tipo"] == "presentacion"],
            "pasada": bool(g.fecha) and g.fecha < hoy,
            "hoy": bool(g.fecha) and g.fecha == hoy,
            "con_notas": T._notas_clase(g.material_profe) is not None,
        }
    }


@router.post("/semana/{semana_id}/gemela/igualar", summary="Copia a la semana del otro grupo el tema, la tarea, las notas y la presentación completa (equipo).")
async def api_igualar_gemela(
    semana_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import gemelas as G
    from src.services.tareas import material_profe as MP

    s, _admin_ok = await _semana_equipo(semana_id, current_user, db_session)
    g, curso = await _gemela(s, db_session)
    if g is None:
        raise HTTPException(status_code=404, detail="Esta semana no tiene gemela en la clase del otro grupo")
    tema_antes = g.tema or ""
    cambios = G.igualar(s, g, MP._ahora())
    if "tema" in cambios:
        # El capítulo del otro grupo también se llama como el tema (16/11/2026),
        # salvo que alguien le haya puesto otro nombre a mano.
        from sqlmodel import select

        from src.db.courses.chapters import Chapter
        from src.services.tareas.clase_nueva import nombre_del_capitulo

        cap = (await db_session.execute(select(Chapter).where(Chapter.chapter_uuid == g.chapter_uuid))).scalars().first()
        if cap is not None:
            nuevo = nombre_del_capitulo(cap.name, tema_antes, g.tema, g.fecha)
            if nuevo:
                cap.name = nuevo
                db_session.add(cap)
    if cambios:
        db_session.add(g)
        await db_session.commit()
    return {"gemela": {"id": g.id, "tema": g.tema, "fecha": g.fecha, "curso": curso}, "cambios": cambios}


@router.put("/semana/{semana_id}/profe/notas", summary="Las notas para el profe de esa semana (equipo).")
async def api_notas_profe(
    semana_id: int,
    data: NotasProfeIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import material_profe as MP

    s, _admin_ok = await _semana_equipo(semana_id, current_user, db_session)
    return await MP.guardar(s, MP.con_notas(MP.leer(s.material_profe), data.notas), db_session)


class DespuesIn(BaseModel):
    texto: str = ""


@router.put("/semana/{semana_id}/profe/despues", summary="Cómo fue la clase: dos líneas del profe después de darla (equipo).")
async def api_despues_profe(
    semana_id: int,
    data: DespuesIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import material_profe as MP

    s, _ = await _semana_equipo(semana_id, current_user, db_session)
    return await MP.guardar(s, MP.con_despues(MP.leer(s.material_profe), data.texto, _nombre(current_user)), db_session)


@router.put("/semana/{semana_id}/profe/quien", summary="Quién da esa semana (solo administradores).")
async def api_quien_profe(
    semana_id: int,
    data: QuienProfeIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import material_profe as MP

    s, admin = await _semana_equipo(semana_id, current_user, db_session)
    if not admin:
        raise HTTPException(status_code=403, detail="Solo un administrador decide quién da la clase")
    return await MP.guardar(s, MP.con_profe(MP.leer(s.material_profe), data.profe, _nombre(current_user)), db_session)


@router.put("/semana/{semana_id}/profe/mensaje", summary="El mensaje del administrador para el profe (solo administradores).")
async def api_mensaje_profe(
    semana_id: int,
    data: MensajeProfeIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import material_profe as MP

    s, admin = await _semana_equipo(semana_id, current_user, db_session)
    if not admin:
        raise HTTPException(status_code=403, detail="Solo un administrador deja mensajes para el profe")
    return await MP.guardar(s, MP.con_mensaje(MP.leer(s.material_profe), data.mensaje, _nombre(current_user)), db_session)


@router.post("/semana/{semana_id}/profe/mensaje/leido", summary="El profe marca el mensaje como leído (equipo).")
async def api_mensaje_leido(
    semana_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import material_profe as MP

    s, _admin = await _semana_equipo(semana_id, current_user, db_session)
    try:
        m = MP.leido(MP.leer(s.material_profe), _nombre(current_user))
    except T.TareaError as exc:
        raise _error(exc)
    return await MP.guardar(s, m, db_session)


@router.post("/semana/{semana_id}/profe/enlace", summary="Añade un enlace al material del profe (equipo).")
async def api_enlace_profe(
    semana_id: int,
    data: EnlaceProfeIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import material_profe as MP

    s, _admin_ok = await _semana_equipo(semana_id, current_user, db_session)
    try:
        m = MP.con_enlace(MP.leer(s.material_profe), data.nombre, data.url, _nombre(current_user))
    except T.TareaError as exc:
        raise _error(exc)
    return await MP.guardar(s, m, db_session)


@router.post("/semana/{semana_id}/profe/archivo", summary="Sube un archivo al material del profe (equipo).")
async def api_archivo_profe(
    semana_id: int,
    archivo: UploadFile = File(...),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import material_profe as MP

    s, _admin_ok = await _semana_equipo(semana_id, current_user, db_session)
    datos = await archivo.read(MP.MAX_BYTES + 1)
    try:
        m = MP.leer(s.material_profe)
        if len(m["archivos"]) >= MP.MAX_ARCHIVOS:
            raise T.TareaError(f"Como mucho {MP.MAX_ARCHIVOS} cosas por semana")
        relativa, _ext = MP.guardar_archivo(s.org_id, archivo.filename or "archivo", datos)
        m = MP.con_archivo(m, archivo.filename or "archivo", relativa, len(datos), _nombre(current_user))
        # Si la pizarra de la clase estaba en blanco, este PDF pasa a ser el suyo (22/11/2026).
        from src.services.tareas import pizarra as PZ

        m = PZ.tras_subir(m, m["archivos"][-1]["id"])
    except T.TareaError as exc:
        raise _error(exc)
    return await MP.guardar(s, m, db_session)


class NombreProfeIn(BaseModel):
    nombre: str = ""


async def _borrar_si_nadie_lo_usa(ruta: Optional[str], db_session: AsyncSession) -> None:
    """Una copia de la semana (clase duplicada, o la del otro grupo) puede
    apuntar al mismo archivo: solo se borra del disco si ya no lo usa nadie."""
    if not ruta:
        return
    from sqlmodel import select
    from src.db.tareas import TareaSemana
    from src.services.tareas import material_profe as MP

    otras = (await db_session.execute(select(TareaSemana).where(TareaSemana.material_profe.contains(ruta)))).scalars().all()  # type: ignore[attr-defined]
    if not otras:
        MP.borrar_del_disco(ruta)


@router.put("/semana/{semana_id}/profe/{archivo_id}/nombre", summary="Cambia el nombre de algo del material del profe (equipo).")
async def api_nombre_profe(
    semana_id: int,
    archivo_id: str,
    data: NombreProfeIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import material_profe as MP

    s, _admin_ok = await _semana_equipo(semana_id, current_user, db_session)
    try:
        m = MP.con_nombre(MP.leer(s.material_profe), archivo_id, data.nombre)
    except T.TareaError as exc:
        raise _error(exc)
    return await MP.guardar(s, m, db_session)


@router.put("/semana/{semana_id}/profe/{archivo_id}/archivo", summary="Cambia el archivo de una presentación conservando su id y sus notas (equipo).")
async def api_cambiar_archivo_profe(
    semana_id: int,
    archivo_id: str,
    archivo: UploadFile = File(...),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import material_profe as MP

    s, _admin_ok = await _semana_equipo(semana_id, current_user, db_session)
    datos = await archivo.read(MP.MAX_BYTES + 1)
    relativa = None
    try:
        m = MP.leer(s.material_profe)
        if not any(x.get("id") == archivo_id and x.get("tipo") == "archivo" for x in m["archivos"]):
            raise T.TareaError("Ese archivo ya no está", 404)
        # Se escribe en un archivo NUEVO: el de antes puede ser también el de
        # la clase del otro grupo, que se queda con el suyo.
        relativa, _ext = MP.guardar_archivo(s.org_id, archivo.filename or "archivo", datos)
        m, vieja = MP.con_archivo_cambiado(m, archivo_id, relativa, len(datos), _nombre(current_user))
    except T.TareaError as exc:
        MP.borrar_del_disco(relativa)
        raise _error(exc)
    salida = await MP.guardar(s, m, db_session)
    await _borrar_si_nadie_lo_usa(vieja, db_session)
    return salida


@router.delete("/semana/{semana_id}/profe/{archivo_id}", summary="Quita algo del material del profe (quien lo subió o un administrador).")
async def api_quitar_profe(
    semana_id: int,
    archivo_id: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import material_profe as MP

    s, admin = await _semana_equipo(semana_id, current_user, db_session)
    try:
        m, ruta = MP.sin(MP.leer(s.material_profe), archivo_id, _nombre(current_user), admin)
    except T.TareaError as exc:
        raise _error(exc)
    salida = await MP.guardar(s, m, db_session)
    # Si tenía notas de la pizarra, NO se pierden: quedan como «notas de una
    # presentación que ya no está» y se pueden pasar a otra (pizarra.py).
    await _borrar_si_nadie_lo_usa(ruta, db_session)
    return salida


@router.get("/semana/{semana_id}/profe/{archivo_id}", summary="Baja un archivo del material del profe (equipo).")
async def api_bajar_profe(
    semana_id: int,
    archivo_id: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from urllib.parse import quote

    from src.services.tareas import material_profe as MP

    s, _admin_ok = await _semana_equipo(semana_id, current_user, db_session)
    encontrado = MP.archivo(MP.leer(s.material_profe), archivo_id)
    if encontrado is None:
        raise HTTPException(status_code=404, detail="Ese archivo ya no está")
    ruta, mime, nombre = encontrado
    return FileResponse(
        ruta,
        media_type=mime,
        headers={
            "Cache-Control": "private, no-store",
            "Content-Disposition": f"inline; filename*=UTF-8''{quote(nombre)}",
        },
    )


@router.delete("/semana/{semana_id}", summary="Deja de ser una semana: borra su tarea y las entregas (administradores).")
async def api_borrar_semana(
    semana_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    try:
        s = await T.tarea(semana_id, db_session)
        await _admin(current_user, s.org_id, db_session)
        return await T.borrar_semana(s, db_session)
    except T.TareaError as exc:
        raise _error(exc)


# ── El equipo ───────────────────────────────────────────────────────────────


class AvisoIn(BaseModel):
    filtro: str = "todos"
    titulo: str = ""
    texto: str = ""
    campana: bool = True
    correo: bool = False
    prueba: bool = False


def _mandar_correos(destinos: list, correo: dict) -> None:
    """En segundo plano: un fallo no tumba nada."""
    import logging

    from src.services.users.emails import send_news_email

    enviados = 0
    for email, nombre in destinos:
        try:
            send_news_email(
                email=email, name=nombre or "", title=correo["titulo"], body_html=correo["html"],
                cta_label=correo["boton"], cta_url=correo["url"],
            )
            enviados += 1
        except Exception as exc:  # noqa: BLE001
            logging.getLogger(__name__).warning("Aviso de clase no enviado: %s", exc)
    logging.getLogger(__name__).info("Aviso de clase: %s de %s correos", enviados, len(destinos))


@router.get("/semana/{semana_id}/destinatarios", summary="A quién le llegaría un aviso con cada filtro, y los avisos ya mandados (equipo).")
async def api_destinatarios(
    semana_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    try:
        s = await T.tarea(semana_id, db_session)
        await _equipo(current_user, s.org_id, db_session, s.course_uuid)
        return await T.destinatarios(s.org_id, s, db_session)
    except T.TareaError as exc:
        raise _error(exc)


@router.post("/semana/{semana_id}/avisar", summary="Avisa a la clase (o a parte) por la campana y/o por correo (equipo).")
async def api_avisar(
    semana_id: int,
    data: AvisoIn,
    background: BackgroundTasks,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    try:
        s = await T.tarea(semana_id, db_session)
        await _equipo(current_user, s.org_id, db_session, s.course_uuid)
        r = await T.avisar_clase(s.org_id, s, data.model_dump(), _nombre(current_user), db_session)
    except T.TareaError as exc:
        raise _error(exc)
    if r.get("prueba"):
        email = (getattr(current_user, "email", "") or "").strip()
        if not email:
            raise HTTPException(status_code=400, detail="Tu cuenta no tiene correo")
        _mandar_correos([(email, getattr(current_user, "first_name", "") or "")], r["correo"])
        return {"ok": True, "prueba": True, "a": email}
    if r.get("destinos"):
        background.add_task(_mandar_correos, r["destinos"], r["correo"])
    return {"ok": True, "alumnos": r["alumnos"], "campana": r["campana"], "correos": len(r.get("destinos") or [])}


class VoyIn(BaseModel):
    va: Optional[bool] = None


class ListaIn(BaseModel):
    # {user_id: true (vino) / false (no vino) / null (quitar la marca)}
    marcas: dict[str, Optional[bool]]


@router.put("/semana/{semana_id}/voy", summary="«¿Vienes a la clase?»: el alumno dice si va (o lo quita).")
async def api_voy(
    request: Request,
    semana_id: int,
    data: VoyIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    t, _curso_ok = await _tarea_y_curso(request, semana_id, current_user, db_session)
    try:
        return await T.confirmar_asistencia(t, current_user.id, data.va, db_session)
    except T.TareaError as exc:
        raise _error(exc)


@router.get("/semana/{semana_id}/lista", summary="La lista de la clase de esa semana, para marcar quién vino (equipo).")
async def api_lista(
    semana_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    try:
        s = await T.tarea(semana_id, db_session)
        await _equipo(current_user, s.org_id, db_session, s.course_uuid)
        return await T.lista_de_clase(s.org_id, s, db_session)
    except T.TareaError as exc:
        raise _error(exc)


@router.put("/semana/{semana_id}/lista", summary="Guarda quién vino a la clase (equipo).")
async def api_pasar_lista(
    semana_id: int,
    data: ListaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    try:
        s = await T.tarea(semana_id, db_session)
        await _equipo(current_user, s.org_id, db_session, s.course_uuid)
        return await T.pasar_lista(s.org_id, s, data.marcas, _nombre_para_el_alumno(current_user) or _nombre(current_user), db_session)
    except T.TareaError as exc:
        raise _error(exc)


@router.get("/org/{org_id}/grupo", summary="«Tu grupo esta semana»: por dónde va, qué falla, sus consultas (equipo).")
async def api_grupo(
    org_id: int,
    course_uuid: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _equipo(current_user, org_id, db_session, course_uuid)
    from src.services.tareas.grupo import grupo_de_la_clase

    try:
        return await grupo_de_la_clase(org_id, course_uuid, db_session)
    except T.TareaError as exc:
        raise _error(exc)


@router.get("/org/{org_id}/resumen-clases", summary="Las clases lado a lado: la semana en curso de cada una (equipo).")
async def api_resumen_clases(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _equipo(current_user, org_id, db_session)
    return {"clases": await T.resumen_clases(org_id, db_session)}


@router.get("/org/{org_id}/clases", summary="Las clases en directo que pueden tener semanas (equipo).")
async def api_clases(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _equipo(current_user, org_id, db_session)
    clases = await T.clases_en_directo(org_id, db_session)
    # Nawar (08/11/2026): un monitor solo tiene el Spreekclub.
    from src.services.equipo.monitores import es_clase_del_monitor, es_monitor

    monitor = await es_monitor(current_user.id, org_id, db_session)
    if monitor:
        clases = [c for c in clases if es_clase_del_monitor(c["nombre"])]
    return {"clases": clases, "admin": admin, "monitor": monitor}


@router.get("/org/{org_id}/seguimiento", summary="Seguimiento semanal de una clase: alumno a alumno (equipo).")
async def api_seguimiento(
    org_id: int,
    course_uuid: str,
    semana_id: Optional[int] = None,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _equipo(current_user, org_id, db_session, course_uuid)
    try:
        return await T.seguimiento(org_id, course_uuid, semana_id, db_session)
    except T.TareaError as exc:
        raise _error(exc)


@router.get("/org/{org_id}/por-corregir", summary="Las tareas entregadas sin corregir (equipo).")
async def api_por_corregir(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _equipo(current_user, org_id, db_session)
    entregas = await T.por_corregir(org_id, db_session, admin)
    if not admin:
        # Al monitor, solo las de su clase (16/11/2026).
        from src.services.equipo.monitores import es_monitor, la_corrige_el_monitor

        if await es_monitor(current_user.id, org_id, db_session):
            encendida = (await R.config(org_id, db_session))["activo"]
            entregas = [e for e in entregas if la_corrige_el_monitor(e.get("curso") or "", encendida)]
    return {"entregas": entregas}


async def _entrega_del_equipo(entrega_id: int, current_user, db_session: AsyncSession):
    try:
        e = await T.entrega(entrega_id, db_session)
        t = await T.tarea(e.tarea_id, db_session)
    except T.TareaError as exc:
        raise _error(exc)
    await _corrige(current_user, t.org_id, db_session, t.course_uuid)
    return e


@router.get("/entrega/{entrega_id}", summary="Una entrega con su tarea, para corregirla (equipo).")
async def api_entrega(
    entrega_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    e = await _entrega_del_equipo(entrega_id, current_user, db_session)
    return await T.entrega_con_tarea(e, db_session)


@router.post("/entrega/{entrega_id}/correccion", summary="Corrige una entrega con texto y/o nota de voz (equipo).")
async def api_corregir(
    entrega_id: int,
    texto: str = Form(""),
    audio_seg: int = Form(0),
    audio: Optional[UploadFile] = File(None),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    e = await _entrega_del_equipo(entrega_id, current_user, db_session)
    try:
        return await T.corregir(e, texto, await _leer_audio(audio), audio_seg, current_user.id, _nombre_para_el_alumno(current_user), db_session)
    except T.TareaError as exc:
        raise _error(exc)


@router.delete("/entrega/{entrega_id}/correccion", summary="Quita la corrección: vuelve a «por corregir» (equipo).")
async def api_reabrir(
    entrega_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    e = await _entrega_del_equipo(entrega_id, current_user, db_session)
    return await T.reabrir(e, db_session)


class CheckinIn(BaseModel):
    user_id: int
    hito: int
    nota: str = ""


@router.get("/org/{org_id}/checkins", summary="A quién le toca el check-in de las semanas 4, 8 y 12 (equipo).")
async def api_checkins(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _equipo(current_user, org_id, db_session)
    return await T.checkins(org_id, db_session)


@router.post("/org/{org_id}/checkins", summary="Apunta un check-in hecho (equipo).")
async def api_checkin_hecho(
    org_id: int,
    data: CheckinIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _equipo(current_user, org_id, db_session)
    try:
        return await T.marcar_checkin(org_id, data.user_id, data.hito, data.nota, _nombre(current_user), db_session)
    except T.TareaError as exc:
        raise _error(exc)


# ── La rúbrica de las tareas semanales (21/12/2026, services/tareas/rubrica.py) ──


class RubricaConfigIn(BaseModel):
    activo: bool = False
    desde: str = ""


class RubricaTareaIn(BaseModel):
    tipo: str = "escrita"
    estandares: list[int] = []
    situacion: str = ""
    incluir: list[str] = []
    formato: str = ""
    frases: list[str] = []


class RubricaPuntosIn(BaseModel):
    tarea: Optional[int] = None
    vocabulario: Optional[int] = None
    gramatica: Optional[int] = None
    comunicacion: Optional[int] = None


async def _puede_preparar(current_user, org_id: int, db_session: AsyncSession, course_uuid: Optional[str] = None) -> None:
    """Equipo y, con la rúbrica apagada, solo administradores (o 403)."""
    admin = await _equipo(current_user, org_id, db_session, course_uuid)
    ve = R.puede_ver(await R.config(org_id, db_session), True, admin)
    if not ve["preparar"]:
        raise HTTPException(status_code=403, detail="La rúbrica aún no está encendida")


@router.get("/rubrica/org/{org_id}", summary="La rúbrica: si está encendida, qué ve quien pregunta y los estándares.")
async def api_rubrica(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    _con_sesion(current_user)
    equipo, admin = await _roles(current_user, org_id, db_session)
    cfg = await R.config(org_id, db_session)
    return {**cfg, "puede": R.puede_ver(cfg, equipo, admin), "admin": admin, **R.catalogo()}


@router.put("/rubrica/org/{org_id}", summary="Enciende o apaga la rúbrica (administradores).")
async def api_rubrica_poner(
    org_id: int,
    data: RubricaConfigIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin(current_user, org_id, db_session)
    return await R.poner_activo(org_id, data.activo, data.desde, db_session)


@router.get("/semana/{semana_id}/rubrica", summary="La tarea con rúbrica de una semana (equipo).")
async def api_rubrica_semana(
    semana_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    try:
        s = await T.tarea(semana_id, db_session)
    except T.TareaError as exc:
        raise _error(exc)
    await _equipo(current_user, s.org_id, db_session, s.course_uuid)
    return {"rubrica": R.leer_tarea(getattr(s, "rubrica", ""))}


@router.put("/semana/{semana_id}/rubrica", summary="Guarda la tarea con rúbrica: sus cinco partes (equipo).")
async def api_rubrica_semana_poner(
    semana_id: int,
    data: RubricaTareaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    try:
        s = await T.tarea(semana_id, db_session)
    except T.TareaError as exc:
        raise _error(exc)
    await _puede_preparar(current_user, s.org_id, db_session, s.course_uuid)
    return await T.guardar_rubrica_tarea(s, data.model_dump(), db_session)


@router.put("/entrega/{entrega_id}/rubrica", summary="Puntúa una entrega con los 4 criterios de la rúbrica (equipo).")
async def api_rubrica_entrega(
    entrega_id: int,
    data: RubricaPuntosIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    e = await _entrega_del_equipo(entrega_id, current_user, db_session)
    t = await T.tarea(e.tarea_id, db_session)
    # La clase ya la ha mirado `_entrega_del_equipo`; aquí, que esté encendida.
    await _puede_preparar(current_user, t.org_id, db_session)
    return await T.puntuar_entrega(e, data.model_dump(), _nombre(current_user), db_session)


# ── La página «Tareas» (24/12/2026, services/tareas/pagina.py) ──────────────


async def _pagina(current_user, org_id: int, db_session: AsyncSession) -> dict:
    """Quién la ve (o 403): los administradores y, con la rúbrica encendida, el
    equipo. `poner`: quién pone la tarea en la clase de las tareas."""
    from src.services.equipo.monitores import fuera_de_sus_clases, es_monitor
    from src.services.tareas import pagina as PG

    await _puede_preparar(current_user, org_id, db_session)
    _, admin = await _roles(current_user, org_id, db_session)
    monitor = not admin and await es_monitor(current_user.id, org_id, db_session)
    poner = admin or not monitor
    if monitor:
        clase, _clases = await PG.clase_de_las_tareas(org_id, db_session)
        poner = bool(clase) and not await fuera_de_sus_clases(current_user.id, org_id, clase["uuid"], db_session)
    return {"admin": admin, "poner": poner, "monitor": monitor}


@router.get("/org/{org_id}/pagina", summary="«Tareas» · Esta semana: la tarea de la semana y el banco (equipo).")
async def api_pagina(
    org_id: int,
    lunes: str = "",
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import pagina as PG

    puede = await _pagina(current_user, org_id, db_session)
    return {**await PG.semana(org_id, lunes, puede["poner"], db_session), "puede": puede}


class ClaseTareasIn(BaseModel):
    course_uuid: str


@router.put("/org/{org_id}/pagina/clase", summary="De qué clase en directo cuelgan las tareas semanales (administradores).")
async def api_pagina_clase(
    org_id: int,
    data: ClaseTareasIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import pagina as PG

    await _admin(current_user, org_id, db_session)
    try:
        return await PG.elegir(org_id, data.course_uuid, db_session)
    except T.TareaError as exc:
        raise _error(exc)


@router.get("/org/{org_id}/progreso", summary="«Tareas» · Progreso: notas y estándares A1 de cada alumno (equipo).")
async def api_progreso(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import pagina as PG

    await _pagina(current_user, org_id, db_session)
    return await PG.progreso(org_id, db_session)


@router.get("/org/{org_id}/mi-tarea", summary="La tarea de la semana de quien pregunta, para su Inicio.")
async def api_mi_tarea(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.tareas import pagina as PG

    _con_sesion(current_user)
    equipo, admin = await _roles(current_user, org_id, db_session)
    if equipo or admin:
        return {"tarea": None}
    return await PG.para_el_alumno(org_id, current_user.id, db_session)
