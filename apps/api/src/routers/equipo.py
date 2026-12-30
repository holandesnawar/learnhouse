"""
La sala de profes (08/11/2026): el tablero de tareas del equipo y su manual.
La explicación entera está en `src/services/equipo/equipo.py`.

- Ver el equipo, las tareas y el manual; crear, mover y cambiar tareas: el
  equipo de clases (administradores, moderadores y profes, `STAFF_ROLE_IDS`).
- Borrar una tarea: quien la creó o un administrador.
- Escribir el manual: administradores.
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.users import AnonymousUser, PublicUser
from src.routers.salas import _roles
from src.security.auth import get_current_user
from src.services.equipo import equipo as E
from src.services.equipo import para_hoy as PH  # (registra la tabla seguimiento_contacto)
from src.services.equipo import pasos as PA  # (registra la tabla seguimiento_paso)
from src.services.equipo import seguimiento_alumnos as _seguimiento  # noqa: F401  (registra la tabla seguimiento_alumno)

router = APIRouter()


def _error(exc: E.EquipoError) -> HTTPException:
    return HTTPException(status_code=exc.status, detail=exc.mensaje)


async def _equipo(current_user, org_id: int, db_session: AsyncSession) -> bool:
    """El equipo de clases (o 403). Devuelve si además es administrador."""
    if isinstance(current_user, AnonymousUser) or not getattr(current_user, "id", 0):
        raise HTTPException(status_code=401, detail="Entra en la escuela")
    equipo, admin = await _roles(current_user, org_id, db_session)
    if not equipo:
        raise HTTPException(status_code=403, detail="Solo el equipo de la escuela")
    return admin


@router.get("/org/{org_id}/yo", summary="Quién soy en el equipo: administrador, profe o monitor.")
async def api_yo(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    """Para la barra de la escuela: a un monitor solo se le enseña la sala de
    profes (con su Spreekclub dentro)."""
    if isinstance(current_user, AnonymousUser) or not getattr(current_user, "id", 0):
        return {"equipo": False, "admin": False, "monitor": False}
    equipo, admin = await _roles(current_user, org_id, db_session)
    from src.services.equipo import espacios
    from src.services.equipo.monitores import es_monitor

    return {
        "equipo": equipo,
        "admin": admin,
        "monitor": bool(equipo and await es_monitor(current_user.id, org_id, db_session)),
        # Los dos espacios, Trabajo y Escuela (22/12/2026, en pruebas).
        "espacios": bool(equipo and await espacios.ve(current_user.id, org_id, db_session)),
    }


# ── Los dos espacios y el chat del equipo (22/12/2026, en pruebas) ───────────


async def _con_espacio(current_user, org_id: int, db_session: AsyncSession) -> bool:
    """Alguien del equipo con los dos espacios (o 403). Devuelve si es administrador."""
    from src.services.equipo import espacios

    admin = await _equipo(current_user, org_id, db_session)
    if not await espacios.ve(current_user.id, org_id, db_session):
        raise HTTPException(status_code=403, detail="Todavía está en pruebas")
    return admin


class EspaciosIn(BaseModel):
    pruebas: Optional[list[int]] = None
    todos: Optional[bool] = None


@router.get("/org/{org_id}/espacios", summary="Quién ve los dos espacios (administradores).")
async def api_espacios(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import espacios

    await _admin(current_user, org_id, db_session)
    aj = await espacios.ajuste(org_id, db_session)
    con = set(await espacios.con_espacio(org_id, db_session))
    gente = await E.miembros(org_id, db_session)
    return {
        "todos": aj["todos"],
        "personas": [
            {**m, "lo_ve": m["id"] in con, "siempre": m["rol"] == "Dirección"} for m in gente
        ],
    }


@router.put("/org/{org_id}/espacios", summary="Elegir quién ve los dos espacios (administradores).")
async def api_guardar_espacios(
    org_id: int,
    body: EspaciosIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import espacios

    await _admin(current_user, org_id, db_session)
    await espacios.guardar(org_id, db_session, pruebas=body.pruebas, todos=body.todos)
    return await api_espacios(org_id, current_user, db_session)


class CanalIn(BaseModel):
    nombre: Optional[str] = None
    descripcion: Optional[str] = None
    miembros: Optional[list[int]] = None


@router.get("/org/{org_id}/chat", summary="El chat del equipo: canales, conversaciones y a quién escribir.")
async def api_chat(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import chat_equipo

    admin = await _con_espacio(current_user, org_id, db_session)
    return {**await chat_equipo.lista(org_id, current_user, db_session), "admin": admin}


@router.post("/org/{org_id}/chat/directo/{otra_id}", summary="Abrir la conversación con un compañero.")
async def api_chat_directo(
    org_id: int,
    otra_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import chat_equipo

    await _con_espacio(current_user, org_id, db_session)
    try:
        return {"uuid": await chat_equipo.abrir_directo(org_id, current_user.id, otra_id, db_session)}
    except E.EquipoError as exc:
        raise _error(exc)


@router.post("/org/{org_id}/chat/canal", summary="Nuevo canal del equipo (administradores).")
async def api_chat_crear(
    org_id: int,
    body: CanalIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import chat_equipo

    await _admin(current_user, org_id, db_session)
    try:
        uuid = await chat_equipo.crear_canal(org_id, body.nombre, body.descripcion, body.miembros or [], current_user.id, db_session)
    except E.EquipoError as exc:
        raise _error(exc)
    return {"uuid": uuid}


@router.put("/org/{org_id}/chat/canal/{uuid}", summary="Cambiar el nombre o la descripción de un canal del equipo (administradores).")
async def api_chat_cambiar(
    org_id: int,
    uuid: str,
    body: CanalIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import chat_equipo

    await _admin(current_user, org_id, db_session)
    try:
        await chat_equipo.cambiar_canal(org_id, uuid, body.nombre, body.descripcion, current_user.id, db_session)
    except E.EquipoError as exc:
        raise _error(exc)
    return {"ok": True}


@router.delete("/org/{org_id}/chat/canal/{uuid}", summary="Borrar un canal del equipo con sus mensajes (administradores).")
async def api_chat_borrar(
    org_id: int,
    uuid: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import chat_equipo

    await _admin(current_user, org_id, db_session)
    try:
        await chat_equipo.borrar_canal(org_id, uuid, current_user.id, db_session)
    except E.EquipoError as exc:
        raise _error(exc)
    return {"ok": True}


class TareaIn(BaseModel):
    titulo: Optional[str] = None
    notas: Optional[str] = None
    estado: Optional[str] = None
    prioridad: Optional[str] = None
    fecha: Optional[str] = None
    asignado_id: Optional[int] = None
    course_uuid: Optional[str] = None
    orden: Optional[float] = None


class DocIn(BaseModel):
    titulo: Optional[str] = None
    seccion: Optional[str] = None
    texto: Optional[str] = None
    orden: Optional[float] = None
    # Procesos del equipo (24/11/2026).
    resumen: Optional[str] = None
    visible: Optional[str] = None
    asignados: Optional[list[int]] = None
    # Su ficha de una pantalla (30/12/2026).
    ficha: Optional[dict] = None


@router.get("/org/{org_id}", summary="La sala de profes: el equipo, sus tareas y el manual.")
async def api_sala_profes(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _equipo(current_user, org_id, db_session)
    from src.services.equipo.monitores import es_monitor

    monitor = await es_monitor(current_user.id, org_id, db_session)
    yo = {"id": current_user.id, "admin": admin, "monitor": monitor, "nombre": E.nombre_de(current_user)}
    from src.services.equipo import procesos as P

    gente = await P.miembros(org_id, db_session)
    # El manual son ya los procesos de todo el equipo (24/11/2026): también
    # el monitor ve los suyos y los que son para todos.
    manual = await P.listar(org_id, current_user.id, admin, db_session, gente)
    from src.services.equipo import tema_semana as TS

    try:
        tema = await TS.para_mi(org_id, db_session)
    except Exception:  # noqa: BLE001 — sin el tema, la sala sale igual
        tema = None
    if monitor:
        return {"yo": yo, "miembros": await E.miembros(org_id, db_session), "tareas": [], "manual": manual, "todo_el_equipo": gente, "tema_semana": tema}
    return {
        "yo": yo,
        "tema_semana": tema,
        "miembros": await E.miembros(org_id, db_session),
        "tareas": await E.listar_tareas(org_id, db_session),
        "manual": manual,
        "todo_el_equipo": gente,
    }


@router.get("/org/{org_id}/hoy", summary="Lo que tiene que hacer cada uno: módulos, tareas, procesos y correcciones.")
async def api_hoy(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import hoy
    from src.services.equipo.monitores import es_monitor

    admin = await _equipo(current_user, org_id, db_session)
    return await hoy.resumen(org_id, current_user.id, admin, await es_monitor(current_user.id, org_id, db_session), db_session)


class ModuloIn(BaseModel):
    persona_id: int
    si: bool = True


@router.put("/org/{org_id}/hoy/modulo/{tablero_id}", summary="Poner o quitar un módulo a una persona del equipo (administradores).")
async def api_asignar_modulo(
    org_id: int,
    tablero_id: int,
    body: ModuloIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import hoy

    await _admin(current_user, org_id, db_session)
    try:
        await hoy.asignar_modulo(org_id, tablero_id, body.persona_id, body.si, current_user, db_session)
    except E.EquipoError as exc:
        raise _error(exc)
    return await hoy.resumen(org_id, current_user.id, True, False, db_session)


class TemaIn(BaseModel):
    semana: str
    tema: str = ""
    nota: str = ""


@router.put("/org/{org_id}/tema-semana", summary="El tema de la semana de la sala de profes (administradores).")
async def api_tema_semana(
    org_id: int,
    datos: TemaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    if not await _equipo(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="El tema de la semana lo ponen los administradores")
    from src.services.equipo import tema_semana as TS

    try:
        return await TS.guardar(org_id, datos.semana, datos.tema, datos.nota, E.nombre_de(current_user), db_session)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


class SeguimientoIn(BaseModel):
    estado: Optional[str] = ""
    como_va: Optional[str] = ""
    necesita: Optional[str] = ""
    preocupa: Optional[str] = ""


async def _ve_seguimiento(current_user, org_id: int, db_session: AsyncSession) -> bool:
    """Las notas de seguimiento de los alumnos (03/12/2026): las leen los
    administradores y los monitores; nadie más (403). Devuelve si es
    administrador (el único que escribe)."""
    admin = await _equipo(current_user, org_id, db_session)
    if admin:
        return True
    from src.services.equipo.monitores import es_monitor

    if not await es_monitor(current_user.id, org_id, db_session):
        raise HTTPException(status_code=403, detail="El seguimiento de los alumnos solo lo ven los administradores y el monitor")
    return False


@router.get("/org/{org_id}/seguimiento", summary="Notas internas de cada alumno, semana a semana (administradores y monitor).")
async def api_seguimiento(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _ve_seguimiento(current_user, org_id, db_session)
    from src.services.equipo import seguimiento_alumnos as SA

    datos = await SA.para_ver(org_id, db_session)
    # Desde el 06/12/2026 escriben los dos: el administrador la nota de la
    # dirección y el monitor la suya propia.
    datos["puede_escribir"] = True
    datos["soy"] = {
        "id": int(current_user.id),
        "admin": admin,
        "monitor": not admin,
        # Para firmar los WhatsApp («soy Miguel»).
        "nombre": str(getattr(current_user, "first_name", "") or "").strip(),
    }
    return datos


class PasoIn(BaseModel):
    que: Optional[str] = ""
    tipo: Optional[str] = ""
    numero: Optional[int] = 0
    motivo: Optional[str] = ""
    quien_id: Optional[int] = None
    dia: Optional[str] = None
    hora: Optional[str] = None


class PasoHechoIn(BaseModel):
    resultado: Optional[str] = ""
    nota: Optional[str] = ""


@router.get("/org/{org_id}/seguimiento/mesa", summary="Cada alumno con cómo va, su próximo paso, sus tutorías y su historia (administradores y monitor).")
async def api_seguimiento_mesa(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _ve_seguimiento(current_user, org_id, db_session)
    nombre = str(getattr(current_user, "first_name", "") or "").strip()
    datos = await PA.mesa(org_id, db_session, admin, nombre)
    datos["soy"] = {"id": int(current_user.id), "admin": admin, "monitor": not admin, "nombre": nombre}
    return datos


@router.post("/org/{org_id}/seguimiento/{user_id}/pasos", summary="Poner el próximo paso o una tutoría a un alumno (administradores y monitor).")
async def api_paso_crear(
    org_id: int,
    user_id: int,
    datos: PasoIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _ve_seguimiento(current_user, org_id, db_session)
    try:
        return await PA.crear(org_id, user_id, datos.model_dump(), E.nombre_de(current_user), current_user.id, db_session)
    except PA.PasoError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje)


@router.put("/org/{org_id}/pasos/{paso_id}", summary="Cambiar el día, la hora o quién hace un paso (administradores y monitor).")
async def api_paso_cambiar(
    org_id: int,
    paso_id: int,
    datos: PasoIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _ve_seguimiento(current_user, org_id, db_session)
    try:
        return await PA.cambiar(org_id, paso_id, datos.model_dump(), db_session)
    except PA.PasoError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje)


@router.post("/org/{org_id}/pasos/{paso_id}/hecho", summary="Cerrar un paso con lo que pasó. Un profe, solo el suyo.")
async def api_paso_hecho(
    org_id: int,
    paso_id: int,
    datos: PasoHechoIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo.monitores import es_monitor

    manda = await _equipo(current_user, org_id, db_session) or await es_monitor(current_user.id, org_id, db_session)
    try:
        return await PA.hacer(org_id, paso_id, datos.model_dump(), E.nombre_de(current_user), current_user.id, manda, db_session)
    except PA.PasoError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje)


@router.delete("/org/{org_id}/pasos/{paso_id}", summary="Quitar un paso, hecho o no (administradores y monitor).")
async def api_paso_quitar(
    org_id: int,
    paso_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _ve_seguimiento(current_user, org_id, db_session)
    try:
        await PA.deshacer(org_id, paso_id, db_session)
    except PA.PasoError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje)
    return {"ok": True}


class ContactoIn(BaseModel):
    motivo: str
    canal: Optional[str] = ""
    resultado: str
    nota: Optional[str] = ""
    volver_el: Optional[str] = ""
    hito: Optional[int] = None


class AvisoDiarioIn(BaseModel):
    activo: bool


@router.get("/org/{org_id}/para-hoy", summary="A quién escribir hoy, por qué y qué hacer (administradores y monitor; el monitor, sin pagos).")
async def api_para_hoy(
    org_id: int,
    user_id: Optional[int] = None,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _ve_seguimiento(current_user, org_id, db_session)
    nombre = str(getattr(current_user, "first_name", "") or "").strip()
    datos = await PH.leer(org_id, db_session, admin, nombre, solo=user_id)
    datos["soy"] = {"id": int(current_user.id), "admin": admin, "nombre": nombre}
    datos["aviso"] = await PH.aviso_encendido(org_id, db_session)
    return datos


@router.put("/org/{org_id}/para-hoy/aviso", summary="Encender o apagar el aviso de cada mañana (administradores).")
async def api_para_hoy_aviso(
    org_id: int,
    datos: AvisoDiarioIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    if not await _ve_seguimiento(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo lo cambia un administrador")
    return {"aviso": await PH.encender_aviso(org_id, datos.activo, db_session)}


@router.post("/org/{org_id}/para-hoy/{user_id}", summary="Apuntar que se ha escrito, llamado o hablado con un alumno.")
async def api_para_hoy_apuntar(
    org_id: int,
    user_id: int,
    datos: ContactoIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _ve_seguimiento(current_user, org_id, db_session)
    try:
        return await PH.apuntar(org_id, user_id, datos.model_dump(), E.nombre_de(current_user), current_user.id, admin, db_session)
    except PH.ParaHoyError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje)


@router.delete("/org/{org_id}/para-hoy/contacto/{contacto_id}", summary="Deshacer un contacto apuntado.")
async def api_para_hoy_borrar(
    org_id: int,
    contacto_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _ve_seguimiento(current_user, org_id, db_session)
    try:
        await PH.borrar(org_id, contacto_id, current_user.id, admin, db_session)
    except PH.ParaHoyError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje)
    return {"ok": True}


@router.get("/org/{org_id}/alumnos/progreso", summary="Progreso de cada alumno, solo para mirar y sin datos de contacto (administradores y monitor).")
async def api_alumnos_progreso(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _ve_seguimiento(current_user, org_id, db_session)
    from src.services.equipo import alumnos_monitor as AM

    return await AM.progreso(org_id, db_session)


@router.get("/org/{org_id}/alumnos/camino", summary="El camino de 16 semanas de cada alumno, solo para mirar (administradores y monitor).")
async def api_alumnos_camino(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _ve_seguimiento(current_user, org_id, db_session)
    from src.services.equipo import alumnos_monitor as AM

    return await AM.camino(org_id, db_session)


@router.put("/org/{org_id}/seguimiento/{user_id}/{semana}", summary="Poner o quitar la nota de un alumno esa semana (la de la dirección, administradores; la suya, el monitor).")
async def api_guardar_seguimiento(
    org_id: int,
    user_id: int,
    semana: str,
    datos: SeguimientoIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _ve_seguimiento(current_user, org_id, db_session)
    from src.services.equipo import seguimiento_alumnos as SA

    try:
        nota = await SA.guardar(
            org_id, user_id, semana, datos.model_dump(), E.nombre_de(current_user), current_user.id, db_session, como_monitor=not admin
        )
    except SA.SeguimientoError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje)
    return {"nota": nota}


@router.post("/org/{org_id}/tareas", summary="Nueva tarea del equipo.")
async def api_crear_tarea(
    org_id: int,
    datos: TareaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _equipo(current_user, org_id, db_session)
    try:
        return await E.crear_tarea(org_id, datos.model_dump(exclude_none=True), current_user, db_session)
    except E.EquipoError as exc:
        raise _error(exc)


@router.put("/org/{org_id}/tareas/{tarea_id}", summary="Cambiar o mover una tarea del equipo.")
async def api_cambiar_tarea(
    org_id: int,
    tarea_id: int,
    datos: TareaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _equipo(current_user, org_id, db_session)
    try:
        return await E.cambiar_tarea(org_id, tarea_id, datos.model_dump(exclude_unset=True), db_session)
    except E.EquipoError as exc:
        raise _error(exc)


@router.delete("/org/{org_id}/tareas/{tarea_id}", summary="Borrar una tarea (quien la creó o un administrador).")
async def api_borrar_tarea(
    org_id: int,
    tarea_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    admin = await _equipo(current_user, org_id, db_session)
    try:
        await E.borrar_tarea(org_id, tarea_id, current_user.id, admin, db_session)
    except E.EquipoError as exc:
        raise _error(exc)
    return {"ok": True}


async def _admin(current_user, org_id: int, db_session: AsyncSession) -> None:
    """Escribir los procesos: administradores (24/11/2026: también los ve el
    closer, así que la puerta ya no es la del equipo de clases)."""
    if isinstance(current_user, AnonymousUser) or not getattr(current_user, "id", 0):
        raise HTTPException(status_code=401, detail="Entra en la escuela")
    from src.services.equipo import procesos as P

    if not (await P.quien_soy(current_user, org_id, db_session))["admin"]:
        raise HTTPException(status_code=403, detail="Los procesos los escriben los administradores")


# ── Procesos del equipo (24/11/2026): todo el equipo, closers incluidos ──


async def _ve_procesos(current_user, org_id: int, db_session: AsyncSession) -> dict:
    if isinstance(current_user, AnonymousUser) or not getattr(current_user, "id", 0):
        raise HTTPException(status_code=401, detail="Entra en la escuela")
    from src.services.equipo import procesos as P

    yo = await P.quien_soy(current_user, org_id, db_session)
    if not yo["equipo"]:
        raise HTTPException(status_code=403, detail="Solo el equipo de la escuela")
    return yo


@router.get("/org/{org_id}/procesos", summary="Los procesos del equipo (SOP) que ve esta persona.")
async def api_procesos(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import procesos as P

    yo = await _ve_procesos(current_user, org_id, db_session)
    gente = await P.miembros(org_id, db_session)
    return {
        "yo": {"id": current_user.id, "admin": yo["admin"], "closer": yo["closer"], "nombre": E.nombre_de(current_user)},
        "miembros": gente,
        "procesos": await P.listar(org_id, current_user.id, yo["admin"], db_session, gente),
    }


@router.post("/org/{org_id}/procesos/{doc_id}/leido", summary="«Lo he leído».")
async def api_leido(
    org_id: int,
    doc_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import procesos as P

    yo = await _ve_procesos(current_user, org_id, db_session)
    try:
        return await P.marcar_leido(org_id, doc_id, current_user, yo["admin"], True, db_session)
    except E.EquipoError as exc:
        raise _error(exc)


@router.delete("/org/{org_id}/procesos/{doc_id}/leido", summary="Quitar «Lo he leído».")
async def api_no_leido(
    org_id: int,
    doc_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import procesos as P

    yo = await _ve_procesos(current_user, org_id, db_session)
    try:
        return await P.marcar_leido(org_id, doc_id, current_user, yo["admin"], False, db_session)
    except E.EquipoError as exc:
        raise _error(exc)


@router.post("/org/{org_id}/manual", summary="Nueva página del manual (administradores).")
async def api_crear_doc(
    org_id: int,
    datos: DocIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin(current_user, org_id, db_session)
    from src.services.equipo import procesos as P

    try:
        return await P.guardar(org_id, None, datos.model_dump(exclude_none=True), current_user, db_session)
    except E.EquipoError as exc:
        raise _error(exc)


@router.post("/org/{org_id}/manual/plantilla", summary="Empezar el manual con la plantilla (solo si está vacío).")
async def api_plantilla(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin(current_user, org_id, db_session)
    try:
        await E.sembrar_plantilla(org_id, current_user, db_session)
        from src.services.equipo import procesos as P

        return {"manual": await P.listar(org_id, current_user.id, True, db_session)}
    except E.EquipoError as exc:
        raise _error(exc)


@router.put("/org/{org_id}/manual/{doc_id}", summary="Cambiar una página del manual (administradores).")
async def api_cambiar_doc(
    org_id: int,
    doc_id: int,
    datos: DocIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin(current_user, org_id, db_session)
    from src.services.equipo import procesos as P

    try:
        return await P.guardar(org_id, doc_id, datos.model_dump(exclude_unset=True), current_user, db_session)
    except E.EquipoError as exc:
        raise _error(exc)


@router.delete("/org/{org_id}/manual/{doc_id}", summary="Borrar una página del manual (administradores).")
async def api_borrar_doc(
    org_id: int,
    doc_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin(current_user, org_id, db_session)
    try:
        await E.borrar_doc(org_id, doc_id, db_session)
    except E.EquipoError as exc:
        raise _error(exc)
    return {"ok": True}


# ── Carpetas de Procesos (16/12/2026): crear, cambiar el nombre, borrar ──


class CarpetaIn(BaseModel):
    ruta: str = ""
    de: str = ""
    a: str = ""


async def _carpetas_y_procesos(org_id: int, current_user, db_session: AsyncSession) -> dict:
    from src.services.equipo import carpetas_procesos as C
    from src.services.equipo import procesos as P

    return {
        "carpetas": await C.listar(org_id, db_session),
        "procesos": await P.listar(org_id, current_user.id, True, db_session),
    }


@router.get("/org/{org_id}/procesos/carpetas", summary="Las carpetas de Procesos creadas a mano.")
async def api_carpetas(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import carpetas_procesos as C

    await _ve_procesos(current_user, org_id, db_session)
    return {"carpetas": await C.listar(org_id, db_session)}


@router.post("/org/{org_id}/procesos/carpetas", summary="Nueva carpeta de Procesos (administradores).")
async def api_crear_carpeta(
    org_id: int,
    datos: CarpetaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin(current_user, org_id, db_session)
    from src.services.equipo import carpetas_procesos as C

    try:
        await C.crear(org_id, datos.ruta, db_session)
    except E.EquipoError as exc:
        raise _error(exc)
    return await _carpetas_y_procesos(org_id, current_user, db_session)


@router.put("/org/{org_id}/procesos/carpetas", summary="Cambiar el nombre de una carpeta o moverla (administradores).")
async def api_renombrar_carpeta(
    org_id: int,
    datos: CarpetaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin(current_user, org_id, db_session)
    from src.services.equipo import carpetas_procesos as C

    try:
        await C.renombrar(org_id, datos.de, datos.a, db_session)
    except E.EquipoError as exc:
        raise _error(exc)
    return await _carpetas_y_procesos(org_id, current_user, db_session)


@router.delete("/org/{org_id}/procesos/carpetas", summary="Borrar una carpeta sin procesos (administradores).")
async def api_borrar_carpeta(
    org_id: int,
    ruta: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin(current_user, org_id, db_session)
    from src.services.equipo import carpetas_procesos as C

    try:
        await C.borrar(org_id, ruta, db_session)
    except E.EquipoError as exc:
        raise _error(exc)
    return await _carpetas_y_procesos(org_id, current_user, db_session)
