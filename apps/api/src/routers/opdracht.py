"""
El reto de la semana (23/12/2026, EN PRUEBAS). La lógica y quién puede qué, en
`src/services/opdracht/opdracht.py` (leer su cabecera).
"""

import json
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.users import AnonymousUser, PublicUser
from src.routers.tareas import _leer_audio, _nombre_para_el_alumno
from src.security.auth import get_current_user
from src.services.opdracht import opdracht as O
from src.services.tareas.tareas import TareaError

router = APIRouter()


def _error(exc: TareaError) -> HTTPException:
    return HTTPException(status_code=exc.status, detail=exc.mensaje)


async def _puede(user, org_id: int, db: AsyncSession, que: str) -> dict:
    if isinstance(user, AnonymousUser) or not getattr(user, "id", 0):
        raise HTTPException(status_code=401, detail="Entra a la escuela primero")
    p = await O.acceso(user.id, org_id, db)
    if not p[que]:
        raise HTTPException(status_code=403, detail="Esto aún no está abierto")
    return p


async def _entrega(entrega_id: int, user, db: AsyncSession, que: str = "") -> tuple[O.OpdrachtEntrega, str, dict]:
    """La entrega y desde qué lado la mira. Suya: lado «alumno» (salvo que se
    pida algo del equipo). Ajena: solo quien corrige."""
    if isinstance(user, AnonymousUser) or not getattr(user, "id", 0):
        raise HTTPException(status_code=401, detail="Entra a la escuela primero")
    try:
        e = await O.entrega(entrega_id, db)
    except TareaError as exc:
        raise _error(exc)
    p = await O.acceso(user.id, e.org_id, db)
    if que:
        if not p[que]:
            raise HTTPException(status_code=403, detail="Solo lo puede hacer un profe")
        return e, "equipo", p
    if e.user_id == user.id:
        return e, "alumno", p
    if not p["corrige"]:
        raise HTTPException(status_code=403, detail="Esa entrega no es tuya")
    return e, "equipo", p


def _lista(texto: str) -> list:
    try:
        v = json.loads(texto or "[]")
    except ValueError:
        return []
    return v if isinstance(v, list) else []


