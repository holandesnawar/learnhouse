"""
«Mijn eerste week» (10/11/2026): el reto personalizado de 7 días. La
explicación entera, en `src/services/reto/reto.py`.

- Las opciones del formulario, apuntarse, leer el plan y terminar un día:
  PÚBLICO (son leads, sin cuenta). Apuntarse lleva tope por IP y campo trampa;
  leer y terminar van con el enlace personal firmado.
- Mientras está cerrado (`services/reto/ajustes.py`), solo se apuntan los
  administradores, la lista de pruebas y el grupo Testers, y ven los siete días
  abiertos para revisarlo entero sin esperar una semana.
- Las grabaciones (`services/reto/voz.py`) van también con el enlace personal.
- La lista de quién lo ha empezado: la puerta de contactos (administradores y
  closer).
"""

from typing import Any, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.users import AnonymousUser, PublicUser
from src.security.auth import get_current_user
from src.services.reto import ajustes as A
from src.services.reto import contenido as C
from src.services.reto import reto as R
from src.services.reto import voz as Z
from src.services.security.rate_limiting import check_rate_limit, get_client_ip

router = APIRouter()


def _error(exc: R.RetoError) -> HTTPException:
    return HTTPException(status_code=exc.status, detail=exc.mensaje)


async def _en_pruebas(current_user, db_session: AsyncSession) -> bool:
    """Administradores, lista de pruebas y grupo Testers: entran con el reto
    cerrado y ven los siete días abiertos."""
    if isinstance(current_user, AnonymousUser):
        return False
    return await A.en_pruebas(int(getattr(current_user, "id", 0) or 0), db_session)


class AjustesIn(BaseModel):
    abierto: Optional[bool] = None
    salida: Optional[str] = None
    videos: Optional[dict] = None
    correos_systeme: Optional[bool] = None


class EmpezarIn(BaseModel):
    nombre: str = ""
    email: str = ""
    telefono: str = ""
    respuestas: dict = {}
    clave: str = ""
    recorrido: Any = ""
    referrer: str = ""
    utm_source: str = ""
    utm_medium: str = ""
    utm_campaign: str = ""
    utm_content: str = ""
    utm_term: str = ""
    utm_placement: str = ""
    # Campo trampa: una persona no lo ve; un robot lo rellena.
    website: str = ""


class DiaIn(BaseModel):
    dia: int


class RespuestasIn(BaseModel):
    respuestas: dict = {}


class RecuperarIn(BaseModel):
    email: str = ""
    final: str = ""


@router.get("/opciones", summary="Las preguntas del reto (público).")
async def api_opciones():
    return R.opciones()


