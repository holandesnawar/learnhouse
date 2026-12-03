from datetime import date

from src.services.equipo import tema_semana as TS


def test_tema_de_esta_semana_y_la_siguiente():
    temas = TS.poner({}, "2026-11-30", "  Las   fiestas  ", "Sinterklaas y Navidad", "Rida", "x")
    temas = TS.poner(temas, "2026-12-07", "El tiempo", "", "Rida", "x")
    s = TS.para_la_sala(temas, date(2026, 12, 3))
    assert s["este_lunes"] == "2026-11-30" and s["siguiente_lunes"] == "2026-12-07"
    assert s["actual"]["tema"] == "Las fiestas"
    assert s["actual"]["nota"] == "Sinterklaas y Navidad"
    assert s["siguiente"]["tema"] == "El tiempo"
    # El domingo sigue siendo la misma semana.
    assert TS.para_la_sala(temas, date(2026, 12, 6))["actual"]["tema"] == "Las fiestas"


def test_vacio_quita_y_se_guardan_26_semanas():
    temas = TS.poner({}, "2026-11-30", "Algo", "", "R", "x")
    assert TS.poner(temas, "2026-11-30", "  ", "", "R", "x") == {}
    for i in range(30):
        temas = TS.poner(temas, f"2027-{1 + i // 4:02d}-{1 + (i % 4) * 7:02d}", f"T{i}", "", "R", "x")
    assert len(temas) == TS.MAX_SEMANAS
    assert TS.leer({"tema_semana": {"2026-11-30": {"tema": ""}, "x": "no"}}) == {}
