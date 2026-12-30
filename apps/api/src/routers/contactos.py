"""
Contactos — la ficha de cada persona que ha tratado con la escuela.

Dos puertas:
- `POST /evento`: la web (nawar-web) avisa de un alta que no tiene tabla
  propia (guías, Instagram…). Pública como `/payments/solicitudes`, pero con
  un candado opcional: si `LEARNHOUSE_WEB_TOKEN` está puesta en Railway, hace
  falta la cabecera `X-Web-Token` con el mismo valor (y `SCHOOL_WEB_TOKEN` en
  Vercel). Sin la variable, entra sin candado, como hoy las solicitudes.
  ⚠️ La cabecera va con GUIONES: nginx tira las que llevan `_`.
- `GET /org/{org_id}…`: la lista y el detalle, solo administradores.
"""

import hmac
import logging
import os
from typing import Optional

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile
from pydantic import BaseModel
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.contact_event import ContactEventCreate
from src.db.users import AnonymousUser, PublicUser
from src.security.auth import get_current_user
from src.services.contactos.contactos import (
    borrar_contacto,
    detalle_contacto,
    listar_contactos,
    registrar_evento,
)
from src.services.contactos.agenda import agenda
from src.services.contactos.resultado_llamada import (
    devolver_cita,
    guardar_google,
    guardar_resultado,
    leer_google,
    quitar_cita,
    resultados,
    separar_quitadas,
)
from src.services.contactos.embudo_agendar import embudo_agendar
from src.services.contactos.metricas import excluir, volver_a_contar
from src.services.contactos.guion import guardar_enfoque, guardar_guion, leer_enfoque, leer_guion
from src.services.contactos.seguimiento import (
    anadir_nota,
    borrar_nota,
    fecha_valida,
    poner_recordatorio,
    resumen_seguimiento,
    seguimiento_de,
    todos_los_recordatorios,
)
from src.services.contactos.llamadas import listar_llamadas, marcar_llamada
from src.services.contactos.templadas import (
    actualizar_templada,
    crear_templada,
    listar_templadas,
    mandar_a_templadas,
    quitar_templada,
)
from src.security.rbac.constants import CLOSER_ROLE_ID
from src.services.orgs.acceso import exigir_acceso, rol_en_la_escuela
from src.services.orgs.orgs import rbac_check
from src.db.organizations import Organization

logger = logging.getLogger(__name__)

router = APIRouter()


def _candado_web(request: Request) -> None:
    esperado = (os.environ.get("LEARNHOUSE_WEB_TOKEN") or "").strip()
    if not esperado:
        return
    dado = (request.headers.get("X-Web-Token") or "").strip()
    if not dado or not hmac.compare_digest(dado, esperado):
        raise HTTPException(status_code=401, detail="Token de la web incorrecto")


@router.post(
    "/paso",
    status_code=204,
    summary="La web avisa de hasta dónde llega una visita de un embudo (sin datos personales).",
    description=(
        "Público. Lo manda el navegador directamente, como texto (así no hay "
        "consulta previa de CORS): `{s: sesión al azar, e: embudo, p: paso, v: % "
        "del vídeo, utm_…}`. Ver services/contactos/embudo_visitas.py."
    ),
)
async def api_paso(request: Request, db_session: AsyncSession = Depends(get_db_session)):
    import json

    from fastapi import Response

    from src.services.contactos.embudo_visitas import apuntar_paso
    from src.services.security.rate_limiting import check_rate_limit, get_client_ip

    permitido, _, _ = check_rate_limit(f"embudo-paso:{get_client_ip(request)}", 300, 3600)
    if permitido:
        try:
            datos = json.loads((await request.body())[:4000] or b"{}")
            if isinstance(datos, dict):
                await apuntar_paso(datos, db_session)
        except Exception:  # noqa: BLE001
            # Es un contador: un fallo aquí no le importa a quien navega.
            logger.warning("No se pudo apuntar un paso del embudo", exc_info=True)
    return Response(status_code=204)


@router.post(
    "/visita",
    status_code=204,
    summary="La web avisa de una página vista (sin datos personales), para la analítica del panel.",
    description=(
        "Público. Lo manda el navegador directamente, como texto (sin consulta "
        "previa de CORS): `{s: sesión al azar, h: web, r: página, ref: web de "
        "origen, w: ancho de pantalla, utm_…}`. Ver services/stats/analitica.py."
    ),
)
async def api_visita(request: Request, db_session: AsyncSession = Depends(get_db_session)):
    import json

    from fastapi import Response

    from src.services.security.rate_limiting import check_rate_limit, get_client_ip
    from src.services.stats.analitica import apuntar_visita

    permitido, _, _ = check_rate_limit(f"web-visita:{get_client_ip(request)}", 900, 3600)
    if permitido:
        try:
            datos = json.loads((await request.body())[:4000] or b"{}")
            if isinstance(datos, dict):
                await apuntar_visita(datos, request.headers.get("user-agent") or "", db_session)
        except Exception:  # noqa: BLE001
            # Es un contador: un fallo aquí no le importa a quien navega.
            logger.warning("No se pudo apuntar una visita de la web", exc_info=True)
    return Response(status_code=204)


@router.post(
    "/calendly/aviso",
    summary="Calendly avisa de una reserva (firmado). Manda el correo de Rida una vez por persona.",
    description=(
        "Público, pero solo vale con la firma de Calendly (`Calendly-Webhook-Signature`, "
        "con la clave que la escuela le dio al conectarlo). 401 sin firma válida; 503 si "
        "hay que reintentar. Ver services/contactos/correo_reserva.py."
    ),
)
async def api_calendly_aviso(request: Request, db_session: AsyncSession = Depends(get_db_session)):
    from src.services.contactos.correo_reserva import atender_aviso

    cuerpo = (await request.body())[:200_000]
    try:
        hecho = await atender_aviso(cuerpo, request.headers.get("calendly-webhook-signature", ""), db_session)
    except PermissionError:
        raise HTTPException(status_code=401, detail="Firma no válida")
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo atender un aviso de Calendly")
        raise HTTPException(status_code=503, detail="Inténtalo más tarde")
    return {"ok": True, "hecho": hecho}


class Confirmacion(BaseModel):
    c: str = ""


def _con_tope(request: Request, que: str, cuantas: int) -> None:
    from src.services.security.rate_limiting import check_rate_limit, get_client_ip

    permitido, _n, espera = check_rate_limit(key=f"{que}:{get_client_ip(request)}", max_attempts=cuantas, window_seconds=3600)
    if not permitido:
        raise HTTPException(status_code=429, detail="Demasiados intentos. Prueba dentro de un rato.", headers={"Retry-After": str(espera or 60)})


@router.get("/confirmar-llamada", summary="Qué enseña la página de confirmar una llamada (público, con enlace firmado). Mirar no confirma.")
async def api_ver_confirmacion(request: Request, c: str = "", db_session: AsyncSession = Depends(get_db_session)):
    from src.services.contactos.confirmar_enlace import ver

    _con_tope(request, "confirmar-ver", 120)
    return await ver(c[:200], db_session)


