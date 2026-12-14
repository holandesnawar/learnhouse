"""
Las solicitudes de ayuda de los alumnos (14/12/2026). La lógica y el porqué,
en `services/soporte/soporte.py`.

Una fila por solicitud: quién la abre, de qué va, en qué estado está y la
conversación entera (JSON en `mensajes`). Las fechas que miden los tiempos de
respuesta (`primera_respuesta_at`, `resuelta_at`) van en columnas para poder
contarlas. Tabla nueva: la crea `create_all` al arrancar.
"""

from typing import Optional

from sqlalchemy import Column, Text
from sqlmodel import Field, SQLModel


class SoporteSolicitud(SQLModel, table=True):
    __tablename__ = "soporte_solicitud"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    user_id: int = Field(default=0, index=True)
    nombre: str = Field(default="", max_length=160)
    email: str = Field(default="", max_length=200)
    # acceso · pago · clases · formacion · otro
    tipo: str = Field(default="otro", max_length=20)
    asunto: str = Field(default="", max_length=160)
    # abierta (espera al equipo) · respondida (espera al alumno) · resuelta
    estado: str = Field(default="abierta", max_length=12, index=True)
    # [{por_id, por, equipo, texto, at}]
    mensajes: str = Field(default="[]", sa_column=Column(Text, default="[]"))
    # ISO en UTC.
    created_at: str = Field(default="", max_length=40, index=True)
    updated_at: str = Field(default="", max_length=40)
    primera_respuesta_at: str = Field(default="", max_length=40)
    resuelta_at: str = Field(default="", max_length=40)
    ultimo_equipo_at: str = Field(default="", max_length=40)
    visto_alumno_at: str = Field(default="", max_length=40)
    # 1 = le sirvió, -1 = no le sirvió, 0 = sin valorar.
    valoracion: int = 0
    valoracion_nota: str = Field(default="", max_length=600)
    # Lo que pasó en la página (dirección y navegador), para los fallos técnicos.
    pagina: str = Field(default="", max_length=300)
    navegador: str = Field(default="", max_length=300)
