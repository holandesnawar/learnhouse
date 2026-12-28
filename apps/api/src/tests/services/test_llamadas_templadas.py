"""Llamadas templadas (05/10/2026): quien se quedó a medias entra solo, y el
closer puede apuntar a gente a mano con nombre, móvil, notas y fecha."""

from datetime import datetime, timedelta, timezone

import pytest

from src.db.contact_event import ContactEvent
from src.db.enrollment import Enrollment
from src.db.llamadas_templadas import LlamadaTemplada
from src.services.contactos.templadas import (
    actualizar_templada,
    crear_templada,
    detalle_de,
    filas_automaticas,
    listar_templadas,
    ordenar_pendientes,
    temperatura,
    con_temperatura,
    reservaron_de,
    quitar_templada,
)

AHORA = datetime(2026, 10, 5, 12, 0, tzinfo=timezone.utc)


def _ev(email, kind="agendar-empezado", hace_h=5, extra=None):
    return {
        "kind": kind,
        "email": email,
        "nombre": "Ana",
        "telefono": "+31 6 1",
        "created_at": (AHORA - timedelta(hours=hace_h)).isoformat(),
        "extra": extra or {},
    }


def test_entra_quien_se_quedo_a_medias_una_vez_por_correo():
    filas = filas_automaticas(
        [_ev("ana@x.com", extra={"ultima": "Horas"}), _ev("ana@x.com"), _ev("bea@x.com", kind="admision", extra={"video": "visto"})],
        set(), set(), set(), {}, AHORA,
    )
    assert [f["email"] for f in filas] == ["ana@x.com", "bea@x.com"]
    assert filas[0]["origen"] == "agendar" and "«Horas»" in filas[0]["detalle"]
    assert filas[1]["origen"] == "admision" and "vio el vídeo entero" in filas[1]["detalle"]
    assert filas[0]["clave"] == "auto:ana@x.com"


def test_no_entran_los_que_reservaron_pagaron_ya_estan_o_estan_rellenando():
    filas = filas_automaticas(
        [_ev("fin@x.com"), _ev("pago@x.com"), _ev("ya@x.com"), _ev("ahora@x.com", hace_h=0.2)],
        {"fin@x.com"}, {"pago@x.com"}, {"ya@x.com"}, {}, AHORA,
    )
    assert filas == []


def test_entra_quien_pidio_llamada_y_no_reservo_hora():
    eventos = [
        _ev("eva@x.com", kind="cualificacion", extra={"apto": True}),
        _ev("eva@x.com", hace_h=6),  # el «agendar-empezado» de antes
        _ev("noe@x.com", kind="cualificacion", extra={"apto": False, "motivo_fuera": "sin capacidad de inversión"}),
    ]
    filas = filas_automaticas(eventos, set(), set(), set(), {}, AHORA)
    assert [(f["email"], f["origen"]) for f in filas] == [("eva@x.com", "llamada"), ("noe@x.com", "llamada")]
    assert filas[0]["detalle"] == "Pidió la llamada (encaja) y no reservó hora"
    assert "no encaja: sin capacidad" in filas[1]["detalle"]
    # Si reservó hora, no entra.
    assert filas_automaticas(eventos, {"eva@x.com", "noe@x.com"}, set(), set(), {}, AHORA) == []


def test_reservo_hora_solo_si_es_despues_de_su_ultima_cualificacion():
    eventos = [
        {"kind": "cualificacion", "email": "a@x.com", "created_at": "2026-10-05T10:00:00Z"},
        {"kind": "reunion", "email": "a@x.com", "created_at": "2026-10-05T10:05:00Z"},
        # Reservó una vez, luego volvió a pedir llamada y ya no reservó.
        {"kind": "reunion", "email": "b@x.com", "created_at": "2026-09-20T10:00:00Z"},
        {"kind": "cualificacion", "email": "b@x.com", "created_at": "2026-10-05T10:00:00Z"},
    ]
    assert reservaron_de(eventos) == {"a@x.com"}


def test_atendido_en_la_lista_vieja_entra_como_hecha():
    filas = filas_automaticas([_ev("ana@x.com")], set(), set(), set(), {"ana@x.com": "2026-10-01"}, AHORA)
    assert filas[0]["estado"] == "hecha"


