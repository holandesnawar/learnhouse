"""El pago adelantado de quien ya pagó una señal (30/12/2026): entra hoy, guarda su
tarjeta sin pagar nada y el resto se cobra solo cada mes."""

import json
from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import patch

import pytest
from fastapi import HTTPException
from sqlmodel import select

from src.db.enrollment import Enrollment
from src.db.plan_pagos import PlanPagos
from src.db.reservas import ReservaPago, ReservaPlaza
from src.services.payments import pago_adelantado as A
from src.services.payments import payments as P
from src.services.payments import plazos as Z
from src.services.payments import reservas as R
from src.tests.services.test_plazos import StripeFalso, _con_stripe, _Varios


def _t(*a):
    return int(datetime(*a, tzinfo=timezone.utc).timestamp())


def test_el_primer_cobro_es_un_mes_despues_de_lo_que_pago():
    assert A.primer_cobro("2026-12-30T21:00:00+00:00", _t(2026, 12, 30, 22)) == "2027-01-30T21:00:00+00:00"
    # Un mes corto: su último día.
    assert A.primer_cobro("2027-01-31T10:00:00+00:00", _t(2027, 1, 31, 11)) == "2027-02-28T10:00:00+00:00"
    # Pagó hace casi un mes (o más): un mes desde hoy, no pasado mañana.
    assert A.primer_cobro("2026-12-01T10:00:00+00:00", _t(2026, 12, 30, 12)) == "2027-01-30T12:00:00+00:00"


def test_una_factura_de_la_suscripcion_no_se_confunde_con_el_adelanto():
    # La primera de la suscripción es el pago 2: si el 2 se pagó con un enlace suelto, sobra ella.
    facturas = [{"id": "in_1", "status": "open", "amount_due": 16567, "created": 1}]
    assert Z.facturas_repetidas(facturas, {"reserva:1": {}, "in_x#2": {}}, {}, 1) == (["in_1"], [])
    assert Z.facturas_repetidas(facturas, {"reserva:1": {}, "in_x#2": {}}, {}) == ([], [])


async def _con_senal(db, pagado=30000, total=79700, cuando="2026-12-30T21:00:00+00:00"):
    r = ReservaPlaza(
        email="nueva@x.com", first_name="Nueva", last_name="Alumna", phone="+31 6 1", total_cents=total,
        pagado_cents=pagado, estado="abierta", stripe_customer_id="cus_9", created_at=cuando, updated_at=cuando,
    )
    db.add(r)
    await db.commit()
    await db.refresh(r)
    db.add(ReservaPago(reserva_id=r.id, tipo="senal", importe_cents=pagado, estado="pagado", created_at=cuando, paid_at=cuando))
    db.add(ReservaPago(reserva_id=r.id, tipo="resto", importe_cents=total - pagado, estado="pendiente", stripe_session_id="cs_vieja", created_at=cuando))
    await db.commit()
    return int(r.id)


class _Stripe(StripeFalso):
    def __init__(self, falla=None):
        super().__init__()
        self.caducadas, self.canceladas, self.guardada = [], [], None
        crear = self.checkout.Session.create

        def crear_sesion(**kw):
            if falla and falla(kw):
                raise RuntimeError("Stripe no lo admite")
            return crear(**kw)

        self.checkout = SimpleNamespace(
            Session=SimpleNamespace(create=crear_sesion, expire=self.caducadas.append, retrieve=lambda sid: self.guardada or {"status": "open"})
        )
        self.Subscription.cancel = self.canceladas.append


def _entorno(falso, correos):
    return _con_stripe(falso) + [patch.object(P, "send_payment_welcome_email", lambda **kw: correos.append(kw["email"]))]


async def _financiar(db, falso, correos, meses=3, es_admin=False, **kw):
    rid = await _con_senal(db, **kw)
    with _Varios(_entorno(falso, correos)):
        with patch.object(A, "primer_cobro", lambda c, a=None: "2027-01-30T21:00:00+00:00"), patch.object(
            P, "_store_reset_code", lambda *a, **k: "codigo"
        ):
            return rid, await A.financiar(rid, meses, "Diego", es_admin, db)


