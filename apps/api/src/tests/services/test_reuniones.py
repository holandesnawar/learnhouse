"""Las reuniones del equipo: proponer horas, contestar por el enlace, confirmar,
mover y cancelar. Sin mandar ningún correo de verdad."""

import asyncio
import json
from datetime import datetime, timedelta, timezone

import pytest
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.ext.compiler import compiles
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.reuniones import Reunion
from src.db.users import User
from src.services.equipo import reuniones as R
from src.services.equipo.equipo import EquipoError
from src.services.users.emails import send_reunion_email


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


AHORA = datetime(2026, 12, 28, 12, tzinfo=timezone.utc)
MANANA = (datetime.now() + timedelta(days=3)).strftime("%Y-%m-%d")


def test_horas_de_paises_bajos():
    assert R.momento("2027-01-05T18:00") == datetime(2027, 1, 5, 17, tzinfo=timezone.utc)
    assert R.momento("2027-07-05T18:00") == datetime(2027, 7, 5, 16, tzinfo=timezone.utc)
    assert R.dia_y_hora("2027-01-05T18:00", 30) == "martes 5 de enero, de 18:00 a 18:30"
    assert R.hora_ok("mañana a las 6") == "" and R.momento("") is None


def test_las_opciones_conservan_sus_votos_al_cambiar():
    o = R.limpiar_opciones(["2027-01-06T10:00", "2027-01-05T18:00", "2027-01-05T18:00", "nada"], ahora=AHORA)
    assert [x["inicio"] for x in o] == ["2027-01-05T18:00", "2027-01-06T10:00"]
    n = R.limpiar_opciones(["2027-01-06T10:00", "2027-01-07T09:00"], o, AHORA)
    assert n[0]["id"] == o[1]["id"] and n[1]["id"] not in {x["id"] for x in o}
    with pytest.raises(EquipoError):
        R.limpiar_opciones(["2026-12-01T10:00"], ahora=AHORA)


def test_la_mejor_hora_es_la_que_menos_no_tiene():
    o = [{"id": "1", "inicio": "a"}, {"id": "2", "inicio": "b"}, {"id": "3", "inicio": "c"}]
    resp = {"u1": {"votos": {"1": "si", "2": "si", "3": "no"}}, "u2": {"votos": {"1": "no", "2": "quizas", "3": "si"}}, "u9": {"votos": {"3": "si"}}}
    r = R.resumen_votos(o, resp, ["u1", "u2"])
    assert [x["mejor"] for x in r] == [False, True, False] and r[1]["quizas"] == 1
    assert not any(x["mejor"] for x in R.resumen_votos(o, {}, ["u1"]))


def test_el_evento_del_calendario():
    r = Reunion(id=7, org_id=1, titulo="Preparar enero, con todos; ya", notas="Uno\nDos " + "á" * 90, lugar="https://meet.google.com/abc", inicio="2027-01-05T18:00", duracion=45, estado="confirmada", secuencia=2)
    t = R.ics_de(r, AHORA)
    assert "DTSTART:20270105T170000Z" in t and "DTEND:20270105T174500Z" in t and "SEQUENCE:2" in t and "METHOD:PUBLISH" in t
    assert "SUMMARY:Preparar enero\\, con todos\\; ya" in t and "Uno\\nDos" in t
    assert all(len(x.encode()) <= 75 for x in t.split("\r\n"))
    r.estado = "cancelada"
    assert "METHOD:CANCEL" in R.ics_de(r) and "STATUS:CANCELLED" in R.ics_de(r)
    assert "20270105T170000Z%2F20270105T174500Z" in R.google_de(r).replace("/", "%2F")


def test_el_enlace_es_de_una_persona():
    t = R.token_de(7, "u3", "s")
    assert R.del_token(t, "s") == (7, "u3") and R.del_token(t, "otro") == (0, "") and R.del_token("x", "s") == (0, "")
    from src.services.payments.enlace import firmar

    assert R.del_token(firmar({"t": "pagar", "r": 7, "k": "u3"}, "s"), "s") == (0, "")