def test_admision_antigua_marcada_con_embudo():
    assert detalle_de("admision", {"video": "empezado"}).startswith("Dejó sus datos y no terminó el vídeo")
    # Sin vídeo en la web (28/12/2026) no se habla de él.
    assert detalle_de("admision", {"ultima": "Nivel"}) == "Dejó sus datos; en las preguntas se quedó en «Nivel»"
    filas = filas_automaticas([_ev("a@x.com", extra={"embudo": "admision"})], set(), set(), set(), {}, AHORA)
    assert filas[0]["origen"] == "admision"


def test_temperatura_por_cuando_entro():
    assert temperatura((AHORA - timedelta(hours=20)).isoformat(), AHORA) == "caliente"  # ayer
    assert temperatura((AHORA - timedelta(days=3)).isoformat(), AHORA) == "templado"
    assert temperatura((AHORA - timedelta(days=9)).isoformat(), AHORA) == "frio"
    assert temperatura("", AHORA) == "frio"


def test_orden_la_mas_caliente_arriba():
    filas = [
        {"id": 1, "temperatura": "frio", "entro": "2026-09-20"},
        {"id": 2, "temperatura": "caliente", "entro": "2026-10-04"},
        {"id": 3, "temperatura": "templado", "entro": "2026-10-01"},
        {"id": 4, "temperatura": "caliente", "entro": "2026-10-05"},
    ]
    assert [f["id"] for f in ordenar_pendientes(filas)] == [4, 2, 3, 1]


def test_con_temperatura_lee_la_ficha_y_respeta_la_manual():
    ficha = {
        "matricula_at": (AHORA - timedelta(days=10)).isoformat(),
        "primer_contacto": {"when": (AHORA - timedelta(days=20)).isoformat()},
        # Lo último que pasó es de hoy (un enlace de pago del equipo): NO calienta.
        "ultimo_contacto": {"que": "El equipo le creó un enlace de pago", "when": AHORA.isoformat()},
    }
    fila = con_temperatura({"created_at": AHORA.isoformat()}, ficha, "", AHORA)
    assert fila["temperatura"] == "frio" and fila["que_hizo"].startswith("El equipo")
    assert con_temperatura({"created_at": ""}, ficha, "caliente", AHORA)["temperatura"] == "caliente"
    # Sin ficha (apuntada a mano sin correo): desde que se apuntó.
    assert con_temperatura({"created_at": AHORA.isoformat()}, None, "", AHORA)["temperatura"] == "caliente"


@pytest.mark.asyncio
async def test_lista_de_verdad(db):
    viejo = (datetime.now(timezone.utc) - timedelta(hours=3)).isoformat()
    db.add(ContactEvent(email="ana@x.com", kind="agendar-empezado", first_name="Ana", phone="+316", created_at=viejo))
    db.add(ContactEvent(email="fin@x.com", kind="agendar-empezado", created_at=viejo))
    db.add(ContactEvent(email="fin@x.com", kind="cualificacion", created_at=viejo))
    # Pidió la llamada y SÍ reservó hora: está en la agenda, aquí no.
    db.add(ContactEvent(email="fin@x.com", kind="reunion", created_at=viejo))
    db.add(ContactEvent(email="pago@x.com", kind="admision", created_at=viejo))
    db.add(Enrollment(email="pago@x.com", first_name="P", last_name="P", status="paid", created_at=viejo))
    await db.commit()

    r = await crear_templada({"nombre": "Luis", "telefono": "+34 600", "notas": "Le interesa en enero"}, "Closer", db)
    assert r["ok"]
    assert not (await crear_templada({"notas": "sin nada"}, "Closer", db))["ok"]

    lista = await listar_templadas(db)
    # Ana dejó sus datos hace 3 horas: caliente. Luis se acaba de apuntar: caliente.
    assert {p["temperatura"] for p in lista["pendientes"]} == {"caliente"}
    nombres = sorted(p["nombre"] or p["email"] for p in lista["pendientes"])
    assert nombres == ["Ana", "Luis"]
    # Abrir la lista otra vez no duplica.
    lista = await listar_templadas(db)
    assert len(lista["pendientes"]) == 2

    ana = next(p for p in lista["pendientes"] if p["nombre"] == "Ana")
    r = await actualizar_templada(ana["id"], {"estado": "hecha"}, db)
    assert r["templada"]["estado"] == "hecha"
    r = await actualizar_templada(ana["id"], {"estado": "pendiente"}, db)
    assert r["templada"]["estado"] == "pendiente"
    assert not (await actualizar_templada(ana["id"], {"estado": "rara"}, db))["ok"]

    # Quitar una automática la descarta (no vuelve a entrar); una de mano se borra.
    assert (await quitar_templada(ana["id"], db))["borrada"] is False
    luis = next(p for p in lista["pendientes"] if p["nombre"] == "Luis")
    assert (await quitar_templada(luis["id"], db))["borrada"] is True
    lista = await listar_templadas(db)
    assert lista["pendientes"] == []
    assert [c["email"] for c in lista["cerradas"]] == ["ana@x.com"]
    assert len((await db.execute(LlamadaTemplada.__table__.select())).all()) == 1


