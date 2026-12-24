"""«Confirmo mi asistencia» (24/12/2026): la persona confirma su llamada con el
botón del correo o del WhatsApp. Mirar el enlace no confirma nada."""

from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import pytest

from src.services.contactos import agenda as A
from src.services.contactos import confirmar_enlace as E
from src.services.contactos import confirmar_llamada as C
from src.services.contactos import correo_reserva as R

SECRETO = "secreto-de-prueba"


def _nl(iso):
    return iso.astimezone(E.ZONA).strftime("%a %d %H:%M")


def test_el_plazo():
    # Enero: Países Bajos va una hora por delante de UTC.
    # A las 22:00, reservada días antes: 12 h antes, a las 10.
    assert _nl(E.plazo("2027-01-14T21:00:00Z", "2027-01-10T10:00:00Z")) == "Thu 14 10:00"
    # A las 18:00: 12 h antes son las 6 de la mañana; se deja hasta las 9.
    assert _nl(E.plazo("2027-01-14T17:00:00Z", "2027-01-10T10:00:00Z")) == "Thu 14 09:00"
    # A las 10:00: serían las 22 y a las 9 ya es tarde; la víspera a las 21.
    assert _nl(E.plazo("2027-01-14T09:00:00Z", "2027-01-10T10:00:00Z")) == "Wed 13 21:00"
    # Reservada con 6 h: la mitad.
    assert _nl(E.plazo("2027-01-14T17:00:00Z", "2027-01-14T11:00:00Z")) == "Thu 14 15:00"
    # Sin saber cuándo reservó, 12 h.
    assert _nl(E.plazo("2027-01-14T21:00:00Z", "")) == "Thu 14 10:00"
    assert E.plazo("", "") is None


def test_el_plazo_cae_siempre_entre_la_reserva_y_la_llamada():
    base = datetime(2027, 1, 14, tzinfo=timezone.utc)
    for h in range(0, 24):
        for antes in (1, 3, 8, 14, 20, 30, 90):
            llamada = base + timedelta(hours=h)
            reservo = llamada - timedelta(hours=antes)
            hasta = E.plazo(llamada.isoformat(), reservo.isoformat())
            assert reservo < hasta < llamada, (h, antes)


def test_el_enlace_va_firmado():
    t = E.token_de("EV1", SECRETO)
    assert E.uuid_del_token(t, SECRETO) == "EV1"
    assert E.uuid_del_token(t.replace("EV1", "EV2"), SECRETO) == ""
    assert E.uuid_del_token("EV1", SECRETO) == "" and E.uuid_del_token("", SECRETO) == ""
    assert E.uuid_del_token(t, "otro") == "" and E.token_de("EV1", "") == ""


def _cita(**k):
    ahora = datetime.now(timezone.utc)
    return {
        "id": "EV1:ana@x.com", "nombre": "ana lópez", "email": "ana@x.com", "estado": "activa",
        "inicio": (ahora + timedelta(days=3)).isoformat(), "reservada": (ahora - timedelta(days=1)).isoformat(),
        "cambiar_url": "https://calendly.com/reschedulings/x", "plataforma": "Zoom", "telefono": "+31612345678", **k,
    }


@pytest.fixture
def calendly():
    datos = {"citas": [_cita()]}

    async def agenda(forzar=False):
        return datos

    with patch.object(A, "agenda", agenda), patch.object(R, "_secreto", lambda: SECRETO):
        yield datos


async def test_mirar_no_confirma_y_pulsar_si(db, calendly):
    t = E.token_de("EV1", SECRETO)
    for _ in range(2):
        v = await E.ver(t, db)
        assert v["estado"] == "pendiente" and v["nombre"] == "Ana" and v["antes"]
    # Ni el correo, ni el teléfono, ni el apellido salen en una página pública.
    assert "x.com" not in str(v) and "612345678" not in str(v) and "lópez" not in str(v).lower()
    assert await C.confirmadas(db) == {}

    assert (await E.confirmar_ella(t, db))["estado"] == "confirmada"
    marca = (await C.confirmadas(db))["EV1:ana@x.com"]
    assert (marca["como"], marca["autor"]) == ("enlace", "")
    # Otra vez no cambia nada.
    assert (await E.confirmar_ella(t, db))["estado"] == "confirmada"
    assert (await C.confirmadas(db))["EV1:ana@x.com"] == marca


async def test_lo_que_ya_no_se_puede_confirmar(db, calendly):
    t = E.token_de("EV1", SECRETO)
    assert (await E.confirmar_ella("EV1.mala", db)) == {"estado": "no-vale"}
    assert (await E.confirmar_ella(E.token_de("OTRO", SECRETO), db)) == {"estado": "no-se-sabe"}
    calendly["citas"] = [_cita(estado="cancelada", reprogramada=True)]
    v = await E.confirmar_ella(t, db)
    assert v["estado"] == "cancelada" and v["reprogramada"] and v["cambiar_url"] == ""
    calendly["citas"] = [_cita(inicio="2026-01-01T10:00:00Z")]
    assert (await E.confirmar_ella(t, db))["estado"] == "pasada"
    assert await C.confirmadas(db) == {}


async def test_el_ejemplo_del_correo_de_prueba_no_guarda_nada(db, calendly):
    t = E.token_de(E.EJEMPLO, SECRETO)
    assert (await E.ver(t, db))["estado"] == "pendiente"
    assert (await E.confirmar_ella(t, db))["estado"] == "confirmada"
    assert await C.confirmadas(db) == {}


def test_lo_que_se_anade_a_cada_cita(calendly):
    x = E.para_la_cita(_cita())
    assert "/auth/confirmar-llamada?c=EV1." in x["confirmar_url"] and x["confirmar_antes"]
    assert E.para_la_cita(_cita(estado="cancelada")) == {"confirmar_url": "", "confirmar_antes": ""}


def test_sin_cita_el_correo_sale_sin_boton_ni_marca(calendly):
    reserva = {**R.reserva_de_ejemplo("ana@x.com"), "evento": ""}
    html = R.armar(reserva, R.DE_FABRICA["asunto"], R.DE_FABRICA["texto"], preview=True)["html"]
    assert "[confirmar]" not in html and "Confirmo mi asistencia" not in html


def test_un_texto_cambiado_a_mano_lleva_el_boton_al_final(calendly):
    html = R.armar(R.reserva_de_ejemplo("ana@x.com"), "Hola", "Mi texto propio", preview=True)["html"]
    assert html.index("Mi texto propio") < html.index("Confirmo mi asistencia")
