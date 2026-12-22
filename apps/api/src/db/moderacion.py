"""
Reportes y bloqueos (22/12/2026). La lógica y el porqué, en
`services/moderacion/moderacion.py`. Tablas nuevas: las crea `create_all`.
"""

from typing import Optional

from sqlalchemy import Column, Text, UniqueConstraint
from sqlmodel import Field, SQLModel


class ModeracionReporte(SQLModel, table=True):
    __tablename__ = "moderacion_reporte"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    # Quién lo reporta y de quién es lo reportado.
    user_id: int = Field(default=0, index=True)
    autor_id: int = Field(default=0, index=True)
    # publicacion (también un mensaje de un chat) · comentario · mensaje (directo) · consulta (del tablón)
    tipo: str = Field(default="", max_length=20)
    # uuid de la publicación o del comentario; id del mensaje directo o de la consulta.
    objeto: str = Field(default="", max_length=80, index=True)
    # Lo que ponía al reportarlo (por si luego se edita o se borra).
    texto: str = Field(default="", sa_column=Column(Text, default=""))
    donde: str = Field(default="", max_length=160)
    url: str = Field(default="", max_length=300)
    motivo: str = Field(default="otro", max_length=20)
    detalle: str = Field(default="", max_length=600)
    # pendiente · quitado · descartado
    estado: str = Field(default="pendiente", max_length=12, index=True)
    created_at: str = Field(default="", max_length=40, index=True)
    resuelto_at: str = Field(default="", max_length=40)
    resuelto_por: int = 0


class ModeracionBloqueo(SQLModel, table=True):
    __tablename__ = "moderacion_bloqueo"
    __table_args__ = (UniqueConstraint("user_id", "bloqueado_id", name="uq_moderacion_bloqueo"),)

    id: Optional[int] = Field(default=None, primary_key=True)
    user_id: int = Field(default=0, index=True)
    bloqueado_id: int = Field(default=0, index=True)
    created_at: str = Field(default="", max_length=40)
