from src.services.courses.uitspraak_m6 import plan

E = "nawar:thuis-wonen/thuis-les-1-huis/"


def _c(name, parte=None, leccion="thuis-les-1-huis"):
    return {"name": name, "embed": f"nawar:thuis-wonen/{leccion}/{parte}" if parte else None}


def test_va_detras_de_la_ultima_de_la_leccion_1():
    clases = [
        _c("1 - Video | Het huis"),
        _c("1.1 Samenvatting", "resumen"),
        _c("1.2 Flashcards", "flashcards"),
        _c("1.6 Spreken", "spreken"),
        _c("2 - Video | Niet en geen"),
        _c("2.1 Samenvatting", "resumen", "thuis-les-2-niet-geen"),
    ]
    assert plan(clases) == {"indice": 3, "name": "1.7 Uitspraak"}


def test_detras_del_werkboek_si_lo_hay():
    clases = [_c("1.1 Samenvatting", "resumen"), _c("1.6 Spreken", "spreken"), {"name": "1.7 Werkboek", "embed": None}, _c("2.1 X", "resumen", "thuis-les-2-niet-geen")]
    assert plan(clases) == {"indice": 2, "name": "1.8 Uitspraak"}


def test_si_ya_esta_o_no_hay_leccion_no_hace_nada():
    assert plan([_c("1.1 Samenvatting", "resumen"), _c("1.7 Uitspraak", "uitspraak")]) is None
    assert plan([_c("2.1 X", "resumen", "thuis-les-2-niet-geen")]) is None
