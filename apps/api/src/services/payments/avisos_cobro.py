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


def _lo_que_cuesta(plan, numero: int) -> int:
    """El importe de ese pago: el primero puede ser más alto que los demás."""
    from src.services.payments.plazos import importe_de_pago

    return importe_de_pago(plan, numero)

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


def desde_efectivo(desde: Optional[date], primeros_avisos: list[str]) -> Optional[date]:
    """El día desde el que se cuentan los recordatorios: el primer intento de
    Stripe o, si el primer aviso salió más tarde, el día de ese aviso (el
    último que haya, por si es de otra cuota anterior). Función pura."""
    if desde is None:
        return None
    dias = []
    for f in primeros_avisos:
        try:
            dias.append(datetime.fromisoformat(str(f).replace("Z", "+00:00")).astimezone(timezone.utc).date())
        except (TypeError, ValueError):
            continue
    despues = [d for d in dias if d >= desde]
    return max([desde] + despues)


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
    # Un plan cerrado a mano (devolución, baja) no recibe nada más.
    planes = [p for p in planes if not (getattr(p, "cerrado", "") or "")]
    # Los días se cuentan desde que le llegó el primer aviso, no solo desde el
    # primer intento de Stripe: si el aviso salió tarde (la tarea estuvo
    # parada), el «Último aviso» no le llega el mismo día (04/12/2026).
    from src.services.payments.plazos import correos_de_cobro

    correos = await correos_de_cobro([p.email for p in planes], db_session)
    enviados = {2: 0, 3: 0}
    fallos = 0
    for plan in planes:
        imp = PA.leer_impago(plan.impago)
        email = (plan.email or "").strip().lower()
        if not imp["factura"] or not email or plan.sin_pausa or email in fuera:
            continue
        desde = desde_efectivo(
            PA._dia_nl(imp["desde"]) if imp["desde"] else None,
            [c["fecha"] for c in correos.get(email, []) if c.get("que") == "No hemos podido cobrar" and c.get("ok")],
        )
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
                "importe_cents": imp["cents"] or _lo_que_cuesta(plan, int(plan.cuotas_pagadas or 0) + 1),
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


# ── a mano, desde Pagos a plazos (04/12/2026) ──────────────────────────────
# Pedido del usuario: «quiero poder enviar correo yo a mano también para los
# que no pagaron… el correo día 1 de fallo con el pago si no se le envió
# ninguno antes». Los tres correos de siempre, cuando lo decida el equipo:
#   1 = «No hemos podido cobrar tu pago» (el del día del fallo)
#   2 = «Recordatorio» (el del día 3)
#   3 = «Último aviso» (el del día 7)
# Con `a_mi` se manda SOLO a quien lo pide (una prueba) y no se apunta nada.
# Mandado de verdad, se apunta como los automáticos (el 1 en `fallo_avisado`,
# el 2 y el 3 en `avisos_cobro`), así la tarea diaria no lo repite. Sale en
# «Correos de cobro» del plan porque `send_email` lo deja en `email_log`.

PASOS_A_MANO = (1, 2, 3)


def para_el_correo(plan: Any) -> dict:
    """Qué pagar y con qué enlace. Función pura.

    Primero la cuota que debe de la suscripción (su página de Stripe); si no,
    un enlace abierto de «Cobrar lo que falta»; si no hay ninguno, sin botón."""
    from src.services.payments import pausa as PA
    from src.services.payments.plazos import extras_abiertos

    imp = PA.leer_impago(getattr(plan, "impago", ""))
    numero = int(getattr(plan, "cuotas_pagadas", 0) or 0) + 1
    extras = sorted(extras_abiertos(plan).values(), key=lambda v: str(v.get("at") or ""))
    # Un enlace suelto para el pago que toca gana: es el que ve el equipo en
    # la pantalla (04/12/2026: nunca dos enlaces para el mismo pago).
    for v in extras:
        n = [int(x) for x in (v.get("n") or []) if str(x).isdigit()]
        if v.get("url") and numero in n:
            return {"url": v["url"], "cents": int(v.get("c") or 0), "numero": n[0], "factura": imp["factura"]}
    if imp["factura"] and imp["url"]:
        return {"url": imp["url"], "cents": imp["cents"] or _lo_que_cuesta(plan, int(plan.cuotas_pagadas or 0) + 1), "numero": numero, "factura": imp["factura"]}
    for v in extras:
        if v.get("url"):
            n = [int(x) for x in (v.get("n") or []) if str(x).isdigit()]
            return {"url": v["url"], "cents": int(v.get("c") or 0), "numero": n[0] if n else numero, "factura": ""}
    return {"url": "", "cents": imp["cents"] or _lo_que_cuesta(plan, int(plan.cuotas_pagadas or 0) + 1), "numero": numero, "factura": imp["factura"]}