def test_los_correos_dicen_lo_que_toca():
    base = {"titulo": "Preparar <enero>", "de": "Rida", "notas": "", "lugar": "https://meet.google.com/abc", "cuando": "martes 5 de enero, de 18:00 a 18:30", "opciones": [], "url": "https://x/auth/reunion?r=1", "google": "https://calendar.google.com/x", "mejor": ""}
    p = send_reunion_email("a@b.nl", {**base, "que": "propuesta", "cuando": "", "opciones": ["lunes 4", "martes 5"]}, preview=True)
    assert "Decir qué horas me van" in p["html"] and "martes 5" in p["html"] and "<enero>" not in p["html"]
    u = send_reunion_email("a@b.nl", {**base, "que": "propuesta", "cuando": "", "opciones": ["jueves 7 de enero, de 18:00 a 18:30"]}, preview=True)
    assert u["subject"] == "Rida te propone una reunión: jueves 7 de enero, de 18:00 a 18:30" and "Confirmada" not in u["html"]
    assert all(x in u["html"] for x in ("Acepto", "No puedo", "Propongo otra hora", "r=1&amp;a=si", "r=1&amp;a=otra"))
    o = send_reunion_email("a@b.nl", {**base, "que": "otra-hora", "quien": "Paul", "otra": "viernes 8", "opciones": ["jueves 7"]}, preview=True)
    assert o["subject"] == "Paul propone otra hora: viernes 8" and "Acepto" not in o["html"]
    c = send_reunion_email("a@b.nl", {**base, "que": "confirmada"}, "BEGIN", preview=True)
    assert "Decir si voy" in c["html"] and "Google Calendar" in c["html"] and "18:00" in c["subject"]
    assert "No tienes que hacer nada" in send_reunion_email("a@b.nl", {**base, "que": "cancelada"}, preview=True)["html"]
    assert "Elegir la hora" in send_reunion_email("a@b.nl", {**base, "que": "listos", "mejor": "martes 5"}, preview=True)["html"]


