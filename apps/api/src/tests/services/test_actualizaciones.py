"""Actualizaciones: qué sale en la semana y qué como publicado."""

from src.services.actualizaciones import actualizaciones as AC


def _c(cid, estado="listo", version=""):
    return {"id": cid, "titulo": cid, "donde": ["escuela"], "estado": estado, "version": version}


def test_el_archivo_de_verdad_esta_bien():
    crudo = AC.de_dentro()
    limpio = AC.limpiar(crudo)
    assert len(limpio["cambios"]) == len(crudo["cambios"]), "un id repetido o un cambio sin título"
    versiones = {v["id"] for v in limpio["versiones"]}
    for antes, c in zip(crudo["cambios"], limpio["cambios"]):
        assert (c["estado"], c["tipo"], c["donde"]) == (antes["estado"], antes["tipo"], antes["donde"]), c["id"]
        assert c["donde"], c["id"]
        assert (c["estado"] == "publicado") == bool(c["version"]), c["id"]
        assert not c["version"] or c["version"] in versiones, c["id"]
    assert AC._rama(crudo)


def test_publicado_es_lo_que_lleva_dentro_la_escuela():
    dentro = {"versiones": [{"id": "v1", "titulo": "Una", "fecha": "2026-12-20"}], "cambios": [_c("viejo", "publicado", "v1"), _c("nuevo")]}
    rama = {"versiones": dentro["versiones"] + [{"id": "v2", "titulo": "Dos", "fecha": "2026-12-27"}], "cambios": [_c("viejo", "publicado", "v1"), _c("nuevo", "publicado", "v2"), _c("otro", "apuntado")]}
    r = AC.juntar(dentro, rama, {"decisiones": {}, "apuntes": []})
    assert [v["id"] for v in r["versiones"]] == ["v1"]
    assert [(c["id"], c["estado"]) for c in r["semana"]] == [("nuevo", "listo"), ("otro", "apuntado")]
    assert r["al_dia"] is True


def test_decisiones_y_sin_github():
    dentro = {"cambios": [_c("a"), _c("b"), _c("c")]}
    r = AC.juntar(dentro, None, {"decisiones": {"a": {"decision": "siguiente", "nota": "luego"}, "b": {"decision": "no"}}, "apuntes": []})
    assert r["al_dia"] is False
    assert [c["id"] for c in r["semana"]] == ["c"]
    assert r["siguiente"][0]["nota"] == "luego"
    assert [c["id"] for c in r["fuera"]] == ["b"]


def test_archivo_roto_y_rama_rara():
    assert AC.juntar(["x"], {"cambios": [1, {"id": "sin-titulo"}]}, {})["semana"] == []
    assert AC._rama({"rama": "../../otro"}) == ""
    assert AC._rama({"rama": "claude/x-1"}) == "claude/x-1"
