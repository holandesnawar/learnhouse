"""«Más adelante» (24/12/2026): quien quiere empezar dentro de unos meses no
acaba en Descartado; se aparta con un día y ese día vuelve sola a Por llamar."""

from datetime import datetime, timedelta, timezone

from sqlmodel import select

from src.db.contact_event import ContactEvent
from src.db.contact_seguimiento import ContactNota, ContactRecordatorio
from src.db.panel_negocio import LeadPipeline
from src.services.contactos.contactos import _todos_los_eventos, fusionar_contactos
from src.services.contactos.resultado_llamada import guardar_resultado
from src.services.contactos.seguimiento import poner_recordatorio
from src.services.panel import mas_adelante as MA
from src.services.panel import pipeline

HOY = MA.hoy_nl()


def _dia(n: int) -> str:
    return (datetime.fromisoformat(HOY) + timedelta(days=n)).date().isoformat()


async def _lead(db, email="ana@x.com"):
    db.add(ContactEvent(
        email=email, kind="solicitud", first_name="Ana", phone="+31612345678",
        created_at=(datetime.now(timezone.utc) - timedelta(days=30)).isoformat(),
    ))
    await db.commit()


async def _tarjeta(db, email="ana@x.com") -> dict:
    fichas = fusionar_contactos(await _todos_los_eventos(db), set())
    return {t["id"]: t for t in (await pipeline.tablero(fichas, db))["tarjetas"]}[email]


async def _fila(db, email="ana@x.com") -> LeadPipeline:
    return (await db.execute(select(LeadPipeline).where(LeadPipeline.email == email))).scalars().one()


def test_lo_que_se_pide():
    assert MA.validar("2027-03", "a1-a2", _dia(1), HOY) == ""
    assert MA.validar("", "", _dia(60), HOY) == ""
    assert MA.validar("", "", "", HOY) == MA.FALTA
    # Hoy no: volvería a Por llamar en el mismo momento.
    assert "mañana" in MA.validar("", "", HOY, HOY)
    assert MA.validar("marzo", "", _dia(5), HOY)
    assert MA.validar("2027-13", "", _dia(5), HOY)
    assert MA.validar("", "c2", _dia(5), HOY)
    assert MA.validar("", "", "2099-01-01", HOY)


def test_la_nota_dice_cuando_y_que_nivel():
    assert MA.texto_nota("2027-03", "a1-a2", "Se muda en febrero.") == (
        "Se muda en febrero. Quiere empezar en marzo de 2027 (nivel A1-A2)."
    )
    assert MA.texto_nota("", "", "") == "Quiere empezar más adelante, aún no sabe cuándo."
    assert MA.texto_nota("2027-03", "", "Cobra en marzo").startswith("Cobra en marzo. Quiere")


async def test_se_aparta_y_vuelve_sola_ese_dia(db):
    await _lead(db)
    r = await MA.poner("Ana@x.com", "2027-03", "a1-a2", _dia(40), "Se muda en febrero.", "Belén", 7, db)
    assert r["ok"]
    t = await _tarjeta(db)
    assert (t["etapa"], t["mesa"], t["empieza_mes"], t["nivel_interes"], t["vuelve_el"]) == (
        "mas-adelante", "leads", "2027-03", "a1-a2", _dia(40),
    )
    assert t["ha_vuelto"] is False
    # La nota y el «volver a llamar» de siempre, para que salga en «Llamar hoy».
    assert "marzo de 2027" in (await db.execute(select(ContactNota.texto))).scalars().one()
    assert (await db.execute(select(ContactRecordatorio.fecha))).scalars().one() == _dia(40)

    # Llega el día: Por llamar, arriba del todo.
    fila = await _fila(db)
    fila.vuelve_el = HOY
    db.add(fila)
    await db.commit()
    t = await _tarjeta(db)
    assert (t["etapa"], t["temperatura"], t["ha_vuelto"], t["empieza_mes"]) == ("llamar", "caliente", True, "2027-03")

    # «Hecho» quita el recordatorio y la tarjeta no se vuelve a esconder.
    await poner_recordatorio("ana@x.com", "", "", "Belén", db)
    assert (await _tarjeta(db))["etapa"] == "llamar"

    # Se la mueve: manda el movimiento, y el mes y el nivel se quedan.
    assert (await pipeline.mover("ana@x.com", "contactado", None, None, "Belén", db))["ok"]
    t = await _tarjeta(db)
    assert (t["etapa"], t["ha_vuelto"], t["nivel_interes"]) == ("contactado", False, "a1-a2")


async def test_sin_dia_no_se_puede(db):
    await _lead(db)
    r = await pipeline.mover("ana@x.com", "mas-adelante", None, None, "Belén", db)
    assert r == {"ok": False, "motivo": MA.FALTA}
    assert (await _tarjeta(db))["etapa"] != "mas-adelante"
    # Ya dentro, cambiar solo el canal sí vale.
    await MA.poner("ana@x.com", "", "", _dia(20), "", "Belén", 7, db)
    assert (await pipeline.mover("ana@x.com", "mas-adelante", "whatsapp", None, "Belén", db))["ok"]
    t = await _tarjeta(db)
    assert (t["etapa"], t["canal"], t["vuelve_el"]) == ("mas-adelante", "whatsapp", _dia(20))


async def test_cambiar_el_volver_a_llamar_cambia_el_dia(db):
    await _lead(db)
    await MA.poner("ana@x.com", "", "", _dia(20), "", "Belén", 7, db)
    await MA.cambiar_dia("ana@x.com", _dia(50), db)
    assert (await _fila(db)).vuelve_el == _dia(50)
    await MA.cambiar_dia("ana@x.com", "", db)
    assert (await _fila(db)).vuelve_el == _dia(50)
    # Fuera de esa columna no toca nada.
    await pipeline.mover("ana@x.com", "contactado", None, None, "Belén", db)
    await MA.cambiar_dia("ana@x.com", _dia(3), db)
    assert (await _fila(db)).vuelve_el == _dia(50)


async def test_desde_que_paso_en_la_llamada(db):
    await _lead(db)
    mal = await guardar_resultado("c1", "ana@x.com", "mas-adelante", "", "2026-12-20T17:00:00Z", "Diego", 3, db)
    assert not mal["ok"]
    r = await guardar_resultado(
        "c1", "ana@x.com", "mas-adelante", "Cobra en marzo.", "2026-12-20T17:00:00Z", "Diego", 3, db,
        adelante={"mes": "2027-03", "nivel": "a0-a1", "fecha": _dia(30)},
    )
    assert r == {"ok": True, "resultado": "mas-adelante", "columna": "mas-adelante"}
    t = await _tarjeta(db)
    # Tuvo llamada: va en la mesa de Ventas.
    assert (t["etapa"], t["mesa"]) == ("mas-adelante", "ventas")
    # Una sola nota, la de la llamada.
    assert (await db.execute(select(ContactNota.texto))).scalars().all() == [
        "Llamada del 20/12: Quiere empezar en marzo de 2027 (nivel A0-A1). Cobra en marzo."
    ]
