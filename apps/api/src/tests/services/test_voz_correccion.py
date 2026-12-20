"""Corrección de la voz con IA (20/12/2026): con ElevenLabs y Claude falsos."""

import json
from types import SimpleNamespace

import httpx
import pytest

from src.services.voz import correccion as V


def test_limpiar_respuesta_deja_la_forma_buena():
    d = V.limpiar_respuesta({"nota": "rara", "mensaje": "Bien", "errores": [{"dijiste": "a", "correcto": "b", "explicacion": "c"}] * 5})
    assert d["nota"] == "casi"
    assert len(d["errores"]) == 2
    assert d["consejo"] == ""
    assert V.limpiar_respuesta(None)["errores"] == []


def test_nombre_de_archivo():
    assert V.nombre_de_archivo("audio/webm;codecs=opus") == "voz.webm"
    assert V.nombre_de_archivo("audio/mp4") == "voz.m4a"
    assert V.nombre_de_archivo("") == "voz.m4a"


@pytest.mark.asyncio
async def test_sin_clave_de_anthropic_avisa(monkeypatch):
    monkeypatch.delenv("LEARNHOUSE_ANTHROPIC_API_KEY", raising=False)
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)
    with pytest.raises(V.SinConfigurar):
        await V.corregir("Me llamo Ana", "Ik heet Ana", "ik heet ana")


@pytest.mark.asyncio
async def test_sin_voz_no_llama_a_nadie(monkeypatch):
    monkeypatch.delenv("LEARNHOUSE_ANTHROPIC_API_KEY", raising=False)
    r = await V.corregir("Me llamo Ana", "Ik heet Ana", "  ")
    assert r["nota"] == "otra_vez"


@pytest.mark.asyncio
async def test_de_punta_a_punta(monkeypatch):
    monkeypatch.setenv("ELEVENLABS_API_KEY", "x")
    monkeypatch.setenv("LEARNHOUSE_ANTHROPIC_API_KEY", "y")

    vistos = {}

    def stt(request: httpx.Request):
        vistos["stt"] = request.headers.get("xi-api-key")
        cuerpo = request.read().decode("latin-1")
        assert 'name="language_code"' in cuerpo and "nl" in cuerpo
        return httpx.Response(200, json={"text": "Ik heb dertig jaar"})

    real = httpx.AsyncClient

    def cliente(*a, **k):
        k["transport"] = httpx.MockTransport(stt)
        return real(*a, **k)

    monkeypatch.setattr(V.httpx, "AsyncClient", cliente)

    import anthropic

    class Mensajes:
        async def create(self, **kw):
            vistos["modelo"] = kw["model"]
            vistos["fallbacks"] = kw.get("fallbacks")
            assert "<transcripcion>Ik heb dertig jaar</transcripcion>" in kw["messages"][0]["content"]
            datos = {
                "nota": "casi",
                "mensaje": "Se te entiende.",
                "errores": [{"dijiste": "Ik heb", "correcto": "Ik ben", "explicacion": "La edad va con zijn."}],
                "consejo": "",
            }
            return SimpleNamespace(stop_reason="end_turn", content=[SimpleNamespace(type="text", text=json.dumps(datos))])

    class Falso:
        def __init__(self, **kw):
            self.beta = SimpleNamespace(messages=Mensajes())
            self.messages = Mensajes()

        async def close(self):
            pass

    monkeypatch.setattr(anthropic, "AsyncAnthropic", Falso)
    r = await V.corregir_voz(b"audio", "audio/mp4", "Tengo treinta años", "Ik ben dertig jaar")
    assert r["transcripcion"] == "Ik heb dertig jaar"
    assert r["errores"][0]["correcto"] == "Ik ben"
    assert vistos == {"stt": "x", "modelo": "claude-opus-5-5", "fallbacks": "default"}


@pytest.mark.asyncio
async def test_audio_demasiado_grande():
    with pytest.raises(ValueError):
        await V.corregir_voz(b"x" * (V.TOPE_BYTES + 1), "audio/mp4", "a", "b")
