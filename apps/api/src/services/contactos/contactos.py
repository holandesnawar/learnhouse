"""
Contactos: todo lo que la escuela sabe de cada persona, en un solo sitio.

Para qué
--------
Antes de escribir a alguien hay que saber tres cosas: qué ha visto (¿el
precio?), de qué campaña viene y qué ha hecho con nosotros (¿descargó una
guía?, ¿llegó al pago?, ¿ya paga?). Eso estaba repartido en tres tablas y en
systeme.io. Aquí se junta por correo y se enseña como un historial.

De dónde sale cada cosa
-----------------------
- `enrollment_request`  → "pidió plaza" (el formulario que no cobra).
- `enrollment`          → "empezó la matrícula" y, si pagó, "pagó".
- `contact_event`       → lo demás: guías, Instagram, reuniones…
- `user`                → si ya tiene cuenta en la escuela.
- systeme.io (en vivo)  → sus etiquetas, que es "en qué campaña está".

La fusión es una función pura (`fusionar_contactos`) para poder probarla sin
base de datos. Lo que habla con systeme.io va aparte y falla en blando: si el
CRM no contesta, el historial se enseña igual, sin etiquetas.
"""

import json
import logging
import os
import re
import unicodedata
from datetime import datetime, timedelta, timezone
from typing import Optional

import httpx
from sqlmodel import func, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.contact_event import ContactEvent, ContactEventCreate
from src.db.enrollment import Enrollment
from src.db.enrollment_request import EnrollmentRequest
from src.db.reservas import ReservaPago, ReservaPlaza
from src.db.user_organizations import UserOrganization
from src.db.users import User
from src.security.rbac.constants import STUDENT_ROLE_ID
from src.services.contactos.llamadas import avisar_equipo_llamada, extra_serializado
from src.services.crm.systeme import SYSTEME_BASE, _headers
from src.services.payments.solicitudes import resumen_del_lead

logger = logging.getLogger(__name__)

#: Cómo se llama en cristiano cada cosa que pudo hacer.
NOMBRES_TIPO = {
    "guia-bases": "Descargó la guía de las bases",
    "guia-hebben": "Descargó la guía hebben/zijn",
    "guia": "Descargó una guía",
    "lista-espera": "Se apuntó a la lista de espera",
    # 27/12/2026: entra en Matrículas, en «Más adelante» con nivel intermedio.
    "lista-intermedio": "Se apuntó a la lista de espera de Holandés intermedio",
    # 27/12/2026: la ventana de la web con nombre y teléfono (asesor.py).
    "asesor": "Pidió hablar con un asesor (dejó su teléfono)",
    "instagram": "Escribió por Instagram",
    "solicitud": "Pidió plaza por el formulario",
    "agendar-empezado": "Empezó el formulario de llamada (dejó sus datos)",
    # El proceso de admisión (02/10): es una MATRÍCULA, no una llamada. El
    # texto real lo arma `_que_admision` con lo que vio y dónde se quedó.
    "admision": "Empezó el proceso de admisión (dejó sus datos para ver el vídeo)",
    "enlace-pago": "El equipo le creó un enlace de pago",
    "cualificacion": "Pidió una llamada (contestó la cualificación)",
    "matricula": "Empezó la matrícula (llegó al pago)",
    "pago": "Pagó la formación",
    # Un pago de una plaza reservada (señal, a cuenta o el resto). El texto
    # con el importe lo pone `_que`.
    "senal": "Pagó una parte (plaza reservada)",
    "reunion": "Reservó una reunión",
    # Una llamada que agendó el equipo desde la escuela (15/10,
    # services/contactos/reservar.py). El texto con quién y cuándo, `_que`.
    "llamada-equipo": "El equipo le agendó una llamada",
    # El correo de Rida al reservar (27/10, services/contactos/correo_reserva.py).
    # Es además la marca de que ya le llegó: no se le vuelve a mandar.
    "correo-reserva": "Le llegó el correo de Rida (al reservar la llamada)",
    "llamada-confirmada": "Confirmó que viene a su llamada",
    # Los intentos de contacto de «Contactado» (08/11, services/panel/intentos.py).
    "intento-contacto": "El equipo intentó contactarle",
    # Un closer o un administrador cambió de quién es (22/11, panel.py → asignar).
    "closer-cambiado": "El equipo cambió su closer",
    # El equipo le cambió el correo con el que entra (24/11, contactos/juntar_correo.py).
    "correo-cambiado": "Su correo cambió",
    # Los tres WhatsApp de la llamada (02/11, services/contactos/whatsapp_llamada.py).
    "whatsapp-llamada": "El equipo le mandó un WhatsApp de su llamada",
    # El equipo le movió o le canceló la llamada desde la escuela (31/10,
    # services/contactos/reservar.py). El texto con quién y cuándo, `_que`.
    "llamada-cambiada": "El equipo le cambió la hora de la llamada",
    "llamada-cancelada": "El equipo le canceló la llamada",
    # Check-in cada 4 semanas de su camino (28/10, services/tareas/tareas.py).
    "check-in": "Check-in con el equipo",
    "alta-manual": "Dado de alta a mano",
    # El ebook de Black Friday a 1 € y su campaña (28/10, services/ebook/ebook.py).
    "ebook": "Compró el ebook «Holandés sin miedo»",
    "ebook-empezado": "Empezó a pedir el ebook «Holandés sin miedo»",
    "bf-lista": "Se apuntó para desbloquear la oferta de Black Friday",
    "correo-bf": "Le llegó un correo de la campaña de Black Friday",
    "baja-bf": "Se dio de baja de la campaña de Black Friday",
    # «Mijn eerste week», el reto de 7 días (10/11, services/reto/reto.py).
    "reto": "Empezó el reto de 7 días",
    # Hizo cinco días o pidió la llamada: entra en Matrículas (26/12/2026).
    "reto-caliente": "Va en serio con el reto de 7 días (5 días hechos o pidió la llamada)",
}

#: Los tipos en los que la persona ha visto el precio con seguridad: llegar al
#: pago es ver el precio, por definición.
_CON_PRECIO = {"matricula", "pago", "senal"}

#: Lo que cuenta como "se matriculó": pidió plaza por el formulario o llegó al
#: pago. Es lo único que ve el closer en Contactos (la gente que solo bajó una
#: guía no es trabajo suyo) y la fecha por la que se agrupa su lista.
# Desde el 29/09 la matrícula de la web ES /agendar: quien deja sus datos ahí
# ("agendar-empezado"), termina las preguntas ("cualificacion") o reserva hora
# ("reunion") se ha matriculado, aunque la solicitud que manda la web no
# llegue (la puerta de /payments/solicitudes tiene tope por IP). Sin esto no
# saldría en el Contactos del closer, que filtra por esta fecha.
_MATRICULA = {"asesor", "solicitud", "matricula", "agendar-empezado", "admision", "cualificacion", "reunion", "senal", "llamada-equipo"}

