"""
La conversación de una consulta del tablón (14/12/2026): lo que se escriben
el alumno y el equipo DESPUÉS de la primera respuesta. La consulta en sí y su
primera respuesta siguen en Supabase (`respuesta_nawar`); esto vive en la
escuela. La lógica, en `services/consultas/hilo.py`. Tabla nueva: la crea
`create_all` al arrancar.
"""

from typing import Optional

from sqlalchemy import Column, Text
from sqlmodel import Field, SQLModel


class ConsultaMensaje(SQLModel, table=True):
    __tablename__ = "consulta_mensaje"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    # El id de la consulta en Supabase.
    consulta_id: str = Field(default="", max_length=64, index=True)
    user_id: int = Field(default=0)
    nombre: str = Field(default="", max_length=160)
    # True = lo escribió el equipo; False = el alumno que hizo la consulta.
    equipo: bool = False
    texto: str = Field(default="", sa_column=Column(Text, default=""))
    # ISO en UTC.
    created_at: str = Field(default="", max_length=40, index=True)
