"""
«Venta nueva · 797 €»: el aviso a los administradores de cada venta (02/01/2027).

Usuario: «cuando se hace una venta también quiero notificaciones para admin sobre
la venta, como en app». Ya salía uno al móvil («Pago recibido: Ana ha pagado la
formación»), pero sin importe ni closer, y en la campana no quedaba nada.

- **Al móvil**: lo que vale la venta, cómo la paga y quién la lleva. Sale al dar el
  alta (`payments._provision_after_payment`), o sea por cualquier camino: Stripe,
  Mollie, plazos, pago adelantado o la señal que se completa. Sale ANTES del correo
  de bienvenida: si ese correo falla, la venta está hecha igual.
- **En la campana** (`para_la_campana`, kind `venta`): las de los últimos 14 días,
  también las dadas de alta a mano. Solo administradores: es dinero.

Las cifras salen de `stats/ventas.py` (vendido, no lo cobrado hoy). Quien está fuera
de los números (pruebas) no sale en la campana.
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

URL = "/dash/estadisticas?tab=cobros"
DIAS_CAMPANA = 14


def euros(cents: int) -> str:
    entero, resto = divmod(max(0, int(cents)), 100)
    texto = f"{entero:,}".replace(",", ".")
    return (texto if not resto else f"{texto},{resto:02d}") + " €"


def textos(venta: Optional[dict], nombre: str, closer: str = "") -> tuple[str, str]:
    """(título, línea) del aviso. Pura, con test. Sin la venta a mano, lo de
    antes: que alguien ha pagado se avisa siempre."""
    quien = (nombre or "").strip() or (venta or {}).get("nombre") or (venta or {}).get("email") or "Alguien"
    partes = [quien]
    vendido = int((venta or {}).get("vendido_cents") or 0)
    if vendido:
        plazos = (venta or {}).get("plazos") or {}
        quedan = int(plazos.get("cuotas") or 0) - int(plazos.get("pagadas") or 0)
        if quedan > 0:
            partes.append(f"pagó {euros((venta or {}).get('cobrado_cents') or 0)} y {'falta' if quedan == 1 else 'faltan'} {quedan} {'pago' if quedan == 1 else 'pagos'}")
    if (closer or "").strip():
        partes.append(f"con {closer.strip().split()[0]}")
    return (f"💶 Venta nueva · {euros(vendido)}" if vendido else "💶 Venta nueva"), " · ".join(partes)


async def _closer(email: str, db: AsyncSession) -> str:
    from src.services.panel.pipeline import _la_asignada, filas_de

    filas = await filas_de(email, db)
    return (_la_asignada(filas).closer or "") if filas else ""


async def avisar(email: str, nombre: str) -> None:
    """Al móvil de los administradores. Con su propia conexión; nunca lanza."""
    from src.core.events.database import _async_session_factory
    from src.services.avisos_movil import avisos_movil as AM
    from src.services.stats.ventas import leer_ventas

    correo = (email or "").strip().lower()
    try:
        async with _async_session_factory() as db:
            venta, closer = None, ""
            try:
                suyas = [v for v in await leer_ventas(db, con_corte=False, con_excluidos=True) if v["email"] == correo]
                venta = suyas[-1] if suyas else None
                closer = await _closer(correo, db)
            except Exception:  # noqa: BLE001 — sin cifras, pero el aviso sale
                logger.exception("No se pudieron leer las cifras de una venta nueva")
                await db.rollback()
            titulo, texto = textos(venta, nombre or correo, closer)
            clave = f"pago:{correo}"
            await AM.avisar_admins({"titulo": titulo, "texto": texto, "url": URL, "etiqueta": clave[:80]}, db, clave)
    except Exception:  # noqa: BLE001 — un aviso nunca para un cobro
        logger.exception("No se pudo avisar de una venta nueva")


def avisar_sin_esperar(email: str, nombre: str) -> None:
    from src.services.avisos_movil import avisos_movil as AM

    if not AM.apagado():
        AM._en_segundo_plano(avisar(email, nombre))


async def para_la_campana(user_id: int, org_ids: list[int], db: AsyncSession, ahora: Optional[datetime] = None) -> list[dict]:
    """Las ventas de los últimos 14 días, a los administradores."""
    from src.services.avisos_movil.avisos_movil import es_admin
    from src.services.panel.pipeline import guardadas
    from src.services.stats.ventas import leer_ventas

    if not any([await es_admin(user_id, o, db) for o in org_ids]):
        return []
    desde = ((ahora or datetime.now(timezone.utc)) - timedelta(days=DIAS_CAMPANA)).isoformat()
    ventas = [v for v in await leer_ventas(db) if v["paid_at"] and v["paid_at"] >= desde]
    if not ventas:
        return []
    tarjetas = await guardadas(db)
    out = []
    for v in ventas:
        titulo, texto = textos(v, v["nombre"], (tarjetas.get(v["email"]) or {}).get("closer") or "")
        out.append({
            "id": f"venta:{v['id']}", "kind": "venta", "title": titulo.replace("💶 ", ""),
            "excerpt": texto, "url": URL, "date": v["paid_at"],
        })
    return out
