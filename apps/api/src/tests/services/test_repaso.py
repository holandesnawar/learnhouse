import pytest

from src.services.repaso.repaso import apuntar, leer, para_pantalla, racha


def test_racha_cuenta_hasta_ayer_si_hoy_no_esta_hecho():
    assert racha(["2026-12-18", "2026-12-19"], "2026-12-20") == 2
    assert racha(["2026-12-18", "2026-12-19", "2026-12-20"], "2026-12-20") == 3
    assert racha(["2026-12-17"], "2026-12-20") == 0
    assert racha([], "2026-12-20") == 0


def test_apuntar_suma_fallos_y_aciertos_y_el_dia():
    d = apuntar({}, "2026-12-20", [{"id": "v:1", "ok": False}, {"id": "v:2", "ok": True}], 2)
    assert d["palabras"]["v:1"] == {"mal": 1, "ultima": "2026-12-20"}
    assert d["palabras"]["v:2"]["bien"] == 1
    assert d["dias"] == ["2026-12-20"]
    assert d["hablados"] == 2
    d2 = apuntar(d, "2026-12-20", [{"id": "v:1", "ok": True}], 0)
    assert d2["dias"] == ["2026-12-20"]
    assert d2["palabras"]["v:1"] == {"mal": 1, "bien": 1, "ultima": "2026-12-20"}


def test_vacio_no_cuenta_y_lo_raro_se_tira():
    with pytest.raises(ValueError):
        apuntar({}, "2026-12-20", [], 0)
    assert leer("no es json") == {"dias": [], "palabras": {}, "hablados": 0}
    p = para_pantalla(apuntar({}, "2026-12-20", [{"id": "x", "ok": 1}, "basura"], "mucho"), "2026-12-20")
    assert p["hecho_hoy"] and p["racha"] == 1 and p["hablados"] == 0
