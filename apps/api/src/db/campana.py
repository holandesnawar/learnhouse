"""
Las campañas y su cierre (02/12/2026, Panel → Dinero → Campañas).

Una campaña es un periodo con un objetivo (Black Friday, una clase gratis, un
anuncio…). Lo que se gastó en ella se apunta como un gasto normal con
`school_expense.campana_id` (así sale también en Gastos y en Facturas); lo que
se ganó, quién entró y quién se quedó fuera lo CALCULA la escuela
(`services/stats/campanas_cierre.py`). Tabla nueva: la crea `create_all`.
"""

from typing import Optional

from sqlmodel import Field, SQLModel


class Campana(SQLModel, table=True):
    __tablename__ = "campana"

    id: Optional[int] = Field(default=None, primary_key=True)
    org_id: int = Field(default=0, index=True)
    nombre: str = Field(default="", max_length=120)
    # lead-magnet | clase-gratis | anuncios | lanzamiento | organico | otra
    tipo: str = Field(default="otra", max_length=40)
    # El utm_campaign que la identifica (black-friday, clase-gratis-02nov…).
    # Quien haya pasado por un enlace con esa campaña, cuenta en ella.
    utm: str = Field(default="", max_length=120, index=True)
    # AAAA-MM-DD, hora de Países Bajos.
    inicio: str = Field(default="", max_length=10)
    fin: str = Field(default="", max_length=10)
    # Hasta cuándo cuentan las ventas de la gente de la campaña (las llamadas
    # siguen después del último día). Vacío = fin + 14 días.
    ventas_hasta: str = Field(default="", max_length=10)
    objetivo: str = Field(default="", max_length=500)
    # El cierre escrito: qué funcionó, qué no, qué repetir.
    conclusiones: str = ""
    # Las campañas de Meta que son de esta (JSON, sus ids), elegidas en su cierre:
    # así cuenta lo gastado antes de conectar Meta (`meta_ads.con_campana`). Vacío = las
    # que la escuela reconoce sola por su utm o su nombre; ["0"] = ninguna, a propósito; con «*» delante, entera
    # y no solo en las fechas de la campaña.
    meta: str = ""
    cerrada_at: str = Field(default="", max_length=40)
    created_at: str = Field(default="", max_length=40)
