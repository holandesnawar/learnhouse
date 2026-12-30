"""
Panel de negocio: kanban de matrículas, ficha completa de cada persona y
tareas del equipo.

Todo con la puerta de contactos (`exigir_acceso(..., "contactos")`):
administradores, moderadores y el closer. El closer ve en el tablero lo mismo
que en su Contactos (las matrículas) y en Tareas solo las suyas.
"""

import logging
from typing import Optional

from src.services.email.utils import en_hilo

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.users import PublicUser
from src.routers.contactos import _es_admin, _nombre
from src.security.auth import get_current_user
from src.services.contactos.contactos import _emails_con_cuenta, _todos_los_eventos, fusionar_contactos
from src.services.orgs.acceso import exigir_acceso
from src.services.panel import ads, pipeline, recordatorio, tareas
from src.services.panel.cliente import ficha_cliente
from src.services.panel.alumnos import listar_alumnos
from src.services.panel.clientes import listar_clientes

from src.db import pausa_formacion as _tabla_pausa_formacion  # noqa: F401,E402  (registra la tabla)

router = APIRouter()
logger = logging.getLogger(__name__)


@router.get("/org/{org_id}/tablero", summary="El kanban de matrículas: columnas y una tarjeta por persona.")
async def api_tablero(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.panel.tablero_datos import datos_tablero

    datos = await datos_tablero(org_id, current_user.id, db_session)
    # Qué ve cada closer (05/11, `alcance.py`): lo suyo y, si toca, lo libre.
    from src.services.panel.alcance import filtro_de

    filtro = await filtro_de(current_user.id, org_id, db_session)
    if filtro:
        datos["tarjetas"] = [c for c in datos["tarjetas"] if filtro.ve_closer(int(c.get("closer_id") or 0))]
    return datos


class Movimiento(BaseModel):
    email: str
    etapa: str
    canal: Optional[str] = None
    motivo: Optional[str] = None
    # Por si al ir a Seguimiento entra nueva en la lista de Llamadas.
    nombre: str = ""
    telefono: str = ""
    # «Más adelante» (24/12): cuándo volver a llamarle (obligatorio), y si se
    # sabe, el mes en que quiere empezar, el nivel que le interesa y una nota.
    fecha: str = ""
    mes: str = ""
    nivel: str = ""
    nota: str = ""


async def _solo_si_la_ve(email: str, user_id: int, org_id: int, db_session: AsyncSession) -> None:
    """Con «Solo lo suyo» o «Lo suyo y lo libre» (alcance.py), un closer no
    mueve ni reparte por la API una tarjeta que no le sale en el tablero
    (16/11). A los administradores, y con «Todo», no les cambia nada."""
    from src.services.panel.alcance import filtro_de

    filtro = await filtro_de(user_id, org_id, db_session)
    if filtro and not filtro.ve_correo(email):
        raise HTTPException(status_code=403, detail="Esta persona la lleva otro closer")


@router.put("/org/{org_id}/tablero", summary="Mueve a una persona de columna o cambia su canal.")
async def api_mover(
    request: Request,
    org_id: int,
    data: Movimiento,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    await _solo_si_la_ve(data.email, current_user.id, org_id, db_session)
    if data.etapa == "mas-adelante" and data.fecha:
        from src.services.panel.mas_adelante import poner

        r = await poner(
            data.email, data.mes, data.nivel, data.fecha, data.nota, _nombre(current_user), current_user.id, db_session,
            canal=data.canal,
        )
    else:
        r = await pipeline.mover(
            data.email, data.etapa, data.canal, data.motivo, _nombre(current_user), db_session,
            nombre=data.nombre, telefono=data.telefono,
        )
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


class Intento(BaseModel):
    email: str
    intento: int
    que: str  # "llamada" | "whatsapp"
    nota: str = ""


@router.post("/org/{org_id}/intentos", summary="Apunta una llamada o un WhatsApp de un intento de contacto (closer y administradores).")
async def api_apuntar_intento(
    request: Request,
    org_id: int,
    data: Intento,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel.intentos import apuntar

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    r = await apuntar(data.email, data.intento, data.que, data.nota, _nombre(current_user), db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.delete("/org/{org_id}/intentos", summary="Quita una llamada o un WhatsApp apuntado (closer y administradores).")
async def api_quitar_intento(
    request: Request,
    org_id: int,
    email: str,
    intento: int,
    que: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel.intentos import quitar

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return await quitar(email, intento, que, db_session)


class Asignacion(BaseModel):
    email: str
    # 0 = quitarle el closer (vuelve a «Por asignar»).
    closer_id: int = 0
    # Desde qué mesa se asigna (31/10): en Leads aún no hay llamada, y el
    # correo al closer habla de una matrícula que llamar, no de una llamada.
    mesa: str = ""
    # Por qué se cambia el closer de un lead que ya tenía uno (19/12/2026).
    motivo: str = ""


def _cuando(inicio: str) -> str:
    """«jue 23 oct · 18:00», en hora de Países Bajos (para el correo)."""
    from datetime import datetime
    from zoneinfo import ZoneInfo

    try:
        d = datetime.fromisoformat(inicio.replace("Z", "+00:00")).astimezone(ZoneInfo("Europe/Amsterdam"))
    except Exception:  # noqa: BLE001
        return ""
    dias = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"]
    meses = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]
    return f"{dias[d.weekday()]} {d.day} {meses[d.month - 1]} · {d:%H:%M}"


@router.put("/org/{org_id}/tablero/asignar", summary="Le pone (o le quita) el closer que lleva su llamada.")
async def api_asignar(
    request: Request,
    org_id: int,
    data: Asignacion,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    await _solo_si_la_ve(data.email, current_user.id, org_id, db_session)
    closer = None
    eq = await tareas.equipo(org_id, db_session)
    if data.closer_id:
        closer = next((m for m in eq if m["id"] == data.closer_id), None)
        if closer is None:
            raise HTTPException(status_code=400, detail="Esa persona no está en el equipo del panel")
    # Desde el 22/11/2026 cualquier closer cambia de quién es un lead (antes,
    # 28/10, solo un administrador podía quitársela a otro closer: daba 409).
    # Sigue la puerta de siempre: solo sobre lo que esa persona ve
    # (`_solo_si_la_ve`), y cada cambio queda en la línea de tiempo de la ficha.
    filas = await pipeline.filas_de(data.email, db_session)
    ya = int(getattr(pipeline._la_asignada(filas), "closer_id", 0) or 0) if filas else 0
    # 19/12/2026 (usuario: "que salga un pop-up… que dé un motivo sobre el
    # cambio de closer… y que a mí me llegue un email con el cambio junto con
    # el motivo"): cambiar (o quitar) el closer de un lead que YA tenía uno
    # pide un motivo a quien no es administrador, y a los administradores les
    # llega un correo. Ponerle closer a uno que no tenía no pide nada: ya es suyo.
    motivo = (data.motivo or "").strip()[:500]
    cambia_de_closer = bool(ya) and ya != int(data.closer_id or 0)
    es_admin = await _es_admin(current_user, org_id, db_session)
    if cambia_de_closer and not es_admin and not motivo:
        quien = next((m.get("nombre") for m in eq if m["id"] == ya), "") or "otro closer"
        raise HTTPException(status_code=409, detail=f"{FALTA_MOTIVO} ({quien})")
    r = await pipeline.asignar(
        data.email, data.closer_id, (closer or {}).get("nombre", ""), _nombre(current_user), db_session
    )
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    if r.get("cambia"):
        antes = next((m.get("nombre") for m in eq if m["id"] == ya), "") if ya else ""
        try:
            await pipeline.apuntar_cambio_closer(
                data.email, antes, (closer or {}).get("nombre", ""), _nombre(current_user), db_session, motivo=motivo
            )
        except Exception:  # noqa: BLE001 — el rastro no puede tumbar el cambio
            await db_session.rollback()
        if cambia_de_closer and not es_admin:
            r["admins_avisados"] = await _avisar_cambio_closer(
                data.email, antes, (closer or {}).get("nombre", ""), _nombre(current_user), motivo, db_session
            )
    # Al closer que la recibe, un correo, salvo que se la quede quien reparte.
    if closer and r.get("cambia") and closer["id"] != current_user.id:
        from src.services.panel.reparto import avisar_asignada

        from datetime import datetime, timezone

        try:
            citas = (await pipeline.citas_por_email(db_session)).get(data.email.strip().lower()) or []
            cita = pipeline.cita_que_manda(citas, "", datetime.now(timezone.utc))
        except Exception:  # noqa: BLE001
            cita = None
        clave = data.email.strip().lower()
        ficha = next(
            (
                f
                for f in fusionar_contactos(
                    await _todos_los_eventos(db_session, clave), await _emails_con_cuenta(db_session, clave)
                )
                if f["email"] == clave
            ),
            {},
        )
        r["avisado"] = await en_hilo(
            avisar_asignada,
            closer.get("email", ""),
            {
                "nombre": ficha.get("nombre") or (cita or {}).get("nombre") or "",
                "email": data.email.strip().lower(),
                "telefono": ficha.get("telefono") or (cita or {}).get("telefono") or "",
                "cuando": _cuando((cita or {}).get("inicio", "")),
                "enlace": (cita or {}).get("enlace", ""),
                "por": _nombre(current_user),
                # Un lead sin llamada (se lo pasan desde Leads): otro texto.
                "lead": data.mesa == "leads" and not cita,
            },
        )
    return r


FALTA_MOTIVO = "Falta el motivo del cambio de closer"


async def _avisar_cambio_closer(email: str, antes: str, despues: str, por: str, motivo: str, db_session: AsyncSession) -> int:
    """Correo a cada administrador con el cambio de closer y su motivo. En
    blando: un fallo del correo no deshace el cambio. Devuelve cuántos salieron."""
    from src.services.contactos.llamadas import emails_de_administradores
    from src.services.users.emails import send_cambio_closer_email

    clave = (email or "").strip().lower()
    nombre = ""
    try:
        ficha = next(
            (
                f
                for f in fusionar_contactos(
                    await _todos_los_eventos(db_session, clave), await _emails_con_cuenta(db_session, clave)
                )
                if f["email"] == clave
            ),
            {},
        )
        nombre = ficha.get("nombre") or ""
        destinos = await emails_de_administradores(db_session)
    except Exception:  # noqa: BLE001
        await db_session.rollback()
        return 0
    datos = {"nombre": nombre, "email": clave, "antes": antes, "despues": despues, "por": por, "motivo": motivo}
    n = 0
    for correo in destinos:
        try:
            await en_hilo(send_cambio_closer_email, correo, datos)
            n += 1
        except Exception:  # noqa: BLE001
            pass
    return n


@router.get("/org/{org_id}/reparto", summary="Quién reparte las llamadas y el equipo entre el que se reparten.")
async def api_reparto(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.panel import reparto

    from src.services.contactos.correo_reserva import ultima_reserva

    return {
        **(await reparto.leer(db_session, org_id)),
        "equipo": await tareas.equipo(org_id, db_session),
        "yo": current_user.id,
        "ultima_reserva": ultima_reserva(),
    }


class Reparto(BaseModel):
    # None = no tocar (se puede guardar solo lo uno o lo otro).
    repartidor_id: Optional[int] = None
    # {id del usuario: su correo en Calendly} (31/10, Calendly Teams).
    calendly: Optional[dict] = None
    # {id del usuario: correo al que la escuela le avisa de sus llamadas}
    # (04/11): solo para quien no recibe el aviso de Calendly.
    avisar: Optional[dict] = None


@router.put("/org/{org_id}/reparto", summary="Quién reparte las llamadas (administradores).")
async def api_guardar_reparto(
    request: Request,
    org_id: int,
    data: Reparto,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo los administradores eligen quién reparte")
    eq = await tareas.equipo(org_id, db_session)
    if data.repartidor_id and not any(m["id"] == data.repartidor_id for m in eq):
        raise HTTPException(status_code=400, detail="Esa persona no está en el equipo del panel")
    ids = {str(m["id"]) for m in eq}
    calendly = None
    if data.calendly is not None:
        calendly = {k: v for k, v in data.calendly.items() if str(k) in ids}
    avisar = None
    if data.avisar is not None:
        avisar = {k: v for k, v in data.avisar.items() if str(k) in ids}
    from src.services.panel import reparto

    r = await reparto.guardar(org_id, data.repartidor_id, db_session, calendly=calendly, avisar=avisar)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


class Ocultar(BaseModel):
    email: str
    oculto: bool = True


@router.put("/org/{org_id}/tablero/ocultar", summary="Quita a alguien del tablero (o lo devuelve) sin borrar nada.")
async def api_ocultar(
    request: Request,
    org_id: int,
    data: Ocultar,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    # Solo administradores, como borrar: el closer mueve, no quita.
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo los administradores pueden quitar a alguien del tablero")
    r = await pipeline.ocultar(data.email, data.oculto, _nombre(current_user), db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.get("/org/{org_id}/cliente", summary="Todo de una persona: tablero, páginas, correos, pagos, notas y tareas.")
async def api_cliente(
    request: Request,
    org_id: int,
    email: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    from src.services.panel.alcance import filtro_de

    filtro = await filtro_de(current_user.id, org_id, db_session)
    if filtro and not filtro.ve_correo(email):
        raise HTTPException(status_code=403, detail="Esta persona la lleva otro closer")
    ficha = await ficha_cliente(
        email,
        current_user.id,
        await _es_admin(current_user, org_id, db_session),
        db_session,
        nombres_anuncios=await ads.leer_nombres(org_id, db_session),
        org_id=org_id,
    )
    if ficha is None:
        raise HTTPException(status_code=404, detail="No hay nadie con ese correo")
    return ficha


# ── Tareas ─────────────────────────────────────────────────────────────────


@router.get("/org/{org_id}/equipo", summary="Quién puede recibir tareas (el equipo del panel).")
async def api_equipo(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    return {"equipo": await tareas.equipo(org_id, db_session), "yo": current_user.id}


@router.get("/org/{org_id}/tareas", summary="Las tareas: todas (administradores) o las tuyas.")
async def api_tareas(
    request: Request,
    org_id: int,
    email: str = "",
    pendientes: bool = False,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    es_admin = await _es_admin(current_user, org_id, db_session)
    from datetime import datetime, timezone

    lista = await tareas.listar(db_session, current_user.id, es_admin, email=email, solo_pendientes=pendientes)
    # El medidor flotar/mover de la semana es siempre de quien mira (las suyas).
    mias = lista if not (es_admin or email or pendientes) else await tareas.listar(db_session, current_user.id, False)
    return {
        "tareas": lista,
        "yo": current_user.id,
        "es_admin": es_admin,
        "balance": tareas.balance_semana(mias, current_user.id, datetime.now(timezone.utc)),
    }


class TareaIn(BaseModel):
    titulo: Optional[str] = None
    notas: Optional[str] = None
    fecha: Optional[str] = None
    prioridad: Optional[str] = None
    asignado_id: Optional[int] = None
    email: Optional[str] = None
    estado: Optional[str] = None
    # «flotar», «mover» o "" (22/11/2026).
    tipo: Optional[str] = None


@router.post("/org/{org_id}/tareas", summary="Crea una tarea (para ti o para otro del equipo).")
async def api_crear_tarea(
    request: Request,
    org_id: int,
    data: TareaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    r = await tareas.crear(data.model_dump(exclude_none=True), org_id, current_user.id, _nombre(current_user), db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.patch("/org/{org_id}/tareas/{tarea_id}", summary="Cambia una tarea o la marca hecha.")
async def api_cambiar_tarea(
    request: Request,
    org_id: int,
    tarea_id: int,
    data: TareaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    r = await tareas.cambiar(
        tarea_id, data.model_dump(exclude_none=True), org_id, current_user.id,
        await _es_admin(current_user, org_id, db_session), db_session,
    )
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.delete("/org/{org_id}/tareas/{tarea_id}", summary="Borra una tarea (quien la creó o un administrador).")
async def api_borrar_tarea(
    request: Request,
    org_id: int,
    tarea_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    r = await tareas.borrar(tarea_id, current_user.id, await _es_admin(current_user, org_id, db_session), db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=403, detail=r.get("motivo"))
    return r


@router.get("/org/{org_id}/clientes", summary="Quien ha pagado, con lo que pagó y si sigue entrando (administradores).")
async def api_clientes(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    # Es dinero: solo administradores (el closer no ve ingresos).
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")
    return await listar_clientes(db_session, org_id)


class ComisionIn(BaseModel):
    email: str
    # Lo que se le pagó al closer, en céntimos (0 = sin apuntar).
    importe_cents: int = 0
    nota: str = ""
    # El % con el que se pagó, si salió de un botón (24/11/2026).
    pct: Optional[float] = None


class ComisionPctIn(BaseModel):
    email: str
    # 0 = el del tramo de Visión → Ajustes.
    pct: float = 0


class ComisionesTodasIn(BaseModel):
    # Las ventas pendientes que se marcan de una vez (las de un closer).
    emails: list[str]


@router.post("/org/{org_id}/comisiones", summary="Marca pagada la comisión del closer de una venta (administradores).")
async def api_comision_pagada(
    request: Request,
    org_id: int,
    data: ComisionIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import comisiones

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")
    r = await comisiones.marcar(data.email, data.importe_cents, _nombre(current_user), db_session, data.nota, data.pct)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.put("/org/{org_id}/comisiones/pct", summary="El % de comisión del closer de una venta: 18 % si la seteó él (administradores).")
async def api_comision_pct(
    request: Request,
    org_id: int,
    data: ComisionPctIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import comisiones

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")
    r = await comisiones.elegir_pct(data.email, data.pct, db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.post("/org/{org_id}/comisiones/todas", summary="Marca pagadas varias comisiones a la vez, con lo que le toca a cada una (administradores).")
async def api_comisiones_todas(
    request: Request,
    org_id: int,
    data: ComisionesTodasIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import comisiones

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")
    # Lo que le toca a cada una se recalcula aquí, con los datos de ahora.
    datos = await listar_clientes(db_session, org_id)
    por_email = {c["email"]: c for c in datos["clientes"]}
    hechas = 0
    for email in {(e or "").strip().lower() for e in data.emails[:500]}:
        c = por_email.get(email)
        if not c or (c.get("comision") or {}).get("pagada"):
            continue
        await comisiones.marcar(email, (c.get("comision") or {}).get("estimada_cents") or 0, _nombre(current_user), db_session)
        hechas += 1
    return {"ok": True, "marcadas": hechas}


@router.delete("/org/{org_id}/comisiones", summary="Quita la marca de comisión pagada de una venta (administradores).")
async def api_comision_quitar(
    request: Request,
    org_id: int,
    email: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import comisiones

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")
    return await comisiones.desmarcar(email, db_session)


@router.get("/org/{org_id}/alumnos", summary="Progreso de cada alumno: dónde se quedó y cuándo entró (administradores).")
async def api_alumnos(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")
    return await listar_alumnos(org_id, db_session)


@router.get(
    "/org/{org_id}/alumno",
    summary="Cómo va UN alumno (su fila de Progreso y su camino), sin dinero: la ficha del alumno para closers.",
)
async def api_alumno_de_la_ficha(
    request: Request,
    org_id: int,
    email: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    """`/alumnos` y `/camino` son de administradores y devuelven a todos. Esta
    es para la ficha que abre un closer (23/11/2026): una persona, con la
    puerta de contactos y «Qué ven los closers» (la misma comprobación que
    `/cliente`), y sin ningún dato de dinero."""
    from src.services.panel.alcance import filtro_de
    from src.services.panel.alumnos import alumno_de_la_ficha

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    filtro = await filtro_de(current_user.id, org_id, db_session)
    if filtro and not filtro.ve_correo(email):
        raise HTTPException(status_code=403, detail="Esta persona la lleva otro closer")
    return await alumno_de_la_ficha(org_id, email, db_session)


@router.post(
    "/org/{org_id}/alumnos/{user_id}/whatsapp",
    summary="Apuntar que se le ha escrito por WhatsApp a un alumno que no avanza (administradores).",
)
async def api_alumno_whatsapp(
    request: Request,
    org_id: int,
    user_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel.alumnos import apuntar_whatsapp

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")
    try:
        return await apuntar_whatsapp(org_id, user_id, _nombre(current_user), db_session)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


class EnlaceContrasena(BaseModel):
    enviar: bool = True


class CorreoAcceso(BaseModel):
    email: str


class PausaIn(BaseModel):
    desde: str = ""
    hasta: str = ""
    motivo: str = ""


class WhatsappIn(BaseModel):
    whatsapp: str = ""


async def _solo_admin_pausa(request: Request, org_id: int, current_user, db_session: AsyncSession) -> None:
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")


@router.get("/org/{org_id}/alumnos/{user_id}/acceso", summary="Si el acceso de un alumno está parado a mano (administradores).")
async def api_acceso_ver(
    request: Request,
    org_id: int,
    user_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import acceso_cerrado as AC

    await _solo_admin_pausa(request, org_id, current_user, db_session)
    return await AC.estado(org_id, user_id, db_session)


@router.post("/org/{org_id}/alumnos/{user_id}/acceso/parar", summary="«Parar acceso»: cierra la formación y las clases a un alumno, con o sin correo (administradores).")
async def api_acceso_parar(
    request: Request,
    org_id: int,
    user_id: int,
    datos: dict,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import acceso_cerrado as AC

    await _solo_admin_pausa(request, org_id, current_user, db_session)
    d = datos or {}
    return await AC.cerrar(org_id, user_id, str(d.get("motivo") or ""), bool(d.get("avisar")), _nombre(current_user), db_session)


@router.delete("/org/{org_id}/alumnos/{user_id}/acceso/parar", summary="Vuelve a abrir el acceso de un alumno (administradores).")
async def api_acceso_abrir(
    request: Request,
    org_id: int,
    user_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import acceso_cerrado as AC

    await _solo_admin_pausa(request, org_id, current_user, db_session)
    return await AC.abrir(org_id, user_id, db_session)


# «Qué ve y qué le llega» a cada alumno (24/12/2026): services/panel/acceso_persona.py.


class QueVeIn(BaseModel):
    recurso: str
    # True = encender, False = apagar, None = lo normal (sus grupos).
    ve: Optional[bool] = None


@router.get("/org/{org_id}/alumnos/{user_id}/que-ve", summary="Cada clase y cada chat: si lo ve un alumno y por qué (administradores).")
async def api_que_ve(
    request: Request,
    org_id: int,
    user_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import acceso_persona as AP

    await _solo_admin_pausa(request, org_id, current_user, db_session)
    try:
        return await AP.ficha(org_id, user_id, db_session)
    except AP.AccesoError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje) from exc


@router.put("/org/{org_id}/alumnos/{user_id}/que-ve", summary="Enciende o apaga a mano una clase o un chat a un alumno (administradores).")
async def api_que_ve_poner(
    request: Request,
    org_id: int,
    user_id: int,
    data: QueVeIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import acceso_persona as AP

    await _solo_admin_pausa(request, org_id, current_user, db_session)
    try:
        return await AP.poner(org_id, user_id, data.recurso, data.ve, _nombre(current_user), db_session)
    except AP.AccesoError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje) from exc


@router.get("/org/{org_id}/alumnos/{user_id}/avisos", summary="Los avisos que le han llegado a un alumno: móvil y campana (administradores).")
async def api_avisos_alumno(
    request: Request,
    org_id: int,
    user_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import acceso_persona as AP

    await _solo_admin_pausa(request, org_id, current_user, db_session)
    try:
        return await AP.avisos(org_id, user_id, db_session)
    except AP.AccesoError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje) from exc


@router.get("/org/{org_id}/alumnos/{user_id}/pausa", summary="La pausa de la formación de un alumno (administradores).")
async def api_pausa_ver(
    request: Request,
    org_id: int,
    user_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import pausa_formacion as PF

    await _solo_admin_pausa(request, org_id, current_user, db_session)
    return await PF.ver(org_id, user_id, db_session)


@router.put("/org/{org_id}/alumnos/{user_id}/pausa", summary="Pone o cambia la pausa de la formación (una vez, 2 meses como mucho; administradores).")
async def api_pausa_poner(
    request: Request,
    org_id: int,
    user_id: int,
    data: PausaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import pausa_formacion as PF

    await _solo_admin_pausa(request, org_id, current_user, db_session)
    try:
        await PF.poner(org_id, user_id, data.model_dump(), _nombre(current_user), current_user.id, db_session)
    except PF.PausaError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje) from exc
    return await PF.ver(org_id, user_id, db_session)


@router.delete("/org/{org_id}/alumnos/{user_id}/pausa", summary="Termina ya la pausa de la formación (o la quita si no ha empezado; administradores).")
async def api_pausa_terminar(
    request: Request,
    org_id: int,
    user_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import pausa_formacion as PF

    await _solo_admin_pausa(request, org_id, current_user, db_session)
    try:
        await PF.terminar(org_id, user_id, _nombre(current_user), db_session)
    except PF.PausaError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje) from exc
    return await PF.ver(org_id, user_id, db_session)


@router.put("/org/{org_id}/pausa-formacion/whatsapp", summary="El WhatsApp que ve el alumno con la formación en pausa (administradores).")
async def api_pausa_whatsapp(
    request: Request,
    org_id: int,
    data: WhatsappIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import pausa_formacion as PF

    await _solo_admin_pausa(request, org_id, current_user, db_session)
    try:
        return {"whatsapp": await PF.guardar_whatsapp(org_id, data.whatsapp, db_session)}
    except PF.PausaError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje) from exc


@router.post(
    "/org/{org_id}/alumnos/{user_id}/enlace-contrasena",
    summary="Un enlace nuevo de «crear contraseña» para un alumno (15 días), y si se pide, el correo (administradores).",
)
async def api_enlace_contrasena(
    request: Request,
    org_id: int,
    user_id: int,
    data: EnlaceContrasena,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel.enlace_contrasena import dar_enlace

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")
    try:
        return await dar_enlace(org_id, user_id, data.enviar, db_session)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.put(
    "/org/{org_id}/alumnos/{user_id}/correo",
    summary="Cambia el correo con el que entra un alumno (administradores).",
)
async def api_cambiar_correo(
    request: Request,
    org_id: int,
    user_id: int,
    data: CorreoAcceso,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel.enlace_contrasena import cambiar_correo

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")
    try:
        r = await cambiar_correo(org_id, user_id, data.email, db_session)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    # Su pago, su ficha y sus notas van con ella al correo nuevo (24/11,
    # contactos/juntar_correo.py). En blando: el correo ya está cambiado.
    if r.get("cambiado"):
        from src.services.contactos.juntar_correo import mover

        try:
            r["juntado"] = await mover(r["antes"], r["email"], db_session, por=_nombre(current_user), user_id=user_id)
        except Exception:  # noqa: BLE001
            logger.warning("No se pudo juntar lo del correo de antes", exc_info=True)
    return r


@router.post(
    "/org/{org_id}/alumnos/{user_id}/juntar-correo",
    summary="Pasa al correo actual de un alumno todo lo que la escuela tenía con su correo de antes (administradores).",
)
async def api_juntar_correo(
    request: Request,
    org_id: int,
    user_id: int,
    data: CorreoAcceso,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from sqlalchemy import func

    from src.db.user_organizations import UserOrganization
    from src.db.users import User
    from src.services.contactos.juntar_correo import limpio, mover

    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")
    antes = limpio(data.email)
    if "@" not in antes:
        raise HTTPException(status_code=400, detail="Escribe el correo de antes")
    user = (await db_session.execute(select(User).where(User.id == user_id))).scalars().first()
    uo = (
        await db_session.execute(
            select(UserOrganization).where(UserOrganization.user_id == user_id, UserOrganization.org_id == org_id)
        )
    ).scalars().first()
    if user is None or uo is None:
        raise HTTPException(status_code=404, detail="Esa cuenta no es de esta escuela")
    ahora = limpio(user.email)
    if antes == ahora:
        raise HTTPException(status_code=400, detail="Ese ya es su correo de ahora")
    # Nunca juntar a dos personas: si el correo de antes es de OTRA cuenta, no.
    otra = (await db_session.execute(select(User.id).where(func.lower(User.email) == antes))).first()
    if otra:
        raise HTTPException(status_code=409, detail="Ese correo es de otra cuenta de la escuela: no se juntan")
    return await mover(antes, ahora, db_session, por=_nombre(current_user), user_id=user_id)


@router.get(
    "/org/{org_id}/camino",
    summary="El camino de 16 semanas de cada alumno: cuándo entró, en qué semana va y a cuántas clases en directo fue.",
)
async def api_camino(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")
    from src.services.panel.camino import camino

    return await camino(org_id, db_session)


# ── Fin de curso (28/12/2026, services/panel/cierre.py). Solo administradores.


class CierreIn(BaseModel):
    decision: str = ""
    clases_hasta: str = ""
    correo: bool = False
    paso: bool = False
    asunto: str = ""
    texto: str = ""


class CierreEnlaceIn(BaseModel):
    llamada: str = ""


class CierreActivoIn(BaseModel):
    activo: bool = False


async def _admin_cierre(request, org_id, current_user, db_session) -> None:
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")


@router.get("/org/{org_id}/cierre", summary="Quién termina sus 16 semanas, lo que propone la escuela y su carta.")
async def api_cierre(
    request: Request, org_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import cierre

    await _admin_cierre(request, org_id, current_user, db_session)
    return await cierre.pagina(org_id, db_session)


@router.put("/org/{org_id}/cierre/enlace", summary="El enlace para planear la última llamada.")
async def api_cierre_enlace(
    request: Request, org_id: int, body: CierreEnlaceIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import cierre

    await _admin_cierre(request, org_id, current_user, db_session)
    try:
        return {"llamada": await cierre.guardar_enlace(org_id, body.llamada, db_session)}
    except cierre.CierreError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje) from exc


@router.put("/org/{org_id}/cierre/activo", summary="Encender o apagar el fin de curso.")
async def api_cierre_activo(
    request: Request, org_id: int, body: CierreActivoIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import cierre

    await _admin_cierre(request, org_id, current_user, db_session)
    try:
        return {"activo": await cierre.encender(org_id, body.activo, db_session)}
    except cierre.CierreError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje) from exc


@router.post("/org/{org_id}/cierre/{user_id}/prueba", summary="Mandarse a uno mismo la carta de fin de curso.")
async def api_cierre_prueba(
    request: Request, org_id: int, user_id: int, body: CierreIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import cierre

    await _admin_cierre(request, org_id, current_user, db_session)
    try:
        await cierre.probar(org_id, user_id, current_user.email, body.asunto, body.texto, db_session)
    except cierre.CierreError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje) from exc
    return {"ok": True}


@router.put("/org/{org_id}/cierre/{user_id}", summary="Decidir si un alumno que termina sigue o acaba aquí.")
async def api_cierre_decidir(
    request: Request, org_id: int, user_id: int, body: CierreIn, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import cierre

    await _admin_cierre(request, org_id, current_user, db_session)
    try:
        return await cierre.decidir(org_id, user_id, body.model_dump(), _nombre(current_user), int(current_user.id), db_session)
    except cierre.CierreError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje) from exc


@router.delete("/org/{org_id}/cierre/{user_id}", summary="Deshacer la decisión y volver a abrirle sus clases.")
async def api_cierre_deshacer(
    request: Request, org_id: int, user_id: int, current_user: PublicUser = Depends(get_current_user), db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.panel import cierre

    await _admin_cierre(request, org_id, current_user, db_session)
    await cierre.deshacer(org_id, user_id, _nombre(current_user), db_session)
    return {"ok": True}


# ── Abrir un módulo a mano a un alumno que va por avance (Progreso).


@router.post(
    "/org/{org_id}/alumnos/{user_id}/modulos/{chapter_uuid}/abrir",
    summary="Abrirle ya un módulo de la formación a un alumno que va por avance (administradores).",
)
async def api_abrir_modulo(
    request: Request,
    org_id: int,
    user_id: int,
    chapter_uuid: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.courses.avance_modulos import abrir_a_mano

    await _admin_progreso(request, org_id, current_user, db_session)
    por = " ".join(x for x in [current_user.first_name, current_user.last_name] if x).strip() or current_user.username
    r = await abrir_a_mano(org_id, user_id, chapter_uuid, por, db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.delete(
    "/org/{org_id}/alumnos/{user_id}/modulos/{chapter_uuid}/abrir",
    summary="Deshacer «Abrir ya» (solo lo abierto a mano).",
)
async def api_quitar_apertura(
    request: Request,
    org_id: int,
    user_id: int,
    chapter_uuid: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.courses.avance_modulos import quitar_apertura_a_mano

    await _admin_progreso(request, org_id, current_user, db_session)
    r = await quitar_apertura_a_mano(org_id, user_id, chapter_uuid, db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


# ── Recordatorio a un alumno (Progreso). Solo administradores, y siempre a mano.


class RecordatorioIn(BaseModel):
    tipo: str = "semana"
    asunto: str = ""
    texto: str = ""
    # True = mandármelo a mí para ver cómo queda (no cuenta como recordatorio).
    a_mi: bool = False


async def _admin_progreso(request: Request, org_id: int, current_user, db_session: AsyncSession) -> None:
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")


@router.get("/org/{org_id}/recordatorio/plantillas", summary="Textos del recordatorio a alumnos.")
async def api_recordatorio_plantillas(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_progreso(request, org_id, current_user, db_session)
    return await recordatorio.leer_plantillas(org_id, db_session)


@router.put("/org/{org_id}/recordatorio/plantillas", summary="Guardar los textos del recordatorio.")
async def api_recordatorio_guardar(
    request: Request,
    org_id: int,
    datos: dict,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_progreso(request, org_id, current_user, db_session)
    try:
        return await recordatorio.guardar_plantillas(org_id, datos, db_session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/org/{org_id}/recordatorio/{user_id}/vista", summary="Cómo le llegaría el recordatorio (no manda nada).")
async def api_recordatorio_vista(
    request: Request,
    org_id: int,
    user_id: int,
    datos: RecordatorioIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_progreso(request, org_id, current_user, db_session)
    try:
        return await recordatorio.montar(org_id, user_id, datos.tipo, datos.asunto, datos.texto, db_session)
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/org/{org_id}/recordatorio/{user_id}", summary="Mandar el recordatorio a ese alumno (o a mí, de prueba).")
async def api_recordatorio_enviar(
    request: Request,
    org_id: int,
    user_id: int,
    datos: RecordatorioIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_progreso(request, org_id, current_user, db_session)
    a_mi = (current_user.email or "") if datos.a_mi else ""
    if datos.a_mi and not a_mi:
        raise HTTPException(status_code=400, detail="Tu cuenta no tiene correo")
    try:
        return await recordatorio.enviar(
            org_id, user_id, datos.tipo, datos.asunto, datos.texto, _nombre(current_user), db_session, a_mi=a_mi
        )
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ── Recordatorio automático «1 semana sin entrar» (Avisos). Solo administradores.


class AutoIn(BaseModel):
    activo: bool


class AutoVistaIn(BaseModel):
    asunto: str = ""
    texto: str = ""
    a_mi: bool = False


@router.get("/org/{org_id}/recordatorio-auto", summary="Estado del recordatorio automático y a quién le tocaría hoy.")
async def api_recordatorio_auto(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_progreso(request, org_id, current_user, db_session)
    from src.services.panel.testers import grupos_de_testers, ids_testers

    estado = await recordatorio.leer_auto(org_id, db_session)
    candidatos = await recordatorio.candidatos_auto(org_id, db_session)
    grupos = await grupos_de_testers(org_id, db_session)
    return {
        **estado,
        "le_tocaria_hoy": [
            {"user_id": a["user_id"], "nombre": a["nombre"], "email": a["email"], "ultima_entrada": a["ultima_entrada"], "dias": a["estado"].get("dias")}
            for a in candidatos
        ],
        "testers": {"grupo": grupos[0].name if grupos else "", "cuentas": len(await ids_testers(org_id, db_session))},
    }


@router.put("/org/{org_id}/recordatorio-auto", summary="Activar o desactivar el recordatorio automático.")
async def api_recordatorio_auto_guardar(
    request: Request,
    org_id: int,
    datos: AutoIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_progreso(request, org_id, current_user, db_session)
    try:
        return await recordatorio.guardar_auto(org_id, datos.activo, _nombre(current_user), db_session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/org/{org_id}/recordatorio-auto/vista", summary="El correo automático con un alumno de ejemplo (o mandármelo a mí).")
async def api_recordatorio_auto_vista(
    request: Request,
    org_id: int,
    datos: AutoVistaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_progreso(request, org_id, current_user, db_session)
    a_mi = (current_user.email or "") if datos.a_mi else ""
    if datos.a_mi and not a_mi:
        raise HTTPException(status_code=400, detail="Tu cuenta no tiene correo")
    return await recordatorio.vista_auto(org_id, datos.asunto, datos.texto, db_session, enviar_a=a_mi)


# ── El resumen semanal (services/notifications/resumen_semanal.py). Solo administradores.


class ResumenVistaIn(BaseModel):
    # El alumno con el que se enseña. Sin él, el de ejemplo.
    user_id: Optional[int] = None
    a_mi: bool = False


class ResumenBajaIn(BaseModel):
    baja: bool


@router.get("/org/{org_id}/resumen-semanal", summary="El interruptor del resumen semanal y a quién le saldría el lunes.")
async def api_resumen_semanal(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_progreso(request, org_id, current_user, db_session)
    from src.services.notifications import resumen_semanal as R

    return await R.estado_panel(org_id, db_session)


@router.put("/org/{org_id}/resumen-semanal", summary="Encender o apagar el resumen semanal.")
async def api_resumen_semanal_guardar(
    request: Request,
    org_id: int,
    datos: AutoIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_progreso(request, org_id, current_user, db_session)
    from src.services.notifications import resumen_semanal as R

    try:
        return await R.guardar_ajuste(org_id, datos.activo, _nombre(current_user), db_session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/org/{org_id}/resumen-semanal/vista", summary="El resumen de un alumno tal cual le llegaría (o mandármelo a mí).")
async def api_resumen_semanal_vista(
    request: Request,
    org_id: int,
    datos: ResumenVistaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_progreso(request, org_id, current_user, db_session)
    from src.services.notifications import resumen_semanal as R

    a_mi = (current_user.email or "") if datos.a_mi else ""
    if datos.a_mi and not a_mi:
        raise HTTPException(status_code=400, detail="Tu cuenta no tiene correo")
    try:
        return await R.vista(org_id, datos.user_id, db_session, enviar_a=a_mi)
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.put("/org/{org_id}/alumnos/{user_id}/resumen-semanal", summary="Quitarle (o devolverle) el resumen semanal a un alumno.")
async def api_resumen_semanal_baja(
    request: Request,
    org_id: int,
    user_id: int,
    datos: ResumenBajaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_progreso(request, org_id, current_user, db_session)
    from src.services.notifications import resumen_semanal as R

    if not await R.es_alumno_de(org_id, user_id, db_session):
        raise HTTPException(status_code=404, detail="Ese alumno no está en la escuela")
    if datos.baja:
        await R.dar_de_baja(user_id, db_session, por=_nombre(current_user))
    else:
        await R.volver_a_apuntar(user_id, db_session)
    return {"baja": await R.esta_de_baja(user_id, db_session)}


# ── El recordatorio del plan de estudio de cada alumno (services/plan/plan.py).


@router.get("/org/{org_id}/plan-estudio", summary="El interruptor del recordatorio del plan y cuántos alumnos lo tienen.")
async def api_plan_estudio(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_progreso(request, org_id, current_user, db_session)
    from src.services.plan import plan as plan_estudio

    return await plan_estudio.resumen_panel(org_id, db_session)


@router.put("/org/{org_id}/plan-estudio", summary="Encender o apagar el recordatorio del plan de estudio.")
async def api_plan_estudio_guardar(
    request: Request,
    org_id: int,
    datos: AutoIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_progreso(request, org_id, current_user, db_session)
    from src.services.plan import plan as plan_estudio

    try:
        await plan_estudio.guardar_ajuste(org_id, datos.activo, _nombre(current_user), db_session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return await plan_estudio.resumen_panel(org_id, db_session)


# ── El correo de Rida al reservar una llamada (Avisos). Solo administradores.
# services/contactos/correo_reserva.py


class CorreoReservaIn(BaseModel):
    activo: Optional[bool] = None
    asunto: Optional[str] = None
    texto: Optional[str] = None


class CorreoReservaVistaIn(BaseModel):
    asunto: str = ""
    texto: str = ""
    a_mi: bool = False


async def _estado_correo_reserva(org_id: int, db_session: AsyncSession, conexion: Optional[dict] = None) -> dict:
    from sqlmodel import select

    from src.db.contact_event import ContactEvent
    from src.services.contactos import correo_reserva as C

    estado = await C.leer(db_session, org_id)
    enviados = (
        await db_session.execute(select(ContactEvent.id).where(ContactEvent.kind == C.TIPO_EVENTO))
    ).all()
    return {
        **estado,
        "conexion": conexion if conexion is not None else await C.estado_conexion(),
        "ultimo_aviso": C.ultimo_aviso(),
        "ultima_reserva": C.ultima_reserva(),
        "enviados": len(enviados),
    }


@router.get("/org/{org_id}/correo-reserva", summary="El correo de Rida al reservar: texto, si está encendido y si Calendly avisa.")
async def api_correo_reserva(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_progreso(request, org_id, current_user, db_session)
    return await _estado_correo_reserva(org_id, db_session)


@router.put("/org/{org_id}/correo-reserva", summary="Guardar el texto y encenderlo o apagarlo (al encenderlo, conecta Calendly).")
async def api_correo_reserva_guardar(
    request: Request,
    org_id: int,
    datos: CorreoReservaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.contactos import correo_reserva as C

    await _admin_progreso(request, org_id, current_user, db_session)
    try:
        await C.guardar(org_id, datos.model_dump(), _nombre(current_user), db_session)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    # Encenderlo sin que Calendly avise no serviría de nada: se conecta aquí.
    conexion = await C.conectar() if datos.activo else None
    return await _estado_correo_reserva(org_id, db_session, conexion)


@router.post("/org/{org_id}/correo-reserva/vista", summary="El correo de Rida con una reserva de ejemplo (o mandármelo a mí).")
async def api_correo_reserva_vista(
    request: Request,
    org_id: int,
    datos: CorreoReservaVistaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.contactos import correo_reserva as C

    await _admin_progreso(request, org_id, current_user, db_session)
    a_mi = (current_user.email or "") if datos.a_mi else ""
    if datos.a_mi and not a_mi:
        raise HTTPException(status_code=400, detail="Tu cuenta no tiene correo")
    try:
        return await C.vista(
            org_id, datos.asunto, datos.texto, db_session, enviar_a=a_mi, nombre=getattr(current_user, "first_name", "") or ""
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/org/{org_id}/correo-reserva/conectar", summary="Volver a pedirle a Calendly que avise a la escuela de cada reserva.")
async def api_correo_reserva_conectar(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.contactos import correo_reserva as C

    await _admin_progreso(request, org_id, current_user, db_session)
    return await _estado_correo_reserva(org_id, db_session, await C.conectar(forzar=True))


# ── Anuncios (solo administradores: es dinero) ─────────────────────────────


async def _solo_admin(request: Request, org_id: int, current_user, db_session: AsyncSession) -> None:
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")


@router.get("/org/{org_id}/inicio", summary="El inicio del panel: cifras del periodo contra el anterior, lo de hoy, el embudo y las últimas ventas (administradores).")
async def api_inicio(
    request: Request,
    org_id: int,
    periodo: str = "semana",
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    # Lleva dinero: solo administradores. El closer tiene su inicio de siempre.
    await _solo_admin(request, org_id, current_user, db_session)
    from src.services.panel.inicio import inicio

    return await inicio(org_id, periodo, db_session)


class VerComo(BaseModel):
    user_id: int


@router.post("/org/{org_id}/ver-como", summary="Sesión de solo lectura para ver la escuela como un alumno (administradores y monitor).")
async def api_ver_como(
    request: Request,
    org_id: int,
    data: VerComo,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo.monitores import es_monitor
    from src.services.panel.ver_como import entrada

    # El monitor también (30/12/2026), sin dinero ni conversaciones privadas.
    monitor = not await _es_admin(current_user, org_id, db_session) and await es_monitor(current_user.id, org_id, db_session)
    if not monitor:
        await _solo_admin(request, org_id, current_user, db_session)
    r = await entrada(org_id, current_user.id, data.user_id, db_session, monitor=monitor)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.get("/org/{org_id}/ads", summary="Campañas de anuncios con los leads, matrículas y ventas que trajo cada una.")
async def api_ads(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    return await ads.panel_ads(org_id, db_session)


class CampanaIn(BaseModel):
    nombre: Optional[str] = None
    plataforma: Optional[str] = None
    utm_campaign: Optional[str] = None
    inicio: Optional[str] = None
    fin: Optional[str] = None
    gasto: Optional[float] = None
    notas: Optional[str] = None


class NombreAnuncioIn(BaseModel):
    meta: str
    nombre: str = ""


@router.put("/org/{org_id}/ads/nombre", summary="El nombre de la escuela de un anuncio (el de Meta no se puede cambiar).")
async def api_nombre_anuncio(
    request: Request,
    org_id: int,
    data: NombreAnuncioIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    r = await ads.guardar_nombre(org_id, data.meta, data.nombre, db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.post("/org/{org_id}/ads", summary="Apunta una campaña.")
async def api_nueva_campana(
    request: Request,
    org_id: int,
    data: CampanaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    r = await ads.guardar(org_id, data.model_dump(exclude_none=True), db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.put("/org/{org_id}/ads/{campana_id}", summary="Cambia una campaña (gasto, fechas…).")
async def api_cambiar_campana(
    request: Request,
    org_id: int,
    campana_id: int,
    data: CampanaIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    r = await ads.guardar(org_id, data.model_dump(exclude_none=True), db_session, campana_id)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.delete("/org/{org_id}/ads/{campana_id}", summary="Borra una campaña (los leads no se tocan).")
async def api_borrar_campana(
    request: Request,
    org_id: int,
    campana_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    if not await ads.borrar(org_id, campana_id, db_session):
        raise HTTPException(status_code=404, detail="No existe esa campaña")
    return {"ok": True}


# ── Tandas y grupos (25/10/2026, services/panel/tandas.py) ────────────────


class TandasIn(BaseModel):
    activo: Optional[bool] = None
    desde: Optional[str] = None
    tanda: Optional[str] = None


@router.get("/org/{org_id}/tandas", summary="Grupos automáticos al pagar, grupos y quién ve cada curso y canal.")
async def api_tandas(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    from src.services.panel import tandas

    return await tandas.resumen(org_id, db_session)


@router.put("/org/{org_id}/tandas", summary="Enciende o apaga los grupos automáticos al pagar.")
async def api_guardar_tandas(
    request: Request,
    org_id: int,
    data: TandasIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    from src.services.panel import tandas

    cambios = data.model_dump(exclude_none=True)
    if cambios.get("desde") and len(cambios["desde"]) != 10:
        raise HTTPException(status_code=400, detail="La fecha va como AAAA-MM-DD")
    r = await tandas.guardar(org_id, cambios, db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    if r.get("activo"):
        # Que el grupo del programa exista ya (y se pueda elegir en el Acceso
        # de cursos y canales) antes de que pague nadie.
        await tandas.grupo_del_programa(org_id, db_session)
    return await tandas.resumen(org_id, db_session)


@router.post("/org/{org_id}/tandas/beta", summary="Mete en «Beta» a los alumnos de antes del cambio que no están en el programa nuevo.")
async def api_tandas_beta(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    from src.services.panel import tandas

    return await tandas.meter_en_beta(org_id, db_session)


class DecidirIn(BaseModel):
    user_id: int
    # «nuevo» o «beta»
    a: str


@router.get("/org/{org_id}/tandas/por-decidir", summary="Alumnos que han pagado y esperan que se elija su grupo.")
async def api_tandas_por_decidir(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    from src.services.panel import tandas

    pendientes = await tandas.por_decidir(org_id, db_session)
    return {"n": len(pendientes), "alumnos": [{"id": a["id"], "nombre": a["nombre"], "entro": a["entro"]} for a in pendientes]}


@router.post("/org/{org_id}/tandas/decidir", summary="Pone a un alumno nuevo en el programa nuevo o en la beta.")
async def api_tandas_decidir(
    request: Request,
    org_id: int,
    data: DecidirIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _solo_admin(request, org_id, current_user, db_session)
    from src.services.panel import tandas

    r = await tandas.decidir(org_id, data.user_id, data.a, db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


# ── Organizar clases (rediseño, rama diseno, 08/11/2026) ─────────────────────
# Qué ve cada grupo, quién da cada clase y mover alumnos de grupo. Leer, el
# equipo; cambiar, solo administradores. Ver services/panel/organizar.py.


class OrgGruposIn(BaseModel):
    grupos: list[int] = []


class OrgProfeIn(BaseModel):
    profe: str = ""


class OrgMoverIn(BaseModel):
    user_id: int
    sacar_de: list[int] = []
    meter_en: list[int] = []


def _org_error(exc):
    return HTTPException(status_code=exc.status, detail=exc.motivo)


@router.get("/org/{org_id}/organizar", summary="Las clases en directo con sus grupos, quién las da y los alumnos de cada grupo.")
async def api_organizar(
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.routers.tareas import _equipo
    from src.services.panel import organizar

    from src.services.equipo.monitores import es_monitor

    admin = bool(await _equipo(current_user, org_id, db_session))
    datos = await organizar.panel(org_id, db_session)
    if not admin:  # quien solo mira no necesita sus correos
        datos["alumnos"] = [{k: v for k, v in a.items() if k != "email"} for a in datos["alumnos"]]
    return {**datos, "admin": admin, "ver_como": admin or await es_monitor(current_user.id, org_id, db_session)}


@router.put("/org/{org_id}/organizar/clase/{uuid}/grupos", summary="Qué grupos ven esta clase.")
async def api_organizar_grupos(
    org_id: int,
    uuid: str,
    data: OrgGruposIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.routers.tareas import _admin
    from src.services.panel import organizar

    await _admin(current_user, org_id, db_session)
    try:
        return await organizar.poner_grupos(org_id, uuid, data.grupos, db_session)
    except organizar.OrganizarError as exc:
        raise _org_error(exc)


@router.put("/org/{org_id}/organizar/clase/{uuid}/profe", summary="Quién da la clase (profe o monitor).")
async def api_organizar_profe(
    org_id: int,
    uuid: str,
    data: OrgProfeIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.routers.tareas import _admin
    from src.services.panel import organizar

    await _admin(current_user, org_id, db_session)
    try:
        return await organizar.poner_profe(org_id, uuid, data.profe, db_session)
    except organizar.OrganizarError as exc:
        raise _org_error(exc)


@router.post("/org/{org_id}/organizar/alumno", summary="Mueve a un alumno de unos grupos a otros.")
async def api_organizar_mover(
    org_id: int,
    data: OrgMoverIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.routers.tareas import _admin
    from src.services.panel import organizar

    await _admin(current_user, org_id, db_session)
    try:
        return await organizar.mover_alumno(org_id, data.user_id, data.sacar_de, data.meter_en, db_session)
    except organizar.OrganizarError as exc:
        raise _org_error(exc)


# ── Una semana en la clase del otro grupo (08/11/2026) ──
# Ver services/tareas/cambio_semana.py. Solo administradores.


class OrgCambioIn(BaseModel):
    user_id: int
    semana_id: int
    # 0 = deshacer (vuelve a su clase).
    destino_id: int = 0


@router.get("/org/{org_id}/organizar/alumno/{user_id}/semanas", summary="Las semanas que vienen de un alumno y a qué clase del otro grupo podría ir.")
async def api_organizar_semanas_alumno(
    org_id: int,
    user_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.routers.tareas import _admin
    from src.services.tareas.cambio_semana import opciones

    await _admin(current_user, org_id, db_session)
    return {"semanas": await opciones(org_id, user_id, db_session)}


@router.put("/org/{org_id}/organizar/alumno/cambio", summary="Esta semana va a la clase del otro grupo (o deshacerlo).")
async def api_organizar_cambio(
    org_id: int,
    data: OrgCambioIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.routers.tareas import _admin
    from src.services.tareas.cambio_semana import CambioError, cambiar

    await _admin(current_user, org_id, db_session)
    try:
        return await cambiar(org_id, data.semana_id, data.user_id, data.destino_id or None, _nombre(current_user), db_session)
    except CambioError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.mensaje)


# ── La cuenta de auditoría (14/12/2026, certificación ARP) ─────────────────
# Ver services/equipo/auditores.py. Solo administradores.


class CuentaAuditoria(BaseModel):
    email: str = ""
    nombre: str = ""
    #: La de quien revisa la app para Apple o Google: puede escribir.
    revision: bool = False


async def _solo_admin_auditoria(request: Request, org_id: int, current_user, db_session: AsyncSession) -> None:
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    if not await _es_admin(current_user, org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo administradores")


@router.get("/org/{org_id}/auditoria", summary="Las cuentas de auditoría (administradores).")
async def api_auditoria(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import auditores

    await _solo_admin_auditoria(request, org_id, current_user, db_session)
    return await auditores.listar(org_id, db_session)


@router.post("/org/{org_id}/auditoria", summary="Crea (o reaprovecha) la cuenta de auditoría y le da una contraseña nueva (administradores).")
async def api_crear_auditoria(
    request: Request,
    org_id: int,
    data: CuentaAuditoria,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import auditores

    await _solo_admin_auditoria(request, org_id, current_user, db_session)
    try:
        return await auditores.crear_cuenta(org_id, data.email or auditores.EMAIL_ARP, data.nombre, db_session, data.revision)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/org/{org_id}/auditoria/{user_id}/contrasena", summary="Otra contraseña para la cuenta de auditoría (administradores).")
async def api_clave_auditoria(
    request: Request,
    org_id: int,
    user_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import auditores

    await _solo_admin_auditoria(request, org_id, current_user, db_session)
    try:
        return await auditores.nueva_contrasena(org_id, user_id, db_session)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.delete("/org/{org_id}/auditoria/{user_id}", summary="Quita el acceso a la cuenta de auditoría (administradores).")
async def api_quitar_auditoria(
    request: Request,
    org_id: int,
    user_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.equipo import auditores

    await _solo_admin_auditoria(request, org_id, current_user, db_session)
    try:
        await auditores.quitar_acceso(org_id, user_id, db_session)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return {"ok": True}


# ─── Actualizaciones (22/12/2026) ───────────────────────────────────────────
# Ver services/actualizaciones/actualizaciones.py. Solo administradores.
class DecisionIn(BaseModel):
    decision: str = ""
    nota: str = ""


class ApunteIn(BaseModel):
    texto: str = ""


@router.get("/org/{org_id}/actualizaciones", summary="Lo que se va a subir y lo ya subido (administradores).")
async def api_actualizaciones(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.actualizaciones import actualizaciones as AC

    await _solo_admin_auditoria(request, org_id, current_user, db_session)
    return await AC.listar(org_id, db_session)


@router.put("/org/{org_id}/actualizaciones/cambio/{cambio_id}", summary="Dejar un cambio para la siguiente, quitarlo o ponerle una nota (administradores).")
async def api_decidir_cambio(
    request: Request,
    org_id: int,
    cambio_id: str,
    datos: DecisionIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.actualizaciones import actualizaciones as AC

    await _solo_admin_auditoria(request, org_id, current_user, db_session)
    try:
        return await AC.decidir(org_id, cambio_id, datos.decision, datos.nota, db_session)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/org/{org_id}/actualizaciones/apuntes", summary="Apuntar algo para cambiar (administradores).")
async def api_apuntar_cambio(
    request: Request,
    org_id: int,
    datos: ApunteIn,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.actualizaciones import actualizaciones as AC

    await _solo_admin_auditoria(request, org_id, current_user, db_session)
    try:
        return await AC.apuntar(org_id, datos.texto, (getattr(current_user, "first_name", "") or "").strip(), db_session)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.delete("/org/{org_id}/actualizaciones/apuntes/{apunte_id}", summary="Borrar algo apuntado (administradores).")
async def api_borrar_apunte(
    request: Request,
    org_id: int,
    apunte_id: str,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.actualizaciones import actualizaciones as AC

    await _solo_admin_auditoria(request, org_id, current_user, db_session)
    return await AC.borrar_apunte(org_id, apunte_id, db_session)
