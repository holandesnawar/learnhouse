"""El diagnóstico, el recordatorio y el PDF del reto (30/12/2026)."""

import io
import json
from datetime import datetime, timezone

import pytest

from src.db.reto import RetoSemana
from src.services.reto import cuaderno, diagnostico as D, recordatorio as K, reto as R

CASA = {"casa": True, "trajo": "amor", "anos": 4, "vive": "nl", "ciudad": "Utrecht", "origen": "colombia", "motivo": "medico", "trabajo": "zorg", "bloqueo": "verguenza", "probado": "app", "nivel": "palabras", "hora": 20}


def nl(dia: str, hora: int, minuto: int = 0) -> datetime:
    """Esa hora en Países Bajos (invierno: una menos en UTC)."""
    return datetime.fromisoformat(f"{dia}T{hora - 1:02d}:{minuto:02d}:00+00:00")


def test_el_diagnostico_dice_solo_lo_que_ha_contado():
    for m in R.MOTIVOS:
        for b in ("", *D.FRENO):
            for q in ({}, {"trajo": "fuera", "vive": "fuera"}, {"nivel": "nada", "probado": "nada", "anos": 0}):
                d = D.diagnostico(R.limpiar_respuestas({**CASA, **q, "motivo": m["id"], "bloqueo": b}))
                assert len(d["titulo"]) <= 29 and [f["id"] for f in d["filas"]] == ["freno", "tienes", "empieza"]
                assert all(f["t"] and f["x"] for f in d["filas"]) and "A1" not in str(d) and "%" not in str(d)
    d = R.previa(CASA)["diagnostico"]
    assert d["titulo"] == "Entiendes más de lo que dices" and "el médico" in d["filas"][2]["x"]
    assert set(D.EMPIEZA) == set(D.FRENO) == {b["id"] for b in R.C.BLOQUEOS}
    assert set(D.LO_TUYO) == {m["id"] for m in R.MOTIVOS}


def test_cuando_toca():
    a = {"hora": 20, "zona": "Europe/Amsterdam", "no": False, "enviados": []}
    ayer, h1 = "2027-01-11T09:00:00+00:00", {1: "2027-01-11T20:00:00+00:00"}

    def t(cuando, hechos=h1, sin=False, **x):
        return K.toca({**a, **x}, "2027-01-11", hechos, ayer, sin, cuando)

    assert t(nl("2027-01-12", 20)) == 2 and t(nl("2027-01-12", 22, 59)) == 2
    assert not t(nl("2027-01-12", 19, 59)) and not t(nl("2027-01-12", 23))
    # Ya lo ha hecho hoy, ya se le avisó hoy, no quiere, sin hora o el día en que se apuntó.
    assert not t(nl("2027-01-12", 20), {**h1, 2: "2027-01-12T08:00:00+00:00"})
    assert not t(nl("2027-01-12", 20), enviados=["2027-01-12"])
    assert not t(nl("2027-01-12", 20), no=True) and not t(nl("2027-01-12", 20), hora=None)
    assert not t(nl("2027-01-11", 20), {})
    # Tres sin volver y se calla; si hace un día, vuelve.
    tres = ["2027-01-12", "2027-01-13", "2027-01-14"]
    assert t(nl("2027-01-14", 20), enviados=tres[:2]) == 2 and not t(nl("2027-01-15", 20), enviados=tres)
    assert t(nl("2027-01-16", 20), {**h1, 2: "2027-01-15T09:00:00+00:00"}, enviados=tres) == 3
    # Sin confirmar el correo, uno y ya.
    assert t(nl("2027-01-12", 20), sin=True) == 2 and not t(nl("2027-01-13", 20), sin=True, enviados=["2027-01-12"])
    # Todo hecho: nada. Y a la hora de su casa, no a la de aquí.
    assert not t(nl("2027-01-20", 20), {n: ayer for n in range(1, 8)})
    assert not t(nl("2027-01-13", 20), zona="America/Bogota") and t(datetime(2027, 1, 14, 1, 30, tzinfo=timezone.utc), zona="America/Bogota") == 2


