"""La página «Tareas» (24/12/2026, services/tareas/pagina.py): el banco, la
semana, quién corrige, los 12 estándares y lo que ve el alumno."""

import json

import src.db.acceso_persona  # noqa: F401 (la tabla)
import src.db.opdracht  # noqa: F401 (la tabla)
import pytest
from src.db.exercise_attempts import ExerciseAttempt
from src.db.organization_config import OrganizationConfig
from src.services.equipo import monitores as M
from src.services.opdracht.banco import BANCO
from src.services.panel import tandas
from src.services.tareas import pagina as PG
from src.services.tareas import rubrica as R
from src.services.tareas import tareas as T
from src.tests.services.test_tareas import _clase_con_semana, contenido  # noqa: F401

BIEN = {"tarea": 2, "vocabulario": 2, "gramatica": 2, "comunicacion": 2}
FLOJO = {"tarea": 1, "vocabulario": 1, "gramatica": 1, "comunicacion": 1}


def test_todo_el_banco_cabe_en_una_tarea():
    for r in BANCO:
        t = PG.tarea_de_reto(r)
        assert t["clave"] == r["clave"] and t["situacion"] and 2 <= len(t["incluir"]) <= R.MAX_INCLUIR, r["clave"]
        assert t["estandares"] == sorted(r["estandares"]), r["clave"]
        assert all(len(x) < 240 for x in t["incluir"]) and len(t["formato"]) <= 120, r["clave"]
        # Nada cortado: el formato y las frases llegan enteros.
        assert t["formato"][-1] != "(" and len(t["frases"]) == min(len(r["frases"]), R.MAX_FRASES), r["clave"]
        assert len(R.texto_de(t)) < 4000
    tipos = {PG.tarea_de_reto(r)["tipo"] for r in BANCO}
    assert tipos == {"escrita", "oral", "interaccion"}


def test_los_estandares():
    # 2 pruebas distintas de nivel 2 o 3 = logrado; alguna = en camino.
    assert [PG.estado_de(x) for x in ([], [0], [2], [2, 1], [2, 1, 3])] == ["sin-pruebas", "en-camino", "en-camino", "en-camino", "logrado"]
    # Luisteren y Lezen: 80 % logrado, 60 % en camino; a medias no cuenta.
    p = PG.prueba_de_ejercicio("les-1-voorstellen-luisteren", 8, 10, [], "2027-01-05T10:00:00")
    assert p["estandares"] == [1, 2] and p["nivel"] == 2 and p["leccion"] == "les-1-voorstellen" and p["nota"] == "8/10"
    assert PG.prueba_de_ejercicio("x-lezen", 6, 10, [], "")["nivel"] == 1
    assert PG.prueba_de_ejercicio("x-lezen", 5, 10, [], "")["nivel"] == 0
    assert PG.prueba_de_ejercicio("x-lezen", 9, 10, [PG.A_MEDIAS], "") is None
    assert PG.prueba_de_ejercicio("x-vocabulary", 9, 10, [], "") is None and PG.prueba_de_ejercicio("x-lezen", 0, 0, [], "") is None
    e = PG.estandares_de([p, p])
    assert len(e) == 12 and e["1"] == e["2"] == "logrado" and e["3"] == "sin-pruebas"


def test_de_que_clase_cuelgan():
    clases = [{"uuid": "a", "nombre": "Conversatieles"}, {"uuid": "b", "nombre": "Masterclass"}, {"uuid": "c", "nombre": "Spreekclub"}]
    assert PG.elegir_clase(clases, "")["uuid"] == "b"
    assert PG.elegir_clase(clases, "course_c")["uuid"] == "c"
    assert PG.elegir_clase(clases, "borrada")["uuid"] == "b"
    assert PG.elegir_clase([], "") is None


def test_que_corrige_el_monitor():
    assert M.la_corrige_el_monitor("Spreekclub", False)
    assert not M.la_corrige_el_monitor("Masterclass", False)
    assert M.la_corrige_el_monitor("Masterclass", True)
    assert not M.la_corrige_el_monitor("Conversatieles", True)