async def mandar_a_mano(plan_id: int, paso: int, db_session: AsyncSession, a_mi: str = "") -> dict:
    """Manda uno de los tres correos de cobro de un plan. Lanza HTTPException
    con el motivo si no se puede (sin correo, plan pagado, paso que no existe)."""
    from fastapi import HTTPException

    from src.db.plan_pagos import PlanPagos
    from src.services.email.utils import en_hilo
    from src.services.payments import pausa as PA
    from src.services.users.emails import send_plazo_fallido_alumno_email, send_recordatorio_cobro_email

    if paso not in PASOS_A_MANO:
        raise HTTPException(status_code=400, detail="Ese correo no existe")
    plan = await db_session.get(PlanPagos, plan_id)
    if plan is None:
        raise HTTPException(status_code=404, detail="Ese plan no existe")
    email = (plan.email or "").strip().lower()
    destino = (a_mi or "").strip().lower() or email
    if not destino:
        raise HTTPException(status_code=409, detail="Este plan no tiene correo")
    if not a_mi and int(plan.cuotas_pagadas or 0) >= int(plan.cuotas or 0):
        raise HTTPException(status_code=409, detail="Este plan ya está pagado entero: no se le manda nada")
    que = para_el_correo(plan)
    nombre = f"{plan.first_name} {plan.last_name}".strip()
    from src.services.panel.tandas import hoy_nl

    regla = await PA.regla(db_session)
    try:
        if paso == 1:
            await en_hilo(send_plazo_fallido_alumno_email, destino, {
                "dias_pausa": regla["dias"] if regla.get("activa") and not plan.sin_pausa else 0,
                "nombre": nombre,
                "numero": que["numero"],
                "cuotas": int(plan.cuotas or 0),
                "importe_cents": que["cents"],
                "reintento": "",
                "pagar_url": que["url"],
            })
        else:
            p = PA.pausa_del_plan(regla=regla, estado=plan.estado, impago=plan.impago, sin_pausa=False, hoy=hoy_nl())
            await en_hilo(send_recordatorio_cobro_email, destino, {
                "paso": paso,
                "nombre": nombre,
                "numero": que["numero"],
                "cuotas": int(plan.cuotas or 0),
                "importe_cents": que["cents"],
                "pagar_url": que["url"],
                "pausa_el": p.get("pausa_el") if regla.get("activa") and not plan.sin_pausa else "",
            })
    except Exception as e:  # noqa: BLE001
        logger.exception("No se pudo mandar a mano el correo de cobro %s del plan %s", paso, plan_id)
        raise HTTPException(status_code=502, detail=f"No se ha podido mandar el correo: {e}") from e
    if not a_mi and que["factura"]:
        if paso == 1:
            plan.fallo_avisado = que["factura"]
        else:
            imp = PA.leer_impago(plan.impago)
            if imp["factura"] == que["factura"]:
                ya = leer_avisos(plan.avisos_cobro, que["factura"])
                plan.avisos_cobro = con_aviso(que["factura"], ya + [paso])
        plan.updated_at = datetime.now(timezone.utc).isoformat()
        db_session.add(plan)
        await db_session.commit()
    return {"a": destino, "con_boton": bool(que["url"]), "prueba": bool(a_mi)}
