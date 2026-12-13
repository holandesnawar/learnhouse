"""Grabaciones de llamadas (13/12/2026): el archivo se hace solo con la agenda
y «¿Qué pasó?»; solo sale lo que no fue «No vino»; el enlace lo pega cualquiera
y la copia de Drive nunca pisa uno pegado a mano."""

from datetime import datetime, timedelta, timezone

import pytest

from src.db.contact_seguimiento import CallOutcome
from src.db.contact_event import ContactEvent  # noqa: F401 (tablas)
from src.db.enrollment import Enrollment  # noqa: F401
from src.db.panel_negocio import LeadPipeline  # noqa: F401
from src.db.user_organizations import UserOrganization  # noqa: F401
from src.db.users import User  # noqa: F401
from src.services.contactos import archivo_llamadas as AL


def _hace(horas: float) -> str:
    return (datetime.now(timezone.utc) - timedelta(hours=horas)).isoformat()


def test_limpiar_url_y_donde():
    assert AL.limpiar_url("") == ""
    assert AL.limpiar_url("Mira: https://zoom.us/rec/share/abc.") == "https://zoom.us/rec/share/abc"
    assert AL.origen_de_url("https://drive.google.com/drive/folders/x") == "Google Drive"
    assert AL.origen_de_url("https://www.loom.com/share/x") == "Loom"
    with pytest.raises(AL.ArchivoError):
        AL.limpiar_url("la grabación está en mi ordenador")


def test_que_sale():
    fuera = {"prueba@x.com"}
    assert AL.se_ve({"resultado": "piensa", "email": "a@x.com"}, fuera)
    assert not AL.se_ve({"resultado": "no-vino", "email": "a@x.com"}, fuera)
    assert not AL.se_ve({"resultado": "", "email": "a@x.com"}, fuera)
    assert not AL.se_ve({"resultado": "compra", "email": "prueba@x.com"}, fuera)
    assert not AL.se_ve({"resultado": "compra", "email": "a@x.com", "cancelada": True}, fuera)
    assert AL.sin_apuntar({"resultado": "", "email": "a@x.com"}, fuera)
    assert AL.resultado_de("c1", "b@x.com", {}, {"b@x.com"}) == "pagado"


async def test_el_archivo_se_hace_solo(db, monkeypatch):
    citas = [
        {"id": "u1:ana@x.com", "email": "ana@x.com", "nombre": "Ana", "inicio": _hace(30), "estado": "activa", "titulo": "Llamada", "plataforma": "Zoom", "anfitrion_email": ""},
        {"id": "u2:bea@x.com", "email": "bea@x.com", "nombre": "Bea", "inicio": _hace(20), "estado": "activa", "titulo": "Llamada", "anfitrion_email": ""},
        {"id": "u3:cris@x.com", "email": "cris@x.com", "nombre": "Cris", "inicio": _hace(10), "estado": "activa", "titulo": "Llamada", "anfitrion_email": ""},
        {"id": "u4:dani@x.com", "email": "dani@x.com", "nombre": "Dani", "inicio": _hace(-24), "estado": "activa", "titulo": "Llamada", "anfitrion_email": ""},
    ]

    async def agenda(forzar=False):
        return {"configurado": True, "citas": citas}

    from src.services.contactos import agenda as A

    monkeypatch.setattr(A, "agenda", agenda)
    db.add(CallOutcome(cita_id="u1:ana@x.com", email="ana@x.com", resultado="piensa", inicio=citas[0]["inicio"], nota="Lo habla con su pareja", autor="Diego"))
    db.add(CallOutcome(cita_id="u2:bea@x.com", email="bea@x.com", resultado="no-vino", inicio=citas[1]["inicio"]))
    # Una de hace meses que la agenda ya no trae.
    db.add(CallOutcome(cita_id="u0:eva@x.com", email="eva@x.com", resultado="compra", inicio=_hace(24 * 90)))
    await db.commit()

    r = await AL.listar(db)
    ids = [x["cita_id"] for x in r["llamadas"]]
    assert ids == ["u1:ana@x.com", "u0:eva@x.com"]
    assert r["llamadas"][0]["nota"] == "Lo habla con su pareja"
    assert [x["cita_id"] for x in r["sin_apuntar"]] == ["u3:cris@x.com"]

    # Cualquiera pega el enlace; la copia de Drive no lo pisa.
    hecho = await AL.poner_url("u1:ana@x.com", "https://zoom.us/rec/share/abc", "Belén", 7, db)
    assert hecho["url_donde"] == "Zoom" and hecho["url_por"] == "Belén"
    assert (await AL.desde_drive([{"cita_id": "u1:ana@x.com", "url": "https://drive.google.com/drive/folders/x"}], db))["puestos"] == 0
    assert (await AL.desde_drive([{"cita_id": "u0:eva@x.com", "url": "https://drive.google.com/drive/folders/y"}], db))["puestos"] == 1

    # Apuntar «¿Qué pasó?» después la pasa a la lista.
    db.add(CallOutcome(cita_id="u3:cris@x.com", email="cris@x.com", resultado="no-encaja", inicio=citas[2]["inicio"]))
    await db.commit()
    r = await AL.listar(db)
    assert "u3:cris@x.com" in [x["cita_id"] for x in r["llamadas"]] and not r["sin_apuntar"]
    eva = next(x for x in r["llamadas"] if x["cita_id"] == "u0:eva@x.com")
    assert eva["url_origen"] == "drive"

    with pytest.raises(AL.ArchivoError):
        await AL.poner_url("nada", "https://x.com", "Belén", 7, db)


