"""La casa del reto (30/12/2026): la semana antes de los datos, y la cuenta."""

import pytest
from sqlmodel import select

from src.db.contact_event import ContactEvent  # noqa: F401
from src.db.reto import RetoSemana
from src.db.user_organizations import UserOrganization
from src.db.users import User
from src.services.reto import cuenta as K
from src.services.reto import reto as R
from src.services.reto import situaciones as S

CASA = {"casa": True, "motivo": "familia", "trabajo": "horeca", "bloqueo": "blanco", "decir": "va", "anos": 3, "hora": 21, "pacto": True, "ahora": "Quiero dejar de depender"}
CLAVE = "Encender7dias!"


@pytest.fixture
def correos(monkeypatch):
    lista = []
    monkeypatch.setattr(R, "_mandar_casa", lambda email, nombre, nueva: lista.append((email, nueva)))
    monkeypatch.setattr(R, "_mandar_enlace", lambda *a, **k: lista.append(("enlace", a[0])))
    monkeypatch.setattr(R, "_secreto", lambda: "secreto-de-prueba-largo-de-verdad-123")
    monkeypatch.setattr(R, "hoy_nl", lambda: "2027-01-12")
    return lista


def test_cada_sitio_tiene_sus_dos_dias_y_sus_frases():
    for m in R.MOTIVOS:
        dias = R.armar("Luz", {**CASA, "motivo": m["id"]})
        assert dias[3]["titulo"] != dias[5]["titulo"] and dias[3]["nl"] != dias[5]["nl"]
        for d in dias:
            assert d["aprendes"] and len({f["nl"] for f in d["frases"]}) == len(d["frases"])
    assert set(S.OFICIOS) == {t[0] for t in R.TRABAJOS}
    # Familia es familia: se habla de los tuyos, con su vocabulario.
    d4 = R.armar("Luz", CASA)[3]
    assert "de schoonmoeder" in d4["extra"]["palabras"] and d4["frases"][0]["nl"] == "Waarom lachen jullie?"
    # Lo que le frena, lo primero del día 2.
    assert R.armar("Luz", CASA)[1]["frases"][0]["nl"] == "Even denken…"


def test_la_semana_antes_de_dejar_los_datos():
    p = R.previa(CASA)
    assert [d["n"] for d in p["dias"]] == list(range(1, 8)) and p["total"] >= 35
    assert "horeca" in p["dias"][2]["aprendes"] and p["dias"][3]["titulo"] == "Hablar de la familia"
    assert "Ana" not in str(p)
    assert R.previa(None)["dias"]


async def test_apuntarse_con_contrasena(db, correos):
    datos = {"nombre": "Luz Díaz", "email": "luz@ejemplo.com", "telefono": "+31 6 1234 5678", "respuestas": CASA}
    with pytest.raises(R.RetoError):
        await R.empezar({**datos, "clave": "corta"}, db)
    r = await R.empezar({**datos, "clave": CLAVE}, db)
    assert correos == [("luz@ejemplo.com", True)]
    u = (await db.execute(select(User).where(User.email == "luz@ejemplo.com"))).scalars().one()
    assert u.signup_method == "reto" and not u.email_verified and u.password != CLAVE
    # Tiene cuenta, pero no es de la escuela.
    assert not (await db.execute(select(UserOrganization).where(UserOrganization.user_id == u.id))).first()

    plan = await R.leer(r["token"], db)
    assert plan["sin_origen"] and plan["por_confirmar"] and plan["motivo"] == "familia"
    plan = await R.contestar(r["token"], {"origen": "peru", "ciudad": "Gouda", "vive": "nl"}, db)
    # Decir de dónde es no borra lo demás.
    assert not plan["sin_origen"] and plan["motivo"] == "familia" and plan["dias"][0]["frases"][1]["nl"] == "Ik kom uit Peru."
    assert R.resumen(await R._la_fila("luz@ejemplo.com", db))["ahora"] == "Quiero dejar de depender"

    await R.terminar_dia(r["token"], 1, db)
    # Al día siguiente, sin confirmar el correo, el 2 no se abre.
    R.hoy_nl = lambda: "2027-01-13"
    assert not (await R.leer(r["token"], db))["dias"][1]["abierto"]
    with pytest.raises(R.RetoError):
        await R.terminar_dia(r["token"], 2, db)
    with pytest.raises(R.RetoError):
        await K.confirmar(r["token"], db)  # su enlace personal no sirve para confirmar
    assert R.email_de(await K.confirmar(K.firma_de("luz@ejemplo.com"), db)) == "luz@ejemplo.com"
    assert (await R.leer(r["token"], db))["dias"][1]["abierto"]
    assert R.email_de(await R.mio(" Luz@ejemplo.com", db)) == "luz@ejemplo.com" and await R.mio("otra@ejemplo.com", db) == ""


