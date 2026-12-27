"""«Habla con un asesor» (27/12/2026): la ventana de la web que solo pide nombre
y teléfono. Entra en Matrículas como una más, y sin correo ni se le escribe ni
se le cobra. Y la lista de espera de intermedio, a «Más adelante»."""

from datetime import datetime, timedelta, timezone

import pytest
from fastapi import HTTPException
from sqlmodel import select

from src.db.contact_event import ContactEvent, ContactEventCreate
from src.db.contact_seguimiento import ContactNota
from src.services.contactos import asesor as A
from src.services.contactos.contactos import _todos_los_eventos, fusionar_contactos, registrar_evento
from src.services.panel import pipeline

TEL = "+31 6 12345678"
PROV = "tel-31612345678@sin-correo.holandesnawar.com"


async def _tablero(db) -> dict:
    fichas = fusionar_contactos(await _todos_los_eventos(db), set())
    return {t["id"]: t for t in (await pipeline.tablero(fichas, db))["tarjetas"]}


async def test_entra_en_nuevo_y_lo_que_busca_va_en_la_misma_linea(db):
    await A.dejar_datos({"nombre": " Ana  López ", "telefono": TEL, "recorrido": ["home"]}, db)
    await A.dejar_datos({"nombre": "Ana López", "telefono": "+31612345678", "busca": "Trabajar en Países Bajos"}, db)
    filas = (await db.execute(select(ContactEvent))).scalars().all()
    assert len(filas) == 1 and filas[0].email == PROV
    t = (await _tablero(db))[PROV]
    assert (t["etapa"], t["mesa"], t["nombre"], t["telefono"]) == ("nuevo", "leads", "Ana López", "+31612345678")
    assert t["que_hizo"] == "Pidió hablar con un asesor. Busca: «Trabajar en Países Bajos»"
    assert not t.get("suelta")


async def test_si_ya_le_conocemos_va_a_su_ficha(db):
    db.add(ContactEvent(email="ana@x.com", kind="guia-bases", first_name="Ana", phone="06 12345678", created_at="2026-10-01T10:00:00+00:00"))
    db.add(ContactEvent(email="otro@x.com", kind="guia-bases", phone="+32412345678", created_at="2026-10-02T10:00:00+00:00"))
    await db.commit()
    await A.dejar_datos({"nombre": "Ana", "telefono": TEL}, db)
    tablero = await _tablero(db)
    assert set(tablero) == {"ana@x.com"}
    assert tablero["ana@x.com"]["etapa"] == "nuevo" or tablero["ana@x.com"]["etapa"] == "llamar"


async def test_sin_nombre_o_sin_telefono_no_entra(db):
    for datos in ({"nombre": "Ana", "telefono": "123"}, {"nombre": " ", "telefono": TEL}, {}):
        with pytest.raises(ValueError):
            await A.dejar_datos(datos, db)


async def test_descartada_que_vuelve_a_pedirlo_sale_otra_vez(db):
    await A.dejar_datos({"nombre": "Ana", "telefono": TEL}, db)
    assert (await pipeline.mover(PROV, "descartado", None, None, "Belén", db))["ok"]
    assert (await _tablero(db))[PROV]["etapa"] == "descartado"
    db.add(ContactEvent(email=PROV, kind="asesor", phone=TEL, created_at=(datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()))
    await db.commit()
    assert (await _tablero(db))[PROV]["etapa"] == "nuevo"


async def test_poner_su_correo_pasa_todo_lo_suyo(db):
    await A.dejar_datos({"nombre": "Ana", "telefono": TEL}, db)
    db.add(ContactNota(email=PROV, texto="Quiere empezar ya", autor="Belén", created_at="2026-12-27T10:00:00+00:00"))
    await pipeline.mover(PROV, "seguimiento", None, None, "Belén", db)
    assert await A.poner_correo(PROV, " Ana@X.com ", "Belén", db) == "ana@x.com"
    t = await _tablero(db)
    assert set(t) == {"ana@x.com"} and t["ana@x.com"]["etapa"] == "seguimiento"
    assert (await db.execute(select(ContactNota.email))).scalars().all() == ["ana@x.com"]
    for antes, nuevo in (("ana@x.com", "b@x.com"), (PROV, "no-es-correo"), (PROV, PROV)):
        with pytest.raises(ValueError):
            await A.poner_correo(antes, nuevo, "Belén", db)


async def test_al_provisional_ni_correos_ni_pagos(monkeypatch):
    from src.services.email import utils

    monkeypatch.setattr(utils, "_send_email_resend", lambda *a, **k: pytest.fail("no se le escribe"))
    monkeypatch.setattr(utils, "_send_email_smtp", lambda *a, **k: pytest.fail("no se le escribe"))
    assert utils.send_email(PROV, "Hola", "<p>Hola</p>") == {"id": ""}
    with pytest.raises(HTTPException):
        A.exigir_correo_de_verdad(PROV)
    A.exigir_correo_de_verdad("ana@x.com")


async def test_la_lista_de_intermedio_va_a_mas_adelante(db):
    async def apuntar(email, kind, dias=0):
        db.add(ContactEvent(email=email, kind=kind, first_name="Ana", created_at=(datetime.now(timezone.utc) + timedelta(days=dias)).isoformat()))
        await db.commit()

    await registrar_evento(ContactEventCreate(email="ana@x.com", kind="lista-intermedio", first_name="Ana"), db)
    # Quien además pidió plaza sigue donde estaba, con el nivel que le interesa.
    await apuntar("eva@x.com", "solicitud")
    await apuntar("eva@x.com", "lista-intermedio")
    # Descartada que se apunta después.
    await apuntar("leo@x.com", "solicitud", -5)
    await pipeline.mover("leo@x.com", "descartado", None, None, "Belén", db)
    await apuntar("leo@x.com", "lista-intermedio", 1)
    t = await _tablero(db)
    assert (t["ana@x.com"]["etapa"], t["ana@x.com"]["mesa"], t["ana@x.com"]["nivel_interes"]) == ("mas-adelante", "leads", "a1-a2")
    assert t["ana@x.com"]["en_lista_intermedio"] and not t["ana@x.com"]["ha_vuelto"]
    assert (t["eva@x.com"]["etapa"], t["eva@x.com"]["nivel_interes"]) == ("nuevo", "a1-a2")
    assert t["leo@x.com"]["etapa"] == "mas-adelante"
    # El equipo la puede sacar de ahí y se queda donde la dejan.
    await pipeline.mover("ana@x.com", "llamar", None, None, "Belén", db)
    assert (await _tablero(db))["ana@x.com"]["etapa"] == "llamar"