@router.get("/estado", summary="Si está abierto, y si quien mira lo está probando (público).")
async def api_estado(current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    a = await A.ajustes(db_session)
    prueba = await _en_pruebas(current_user, db_session)
    return {"casa": a["casa"] or prueba, "abierto": a["abierto"], "salida": a["salida"] if a["salida"] > R.hoy_nl() else "", "prueba": prueba}


@router.get("/escuela", summary="La escuela por dentro (nombres y cifras) para enseñarla con candado a los invitados (público).")
async def api_escuela(request: Request, db_session: AsyncSession = Depends(get_db_session)):
    from src.services.reto import escuela as E

    permitido, _n, _espera = check_rate_limit(key=f"reto-escuela:{get_client_ip(request)}", max_attempts=120, window_seconds=3600)
    if not permitido:
        raise HTTPException(status_code=429, detail="Demasiadas peticiones. Prueba en un rato.")
    return await E.por_dentro(db_session)


@router.post("/empezar", summary="Apuntarse al reto y recibir el enlace personal (público).")
async def api_empezar(
    request: Request,
    datos: EmpezarIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    permitido, _n, espera = check_rate_limit(key=f"reto:{get_client_ip(request)}", max_attempts=10, window_seconds=3600)
    if not permitido:
        raise HTTPException(status_code=429, detail="Demasiados intentos. Vuelve a probar en unos minutos.", headers={"Retry-After": str(max(1, espera))})
    if datos.website.strip():
        return {"ok": True, "nuevo": False, "token": ""}
    cuerpo = datos.model_dump()
    if isinstance(cuerpo.get("recorrido"), list):
        cuerpo["recorrido"] = ",".join(str(x) for x in cuerpo["recorrido"])
    ajuste = await A.ajustes(db_session)
    prueba = False
    if not ajuste["abierto"] or (datos.clave and not ajuste["casa"]):
        prueba = await _en_pruebas(current_user, db_session)
        if not prueba:
            raise HTTPException(status_code=403, detail="El reto todavía no está abierto. Vuelve pronto.")
    try:
        return await R.empezar(cuerpo, db_session, prueba=prueba, salida=ajuste["salida"], correos_systeme=ajuste["correos_systeme"])
    except R.RetoError as exc:
        raise _error(exc)


class PreviaIn(BaseModel):
    respuestas: dict = {}


class FirmaIn(BaseModel):
    firma: str = ""


@router.post("/previa", summary="Su semana, antes de dejar los datos (público).")
async def api_previa(request: Request, body: PreviaIn):
    permitido, _n, _espera = check_rate_limit(key=f"reto-previa:{get_client_ip(request)}", max_attempts=120, window_seconds=3600)
    if not permitido:
        raise HTTPException(status_code=429, detail="Demasiadas peticiones. Prueba en un rato.")
    return R.previa(body.respuestas)


@router.get("/casa", summary="Lo que querría decir en cada sitio, con su neerlandés, y los países (público).")
async def api_casa():
    from src.services.reto.situaciones import DECIR

    return {"decir": DECIR, "origenes": [{"id": i, "nombre": es, "nl": nl} for i, es, nl in R.ORIGENES]}


@router.get("/mio", summary="El reto de quien ha entrado con su cuenta.")
async def api_mio(current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    if isinstance(current_user, AnonymousUser):
        return {"token": ""}
    return {"token": await R.mio(str(getattr(current_user, "email", "") or ""), db_session)}


@router.post("/confirmar", summary="Abrió el enlace de su correo (público).")
async def api_confirmar(body: FirmaIn, db_session: AsyncSession = Depends(get_db_session)):
    from src.services.reto.cuenta import confirmar

    try:
        return {"token": await confirmar(body.firma, db_session)}
    except R.RetoError as exc:
        raise _error(exc)


@router.post("/plan/{token}/reenviar", summary="Otra vez el correo para confirmar.")
async def api_reenviar(request: Request, token: str, db_session: AsyncSession = Depends(get_db_session)):
    _tope_ip(request, "reenviar", 5)
    await R.reenviar(token, db_session)
    return {"ok": True}


@router.get("/plan/{token}", summary="El plan de esa persona: sus siete días (con el enlace personal).")
async def api_plan(
    token: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    try:
        return await R.leer(token, db_session, todo=await _en_pruebas(current_user, db_session))
    except R.RetoError as exc:
        raise _error(exc)


@router.post("/plan/{token}/hecho", summary="Terminar un día.")
async def api_hecho(
    token: str,
    body: DiaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    try:
        return await R.terminar_dia(token, body.dia, db_session, todo=await _en_pruebas(current_user, db_session))
    except R.RetoError as exc:
        raise _error(exc)


@router.post("/plan/{token}/respuestas", summary="Las preguntas, de quien se apuntó en la web.")
async def api_respuestas(
    token: str,
    body: RespuestasIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    try:
        return await R.contestar(token, body.respuestas, db_session, todo=await _en_pruebas(current_user, db_session))
    except R.RetoError as exc:
        raise _error(exc)


@router.post("/recuperar", summary="Volver a entrar con el correo y el final del WhatsApp (público).")
async def api_recuperar(request: Request, body: RecuperarIn, db_session: AsyncSession = Depends(get_db_session)):
    import hashlib

    # Cuatro cifras se adivinan probando: pocos intentos por persona y por IP.
    quien = hashlib.sha256(body.email.strip().replace(" ", "+").lower().encode()).hexdigest()[:20]
    for clave, maximo in ((f"reto-recuperar:{quien}", 6), (f"reto-recuperar-ip:{get_client_ip(request)}", 20)):
        permitido, _n, _espera = check_rate_limit(key=clave, max_attempts=maximo, window_seconds=3600)
        if not permitido:
            raise HTTPException(status_code=429, detail="Demasiados intentos. Prueba dentro de una hora o escríbenos a info@holandesnawar.com.")
    try:
        return {"token": await R.recuperar(body.email, body.final, db_session)}
    except R.RetoError as exc:
        raise _error(exc)


@router.post("/plan/{token}/llamada", summary="Pulsó el botón de la llamada (para la ficha del closer).")
async def api_llamada(token: str, db_session: AsyncSession = Depends(get_db_session)):
    await R.pulso_la_llamada(token, db_session)
    return {"ok": True}


def _tope_ip(request: Request, que: str, maximo: int) -> None:
    permitido, _n, _espera = check_rate_limit(key=f"reto-{que}:{get_client_ip(request)}", max_attempts=maximo, window_seconds=3600)
    if not permitido:
        raise HTTPException(status_code=429, detail="Demasiadas grabaciones seguidas. Prueba en un rato.")


@router.post("/plan/{token}/corregir", summary="Corregir una frase dicha en voz alta (con el enlace personal). No se guarda.")
async def api_corregir(
    request: Request,
    token: str,
    es: str = Form(""),
    nl: str = Form(""),
    oyes: str = Form(""),
    audio: UploadFile = File(...),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.voz.correccion import TOPE_BYTES

    _tope_ip(request, "corregir", 200)
    contenido = await audio.read(TOPE_BYTES + 1)
    try:
        return await Z.corregir(token, contenido, audio.content_type or "", es, nl, oyes, db_session)
    except R.RetoError as exc:
        raise _error(exc)


@router.post("/plan/{token}/voz/{cual}", summary="Guardar la grabación del primer día o la del último.")
async def api_guardar_voz(
    request: Request,
    token: str,
    cual: str,
    segundos: float = Form(0),
    audio: UploadFile = File(...),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    _tope_ip(request, "voz", 40)
    todo = await _en_pruebas(current_user, db_session)
    contenido = await audio.read(Z.TOPE_BYTES + 1)
    try:
        return await Z.guardar(token, cual, contenido, audio.content_type or "", segundos, db_session, todo=todo)
    except R.RetoError as exc:
        raise _error(exc)


@router.get("/plan/{token}/voz/{cual}", summary="Oír su grabación (solo con el enlace personal).")
async def api_oir_voz(token: str, cual: str, db_session: AsyncSession = Depends(get_db_session)):
    email = R.email_de(token)
    fila = await R._la_fila(email, db_session) if email else None
    voces = Z.leer_voces(fila.voces) if fila is not None else {}
    archivo = Z.ruta(voces, cual) if cual in Z.CUALES else None
    if archivo is None:
        raise HTTPException(status_code=404, detail="Esa grabación ya no está.")
    return FileResponse(archivo, media_type=str(voces[cual].get("mime") or "audio/mp4").split(";")[0], headers={"Cache-Control": "private, no-store"})


@router.delete("/plan/{token}/voz", summary="Borrar mis grabaciones.")
async def api_borrar_voz(token: str, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    try:
        return await Z.borrar(token, db_session, todo=await _en_pruebas(current_user, db_session))
    except R.RetoError as exc:
        raise _error(exc)


async def _solo_admin(org_id: int, current_user, db_session: AsyncSession) -> None:
    from src.services.novedades.novedades import es_admin

    if isinstance(current_user, AnonymousUser) or not await es_admin(int(getattr(current_user, "id", 0) or 0), org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")


@router.get("/org/{org_id}/panel", summary="Panel → Ventas → Reto de 7 días (administradores).")
async def api_panel(org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(org_id, current_user, db_session)
    return {"ajustes": await A.ajustes(db_session), "guiones": C.GUIONES, "personas": await R.todos(db_session)}


@router.put("/org/{org_id}/panel", summary="Abrir o cerrar el reto, su día de salida y los vídeos (administradores).")
async def api_guardar_panel(org_id: int, datos: AjustesIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session)):
    await _solo_admin(org_id, current_user, db_session)
    try:
        return await A.guardar(org_id, db_session, **datos.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/org/{org_id}/personas", summary="Quién ha empezado el reto y cuántos días lleva.")
async def api_personas(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.orgs.acceso import exigir_acceso

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return {"personas": await R.todos(db_session)}