@pytest.mark.asyncio
async def test_financiar_da_acceso_y_deja_el_plan_esperando_su_tarjeta(db, org):
    falso, correos = _Stripe(), []
    rid, r = await _financiar(db, falso, correos)
    assert r["correo"] and correos == ["nueva@x.com"]
    assert r["plan"]["sin_tarjeta"] and r["plan"]["partes"] == [30000, 16567, 16567, 16566]
    assert (r["plan"]["cuotas_pagadas"], r["plan"]["pagado_cents"], r["plan"]["pendiente_cents"]) == (1, 30000, 49700)
    assert "/payments/resto/" in r["url"] and r["reserva"]["estado"] == "financiada"
    # El enlace viejo por los 497 € ya no se puede pagar además de los plazos.
    assert falso.caducadas == ["cs_vieja"]
    m = (await db.execute(select(Enrollment))).scalars().one()
    assert (m.status, m.amount_cents, m.paid_at[:10]) == ("paid", 30000, "2026-12-30")
    # Otra vez no hace nada, ni el correo se repite.
    with pytest.raises(HTTPException) as e:
        await A.financiar(rid, 3, "Diego", True, db)
    assert e.value.status_code == 409 and len(correos) == 1


@pytest.mark.asyncio
async def test_los_limites(db, org):
    rid = await _con_senal(db, pagado=5000)
    for meses, admin in ((3, False), (0, True), (6, True)):
        with pytest.raises(HTTPException) as e:
            await A.financiar(rid, meses, "X", admin, db)
        assert e.value.status_code == 400
    # El pago adelantado es de 400 €: con 300 € de señal, un closer cobra antes los 100 € que
    # faltan (las señales de antes del 31/12 valen como estaban).
    rid = await _con_senal(db, cuando="2027-01-05T10:00:00+00:00")
    with pytest.raises(HTTPException) as e:
        await A.financiar(rid, 3, "X", False, db)
    assert "siempre de 400 €. Cóbrale antes 100 € más" in e.value.detail
    assert (await db.execute(select(PlanPagos))).scalars().first() is None


async def _abrir(db, falso, url):
    with _Varios(_con_stripe(falso)):
        return await A.abrir(url.rsplit("/", 1)[1], db)


@pytest.mark.asyncio
async def test_abre_el_enlace_no_paga_hoy_y_stripe_corta_al_ultimo(db, org):
    falso, correos = _Stripe(), []
    _, r = await _financiar(db, falso, correos)
    pagina = await _abrir(db, falso, r["url"])
    sesion, ancla = falso.sesiones[-1], _t(2027, 1, 30, 21)
    assert sesion["mode"] == "subscription" and sesion["line_items"] == [{"price": "price_16567", "quantity": 1}]
    assert sesion["subscription_data"]["billing_cycle_anchor"] == ancla and sesion["subscription_data"]["proration_behavior"] == "none"
    assert "30 de enero de 2027" in sesion["custom_text"]["submit"]["message"]
    assert "resto=3" in pagina and "prev=30000" in pagina and "tot=79700" in pagina

    # Guarda su tarjeta: la sesión acaba sin cobrar.
    falso.suscripcion.update(billing_cycle_anchor=ancla, items={"data": [{"current_period_end": ancla}]})
    obj = {
        "id": "cs_plazos", "mode": "subscription", "payment_status": "no_payment_required", "amount_total": 0,
        "subscription": "sub_1", "customer": "cus_9", "metadata": sesion["metadata"],
    }
    with _Varios(_entorno(falso, correos)):
        await P._handle_checkout_session(obj, db)
        await P._handle_checkout_session(obj, db)  # el mismo aviso dos veces
        otra = await P._handle_checkout_session({**obj, "subscription": "sub_2"}, db)
    assert falso.canceladas == ["sub_2"] and "cancela" in otra["detail"]
    plan = (await db.execute(select(PlanPagos))).scalars().one()
    assert (plan.stripe_subscription_id, plan.sub_desde, plan.cuotas_pagadas, plan.pagado_cents) == ("sub_1", 1, 1, 30000)
    assert not Z.sin_tarjeta(plan) and len(correos) == 1
    # Dos meses a 165,67 y uno a 165,66, contados desde el primer cobro, y se acaba.
    assert len(falso.calendarios) == 1 and falso.calendarios[0]["end_behavior"] == "cancel"
    a, b = falso.calendarios[0]["phases"]
    assert (a["start_date"], a["end_date"]) == (1792108800, _t(2027, 3, 30, 21))
    assert b["end_date"] == _t(2027, 4, 30, 21) and b["items"] == [{"price": "price_16566", "quantity": 1}]

    # Los tres cobros del resto lo completan.
    with _Varios(_con_stripe(falso)):
        for i, c in enumerate((16567, 16567, 16566), 1):
            await Z.atender_factura({"id": f"in_{i}", "subscription": "sub_1", "amount_paid": c, "status": "paid"}, True, db)
    await db.refresh(plan)
    assert (plan.estado, plan.pagado_cents, plan.cuotas_pagadas) == ("completado", 79700, 4)
    # Ya guardada, el enlace no abre otra caja.
    with pytest.raises(HTTPException) as e:
        await _abrir(db, falso, r["url"])
    assert e.value.status_code == 409