async def test_quien_ya_tenia_cuenta_no_cambia_su_contrasena(db, correos):
    db.add(User(username="ana", email="ana@ejemplo.com", password="la-suya", user_uuid="user_ana", first_name="Ana", last_name="", email_verified=True))
    await db.commit()
    r = await R.empezar({"nombre": "Otra", "email": "ana@ejemplo.com", "telefono": "+31612345678", "respuestas": CASA, "clave": CLAVE}, db)
    u = (await db.execute(select(User).where(User.email == "ana@ejemplo.com"))).scalars().one()
    assert u.password == "la-suya" and correos == [("ana@ejemplo.com", False)]
    fila = (await db.execute(select(RetoSemana))).scalars().one()
    assert fila.confirmado == "" and "cuenta" not in str(r)


def test_al_pagar_sin_confirmar_la_contrasena_deja_de_valer():
    u = User(username="x", email="x@ejemplo.com", password="puesta-por-otro", signup_method="reto", first_name="", last_name="")
    assert K.al_pagar(u) and u.password != "puesta-por-otro" and u.email_verified
    b = User(username="y", email="y@ejemplo.com", password="suya", signup_method="reto", email_verified=True, first_name="", last_name="")
    assert not K.al_pagar(b) and b.password == "suya"


@pytest.mark.asyncio
async def test_la_casa_se_abre_con_el_boton_del_reto(monkeypatch):
    """Un solo botón: abierto el reto, se abre la casa. Cerrado, solo quien está en pruebas."""
    from src.routers import reto as ruta

    abierto, prueba = {"v": False}, {"v": False}

    async def ajustes(_db):
        return {"abierto": abierto["v"], "salida": "", "videos": {}, "correos_systeme": False}

    async def en_pruebas(_u, _db):
        return prueba["v"]

    monkeypatch.setattr(ruta.A, "ajustes", ajustes)
    monkeypatch.setattr(ruta, "_en_pruebas", en_pruebas)
    assert (await ruta.api_estado(None, None))["casa"] is False
    prueba["v"] = True
    assert (await ruta.api_estado(None, None))["casa"] is True
    abierto["v"], prueba["v"] = True, False
    assert (await ruta.api_estado(None, None))["casa"] is True


def test_el_enlace_personal_lleva_a_la_casa():
    assert "/auth/reto?t=" in R.url_del_reto("abc")


def test_lo_que_conto_en_una_frase_y_por_quien_empezar():
    base = {**CASA, "trajo": "amor", "vive": "nl", "anos": 4, "trabajo": "zorg", "motivo": "medico", "escena": "Habló otra persona por mí", "probado": "app", "ahora": "trabajo"}
    r = R.limpiar_respuestas(base)
    assert R.en_una_frase(r) == "Vino por: el amor · 4 años aquí · Sanidad o cuidados · La última vez: el médico y la farmacia («Habló otra persona por mí») · Probó: una app · Quiere un trabajo mejor"
    assert R.prioridad(r) == "alta"
    assert R.prioridad(R.limpiar_respuestas({**base, "ahora": "curiosidad"})) == "baja"
    assert R.prioridad(R.limpiar_respuestas({**base, "anos": 0})) == "media"
    assert R.prioridad(R.limpiar_respuestas({**base, "anos": 0, "probado": "curso"})) == "alta"
    # Quien aún no se ha mudado: ni años, ni «vivo en Países Bajos».
    fuera = {**base, "trajo": "fuera", "vive": "fuera", "ahora": "fecha"}
    f = R.limpiar_respuestas(fuera)
    assert R.prioridad(f) == "media" and "4 años" not in R.en_una_frase(f) and R.en_una_frase(f).startswith("Aún no se ha mudado")
    assert "Ik woon nog niet in Nederland." in R.previa(fuera)["final"]["nl"]
    # Los de antes de este cambio, y lo que no se conoce, sin inventar nada.
    assert R.en_una_frase(R.limpiar_respuestas(CASA)) == "" and R.prioridad(R.limpiar_respuestas(CASA)) == ""
    assert R.limpiar_respuestas({"trajo": "x", "probado": "y"})["trajo"] == ""


def test_la_pantalla_y_el_servidor_hablan_de_lo_mismo():
    import re
    from pathlib import Path

    ts = (Path(__file__).parents[4] / "web/lib/nawar/casa/preguntas.ts").read_text()
    voces = (Path(__file__).parents[4] / "web/lib/nawar/casa/voces.ts").read_text()

    def ids(nombre: str) -> set:
        return set(re.findall(r"^  \['(\w+)'", ts.split(f"export const {nombre}:")[1].split("\n]")[0], re.M))

    assert ids("TRAJO") == set(R.TRAJO) and ids("PROBADO") == set(R.PROBADO)
    assert ids("AHORAS") == set(R.AHORA) and ids("AHORAS_FUERA") <= set(R.AHORA)
    assert ids("OFICIOS") == {t[0] for t in R.TRABAJOS}
    for i in ids("TRAJO") - {"fuera"}:
        assert f"'anos.{i}':" in voces
    for i in ids("PROBADO"):
        assert f"'oido.{i}':" in voces