@pytest.mark.asyncio
async def test_las_notas_son_las_de_la_ficha(db):
    from src.services.contactos.seguimiento import anadir_nota, seguimiento_de

    # Con correo, la nota va a la ficha (sin prefijos) y la fila no guarda copia.
    r = await crear_templada({"nombre": "Sol", "email": "sol@x.com", "notas": "Quiere empezar en enero"}, "Closer", db, 7)
    assert r["templada"]["notas"] == "" and r["templada"]["n_notas"] == 1
    assert [n["texto"] for n in (await seguimiento_de("sol@x.com", db))["notas"]] == ["Quiere empezar en enero"]

    # Una nota puesta desde la ficha sale en la lista.
    await anadir_nota("sol@x.com", "Le llamo el jueves", 7, "Closer", db)
    sol = next(p for p in (await listar_templadas(db))["pendientes"] if p["email"] == "sol@x.com")
    assert sol["n_notas"] == 2 and sol["ultima_nota"] == "Le llamo el jueves"

    # Sin correo, las notas viven en la fila; al ponerle correo, pasan a la ficha.
    r = await crear_templada({"nombre": "Pepe", "notas": "Vecino"}, "Closer", db, 7)
    assert r["templada"]["notas"] == "Vecino" and r["templada"]["ultima_nota"] == "Vecino"
    r = await actualizar_templada(r["templada"]["id"], {"email": "pepe@x.com"}, db, "Closer", 7)
    assert r["templada"]["notas"] == "" and r["templada"]["ultima_nota"] == "Vecino"
    assert [n["texto"] for n in (await seguimiento_de("pepe@x.com", db))["notas"]] == ["Vecino"]


@pytest.mark.asyncio
async def test_mandar_desde_la_ficha_sin_duplicar(db):
    from src.services.contactos.templadas import mandar_a_templadas, templada_de

    viejo = (datetime.now(timezone.utc) - timedelta(hours=3)).isoformat()
    db.add(ContactEvent(email="eva@x.com", kind="agendar-empezado", first_name="Eva", created_at=viejo))
    await db.commit()

    r = await mandar_a_templadas("eva@x.com", "Eva", "+316", "Closer", db)
    assert r["ok"] and not r["ya_estaba"] and r["templada"]["estado"] == "pendiente"
    # Abrir la lista no la mete otra vez como automática.
    lista = await listar_templadas(db)
    assert [p["email"] for p in lista["pendientes"]] == ["eva@x.com"]

    # Mandarla otra vez no duplica; si estaba quitada, vuelve.
    assert (await quitar_templada(r["templada"]["id"], db))["borrada"] is False
    assert [c["email"] for c in (await listar_templadas(db))["cerradas"]] == ["eva@x.com"]
    r2 = await mandar_a_templadas("eva@x.com", "Eva", "", "Closer", db)
    assert r2["templada"]["id"] == r["templada"]["id"] and r2["templada"]["estado"] == "pendiente"
    assert (await mandar_a_templadas("eva@x.com", "Eva", "", "Closer", db))["ya_estaba"] is True
    assert (await templada_de("EVA@x.com", db))["estado"] == "pendiente"
    assert not (await mandar_a_templadas("sin-correo", "X", "", "Closer", db))["ok"]


