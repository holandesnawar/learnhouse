"""Financiar por Mollie (24/12/2026), con un Mollie de mentira."""

from unittest.mock import AsyncMock, patch

import pytest
from fastapi import HTTPException
from sqlmodel import select

from src.db.enrollment import Enrollment
from src.db.reservas import ReservaPago, ReservaPlaza
from src.services.payments import enlace as E
from src.services.payments import payments as P
from src.services.payments import reservas as R
from src.services.payments import mollie as V

CASA = {"nombre": "Ana", "apellidos": "Ruiz", "calle": "Voorstraat 12", "cp": "1234ab", "ciudad": "Utrecht", "pais": "NL"}


# ── puro ───────────────────────────────────────────────────────────────────


def test_direccion():
    d = V.limpiar_direccion(CASA)
    assert d["postalCode"] == "1234 AB" and d["streetAndNumber"] == "Voorstraat 12" and d["country"] == "NL"
    for mal in ({"calle": "Voorstraat"}, {"cp": "1234"}, {"pais": "US"}, {"apellidos": " "}, {"ciudad": ""}):
        with pytest.raises(ValueError):
            V.limpiar_direccion({**CASA, **mal})


def test_lo_que_se_le_manda_a_mollie():
    c = V.cuerpo_del_pago(
        metodo="riverty", importe_cents=59700, moneda="eur", direccion=V.limpiar_direccion(CASA), email="a@x.com",
        telefono="06 12 34", metadatos={}, vuelta="https://v", aviso="https://a",
    )
    assert c["method"] == "riverty" and c["captureMode"] == "manual"
    assert c["amount"] == c["lines"][0]["totalAmount"] == {"currency": "EUR", "value": "597.00"}
    # Un teléfono sin prefijo haría que Mollie rechazara el pago entero.
    assert "phone" not in c["billingAddress"] and c["billingAddress"]["email"] == "a@x.com"
    assert V.a_cents({"value": "597.00"}) == 59700 and V.a_cents(None) == 0


def test_in3_no_lleva_cobro_a_mano():
    c = V.cuerpo_del_pago(
        metodo="in3", importe_cents=43500, moneda="eur", direccion=V.limpiar_direccion(CASA), email="a@x.com",
        telefono="", metadatos={}, vuelta="https://v", aviso="https://a",
    )
    assert c["method"] == "in3" and "captureMode" not in c and c["amount"]["value"] == "435.00"


def _lista(*ids, **extra):
    return {"_embedded": {"methods": [
        {"id": i, "status": "activated", "minimumAmount": {"value": "50.00"}, "maximumAmount": {"value": "2500.00"}, **extra} for i in ids
    ]}}


def test_solo_las_financiaciones_y_en_su_orden():
    m = V.leer_metodos(_lista("ideal", "riverty", "billie", "in3"))
    assert [x["id"] for x in m] == ["in3", "riverty"] and m[0]["min_cents"] == 5000 and m[0]["max_cents"] == 250_000
    assert V.leer_metodos(_lista("in3", status="rejected")) == [] == V.leer_metodos({})
    assert V.cabe(m[0], 5000) and not V.cabe(m[0], 4999) and not V.cabe(m[0], 250_001)


def test_con_clave_de_pruebas_solo_administradores(monkeypatch):
    monkeypatch.delenv("LEARNHOUSE_MOLLIE_API_KEY", raising=False)
    assert not V.disponible(True)
    monkeypatch.setenv("LEARNHOUSE_MOLLIE_API_KEY", "test_x")
    assert V.disponible(True) and not V.disponible(False)
    monkeypatch.setenv("LEARNHOUSE_MOLLIE_API_KEY", "live_x")
    assert V.disponible(False)


# ── el recorrido ───────────────────────────────────────────────────────────


class Mollie:
    """Contesta como Mollie. `estado` = lo que dirá del pago."""

    def __init__(self):
        self.estado, self.llamadas, self.pago = "open", [], None
        self.activos = ("riverty", "in3")

    async def __call__(self, metodo, ruta, cuerpo=None, idem=""):
        self.llamadas.append((metodo, ruta))
        if ruta.startswith("/methods"):
            return _lista(*self.activos)
        if ruta == "/payments":
            self.pago = cuerpo
            return {"id": "tr_abc123", "status": "open", "_links": {"checkout": {"href": "https://mollie.test/pagar"}}}
        if ruta.endswith("/captures"):
            self.estado = "paid"
            return {"id": "cpt_1"}
        if ruta.endswith("/release-authorization"):
            self.estado = "canceled"
            return {}
        return {"id": "tr_abc123", "status": self.estado, "amount": {"value": "597.00"}, "isCancelable": False}

    def cobros(self):
        return sum(1 for _, r in self.llamadas if r.endswith("/captures"))


