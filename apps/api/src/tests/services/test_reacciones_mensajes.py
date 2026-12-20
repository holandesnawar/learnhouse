import json

from src.services.messages.direct import alternar_reaccion, leer_reacciones, reacciones_para


def test_poner_y_quitar_reacciones():
    raw = alternar_reaccion("", "👍", 3)
    assert leer_reacciones(raw) == {"👍": [3]}
    raw = alternar_reaccion(raw, "👍", 5)
    raw = alternar_reaccion(raw, "❤️", 3)
    r = {x.emoji: (x.count, x.has_reacted) for x in reacciones_para(raw, 5)}
    assert r == {"👍": (2, True), "❤️": (1, False)}
    raw = alternar_reaccion(raw, "👍", 3)
    raw = alternar_reaccion(raw, "👍", 5)
    raw = alternar_reaccion(raw, "❤️", 3)
    assert raw == ""
    assert leer_reacciones("no es json") == {}
    assert json.loads(alternar_reaccion(None, "🎉", 1)) == {"🎉": [1]}
