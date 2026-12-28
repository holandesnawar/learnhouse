"""
Lo gastado en Meta, campaña a campaña y día a día (28/12/2026). Lo escribe solo
`services/stats/meta_ads.py`, que cuenta el porqué. Tabla nueva: `create_all`.
"""

from typing import Optional

from sqlmodel import Field, SQLModel


class MetaGasto(SQLModel, table=True):
    __tablename__ = "meta_gasto"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    dia: str = Field(default="", max_length=10, index=True)
    campana_id: str = Field(default="", max_length=40, index=True)
    campana: str = Field(default="", max_length=250)
    # El utm_campaign de los enlaces de sus anuncios, para unirla con sus leads.
    utm: str = Field(default="", max_length=120)
    gasto_cents: int = 0
    impresiones: int = 0
    clics: int = 0
