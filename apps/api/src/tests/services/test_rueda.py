"""La rueda de 16 temas (30/12/2026): cada semana con su tarea, y las 16 juntas
dan las pruebas que pide cada estándar."""

import re
from pathlib import Path

from src.services.opdracht.banco import BANCO
from src.services.tareas import pagina as PG
from src.services.tareas import tareas as T
from src.services.temas import rueda as RU

CURSO = Path(__file__).parents[4] / "web" / "lib" / "exercises-app" / "courseData.ts"


def _banco():
    return [{"clave": r["clave"], "titulo": r["titulo"], "tarea": PG.tarea_de_reto(r)} for r in BANCO]


def test_cada_semana_tiene_su_tarea_y_no_se_repite():
    semanas = RU.tareas_de_la_rueda(_banco())
    assert len(semanas) == 16 and [s["n"] for s in semanas] == list(range(1, 17))
    assert all(s["tarea"] for s in semanas)
    assert {s["reto"] for s in semanas} == {r["clave"] for r in BANCO}
    for s in semanas:
        assert len(s["niveles"]) == len(RU.NIVELES) and s["lecciones"]
        assert all(s[k] for k in ("tema", "nl", "lunes", "masterclass", "conversatieles", "viernes"))


def test_en_una_vuelta_salen_dos_pruebas_de_cada_estandar():
    c = RU.cobertura(RU.tareas_de_la_rueda(_banco()))
    # Del 1 al 4 salen de los ejercicios, no de las tareas.
    assert all(c[str(n)] == [] for n in range(1, 5))
    assert all(len(c[str(n)]) >= 2 for n in range(5, 13)), c


def test_las_lecciones_existen():
    curso = CURSO.read_text(encoding="utf-8")
    ids = set(re.findall(r"^  id: '([^']+)'", curso, re.M))
    assert {l["id"] for s in RU.RUEDA for l in s["lecciones"]} <= ids


def test_se_entrega_hasta_el_lunes():
    # miércoles, lunes, domingo
    assert T.lunes_siguiente("2027-01-06") == "2027-01-11"
    assert T.lunes_siguiente("2027-01-04") == "2027-01-11"
    assert T.lunes_siguiente("2027-01-10") == "2027-01-11"
    assert T.lunes_siguiente("nada") == ""