@pytest.mark.asyncio
async def test_la_temperatura_sale_de_la_ficha_y_se_cambia_a_mano(db):
    from src.db.enrollment_request import EnrollmentRequest

    hace10 = (datetime.now(timezone.utc) - timedelta(days=10)).isoformat()
    db.add(ContactEvent(email="leo@x.com", kind="agendar-empezado", first_name="Leo", created_at=hace10))
    await db.commit()
    leo = (await listar_templadas(db))["pendientes"][0]
    assert leo["temperatura"] == "frio" and leo["entro"] == hace10

    # Algo reciente con su correo NO lo recalienta: entró en el flujo hace 10 días.
    ayer = (datetime.now(timezone.utc) - timedelta(hours=20)).isoformat()
    db.add(EnrollmentRequest(email="leo@x.com", first_name="Leo", created_at=ayer))
    await db.commit()
    leo = (await listar_templadas(db))["pendientes"][0]
    assert leo["temperatura"] == "frio" and leo["que_hizo"]

    # A mano, sí; y "" vuelve a la automática.
    r = await actualizar_templada(leo["id"], {"temperatura": "caliente"}, db)
    assert r["ok"]
    leo = (await listar_templadas(db))["pendientes"][0]
    assert leo["temperatura"] == "caliente" and leo["temperatura_manual"] == "caliente"
    assert not (await actualizar_templada(leo["id"], {"temperatura": "tibio"}, db))["ok"]
    await actualizar_templada(leo["id"], {"temperatura": ""}, db)
    assert (await listar_templadas(db))["pendientes"][0]["temperatura"] == "frio"


@pytest.mark.asyncio
async def test_la_que_estaba_a_medias_y_luego_pide_llamada_sigue_en_la_lista(db):
    hace5 = (datetime.now(timezone.utc) - timedelta(hours=5)).isoformat()
    hace3 = (datetime.now(timezone.utc) - timedelta(hours=3)).isoformat()
    db.add(ContactEvent(email="ivy@x.com", kind="agendar-empezado", first_name="Ivy", created_at=hace5))
    await db.commit()
    assert (await listar_templadas(db))["pendientes"][0]["origen"] == "agendar"

    db.add(ContactEvent(email="ivy@x.com", kind="cualificacion", first_name="Ivy", extra='{"apto": true}', created_at=hace3))
    await db.commit()
    ivy = (await listar_templadas(db))["pendientes"][0]
    assert ivy["origen"] == "llamada" and "no reservó hora" in ivy["detalle"]

    # Reserva hora: sale de la lista (ya está en la agenda).
    db.add(ContactEvent(email="ivy@x.com", kind="reunion", created_at=datetime.now(timezone.utc).isoformat()))
    await db.commit()
    assert (await listar_templadas(db))["pendientes"] == []


def test_quien_ya_se_movio_a_mano_entra_cerrado():
    """Movida en el tablero después de dejar sus datos: entra hecha (o
    quitada si se descartó). Movida antes, o a una de las de llamar: pendiente."""
    eventos = [_ev(e, kind="admision", hace_h=5) for e in ("a@x.com", "b@x.com", "c@x.com", "d@x.com")]
    iso = lambda h: (AHORA - timedelta(hours=h)).isoformat()  # noqa: E731
    movidos = {
        "a@x.com": ("descartado", iso(2)),
        "b@x.com": ("contactado", iso(2)),
        "c@x.com": ("descartado", iso(9)),
        "d@x.com": ("no-contesta", iso(2)),
    }
    filas = {f["email"]: f for f in filas_automaticas(eventos, set(), set(), set(), {}, AHORA, movidos)}
    assert filas["a@x.com"]["estado"] == "descartada"
    assert filas["b@x.com"]["estado"] == "hecha" and filas["b@x.com"]["hecha_at"]
    assert filas["c@x.com"]["estado"] == "pendiente" and not filas["c@x.com"]["hecha_at"]
    assert filas["d@x.com"]["estado"] == "pendiente"
