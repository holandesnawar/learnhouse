"""El reto de 7 días, segunda vuelta (26/12/2026): ejercicios, conversaciones,
las dos grabaciones y quién puede probarlo."""

import json

import pytest
from sqlmodel import select

from src.db.contact_event import ContactEvent
from src.db.reto import RetoSemana
from src.services.reto import ajustes as A
from src.services.reto import contenido as C
from src.services.reto import reto as R
from src.services.reto import voz as Z
from src.services.voz import correccion as V

ANA = {"vive": "nl", "ciudad": "Utrecht", "origen": "colombia", "motivo": "medico", "trabajo": "zorg", "nivel": "nada", "bloqueo": "rapido", "tiempo": "ano", "meta": "Ir al médico sin compañía"}


def _todos_los_planes():
    for m in R.MOTIVOS:
        for t in R.TRABAJOS:
            for vive, origen in (("nl", "colombia"), ("be", "espana"), ("fuera", "otro")):
                yield R.armar("Ana", {**ANA, "motivo": m["id"], "trabajo": t[0], "vive": vive, "origen": origen, "ciudad": "" if vive == "be" else "Utrecht"})


def test_cada_dia_trae_ejercicios_que_se_pueden_resolver():
    for dias in _todos_los_planes():
        for d in dias:
            assert d["rida"].strip() and len(d["ejercicios"]) == 6
            for e in d["ejercicios"]:
                assert e["porque"] and e["nl"] and "None" not in e["nl"]
                if e["tipo"] == "ordenar":
                    assert " ".join(e["fichas"]) == e["nl"].rstrip(".!?") and len(e["fichas"]) >= 4
                    continue
                assert len(e["opciones"]) == 3 and len(set(e["opciones"])) == 3
                if e["tipo"] == "hueco":
                    assert e["frase"].count("___") == 1 and e["nl"] == e["frase"].replace("___", e["opciones"][0])
                if e["tipo"] == "responde":
                    assert bool(e["oyes"]) != bool(e["pasa"]) and bool(e["oyes"]) == bool(e["oyes_es"])
            if d["n"] < 7:
                assert len(d["decir"]) == 2 and 3 <= len(d["charla"]["turnos"]) <= 5
                assert all(t["oyes"] and t["oyes_es"] and t["di"] and t["nl"] for t in d["charla"]["turnos"])
            else:
                assert not d["charla"]


def test_rida_habla_de_lo_que_conto():
    dias = R.armar("Ana", ANA)
    assert "muy rápido" in dias[1]["rida"] and "Ir al médico sin compañía" in dias[6]["rida"]
    # Sin contestar lo nuevo (los de antes), también tiene mensaje.
    assert R.armar("Ana", {"motivo": "dia"})[1]["rida"]
    for grupo, lista in (("tiempo", C.TIEMPOS), ("bloqueo", C.BLOQUEOS), ("motivo", R.MOTIVOS), ("vive", R.VIVE), ("nivel", R.NIVELES)):
        assert set(C.REACCIONES[grupo]) == {x["id"] for x in lista}
    assert set(C.GUIONES) == set(range(1, 8))


def test_lo_que_se_le_entiende_se_mide():
    texto = Z.texto_de("Ana García", ANA)["nl"]
    assert texto == "Hoi, ik ben Ana. Ik kom uit Colombia. Ik woon in Utrecht. Ik spreek Spaans en ik leer Nederlands."
    # Su nombre y su ciudad no cuentan: se transcriben mal.
    assert Z.entendidas(texto, "Hoi, ik ben Hanna. Ik kom uit Colombia, ik woon in Utrech, ik spreek Spaans en ik leer Nederlands", "Ana Utrecht") == (17, 17)
    n, total = Z.entendidas(texto, "hoy ik ben ana ik con out colombia", "Ana Utrecht")
    assert total == 17 and n == 4
    assert Z.entendidas(texto, "", "Ana") == (0, 18)