# --- Notas del equipo en cada llamada (13/12/2026) ---

from src.services.contactos import notas_llamada as NL  # noqa: E402
from src.db.archivo_llamadas import LlamadaArchivo as _LA, LlamadaNota as _LN  # noqa: E402


def test_limpiar_y_resumen():
    r, t = NL.limpiar({"objeciones": ["precio", "precio", "nada", "ninguna", "pareja"], "por_que": "  caro  ", "rara": "x"}, "  ")
    assert r == {"objeciones": ["precio"], "por_que": "caro"} and t == ""
    r, _ = NL.limpiar({"objeciones": ["ninguna"]}, "")
    assert r == {"objeciones": ["ninguna"]}
    notas = [
        {"cita_id": "a", "respuestas": {"objeciones": ["precio", "tiempo"]}},
        {"cita_id": "a", "respuestas": {"objeciones": ["precio"]}},
        {"cita_id": "b", "respuestas": {"objeciones": ["precio", "ninguna"]}},
    ]
    res = NL.resumen(notas)
    assert res[0] == {"id": "precio", "nombre": "El precio", "llamadas": 2}
    assert [x["id"] for x in res] == ["precio", "tiempo"]


def test_avisos_a_quien_lleva_la_llamada_y_a_quien_ya_escribio():
    llamadas = {"c1": _LA(cita_id="c1", nombre="Ana", closer_id=14)}
    notas = [
        _LN(id=1, cita_id="c1", autor_id=14, autor="Belén", respuestas="{}", texto="mía", created_at="2026-12-10"),
        _LN(id=2, cita_id="c1", autor_id=7, autor="Diego", respuestas='{"por_que":"precio"}', created_at="2026-12-11"),
        _LN(id=3, cita_id="c1", autor_id=9, autor="Rida", respuestas="{}", texto="ojo", created_at="2026-12-12"),
    ]
    a = NL.avisos_de(notas, llamadas, 14, "2026-12-01")
    assert [x["id"] for x in a] == ["llamada-nota:2", "llamada-nota:3"]
    assert "tu llamada con Ana" in a[0]["title"] and a[0]["excerpt"] == "precio"
    # Diego escribió: le avisa la nota de Rida, no la suya ni (siendo antigua) nada más.
    d = NL.avisos_de(notas, llamadas, 7, "2026-12-01")
    assert [x["id"] for x in d] == ["llamada-nota:1", "llamada-nota:3"]
    assert "la llamada con Ana" in d[0]["title"]
    # Alguien ajeno, nada.
    assert NL.avisos_de(notas, llamadas, 99, "2026-12-01") == []
