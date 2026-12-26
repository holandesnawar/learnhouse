"""
Cada vez que alguien del equipo contacta con un alumno desde «Para hoy»
(24/12/2026). La lógica y el porqué, en `services/equipo/para_hoy.py`.

Una fila por contacto. Tabla nueva: la crea `create_all` al arrancar.
"""

from typing import Optional

from sqlmodel import Column, Field, SQLModel, Text


class SeguimientoContacto(SQLModel, table=True):
    __tablename__ = "seguimiento_contacto"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    user_id: int = Field(default=0, index=True)
    # Por qué se le escribió (las claves de MOTIVOS en para_hoy.py).
    motivo: str = Field(default="", max_length=24)
    # 'whatsapp' · 'llamada' · '' (posponer, no hace falta)
    canal: str = Field(default="", max_length=12)
    # 'enviado' · 'no-contesta' · 'hablado' · 'pospuesto' · 'descartado'
    resultado: str = Field(default="", max_length=16)
    nota: str = Field(default="", sa_column=Column(Text, default=""))
    # El día en que quedó en volver a escribirle (AAAA-MM-DD). Vacío = ninguno.
    volver_el: str = Field(default="", max_length=10)
    por: str = Field(default="", max_length=160)
    por_id: int = 0
    # ISO en UTC, y el día en hora de Países Bajos.
    at: str = Field(default="", max_length=40, index=True)
    dia: str = Field(default="", max_length=10)