@pytest.fixture
def mollie(monkeypatch):
    m = Mollie()
    V._CACHE.clear()
    monkeypatch.setenv("LEARNHOUSE_MOLLIE_API_KEY", "live_x")
    monkeypatch.setattr(V, "_mollie", m)
    monkeypatch.setattr(P, "_academy_url", lambda: "https://escuela.test")

    async def cliente(reserva, _direccion):
        reserva.stripe_customer_id = "cus_1"

    monkeypatch.setattr(V, "_cliente_para_la_factura", cliente)
    m.facturas = []
    monkeypatch.setattr(P, "_create_post_hoc_invoice", lambda *a: m.facturas.append(a) or {"ok": True, "numero": "NAWAR-0001"})
    m.altas = AsyncMock(return_value={"atendida_ahora": True})
    monkeypatch.setattr(P, "_provision_after_payment", m.altas)
    return m


async def _hasta_mollie(db, metodo="riverty", cents=59700):
    a = await R.crear_enlace(
        email="ana@x.com", first_name="Ana", last_name="Ruiz", phone="", importe_cents=cents, total_cents=cents,
        autor="Rida", es_admin=False, db_session=db, metodo="mollie",
    )
    token = a["url"].rsplit("/", 1)[1]
    pagina = await R.abrir_pago(token, db)
    assert "/auth/matricula-formacion-nawar-a0-a1?financiar=" in pagina and f"amt={cents}" in pagina
    return token, await V.crear_pago(token, {**CASA, "metodo": metodo}, db)


@pytest.mark.asyncio
async def test_aprobado_se_cobra_y_da_el_alta_una_sola_vez(db, org, mollie):
    token, ir_a = await _hasta_mollie(db)
    assert ir_a == "https://mollie.test/pagar"
    assert mollie.pago["webhookUrl"] == "https://escuela.test/api/v1/payments/mollie/aviso"
    # Aún no ha hecho nada: ni alumno ni venta.
    assert await V.procesar("tr_abc123", db) == "esperando"
    assert (await db.execute(select(Enrollment))).scalars().all() == []
    mollie.estado = "authorized"
    assert await V.procesar("tr_abc123", db) == "pagado"
    # El aviso repetido, la vuelta y la tarea diaria no repiten nada.
    assert await V.procesar("tr_abc123", db) == "pagado"
    vuelta = mollie.pago["redirectUrl"].rsplit("/", 1)[1]
    assert await V.vuelta(vuelta, db) == "https://escuela.test/auth/bienvenido"
    assert await V.repasar(db) == {"mirados": 0}
    assert mollie.cobros() == 1 and len(mollie.facturas) == 1 and mollie.facturas[0][:2] == ("cus_1", 59700)
    m = (await db.execute(select(Enrollment))).scalars().all()
    assert len(m) == 1 and m[0].status == "paid" and m[0].amount_cents == 59700
    p = (await db.execute(select(ReservaPago).execution_options(populate_existing=True))).scalars().one()
    assert p.estado == "pagado" and p.factura == "NAWAR-0001"


@pytest.mark.asyncio
async def test_no_aprobado_vuelve_a_la_pagina_con_otra_forma_de_pagar(db, org, mollie):
    token, _ = await _hasta_mollie(db)
    mollie.estado = "failed"
    url = await V.vuelta(mollie.pago["redirectUrl"].rsplit("/", 1)[1], db)
    assert "&fallo=fallido&met=riverty" in url and "&otro=" in url and mollie.cobros() == 0
    otro = url.split("&otro=")[1].split("&")[0]
    assert "m" not in E.verificar(otro, V._secreto()) and E.verificar(token, V._secreto())["m"] == "mollie"
    p = (await db.execute(select(ReservaPago).execution_options(populate_existing=True))).scalars().one()
    assert p.estado == "caducado"


@pytest.mark.asyncio
async def test_si_ya_pago_por_otro_lado_no_se_le_cobra(db, org, mollie):
    await _hasta_mollie(db)
    r = (await db.execute(select(ReservaPlaza))).scalars().one()
    r.estado = "completada"
    db.add(r)
    await db.commit()
    mollie.estado = "authorized"
    assert await V.procesar("tr_abc123", db) == "fallido"
    assert mollie.cobros() == 0 and any(x.endswith("/release-authorization") for _, x in mollie.llamadas)
    assert mollie.altas.await_count == 0


@pytest.mark.asyncio
async def test_un_aviso_inventado_no_hace_nada(db, org, mollie):
    for malo in ("", "tr_noexiste", "../../x", "cs_live_1"):
        assert await V.procesar(malo, db) == "desconocido"
    assert mollie.llamadas == []


