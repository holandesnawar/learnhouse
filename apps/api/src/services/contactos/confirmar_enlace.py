"""
«Confirmo mi asistencia»: la persona confirma ella misma su llamada
(24/12/2026, propuesta de una closer: "solicitar una confirmación obligatoria
dentro de un plazo determinado").

- El correo de Rida al reservar lleva un botón y el primer WhatsApp un enlace a
  `/auth/confirmar-llamada?c=<cita>.<firma>`. La página enseña el día y la hora
  y dos salidas: confirmar o elegir otra hora (la página de Calendly de su
  cita).
- ⚠️ **Abrir el enlace NO confirma**: hay que pulsar el botón (POST). WhatsApp y
  los antivirus del correo abren los enlaces solos para enseñar la vista
  previa, y confirmarían a gente que no ha hecho nada.
- El enlace solo lleva el id de la cita y la firma, ningún dato suyo. Lo demás
  se lee de la agenda (`agenda.py`), así que la página sabe también si la
  llamada se ha cancelado o ya ha pasado.
- Se guarda como el «Confirmada» de siempre (`confirmar_llamada.py`): la misma
  marca en la agenda, la tarjeta y los KPIs, con `como: "enlace"`.
- **El plazo** (`plazo`): 12 horas antes; si reservó con poca antelación, a la
  mitad del tiempo que queda; y nunca de madrugada.
- ⚠️ **Nada se cancela solo.** Quien no confirma a tiempo sale en Llamadas en
  «No han confirmado a tiempo» y el closer decide. Los correos de la escuela no
  siempre llegan: cancelar sin mirar echaría a gente que no se enteró. Se
  revisa con los números de KPIs → «¿Sirve confirmar la llamada?».
"""

import hashlib
import hmac
from datetime import datetime, timedelta, timezone
from typing import Optional
from zoneinfo import ZoneInfo

from sqlmodel.ext.asyncio.session import AsyncSession

HORAS_ANTES = 12
#: El botón del correo de prueba («Mandármelo a mí»): se ve la página, no se guarda nada.
EJEMPLO = "ejemplo"
ZONA = ZoneInfo("Europe/Amsterdam")


def _fecha(texto: str) -> Optional[datetime]:
    try:
        d = datetime.fromisoformat(str(texto or "").replace("Z", "+00:00"))
    except ValueError:
        return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def plazo(inicio: str, reservada: str) -> Optional[datetime]:
    """Hasta cuándo puede confirmar. Función pura, con test.

    12 h antes de la llamada, o la mitad de lo que haya entre que reservó y la
    llamada si es menos de un día. Si cae de noche (de 22 a 9, hora de Países
    Bajos), a las 9 de la mañana; y si a esa hora ya faltan menos de 2 h para
    la llamada, a las 21 de la víspera."""
    empieza = _fecha(inicio)
    if empieza is None:
        return None
    antes = timedelta(hours=HORAS_ANTES)
    reservo = _fecha(reservada)
    if reservo is not None and reservo < empieza:
        antes = min(antes, (empieza - reservo) / 2)
    hasta = (empieza - antes).astimezone(ZONA)
    if 9 <= hasta.hour < 22:
        return hasta.astimezone(timezone.utc)
    manana = hasta.date() + timedelta(days=1 if hasta.hour >= 22 else 0)
    a_las_9 = datetime(manana.year, manana.month, manana.day, 9, tzinfo=ZONA)
    if empieza - a_las_9 >= timedelta(hours=2):
        return a_las_9.astimezone(timezone.utc)
    vispera = a_las_9.date() - timedelta(days=1)
    a_las_21 = datetime(vispera.year, vispera.month, vispera.day, 21, tzinfo=ZONA)
    if reservo is None or a_las_21 - reservo >= timedelta(hours=2):
        return a_las_21.astimezone(timezone.utc)
    return hasta.astimezone(timezone.utc)


# ── el enlace ──────────────────────────────────────────────────────────────


def _firma(uuid: str, secreto: str) -> str:
    return hmac.new(secreto.encode(), f"confirmar-llamada:{uuid}".encode(), hashlib.sha256).hexdigest()[:20]


def _secreto() -> str:
    from src.services.contactos.correo_reserva import _secreto as s

    return s()


def token_de(uuid: str, secreto: str) -> str:
    return f"{uuid}.{_firma(uuid, secreto)}" if uuid and secreto else ""


