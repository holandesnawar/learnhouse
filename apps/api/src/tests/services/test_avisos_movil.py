"""Avisos en el móvil (29/11/2026): el cifrado, la firma y qué se hace con
los móviles que el servicio de avisos da por muertos."""

import json
from unittest.mock import patch

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec

from src.services.avisos_movil import avisos_movil as AM


@pytest.fixture(autouse=True)
def clave_en_tmp(tmp_path, monkeypatch):
    monkeypatch.setattr(AM, "ARCHIVO_CLAVE", tmp_path / "vapid.pem")
    monkeypatch.setattr(AM, "_clave_cache", None)
    monkeypatch.delenv("LEARNHOUSE_VAPID_PRIVATE_KEY", raising=False)
    yield


def _movil():
    privada = ec.generate_private_key(ec.SECP256R1())
    auth = AM.b64(b"0123456789abcdef")
    return privada, AM.b64(AM._publica_cruda(privada)), auth


def test_lo_que_sale_lo_descifra_el_movil():
    privada, p256dh, auth = _movil()
    mensaje = json.dumps({"title": "📞 Llamada reservada", "body": "Ana · jue 4 dic"}).encode()
    cuerpo = AM.cifrar(mensaje, p256dh, auth)
    # Cabecera aes128gcm: 16 de sal, 4 del tamaño del trozo, 1 del largo de la clave y la clave (65).
    assert cuerpo[20] == 65 and len(cuerpo) == 16 + 4 + 1 + 65 + len(mensaje) + 1 + 16
    assert AM.descifrar(cuerpo, privada, auth) == mensaje


def test_con_http_ece_si_esta():
    """Si la librería de referencia está instalada (no hace falta en la escuela),
    descifra lo nuestro igual."""
    ece = pytest.importorskip("http_ece")
    privada, p256dh, auth = _movil()
    cuerpo = AM.cifrar(b"hola", p256dh, auth)
    claro = ece.decrypt(cuerpo, private_key=privada, auth_secret=AM.de_b64(auth), version="aes128gcm")
    assert claro == b"hola"


def test_la_clave_se_crea_una_vez_y_se_queda():
    k1 = AM.clave_publica()
    AM._clave_cache = None
    assert AM.clave_publica() == k1
    assert len(AM.de_b64(k1)) == 65


def test_la_firma_vapid_dice_a_quien_va():
    cab = AM.cabecera_vapid("https://fcm.googleapis.com/fcm/send/abc", ahora=1_800_000_000)
    token = cab.split("t=")[1].split(",")[0]
    publica = AM.clave_privada().public_key()
    datos = jwt.decode(token, publica, algorithms=["ES256"], audience="https://fcm.googleapis.com", options={"verify_exp": False})
    assert datos["sub"].startswith("mailto:") and datos["exp"] == 1_800_000_000 + 12 * 3600
    assert cab.endswith("k=" + AM.clave_publica())


@pytest.mark.asyncio
async def test_un_movil_muerto_se_borra_y_uno_vivo_queda():
    _, p256dh, auth = _movil()
    vivo = AM.AvisoMovil(id=1, user_id=1, endpoint="https://push.example/vivo", p256dh=p256dh, auth=auth)
    muerto = AM.AvisoMovil(id=2, user_id=1, endpoint="https://push.example/muerto", p256dh=p256dh, auth=auth)
    vistos = []

    def responder(req: httpx.Request):
        vistos.append(req)
        return httpx.Response(410 if "muerto" in str(req.url) else 201)

    class Db:
        borrados: list = []
        def add(self, x): pass
        async def delete(self, x): self.borrados.append(x)
        async def commit(self): pass

    real = httpx.AsyncClient
    with patch.object(AM.httpx, "AsyncClient", lambda **k: real(transport=httpx.MockTransport(responder), **k)):
        db = Db()
        r = await AM.mandar([vivo, muerto], {"titulo": "Prueba", "texto": "hola"}, db)
    assert r["enviados"] == 1 and r["borrados"] == 1 and db.borrados == [muerto]
    assert vivo.ultimo_ok
    req = vistos[0]
    assert req.headers["Content-Encoding"] == "aes128gcm" and req.headers["Authorization"].startswith("vapid t=")


def test_apagado_con_la_variable(monkeypatch):
    monkeypatch.setenv("LEARNHOUSE_AVISOS_MOVIL", "off")
    assert AM.apagado()
