"""
El reto de la semana (23/12/2026, EN PRUEBAS). La lógica y el porqué, en
`services/opdracht/opdracht.py` (leer su cabecera). En el código se llama
«opdracht» para no confundirlo con el regalo «Mijn eerste week», que ya usaba
`reto`. Tablas nuevas: las crea `create_all`.
"""

from typing import Optional

from sqlalchemy import Column, Text, UniqueConstraint
from sqlmodel import Field, SQLModel


class Opdracht(SQLModel, table=True):
    """Un reto del banco: su situación, lo que hay que decir y sus frases."""

    __tablename__ = "opdracht"
    __table_args__ = (UniqueConstraint("org_id", "clave", name="uq_opdracht_clave"),)

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    # El reto del banco del que salió (`banco.py`).
    clave: str = Field(default="", max_length=40)
    orden: int = 0
    datos: str = Field(default="", sa_column=Column(Text, default=""))
    # Un profe nativo ha leído las frases y las da por buenas.
    revisado_por: str = Field(default="", max_length=120)
    revisado_at: str = Field(default="", max_length=40)
    updated_at: str = Field(default="", max_length=40)


class OpdrachtSemana(SQLModel, table=True):
    """Qué reto toca cada semana (su lunes, AAAA-MM-DD)."""

    __tablename__ = "opdracht_semana"
    __table_args__ = (UniqueConstraint("org_id", "lunes", name="uq_opdracht_semana"),)

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    lunes: str = Field(default="", max_length=10, index=True)
    opdracht_id: int = Field(default=0, index=True)


class OpdrachtEntrega(SQLModel, table=True):
    """Lo que ha grabado un alumno para el reto de una semana, y su corrección."""

    __tablename__ = "opdracht_entrega"
    __table_args__ = (UniqueConstraint("semana_id", "user_id", name="uq_opdracht_entrega"),)

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    semana_id: int = Field(default=0, index=True)
    user_id: int = Field(default=0, index=True)
    # facil · completa
    nivel: str = Field(default="facil", max_length=10)
    texto: str = Field(default="", sa_column=Column(Text, default=""))
    # [{turno, audio, seg}]: una grabación por turno de la conversación.
    clips: str = Field(default="[]", sa_column=Column(Text, default="[]"))
    # entregada → corregida
    estado: str = Field(default="entregada", max_length=12, index=True)
    entregada_at: str = Field(default="", max_length=40)
    actualizada_at: str = Field(default="", max_length=40)
    # Los 4 criterios de la rúbrica (services/tareas/rubrica.py).
    rubrica: str = Field(default="", sa_column=Column(Text, default=""))
    # Las palabras que tiene que repetir: [{nl, audio, seg, hecha}].
    palabras: str = Field(default="[]", sa_column=Column(Text, default="[]"))
    corregida_por_id: int = 0
    corregida_por: str = Field(default="", max_length=120)
    corregida_at: str = Field(default="", max_length=40)
    # Hasta dónde ha leído cada lado (la hora del último mensaje visto).
    vista_alumno: str = Field(default="", max_length=40)
    vista_equipo: str = Field(default="", max_length=40)


class OpdrachtMensaje(SQLModel, table=True):
    """El chat de una entrega, entre el alumno y su profe."""

    __tablename__ = "opdracht_mensaje"

    id: Optional[int] = Field(default=None, primary_key=True)
    entrega_id: int = Field(default=0, index=True)
    autor_id: int = Field(default=0, index=True)
    autor: str = Field(default="", max_length=120)
    # alumno · equipo
    lado: str = Field(default="alumno", max_length=10)
    # correccion · mensaje
    tipo: str = Field(default="mensaje", max_length=12)
    texto: str = Field(default="", sa_column=Column(Text, default=""))
    audio: str = Field(default="", max_length=300)
    seg: int = 0
    at: str = Field(default="", max_length=40, index=True)
