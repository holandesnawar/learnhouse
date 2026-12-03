"""¿Llegó el correo? (03/12/2026): el estado de Resend, en cristiano."""

import pytest

from src.services.email import entrega


def test_texto_de():
    assert entrega.texto_de("delivered") == "Entregado"
    assert entrega.texto_de("bounced") == "Rebotó: no llegó"
    assert entrega.texto_de("") == "No se sabe"
    assert "bounced" in entrega.MALOS and "delivered" not in entrega.MALOS


@pytest.mark.asyncio
async def test_estados_guarda_lo_que_ya_no_cambia(monkeypatch):
    preguntas = []

    def falso(ids):
        preguntas.append(list(ids))
        return {i: "delivered" for i in ids}

    monkeypatch.setattr(entrega, "_pedir", falso)
    entrega._CACHE.clear()
    assert await entrega.estados(["a", "b", ""]) == {"a": "delivered", "b": "delivered"}
    assert await entrega.estados(["a"]) == {"a": "delivered"}
    assert preguntas == [["a", "b"]]