@pytest.mark.asyncio
async def test_mollie_rechaza_la_direccion(db, org, mollie):
    async def rechaza(*a, **k):
        raise V.FalloMollie(422, "The billing address is invalid", "billingAddress.postalCode")

    a = await R.crear_enlace(
        email="ana@x.com", first_name="Ana", last_name="Ruiz", phone="", importe_cents=59700, total_cents=59700,
        autor="Rida", es_admin=True, db_session=db, metodo="riverty",
    )
    with patch.object(V, "_mollie", rechaza), pytest.raises(HTTPException) as e:
        await V.crear_pago(a["url"].rsplit("/", 1)[1], CASA, db)
    assert e.value.status_code == 400 and "dirección" in e.value.detail


@pytest.mark.asyncio
async def test_sin_clave_el_boton_no_crea_nada(db, org, monkeypatch):
    monkeypatch.delenv("LEARNHOUSE_MOLLIE_API_KEY", raising=False)
    with pytest.raises(HTTPException):
        await R.crear_enlace(
            email="ana@x.com", first_name="Ana", last_name="", phone="", importe_cents=59700, total_cents=59700,
            autor="Rida", es_admin=True, db_session=db, metodo="riverty",
        )


@pytest.mark.asyncio
async def test_un_pago_de_prueba_no_emite_factura(db, org, mollie, monkeypatch):
    monkeypatch.setenv("LEARNHOUSE_MOLLIE_API_KEY", "test_x")
    a = await R.crear_enlace(
        email="ana@x.com", first_name="Ana", last_name="Ruiz", phone="", importe_cents=59700, total_cents=59700,
        autor="Rida", es_admin=True, db_session=db, metodo="riverty",
    )
    await V.crear_pago(a["url"].rsplit("/", 1)[1], CASA, db)
    mollie.estado = "authorized"
    assert await V.procesar("tr_abc123", db) == "pagado"
    assert mollie.facturas == [] and mollie.altas.await_count == 1


@pytest.mark.asyncio
async def test_si_lo_cancela_no_se_dice_que_riverty_lo_rechazo(db, org, mollie):
    await _hasta_mollie(db)
    mollie.estado = "canceled"
    url = await V.vuelta(mollie.pago["redirectUrl"].rsplit("/", 1)[1], db)
    assert "&fallo=cancelado" in url and mollie.cobros() == 0


@pytest.mark.asyncio
async def test_in3_se_cobra_solo_y_da_el_alta(db, org, mollie):
    await _hasta_mollie(db, "in3")
    mollie.estado = "paid"
    assert await V.procesar("tr_abc123", db) == "pagado"
    assert mollie.cobros() == 0 and mollie.altas.await_count == 1 and len(mollie.facturas) == 1


@pytest.mark.asyncio
async def test_lo_que_se_ofrece_sale_de_mollie(db, org, mollie):
    token, _ = await _hasta_mollie(db)
    m = await V.metodos_del_enlace(token, "NL", db)
    assert [x["id"] for x in m] == ["in3", "riverty"]
    ruta = [r for _, r in mollie.llamadas if r.startswith("/methods?")][-1]
    assert "value%5D=597.00" in ruta and "billingCountry=NL" in ruta
    assert await V.metodos_del_enlace(token, "US", db) == []


@pytest.mark.asyncio
async def test_un_metodo_que_no_existe_no_crea_nada(db, org, mollie):
    with pytest.raises(HTTPException):
        await _hasta_mollie(db, "ideal")
    assert mollie.pago is None


@pytest.mark.asyncio
async def test_importe_a_elegir_y_el_ultimo_precio_manda(db, org, mollie):
    await _hasta_mollie(db)
    # Aún no ha pagado nada: el precio nuevo sustituye al de antes, y al
    # pagarlo entra (si no, le quedarían 162 € por pagar).
    await _hasta_mollie(db, cents=43500)
    assert mollie.pago["amount"]["value"] == "435.00"
    r = (await db.execute(select(ReservaPlaza).execution_options(populate_existing=True))).scalars().one()
    assert r.total_cents == 43500
    # Fuera de lo que admite Mollie, no se crea el enlace. Un closer, 100 € o más.
    for cents in (400, 300_000, 9900):
        with pytest.raises(HTTPException):
            await _hasta_mollie(db, cents=cents)


@pytest.mark.asyncio
async def test_con_una_senal_pagada_se_financia_todo_lo_que_falta(db, org, mollie):
    await _hasta_mollie(db)
    r = (await db.execute(select(ReservaPlaza))).scalars().one()
    r.pagado_cents = 5000
    db.add(r)
    await db.commit()
    with pytest.raises(HTTPException) as e:
        await _hasta_mollie(db, cents=30000)
    assert "547,00" in e.value.detail
    await _hasta_mollie(db, cents=54700)
