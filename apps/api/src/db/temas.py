"""
El banco de temas de las clases en directo (25/12/2026). La explicación entera,
en `services/temas/temas.py`. Tabla nueva: la crea `create_all`.
"""

from typing import Optional

from sqlalchemy import Column, Text
from sqlmodel import Field, SQLModel


class TemaClase(SQLModel, table=True):
    __tablename__ = "tema_clase"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    titulo: str = Field(default="", max_length=120)
    titulo_nl: str = Field(default="", max_length=120)
    # A qué módulo de la formación acompaña (1-10). 0 = a ninguno.
    modulo: int = 0
    # Los meses en que tiene sentido: «12», «6,7,8». Vacío = todo el año.
    meses: str = Field(default="", max_length=40)
    # Cómo se trabaja el MISMO tema en cada clase.
    masterclass: str = Field(default="", sa_column=Column(Text, default=""))
    spreek: str = Field(default="", sa_column=Column(Text, default=""))
    conversacion: str = Field(default="", sa_column=Column(Text, default=""))
    # Una idea para redes con el mismo tema.
    contenido: str = Field(default="", sa_column=Column(Text, default=""))
    # [{url, titulo}]
    enlaces: str = Field(default="[]", sa_column=Column(Text, default="[]"))
    # Lo que aporta el equipo: [{por, por_id, at, texto}]
    aportes: str = Field(default="[]", sa_column=Column(Text, default="[]"))
    # Otros nombres con los que se ha dado, uno por línea («Het weer»).
    alias: str = Field(default="", sa_column=Column(Text, default=""))
    # '' (en el banco) · propuesto (lo propone el equipo) · archivado
    estado: str = Field(default="", max_length=12)
    # El material está preparado para darlo.
    preparado: bool = False
    # El neerlandés lo ha mirado un nativo.
    revisado: bool = False
    autor: str = Field(default="", max_length=120)
    created_at: str = Field(default="", max_length=40)
    updated_at: str = Field(default="", max_length=40)