@pytest.mark.asyncio
async def test_si_stripe_no_admite_algo_se_prueba_de_otra_forma(db, org):
    falso = _Stripe(falla=lambda kw: "billing_cycle_anchor" in kw["subscription_data"] or "ideal" in kw["payment_method_types"])
    _, r = await _financiar(db, falso, [])
    await _abrir(db, falso, r["url"])
    s = falso.sesiones[-1]
    assert s["payment_method_types"] == ["card"] and s["subscription_data"]["trial_end"] == _t(2027, 1, 30, 21)


@pytest.mark.asyncio
async def test_si_se_pierde_el_aviso_lo_ve_la_comprobacion(db, org):
    falso = _Stripe()
    _, r = await _financiar(db, falso, [])
    plan = (await db.execute(select(PlanPagos))).scalars().one()
    with _Varios(_con_stripe(falso)):
        # Sin abrir nada: comprobar no falla ni toca Stripe.
        assert (await Z.comprobar_ahora(plan.id, db))["sin_tarjeta"]
    await _abrir(db, falso, r["url"])
    ancla = _t(2027, 1, 30, 21)
    falso.suscripcion.update(billing_cycle_anchor=ancla, items={"data": [{"current_period_end": ancla}]})
    falso.guardada = {"id": "cs_plazos", "status": "complete", "subscription": "sub_1", "payment_status": "no_payment_required",
                      "amount_total": 0, "metadata": falso.sesiones[-1]["metadata"]}
    with _Varios(_con_stripe(falso)):
        d = await Z.comprobar_ahora(plan.id, db)
    assert not d["sin_tarjeta"] and d["estado"] == "activo" and d["proximo_cobro"].startswith("2027-01-30")


@pytest.mark.asyncio
async def test_si_la_fecha_ya_paso_el_primero_se_cobra_al_guardarla(db, org):
    falso = _Stripe()
    _, r = await _financiar(db, falso, [])
    plan = (await db.execute(select(PlanPagos))).scalars().one()
    plan.proximo_cobro = "2020-01-01T00:00:00+00:00"
    db.add(plan)
    await db.commit()
    await _abrir(db, falso, r["url"])
    s = falso.sesiones[-1]
    assert "billing_cycle_anchor" not in s["subscription_data"] and "custom_text" not in s
    with _Varios(_con_stripe(falso)):
        await A.enlazar({"subscription": "sub_1", "invoice": "in_1", "amount_total": 16567, "payment_status": "paid", "metadata": s["metadata"]}, db)
    await db.refresh(plan)
    assert (plan.cuotas_pagadas, plan.pagado_cents) == (2, 46567)


@pytest.mark.asyncio
async def test_si_paga_un_mes_por_otro_sitio_el_enlace_es_por_lo_que_queda(db, org):
    falso = _Stripe()
    _, r = await _financiar(db, falso, [])
    plan = (await db.execute(select(PlanPagos))).scalars().one()
    d = await Z.apuntar_pago_fuera(plan.id, "Tikkie", "Rida", db)
    assert d["cuotas_pagadas"] == 2 and d["sin_tarjeta"] and d["proximo_cobro"].startswith("2027-02-28")
    pagina = await _abrir(db, falso, r["url"])
    assert "resto=2" in pagina and falso.sesiones[-1]["metadata"]["hechos"] == "2"


@pytest.mark.asyncio
async def test_en_la_ficha_el_adelanto_sale_una_sola_vez(db, org):
    from src.services.panel.cliente import ficha_cliente

    await _financiar(db, _Stripe(), [])
    ficha = await ficha_cliente("nueva@x.com", 1, True, db)
    assert [(p["importe_cents"], p["producto"]) for p in ficha["pagos"]] == [(30000, "Pago adelantado")]
    assert ficha["venta"] == {"vendido_cents": 79700, "cobrado_cents": 30000, "por_cobrar_cents": 49700}
    assert json.dumps(ficha["plan_pagos"]["sin_tarjeta"]) == "true"
