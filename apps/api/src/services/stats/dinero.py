"""
Dinero → Resumen (28/12/2026, el Panel nuevo): cada mes, lo que entró, lo que
salió y lo que queda. El usuario: «contabilidad no me gusta del todo, un poco
lioso… que hable por sí solo».

Lo que cambia respecto a Gastos: ahí lo cobrado de una venta a plazos se cuenta
entero en el mes del PRIMER pago; aquí cada pago cuenta en el mes en que entró
de verdad (`cobros_de`), y una señal, el día que se pagó. Así «queda este mes»
es lo que hay. Los gastos salen de `gastos.panel_gastos`, sin repetir la cuenta.

No es contabilidad: ni IVA ni libros. Las funciones de arriba son puras y
tienen test (`test_dinero.py`). Solo administradores.
"""

from __future__ import annotations

from typing import Iterable

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.services.stats.periods import month_label


def cobros_de(venta: dict) -> list[tuple[str, int]]:
    """Cada pago de una venta con el día en que entró. A plazos, los del plan; lo
    que falte por cuadrar con lo cobrado va al primer día. Pura."""
    cobrado = int(venta.get("cobrado_cents") or 0)
    pagos = [
        (str(p.get("fecha") or "") or venta.get("fecha") or "", int(p.get("importe_cents") or 0))
        for p in (venta.get("plazos") or {}).get("pagos") or []
    ]
    resto = cobrado - sum(c for _, c in pagos)
    if resto:
        pagos.append((venta.get("fecha") or "", resto))
    return [(f, c) for f, c in pagos if c]


def por_meses(ventas: Iterable[dict], senales: Iterable[tuple[str, int]], gastos: Iterable[dict], mes_actual: str) -> list[dict]:
    """Una fila por mes, del primero con algo hasta el actual, sin saltos (el más
    reciente primero). `gastos`: los meses de `resumen_gastos`. Pura."""
    meses: dict[str, dict] = {}

    def mes(clave: str) -> dict:
        return meses.setdefault(clave, {"ventas": 0, "vendido_cents": 0, "cobrado_cents": 0, "gastos_cents": 0, "por_categoria": {}})

    for v in ventas:
        f = v.get("fecha") or ""
        if len(f) >= 7:
            m = mes(f[:7])
            m["ventas"] += 1
            m["vendido_cents"] += int(v.get("vendido_cents") or 0)
        for dia, cents in cobros_de(v):
            if len(dia) >= 7:
                mes(dia[:7])["cobrado_cents"] += cents
    for dia, cents in senales:
        if len(dia) >= 7:
            mes(dia[:7])["cobrado_cents"] += int(cents or 0)
    for g in gastos:
        m = mes(g["mes"])
        m["gastos_cents"] += int(g.get("gastos_cents") or 0)
        m["por_categoria"] = {k: c for k, c in (g.get("por_categoria") or {}).items() if c}
    mes(mes_actual)
    y, n = map(int, min(meses).split("-"))
    ultimo = max(meses)
    filas = []
    while (clave := f"{y:04d}-{n:02d}") <= ultimo and len(filas) < 240:
        m = mes(clave)
        filas.append({"mes": clave, "label": month_label(clave), **m, "queda_cents": m["cobrado_cents"] - m["gastos_cents"]})
        y, n = (y + 1, 1) if n == 12 else (y, n + 1)
    return filas[::-1]


async def _senales(db: AsyncSession) -> list[tuple[str, int]]:
    """Lo pagado de las reservas que aún no son una venta: es dinero que entró."""
    from src.db.reservas import ReservaPago, ReservaPlaza
    from src.services.contactos.metricas import emails_excluidos

    fuera = await emails_excluidos(db)
    filas = (
        await db.execute(
            select(ReservaPago, ReservaPlaza.email)
            .join(ReservaPlaza, ReservaPlaza.id == ReservaPago.reserva_id)  # type: ignore[arg-type]
            .where(ReservaPago.estado == "pagado", ReservaPlaza.estado == "abierta")
        )
    ).all()
    return [(p.paid_at or p.created_at or "", int(p.importe_cents or 0)) for p, email in filas if (email or "").strip().lower() not in fuera]


async def resumen_dinero(org_id: int, db: AsyncSession) -> dict:
    from src.services.panel.tandas import hoy_nl
    from src.services.stats.gastos import panel_gastos
    from src.services.stats.ventas import leer_ventas

    ventas = await leer_ventas(db)
    gastos = await panel_gastos(org_id, db)
    return {
        "meses": por_meses(ventas, await _senales(db), gastos["meses"], hoy_nl()[:7]),
        "categorias": gastos["categorias"],
        "por_cobrar_cents": sum(v["por_cobrar_cents"] for v in ventas),
        # Gastos sueltos de verdad sin su papel (los de Anuncios y Visión no lo llevan).
        "sin_factura": sum(1 for g in gastos["gastos"] if g.get("id") and not g.get("fijo_id") and not g.get("tiene_archivo")),
    }
