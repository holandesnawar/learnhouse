"""Avisos a la app de la escuela por Firebase (14/12/2026): el permiso de
Google, el cuerpo del aviso, qué se hace con un móvil que ya no existe y que
los avisos del navegador siguen igual."""

import json
from unittest.mock import patch

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec, rsa

from src.services.avisos_movil import avisos_movil as AM
from src.services.avisos_movil import fcm


@pytest.fixture()
def cuenta_firebase(monkeypatch, tmp_path):
    privada = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    pem = privada.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()).decode()
    datos = {
        "type": "service_account",
        "project_id": "holandes-nawar",
        "private_key_id": "abc",
        "private_key": pem,
        "client_email": "avisos@holandes-nawar.iam.gserviceaccount.com",
        "token_uri": "https://oauth2.googleapis.com/token",
    }
    monkeypatch.setenv("LEARNHOUSE_FCM_CUENTA", json.dumps(datos))
    monkeypatch.setattr(fcm, "_permiso_cache", {"token": "", "hasta": 0.0, "huella": ""})
    monkeypatch.setattr(AM, "ARCHIVO_CLAVE", tmp_path / "vapid.pem")
    monkeypatch.setattr(AM, "_clave_cache", None)
    return privada


def test_sin_la_clave_no_esta_configurado(monkeypatch):
    monkeypatch.delenv("LEARNHOUSE_FCM_CUENTA", raising=False)
    assert not fcm.configurado()
    monkeypatch.setenv("LEARNHOUSE_FCM_CUENTA", "{no es json")
    assert not fcm.configurado()


def test_la_clave_vale_tambien_en_base64(monkeypatch, cuenta_firebase):
    import base64
    import os

    crudo = os.environ["LEARNHOUSE_FCM_CUENTA"]
    monkeypatch.setenv("LEARNHOUSE_FCM_CUENTA", base64.b64encode(crudo.encode()).decode())
    assert fcm.cuenta()["project_id"] == "holandes-nawar"


def test_el_cuerpo_del_aviso():
    m = fcm.mensaje("tok123", {"titulo": "Tu tarea está corregida", "texto": "Paul…", "url": "/tarea/9", "etiqueta": "correccion:9"})["message"]
    assert m["token"] == "tok123"
    assert m["notification"] == {"title": "Tu tarea está corregida", "body": "Paul…"}
    assert m["data"] == {"url": "/tarea/9", "tag": "correccion:9"}
    assert m["android"]["notification"]["channel_id"] == fcm.CANAL_ANDROID
    assert m["apns"]["payload"]["aps"]["thread-id"] == "correccion:9"


def test_tokens():
    assert fcm.token_valido("dQw4w9WgXcQ:APA91bH" + "x" * 140)
    assert not fcm.token_valido("corto")
    assert not fcm.token_valido("con espacios y <cosas> raras " * 3)
    assert fcm.es_de_app(fcm.endpoint_de("abc")) and not fcm.es_de_app("https://push.example/a")


@pytest.mark.asyncio
async def test_manda_a_la_app_y_al_navegador_y_borra_el_token_viejo(cuenta_firebase):
    privada_ua = ec.generate_private_key(ec.SECP256R1())
    navegador = AM.AvisoMovil(id=1, user_id=1, endpoint="https://push.example/vivo", p256dh=AM.b64(AM._publica_cruda(privada_ua)), auth=AM.b64(b"0123456789abcdef"))
    app = AM.AvisoMovil(id=2, user_id=1, endpoint=fcm.endpoint_de("bueno" + "x" * 40))
    vieja = AM.AvisoMovil(id=3, user_id=1, endpoint=fcm.endpoint_de("viejo" + "x" * 40))
    vistos: list[httpx.Request] = []

    def responder(req: httpx.Request):
        vistos.append(req)
        if "oauth2" in str(req.url):
            cuerpo = dict(x.split("=") for x in req.content.decode().split("&"))
            datos = jwt.decode(cuerpo["assertion"], cuenta_firebase.public_key(), algorithms=["RS256"], audience="https://oauth2.googleapis.com/token")
            assert datos["scope"] == fcm.ALCANCE
            return httpx.Response(200, json={"access_token": "permiso-1", "expires_in": 3600})
        if "fcm.googleapis.com/v1" in str(req.url):
            assert req.headers["Authorization"] == "Bearer permiso-1"
            token = json.loads(req.content)["message"]["token"]
            if token.startswith("viejo"):
                return httpx.Response(404, json={"error": {"status": "NOT_FOUND", "details": [{"errorCode": "UNREGISTERED"}]}})
            return httpx.Response(200, json={"name": "projects/x/messages/1"})
        return httpx.Response(201)

    class Db:
        borrados: list = []
        def add(self, x): pass
        async def delete(self, x): self.borrados.append(x)
        async def commit(self): pass

    real = httpx.AsyncClient
    with patch.object(AM.httpx, "AsyncClient", lambda **k: real(transport=httpx.MockTransport(responder), **k)):
        db = Db()
        r = await AM.mandar([navegador, app, vieja], {"titulo": "Hola", "texto": "x", "url": "/"}, db)
    assert r["enviados"] == 2 and r["borrados"] == 1 and db.borrados == [vieja]
    # Un solo permiso de Google para los dos avisos de la app.
    assert sum(1 for v in vistos if "oauth2" in str(v.url)) == 1


@pytest.mark.asyncio
async def test_sin_firebase_la_app_no_recibe_pero_no_se_borra(monkeypatch):
    monkeypatch.delenv("LEARNHOUSE_FCM_CUENTA", raising=False)
    app = AM.AvisoMovil(id=2, user_id=1, endpoint=fcm.endpoint_de("bueno" + "x" * 40))

    class Db:
        borrados: list = []
        def add(self, x): pass
        async def delete(self, x): self.borrados.append(x)
        async def commit(self): pass

    db = Db()
    r = await AM.mandar([app], {"titulo": "Hola"}, db)
    assert r["enviados"] == 0 and r["borrados"] == 0 and "sin-firebase" in r["motivos"]


def test_el_motivo_de_firebase_se_explica():
    """19/12/2026: «UNAUTHENTICATED, 401» no le decía nada a nadie. El
    motivo lleva el errorCode de Firebase y qué hacer."""
    from src.services.avisos_movil.fcm import motivo_de

    m = motivo_de(401, {"error": {"status": "UNAUTHENTICATED", "details": [{"errorCode": "THIRD_PARTY_AUTH_ERROR"}]}})
    assert m.startswith("THIRD_PARTY_AUTH_ERROR (401)") and ".p8" in m
    assert motivo_de(401, {"error": {"status": "UNAUTHENTICATED"}}).startswith("UNAUTHENTICATED (401): casi siempre")
    assert motivo_de(500, {}) == "500"
