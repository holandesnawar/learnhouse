"""
Las reuniones del equipo (28/12/2026). La lógica y el porqué de cada cosa, en
`services/equipo/reuniones.py`. Tabla nueva: la crea `create_all` al arrancar.
"""

from typing import Optional

from sqlalchemy import Column, Text
from sqlmodel import Field, SQLModel


class Reunion(SQLModel, table=True):
    __tablename__ = "reunion_equipo"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    titulo: str = Field(default="", max_length=160)
    notas: str = Field(default="", sa_column=Column(Text, default=""))
    # Un enlace (Google Meet, Zoom…) o un sitio escrito.
    lugar: str = Field(default="", max_length=400)
    duracion: int = 30  # minutos
    # propuesta (se está votando) · confirmada · cancelada
    estado: str = Field(default="propuesta", max_length=12, index=True)
    # Hora de Países Bajos, sin zona: «2027-01-05T18:00». Vacío mientras se vota.
    inicio: str = Field(default="", max_length=16, index=True)
    # JSON [{id, inicio}]: las horas propuestas.
    opciones: str = Field(default="", sa_column=Column(Text, default=""))
    # JSON [{clave, user_id, nombre, email}]: a quién se invita (sin quien la crea).
    personas: str = Field(default="", sa_column=Column(Text, default=""))
    # JSON {clave: {"votos": {opcion_id: si|quizas|no}, "va": si|no, "at": …}}
    respuestas: str = Field(default="", sa_column=Column(Text, default=""))
    # JSON {clave: {"at": …, "que": …, "ok": bool}}: el último correo a cada uno.
    avisados: str = Field(default="", sa_column=Column(Text, default=""))
    creado_por_id: int = Field(default=0, index=True)
    creado_por: str = Field(default="", max_length=120)
    created_at: str = Field(default="", max_length=40)
    updated_at: str = Field(default="", max_length=40)
    # Cuándo se confirmó, cambió de hora o se canceló: lo que avisa la campana.
    cambiado_at: str = Field(default="", max_length=40)
    # Para que el calendario de cada uno actualice el mismo evento (SEQUENCE).
    secuencia: int = 0
