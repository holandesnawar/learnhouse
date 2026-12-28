"""
Catálogo de los correos automáticos de la escuela.

Sirve para verlos desde el panel: qué correos existen, cuándo se envían y qué
aspecto tienen exactamente, sin mandárselos a ningún alumno. Cada entrada sabe
montarse con datos de ejemplo.

Los correos se siguen enviando solos cuando toca; esto es solo la ventana para
mirarlos (y para mandárselos a uno mismo antes de tocar nada).
"""

from typing import Callable, Dict, List

from src.services.users import emails as E

class _FakeUser:
    """Lo mínimo que piden las plantillas que reciben un usuario entero."""

    def __init__(self, name: str):
        self.username = name
        self.first_name = name
        self.last_name = ""
        self.email = "alumno@ejemplo.com"


def _fake_user(name: str) -> "_FakeUser":
    return _FakeUser(name)


# id → (nombre, cuándo se envía, cómo se monta con datos de ejemplo)
_CATALOG: Dict[str, Dict] = {
    "payment_welcome": {
        "name": "Bienvenida tras la compra",
        "when": "Cuando se confirma el pago. Lleva el enlace para crear la contraseña.",
        "build": lambda to, name: E.send_payment_welcome_email(
            email=to, name=name, reset_code="EJEMPLO12", base_url=E.ACADEMY_URL, preview=True
        ),
    },
    "password_reset": {
        "name": "He olvidado mi contraseña",
        "when": "Cuando el alumno pide restablecer su contraseña desde el login.",
        "build": lambda to, name: E.send_password_reset_email_platform(
            generated_reset_code="EJEMPLO12",
            user=_fake_user(name),
            email=to,
            base_url=E.ACADEMY_URL,
            lang="es",
            preview=True,
        ),
    },
    "class_scheduled": {
        "name": "Clase semanal confirmada",
        "when": "Cuando pulsas «Avisar» en un evento del calendario.",
        "build": lambda to, name: E.send_class_scheduled_email(
            email=to,
            name=name,
            title="Clase en vivo — práctica de conversación",
            when_text="jueves 30 de julio · 19:00",
            event_url=f"{E.ACADEMY_URL}/calendario",
            preview=True,
        ),
    },
    "module_unlocked": {
        "name": "Módulo desbloqueado",
        "when": "Cuando al alumno se le abre un módulo nuevo del goteo.",
        "build": lambda to, name: E.send_module_unlocked_email(
            email=to, name=name, preview=True
        ),
    },
    "consulta_answered": {
        "name": "Consulta respondida",
        "when": "Cuando el equipo responde a una consulta del alumno.",
        "build": lambda to, name: E.send_consulta_answered_email(
            email=to, name=name, preview=True
        ),
    },
    "new_direct_message": {
        "name": "Tienes un mensaje",
        "when": (
            "Cuando alguien del equipo escribe a un alumno y marca el mensaje "
            "como importante. No cuenta lo que dice: solo avisa."
        ),
        "build": lambda to, name: E.send_new_direct_message_email(
            email=to, name=name, preview=True
        ),
    },
    "recordatorio_cobro_3": {
        "name": "Pago a plazos: recordatorio (día 3)",
        "when": (
            "A los 3 días de un pago a plazos que no entró, si sigue sin pagar. "
            "Cercano, con el botón para pagarlo. Se apaga en Pagos a plazos."
        ),
        "build": lambda to, name: E.send_recordatorio_cobro_email(
            to,
            {"paso": 2, "nombre": name, "numero": 2, "cuotas": 3, "importe_cents": 23000,
             "pagar_url": "https://invoice.stripe.com/i/ejemplo"},
            preview=True,
        ),
    },
    "reunion_equipo": {
        "name": "Reunión del equipo",
        "when": "Cuando alguien del equipo propone horas para una reunión. Al confirmarla, cambiarla o cancelarla les llega otro, con el evento para su calendario.",
        "build": lambda to, name: E.send_reunion_email(
            to,
            {"que": "propuesta", "titulo": "Preparar enero", "de": "Rida Nawar", "notas": "Repasamos las clases de enero y quién da cada una.",
             "lugar": "https://meet.google.com/abc-defg-hij", "opciones": ["martes 5 de enero, de 18:00 a 18:30", "miércoles 6 de enero, de 10:00 a 10:30"]},
            preview=True,
        ),
    },
    "fin_de_curso": {
        "name": "Fin de curso (sigue con nosotros)",
        "when": "Nunca sale solo: lo manda un administrador en Alumnos → Fin de curso, tras leerlo y retocarlo.",
        "build": lambda to, name: E.send_cierre_curso_email(
            to,
            **_carta_de_cierre(name),
            preview=True,
        ),
    },
    "acceso_cerrado": {
        "name": "Acceso cerrado a mano",
        "when": "Cuando un administrador pulsa «Parar acceso» en la ficha del alumno y marca «Avisarle por correo».",
        "build": lambda to, name: E.send_acceso_cerrado_email(to, {"nombre": name, "motivo": "devolución del pago"}, preview=True),
    },
    "recordatorio_cobro_7": {
        "name": "Pago a plazos: último aviso (día 7)",
        "when": (
            "A los 7 días de un pago a plazos que no entró, si sigue sin pagar. "
            "Último aviso: 14 días para pagar; si no, se cierra el acceso y la "
            "factura pasa a una empresa de cobros con los gastos que marca la ley."
        ),
        "build": lambda to, name: E.send_recordatorio_cobro_email(
            to,
            {"paso": 3, "nombre": name, "numero": 2, "cuotas": 3, "importe_cents": 23000,
             "pagar_url": "https://invoice.stripe.com/i/ejemplo", "pausa_el": ""},
            preview=True,
        ),
    },
    "plazo_fallido_alumno": {
        "name": "Pago a plazos sin cobrar",
        "when": (
            "Cuando no entra un pago del plan a plazos propio (tarjeta rechazada "
            "o domiciliación devuelta). Uno por pago, con el botón para pagarlo "
            "con otra tarjeta. Al equipo le llega su aviso aparte."
        ),
        "build": lambda to, name: E.send_plazo_fallido_alumno_email(
            to,
            {
                "nombre": name,
                "numero": 2,
                "cuotas": 3,
                "importe_cents": 16567,
                "reintento": "16/11/2026",
                "pagar_url": "https://invoice.stripe.com/i/ejemplo",
            },
            preview=True,
        ),
    },
    "acceso_en_pausa_alumno": {
        "name": "Acceso en pausa por un pago a plazos",
        "when": (
            "Solo con la regla de los plazos sin pagar ENCENDIDA (Panel → Pagos "
            "a plazos; nace apagada): cuando una cuota lleva sin pagar los días "
            "de la regla y el acceso a la formación y a las clases queda en "
            "pausa. Uno por pago, con el botón para pagarlo. Al equipo le llega "
            "su aviso aparte."
        ),
        "build": lambda to, name: E.send_acceso_en_pausa_alumno_email(
            to,
            {
                "nombre": name,
                "numero": 2,
                "cuotas": 3,
                "importe_cents": 23000,
                "pagar_url": "https://invoice.stripe.com/i/ejemplo",
            },
            preview=True,
        ),
    },
    "certificate_ready": {
        "name": "Certificado listo",
        "when": "Cuando el alumno completa la formación entera.",
        "build": lambda to, name: E.send_certificate_ready_email(
            email=to,
            name=name,
            certificate_url=f"{E.ACADEMY_URL}/certificates/ejemplo-1234",
            preview=True,
        ),
    },
    "announcement": {
        "name": "Novedad publicada en la comunidad",
        "when": "Cuando marcas «avisar por email» al escribir en un canal.",
        "build": lambda to, name: E.send_announcement_email(
            email=to, name=name, preview=True
        ),
    },
    "weekly_digest": {
        "name": "Resumen semanal",
        "when": "Los lunes por la mañana, a cada alumno con lo suyo de esa semana. Apagado de serie: se enciende en Correos y avisos → Resumen semanal.",
        "build": lambda to, name: E.send_weekly_digest_email(
            email=to, name=name, preview=True
        ),
    },
    "account_creation": {
        "name": "Cuenta creada",
        "when": "Al crear una cuenta desde el panel o por invitación.",
        "build": lambda to, name: E.send_account_creation_email(
            user=_fake_user(name), email=to, lang="es", preview=True
        ),
    },
    "invitation": {
        "name": "Invitación a la escuela",
        "when": "Cuando invitas a alguien con un código de invitación.",
        "build": lambda to, name: E.send_invitation_email(
            email=to,
            org_name="Holandés Nawar",
            inviter_username="Rida",
            signup_url=f"{E.ACADEMY_URL}/signup",
            lang="es",
            preview=True,
        ),
    },
    "correo_reserva": {
        "name": "Mensaje de Rida al reservar una llamada",
        "when": "Al momento, cuando alguien reserva su llamada en Calendly (una vez por persona). "
        "Aquí sale el texto de fábrica: el tuyo se edita y se enciende en «Al reservar».",
        "build": lambda to, name: _correo_reserva(to, name),
    },
}