def uuid_del_token(token: str, secreto: str) -> str:
    """El id del evento si la firma es buena; "" si no. Función pura."""
    uuid, _, firma = str(token or "").strip().partition(".")
    if not uuid or not secreto or not hmac.compare_digest(firma, _firma(uuid, secreto)):
        return ""
    return uuid


def url_de(uuid: str) -> str:
    from src.services.users.emails import _school_url

    token = token_de(uuid, _secreto())
    return f"{_school_url().rstrip('/')}/auth/confirmar-llamada?c={token}" if token else ""


def para_la_cita(cita: dict) -> dict:
    """Lo que se le añade a cada cita del panel: su enlace y su plazo. Vacío si
    está cancelada o no tiene id."""
    from src.services.contactos.reservar import uuid_de_cita

    uuid = uuid_de_cita(cita.get("id") or "")
    if not uuid or cita.get("estado") != "activa":
        return {"confirmar_url": "", "confirmar_antes": ""}
    hasta = plazo(cita.get("inicio") or "", cita.get("reservada") or "")
    return {"confirmar_url": url_de(uuid), "confirmar_antes": hasta.isoformat() if hasta else ""}


# ── la página ──────────────────────────────────────────────────────────────


async def _cita(uuid: str) -> Optional[dict]:
    """La cita de ese evento. Si no está en la copia de la agenda (acaba de
    reservar), se lee otra vez de Calendly."""
    from src.services.contactos.agenda import agenda
    from src.services.contactos.reservar import uuid_de_cita

    for forzar in (False, True):
        citas = [c for c in (await agenda(forzar=forzar)).get("citas") or [] if uuid_de_cita(c.get("id") or "") == uuid]
        if citas:
            return next((c for c in citas if c.get("estado") == "activa"), citas[0])
    return None


async def ver(token: str, db_session: AsyncSession) -> dict:
    """Lo que enseña la página. `estado`: pendiente · confirmada · pasada ·
    cancelada · no-vale · no-se-sabe (Calendly no contesta). De la persona solo
    el nombre de pila: el enlace puede acabar reenviado."""
    from src.services.contactos.confirmar_llamada import confirmadas
    from src.services.contactos.correo_reserva import nombre_pila

    uuid = uuid_del_token(token, _secreto())
    if not uuid:
        return {"estado": "no-vale"}
    if uuid == EJEMPLO:
        return {
            "nombre": "Ana", "plataforma": "Google Meet", "cambiar_url": "", "estado": "pendiente",
            "inicio": (datetime.now(timezone.utc) + timedelta(days=2)).isoformat(),
            "antes": (datetime.now(timezone.utc) + timedelta(days=1)).isoformat(),
        }
    cita = await _cita(uuid)
    if cita is None:
        return {"estado": "no-se-sabe"}
    datos = {
        "nombre": nombre_pila(cita.get("nombre") or ""),
        "inicio": cita.get("inicio") or "",
        "plataforma": cita.get("plataforma") or "",
        "cambiar_url": cita.get("cambiar_url") or "",
    }
    if cita.get("estado") != "activa":
        return {**datos, "cambiar_url": "", "estado": "cancelada", "reprogramada": bool(cita.get("reprogramada"))}
    empieza = _fecha(datos["inicio"])
    if empieza is not None and empieza <= datetime.now(timezone.utc):
        return {**datos, "cambiar_url": "", "estado": "pasada"}
    if cita.get("id") in await confirmadas(db_session):
        return {**datos, "estado": "confirmada"}
    hasta = plazo(datos["inicio"], cita.get("reservada") or "")
    return {**datos, "estado": "pendiente", "antes": hasta.isoformat() if hasta else ""}


async def confirmar_ella(token: str, db_session: AsyncSession) -> dict:
    """Ha pulsado el botón. Vale también con el plazo pasado, mientras la
    llamada siga en pie: mejor tarde que un hueco vacío."""
    from src.services.contactos.confirmar_llamada import confirmar

    datos = await ver(token, db_session)
    if datos["estado"] != "pendiente":
        return datos
    if uuid_del_token(token, _secreto()) == EJEMPLO:
        return {**datos, "estado": "confirmada"}
    cita = await _cita(uuid_del_token(token, _secreto())) or {}
    r = await confirmar(
        cita.get("id") or "", cita.get("email") or "", cita.get("nombre") or "", cita.get("inicio") or "", "", db_session,
        como="enlace",
    )
    return {**datos, "estado": "confirmada" if r.get("ok") else "no-se-sabe"}