#: Pidió hablar con nosotros: el formulario de plaza o el de la llamada.
_PIDIO = {"asesor", "solicitud", "cualificacion", "agendar-empezado", "admision", "reunion", "llamada-equipo"}


def etapa_de(tipos: set[str], tiene_cuenta: bool) -> str:
    """La etapa MÁS AVANZADA a la que llegó la persona. Una sola por ficha, así
    que los contadores del panel suman el total (antes cada tarjeta contaba con
    su propio criterio, se solapaban y no cuadraban)."""
    if tiene_cuenta or "pago" in tipos or "alta-manual" in tipos:
        return "alumno"
    # Con una señal pagada sigue SIN ser alumno (no tiene acceso hasta
    # completar): está en el pago, a medias.
    if "matricula" in tipos or "senal" in tipos:
        return "en-pago"
    if tipos & _PIDIO:
        return "pidio"
    return "lead"


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat()


def _instante(texto: str) -> float:
    """Fecha guardada como texto → número comparable. Las fechas vienen de
    tres tablas escritas en épocas distintas (con y sin zona horaria); aquí se
    igualan. Una fecha rota vale cero, no revienta la lista."""
    if not texto:
        return 0.0
    try:
        d = datetime.fromisoformat(str(texto).replace("Z", "+00:00"))
        if d.tzinfo is not None:
            d = d.astimezone(timezone.utc).replace(tzinfo=None)
        return d.timestamp()
    except Exception:  # noqa: BLE001
        return 0.0


#: Cuánto dura una misma visita a /agendar a efectos del "No terminó".
_VENTANA_AGENDAR_SEG = 24 * 3600


#: Los eventos que se van REESCRIBIENDO mientras la persona avanza (una línea
#: por persona y visita): /agendar y el proceso de admisión.
_SE_COMPLETAN = ("agendar-empezado", "admision", "asesor")


async def _empezado_reciente(email: str, db_session: AsyncSession, kind: str = "agendar-empezado") -> Optional[ContactEvent]:
    """El "agendar-empezado" (o "admision") de ese correo en las últimas 24 h."""
    fila = (
        await db_session.execute(
            select(ContactEvent)
            .where(ContactEvent.email == email)
            .where(ContactEvent.kind == kind)
            .order_by(ContactEvent.id.desc())  # type: ignore[attr-defined]
        )
    ).scalars().first()
    if fila is None or not fila.created_at:
        return None
    try:
        creada = datetime.fromisoformat(str(fila.created_at).replace("Z", "+00:00"))
        if creada.tzinfo is None:
            creada = creada.replace(tzinfo=timezone.utc)
    except Exception:  # noqa: BLE001
        return None
    if (datetime.now(timezone.utc) - creada).total_seconds() > _VENTANA_AGENDAR_SEG:
        return None
    return fila


async def registrar_evento(data: ContactEventCreate, db_session: AsyncSession) -> ContactEvent:
    """Guarda lo que hizo una persona. Se recorta todo: viene de fuera.

    Excepción: `agendar-empezado`. La web lo manda al dejar los datos y luego
    otra vez con cada respuesta (23/09: "que se vaya guardando lo que el lead
    toca"). Esas llamadas actualizan SU fila en vez de crear una por
    respuesta: una persona = una línea, y si se va a mitad queda todo lo que
    llegó a contestar.
    """
    email = str(data.email).strip().lower()[:255]
    if (data.kind or "").strip() in _SE_COMPLETAN:
        previa = await _empezado_reciente(email, db_session, (data.kind or "").strip())
        if previa is not None:
            previa.first_name = (data.first_name or "").strip()[:120] or previa.first_name
            previa.last_name = (data.last_name or "").strip()[:120] or previa.last_name
            previa.phone = (data.phone or "").strip()[:40] or previa.phone
            recorrido = ",".join(x for x in (data.recorrido or []) if x)[:400]
            if recorrido:
                previa.recorrido = recorrido
            if data.extra:
                previa.extra = extra_serializado(data.extra)
            db_session.add(previa)
            await db_session.commit()
            await db_session.refresh(previa)
            return previa

    fila = ContactEvent(
        email=email,
        kind=(data.kind or "").strip()[:40],
        first_name=(data.first_name or "").strip()[:120],
        last_name=(data.last_name or "").strip()[:120],
        phone=(data.phone or "").strip()[:40],
        source=(data.source or "").strip()[:40],
        tag=(data.tag or "").strip()[:120],
        recorrido=",".join(x for x in (data.recorrido or []) if x)[:400],
        referrer=(data.referrer or "").strip()[:120],
        utm_source=(data.utm_source or "").strip()[:120],
        utm_medium=(data.utm_medium or "").strip()[:120],
        utm_campaign=(data.utm_campaign or "").strip()[:120],
        utm_content=(getattr(data, "utm_content", "") or "").strip()[:120],
        utm_term=(getattr(data, "utm_term", "") or "").strip()[:120],
        utm_placement=(getattr(data, "utm_placement", "") or "").strip()[:120],
        extra=extra_serializado(data.extra or {}),
        created_at=_ahora(),
    )
    db_session.add(fila)
    await db_session.commit()
    await db_session.refresh(fila)

    # Una llamada pedida es lo que más vale de todo lo que entra por aquí:
    # se avisa al equipo al momento. Va después del commit y en blando: el
    # dato ya está a salvo pase lo que pase con el correo.
    if fila.kind == "cualificacion":
        try:
            await avisar_equipo_llamada(fila, db_session)
        except Exception:  # noqa: BLE001
            logger.exception("No se pudo avisar de la llamada de %s", fila.email)
    # Ha reservado hora (22/10/2026): a quien reparte las llamadas entre los
    # closers, para que diga quién la atiende (`reparto.py`). La web no manda
    # la hora (Calendly solo le dice que se ha reservado): el correo va sin ella.
    if fila.kind == "reunion":
        # Y en systeme.io, la etiqueta que la saca de las campañas de correo.
        from src.services.crm.systeme import marcar_llamada_reservada

        marcar_llamada_reservada(fila.email, " ".join(x for x in (fila.first_name, fila.last_name) if x))
        try:
            from src.services.contactos.correo_reserva import calendly_avisa
            from src.services.panel.reparto import avisar_llamada_nueva

            # Si Calendly ya avisa a la escuela (31/10), el «repártela» lo
            # manda su aviso, que sabe a qué closer se la dio Calendly por
            # turnos (y no lo manda si ya tiene closer). La web no lo sabe.
            if calendly_avisa():
                return fila
            try:
                from src.services.avisos_movil.avisos_movil import avisar_admins_sin_esperar

                avisar_admins_sin_esperar(
                    "📞 Llamada reservada",
                    " ".join(x for x in (fila.first_name, fila.last_name) if x).strip() or fila.email,
                    "/dash/estadisticas?tab=llamadas",
                    clave=f"llamada:{fila.email}",
                )
            except Exception:  # noqa: BLE001
                pass
            await avisar_llamada_nueva(
                {
                    "nombre": " ".join(x for x in (fila.first_name, fila.last_name) if x).strip(),
                    "email": fila.email,
                    "telefono": fila.phone,
                },
                db_session,
            )
        except Exception:  # noqa: BLE001
            logger.exception("No se pudo avisar de la reserva de %s", fila.email)
    return fila


