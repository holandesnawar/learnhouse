"""
La pausa de la formación de un alumno (03/12/2026). La lógica y el porqué, en
`services/panel/pausa_formacion.py`.

Una fila por alumno (solo se puede pausar UNA vez). Tabla nueva: la crea
`create_all` al arrancar.
"""

from typing import Optional

from sqlmodel import Field, SQLModel


class PausaFormacion(SQLModel, table=True):
    __tablename__ = "pausa_formacion"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    user_id: int = Field(default=0, index=True)
    # Primer y último día de la pausa (AAAA-MM-DD, hora de Países Bajos, los
    # dos incluidos). Terminarla antes mueve `hasta` al día anterior.
    desde: str = Field(default="", max_length=10)
    hasta: str = Field(default="", max_length=10)
    motivo: str = Field(default="", max_length=500)
    por: str = Field(default="", max_length=160)
    por_id: int = 0
    creada_at: str = Field(default="", max_length=40)
    # Si se terminó antes de tiempo: cuándo y quién.
    terminada_at: str = Field(default="", max_length=40)
    terminada_por: str = Field(default="", max_length=160)
