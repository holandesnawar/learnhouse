"""
Las ventas que se le cuentan a Meta (29/12/2026). El porqué y las reglas, en
`services/stats/meta_compras.py`. Tablas nuevas: `create_all`.
"""

from typing import Optional

from sqlmodel import Field, SQLModel


class MetaPermiso(SQLModel, table=True):
    """Quien aceptó la publicidad en el aviso de cookies de la web al dejar sus
    datos. Sin fila = sin permiso: a Meta no se le dice nada de esa persona."""

    __tablename__ = "meta_permiso"

    id: Optional[int] = Field(default=None, primary_key=True)
    email: str = Field(default="", index=True, max_length=255)
    # Las cookies de Meta: el clic en el anuncio y el navegador.
    fbc: str = Field(default="", max_length=600)
    fbp: str = Field(default="", max_length=80)
    # Su navegador: Meta lo exige en los avisos de una web.
    agente: str = Field(default="", max_length=500)
    at: str = Field(default="", index=True)


class MetaCompra(SQLModel, table=True):
    """Una fila por venta avisada (o intentada): no se avisa dos veces."""

    __tablename__ = "meta_compra"

    enrollment_id: int = Field(primary_key=True)
    estado: str = Field(default="", max_length=12)  # enviada | error
    valor_cents: int = 0
    intentos: int = 0
    motivo: str = Field(default="", max_length=300)
    at: str = Field(default="")