def _carta_de_cierre(name: str) -> dict:
    from src.services.panel.cierre import carta

    c = carta(
        {"nombre": name, "entro": "2026-09-08", "hechas": 312, "directo": 21, "certificado": "AB-20270428-1a2b"},
        "sigue", "2027-04-28", "2027-04-20",
    )
    return {**c, "botones": [("certificado", "Ver mi certificado", "https://app.holandesnawar.com/verificar"), ("llamada", "Planear mi última llamada", "https://app.holandesnawar.com/mensajes")]}


def _correo_reserva(to: str, name: str):
    from src.services.contactos import correo_reserva as C

    reserva = C.reserva_de_ejemplo(to, name)
    valores = C.valores_de(reserva)
    return E.send_correo_reserva_email(
        to,
        C.rellenar(C.DE_FABRICA["asunto"], valores),
        C.rellenar(C.DE_FABRICA["texto"], valores),
        preview=True,
    )


def list_templates() -> List[dict]:
    return [
        {"id": key, "name": item["name"], "when": item["when"]}
        for key, item in _CATALOG.items()
    ]


def render_template(template_id: str, name: str = "María") -> dict:
    """Monta el correo con datos de ejemplo. No envía nada."""
    item = _CATALOG.get(template_id)
    if not item:
        raise KeyError(template_id)
    built = item["build"]("alumno@ejemplo.com", name)
    if not isinstance(built, dict):
        return {"subject": item["name"], "html": ""}
    return {"subject": built.get("subject", ""), "html": built.get("html", "")}


def send_template_test(template_id: str, to: str, name: str = "María") -> None:
    """Manda ese correo a una dirección concreta (la del admin que lo pide)."""
    item = _CATALOG.get(template_id)
    if not item:
        raise KeyError(template_id)
    rendered = render_template(template_id, name)
    from src.services.email.utils import send_email

    send_email(to=to, subject=rendered["subject"], body=rendered["html"])
