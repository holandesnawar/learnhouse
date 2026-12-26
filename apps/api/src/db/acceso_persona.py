"""
Lo que un administrador enciende o apaga a mano a UN alumno (24/12/2026): una
clase en directo o un canal de la comunidad. La lógica y el porqué, en
`services/panel/acceso_persona.py`.

Sin fila = lo normal (sus grupos). Tabla nueva: la crea `create_all`.
"""

from typing import Optional

from sqlmodel import Field, SQLModel, UniqueConstraint


class AccesoPersona(SQLModel, table=True):
    __tablename__ = "acceso_persona"
    __table_args__ = (UniqueConstraint("user_id", "recurso", name="uq_acceso_persona"),)

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    user_id: int = Field(default=0, index=True)
    # El uuid entero, con su prefijo: «course_…» o «community_…».
    recurso: str = Field(default="", index=True, max_length=120)
    ve: bool = True
    por: str = Field(default="", max_length=160)
    at: str = Field(default="", max_length=40)
