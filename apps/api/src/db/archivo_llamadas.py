"""
El archivo de llamadas de venta, con su grabación (13/12/2026).

Una fila por llamada de Calendly que ya pasó (`cita_id` = uuid del evento +
correo, el mismo de `call_outcome`). La escuela la escribe sola al abrir la
página (`services/contactos/archivo_llamadas.py`), así la llamada se queda
aunque la agenda de Calendly solo mire 45 días atrás. Lo único que pone una
persona es el enlace de la grabación. Tabla nueva: la crea `create_all`.
"""

from typing import Optional

from sqlmodel import Field, SQLModel


class LlamadaArchivo(SQLModel, table=True):
    __tablename__ = "llamada_archivo"

    id: Optional[int] = Field(default=None, primary_key=True)
    cita_id: str = Field(default="", index=True, max_length=200)
    email: str = Field(default="", index=True, max_length=255)
    nombre: str = Field(default="", max_length=200)
    # Cuándo empezó (ISO, de Calendly).
    inicio: str = Field(default="", max_length=40)
    evento: str = Field(default="", max_length=200)
    plataforma: str = Field(default="", max_length=40)
    closer_id: int = 0
    closer: str = Field(default="", max_length=120)
    # Lo de «¿Qué pasó?» (pagado · compra · piensa · no-encaja · no-vino ·
    # quitada) o "" si nadie lo ha apuntado. Se copia en cada vuelta.
    resultado: str = Field(default="", max_length=20)
    cancelada: bool = False
    # La grabación.
    url: str = Field(default="", max_length=1000)
    url_por: str = Field(default="", max_length=120)
    url_por_id: int = 0
    url_at: str = ""
    # mano · drive (la que pone sola la copia de Zoom a Drive)
    url_origen: str = Field(default="", max_length=12)
    created_at: str = ""
    updated_at: str = ""


class LlamadaNota(SQLModel, table=True):
    """Lo que el equipo de ventas apunta de una llamada grabada (13/12/2026):
    respuestas a unas preguntas fijas (`services/contactos/notas_llamada.py`)
    y una nota libre. Cualquiera, en su llamada o en la de otro. Tabla nueva:
    la crea `create_all`."""

    __tablename__ = "llamada_nota"

    id: Optional[int] = Field(default=None, primary_key=True)
    cita_id: str = Field(default="", index=True, max_length=200)
    autor_id: int = Field(default=0, index=True)
    autor: str = Field(default="", max_length=120)
    # JSON {pregunta: respuesta}; las de elegir, lista de ids.
    respuestas: str = ""
    texto: str = ""
    created_at: str = ""
    updated_at: str = ""