def test_de_la_propuesta_a_la_reunion(monkeypatch):
    avisos: list = []
    monkeypatch.setattr(R, "avisar", lambda r, que, claves=None: avisos.append((que, claves)))
    monkeypatch.setattr(R, "_secreto", lambda: "s")

    async def equipo(org_id, db):
        return [{"id": 1, "nombre": "Rida Nawar"}, {"id": 2, "nombre": "Paul Plaat"}, {"id": 3, "nombre": "Luna Zegers"}]

    monkeypatch.setattr("src.services.equipo.procesos.miembros", equipo)

    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(lambda c: [t.__table__.create(c) for t in (User, Reunion)])
        fab = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
        async with fab() as db:
            for i, n in ((1, "Rida"), (2, "Paul"), (3, "Luna"), (9, "Alumna")):
                db.add(User(id=i, username=n, first_name=n, last_name="", email=f"{n.lower()}@x.nl", user_uuid=n, password="", creation_date="", update_date=""))
            await db.commit()
            rida = await db.get(User, 1)
            horas = [f"{MANANA}T10:00", f"{MANANA}T18:00"]
            # Un alumno no se puede invitar por su cuenta; quien la crea no se invita a sí mismo.
            r = await R.crear(1, {"titulo": "Enero", "personas": [1, 2, 3, 9], "invitados": ["Fuera@X.nl", "paul@x.nl"], "opciones": horas}, rida, db)
            assert [p["nombre"] for p in json.loads(r.personas)] == ["Luna Zegers", "Paul Plaat", "fuera@x.nl"]
            assert r.estado == "propuesta" and avisos == [("propuesta", None)]

            # Mirar no contesta. Contestar una sola hora cierra la respuesta.
            enlace = R.token_de(r.id, "u2", "s")
            assert not (await R.ver_por_enlace(enlace, db))["contestado"]
            d = await R.contestar_por_enlace(enlace, {"2": "si"}, "", db)
            assert d["contestado"] and d["votos"] == {"1": "no", "2": "si"} and d["nombre"] == "Paul"
            assert R.a_dict(r, 3)["me_toca"] and R.a_dict(r, 3)["personas"][0]["email"] == "" and not R.a_dict(r, 2)["me_toca"]
            assert [a["title"] for a in R.avisos_de([r], 3, "/x")] == ["Rida te propone una reunión"] and R.avisos_de([r], 1, "/x") == []

            await R.contestar(r.id, "u3", {"1": "si", "2": "quizas"}, "", db, 1)
            with pytest.raises(EquipoError):
                await R.contestar(r.id, "u9", {"1": "si"}, "", db, 1)
            assert len(avisos) == 1
            await R.contestar(r.id, "efuera@x.nl", {"2": "si"}, "", db)
            assert avisos[-1] == ("listos", None)
            assert [a["title"] for a in R.avisos_de([r], 1, "/x")] == ["Ya han contestado todos"]

            # Solo la lleva quien la creó o la dirección.
            with pytest.raises(EquipoError):
                await R.confirmar(1, r.id, "2", 2, False, db)
            r = await R.confirmar(1, r.id, "2", 1, False, db)
            assert r.estado == "confirmada" and r.inicio == horas[1] and avisos[-1] == ("confirmada", None)
            va = {p["nombre"]: p["va"] for p in R.a_dict(r, 1)["personas"]}
            assert va == {"Luna Zegers": "", "Paul Plaat": "si", "fuera@x.nl": "si"}

            # Otra hora: se avisa, el evento sube de versión y hay que volver a decir si se va.
            r = await R.cambiar(1, r.id, {"opciones": [f"{MANANA}T19:00"]}, 1, False, db)
            assert r.secuencia == 1 and avisos[-1][0] == "cambio" and R.a_dict(r, 2)["me_toca"]
            # Cambiar solo las notas no molesta a nadie.
            n = len(avisos)
            await R.cambiar(1, r.id, {"notas": "Traed ideas"}, 1, False, db)
            assert len(avisos) == n
            await R.cancelar(1, r.id, 7, True, db)
            assert avisos[-1][0] == "cancelada" and (await R.listar(1, 1, True, db))["reuniones"] == []
            assert (await R.ver_por_enlace(enlace, db))["estado"] == "cancelada"

            # Una sola hora: también es una propuesta. Se confirma sola al aceptar todos.
            r = await R.crear(1, {"titulo": "Ya", "personas": [2, 3], "opciones": [horas[0]], "lugar": "https://meet.google.com/a"}, rida, db)
            assert r.estado == "propuesta" and r.inicio == "" and avisos[-1] == ("propuesta", None)
            assert (await R.listar(1, 1, False, db))["lugar_habitual"].endswith("/a")
            assert "te propone una reunión" in R.avisos_de([r], 2, "/x")[0]["title"] and "10:00" in R.avisos_de([r], 2, "/x")[0]["excerpt"]
            await R.contestar(r.id, "u2", {"1": "si"}, "", db, 1)
            assert avisos[-1] == ("propuesta", None)
            r = await R.contestar(r.id, "u3", {"1": "si"}, "", db, 1)
            assert r.estado == "confirmada" and r.inicio == horas[0] and avisos[-2:] == [("confirmada", None), ("aceptada", None)]
            assert all(p["va"] == "si" for p in R.a_dict(r, 1)["personas"])

            # Otra hora: le llega a quien la creó, la pasa ahí y vuelve a ser una propuesta.
            r = await R.crear(1, {"titulo": "Otra", "personas": [2, 3], "opciones": [horas[0]]}, rida, db)
            enlace = R.token_de(r.id, "u2", "s")
            for mala in ("mañana", "2020-01-01T10:00", horas[0]):
                with pytest.raises(EquipoError):
                    await R.contestar_por_enlace(enlace, None, "", db, mala)
            d = await R.contestar_por_enlace(enlace, None, "", db, horas[1])
            assert d["propone"] == horas[1] and d["contestado"] and avisos[-1] == ("otra-hora", ["u2"])
            assert R.avisos_de([r], 1, "/x")[0]["title"] == "Paul Plaat propone otra hora"
            assert "18:00" in R.datos_del_correo(r, "otra-hora", "", quien="u2")["otra"]
            r = await R.cambiar(1, r.id, {"opciones": [horas[1]]}, 1, False, db)
            assert r.estado == "propuesta" and avisos[-1] == ("mas-horas", ["u3", "u2"])
            assert not R.a_dict(r, 2)["me_toca"] and R.a_dict(r, 3)["me_toca"] and not any(p["propone"] for p in R.a_dict(r, 1)["personas"])
            r = await R.contestar(r.id, "u3", {json.loads(r.opciones)[0]["id"]: "no"}, "", db, 1)
            assert r.estado == "propuesta" and avisos[-1] == ("listos", None)
            assert R.datos_del_correo(r, "listos", "")["no_pueden"] == ["Luna Zegers"]
            # «Confirmar ya», aunque uno no pueda.
            r = await R.confirmar(1, r.id, json.loads(r.opciones)[0]["id"], 1, False, db)
            assert r.estado == "confirmada" and avisos[-1] == ("confirmada", None)

            # Con una sola persona, pasarla a la hora que propuso ya la confirma.
            r = await R.crear(1, {"titulo": "Dos", "personas": [2], "opciones": [horas[0]]}, rida, db)
            await R.contestar(r.id, "u2", None, "", db, 1, horas[1])
            r = await R.cambiar(1, r.id, {"opciones": [horas[1]]}, 1, False, db)
            assert r.estado == "confirmada" and r.inicio == horas[1] and avisos[-1] == ("confirmada", None)

    asyncio.run(prueba())
