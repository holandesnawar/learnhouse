"""
El próximo paso con cada alumno: qué, quién y qué día (28/12/2026). Una tutoría es
un paso con `tipo` = 'tutoria'. La lógica y el porqué, en `services/equipo/pasos.py`.
Tabla nueva: la crea `create_all` al arrancar.
"""

from typing import Optional

from sqlmodel import Column, Field, SQLModel, Text


class SeguimientoPaso(SQLModel, table=True):
    __tablename__ = "seguimiento_paso"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    user_id: int = Field(default=0, index=True)
    # '' · 'tutoria'
    tipo: str = Field(default="", max_length=12)
    numero: int = 0  # la tutoría 1, 2 o 3
    que: str = Field(default="", max_length=200)
    # De qué aviso de la escuela salió (MOTIVOS de para_hoy.py), si salió de uno.
    motivo: str = Field(default="", max_length=24)
    quien_id: int = Field(default=0, index=True)
    quien: str = Field(default="", max_length=160)
    dia: str = Field(default="", max_length=10, index=True)
    hora: str = Field(default="", max_length=5)
    # Vacío = pendiente.
    hecho_at: str = Field(default="", max_length=40)
    hecho_por: str = Field(default="", max_length=160)
    # 'hablado' · 'enviado' · 'no-contesta' · '' (hecho, sin hablar con él)
    resultado: str = Field(default="", max_length=16)
    nota: str = Field(default="", sa_column=Column(Text, default=""))
    creado_at: str = Field(default="", max_length=40)
    creado_por: str = Field(default="", max_length=160)
    creado_por_id: int = 0
