"""
Los sorteos del mes (29/11/2026). Los puntos NO se guardan: se calculan de lo
que ya guarda la escuela (`services/puntos/puntos.py`). Esto es solo el
historial de sorteos hechos. Tabla nueva: la crea `create_all` al arrancar.
"""

from typing import Optional

from sqlmodel import Field, SQLModel


class Sorteo(SQLModel, table=True):
    __tablename__ = "sorteo_puntos"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    # AAAA-MM (hora de Países Bajos).
    mes: str = Field(default="", max_length=7, index=True)
    ganador_id: int = 0
    ganador_nombre: str = Field(default="", max_length=160)
    papeletas: int = 0
    participantes: int = 0
    premio: str = Field(default="", max_length=160)
    hecho_at: str = Field(default="", max_length=40)
    por: str = Field(default="", max_length=120)
    # Hecho en pruebas (solo entre las cuentas de la lista).
    pruebas: bool = False
    # JSON {user_id: papeletas} de quien tenía alguna.
    detalle: str = ""