def test_solo_se_ensena_lo_que_mejora():
    a = {"entendidas": 6, "total": 17, "segundos": 14}
    b = {"entendidas": 15, "total": 17, "segundos": 9}
    c = Z.comparacion({"inicio": a, "fin": b, "mensaje": "Hola"})
    assert c["palabras"] == {"antes": 6, "ahora": 15, "total": 17} and c["segundos"] == {"antes": 14, "ahora": 9}
    # Peor o igual: sin cifras. Más rápido pero peor entendido, tampoco.
    c = Z.comparacion({"inicio": b, "fin": {**a, "segundos": 4}})
    assert c["palabras"] is None and c["segundos"] is None
    assert Z.comparacion({"inicio": a}) is None


def test_los_ajustes_nacen_cerrados():
    assert A.leer(None) == {"abierto": False, "salida": A.SALIDA, "videos": {}, "correos_systeme": False, "casa": False}
    a = A.leer({"reto": {"abierto": "si", "salida": "mal", "videos": {"1": "https://youtu.be/abcdefghijk", "9": "x", "2": "https://malo.com/v"}}})
    assert a == {"abierto": False, "salida": "", "videos": {"1": "https://youtu.be/abcdefghijk"}, "correos_systeme": False, "casa": False}
    assert A.reproductor("https://player.mediadelivery.net/play/675650/de687ced-1111-2222-3333-444455556666").startswith("https://iframe.mediadelivery.net/embed/675650/de687ced")
    assert A.reproductor("javascript:alert(1)") == ""


@pytest.fixture
def _todo(monkeypatch, tmp_path):
    monkeypatch.setattr(R, "_mandar_enlace", lambda *a, **k: None)
    monkeypatch.setattr(R, "_secreto", lambda: "secreto-de-prueba-largo-de-verdad-123")
    monkeypatch.setattr(R, "url_de_la_llamada", lambda *a, **k: "https://ejemplo/llamada")
    monkeypatch.setattr(R, "hoy_nl", lambda: "2027-01-11")
    monkeypatch.setattr(Z, "CARPETA", tmp_path / "reto")
    monkeypatch.setattr(Z, "queda_cupo", lambda email: True)
    dichos = iter(["hoy ik con out colombia", "Hoi ik ben Ana ik kom uit Colombia ik woon in Utrecht ik spreek Spaans en ik leer Nederlands"])

    async def transcribir(audio, mime):
        return next(dichos)

    async def mensaje(*a):
        return "Hoy se te entiende «ik woon in»."

    monkeypatch.setattr(V, "transcribir", transcribir)
    monkeypatch.setattr(Z, "_mensaje_final", mensaje)


DATOS = {"nombre": "Ana García", "email": "ana@ejemplo.com", "telefono": "+31612345678", "respuestas": ANA}


async def test_las_dos_grabaciones(db, _todo, monkeypatch):
    token = (await R.empezar(DATOS, db, salida="2027-01-11"))["token"]
    plan = await Z.guardar(token, "inicio", b"uno", "audio/mp4", 13.4, db)
    assert plan["voz"]["inicio"]["segundos"] == 13.4 and plan["voz"]["comparacion"] is None
    # La del final, el día 7 y no antes.
    with pytest.raises(R.RetoError) as exc:
        await Z.guardar(token, "fin", b"dos", "audio/webm", 8, db)
    assert exc.value.status == 409
    monkeypatch.setattr(R, "hoy_nl", lambda: "2027-01-17")
    plan = await Z.guardar(token, "fin", b"dos", "audio/webm", 8, db)
    c = plan["voz"]["comparacion"]
    assert c["palabras"]["ahora"] == c["palabras"]["total"] and c["segundos"] and "ik woon in" in c["mensaje"]
    # Lo que se le entendió no sale en la vista, y los archivos están en su carpeta.
    assert "dijo" not in json.dumps(plan["voz"]) and len(list(Z.CARPETA.iterdir())) == 2
    fila = (await db.execute(select(RetoSemana))).scalars().one()
    assert Z.ruta(Z.leer_voces(fila.voces), "fin").read_bytes() == b"dos"
    assert Z.ruta({"inicio": {"archivo": "../../secreto.env"}}, "inicio") is None
    assert R.resumen(fila)["se_grabo"] == ["inicio", "fin"] and R.resumen(fila)["meta"] == ANA["meta"]
    # Borrarlas las borra de verdad.
    plan = await Z.borrar(token, db)
    assert plan["voz"]["inicio"] is None and list(Z.CARPETA.iterdir()) == []