def test_la_tarjeta_del_alumno():
    f = lambda i, estado, limite, vista=False: {"tarea_id": i, "estado": estado, "limite": limite, "vista": vista, "corregida_at": f"2027-01-0{i}"}
    hoy = "2027-01-06"
    assert PG.tarjeta_del_alumno([], hoy) is None
    assert PG.tarjeta_del_alumno([f(1, "pendiente", "2027-01-05")], hoy) is None  # fuera de plazo
    assert PG.tarjeta_del_alumno([f(1, "entregada", "2027-01-10"), f(2, "pendiente", "2027-01-10")], hoy)["tarea_id"] == 2
    assert PG.tarjeta_del_alumno([f(2, "pendiente", "2027-01-10"), f(3, "corregida", "2027-01-03")], hoy)["tarea_id"] == 3
    assert PG.tarjeta_del_alumno([f(3, "corregida", "2027-01-03", True)], hoy) is None


async def _config(db, org, activo=True):
    fila = OrganizationConfig(org_id=org.id, config={"salas": {"mc": {"directo": True}}}, creation_date="x", update_date="x")
    db.add(fila)
    await db.commit()
    await R.poner_activo(org.id, activo, "", db)
    return fila


async def test_de_principio_a_fin(db, org, monkeypatch, contenido):  # noqa: F811
    monkeypatch.setattr(tandas, "hoy_nl", lambda ahora=None: "2026-11-04")
    c = await _clase_con_semana(db, org)
    await _config(db, org, activo=False)
    s = (await T.crear_semana(org.id, c, {"chapter_uuid": "chapter_kleding", "tema": "De kleding", "fecha": "2026-11-02"}, "Rida", db))["semana"]
    p = await PG.semana(org.id, "2026-11-04", True, db)
    assert p["clase"]["uuid"] == "mc" and p["lunes"] == "2026-11-02" and p["alumnos"] == 2 and p["dia"] == "lunes"
    assert [x["id"] for x in p["sesiones"]] == [s["id"]] and not p["sesiones"][0]["rubrica"]
    assert len(p["banco"]) == len(BANCO) and p["banco"][0]["revisado_por"] == ""
    assert (await PG.semana(org.id, "2026-11-10", False, db))["sesiones"] == []
    assert (await PG.semana(org.id, "", False, db))["banco"] == []  # a quien no la pone, no le llega

    # Poner una del banco, y cambiarla por otra: el enunciado sigue a la tarea.
    t = await T.tarea(s["id"], db)
    uno, dos = p["banco"][0]["tarea"], p["banco"][1]["tarea"]
    await T.guardar_rubrica_tarea(t, uno, db)
    assert t.enunciado == R.texto_de(uno)
    await T.guardar_rubrica_tarea(t, dos, db)
    assert t.enunciado == R.texto_de(dos)
    p = await PG.semana(org.id, "", True, db)
    assert p["sesiones"][0]["rubrica"]["clave"] == dos["clave"] and p["banco"][1]["usada"] == "2026-11-02"
    # Un enunciado escrito a mano no se toca.
    t.enunciado = "Mío"
    await T.guardar_rubrica_tarea(t, uno, db)
    assert t.enunciado == "Mío"

    # Apagada (28/12/2026): el alumno no ve nada, ni la tarea de siempre ni la
    # rúbrica; quien está en la lista de pruebas la ve y la entrega.
    async def en_pruebas(user_id, org_id, db_):
        return user_id == 8

    monkeypatch.setattr("src.services.novedades.novedades.en_pruebas", en_pruebas)
    await T.guardar_rubrica_tarea(t, {}, db)
    t.enunciado = ""
    await T.guardar_rubrica_tarea(t, uno, db)
    assert R.es_de_rubrica(t)
    assert (await PG.para_el_alumno(org.id, 7, db))["tarea"] is None and await PG.avisos_de_tarea(org.id, 7, db) == []
    assert (await PG.para_el_alumno(org.id, 8, db))["tarea"]["tarea_id"] == s["id"]
    curso = await T.curso_de("mc", db)
    una = lambda datos: next(x for x in datos["semanas"] if x["id"] == s["id"])  # noqa: E731
    nada, algo = una(await T.semanas_para_alumno(curso, 7, db)), una(await T.semanas_para_alumno(curso, 8, db))
    assert not nada["tiene_tarea"] and nada["enunciado"] == "" and nada["tarea"]["estado"] == "sin-tarea" and algo["tiene_tarea"]
    assert not (await T.tarea_para(t, curso, 7, db))["tiene_tarea"] and (await T.tarea_para(t, curso, 8, db))["tiene_tarea"]
    with pytest.raises(T.TareaError):
        await T.entregar(t, 7, "Hoi!", None, 0, False, db)
    # Una tarea de antes, escrita a mano, la siguen viendo todos.
    t.enunciado = "Mío"
    assert una(await T.semanas_para_alumno(curso, 7, db))["enunciado"] == "Mío"
    t.enunciado = R.texto_de(uno)
    await R.poner_activo(org.id, True, "", db)
    tarjeta = (await PG.para_el_alumno(org.id, 7, db))["tarea"]
    assert tarjeta["tarea_id"] == s["id"] and tarjeta["estado"] == "pendiente" and tarjeta["limite"] == "2026-11-09"  # hasta el lunes
    assert (await PG.avisos_de_tarea(org.id, 7, db))[0]["url"] == f"/tarea/{s['id']}"
    assert (await PG.para_el_alumno(org.id, 9, db))["tarea"] is None  # no ve esa clase

    e = (await T.entregar(t, 7, "Hoi!", None, 0, False, db))["entrega"]
    assert await PG.avisos_de_tarea(org.id, 7, db) == []
    eq = await T.avisos_equipo(org.id, False, db)
    assert eq[0]["url"] == "/equipo/tareas?ver=corregir"
    fila = await T.entrega(e["id"], db)
    await T.puntuar_entrega(fila, BIEN, "Miguel", db)
    prog = await PG.progreso(org.id, db)
    ana, luis = prog["alumnos"]
    assert ana["pruebas"] == []  # puntuada pero sin marcar corregida: aún no cuenta
    await T.corregir(fila, "Goed!", None, 0, 1, "Miguel", db)
    assert (await PG.para_el_alumno(org.id, 7, db))["tarea"]["estado"] == "corregida"

    # El progreso: la nota de la semana, los estándares y sus pruebas.
    db.add(ExerciseAttempt(user_id=7, section_key="les-1-lezen", score=9, total=10, failed_labels=["x"], date="2026-11-03T10:00:00"))
    db.add(ExerciseAttempt(user_id=7, section_key="les-2-lezen", score=8, total=10, failed_labels=[], date="2026-11-04T10:00:00"))
    await db.commit()
    prog = await PG.progreso(org.id, db)
    ana, luis = prog["alumnos"]
    assert ana["nombre"] == "Ana" and ana["notas"][str(s["id"])]["total"] == 8 and ana["entregadas"] == 1 and ana["de"] == 1
    assert ana["estandares"]["3"] == "logrado" and ana["estandares"][str(uno["estandares"][0])] == "en-camino" and ana["logrados"] == 2
    assert luis["notas"][str(s["id"])]["estado"] == "pendiente" and luis["logrados"] == 0
    assert "email" not in ana and "telefono" not in json.dumps(prog)


async def test_la_clase_no_se_pierde_al_encender(db, org):
    await _config(db, org)
    await R.poner_clase(org.id, "abc", db)
    assert (await R.poner_activo(org.id, False, "", db))["clase"] == "abc"
    cfg = await R.config(org.id, db)
    assert cfg["activo"] is False and cfg["clase"] == "abc"
