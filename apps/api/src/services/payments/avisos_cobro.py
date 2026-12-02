"""
Los recordatorios de pago de los planes a plazos (03/12/2026).

Pedido del usuario: «para cuando el pago automático mensual se frena, meter
dos o tres correos de aviso para pagar, de menos a más duro».

Cuando un cobro del plan no entra, la persona ya recibe un correo (paso 1:
«No hemos podido cobrar tu pago», `plazos._avisar_fallo`, el mismo día). Esto
añade dos más, mientras ESA cuota siga sin pagarse:

- Paso 2, a los 3 días del primer intento: «Tu pago sigue pendiente». Cercano
  y directo, con el botón para pagar.
- Paso 3, a los 7 días: «Último aviso». Más firme. Con la regla de los plazos
  sin pagar ENCENDIDA (pausa.py) dice el día en que su acceso queda en pausa;
  apagada, dice que el equipo tendrá que revisar su acceso, sin prometer nada
  que la escuela no vaya a hacer sola.

Reglas:
- Cuentan desde `impago.desde` (el PRIMER intento de cobro de esa factura, en
  hora de Países Bajos): un reintento de Stripe no reinicia la cuenta.
- Uno de cada, por factura (`plan_pagos.avisos_cobro`). Si la tarea no corrió
  unos días y ya han pasado 7, sale solo el paso 3 (no dos correos de golpe).
- Se paran en cuanto se paga (Stripe o la tarea diaria vacían `impago`).
- Encendidos de serie; se apagan en Pagos a plazos (org_config
  `plazos_regla.recordatorios`).
- Nunca a quien tiene «No pausar a esta persona»: es un acuerdo con el equipo.
- Nunca a quien está fuera de los números (pruebas).

Lo llama la tarea diaria (`/notifications/drip-diario`) después de preguntar
a Stripe (`sincronizar_planes`), así nadie recibe un recordatorio de algo que
ya pagó. Solo NÚMEROS en lo que devuelve: sale en registros públicos.
"""

from __future__ import annotations

import json
import logging
from datetime import date, datetime, timezone
from typing import Any, Optional

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

#: (paso, días desde el primer intento)
PASOS = ((2, 3), (3, 7))


def leer_avisos(texto: Any, factura: str) -> list[int]:
    """Los pasos ya mandados DE ESA factura. Otra factura = ninguno."""
    try:
        d = json.loads(texto) if isinstance(texto, str) and texto.strip() else {}
    except (TypeError, ValueError):
        d = {}
    if not isinstance(d, dict) or not factura or str(d.get("factura") or "") != factura:
        return []
    pasos = d.get("pasos")
    return sorted({int(p) for p in pasos if str(p).isdigit()}) if isinstance(pasos, list) else []


def con_aviso(factura: str, pasos: list[int]) -> str:
    return json.dumps({"factura": factura, "pasos": sorted(set(pasos))})


def paso_que_toca(desde: Optional[date], hoy: date, enviados: list[int]) -> Optional[int]:
    """El recordatorio que toca hoy, o None. Función pura.

    Si ya han pasado los días del paso 3 y no salió, sale el 3 aunque faltara
    el 2: dos correos el mismo día sobran."""
    if desde is None:
        return None
    dias = (hoy - desde).days
    for paso, minimo in sorted(PASOS, key=lambda x: -x[1]):
        if dias >= minimo:
            return None if paso in enviados or any(p > paso for p in enviados) else paso
    return None


async def recordar_cobros(db_session: AsyncSession, hoy: Optional[date] = None) -> dict:
    from src.db.plan_pagos import PlanPagos
    from src.services.contactos.metricas import emails_excluidos
    from src.services.email.utils import en_hilo
    from src.services.panel.tandas import hoy_nl
    from src.services.payments import pausa as PA
    from src.services.users.emails import send_recordatorio_cobro_email

    regla = await PA.regla(db_session)
    if not regla.get("recordatorios", True):
        return {"apagados": True, "enviados": 0}
    hoy = hoy or date.fromisoformat(hoy_nl())
    fuera = await emails_excluidos(db_session)
    planes = (
        await db_session.execute(select(PlanPagos).where(PlanPagos.estado.in_(PA.CON_DEUDA)))  # type: ignore[attr-defined]
    ).scalars().all()
    enviados = {2: 0, 3: 0}
    fallos = 0
    for plan in planes:
        imp = PA.leer_impago(plan.impago)
        email = (plan.email or "").strip().lower()
        if not imp["factura"] or not email or plan.sin_pausa or email in fuera:
            continue
        desde = PA._dia_nl(imp["desde"]) if imp["desde"] else None
        ya = leer_avisos(plan.avisos_cobro, imp["factura"])
        paso = paso_que_toca(desde, hoy, ya)
        if paso is None:
            continue
        p = PA.pausa_del_plan(regla=regla, estado=plan.estado, impago=plan.impago, sin_pausa=False, hoy=hoy.isoformat())
        try:
            await en_hilo(send_recordatorio_cobro_email, email, {
                "paso": paso,
                "nombre": f"{plan.first_name} {plan.last_name}".strip(),
                "numero": int(plan.cuotas_pagadas or 0) + 1,
                "cuotas": int(plan.cuotas or 0),
                "importe_cents": imp["cents"] or int(plan.cuota_cents or 0),
                "pagar_url": imp["url"],
                "pausa_el": p.get("pausa_el") if regla.get("activa") else "",
            })
        except Exception:  # noqa: BLE001
            fallos += 1
            logger.exception("No se pudo mandar el recordatorio de pago %s del plan %s", paso, plan.id)
            continue
        plan.avisos_cobro = con_aviso(imp["factura"], ya + [paso])
        plan.updated_at = datetime.now(timezone.utc).isoformat()
        db_session.add(plan)
        await db_session.commit()
        enviados[paso] += 1
    return {"enviados": enviados[2] + enviados[3], "dia3": enviados[2], "dia7": enviados[3], "fallos": fallos}


def avisos_de(plan: Any) -> list[int]:
    """Para el panel: qué recordatorios lleva la cuota que se debe ahora."""
    from src.services.payments import pausa as PA

    imp = PA.leer_impago(getattr(plan, "impago", ""))
    return leer_avisos(getattr(plan, "avisos_cobro", ""), imp["factura"]) if imp["factura"] else []