@router.post("/confirmar-llamada", summary="La persona confirma su llamada con el botón (público, con enlace firmado).")
async def api_confirmar_ella(request: Request, data: Confirmacion, db_session: AsyncSession = Depends(get_db_session)):
    from src.services.contactos.confirmar_enlace import confirmar_ella

    _con_tope(request, "confirmar-llamada", 30)
    return await confirmar_ella(data.c[:200], db_session)


@router.post(
    "/evento",
    summary="La web avisa de algo que hizo una persona (guía descargada, DM…).",
)
async def api_evento(
    request: Request,
    data: ContactEventCreate,
    db_session: AsyncSession = Depends(get_db_session),
):
    _candado_web(request)
    fila = await registrar_evento(data, db_session)
    respuesta = {"ok": True, "id": fila.id}
    try:
        from src.services.stats.meta_compras import guardar_permiso

        await guardar_permiso(str(data.email), data.permiso, db_session)
    except Exception:  # noqa: BLE001
        # El lead ya está guardado: esto es solo para medir los anuncios.
        logger.warning("No se pudo guardar el permiso de publicidad", exc_info=True)
    return respuesta


class PedidoAsesor(BaseModel):
    nombre: str = ""
    telefono: str = ""
    #: Qué busca con la formación (la segunda pantalla). Vacío en el primer aviso.
    busca: str = ""
    recorrido: list[str] = []
    referrer: str = ""
    utm_source: str = ""
    utm_medium: str = ""
    utm_campaign: str = ""
    utm_content: str = ""
    utm_term: str = ""
    utm_placement: str = ""


