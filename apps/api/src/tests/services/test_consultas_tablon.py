"""El tablón del alumno servido por la escuela (services/consultas/tablon.py)."""

from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import httpx
import pytest
from fastapi import HTTPException

from src.services.consultas import admin as A
from src.services.consultas import tablon as T

ANA = SimpleNamespace(id=1, email="Ana@x.com", first_name="Ana", last_name="Ruiz", username="ana")
LUIS = SimpleNamespace(id=2, email="luis@x.com", first_name="", last_name="", username="luis")


class _Db:
    borradas = 0

    async def execute(self, *_):
        self.borradas += 1

    async def commit(self):
        pass


@pytest.fixture
def nube(monkeypatch):
    """Un Supabase de mentira con lo que usa el tablón."""
    filas: dict[str, dict] = {}
    pedidas = []

    async def llamar(metodo, *, params=None, json=None):
        pedidas.append(metodo)
        params = params or {}
        if metodo != "GET":
            A._version += 1
        if metodo == "POST":
            f = {"id": f"q{len(filas) + 1}", "created_at": datetime.now(timezone.utc).isoformat(), "resolved": False, "respuesta_nawar": None, "edit_token": "secreto", **json}
            filas[f["id"]] = f
            return httpx.Response(201, json=[f])
        mias = [
            f
            for f in filas.values()
            if params.get("id", f"eq.{f['id']}") == f"eq.{f['id']}"
            and (params.get("resolved") != "is.false" or not f["resolved"])
            and params.get("author_email", f"eq.{f['author_email']}") == f"eq.{f['author_email']}"
        ]
        if metodo == "PATCH":
            for f in mias:
                f.update(json)
        if metodo == "DELETE":
            for f in mias:
                filas.pop(f["id"])
        return httpx.Response(200, json=mias)

    monkeypatch.setattr(A, "_llamar", llamar)
    T._cache["version"] = -1
    return SimpleNamespace(filas=filas, pedidas=pedidas)


async def test_se_publica_con_la_cuenta_y_el_correo_no_sale(nube):
    nueva = await T.crear(ANA, "  ¿De   o het? ", "No me sale", "gramatica")
    assert nueva["mia"] and nueva["title"] == "¿De o het?" and nueva["author_name"] == "Ana Ruiz"
    assert nube.filas["q1"]["author_email"] == "Ana@x.com"
    for quien, mia in (("ana@x.com", True), ("luis@x.com", False)):
        (c,) = await T.tablon(quien)
        assert c["mia"] is mia
        assert "x.com" not in str(c) and "secreto" not in str(c)
    # Quien la ha bloqueado no la ve.
    assert await T.tablon("luis@x.com", {"ana@x.com"}) == []


@pytest.mark.parametrize("datos", [("", "x", "gramatica"), ("t", " ", "gramatica"), ("t", "x", "inventada")])
async def test_no_se_publica_a_medias(nube, datos):
    with pytest.raises(HTTPException) as e:
        await T.crear(ANA, *datos)
    assert e.value.status_code == 400 and not nube.filas


async def test_cada_uno_lo_suyo_y_solo_sin_responder(nube):
    db = _Db()
    await T.crear(ANA, "Uno", "a", "metodo")
    for mal in (T.editar("q1", LUIS.email, "Otro", "b", "metodo"), T.borrar("q1", LUIS.email, db)):
        with pytest.raises(HTTPException) as e:
            await mal
        assert e.value.status_code == 403
    # Da igual cómo esté escrito su correo.
    assert (await T.editar("q1", "ana@x.com", "Dos", "b", "tecnico"))["title"] == "Dos"
    nube.filas["q1"].update(resolved=True, respuesta_nawar="Así")
    for mal in (T.editar("q1", ANA.email, "Tres", "c", "metodo"), T.borrar("q1", ANA.email, db)):
        with pytest.raises(HTTPException) as e:
            await mal
        assert e.value.status_code == 409
    nube.filas["q1"].update(resolved=False)
    await T.borrar("q1", ANA.email, db)
    assert not nube.filas and db.borradas == 1
    with pytest.raises(HTTPException) as e:
        await T.borrar("q1", ANA.email, db)
    assert e.value.status_code == 404


async def test_la_copia_se_tira_al_cambiar_algo(nube):
    await T.crear(ANA, "Uno", "a", "metodo")
    await T.tablon("")
    antes = len(nube.pedidas)
    await T.tablon("")
    assert len(nube.pedidas) == antes
    await T.editar("q1", ANA.email, "Dos", "a", "metodo")
    assert (await T.tablon(""))[0]["title"] == "Dos"


async def test_cambiar_de_correo_no_le_quita_sus_consultas(nube):
    await T.crear(LUIS, "Uno", "a", "metodo")
    assert await T.cambiar_correo("luis@x.com", "nuevo@x.com") == 1
    assert (await T.tablon("nuevo@x.com"))[0]["mia"]


def test_tope_del_dia():
    ahora = datetime(2026, 12, 26, 12, tzinfo=timezone.utc)
    f = lambda h: {"author_email": "ana@x.com", "created_at": (ahora - timedelta(hours=h)).isoformat()}  # noqa: E731
    assert T.cuantas_hoy([f(1), f(23), f(25)], "ana@x.com", ahora) == 2
