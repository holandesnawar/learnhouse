"""
Lo que decide la dirección cuando un alumno termina sus 16 semanas (28/12/2026):
sigue con nosotros o termina aquí. La lógica y el porqué, en
`services/panel/cierre.py`. Tabla nueva: la crea `create_all`.
"""

from typing import Optional

from sqlmodel import Field, SQLModel


class CierreAlumno(SQLModel, table=True):
    __tablename__ = "cierre_alumno"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    user_id: int = Field(default=0, index=True, unique=True)
    # «sigue» (se lo ha tomado en serio) o «termina».
    decision: str = Field(default="", max_length=20)
    # Su último día de clases en directo (AAAA-MM-DD, hora de Países Bajos).
    clases_hasta: str = Field(default="", max_length=10)
    # Las clases que se le apagaron (JSON con sus uuid): para poder deshacerlo.
    cerradas: str = ""
    cerradas_at: str = Field(default="", max_length=40)
    correo_at: str = Field(default="", max_length=40)
    # Solo a quien termina aquí: cuándo se le cerró la formación (a los 6 meses).
    fuera_at: str = Field(default="", max_length=40)
    por: str = Field(default="", max_length=160)
    at: str = Field(default="", max_length=40)