@router.post("/asesor", summary="La web avisa de quien pide hablar con un asesor (nombre y teléfono, sin correo).")
async def api_asesor(request: Request, data: PedidoAsesor, db_session: AsyncSession = Depends(get_db_session)):
    _candado_web(request)
    from src.services.contactos.asesor import dejar_datos

    try:
        return await dejar_datos(data.model_dump(), db_session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get(
    "/org/{org_id}",
    summary="Todos los contactos, una ficha por persona, el más reciente primero.",
)
async def api_contactos(
    request: Request,
    org_id: int,
    q: str = "",
    limit: int = 300,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    # Administradores y el closer (CONTACTOS_ROLE_IDS). El profe no: no vende.
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    # El closer ve los mismos contactos que el administrador (03/11, usuario:
    # "lo de contactos lo deberían ver los closers también"). Del 24/09 al
    # 03/11 solo le llegaban las matrículas (`solo_matriculas`, que sigue en
    # `listar_contactos` por si se vuelve a querer). Lo que es de
    # administradores (borrar, quitar de los números) lo siguen cerrando sus
    # propias rutas.
    # Los nombres de la escuela para los anuncios (Panel → Anuncios), para
    # que el origen de cada contacto diga el mismo nombre que la ficha.
    try:
        from src.services.panel.ads import leer_nombres

        nombres = await leer_nombres(org_id, db_session)
    except Exception:
        nombres = None
    datos = await listar_contactos(q, min(max(limit, 1), 20000), db_session, nombres_anuncios=nombres)
    # Qué ve cada closer (05/11, `alcance.py`).
    filtro = await _filtro(current_user, org_id, db_session)
    if filtro:
        datos["contactos"] = [c for c in datos.get("contactos") or [] if filtro.ve_correo(c.get("email") or "")]
        datos["mostrados"] = len(datos["contactos"])
        datos["total"] = min(int(datos.get("total") or 0), datos["mostrados"]) if q else datos["mostrados"]
    return datos


@router.get(
    "/org/{org_id}/numeros",
    summary="Cuántos leads y matrículas en 7 y 30 días y cuántos esperan una llamada (administradores).",
)
async def api_numeros(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    # Lo cuenta el servidor sobre TODA la gente. Hasta el 25/12/2026 lo contaba
    # la pantalla sobre las 500 personas más recientes: con más, la cifra mentía.
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.contactos.contactos import numeros_de_leads

    return await numeros_de_leads(org_id, current_user.id, db_session)


@router.get(
    "/org/{org_id}/llamadas",
    summary="Quién ha pedido una llamada (la cualificación de /agendar), con sus respuestas.",
)
async def api_llamadas(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    llamadas = await listar_llamadas(db_session)
    filtro = await _filtro(current_user, org_id, db_session)
    if filtro:
        llamadas = [l for l in llamadas if filtro.ve_correo(l.get("email") or "")]
    return {"llamadas": llamadas}


# ── Llamadas templadas (closer y administradores) ──────────────────────────


@router.get("/org/{org_id}/templadas", summary="Gente que mostró interés y se quedó ahí: las automáticas y las de mano.")
async def api_templadas(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    datos = await listar_templadas(db_session)
    filtro = await _filtro(current_user, org_id, db_session)
    if filtro:
        for clave in ("pendientes", "cerradas"):
            datos[clave] = [t for t in datos.get(clave) or [] if filtro.ve_correo(t.get("email") or "")]
    return datos


class Templada(BaseModel):
    nombre: Optional[str] = None
    telefono: Optional[str] = None
    email: Optional[str] = None
    notas: Optional[str] = None
    estado: Optional[str] = None
    # caliente · templado · frio, o "" para volver a la automática.
    temperatura: Optional[str] = None


def _respuesta_templada(r: dict) -> dict:
    if not r.get("ok"):
        raise HTTPException(status_code=r.get("codigo", 400), detail=r.get("motivo"))
    return r


@router.post("/org/{org_id}/templadas", summary="Apunta a mano a alguien para llamar.")
async def api_nueva_templada(
    request: Request,
    org_id: int,
    data: Templada,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return _respuesta_templada(
        await crear_templada(data.model_dump(exclude_none=True), _nombre(current_user), db_session, current_user.id)
    )


class MandarTemplada(BaseModel):
    email: str
    nombre: str = ""
    telefono: str = ""


@router.post("/org/{org_id}/templadas/mandar", summary="Manda a una persona desde su ficha a las llamadas templadas.")
async def api_mandar_templada(
    request: Request,
    org_id: int,
    data: MandarTemplada,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return _respuesta_templada(
        await mandar_a_templadas(data.email, data.nombre, data.telefono, _nombre(current_user), db_session)
    )


@router.put("/org/{org_id}/templadas/{templada_id}", summary="Cambia notas, fecha, datos o estado de una llamada templada.")
async def api_cambiar_templada(
    request: Request,
    org_id: int,
    templada_id: int,
    data: Templada,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return _respuesta_templada(
        await actualizar_templada(
            templada_id, data.model_dump(exclude_none=True), db_session, _nombre(current_user), current_user.id
        )
    )


@router.delete("/org/{org_id}/templadas/{templada_id}", summary="Quita a alguien de las llamadas templadas.")
async def api_quitar_templada(
    request: Request,
    org_id: int,
    templada_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return _respuesta_templada(await quitar_templada(templada_id, db_session))


@router.get(
    "/org/{org_id}/agenda",
    summary="Las llamadas reservadas en Calendly, con día, hora y persona.",
)
async def api_agenda(
    request: Request,
    org_id: int,
    forzar: bool = False,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    datos = await agenda(forzar=forzar)
    # El resultado de cada llamada vive en la escuela, no en Calendly: se
    # añade aquí, fuera de la caché, para que se vea en cuanto se apunta.
    hechos = await resultados(db_session)
    # Quien ya pagó no deja su llamada en "¿Qué pasó?": la venta habla sola
    # (03/10). Si nadie apuntó nada, sale como "Pagó" automáticamente.
    from src.services.contactos.contactos import emails_que_pagaron

    pagaron = await emails_que_pagaron(db_session)

    def _resultado(c: dict):
        r = hechos.get(c.get("id") or "")
        if r is None and (c.get("email") or "").lower() in pagaron:
            return {"resultado": "pagado", "nombre": "Pagó", "nota": "", "autor": "", "cuando": "", "auto": True}
        return r

    from src.services.contactos.metricas import emails_excluidos

    visibles, quitadas = separar_quitadas(datos.get("citas") or [], hechos, await emails_excluidos(db_session))
    # Calendly solo trae el teléfono si el evento lo pide: si no, el que dejó
    # en la web, para el WhatsApp y el recordatorio de la cita (15/10).
    from src.services.contactos.reservar import telefonos_por_email

    try:
        tels = await telefonos_por_email({c.get("email") or "" for c in visibles if not c.get("telefono")}, db_session)
    except Exception:  # noqa: BLE001
        tels = {}
    # Lo corregido a mano en la ficha (06/11) gana al teléfono que escribió
    # al reservar, salvo que reservara DESPUÉS de la corrección.
    try:
        from src.services.contactos.contactos import correcciones_por_email

        corregidos = await correcciones_por_email({c.get("email") or "" for c in visibles}, db_session)
    except Exception:  # noqa: BLE001
        corregidos = {}
    for c in visibles:
        corr = corregidos.get((c.get("email") or "").strip().lower())
        if corr and corr.get("telefono") and str(c.get("reservada") or "") <= corr["when"]:
            c["telefono"] = corr["telefono"]
    # Con Calendly Teams (31/10): la llamada que Calendly le dio a un closer
    # por turnos es suya, aunque el aviso de la reserva no haya llegado (p.
    # ej. si aún avisa solo de las del usuario principal). Solo se pone si no
    # tenía closer: lo que el equipo cambió a mano no se toca.
    from src.services.panel.reparto import asignar_citas_por_anfitrion, choques, closers_de_anfitriones

    closer_de = await closers_de_anfitriones(visibles, db_session)
    await asignar_citas_por_anfitrion(visibles, db_session, closer_de)
    # El closer que lleva cada llamada (22/10), para «Solo las mías».
    from src.services.panel.pipeline import guardadas

    try:
        repartidas = await guardadas(db_session)
    except Exception:  # noqa: BLE001
        repartidas = {}

    def _closer(c: dict) -> dict:
        # Quien la lleva es lo que decidió el equipo (el closer de la tarjeta).
        # El 05/11 se puso aquí el anfitrión de Calendly por encima y le dio la
        # vuelta a dos llamadas: no volver a hacerlo. Lo de Calendly va aparte,
        # en `calendly_closer`, solo para enseñarlo.
        g = repartidas.get((c.get("email") or "").lower()) or {}
        suyo = closer_de.get(str(c.get("anfitrion_email") or "").strip().lower()) or {}
        lleva = {"closer_id": g.get("closer_id", 0), "closer": g.get("closer", "") if g.get("closer_id") else ""}
        if not lleva["closer_id"] and suyo:
            lleva = {"closer_id": suyo["id"], "closer": suyo.get("nombre") or ""}
        return {**lleva, "calendly_closer": suyo.get("nombre") or "", "calendly_closer_id": int(suyo.get("id") or 0)}

    # Quien ya ha dicho que viene (27/10, `confirmar_llamada.py`).
    from src.services.contactos.confirmar_enlace import para_la_cita
    from src.services.contactos.confirmar_llamada import confirmadas

    try:
        confirmada = await confirmadas(db_session)
    except Exception:  # noqa: BLE001
        confirmada = {}
    # Qué WhatsApp se le han mandado ya (02/11, `whatsapp_llamada.py`).
    from src.services.contactos.whatsapp_llamada import enviados as whatsapp_enviados

    try:
        whatsapp = await whatsapp_enviados(db_session)
    except Exception:  # noqa: BLE001
        whatsapp = {}

    # Si la agendó o la movió alguien desde la escuela (05/11): para saber, al
    # mirar una llamada, de dónde salió su ubicación (Zoom o Meet).
    from src.services.contactos.reservar import agendadas_desde_la_escuela, quien_la_agendo

    desde_escuela = await agendadas_desde_la_escuela({c.get("email") or "" for c in visibles}, db_session)

    citas = [
        {
            **c,
            "telefono": c.get("telefono") or tels.get((c.get("email") or "").lower(), ""),
            "desde_la_escuela": quien_la_agendo(desde_escuela.get((c.get("email") or "").lower(), []), c.get("inicio") or ""),
            "resultado": _resultado(c),
            "confirmada": confirmada.get(c.get("id") or ""),
            # Su enlace para confirmar ella misma, y hasta cuándo (24/12).
            **para_la_cita(c),
            "whatsapp": whatsapp.get(c.get("id") or "") or {},
            **_closer(c),
        }
        for c in visibles
    ]
    # Dos llamadas del mismo closer a la vez (05/11): se avisa en las dos.
    pisadas = choques(citas)
    for c in citas:
        c["choca_con"] = pisadas.get(c.get("id") or "", "")
    # Qué ve cada closer (05/11, `alcance.py`): sus llamadas (las que le dio
    # Calendly o lleva) y, si toca, las que no tienen closer.
    filtro = await _filtro(current_user, org_id, db_session)
    if filtro:
        citas = [c for c in citas if filtro.ve_closer(int(c.get("closer_id") or 0))]
        quitadas = [c for c in quitadas if filtro.ve_correo(c.get("email") or "")]

    return {
        **datos,
        "citas": citas,
        "quitadas": quitadas,
        "yo": current_user.id,
    }


async def _filtro(current_user, org_id: int, db_session: AsyncSession):
    """Qué ve este closer (05/11, `services/panel/alcance.py`); None = todo."""
    from src.services.panel.alcance import filtro_de

    return await filtro_de(current_user.id, org_id, db_session)


async def _quien_lleva(email: str, db_session: AsyncSession) -> int:
    """El closer que lleva a esa persona (0 si nadie). En blando."""
    if "@" not in (email or ""):
        return 0
    try:
        from src.services.panel.pipeline import _la_asignada, filas_de

        filas = await filas_de(email, db_session)
        return int(getattr(_la_asignada(filas), "closer_id", 0) or 0) if filas else 0
    except Exception:  # noqa: BLE001
        return 0


async def _opciones_de(email: str, current_user, org_id: int, db_session: AsyncSession) -> dict:
    from src.services.contactos.reservar import opciones

    return await opciones(
        await _quien_lleva(email, db_session), current_user.id, await _es_admin(current_user, org_id, db_session), db_session
    )


async def _comprobar_evento(evento: str, email: str, current_user, org_id: int, db_session: AsyncSession) -> None:
    """Un closer solo agenda con su evento o con el del closer que lleva a esa
    persona (05/11, `reservar.opciones_para`)."""
    if not evento or evento == "turnos":
        return
    ops = await _opciones_de(email, current_user, org_id, db_session)
    if evento not in {o["id"] for o in ops.get("opciones") or []}:
        raise HTTPException(status_code=403, detail="Con ese closer no puedes agendar esta llamada")


@router.get("/org/{org_id}/agenda/opciones", summary="Quién puede llevar la llamada y por dónde (Zoom, Meet), para agendar.")
async def api_opciones_agenda(
    request: Request,
    org_id: int,
    email: str = "",
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return await _opciones_de(email.strip().lower(), current_user, org_id, db_session)


@router.get("/org/{org_id}/agenda/eventos", summary="Qué eventos de Calendly ve la escuela y por qué cuenta o no cada uno.")
async def api_eventos_agenda(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.contactos.reservar import revisar_eventos

    return await revisar_eventos(db_session)


@router.get("/org/{org_id}/agenda/por-que-horas", summary="Por qué Calendly da esas horas libres ese día (horario, zona y ocupado).")
async def api_por_que_horas(
    request: Request,
    org_id: int,
    dia: str,
    evento: str = "",
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.contactos.reservar import por_que_estas_horas

    return await por_que_estas_horas(dia, evento)


@router.get("/org/{org_id}/agenda/huecos", summary="Las horas libres de un día en Calendly, para agendar desde la escuela.")
async def api_huecos(
    request: Request,
    org_id: int,
    dia: str,
    evento: str = "",
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.contactos.reservar import huecos

    return await huecos(dia, evento)


class PedidoReservar(BaseModel):
    nombre: str
    email: str
    telefono: str = ""
    #: La hora elegida, en ISO (la que dio /agenda/huecos).
    inicio: str
    #: La página de Calendly de esa hora (por si hay que confirmar allí).
    url: str = ""
    #: Quién la lleva (05/11): «turnos» o vacío = el evento de siempre; si no,
    #: la dirección del evento de ese closer (de /agenda/opciones).
    evento: str = ""
    #: Por dónde: «zoom_conference», «google_conference»… (vacío = la del evento).
    ubicacion: str = ""


@router.post("/org/{org_id}/agenda/reservar", summary="Agenda una llamada en Calendly desde la escuela (closer y administradores).")
async def api_reservar(
    request: Request,
    org_id: int,
    data: PedidoReservar,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.contactos.asesor import exigir_correo_de_verdad

    exigir_correo_de_verdad(data.email)
    from src.services.contactos.reservar import reservar

    await _comprobar_evento(data.evento, data.email.strip().lower(), current_user, org_id, db_session)
    r = await reservar(
        nombre=data.nombre, email=data.email, telefono=data.telefono, inicio=data.inicio, url_hueco=data.url,
        autor=_nombre(current_user), db_session=db_session, evento=data.evento, ubicacion=data.ubicacion,
    )
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo") or "No se ha podido agendar")
    # Con el evento por turnos de Calendly Teams (31/10), la llamada es de
    # quien Calendly eligió: la tiene en su calendario y en su Zoom.
    if r.get("anfitrion_email"):
        from src.services.panel.reparto import asignar_por_anfitrion

        if await asignar_por_anfitrion(data.email, r["anfitrion_email"], db_session):
            return r
    # La agenda un closer: se la queda él, sin pasar por «Por asignar» (22/10).
    # Si la agenda un administrador, sale en «Por asignar» para repartirla.
    # Si ya la llevaba un closer (un lead que alguien se quedó en Leads, 31/10),
    # se queda con el suyo: agendarle una llamada no es quitársela.
    if (await rol_en_la_escuela(current_user.id, org_id, db_session)) == CLOSER_ROLE_ID:
        try:
            from src.services.panel.pipeline import _la_asignada, asignar, filas_de

            filas = await filas_de(data.email, db_session)
            ya = int(getattr(_la_asignada(filas), "closer_id", 0) or 0) if filas else 0
            if not ya:
                await asignar(data.email, current_user.id, _nombre(current_user), _nombre(current_user), db_session)
        except Exception:  # noqa: BLE001
            logger.exception("No se pudo asignar la llamada a quien la agendó")
    return r


class PedidoCambiarHora(BaseModel):
    #: La cita que se mueve («<uuid del evento>:<correo>», el `id` de la agenda).
    cita_id: str
    email: str
    nombre: str = ""
    telefono: str = ""
    #: La hora que tenía (ISO), para el historial y para no cancelar una pasada.
    antes: str = ""
    #: La hora nueva (ISO, una de las de /agenda/huecos).
    inicio: str
    #: El closer ya lo ha hablado con la persona: la hora nueva, confirmada.
    confirmada: bool = False
    #: Quién la lleva y por dónde (05/11), como en «Nueva llamada».
    evento: str = ""
    ubicacion: str = ""


@router.post("/org/{org_id}/agenda/cambiar", summary="Cambia la hora de una llamada en Calendly (closer y administradores).")
async def api_cambiar_hora(
    request: Request,
    org_id: int,
    data: PedidoCambiarHora,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    """Reserva la hora nueva y, si sale bien, cancela la vieja (31/10, ver
    `reservar.cambiar_hora`). Cualquiera del equipo de ventas puede mover
    cualquier llamada: el closer que la lleva no cambia."""
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.contactos.reservar import cambiar_hora

    await _comprobar_evento(data.evento, data.email.strip().lower(), current_user, org_id, db_session)
    r = await cambiar_hora(
        cita_id=data.cita_id, nombre=data.nombre, email=data.email, telefono=data.telefono, antes=data.antes,
        inicio=data.inicio, autor=_nombre(current_user), confirmada=data.confirmada, db_session=db_session,
        evento=data.evento, ubicacion=data.ubicacion,
    )
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo") or "No se ha podido cambiar la hora")
    return r


class PedidoCancelarLlamada(BaseModel):
    cita_id: str
    email: str = ""
    nombre: str = ""
    inicio: str = ""
    #: Lo que lee la persona en el correo de Calendly (opcional).
    mensaje: str = ""


@router.post("/org/{org_id}/agenda/cancelar", summary="Cancela una llamada en Calendly (closer y administradores).")
async def api_cancelar_llamada(
    request: Request,
    org_id: int,
    data: PedidoCancelarLlamada,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.contactos.reservar import cancelar_llamada

    r = await cancelar_llamada(
        cita_id=data.cita_id, nombre=data.nombre, email=data.email, inicio=data.inicio, mensaje=data.mensaje,
        autor=_nombre(current_user), db_session=db_session,
    )
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo") or "No se ha podido cancelar")
    return r


class CitaQuitada(BaseModel):
    cita_id: str
    email: str = ""
    nombre: str = ""
    inicio: str = ""


@router.post("/org/{org_id}/agenda/quitar", summary="Quita una cita del calendario de Llamadas (administradores).")
async def api_quitar_cita(
    request: Request,
    org_id: int,
    data: CitaQuitada,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    r = await quitar_cita(data.cita_id, data.email, data.nombre, data.inicio, _nombre(current_user), db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.delete("/org/{org_id}/agenda/quitar", summary="Devuelve al calendario una cita quitada (administradores).")
async def api_devolver_cita(
    request: Request,
    org_id: int,
    cita_id: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    return await devolver_cita(cita_id, db_session)


class ResultadoLlamada(BaseModel):
    cita_id: str
    email: str
    resultado: str
    nota: str = ""
    inicio: str = ""
    # Solo con «Quiere empezar más adelante» (24/12).
    fecha: str = ""
    mes: str = ""
    nivel: str = ""


@router.post("/org/{org_id}/llamadas/resultado", summary="Qué pasó en una llamada (closer y administradores).")
async def api_resultado_llamada(
    request: Request,
    org_id: int,
    data: ResultadoLlamada,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    r = await guardar_resultado(
        data.cita_id, data.email, data.resultado, data.nota, data.inicio, _nombre(current_user), current_user.id, db_session,
        adelante={"fecha": data.fecha, "mes": data.mes, "nivel": data.nivel},
    )
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


class CitaConfirmada(BaseModel):
    cita_id: str
    email: str
    nombre: str = ""
    inicio: str = ""


@router.post("/org/{org_id}/llamadas/confirmar", summary="La persona ha confirmado que viene a su llamada (closer y administradores).")
async def api_confirmar_llamada(
    request: Request,
    org_id: int,
    data: CitaConfirmada,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.contactos.confirmar_llamada import confirmar

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    r = await confirmar(data.cita_id, data.email, data.nombre, data.inicio, _nombre(current_user), db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.delete("/org/{org_id}/llamadas/confirmar", summary="Quita la marca de confirmada de una llamada (closer y administradores).")
async def api_quitar_confirmacion(
    request: Request,
    org_id: int,
    cita_id: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.contactos.confirmar_llamada import quitar

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    r = await quitar(cita_id, db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


class WhatsAppEnviado(BaseModel):
    cita_id: str
    email: str
    paso: str
    inicio: str = ""


@router.post("/org/{org_id}/llamadas/whatsapp", summary="Apunta que se le mandó uno de los WhatsApp de su llamada (closer y administradores).")
async def api_whatsapp_enviado(
    request: Request,
    org_id: int,
    data: WhatsAppEnviado,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.contactos.whatsapp_llamada import marcar

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    r = await marcar(data.cita_id, data.email, data.paso, data.inicio, _nombre(current_user), db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.delete("/org/{org_id}/llamadas/whatsapp", summary="Quita la marca de enviado de uno de los WhatsApp de una llamada.")
async def api_whatsapp_no_enviado(
    request: Request,
    org_id: int,
    cita_id: str,
    paso: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.contactos.whatsapp_llamada import desmarcar

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    r = await desmarcar(cita_id, paso, db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.get("/org/{org_id}/whatsapp-llamada", summary="Los tres WhatsApp de cada llamada: textos, PDF del método y horas antes.")
async def api_mensajes_llamada(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.contactos import whatsapp_llamada as W

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return W.para_la_pantalla(org_id, await W.leer(org_id, db_session))


class MensajesLlamada(BaseModel):
    textos: Optional[dict] = None
    pdf_enlace: Optional[str] = None
    horas_antes: Optional[int] = None


@router.put("/org/{org_id}/whatsapp-llamada", summary="Cambia los WhatsApp de las llamadas (administradores y closer, como el guion).")
async def api_guardar_mensajes_llamada(
    request: Request,
    org_id: int,
    data: MensajesLlamada,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.contactos import whatsapp_llamada as W

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    try:
        return await W.guardar(org_id, data.model_dump(exclude_none=True), db_session)
    except W.WhatsAppError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/org/{org_id}/whatsapp-llamada/pdf", summary="Sube el PDF del método que va en el segundo WhatsApp.")
async def api_pdf_metodo(
    request: Request,
    org_id: int,
    archivo: UploadFile = File(...),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.contactos import whatsapp_llamada as W

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    datos = await archivo.read(W.MAX_PDF + 1)
    try:
        return await W.guardar_pdf(org_id, archivo.filename or "metodo.pdf", datos, db_session)
    except W.WhatsAppError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.delete("/org/{org_id}/whatsapp-llamada/pdf", summary="Quita el PDF del método subido.")
async def api_quitar_pdf_metodo(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.contactos import whatsapp_llamada as W

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return await W.quitar_pdf(org_id, db_session)


@router.get(
    "/metodo/{org_id}/{nombre}",
    summary="El PDF del método (público: es el enlace que va en el segundo WhatsApp de la llamada).",
)
async def api_metodo_publico(org_id: int, nombre: str, db_session: AsyncSession = Depends(get_db_session)):
    from fastapi.responses import FileResponse

    from src.services.contactos import whatsapp_llamada as W

    ruta = await W.pdf_publico(org_id, db_session)
    if not ruta:
        raise HTTPException(status_code=404, detail="Este PDF ya no está disponible. Escríbenos a info@holandesnawar.com.")
    return FileResponse(
        ruta,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'inline; filename="{W.NOMBRE_PUBLICO}"',
            "Cache-Control": "public, max-age=300",
        },
    )


@router.get("/org/{org_id}/agenda-google", summary="El calendario de Google que se enseña en Llamadas.")
async def api_agenda_google(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return await leer_google(org_id, db_session)


class CodigoGoogle(BaseModel):
    codigo: str = ""


@router.put("/org/{org_id}/agenda-google", summary="Pega el código del calendario de Google (administradores).")
async def api_guardar_agenda_google(
    request: Request,
    org_id: int,
    data: CodigoGoogle,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo los administradores cambian el calendario")
    try:
        return await guardar_google(org_id, data.codigo, db_session)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


class PedidoEnlace(BaseModel):
    email: str
    first_name: str
    last_name: str = ""
    phone: str = ""
    # "" = pago único (o Klarna), 797 € desde el 28/12/2026; "plazos" = el
    # plan propio (`PLAZOS_PANEL` en plazos.py).
    plan: str = ""
    # Con plan "plazos": un total y un número de pagos a medida («Otro
    # importe» a plazos, 22/10/2026). Sin total, los de `PLAZOS_PANEL`. (Del
    # 20/10 al 01/11 la persona elegía 3 o 4 pagos al abrirlo; del 19/10 al
    # 20/10 el total también venía aquí.)
    total_cents: int = 0
    cuotas: int = 0
    # El primer pago, si es más alto que los demás (28/12/2026). 0 = todos iguales.
    primero_cents: int = 0


@router.post(
    "/org/{org_id}/enlace-pago",
    summary="Crea un enlace de pago personal (el checkout de la escuela, ya rellenado).",
)
async def api_enlace_pago(
    request: Request,
    org_id: int,
    data: PedidoEnlace,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    # El closer también: es su herramienta para cerrar después de la llamada.
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from config.config import get_learnhouse_config
    from src.services.payments.enlace import DIAS_VALIDEZ, firmar
    from src.services.payments.payments import _academy_url, precio_panel_cents

    from src.services.contactos.asesor import exigir_correo_de_verdad

    exigir_correo_de_verdad(data.email)
    email = data.email.strip().lower()
    if "@" not in email or not data.first_name.strip():
        raise HTTPException(status_code=400, detail="Hacen falta el nombre y un correo válido")
    medida = None
    if data.plan == "plazos" and not data.total_cents:
        # El de serie, sin elegir nada.
        from src.services.payments.plazos import PLAZOS_PANEL

        medida = PLAZOS_PANEL
    elif data.plan == "plazos" and data.total_cents:
        from src.services.payments.plazos import TOTAL_A_MEDIDA_MAX, a_medida, adelanto_fijo

        medida = a_medida(data.total_cents, data.cuotas or 3, data.primero_cents)
        if medida is not None:
            # Un closer no baja de 100 € en total (16/11; ver reservas.py).
            from src.services.payments.reservas import minimo_para_closer

            es_admin = await _es_admin(current_user, org_id, db_session)
            minimo_para_closer(medida[1], es_admin)
            adelanto_fijo(data.primero_cents, es_admin)
        if medida is None:
            raise HTTPException(
                status_code=400,
                detail=f"A plazos: de 2 a 6 pagos, un primer pago más bajo que el total y como mucho {TOTAL_A_MEDIDA_MAX // 100} € en total",
            )
    secreto = get_learnhouse_config().security_config.auth_jwt_secret_key
    # Se apunta en su ficha quién le creó el enlace: si luego llega al pago,
    # se sabe por qué vio el precio (02/10: "¿cómo encontró el precio?").
    try:
        from src.db.contact_event import ContactEventCreate
        from src.services.contactos.contactos import registrar_evento

        await registrar_evento(
            ContactEventCreate(
                email=email, kind="enlace-pago", first_name=data.first_name.strip()[:120],
                last_name=data.last_name.strip()[:120], phone=data.phone.strip()[:40],
                source="equipo",
                extra={
                    "autor": _nombre(current_user),
                    **(
                        {"plan": "plazos", **({"cuotas": medida[0], "total_cents": medida[1], **({"primero_cents": medida[2]} if len(medida) > 2 else {})} if medida else {})}
                        if data.plan == "plazos"
                        else {"precio_cents": precio_panel_cents()}
                    ),
                },
            ),
            db_session,
        )
    except Exception:  # noqa: BLE001
        pass
    datos = {"e": email, "f": data.first_name.strip()[:120], "l": data.last_name.strip()[:120], "p": data.phone.strip()[:40]}
    respuesta: dict = {}
    if data.plan == "plazos" and medida:
        from src.services.payments.plazos import condiciones_de

        # `pv: 3` = a medida: total y número de pagos fijados aquí (22/10).
        datos.update({"pl": "plazos", "pv": 3, "pt": medida[1], "pn": medida[0], "a": _nombre(current_user)[:60]})
        if len(medida) > 2:
            datos["p1"] = medida[2]  # el primer pago, más alto que los demás
        respuesta["opciones"] = [condiciones_de(*medida)]
        respuesta["a_medida"] = bool(data.total_cents)
    else:
        # El precio va firmado y es el que se cobra al abrirlo: 797 € desde el
        # 28/12/2026 (los de antes siguen cobrando los 597 € que llevan). Un enlace
        # sin él es de antes del 20/10 y respeta el de entonces (397 €).
        datos["pu"] = precio_panel_cents()
        respuesta["precio_cents"] = datos["pu"]
    from src.services.payments.enlace import TIPO_PAGAR

    datos["t"] = TIPO_PAGAR  # el tipo, para que no valga en otra puerta (16/11)
    token = firmar(datos, secreto)
    # Aviso para quien lo crea (16/11): esta persona ya es alumna. Al abrirlo,
    # si ya pagó, no se le cobra otra vez.
    try:
        from src.services.payments.payments import es_alumna

        respuesta["ya_alumna"] = await es_alumna(email, db_session)
    except Exception:  # noqa: BLE001
        respuesta["ya_alumna"] = False
    return {"url": f"{_academy_url()}/api/v1/payments/pagar/{token}", "dias": DIAS_VALIDEZ, **respuesta}


@router.post(
    "/org/{org_id}/plazos/{plan_id}/comprobar",
    summary="Pregunta a Stripe cómo va un plan de pagos (cobros hechos, fallos, próximo cobro).",
)
async def api_comprobar_plazos(
    request: Request,
    org_id: int,
    plan_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.payments.plazos import comprobar_ahora

    return await comprobar_ahora(plan_id, db_session)


# ── Reservar plaza con señal y cobrar el resto (06/10/2026) ───────────────
#
# Todo en services/payments/reservas.py. El closer crea enlaces y ve lo que
# lleva pagado cada uno; el total distinto del precio, cambiarlo o cancelar
# la reserva, solo administradores (es lo que se le cobra a la persona).


class PedidoReserva(BaseModel):
    email: str
    first_name: str = ""
    last_name: str = ""
    phone: str = ""
    importe_cents: int
    # Solo lo tiene en cuenta si lo pide un administrador y la reserva es nueva.
    total_cents: Optional[int] = None
    # "mollie": financiarlo (Riverty, in3…) (24/12/2026).
    metodo: str = ""


@router.get("/org/{org_id}/reserva/precio", summary="El precio de la formación (el total por defecto de una reserva).")
async def api_reserva_precio(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.payments.reservas import SENAL_POR_DEFECTO_CENTS, precio_formacion

    cents, moneda = await precio_formacion()
    from src.services.payments import mollie

    es_admin = await _es_admin(current_user, org_id, db_session)
    activo = mollie.disponible(es_admin)
    return {
        "total_cents": cents, "moneda": moneda, "senal_cents": SENAL_POR_DEFECTO_CENTS,
        # metodos: lo activo en Mollie; null = no contesta.
        "mollie": {"activo": activo, "pruebas": mollie.en_pruebas(), "metodos": await mollie.activos_en_blando() if activo else []},
    }


@router.post("/org/{org_id}/reserva/enlace", summary="Enlace de pago por una parte (señal o lo que falta).")
async def api_reserva_enlace(
    request: Request,
    org_id: int,
    data: PedidoReserva,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.payments.reservas import crear_enlace

    return await crear_enlace(
        email=data.email,
        first_name=data.first_name or data.email.split("@")[0],
        last_name=data.last_name,
        phone=data.phone,
        importe_cents=data.importe_cents,
        total_cents=data.total_cents,
        autor=_nombre(current_user),
        es_admin=await _es_admin(current_user, org_id, db_session),
        db_session=db_session,
        metodo=data.metodo,
    )


class PedidoFinanciar(BaseModel):
    # En cuántos meses paga lo que falta (de 1 a 5).
    meses: int


@router.post(
    "/org/{org_id}/reserva/{reserva_id}/financiar",
    summary="Lo que ya pagó pasa a ser un pago adelantado: entra hoy y el resto se cobra cada mes.",
)
async def api_reserva_financiar(
    request: Request,
    org_id: int,
    reserva_id: int,
    data: PedidoFinanciar,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    """30/12/2026, services/payments/pago_adelantado.py. Closer y administradores."""
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.payments.pago_adelantado import financiar

    return await financiar(reserva_id, data.meses, _nombre(current_user), await _es_admin(current_user, org_id, db_session), db_session)


@router.get("/org/{org_id}/plazos/{plan_id}/enlace-tarjeta", summary="Su enlace para guardar la tarjeta del resto.")
async def api_enlace_tarjeta(
    request: Request,
    org_id: int,
    plan_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.payments.pago_adelantado import enlace_de

    return await enlace_de(plan_id, db_session)


@router.get("/org/{org_id}/reservas", summary="Plazas reservadas con señal, pendientes de completar.")
async def api_reservas(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.payments.reservas import reservas_abiertas

    return {"reservas": await reservas_abiertas(db_session)}


class CambioReserva(BaseModel):
    total_cents: int


@router.put("/org/{org_id}/reserva/{reserva_id}", summary="Cambia el total pactado (administradores).")
async def api_reserva_total(
    request: Request,
    org_id: int,
    reserva_id: int,
    data: CambioReserva,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    from src.services.payments.reservas import cambiar_total

    return await cambiar_total(reserva_id, data.total_cents, db_session)


@router.delete("/org/{org_id}/reserva/{reserva_id}", summary="Cancela la reserva y libera la plaza (administradores).")
async def api_reserva_cancelar(
    request: Request,
    org_id: int,
    reserva_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    from src.services.payments.reservas import cancelar

    return await cancelar(reserva_id, db_session)


# ── Seguimiento: notas y "volver a llamar" (closer y administradores) ──────


def _nombre(user) -> str:
    nombre = f"{getattr(user, 'first_name', '') or ''} {getattr(user, 'last_name', '') or ''}".strip()
    return nombre or getattr(user, "username", "") or getattr(user, "email", "") or "Equipo"


async def _es_admin(user, org_id: int, db_session: AsyncSession) -> bool:
    from src.security.rbac.constants import ADMIN_OR_MAINTAINER_ROLE_IDS
    from src.security.rbac.rbac import is_user_superadmin

    if await is_user_superadmin(user.id, db_session):
        return True
    return (await rol_en_la_escuela(user.id, org_id, db_session)) in ADMIN_OR_MAINTAINER_ROLE_IDS


@router.get("/org/{org_id}/seguimiento", summary="Notas y fecha de volver a llamar de una persona.")
async def api_seguimiento(
    request: Request,
    org_id: int,
    email: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    filtro = await _filtro(current_user, org_id, db_session)
    if filtro and not filtro.ve_correo(email):
        raise HTTPException(status_code=403, detail="Esta persona la lleva otro closer")
    return await seguimiento_de(email, db_session)


class DatosContacto(BaseModel):
    email: str
    nombre: str = ""
    apellidos: str = ""
    telefono: str = ""
    # Su correo de verdad, si solo había dejado el teléfono (27/12/2026, asesor.py).
    correo: str = ""
    # La cuenta del alumno, si se corrige desde su ficha de alumno (06/12/2026).
    user_id: Optional[int] = None


@router.put("/org/{org_id}/contacto/datos", summary="Corrige el nombre y el teléfono de una persona (closer y administradores).")
async def api_corregir_datos(
    request: Request,
    org_id: int,
    data: DatosContacto,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    """Desde la ficha: el teléfono mal escrito, el nombre en mayúsculas… Se
    apunta como un evento más (`corregir_datos`), no se borra lo de antes."""
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    filtro = await _filtro(current_user, org_id, db_session)
    if filtro and not filtro.ve_correo(data.email):
        raise HTTPException(status_code=403, detail="Esta persona la lleva otro closer")
    from src.services.contactos.contactos import corregir_datos

    try:
        email = data.email
        if data.correo.strip():
            from src.services.contactos.asesor import poner_correo

            email = await poner_correo(email, data.correo, _nombre(current_user), db_session)
        hecho = await corregir_datos(
            email, data.nombre, data.apellidos, data.telefono, _nombre(current_user), db_session, org_id=org_id, user_id=data.user_id
        )
        return {**hecho, "email": email}
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


class NuevaNota(BaseModel):
    email: str
    texto: str


@router.post("/org/{org_id}/notas", summary="Añade una nota a una persona.")
async def api_nueva_nota(
    request: Request,
    org_id: int,
    data: NuevaNota,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if "@" not in data.email or not data.texto.strip():
        raise HTTPException(status_code=400, detail="Falta el correo o el texto de la nota")
    return await anadir_nota(data.email, data.texto, current_user.id, _nombre(current_user), db_session)


@router.delete("/org/{org_id}/notas/{nota_id}", summary="Borra una nota (la tuya, o cualquiera si eres administrador).")
async def api_borrar_nota(
    request: Request,
    org_id: int,
    nota_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    res = await borrar_nota(nota_id, current_user.id, await _es_admin(current_user, org_id, db_session), db_session)
    if res is None:
        raise HTTPException(status_code=404, detail="No existe esa nota")
    if res is False:
        raise HTTPException(status_code=403, detail="Solo puedes borrar tus propias notas")
    return {"ok": True}


class Recordatorio(BaseModel):
    email: str
    fecha: str = ""
    motivo: str = ""


@router.put("/org/{org_id}/recordatorio", summary="Pone o quita la fecha de volver a llamar.")
async def api_recordatorio(
    request: Request,
    org_id: int,
    data: Recordatorio,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if "@" not in data.email:
        raise HTTPException(status_code=400, detail="Falta el correo")
    if data.fecha and not fecha_valida(data.fecha):
        raise HTTPException(status_code=400, detail="La fecha no es válida")
    puesto = await poner_recordatorio(data.email, data.fecha, data.motivo, _nombre(current_user), db_session)
    # Si está en «Más adelante», la tarjeta vuelve sola ese día (24/12).
    from src.services.panel.mas_adelante import cambiar_dia

    await cambiar_dia(data.email, data.fecha, db_session)
    return {"volver_a_llamar": puesto}


@router.get("/org/{org_id}/seguimiento-resumen", summary="Fechas de volver a llamar, notas por persona y últimas notas del equipo.")
async def api_seguimiento_resumen(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    datos = await resumen_seguimiento(db_session)
    filtro = await _filtro(current_user, org_id, db_session)
    if filtro:
        datos["recordatorios"] = {e: r for e, r in (datos.get("recordatorios") or {}).items() if filtro.ve_correo(e)}
        datos["notas_por_email"] = {e: n for e, n in (datos.get("notas_por_email") or {}).items() if filtro.ve_correo(e)}
        datos["ultimas_notas"] = [n for n in datos.get("ultimas_notas") or [] if filtro.ve_correo(n.get("email") or "")]
    return datos


@router.get("/org/{org_id}/agendar-embudo", summary="Números de /agendar: empiezan, terminan, encajan, reservan.")
async def api_agendar_embudo(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return await embudo_agendar(db_session)


class Exclusion(BaseModel):
    email: str
    motivo: str = ""


async def _solo_admin(request: Request, org_id: int, current_user, db_session: AsyncSession) -> None:
    org = (await db_session.execute(select(Organization).where(Organization.id == org_id))).scalars().first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)


@router.post("/org/{org_id}/metricas/excluir", summary="Quita a una persona de los números (sigue pudiendo entrar).")
async def api_excluir(
    request: Request,
    org_id: int,
    data: Exclusion,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    if not await excluir(data.email, data.motivo, db_session):
        raise HTTPException(status_code=400, detail="Falta un correo válido")
    return {"ok": True}


@router.delete("/org/{org_id}/metricas/excluir", summary="Vuelve a contar a una persona en los números.")
async def api_volver_a_contar(
    request: Request,
    org_id: int,
    email: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    await volver_a_contar(email, db_session)
    return {"ok": True}


@router.get("/org/{org_id}/recordatorios", summary="Todas las fechas de volver a llamar (correo → fecha).")
async def api_recordatorios(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    recordatorios = await todos_los_recordatorios(db_session)
    filtro = await _filtro(current_user, org_id, db_session)
    if filtro:
        recordatorios = {e: r for e, r in recordatorios.items() if filtro.ve_correo(e)}
    return {"recordatorios": recordatorios}


# ── Guion de llamada ────────────────────────────────────────────────────────


@router.get("/org/{org_id}/guion", summary="El guion de llamada del closer.")
async def api_guion(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return await leer_guion(org_id, db_session)


class GuionWrite(BaseModel):
    texto: str = ""


@router.put("/org/{org_id}/guion", summary="Cambia el guion de llamada (administradores y closer).")
async def api_guardar_guion(
    request: Request,
    org_id: int,
    data: GuionWrite,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    # El closer también lo edita (24/09): es quien lo usa y quien sabe qué
    # funciona en la llamada. Misma puerta que el resto de Contactos.
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    try:
        return await guardar_guion(org_id, data.texto, db_session)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


# ── Enfoque: el programa nuevo contado para el closer (25/10/2026) ────────


@router.get("/org/{org_id}/enfoque", summary="El enfoque del closer: qué se vende y cómo.")
async def api_enfoque(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return await leer_enfoque(org_id, db_session)


@router.put("/org/{org_id}/enfoque", summary="Cambia el enfoque (administradores y closer).")
async def api_guardar_enfoque(
    request: Request,
    org_id: int,
    data: GuionWrite,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    # Como el guion: lo editan el administrador y el closer.
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    try:
        return await guardar_enfoque(org_id, data.texto, db_session)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


class MarcaLlamada(BaseModel):
    atendida: bool


@router.put(
    "/org/{org_id}/llamadas/{event_id}",
    summary="Marca como atendida una llamada sin solicitud (p. ej. las que no terminaron).",
)
async def api_marcar_llamada(
    request: Request,
    org_id: int,
    event_id: int,
    data: MarcaLlamada,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    res = await marcar_llamada(event_id, data.atendida, db_session)
    if res is None:
        raise HTTPException(status_code=404, detail="No existe esa llamada")
    return res


@router.delete(
    "/org/{org_id}/contacto",
    summary="Borra el rastro de una persona que era una prueba (no toca pagos ni cuentas).",
)
async def api_borrar_contacto(
    request: Request,
    org_id: int,
    email: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    # Solo administradores: el closer ve y marca, pero no borra.
    org = (await db_session.execute(select(Organization).where(Organization.id == org_id))).scalars().first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)
    res = await borrar_contacto(email, db_session)
    if not res.get("ok"):
        raise HTTPException(status_code=400, detail=res.get("motivo") or "No se ha podido borrar")
    return res


@router.get(
    "/org/{org_id}/detalle",
    summary="La ficha completa de una persona, con su historial y sus etiquetas del CRM.",
)
async def api_contacto(
    request: Request,
    org_id: int,
    email: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    ficha = await detalle_contacto(email, db_session)
    if ficha is None:
        raise HTTPException(status_code=404, detail="No hay nada de ese correo")
    return ficha


# ── Grabaciones de llamadas (13/12/2026, services/contactos/archivo_llamadas.py) ──


class GrabacionIn(BaseModel):
    #: El enlace de la grabación (vacío = quitarlo).
    url: str = ""


@router.get("/org/{org_id}/grabaciones", summary="Todas las llamadas de venta hechas, con su grabación (closer y administradores).")
async def api_grabaciones(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.contactos.archivo_llamadas import listar

    return {**(await listar(db_session)), "yo": current_user.id}


class NotaLlamadaIn(BaseModel):
    respuestas: dict = {}
    texto: str = ""


@router.post("/org/{org_id}/grabaciones/{cita_id}/notas", summary="Deja una nota (con sus preguntas) en una llamada grabada.")
async def api_nota_llamada(
    request: Request,
    org_id: int,
    cita_id: str,
    data: NotaLlamadaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.contactos.notas_llamada import NotaError, crear

    try:
        return await crear(cita_id, data.respuestas, data.texto, _nombre(current_user), current_user.id, db_session)
    except NotaError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje)


@router.put("/org/{org_id}/grabaciones/{cita_id}/notas/{nota_id}", summary="Cambia una nota de una llamada (quien la escribió o un administrador).")
async def api_cambiar_nota_llamada(
    request: Request,
    org_id: int,
    cita_id: str,
    nota_id: int,
    data: NotaLlamadaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.contactos.notas_llamada import NotaError, cambiar

    admin = await _es_admin(current_user, org_id, db_session)
    try:
        return await cambiar(cita_id, nota_id, data.respuestas, data.texto, current_user.id, admin, db_session)
    except NotaError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje)


@router.delete("/org/{org_id}/grabaciones/{cita_id}/notas/{nota_id}", summary="Borra una nota de una llamada (quien la escribió o un administrador).")
async def api_borrar_nota_llamada(
    request: Request,
    org_id: int,
    cita_id: str,
    nota_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.contactos.notas_llamada import NotaError, borrar

    admin = await _es_admin(current_user, org_id, db_session)
    try:
        return await borrar(cita_id, nota_id, current_user.id, admin, db_session)
    except NotaError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje)


@router.put("/org/{org_id}/grabaciones/{cita_id}", summary="Pega (o quita) el enlace de la grabación de una llamada.")
async def api_poner_grabacion(
    request: Request,
    org_id: int,
    cita_id: str,
    data: GrabacionIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.contactos.archivo_llamadas import ArchivoError, poner_url

    try:
        return await poner_url(cita_id, data.url, _nombre(current_user), current_user.id, db_session)
    except ArchivoError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje)