async def test_la_vuelta_avisa_una_vez(db, monkeypatch):
    monkeypatch.setattr(R, "_secreto", lambda: "secreto-de-prueba-largo-de-verdad-123")
    correos, moviles = [], []
    monkeypatch.setattr(K, "_mandar_correo", lambda email, nombre, t, sin: correos.append((email, t["asunto"], sin)))
    monkeypatch.setattr(K.asyncio, "sleep", _nada)

    async def movil(email, t, hoy, db, ahora):
        moviles.append(email)
        return email.startswith("movil")

    monkeypatch.setattr(K, "_por_el_movil", movil)
    en_systeme = {"correos_systeme": False, "videos": {}}
    monkeypatch.setattr("src.services.reto.ajustes.ajustes", _da(en_systeme))
    for email, extra in (("movil@x.nl", {}), ("correo@x.nl", {}), ("sin@x.nl", {"confirmado": "no"}), ("nada@x.nl", {"respuestas": "{}"})):
        db.add(RetoSemana(**{"email": email, "nombre": "Luz Díaz", "respuestas": json.dumps(CASA), "hechos": '{"1": "2027-01-11T20:00:00+00:00"}', "inicio": "2027-01-11", "created_at": "2027-01-10T09:00:00+00:00", **extra}))
    await db.commit()

    assert await K.vuelta(db, nl("2027-01-12", 20, 5)) == {"movil": 1, "correo": 2}
    assert [c[0] for c in correos] == ["correo@x.nl", "sin@x.nl"] and correos[0][1] == "Día 2: las frases salvavidas" and correos[1][2]
    assert await K.vuelta(db, nl("2027-01-12", 20, 10)) == {"movil": 0, "correo": 0}
    # Con los correos en systeme.io, de aquí solo sale el del móvil.
    en_systeme["correos_systeme"] = True
    assert await K.vuelta(db, nl("2027-01-13", 20)) == {"movil": 1, "correo": 0}

    # Cambiar la hora, y dejarlo.
    t = R.token_de("correo@x.nl")
    assert (await K.guardar(t, db, 8, "Zona/Inventada"))["recuerda"] == 8
    assert K.leer((await R._la_fila("correo@x.nl", db)).avisos, {})["zona"] == "Europe/Amsterdam"
    assert await K.baja(t, db) and (await R.leer(t, db))["recuerda"] is None
    with pytest.raises(R.RetoError):
        await K.guardar(t, db, 31)


def test_el_pdf_lleva_lo_suyo():
    from pypdf import PdfReader

    hechos = {str(i): f"2027-01-{10 + i}T19:00:00+00:00" for i in range(1, 8)}
    for quien in ({}, {"trajo": "", "motivo": "tramites"}, {"vive": "fuera", "trajo": "fuera", "motivo": "trabajo", "trabajo": "horeca"}):
        fila = RetoSemana(email="a@b.nl", nombre="Łucía Ñáñez 你", respuestas=json.dumps({**CASA, **quien}), hechos=json.dumps(hechos), inicio="2027-01-11")
        d = cuaderno.datos_de(fila)
        pdf = PdfReader(io.BytesIO(cuaderno.hacer(d)))
        texto = "\n".join(x.extract_text() for x in pdf.pages)
        assert 5 <= len(pdf.pages) <= 6 and "€" not in texto
        plano = " ".join(texto.split())
        assert d["nombre"] == "Łucía" and "Hoi, ik ben Lucía." in plano
        assert not [f for g in d["frases"] for f, _ in g["frases"] if f.replace("Ł", "L") not in plano]
    assert cuaderno._fechas("2027-01-11", "2027-01-17") == "del 11 al 17 de enero de 2027"
    assert cuaderno._fechas("2026-12-30", "2027-01-05") == "del 30 de diciembre de 2026 al 5 de enero de 2027"


async def _nada(*_a):
    return None


def _da(valor):
    async def f(_db):
        return valor

    return f
