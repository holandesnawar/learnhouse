"""Decirle a Meta quién ha comprado (29/12/2026): solo con permiso, solo huellas y
una vez por venta."""

import hashlib
from datetime import datetime, timedelta, timezone

import pytest
from sqlmodel import select

from src.db.enrollment import Enrollment
from src.db.meta_compra import MetaCompra, MetaPermiso
from src.db.metric_exclusion import MetricExclusion
from src.db.plan_pagos import PlanPagos
from src.services.stats import meta_compras as M

AHORA = datetime(2026, 12, 29, 12, 0, tzinfo=timezone.utc)
SI = {"publicidad": "si", "fbc": "fb.1.1766000000000.IwAR0abc-_1", "fbp": "fb.1.1766000000000.123456", "agente": "Mozilla/5.0"}


def _sha(t):
    return hashlib.sha256(t.encode()).hexdigest()


def test_huellas_como_en_la_web():
    h = M.huellas(" Ana@X.com ", "+31 6 1234-5678", "  Ána  María. ")
    assert h == {"em": [_sha("ana@x.com")], "ph": [_sha("31612345678")], "fn": [_sha("ána maría")]}
    assert M.huellas("no-es-un-correo", "0012", "") == {}


def test_el_permiso_se_limpia():
    assert M.limpiar_permiso({}) is None and M.limpiar_permiso({"publicidad": ""}) is None and M.limpiar_permiso("si") is None
    assert M.limpiar_permiso({"publicidad": "no"})["acepta"] is False
    raro = M.limpiar_permiso({"publicidad": "si", "fbc": "<script>", "fbp": "x", "agente": "a" * 900})
    assert raro["fbc"] == "" and raro["fbp"] == "" and len(raro["agente"]) == 500


@pytest.fixture
def meta(monkeypatch):
    monkeypatch.setenv("LEARNHOUSE_META_CAPI_TOKEN", "x")
    monkeypatch.delenv("LEARNHOUSE_META_CAPI_TEST", raising=False)
    monkeypatch.delenv("LEARNHOUSE_FORMACION_DESDE", raising=False)
    mandado, respuesta = [], {"motivo": ""}

    async def _mandar(datos):
        mandado.append(datos)
        return respuesta["motivo"]

    monkeypatch.setattr(M, "_mandar", _mandar)
    return mandado, respuesta


def _venta(email, dias=0, **mas):
    return Enrollment(email=email, first_name="Ana", last_name="G", phone="+31612345678", status="paid", amount_cents=79700, currency="eur", paid_at=(AHORA - timedelta(days=dias)).isoformat(), **mas)


async def test_solo_con_permiso_y_una_vez(db, meta):
    mandado, _ = meta
    await M.guardar_permiso("Ana@x.com", SI, db)
    db.add_all([_venta("ana@x.com"), _venta("sin@x.com"), _venta("vieja@x.com", dias=9), _venta("prueba@x.com")])
    db.add(MetricExclusion(email="prueba@x.com"))
    await db.commit()
    await M.guardar_permiso("vieja@x.com", SI, db)
    await M.guardar_permiso("prueba@x.com", SI, db)

    assert await M.repasar(db, AHORA) == {"configurado": True, "enviadas": 1, "sin_permiso": 1, "fallos": 0}
    e = mandado[0]["data"][0]
    assert e["event_name"] == "Purchase" and e["event_id"].startswith("compra-")
    assert e["custom_data"]["value"] == 797.0 and e["custom_data"]["currency"] == "EUR"
    assert e["user_data"]["fbc"] == SI["fbc"] and e["user_data"]["em"] == [_sha("ana@x.com")]
    assert "ana@x.com" not in str(mandado) and "31612345678" not in str(mandado)
    assert "test_event_code" not in mandado[0]

    assert (await M.repasar(db, AHORA))["enviadas"] == 0 and len(mandado) == 1


async def test_a_plazos_va_lo_vendido(db, meta):
    mandado, _ = meta
    v = _venta("ana@x.com")
    v.amount_cents = 30000
    db.add(v)
    await db.commit()
    db.add(PlanPagos(email="ana@x.com", enrollment_id=v.id, cuotas=3, cuotas_pagadas=1, total_cents=79700, estado="activo"))
    await db.commit()
    await M.guardar_permiso("ana@x.com", SI, db)
    await M.repasar(db, AHORA)
    assert mandado[0]["data"][0]["custom_data"]["value"] == 797.0


async def test_si_meta_falla_se_reintenta_y_se_cansa(db, meta):
    mandado, respuesta = meta
    db.add(_venta("ana@x.com"))
    await db.commit()
    await M.guardar_permiso("ana@x.com", SI, db)
    respuesta["motivo"] = "Invalid OAuth access token"
    for _ in range(M.MAX_INTENTOS + 2):
        await M.repasar(db, AHORA)
    assert len(mandado) == M.MAX_INTENTOS
    e = await M.estado(db, "2026-12-01", "2026-12-31")
    assert e["avisadas"] == 0 and "OAuth" in e["error"]


async def test_decir_que_no_lo_borra_y_caduca(db, meta):
    await M.guardar_permiso("ana@x.com", SI, db)
    # Sin cookies de Meta en el paso siguiente, el clic del anuncio se conserva.
    await M.guardar_permiso("ana@x.com", {"publicidad": "si", "agente": "Otro"}, db)
    p = (await db.execute(select(MetaPermiso))).scalars().one()
    assert p.fbc == SI["fbc"] and p.agente == "Otro"
    # No haber elegido todavía en otro aparato no lo toca.
    await M.guardar_permiso("ana@x.com", {"publicidad": ""}, db)
    assert (await db.execute(select(MetaPermiso))).scalars().first()
    await M.guardar_permiso("ana@x.com", {"publicidad": "no"}, db)
    assert (await db.execute(select(MetaPermiso))).scalars().first() is None

    db.add(MetaPermiso(email="z@x.com", agente="m", at="2026-01-01T00:00:00+00:00"))
    await db.commit()
    await M.repasar(db, AHORA)
    assert (await db.execute(select(MetaPermiso))).scalars().first() is None


async def test_sin_clave_no_hace_nada(db, monkeypatch):
    monkeypatch.delenv("LEARNHOUSE_META_CAPI_TOKEN", raising=False)
    db.add(_venta("ana@x.com"))
    await db.commit()
    assert await M.repasar(db, AHORA) == {"configurado": False}
    M.avisar_sin_esperar()
    assert (await db.execute(select(MetaCompra))).scalars().first() is None


async def test_llega_con_el_evento_de_la_web(db, monkeypatch):
    from types import SimpleNamespace

    from src.db.contact_event import ContactEventCreate
    from src.routers.contactos import api_evento

    monkeypatch.delenv("LEARNHOUSE_WEB_TOKEN", raising=False)
    r = await api_evento(SimpleNamespace(headers={}), ContactEventCreate(email="ana@x.com", kind="admision", permiso=SI), db)
    assert r["ok"]
    assert (await db.execute(select(MetaPermiso))).scalars().one().email == "ana@x.com"