def _que_admision(extra: dict) -> str:
    """El proceso de admisión en una línea: qué vio y dónde se quedó."""
    texto = "Proceso de admisión: dejó sus datos"
    if (extra or {}).get("video") == "visto":
        texto += " y vio el vídeo entero"
    elif (extra or {}).get("video"):  # sin nada: entonces no había vídeo (28/12/2026)
        texto += ", no terminó el vídeo"
    ultima = str((extra or {}).get("ultima") or "")
    if ultima:
        texto += f"; en las preguntas se quedó en «{ultima}»"
    return texto


def _que(kind: str, campos: dict) -> str:
    """El texto de la línea de tiempo. Casi siempre fijo; algunos dependen de
    lo que se sabe de ese paso."""
    extra = campos.get("extra") or {}
    if kind == "admision":
        return _que_admision(extra)
    if kind == "asesor" and extra.get("busca"):
        return f"Pidió hablar con un asesor. Busca: «{extra['busca']}»"
    if kind == "matricula":
        if campos.get("utm_medium") == "enlace-pago" or "enlace-pago" in str(campos.get("recorrido") or ""):
            return "Abrió el enlace de pago que le mandó el equipo (llegó al pago y vio el precio)"
        return "Rellenó el formulario de pago de la web y llegó a la caja (vio el precio)"
    if kind == "solicitud" and campos.get("source") == "admision":
        return "Se matriculó en el proceso de admisión"
    if kind == "enlace-pago" and extra.get("autor"):
        if extra.get("importe_cents"):
            return f"{extra['autor']} le creó un enlace de pago de {_euros(extra['importe_cents'])}"
        if extra.get("plan") == "plazos":
            total = extra.get("total_cents")
            # Desde el 20/10 el enlace no lleva total: la persona elige 3 o 4 pagos.
            return f"{extra['autor']} le creó un enlace de pago a plazos ({f'{_euros(total)} en total' if total else 'elige 3 o 4 pagos'})"
        if extra.get("precio_cents"):
            return f"{extra['autor']} le creó un enlace de pago único o con Klarna ({_euros(extra['precio_cents'])})"
        return f"{extra['autor']} le creó un enlace de pago"
    if kind == "llamada-equipo":
        quien = extra.get("autor") or "El equipo"
        cuando = _dia_y_hora(extra.get("inicio") or "")
        texto = f"{quien} le agendó una llamada" + (f" para el {cuando}" if cuando else "")
        return texto if extra.get("confirmada", True) else texto + " (a confirmar en Calendly)"
    if kind == "llamada-cambiada":
        quien = extra.get("autor") or "El equipo"
        antes, nueva = _dia_y_hora(extra.get("antes") or ""), _dia_y_hora(extra.get("inicio") or "")
        texto = f"{quien} le cambió la llamada" + (f" del {antes}" if antes else "") + (f" al {nueva}" if nueva else "")
        return texto + (" (la de antes sigue en Calendly: cancélala allí)" if extra.get("sin_cancelar") else "")
    if kind == "llamada-cancelada":
        quien = extra.get("autor") or "El equipo"
        cuando = _dia_y_hora(extra.get("inicio") or "")
        texto = f"{quien} canceló su llamada" + (f" del {cuando}" if cuando else "")
        return texto + (f": «{extra['mensaje']}»" if extra.get("mensaje") else "")
    if kind == "llamada-confirmada":
        cuando = _dia_y_hora(extra.get("inicio") or "")
        texto = "Confirmó que viene a su llamada" + (f" del {cuando}" if cuando else "")
        if extra.get("como") == "enlace":
            return texto + ", con su botón"
        return texto + (f" (lo apuntó {extra['autor']})" if extra.get("autor") else "")
    if kind == "correo-cambiado":
        from src.services.contactos.juntar_correo import texto_linea_de_tiempo as texto_correo

        return texto_correo(extra)
    if kind == "closer-cambiado":
        from src.services.panel.pipeline import texto_cambio_closer

        return texto_cambio_closer(extra)
    if kind == "intento-contacto":
        from src.services.panel.intentos import texto_linea_de_tiempo as texto_intento

        return texto_intento(extra)
    if kind == "whatsapp-llamada":
        from src.services.contactos.whatsapp_llamada import texto_linea_de_tiempo

        return texto_linea_de_tiempo(extra, _dia_y_hora)
    if kind == KIND_DATOS:
        quien = extra.get("autor") or "El equipo"
        cambios = [c for c in (extra.get("cambios") or []) if c]
        return f"{quien} corrigió sus datos" + (f": {'; '.join(cambios)}" if cambios else "")
    if kind == "check-in":
        texto = f"Check-in de la semana {extra.get('hito')}" if extra.get("hito") else "Check-in con el equipo"
        if extra.get("autor"):
            texto += f" (lo hizo {extra['autor']})"
        return texto + (f": {extra['nota']}" if extra.get("nota") else "")
    if kind == "ebook":
        texto = "Compró el ebook «Holandés sin miedo»"
        if extra.get("importe_cents"):
            texto += f" ({_euros(extra['importe_cents'])})"
        return texto + (" desde el anuncio" if extra.get("canal") == "ads" else "")
    if kind == "ebook-empezado":
        texto = "Dejó sus datos para el ebook «Holandés sin miedo» y abrió el pago"
        return texto + (" (desde el anuncio)" if extra.get("canal") == "ads" else "")
    if kind == "correo-bf" and extra.get("asunto"):
        return f"Le llegó el correo «{extra['asunto']}» (campaña de Black Friday)"
    if kind == "senal":
        importe = _euros(extra.get("importe_cents") or 0)
        if extra.get("tipo") == "unico":
            return f"Pagó {importe} en un solo pago: matrícula completa"
        if extra.get("tipo") == "resto":
            return f"Pagó lo que faltaba ({importe}): matrícula completa"
        if extra.get("tipo") == "parcial":
            return f"Pagó {importe} a cuenta (le faltan {_euros(extra.get('pendiente_cents') or 0)})"
        return f"Pagó una señal de {importe}: plaza reservada, sin acceso hasta completar"
    return NOMBRES_TIPO.get(kind, kind)


