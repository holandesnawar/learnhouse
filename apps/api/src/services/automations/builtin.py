"""
Lo que la escuela hace sola, contado en cristiano (Panel → Automatizaciones).

Esto NO es configuración: es el mapa de lo que ya está escrito en el código,
para responder a «¿qué pasa exactamente cuando alguien paga?» sin abrirlo.

Regla al tocar este fichero: **si cambias el código, cambia el texto**. Un mapa
que miente es peor que no tener mapa: hasta el 25/12/2026 decía que los módulos
se abrían por días y que todos entraban en un grupo «Alumnos». `where` es dónde
vive cada paso; la pantalla no lo enseña (el test comprueba que el archivo existe).
"""

from __future__ import annotations

BUILTIN_FLOWS: list[dict] = [
    {
        "id": "payment",
        "title": "Cuando alguien paga la formación",
        "summary": "Del cobro a un alumno dentro de la escuela con su contraseña.",
        "steps": [
            {
                "text": "El cobro llega de Stripe (tarjeta, iDEAL, Bancontact, Klarna, Scalapay) o de Mollie (in3, Riverty) y la matrícula queda pagada con su importe.",
                "where": "services/payments/payments.py · _provision_after_payment",
            },
            {
                "text": "Se crea su cuenta con el correo ya confirmado.",
                "where": "services/payments/payments.py · _create_paid_user",
            },
            {
                "text": "Entra en el grupo «Programa nuevo» y en el de su mes. A quien se le vendió la clase de conversación hay que elegirle el grupo a mano: sale en el Inicio del panel.",
                "where": "services/panel/tandas.py · al_pagar",
            },
            {
                "text": "Recibe el correo para crear su contraseña. El enlace vale 15 días y sirve más de una vez.",
                "where": "services/users/emails.py · send_payment_welcome_email",
            },
            {
                "text": "Stripe le manda su factura NAWAR.",
                "where": "services/payments/payments.py · invoice_creation",
            },
            {
                "text": "En Matrículas pasa a Alumno, y a ti te llega el aviso al móvil si lo tienes activado.",
                "where": "services/avisos_movil/avisos_movil.py",
            },
        ],
    },
    {
        "id": "plazos",
        "title": "Cuando paga a plazos",
        "summary": "Los cobros de cada mes, y qué pasa si uno falla.",
        "steps": [
            {
                "text": "Entra con el primer pago. Stripe cobra solo los siguientes y para al último.",
                "where": "services/payments/plazos.py",
            },
            {
                "text": "Si un cobro falla, le llega un correo ese día, un recordatorio a los 3 días y el último aviso a los 7. Se apaga en Pagos a plazos.",
                "where": "services/payments/avisos_cobro.py",
            },
            {
                "text": "El acceso solo se pausa solo si enciendes esa regla en Pagos a plazos.",
                "where": "services/payments/pausa.py",
            },
        ],
    },
    {
        "id": "llamada",
        "title": "Cuando alguien reserva una llamada",
        "summary": "Lo que pasa entre la reserva y la llamada.",
        "steps": [
            {
                "text": "Calendly avisa a la escuela y la tarjeta pasa a Agendada, con el closer al que le tocó.",
                "where": "services/contactos/correo_reserva.py",
            },
            {
                "text": "A la persona le llega el correo de Rida con el botón «Confirmo mi asistencia». Se enciende y se cambia en Correos y avisos → Al reservar.",
                "where": "services/contactos/correo_reserva.py",
            },
            {
                "text": "Los WhatsApp no salen solos: la escuela dice cuál toca y lo deja escrito.",
                "where": "services/contactos/whatsapp_llamada.py",
            },
        ],
    },
    {
        "id": "modulos",
        "title": "Los módulos que se van abriendo",
        "summary": "Cada alumno a su ritmo, no por fecha.",
        "steps": [
            {
                "text": "Se abre el siguiente cuando ha hecho el 80 % del anterior, con una semana como mínimo entre uno y otro.",
                "where": "services/courses/avance_modulos.py",
            },
            {
                "text": "Ese día le llega un correo y, si tiene los avisos, uno al móvil.",
                "where": "services/notifications/drip.py",
            },
            {
                "text": "Puedes abrir uno a mano desde la ficha del alumno.",
                "where": "services/courses/avance_modulos.py",
            },
        ],
    },
    {
        "id": "clases",
        "title": "En las clases en directo",
        "summary": "Antes, durante y después.",
        "steps": [
            {
                "text": "Una hora antes, aviso al móvil a los alumnos de esa clase.",
                "where": "services/avisos_movil/avisos_movil.py · recordar_clases",
            },
            {
                "text": "La sala se graba sola y cuenta quién estuvo 10 minutos o más.",
                "where": "services/salas/presencia.py",
            },
            {
                "text": "La grabación se copia a Bunny en unos minutos. Publicarla es cosa vuestra.",
                "where": "services/salas/estudio_grabaciones.py",
            },
            {
                "text": "Al publicarla, la campana avisa a la clase, y el móvil solo a quien no vino.",
                "where": "services/tareas/tareas.py",
            },
        ],
    },
    {
        "id": "estudia",
        "title": "Mientras estudia",
        "summary": "Lo que la escuela apunta sola.",
        "steps": [
            {
                "text": "Cada clase terminada, cada ejercicio con sus fallos y los días que entra.",
                "where": "routers/student_progress.py",
            },
            {
                "text": "Con eso salen Progreso, «Para hoy», los puntos y las insignias.",
                "where": "services/equipo/para_hoy.py",
            },
            {
                "text": "Si elige días de estudio en «Tu plan», le llega el aviso a su hora si ese día no ha entrado.",
                "where": "services/plan/plan.py",
            },
        ],
    },
    {
        "id": "cada_manana",
        "title": "Cada mañana",
        "summary": "La vuelta que da la escuela a las 9.",
        "steps": [
            {
                "text": "Mira los módulos que se abren, los cobros a plazos y los correos que tocan.",
                "where": "routers/notifications.py · tarea_diaria",
            },
            {
                "text": "El recordatorio a quien lleva una semana sin entrar y el resumen del lunes salen solo si los enciendes en Correos y avisos.",
                "where": "services/panel/recordatorio.py",
            },
        ],
    },
]
