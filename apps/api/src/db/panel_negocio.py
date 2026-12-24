"""
El panel de negocio (sept 2026): kanban de matrículas, tareas del equipo y el
registro de correos que manda la escuela.

Todo va por CORREO, como la ficha de Contactos: una persona está repartida en
varias tablas (eventos, solicitudes, matrículas) y el correo es lo único que
las une.
"""

from typing import Optional

from sqlmodel import Field, SQLModel


class LeadPipeline(SQLModel, table=True):
    """En qué columna del kanban está cada persona y por dónde se la contacta.

    Solo hay fila cuando alguien la ha movido: sin fila, la etapa se deduce
    (nuevo, o contactado si ya estaba marcada como atendida). "Alumno" no se
    guarda nunca: sale sola en cuanto paga.
    """

    __tablename__ = "lead_pipeline"

    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(default="", index=True, max_length=255)
    etapa: str = Field(default="nuevo", max_length=20)
    # whatsapp · llamada · email · instagram · otro ("" = sin decir)
    canal: str = Field(default="", max_length=20)
    motivo: str = Field(default="", max_length=200)
    # Quitada del tablero a mano (un alumno que ya no hace falta ver ahí). No
    # borra nada ni la saca de los números: solo deja de salir en el kanban.
    oculto: bool = False
    updated_at: str = ""
    updated_by: str = Field(default="", max_length=120)
    # El closer que lleva su llamada (22/10/2026, dos closers): 0 = sin
    # asignar. Asignar NO toca `updated_at`: esa fecha dice cuándo se la movió
    # de columna, y con ella se decide si una reserva de Calendly la pasa a
    # Agendado (`cita_que_manda`). Una fila que solo guarda el closer lleva la
    # etapa vacía (nadie la ha movido).
    closer_id: int = 0
    closer: str = Field(default="", max_length=120)
    asignado_at: str = ""
    asignado_por: str = Field(default="", max_length=120)
    # «Más adelante» (24/12/2026, services/panel/mas_adelante.py): el mes en que
    # quiere empezar («AAAA-MM»), el nivel que le interesa y el día en que la
    # tarjeta vuelve sola a Por llamar. En _ADDED_COLUMNS.
    empieza_mes: str = Field(default="", max_length=7)
    nivel_interes: str = Field(default="", max_length=20)
    vuelve_el: str = Field(default="", max_length=10)


class PanelTask(SQLModel, table=True):
    """Una tarea del equipo. Puede ir colgada de una persona (email)."""

    __tablename__ = "panel_task"

    id: Optional[int] = Field(default=None, primary_key=True)
    titulo: str = Field(default="", max_length=200)
    notas: str = Field(default="", max_length=2000)
    # "AAAA-MM-DD" o "" (sin fecha)
    fecha: str = Field(default="", max_length=10, index=True)
    prioridad: str = Field(default="normal", max_length=10)  # normal · alta
    estado: str = Field(default="pendiente", max_length=12, index=True)  # pendiente · hecha
    asignado_id: int = Field(default=0, index=True)  # 0 = sin asignar
    asignado: str = Field(default="", max_length=120)
    creado_por_id: int = 0
    creado_por: str = Field(default="", max_length=120)
    email: str = Field(default="", index=True, max_length=255)
    created_at: str = ""
    done_at: str = ""
    # «flotar» (mantener a flote: operaciones, fuegos, soporte, cobros),
    # «mover» (hacer avanzar: contenido, campañas, producto, ventas nuevas) o
    # "" sin decir (22/11/2026). En _ADDED_COLUMNS.
    tipo: str = Field(default="", max_length=10)


class EmailLog(SQLModel, table=True):
    """Cada correo que manda la escuela (Resend). Para el historial del
    cliente. Empieza a llenarse el día que se desplegó: lo anterior no está, y
    lo que manda systeme.io tampoco (vive allí)."""

    __tablename__ = "email_log"

    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(default="", index=True, max_length=255)
    asunto: str = Field(default="", max_length=300)
    ok: bool = True
    created_at: str = Field(default="", index=True)
    # El id que da Resend al aceptarlo (03/12/2026): con él se le pregunta si
    # llegó al buzón o rebotó (`services/email/entrega.py`).
    proveedor_id: str = Field(default="", max_length=80)


class AdCampaign(SQLModel, table=True):
    """Una campaña de anuncios, apuntada a mano. Se une a los leads por su
    `utm_campaign`: el mismo valor que lleva el enlace del anuncio. El gasto
    se teclea (la escuela no habla con Meta ni con Google)."""

    __tablename__ = "ad_campaign"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    nombre: str = Field(default="", max_length=200)
    # meta · google · tiktok · youtube · otro
    plataforma: str = Field(default="meta", max_length=20)
    utm_campaign: str = Field(default="", index=True, max_length=120)
    # "AAAA-MM-DD"
    inicio: str = Field(default="", max_length=10)
    fin: str = Field(default="", max_length=10)
    gasto_cents: int = 0
    notas: str = Field(default="", max_length=1000)
    created_at: str = ""