async def test_cinco_dias_y_entra_en_matriculas(db, _todo, monkeypatch):
    from src.services.panel.pipeline import en_tablero

    token = (await R.empezar(DATOS, db))["token"]
    monkeypatch.setattr(R, "hoy_nl", lambda: "2027-01-17")
    for n in range(1, 8):
        await R.terminar_dia(token, n, db)
    await R.pulso_la_llamada(token, db)
    tipos = [e.kind for e in (await db.execute(select(ContactEvent))).scalars().all()]
    assert sorted(tipos) == ["reto", "reto-caliente"]
    assert en_tablero({"etapa": "lead", "eventos": [{"kind": "reto-caliente", "when": "2027-01-15"}]})
    assert not en_tablero({"etapa": "lead", "eventos": [{"kind": "reto", "when": "2027-01-11"}]})


async def test_quien_prueba_no_deja_rastro(db, _todo, monkeypatch):
    token = (await R.empezar(DATOS, db, prueba=True, salida="2027-02-01"))["token"]
    # Empieza hoy aunque la salida sea otro día, y lo ve todo abierto.
    plan = await R.leer(token, db, todo=True)
    assert plan["empieza"] == "" and all(d["abierto"] for d in plan["dias"])
    for n in range(1, 8):
        await R.terminar_dia(token, n, db, todo=True)
    await R.pulso_la_llamada(token, db)
    assert (await db.execute(select(ContactEvent))).scalars().all() == []


async def test_antes_de_la_salida_se_espera(db, _todo):
    token = (await R.empezar(DATOS, db, salida="2027-01-18"))["token"]
    plan = await R.leer(token, db)
    assert plan["empieza"] == "2027-01-18" and not any(d["abierto"] for d in plan["dias"])
    # Pero su voz de hoy ya se puede grabar.
    assert (await Z.guardar(token, "inicio", b"uno", "audio/mp4", 9, db))["voz"]["inicio"]


async def test_borrar_el_contacto_borra_el_reto_y_su_voz(db, _todo):
    token = (await R.empezar(DATOS, db))["token"]
    await Z.guardar(token, "inicio", b"uno", "audio/mp4", 9, db)
    assert await Z.borrar_de("Ana@ejemplo.com", db) == 1
    await db.commit()
    assert list(Z.CARPETA.iterdir()) == [] and (await db.execute(select(RetoSemana))).scalars().all() == []


async def test_la_correccion_sabe_que_le_acaban_de_decir(db, _todo, monkeypatch):
    visto = {}

    async def corregir_voz(audio, mime, es, nl, contexto="", nombre=""):
        visto.update(contexto=contexto, nombre=nombre)
        return {"nota": "bien"}

    monkeypatch.setattr(V, "corregir_voz", corregir_voz)
    token = (await R.empezar(DATOS, db))["token"]
    assert (await Z.corregir(token, b"x", "audio/mp4", "Desde ayer.", "Sinds gisteren.", "Hoelang heeft u dat al?", db))["nota"] == "bien"
    assert "Hoelang" in visto["contexto"] and visto["nombre"] == "Ana"
    monkeypatch.setattr(Z, "queda_cupo", lambda email: False)
    with pytest.raises(R.RetoError) as exc:
        await Z.corregir(token, b"x", "audio/mp4", "a", "b", "", db)
    assert exc.value.status == 429