_DIAS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"]
_MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"]


def _dia_y_hora(iso: str) -> str:
    """«jue 16 oct, 18:00» en hora de Países Bajos."""
    from zoneinfo import ZoneInfo

    try:
        d = datetime.fromisoformat(str(iso).replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return ""
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    d = d.astimezone(ZoneInfo("Europe/Amsterdam"))
    return f"{_DIAS[d.weekday()]} {d.day} {_MESES[d.month - 1]}, {d:%H:%M}"


def _euros(cents) -> str:
    valor = int(cents or 0) / 100
    texto = f"{valor:.2f}".replace(".", ",")
    return (texto[:-3] if texto.endswith(",00") else texto) + " €"


def _evento(kind: str, when: str, email: str, **campos) -> dict:
    base = {
        "kind": kind,
        "que": _que(kind, campos),
        "when": when or "",
        "email": email,
        "first_name": "",
        "last_name": "",
        "phone": "",
        "source": "",
        "tag": "",
        "recorrido": "",
        "referrer": "",
        "utm_source": "",
        "utm_medium": "",
        "utm_campaign": "",
        "utm_content": "",
        "utm_term": "",
        "utm_placement": "",
        "extra": {},
    }
    base.update({k: v for k, v in campos.items() if v is not None})
    return base


#: Lo que no hace la persona sino la escuela, a diario: no cuenta como "lo
#: último que hizo" (sigue en su línea de tiempo).
_LOS_MANDA_LA_ESCUELA = {"correo-bf", "whatsapp-llamada", "datos-editados", "intento-contacto", "closer-cambiado", "correo-cambiado"}

#: Datos corregidos a mano desde la ficha (06/11/2026, "modificar datos del
#: lead, por ejemplo el teléfono si lo pusieron mal"). Es un evento más, con
#: el nombre y el teléfono buenos: no se reescribe nada de lo que dejó la
#: persona (sus formularios se quedan como los mandó). `fusionar_contactos`
#: le da preferencia: ver `_datos_buenos`.
KIND_DATOS = "datos-editados"
#: Los que llevan una fecha posterior pero datos escritos ANTES (el pago
#: guarda el teléfono de la matrícula, la señal el de la reserva): después de
#: una corrección, no la deshacen.
_DATOS_VIEJOS = {"pago", "senal"}


def _datos_buenos(lista: list[dict]) -> Optional[dict]:
    """Nombre, apellidos y teléfono tras la última corrección a mano, o None
    si no hay ninguna. `lista` va ordenada por fecha.

    Manda la corrección, salvo lo que la persona vuelva a escribir DESPUÉS
    (otro formulario, una reserva de Calendly con su teléfono): eso es más
    nuevo que la corrección y gana, campo a campo. Los pagos y las señales no
    cuentan como «después» (`_DATOS_VIEJOS`), ni lo que manda la escuela."""
    idx = next((i for i in range(len(lista) - 1, -1, -1) if lista[i].get("kind") == KIND_DATOS), None)
    if idx is None:
        return None
    corr = lista[idx]
    despues = [
        e for e in lista[idx + 1:]
        if e.get("kind") not in _DATOS_VIEJOS and e.get("kind") not in _LOS_MANDA_LA_ESCUELA
    ]

    def nuevo(campo: str) -> str:
        for e in reversed(despues):
            v = e.get(campo)
            if isinstance(v, str) and v.strip():
                return v.strip()
        return ""

    # El nombre va en pareja: si alguien escribe el nombre otra vez, su
    # nombre y apellido; si no, los de la corrección (aunque el apellido se
    # haya dejado vacío a propósito).
    if nuevo("first_name"):
        nombre, apellido = nuevo("first_name"), nuevo("last_name")
    else:
        nombre, apellido = (corr.get("first_name") or "").strip(), (corr.get("last_name") or "").strip()
    return {
        "first_name": nombre,
        "last_name": apellido,
        "phone": nuevo("phone") or (corr.get("phone") or "").strip(),
    }


def fusionar_contactos(eventos: list[dict], con_cuenta: set[str]) -> list[dict]:
    """
    Agrupa los eventos por correo y saca una ficha por persona.

    Función pura: recibe listas y devuelve listas. Es la que tiene test.
    """
    por_email: dict[str, list[dict]] = {}
    for ev in eventos:
        email = (ev.get("email") or "").strip().lower()
        if not email:
            continue
        por_email.setdefault(email, []).append(ev)

    fichas: list[dict] = []
    for email, lista in por_email.items():
        lista.sort(key=lambda e: _instante(e.get("when", "")))

        def ultimo(campo: str) -> str:
            for e in reversed(lista):
                v = (e.get(campo) or "").strip() if isinstance(e.get(campo), str) else ""
                if v:
                    return v
            return ""

        tipos = {e["kind"] for e in lista}
        if email in con_cuenta or "pago" in tipos:
            estado = "alumno"
        elif "matricula" in tipos:
            estado = "matriculado-sin-pagar"
        else:
            estado = "lead"

        # Lo que vio: cualquier recorrido que pase por la página con precio, o
        # haber llegado al pago, que enseña el precio por definición.
        vio_precio = bool(tipos & _CON_PRECIO)
        recorridos = [e.get("recorrido") or "" for e in lista if e.get("recorrido")]
        pasos: list[str] = []
        for r in recorridos:
            for p in r.split(","):
                if p and p not in pasos:
                    pasos.append(p)
        if "landing-precio" in pasos:
            vio_precio = True

        etiquetas = []
        for e in lista:
            t = (e.get("tag") or "").strip()
            if t and t not in etiquetas:
                etiquetas.append(t)

        primero = lista[0]
        # Lo último que hizo ELLA: los correos de la campaña del ebook salen
        # cada mañana y, si contaran, subirían a todos arriba de Contactos.
        ult = next((e for e in reversed(lista) if e["kind"] not in _LOS_MANDA_LA_ESCUELA), lista[-1])
        de_matricula = [e for e in lista if e["kind"] in _MATRICULA]
        solicitudes = [e for e in lista if e["kind"] == "solicitud"]
        ultima_solicitud = solicitudes[-1] if solicitudes else None
        nombre = f"{ultimo('first_name')} {ultimo('last_name')}".strip()
        telefono = ultimo("phone")
        buenos = _datos_buenos(lista)
        if buenos is not None:
            nombre = f"{buenos['first_name']} {buenos['last_name']}".strip() or nombre
            telefono = buenos["phone"]
        resumen = resumen_del_lead(",".join(pasos), ultimo("referrer"), ultimo("source"))

        fichas.append(
            {
                "email": email,
                "nombre": nombre,
                "telefono": telefono,
                "estado": estado,
                "vio_precio": vio_precio,
                "vino_de": resumen.get("vino_de", ""),
                "camino": resumen.get("camino", ""),
                # Las marcas de página en orden (para el «de dónde viene» corto
                # del tablero, `origen_corto`).
                "pasos": pasos,
                "utm_source": ultimo("utm_source"),
                "utm_medium": ultimo("utm_medium"),
                "utm_campaign": ultimo("utm_campaign"),
                "utm_content": ultimo("utm_content"),
                "utm_term": ultimo("utm_term"),
                "utm_placement": ultimo("utm_placement"),
                "etiquetas": etiquetas,
                "primer_contacto": {"kind": primero["kind"], "que": primero["que"], "when": primero["when"]},
                "ultimo_contacto": {"kind": ult["kind"], "que": ult["que"], "when": ult["when"]},
                "n_eventos": len(lista),
                "etapa": etapa_de(tipos, email in con_cuenta),
                # Cuándo se matriculó por primera vez (vacío si nunca).
                "matricula_at": de_matricula[0]["when"] if de_matricula else "",
                # Para marcar "atendida" desde Contactos (la misma marca que
                # Matrículas nuevas y Llamadas): la última solicitud de plaza.
                "solicitud_id": (ultima_solicitud or {}).get("extra", {}).get("solicitud_id"),
                "atendida": bool((ultima_solicitud or {}).get("extra", {}).get("contactada")),
                "eventos": lista,
            }
        )

    fichas.sort(key=lambda f: _instante(f["ultimo_contacto"]["when"]), reverse=True)
    return fichas


async def _todos_los_eventos(db_session: AsyncSession, email: Optional[str] = None) -> list[dict]:
    """Todo lo que la escuela sabe de cada persona. Con `email`, solo lo de
    ESA persona, filtrado en la base de datos (16/11): abrir una ficha o
    asignar un closer leía la tabla entera. Mismo resultado para esa persona."""
    eventos: list[dict] = []
    clave = (email or "").strip().lower() if email is not None else None

    def de_ella(consulta, columna):
        return consulta.where(func.lower(columna) == clave) if clave is not None else consulta

    for r in (await db_session.execute(de_ella(select(ContactEvent), ContactEvent.email))).scalars().all():
        try:
            extra = json.loads(r.extra) if r.extra else {}
        except Exception:  # noqa: BLE001
            extra = {}
        eventos.append(
            _evento(
                r.kind, r.created_at, r.email,
                first_name=r.first_name, last_name=r.last_name, phone=r.phone,
                source=r.source, tag=r.tag, recorrido=r.recorrido, referrer=r.referrer,
                utm_source=r.utm_source, utm_medium=r.utm_medium, utm_campaign=r.utm_campaign,
                utm_content=getattr(r, "utm_content", "") or "",
                utm_term=getattr(r, "utm_term", "") or "",
                utm_placement=getattr(r, "utm_placement", "") or "",
                extra=extra,
            )
        )

    for r in (await db_session.execute(de_ella(select(EnrollmentRequest), EnrollmentRequest.email))).scalars().all():
        eventos.append(
            _evento(
                "solicitud", r.created_at, r.email,
                first_name=r.first_name, last_name=r.last_name, phone=r.phone,
                source=r.source, recorrido=r.recorrido, referrer=r.referrer,
                utm_source=getattr(r, "utm_source", ""), utm_medium=getattr(r, "utm_medium", ""),
                utm_campaign=getattr(r, "utm_campaign", ""),
                utm_content=getattr(r, "utm_content", "") or "",
                utm_term=getattr(r, "utm_term", "") or "",
                utm_placement=getattr(r, "utm_placement", "") or "",
                extra={"contactada": bool(r.contacted_at), "solicitud_id": r.id},
            )
        )

    for r in (await db_session.execute(de_ella(select(Enrollment), Enrollment.email))).scalars().all():
        comunes = dict(
            first_name=r.first_name, last_name=r.last_name, phone=r.phone,
            recorrido=getattr(r, "recorrido", ""), referrer=getattr(r, "referrer", ""),
            utm_source=getattr(r, "utm_source", ""), utm_medium=getattr(r, "utm_medium", ""),
            utm_campaign=getattr(r, "utm_campaign", ""),
        )
        # Las descartadas desde el panel eran pruebas: no son un contacto.
        if r.status == "descartada":
            continue
        # La matrícula que se crea al completar una reserva no es "llegó al
        # pago": ese paso ya lo cuentan los pagos de la reserva (abajo).
        if getattr(r, "recorrido", "") != "reserva":
            eventos.append(_evento("matricula", r.created_at, r.email, source="checkout", **comunes))
        if r.status == "paid":
            eventos.append(
                _evento(
                    "pago", r.paid_at or r.updated_at or r.created_at, r.email,
                    source="stripe",
                    extra={"importe_cents": r.amount_cents, "currency": r.currency, "product": r.product},
                    **comunes,
                )
            )

    # Los pagos de plazas reservadas (señal, a cuenta, el resto).
    reservas = {
        r.id: r for r in (await db_session.execute(de_ella(select(ReservaPlaza), ReservaPlaza.email))).scalars().all()
    }
    consulta_pagos = select(ReservaPago).where(ReservaPago.estado == "pagado")
    if clave is not None:
        consulta_pagos = consulta_pagos.where(ReservaPago.reserva_id.in_(list(reservas) or [-1]))  # type: ignore[union-attr]
    pagados = sorted(
        (p for p in (await db_session.execute(consulta_pagos)).scalars().all()),
        key=lambda p: str(p.paid_at or ""),
    )
    acumulado: dict[int, int] = {}
    for p in pagados:
        r = reservas.get(p.reserva_id)
        if r is None:
            continue
        acumulado[r.id] = acumulado.get(r.id, 0) + int(p.importe_cents or 0)
        eventos.append(
            _evento(
                "senal", p.paid_at or p.created_at, r.email,
                first_name=r.first_name, last_name=r.last_name, phone=r.phone, source="stripe",
                extra={
                    "tipo": p.tipo,
                    "importe_cents": p.importe_cents,
                    "pendiente_cents": max(0, int(r.total_cents or 0) - acumulado[r.id]),
                    "reserva": r.id,
                },
            )
        )
    return eventos


async def _emails_con_cuenta(db_session: AsyncSession, email: Optional[str] = None) -> set[str]:
    """Los correos de quien tiene cuenta DE ALUMNO en la escuela.

    ⚠️ Antes contaba cualquier cuenta, así que el administrador, el closer y
    los profes (que dejan sus correos probando formularios) salían como
    "alumnos": el usuario vio 12 y no había 12. Ahora solo rol de alumno."""
    consulta = (
        select(User.email)
        .join(UserOrganization, UserOrganization.user_id == User.id)
        .where(UserOrganization.role_id == STUDENT_ROLE_ID)
    )
    if email is not None:
        # Solo esa persona (16/11), para la ficha.
        consulta = consulta.where(func.lower(User.email) == (email or "").strip().lower())
    filas = (await db_session.execute(consulta)).all()
    return {str(e[0]).strip().lower() for e in filas if e and e[0]}


async def emails_que_pagaron(db_session: AsyncSession) -> set[str]:
    """Quien ya es alumno: cuenta de alumno o una matrícula pagada. Sirve para
    que el panel deje de pedir que se le llame (03/10: "ya cerramos la venta y
    me sigue saliendo para llamar hoy")."""
    pagaron = set(await _emails_con_cuenta(db_session))
    for (email,) in (
        await db_session.execute(select(Enrollment.email).where(Enrollment.status == "paid"))
    ).all():
        if email:
            pagaron.add(str(email).strip().lower())
    return pagaron


def con_origen(fichas: list[dict], nombres_anuncios: Optional[dict] = None) -> None:
    """De dónde viene cada persona, para el tablero de Contactos (04/11/2026,
    usuario: "estilo kanban para saber de dónde viene el tráfico y poder
    filtrar quién viene por esto"). Es la MISMA cuenta que la etiqueta «Ads» /
    «Orgánico» de la ficha (`pipeline.canal_de`), hecha con todas sus visitas
    antes de quitarlas de la lista. En blando: si falla con una ficha, esa va
    sin origen y la lista sale igual."""
    from src.services.panel.pipeline import canal_de

    for f in fichas:
        try:
            f["canal"] = canal_de(f, nombres_anuncios)
        except Exception:
            f["canal"] = {"canal": "organico", "detalle": "", "antes": ""}


def _sin_tildes(t: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", t or "") if unicodedata.category(c) != "Mn").lower()


def coincide(q: str, *campos: str) -> bool:
    """Buscar como una persona: sin tildes, las palabras en cualquier orden y
    los teléfonos por sus cifras. Igual que `lib/nawar/buscar.ts` en la web."""
    limpio = _sin_tildes(q).strip()
    if not limpio:
        return True
    texto = _sin_tildes("  ".join(c for c in campos if c))
    if all(p in texto for p in limpio.split()):
        return True
    if re.fullmatch(r"[\d\s+().-]+", limpio):
        n = re.sub(r"\D", "", limpio).lstrip("0")
        return len(n) >= 4 and any(
            n in re.sub(r"\D", "", c) for c in campos if c and re.fullmatch(r"[\d\s+().-]+", c.strip())
        )
    return False


async def listar_contactos(
    q: str, limit: int, db_session: AsyncSession, solo_matriculas: bool = False, nombres_anuncios: Optional[dict] = None
) -> dict:
    fichas = fusionar_contactos(await _todos_los_eventos(db_session), await _emails_con_cuenta(db_session))
    from src.services.contactos.metricas import emails_excluidos

    fuera = await emails_excluidos(db_session)
    for f in fichas:
        f["fuera_de_metricas"] = f["email"] in fuera
    con_origen(fichas, nombres_anuncios)
    if solo_matriculas:
        # El closer: solo quien se matriculó, lo más reciente arriba. Se filtra
        # AQUÍ y no en la pantalla, para que los demás no le lleguen nunca.
        fichas = [f for f in fichas if f["matricula_at"]]
        fichas.sort(key=lambda f: _instante(f["matricula_at"]), reverse=True)
    total = len(fichas)
    q = (q or "").strip().lower()
    if q:
        fichas = [
            f for f in fichas
            if coincide(q, f["nombre"], f["email"], f["telefono"], f["utm_campaign"], *f["etiquetas"])
        ]
    # La lista va sin el historial entero: pesa y no hace falta hasta abrir uno.
    ligeras = [{k: v for k, v in f.items() if k != "eventos"} for f in fichas[: max(1, limit)]]
    return {"total": total, "mostrados": len(ligeras), "contactos": ligeras}


def contar_leads(fichas: list[dict], ahora: datetime) -> dict:
    """Personas nuevas y matrículas de los últimos 7 y 30 días, sin las pruebas.

    Puro: recibe las fichas de `fusionar_contactos` con `fuera_de_metricas`."""
    buenas = [f for f in fichas if not f.get("fuera_de_metricas")]

    def desde(dias: int, cuando) -> int:
        fin, corte = _instante((ahora + timedelta(minutes=5)).isoformat()), _instante((ahora - timedelta(days=dias)).isoformat())
        return sum(1 for f in buenas if cuando(f) and corte <= _instante(cuando(f)) <= fin)

    nuevo = lambda f: (f.get("primer_contacto") or {}).get("when") or ""  # noqa: E731
    plaza = lambda f: f.get("matricula_at") or ""  # noqa: E731
    return {"leads_7d": desde(7, nuevo), "leads_30d": desde(30, nuevo), "matriculas_7d": desde(7, plaza), "matriculas_30d": desde(30, plaza)}


async def numeros_de_leads(org_id: int, user_id: int, db_session: AsyncSession) -> dict:
    """Lo de arriba de Estadísticas. «Por llamar» son las MISMAS personas que
    las columnas Nuevo, Por llamar y No contesta del tablero de Matrículas."""
    from src.services.contactos.metricas import emails_excluidos
    from src.services.panel import pipeline

    fichas = fusionar_contactos(await _todos_los_eventos(db_session), await _emails_con_cuenta(db_session))
    fuera = await emails_excluidos(db_session)
    for f in fichas:
        f["fuera_de_metricas"] = f["email"] in fuera
    tarjetas = [t for t in (await pipeline.tablero(fichas, db_session))["tarjetas"] if not t.get("oculto")]
    return {
        **contar_leads(fichas, datetime.now(timezone.utc)),
        "por_llamar": sum(1 for t in tarjetas if t.get("etapa") in pipeline.POR_LLAMAR),
    }


async def detalle_contacto(email: str, db_session: AsyncSession) -> Optional[dict]:
    email = (email or "").strip().lower()
    if not email:
        return None
    eventos = [e for e in await _todos_los_eventos(db_session, email) if e["email"] == email]
    if not eventos:
        return None
    ficha = fusionar_contactos(eventos, await _emails_con_cuenta(db_session, email))[0]
    ficha["systeme"] = await etiquetas_en_systeme(email)
    return ficha


async def etiquetas_en_systeme(email: str) -> dict:
    """
    Lo que systeme.io tiene de esa persona: etiquetas (= en qué campaña está)
    y campos. En vivo y en blando: si no hay clave o no contesta, se dice y ya.
    """
    if not os.environ.get("SYSTEME_API_KEY"):
        return {"ok": False, "motivo": "SYSTEME_API_KEY no está puesta", "etiquetas": [], "campos": []}
    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(6.0, connect=3.0)) as client:
            res = await client.get(f"{SYSTEME_BASE}/contacts", params={"email": email}, headers=_headers())
            if res.status_code != 200:
                return {"ok": False, "motivo": f"systeme.io contestó {res.status_code}", "etiquetas": [], "campos": []}
            data = res.json()
            items = data.get("items") if isinstance(data, dict) else data
            if not items:
                return {"ok": True, "existe": False, "etiquetas": [], "campos": []}
            c = items[0]
            etiquetas = [t.get("name") for t in (c.get("tags") or []) if isinstance(t, dict) and t.get("name")]
            campos = [
                {"slug": f.get("slug"), "valor": f.get("value")}
                for f in (c.get("fields") or [])
                if isinstance(f, dict) and f.get("value")
            ]
            return {"ok": True, "existe": True, "id": c.get("id"), "etiquetas": etiquetas, "campos": campos}
    except Exception as exc:  # noqa: BLE001
        logger.warning("systeme.io no contestó para %s: %s", email, exc)
        return {"ok": False, "motivo": "systeme.io no contestó", "etiquetas": [], "campos": []}


async def borrar_contacto(email: str, db_session: AsyncSession) -> dict:
    """
    Borra el rastro de una persona que era una prueba (o un lead que no vale):
    sus eventos (guías, llamadas, cualificaciones), sus solicitudes de plaza y
    sus matrículas SIN pagar.

    Lo que NO toca, a propósito:
    - Las matrículas pagadas: son dinero cobrado y facturas. Si era una prueba
      de pago, para eso está la fecha de corte `LEARNHOUSE_FORMACION_DESDE`.
    - La cuenta de usuario: borrarla es otra cosa (Panel → Usuarios).
    - systeme.io: el CRM sigue igual; la escuela solo borra lo suyo.
    Si queda algo de eso, la persona sigue saliendo como alumno y se dice por
    qué en la respuesta, para que no parezca que el borrado ha fallado.

    Para un ALUMNO de prueba no se borra nada de esto: se le quita de las
    métricas (`services/contactos/metricas.py`) y sigue pudiendo entrar. Antes
    había un "borrar del todo" que le quitaba el acceso, y no era lo que se
    quería (24/09).
    """
    clave = (email or "").strip().lower()
    if not clave or "@" not in clave:
        return {"ok": False, "motivo": "Falta un correo válido"}

    borrados = {"eventos": 0, "solicitudes": 0, "matriculas": 0}
    for modelo, nombre in ((ContactEvent, "eventos"), (EnrollmentRequest, "solicitudes")):
        filas = (
            await db_session.execute(select(modelo).where(func.lower(modelo.email) == clave))
        ).scalars().all()
        for f in filas:
            await db_session.delete(f)
            borrados[nombre] += 1

    pagadas = 0
    for f in (
        await db_session.execute(select(Enrollment).where(func.lower(Enrollment.email) == clave))
    ).scalars().all():
        if f.status == "paid":
            pagadas += 1
            continue
        await db_session.delete(f)
        borrados["matriculas"] += 1

    # Sus notas y su fecha de volver a llamar: si era una prueba, también sobran.
    from src.services.contactos.seguimiento import borrar_seguimiento

    await borrar_seguimiento(clave, db_session)
    # Y su tarjeta del kanban de matrículas.
    from src.services.panel.pipeline import borrar_de_tablero

    await borrar_de_tablero(clave, db_session)
    # Y de las llamadas templadas.
    from src.services.contactos.templadas import borrar_templadas_de

    await borrar_templadas_de(clave, db_session)
    # Y del reto de 7 días, con sus grabaciones.
    from src.services.reto.voz import borrar_de as borrar_reto_de

    await borrar_reto_de(clave, db_session)
    # Y su permiso de publicidad.
    from src.services.stats.meta_compras import borrar_permiso

    await borrar_permiso(clave, db_session)

    await db_session.commit()
    tiene_cuenta = clave in await _emails_con_cuenta(db_session, clave)
    return {"ok": True, "borrados": borrados, "quedan": {"pagadas": pagadas, "cuenta": tiene_cuenta}}


# ── Corregir los datos de una persona a mano (06/11/2026) ──────────────────


def limpiar_telefono(texto: str) -> str:
    """Lo mismo que hacen los formularios de la web: fuera espacios, guiones,
    puntos y paréntesis, y 00 delante se convierte en +. No se le pone
    prefijo: hay números de muchos países (29/09)."""
    t = "".join(ch for ch in str(texto or "").strip() if ch.isdigit() or ch == "+")
    if t.startswith("00"):
        t = "+" + t[2:]
    if "+" in t[1:]:
        t = t[0] + t[1:].replace("+", "")
    return t[:40]


async def _nombre_en_la_cuenta(
    clave: str,
    nombre: str,
    apellidos: str,
    org_id: Optional[int],
    db_session: AsyncSession,
    user_id: Optional[int] = None,
) -> bool:
    """Si esa persona ya tiene cuenta de ALUMNO en la escuela, le pone también
    el nombre bueno a la cuenta (30/11/2026, «le cambiamos el nombre a Claudio
    y en Usuarios sigue saliendo Djcl»). Usuarios, Progreso, la ficha del
    alumno y la comunidad leen el nombre de la cuenta, no el del contacto.
    Solo alumnos: una cuenta del equipo no se toca desde la ficha de un lead."""
    if not nombre or not org_id:
        return False
    # Desde la ficha del ALUMNO llega su cuenta (06/12/2026, «le cambié el
    # nombre a Claudio y me sigue saliendo Djcl»): así no depende de que el
    # correo del contacto sea el mismo que el de la cuenta.
    usuario = None
    if user_id:
        usuario = (await db_session.execute(select(User).where(User.id == user_id))).scalars().first()
    if not usuario:
        usuario = (
            await db_session.execute(select(User).where(func.lower(User.email) == clave))
        ).scalars().first()
    if not usuario:
        return False
    alumno = (
        await db_session.execute(
            select(UserOrganization)
            .where(UserOrganization.user_id == usuario.id)
            .where(UserOrganization.org_id == org_id)
            .where(UserOrganization.role_id == STUDENT_ROLE_ID)
        )
    ).scalars().first()
    if not alumno:
        return False
    if (usuario.first_name or "") == nombre and (usuario.last_name or "") == apellidos:
        return False
    usuario.first_name = nombre
    usuario.last_name = apellidos
    db_session.add(usuario)
    return True


async def corregir_datos(
    email: str,
    nombre: str,
    apellidos: str,
    telefono: str,
    autor: str,
    db_session: AsyncSession,
    org_id: Optional[int] = None,
    user_id: Optional[int] = None,
) -> dict:
    """
    Corrige el nombre y el teléfono de una persona desde su ficha.

    No reescribe lo que dejó la persona: se apunta un evento `datos-editados`
    con los datos buenos y quién los cambió, y `fusionar_contactos` le da
    preferencia (`_datos_buenos`). Así la ficha, el tablero, Contactos,
    Llamadas y los WhatsApp enseñan el bueno, y en la línea de tiempo queda
    qué había antes. Lo único que se cambia directamente es la copia que
    guarda la lista de Llamadas (`llamada_templada`), que no se recalcula.
    El correo NO se cambia aquí: es lo que une todo lo de esa persona.
    """
    from src.db.llamadas_templadas import LlamadaTemplada

    clave = (email or "").strip().lower()
    nombre = " ".join(str(nombre or "").split())[:80]
    apellidos = " ".join(str(apellidos or "").split())[:80]
    tel = limpiar_telefono(telefono)
    if "@" not in clave:
        raise ValueError("Falta el correo")
    if not nombre and not tel:
        raise ValueError("Pon al menos el nombre o el teléfono")
    if tel and len("".join(ch for ch in tel if ch.isdigit())) < 6:
        raise ValueError("Ese teléfono es demasiado corto. Ponlo con el prefijo del país, por ejemplo +31 6 12345678")

    cuenta = await _nombre_en_la_cuenta(clave, nombre, apellidos, org_id, db_session, user_id=user_id)
    eventos = [e for e in await _todos_los_eventos(db_session, clave) if (e.get("email") or "").strip().lower() == clave]
    fichas = fusionar_contactos(eventos, set())
    if not fichas:
        if cuenta:
            await db_session.commit()
            return {"ok": True, "cambios": ["nombre de su cuenta"], "cuenta": True, "nombre": f"{nombre} {apellidos}".strip(), "telefono": tel}
        if user_id:
            # Abierta desde su cuenta y sin rastro de venta con ese correo: la
            # cuenta ya tenía ese nombre. No es un error.
            return {"ok": True, "cambios": [], "cuenta": False, "nombre": f"{nombre} {apellidos}".strip(), "telefono": tel}
        raise LookupError("No hay nadie con ese correo")
    antes = fichas[0]
    ahora_nombre = f"{nombre} {apellidos}".strip()

    cambios = []
    if ahora_nombre != (antes.get("nombre") or ""):
        cambios.append(f"nombre «{antes.get('nombre') or '—'}» → «{ahora_nombre or '—'}»")
    if tel != (antes.get("telefono") or ""):
        cambios.append(f"teléfono «{antes.get('telefono') or '—'}» → «{tel or '—'}»")
    if not cambios:
        if cuenta:
            await db_session.commit()
        return {
            "ok": True,
            "cambios": ["nombre de su cuenta"] if cuenta else [],
            "cuenta": cuenta,
            "nombre": antes.get("nombre") or "",
            "telefono": antes.get("telefono") or "",
        }

    db_session.add(
        ContactEvent(
            email=clave,
            kind=KIND_DATOS,
            first_name=nombre,
            last_name=apellidos,
            phone=tel,
            source="panel",
            created_at=_ahora(),
            extra=json.dumps(
                {"autor": autor, "cambios": cambios, "antes": {"nombre": antes.get("nombre") or "", "telefono": antes.get("telefono") or ""}},
                ensure_ascii=False,
            ),
        )
    )
    # La lista de Llamadas guarda su propia copia del nombre y el móvil.
    for fila in (
        await db_session.execute(select(LlamadaTemplada).where(func.lower(LlamadaTemplada.email) == clave))
    ).scalars().all():
        if ahora_nombre:
            fila.nombre = ahora_nombre[:160]
        fila.telefono = tel
        db_session.add(fila)
    await db_session.commit()
    return {"ok": True, "cambios": cambios, "cuenta": cuenta, "nombre": ahora_nombre or antes.get("nombre") or "", "telefono": tel}


async def correcciones_por_email(emails: set[str], db_session: AsyncSession) -> dict[str, dict]:
    """La última corrección a mano de cada correo: {correo: {telefono,
    nombre, when}}. Para las citas de Calendly, que traen el teléfono que
    escribió la persona al reservar (si era el malo, el WhatsApp iría mal)."""
    claves = {e.strip().lower() for e in emails if e}
    if not claves:
        return {}
    filas = (
        await db_session.execute(
            select(ContactEvent)
            .where(ContactEvent.kind == KIND_DATOS)
            .where(func.lower(ContactEvent.email).in_(claves))  # type: ignore[attr-defined]
        )
    ).scalars().all()
    salida: dict[str, dict] = {}
    for f in sorted(filas, key=lambda f: str(f.created_at or "")):
        salida[(f.email or "").strip().lower()] = {
            "telefono": (f.phone or "").strip(),
            "nombre": f"{f.first_name or ''} {f.last_name or ''}".strip(),
            "when": str(f.created_at or ""),
        }
    return salida
