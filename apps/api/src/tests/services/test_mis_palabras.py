from src.services.palabras import palabras as P


def test_no_la_domino_vuelve_manana_y_se_espacia():
    d = P.leer("")
    d = P.anadir(d, [{"id": "m1l1v-hallo", "nl": "hallo", "es": "hola", "leccion": "les-1"}], "2026-12-20")
    it = d["items"]["m1l1v-hallo"]
    assert it["proxima"] == "2026-12-21" and it["nivel"] == 0 and it["alta"] == "2026-12-20"
    pant = P.para_pantalla(d, "2026-12-20")
    assert pant["tocan_hoy"] == 0 and pant["manana"] == 1
    assert P.para_pantalla(d, "2026-12-21")["tocan_hoy"] == 1
    # acierto: 3 días; fallo: mañana otra vez
    d = P.repasar(d, [{"id": "m1l1v-hallo", "ok": True}], "2026-12-21")
    assert d["items"]["m1l1v-hallo"]["proxima"] == "2026-12-24"
    d = P.repasar(d, [{"id": "m1l1v-hallo", "ok": False}], "2026-12-24")
    assert d["items"]["m1l1v-hallo"]["nivel"] == 0 and d["items"]["m1l1v-hallo"]["proxima"] == "2026-12-25"


def test_aprendida_sale_de_la_lista():
    d = P.anadir(P.leer(""), [{"id": "x", "nl": "huis", "es": "casa"}], "2026-12-01")
    dia = "2026-12-02"
    for _ in P.INTERVALOS:
        d = P.repasar(d, [{"id": "x", "ok": True}], dia)
    assert "x" not in d["items"] and d["aprendidas"] == 1


def test_volver_a_marcarla_no_duplica_y_quitar():
    d = P.anadir(P.leer(""), [{"id": "x", "nl": "huis", "es": "casa"}], "2026-12-01")
    d = P.repasar(d, [{"id": "x", "ok": True}], "2026-12-02")
    d = P.anadir(d, [{"id": "x"}], "2026-12-03")
    assert len(d["items"]) == 1 and d["items"]["x"]["nivel"] == 0 and d["items"]["x"]["nl"] == "huis"
    d = P.quitar(d, ["x"])
    assert d["items"] == {}
    assert P.leer("no es json") == {"items": {}, "aprendidas": 0}
