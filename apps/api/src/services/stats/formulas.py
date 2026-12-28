"""
ROAS, CAC y lo que deja una venta: la ÚNICA cuenta de toda la escuela (28/12/2026).

El usuario: «¿cómo calculamos nuestro ROAS y el CAC?… me falta más claridad en
números». Hasta hoy cada página lo hacía a su manera (Visión, con lo cobrado;
Campañas metía la comisión del closer en el CAC; Gastos, solo los anuncios).

- **ROAS** = lo VENDIDO a quien vino por anuncios ÷ lo gastado en anuncios.
- **CAC** = lo que costó traer gente (anuncios y contenido: vídeos, UGC, diseño)
  ÷ alumnos nuevos. La comisión del closer NO va aquí: se paga por vender, no por
  traer, y sale en «lo que deja una venta».
- **Lo que deja una venta** = precio − IVA − comisión − cobro (Klarna, tarjeta…)
  − CAC. El IVA va dentro del precio; la comisión, sobre el precio entero, que es
  como se paga (`comisiones.base_de`).

Funciones puras, con test (`test_cuadro_kpis.py`). Dinero en céntimos.
"""

from __future__ import annotations

import math
from typing import Iterable, Optional

#: Las categorías de gasto que son «traer gente».
CAPTACION = ("publicidad", "contenido")


def roas(vendido_cents: int, anuncios_cents: int) -> Optional[float]:
    return round(vendido_cents / anuncios_cents, 2) if anuncios_cents else None


def cac(captacion_cents: int, alumnos: int) -> Optional[int]:
    """None sin alumnos nuevos: no se puede repartir entre nadie."""
    return round(captacion_cents / alumnos) if alumnos else None


def captacion(por_categoria: dict[str, int]) -> int:
    return sum(int(por_categoria.get(c) or 0) for c in CAPTACION)


def de_una_venta(precio_cents: int, iva_pct: float, comision_pct: float, cobro_pct: float, cac_cents: int) -> dict:
    """Lo que se va y lo que queda de UNA venta."""
    iva = round(precio_cents - precio_cents / (1 + iva_pct / 100)) if iva_pct else 0
    comision = round(precio_cents * comision_pct / 100)
    cobro = round(precio_cents * cobro_pct / 100)
    antes = precio_cents - iva - comision - cobro
    queda = antes - int(cac_cents or 0)
    return {
        "precio_cents": precio_cents,
        "iva_cents": iva,
        "comision_cents": comision,
        "cobro_cents": cobro,
        "cac_cents": int(cac_cents or 0),
        "antes_de_captar_cents": antes,
        "queda_cents": queda,
        "queda_pct": round(queda * 100 / precio_cents) if precio_cents else 0,
        # Por debajo de este ROAS, el anuncio cuesta más de lo que deja la venta.
        "roas_minimo": round(precio_cents / antes, 1) if antes > 0 else None,
    }


def ventas_para_cubrir(fijo_mes_cents: int, queda_cents: int) -> Optional[int]:
    """Cuántas ventas al mes pagan las clases y los programas."""
    return math.ceil(fijo_mes_cents / queda_cents) if queda_cents > 0 else None


def al_mes(costes: Iterable[dict]) -> int:
    """[{importe_cents, veces}] por semana → al mes (52 semanas entre 12)."""
    return round(sum(int(c.get("importe_cents") or 0) * float(c.get("veces") or 0) for c in costes) * 52 / 12)
