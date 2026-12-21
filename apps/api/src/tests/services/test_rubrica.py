"""La rúbrica de las tareas semanales (21/12/2026, services/tareas/rubrica.py)."""

from src.services.tareas import rubrica as R


def test_limpiar_tarea():
    t = R.limpiar_tarea({
        "tipo": "ORAL",
        "estandares": [12, 7, 7, 99, "11", 3, 5],
        "situacion": "  Preséntate al grupo  ",
        "incluir": "- nombre\n• de dónde eres\n\n",
        "formato": "Nota de voz, 30-45 s",
        "frases": ["Ik heet …", ""],
    })
    assert t["tipo"] == "oral"
    assert t["estandares"] == [3, 5, 7, 11]  # sin repetidos ni inventados, 4 como mucho
    assert t["situacion"] == "Preséntate al grupo"
    assert t["incluir"] == ["nombre", "de dónde eres"]
    assert t["frases"] == ["Ik heet …"]
    # Sin situación ni puntos, vacía (= tarea de antes).
    assert R.limpiar_tarea({"tipo": "oral", "estandares": [5]}) == {}
    assert R.limpiar_tarea({"tipo": "raro", "situacion": "x"})["tipo"] == "escrita"
    assert R.leer_tarea("") == {} and R.leer_tarea("no json") == {}


def test_nivel_de_la_nota():
    p = lambda a, b, c, d: {"tarea": a, "vocabulario": b, "gramatica": c, "comunicacion": d}
    assert R.nivel_de(p(3, 3, 2, 2)) == 3   # 10
    assert R.nivel_de(p(2, 2, 2, 1)) == 2   # 7
    assert R.nivel_de(p(2, 1, 1, 2)) == 1   # 6
    assert R.nivel_de(p(1, 1, 1, 0)) == 0   # 3
    # Un 0 en «Tarea»: como mucho «En camino».
    assert R.nivel_de(p(0, 3, 3, 3)) == 1
    # Sin los 4 criterios, sin nivel.
    assert R.nivel_de({"tarea": 2}) is None


def test_puntos_guardados():
    texto = R.guardar_puntos({"tarea": "2", "vocabulario": 2, "gramatica": 3, "comunicacion": 9}, [5, 11, 40], "Paul")
    p = R.leer_puntos(texto)
    assert p["tarea"] == 2 and p["gramatica"] == 3
    assert "comunicacion" not in p  # 9 no vale
    assert p["total"] is None and p["nivel"] is None
    assert p["estandares"] == [5, 11] and p["por"] == "Paul"
    assert R.guardar_puntos({}, [5], "x") == ""
    completo = R.leer_puntos(R.guardar_puntos({"tarea": 2, "vocabulario": 2, "gramatica": 2, "comunicacion": 2}, [5], ""))
    assert completo["total"] == 8 and completo["nivel"] == 2


def test_interruptor_apagado_de_serie():
    cfg = R.leer_config({})
    assert cfg["activo"] is False
    # Apagado: solo los administradores preparan; el alumno no ve nada.
    assert R.puede_ver(cfg, equipo=True, admin=False) == {"preparar": False, "alumno": False}
    assert R.puede_ver(cfg, equipo=True, admin=True) == {"preparar": True, "alumno": False}
    on = R.leer_config({"rubrica": {"activo": True, "desde": "2027-01-01"}})
    assert R.puede_ver(on, equipo=True, admin=False) == {"preparar": True, "alumno": True}
    assert R.puede_ver(on, equipo=False, admin=False) == {"preparar": False, "alumno": True}


def test_catalogo():
    c = R.catalogo()
    assert [e["n"] for e in c["estandares"]] == list(range(1, 13))
    assert [x["id"] for x in c["criterios"]] == ["tarea", "vocabulario", "gramatica", "comunicacion"]
    assert all(len(x["niveles"]) == 4 for x in c["criterios"])


def test_texto_de_la_tarea():
    t = R.limpiar_tarea({"situacion": "La calefacción no funciona.", "incluir": ["qué pasa", "desde cuándo"], "formato": "40-60 palabras", "frases": ["De verwarming doet het niet."]})
    texto = R.texto_de(t)
    assert texto.startswith("La calefacción no funciona.")
    assert "- desde cuándo" in texto and "Formato: 40-60 palabras" in texto
    assert R.texto_de({}) == ""
