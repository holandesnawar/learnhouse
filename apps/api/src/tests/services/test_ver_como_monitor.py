"""El monitor mira la escuela como un alumno (30/12/2026): sin dinero y sin lo privado."""

import pytest
from fastapi import HTTPException
from starlette.requests import Request

from src.routers import panel as RP
from src.security.auth import decode_jwt, get_current_user
from src.services.panel import ver_como as VC
from src.tests.services.test_permisos_y_datos import _persona


def _req(metodo: str, ruta: str, token: str) -> Request:
    return Request({"type": "http", "method": metodo, "path": ruta, "query_string": b"", "scheme": "http", "server": ("x", 80),
                    "headers": [(b"authorization", f"Bearer {token}".encode())], "state": {}})


def test_que_es_privado():
    assert VC.es_privado("/api/v1/messages") and VC.es_privado("/api/v1/messages/threads") and VC.es_privado("/api/v1/soporte/mias/")
    assert VC.es_privado("/api/v1/payments/x")
    assert not VC.es_privado("/api/v1/courses/x") and not VC.es_privado("/api/v1/messagesotros")


async def test_el_monitor_entra_y_no_ve_lo_privado(db, org, monkeypatch):
    monitor, profe, alumno = await _persona(db, org, 50, 5), await _persona(db, org, 51, 5), await _persona(db, org, 52, 4)

    async def es_monitor(user_id, org_id, db_):
        return user_id == 50

    monkeypatch.setattr("src.services.equipo.monitores.es_monitor", es_monitor)
    pedir = lambda quien, a: RP.api_ver_como(_req("POST", "/", ""), org.id, RP.VerComo(user_id=a), quien, db)  # noqa: E731
    r = await pedir(monitor, alumno.id)
    assert decode_jwt(r["access_token"])["ver_como_monitor"] is True
    # Un profe que no es monitor, no; y el monitor, solo a alumnos.
    with pytest.raises(HTTPException) as e:
        await pedir(profe, alumno.id)
    assert e.value.status_code == 403
    with pytest.raises(HTTPException) as e:
        await pedir(monitor, profe.id)
    assert e.value.status_code == 400

    t = r["access_token"]
    ve = _req("GET", "/api/v1/courses/x", t)
    assert (await get_current_user(ve, db)).id == alumno.id and ve.state.ver_como_monitor is True
    for metodo, ruta in (("GET", "/api/v1/messages/threads"), ("GET", "/api/v1/soporte/mias"), ("POST", "/api/v1/courses/x")):
        with pytest.raises(HTTPException) as e:
            await get_current_user(_req(metodo, ruta, t), db)
        assert e.value.status_code == 403
    # La dirección sigue viéndolo todo.
    suyo = (await VC.entrada(org.id, 1, alumno.id, db))["access_token"]
    assert (await get_current_user(_req("GET", "/api/v1/messages/threads", suyo), db)).id == alumno.id


async def test_no_le_dice_cuanto_debe(db, monkeypatch):
    from src.routers import student_progress as SP

    async def debe(user, db_):
        return {"pausado": True, "debe_cents": 13234, "pagar_url": "https://x"}

    async def nada(user, db_):
        return None

    monkeypatch.setattr("src.services.payments.pausa.acceso_de", debe)
    monkeypatch.setattr("src.services.panel.pausa_formacion.mi_pausa", nada)
    alumno = type("U", (), {"id": 7})()
    q = _req("GET", "/", "")
    assert (await SP.api_acceso(q, alumno, db))["debe_cents"] == 13234
    q.state.ver_como_monitor = True
    assert await SP.api_acceso(q, alumno, db) == {"pausado": True, "cerrado": True}


async def test_grupos_solo_para_mirar(db, org, monkeypatch):
    dire, monitor, profe = await _persona(db, org, 53, 1), await _persona(db, org, 54, 5), await _persona(db, org, 55, 5)
    alumno = await _persona(db, org, 56, 4)

    async def es_monitor(user_id, org_id, db_):
        return user_id == 54

    monkeypatch.setattr("src.services.equipo.monitores.es_monitor", es_monitor)
    d = await RP.api_organizar(org.id, dire, db)
    assert d["admin"] and d["ver_como"] and "email" in next(a for a in d["alumnos"] if a["id"] == alumno.id)
    m = await RP.api_organizar(org.id, monitor, db)
    assert not m["admin"] and m["ver_como"] and all("email" not in a for a in m["alumnos"]) and m["alumnos"]
    assert not (await RP.api_organizar(org.id, profe, db))["ver_como"]
    for cambio in (RP.api_organizar_mover(org.id, RP.OrgMoverIn(user_id=alumno.id, meter_en=[1]), monitor, db), RP.api_organizar_grupos(org.id, "x", RP.OrgGruposIn(grupos=[]), monitor, db), RP.api_organizar_profe(org.id, "x", RP.OrgProfeIn(profe="Yo"), monitor, db)):
        with pytest.raises(HTTPException) as e:
            await cambio
        assert e.value.status_code == 403
