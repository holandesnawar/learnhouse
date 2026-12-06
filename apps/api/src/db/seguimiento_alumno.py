"""
Las notas internas de seguimiento de cada alumno, semana a semana (03/12/2026).
La lógica y el porqué, en `services/equipo/seguimiento_alumnos.py`.

Una fila por alumno y semana (el lunes, hora de Países Bajos). Tabla nueva: la
crea `create_all` al arrancar.
"""

from typing import Optional

from sqlmodel import Column, Field, SQLModel, Text


class SeguimientoAlumno(SQLModel, table=True):
    __tablename__ = "seguimiento_alumno"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    user_id: int = Field(default=0, index=True)
    # El lunes de la semana (AAAA-MM-DD, hora de Países Bajos).
    semana: str = Field(default="", max_length=10, index=True)
    # '' sin decir · 'bien' · 'regular' · 'atencion'
    estado: str = Field(default="", max_length=12)
    como_va: str = Field(default="", sa_column=Column(Text, default=""))
    necesita: str = Field(default="", sa_column=Column(Text, default=""))
    preocupa: str = Field(default="", sa_column=Column(Text, default=""))
    # '' = la nota de la dirección (la escriben los administradores, una por
    # semana) · 'monitor' = la nota propia de un monitor (una por monitor y
    # semana, la de `por_id`). 06/12/2026.
    tipo: str = Field(default="", max_length=12)
    por: str = Field(default="", max_length=160)
    por_id: int = 0
    creado_at: str = Field(default="", max_length=40)
    cambiado_at: str = Field(default="", max_length=40)