@router.get("/org/{org_id}/yo", summary="¿Tengo el reto de la semana?")
async def api_yo(org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    return await O.acceso(getattr(current_user, "id", 0) or 0, org_id, db_session)


# ── El alumno ───────────────────────────────────────────────────────────────


@router.get("/org/{org_id}/mio", summary="Mi reto de esta semana, los de antes y mi progreso.")
async def api_mio(org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    p = await O.acceso(getattr(current_user, "id", 0) or 0, org_id, db_session)
    if not p["alumno"]:
        return {"ve": False}
    return {"ve": True, **await O.mio(org_id, current_user.id, db_session)}


@router.get("/org/{org_id}/semana/{semana_id}", summary="Un reto con mi entrega y el chat con mi profe.")
async def api_detalle(org_id: int, semana_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    p = await _puede(current_user, org_id, db_session, "alumno")
    try:
        return await O.detalle(org_id, semana_id, current_user.id, p["equipo"], db_session)
    except TareaError as exc:
        raise _error(exc)


@router.post("/org/{org_id}/semana/{semana_id}/entregar", summary="Entregar (o cambiar) mi reto.")
async def api_entregar(
    org_id: int,
    semana_id: int,
    nivel: str = Form("facil"),
    texto: str = Form(""),
    # [{turno, seg}], en el mismo orden que `audios`.
    turnos: str = Form("[]"),
    # Los turnos de la entrega de antes que se quedan como están.
    quedan: str = Form("[]"),
    audios: list[UploadFile] = File(default=[]),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _puede(current_user, org_id, db_session, "alumno")
    grabados: dict[int, tuple[str, bytes, int]] = {}
    for t, a in zip(_lista(turnos)[:12], audios[:12]):
        leido = await _leer_audio(a)
        if leido and isinstance(t, dict) and isinstance(t.get("turno"), int):
            grabados[t["turno"]] = (*leido, int(t.get("seg") or 0))
    try:
        s, o = await O._semana(semana_id, org_id, db_session)
        e = await O.entregar(s, o, current_user.id, nivel, texto, grabados, [x for x in _lista(quedan) if isinstance(x, int)], db_session)
        return {"ok": True, "entrega": await O.entrega_dict(e, org_id, db_session)}
    except TareaError as exc:
        raise _error(exc)


@router.post("/entrega/{entrega_id}/palabra/{n}", summary="He practicado esa palabra.")
async def api_palabra(entrega_id: int, n: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    e, lado, _p = await _entrega(entrega_id, current_user, db_session)
    if lado != "alumno":
        raise HTTPException(status_code=403, detail="Esa entrega no es tuya")
    try:
        await O.palabra_hecha(e, n, db_session)
    except TareaError as exc:
        raise _error(exc)
    return {"ok": True}


# ── El chat (los dos lados) ─────────────────────────────────────────────────


@router.post("/entrega/{entrega_id}/mensaje", summary="Escribir (o mandar una nota de voz) en el chat del reto.")
async def api_mensaje(
    entrega_id: int,
    texto: str = Form(""),
    audio_seg: int = Form(0),
    # Un administrador que prueba su propio reto escribe como profe desde Trabajo.
    como_profe: bool = Form(False),
    audio: Optional[UploadFile] = File(None),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    e, lado, _p = await _entrega(entrega_id, current_user, db_session, "corrige" if como_profe else "")
    try:
        await O.escribir(e, lado, current_user.id, _nombre_para_el_alumno(current_user), texto, await _leer_audio(audio), audio_seg, db_session)
        return {"ok": True, "entrega": await O.entrega_dict(e, e.org_id, db_session)}
    except TareaError as exc:
        raise _error(exc)


@router.post("/entrega/{entrega_id}/vista", summary="He visto lo último del chat.")
async def api_vista(entrega_id: int, como_profe: bool = False, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    e, lado, _p = await _entrega(entrega_id, current_user, db_session, "corrige" if como_profe else "")
    await O.marcar_vista(e, lado, db_session)
    return {"ok": True}


@router.get("/audio/{entrega_id}/{donde}/{n}", summary="Una grabación: del alumno (clip), de una palabra o del chat.")
async def api_audio(entrega_id: int, donde: str, n: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    e, _lado, _p = await _entrega(entrega_id, current_user, db_session)
    encontrado = await O.audio_de(e, donde, n, db_session)
    if encontrado is None:
        raise HTTPException(status_code=404, detail="No hay grabación")
    ruta, mime = encontrado
    return FileResponse(ruta, media_type=mime, headers={"Cache-Control": "private, no-store"})


# ── El equipo ───────────────────────────────────────────────────────────────


@router.get("/org/{org_id}/equipo", summary="Lo que espera corrección, quién falta, las semanas y el banco.")
async def api_equipo(org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    p = await _puede(current_user, org_id, db_session, "equipo")
    return await O.panel_equipo(org_id, db_session, p)


@router.get("/entrega/{entrega_id}", summary="Una entrega para corregirla (profes).")
async def api_para_corregir(entrega_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    e, _lado, _p = await _entrega(entrega_id, current_user, db_session, "corrige")
    return await O.para_corregir(e, db_session)


@router.post("/entrega/{entrega_id}/corregir", summary="Corregir: puntos, palabras para repetir y nota de voz (profes).")
async def api_corregir(
    entrega_id: int,
    puntos: str = Form("{}"),
    # [{nl, seg, audio: posición en `palabras_audio` o null}]
    palabras: str = Form("[]"),
    texto: str = Form(""),
    audio_seg: int = Form(0),
    audio: Optional[UploadFile] = File(None),
    palabras_audio: list[UploadFile] = File(default=[]),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    e, _lado, _p = await _entrega(entrega_id, current_user, db_session, "corrige")
    try:
        notas = json.loads(puntos or "{}")
    except ValueError:
        notas = {}
    voces = [await _leer_audio(a) for a in palabras_audio[: O.MAX_PALABRAS]]
    lista = []
    for x in _lista(palabras)[: O.MAX_PALABRAS]:
        if isinstance(x, dict):
            i = x.get("audio")
            lista.append({"nl": x.get("nl"), "seg": x.get("seg"), "audio": voces[i] if isinstance(i, int) and 0 <= i < len(voces) else None})
    try:
        e = await O.corregir(
            e, notas if isinstance(notas, dict) else {}, lista, texto, await _leer_audio(audio), audio_seg, current_user.id,
            _nombre_para_el_alumno(current_user), db_session,
        )
        return {"ok": True, "entrega": await O.entrega_dict(e, e.org_id, db_session)}
    except TareaError as exc:
        raise _error(exc)


class SemanaIn(BaseModel):
    lunes: str
    opdracht_id: Optional[int] = None


class RetoIn(BaseModel):
    datos: Optional[dict] = None
    revisado: Optional[bool] = None


@router.put("/org/{org_id}/semana", summary="Poner o quitar el reto de una semana (administradores).")
async def api_programar(org_id: int, data: SemanaIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _puede(current_user, org_id, db_session, "admin")
    try:
        return await O.programar(org_id, data.lunes, data.opdracht_id, db_session)
    except TareaError as exc:
        raise _error(exc)


@router.post("/org/{org_id}/rellenar", summary="Programar las próximas 15 semanas con el banco (administradores).")
async def api_rellenar(org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _puede(current_user, org_id, db_session, "admin")
    return await O.rellenar(org_id, db_session)


@router.put("/org/{org_id}/reto/{opdracht_id}", summary="Cambiar un reto del banco o darlo por revisado (profes).")
async def api_guardar_reto(org_id: int, opdracht_id: int, data: RetoIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _puede(current_user, org_id, db_session, "corrige")
    try:
        return await O.guardar_reto(org_id, opdracht_id, db_session, data.datos, data.revisado, _nombre_para_el_alumno(current_user) or "El equipo")
    except TareaError as exc:
        raise _error(exc)
