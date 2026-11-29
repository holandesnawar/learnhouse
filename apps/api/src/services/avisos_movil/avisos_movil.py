"""
Avisos en el móvil, sin app y sin correo (29/11/2026). EN PRUEBAS: solo para
los administradores.

Usuario: «¿se pueden meter los avisos en el móvil sin que sea por correo y sin
meter app?… montalo solo para mí, para que vea cuando se reserva una llamada,
cuando hay una matrícula nueva… yo la tengo ya en la pantalla de inicio».

──────────────────────────────────────────────────────────────────────────────
CÓMO FUNCIONA
──────────────────────────────────────────────────────────────────────────────
Es el estándar «Web Push» de los navegadores. El móvil dice «Activar avisos»
(Panel → Inicio), el navegador le da a la escuela una dirección de su servicio
de avisos (Apple, Google, Mozilla) y dos claves, y la escuela le manda ahí cada
aviso CIFRADO (RFC 8291, `aes128gcm`) y FIRMADO con su propia clave (VAPID,
RFC 8292). En el móvil lo recibe `public/sw-avisos.js`, que solo sabe enseñar
avisos: NO guarda páginas ni se mete en lo que carga la escuela (la ficha
avisaba de los service worker que se quedan con HTML viejo: este no puede).

- iPhone: solo con la escuela añadida a la pantalla de inicio (iOS 16.4 o más).
- Android y ordenador: desde el navegador, sin instalar nada.

Sin librería de fuera (pywebpush): el cifrado son cuatro HMAC y un AES-GCM con
`cryptography`, y la firma, un JWT ES256 con `pyjwt`, las dos ya en la escuela.
El test (`test_avisos_movil.py`) descifra lo que sale con las reglas del RFC.

──────────────────────────────────────────────────────────────────────────────
LA CLAVE DE LA ESCUELA
──────────────────────────────────────────────────────────────────────────────
Se crea sola la primera vez y se guarda en `content/privado/avisos/vapid.pem`
(el volumen: sobrevive a los despliegues y entra en la copia diaria; nunca se
sirve por /content). `LEARNHOUSE_VAPID_PRIVATE_KEY` (PEM) manda sobre el
archivo si está. Si se cambia la clave, los móviles tienen que volver a pulsar
«Activar avisos».

──────────────────────────────────────────────────────────────────────────────
QUÉ SE AVISA (solo a los administradores que lo han activado)
──────────────────────────────────────────────────────────────────────────────
- Llamada reservada (`reparto.avisar_llamada_nueva` y `avisar_llamada_con_closer`).
- Matrícula nueva: una solicitud nueva (`solicitudes.crear_solicitud`).
- Pago de la formación (`payments._provision_after_payment`).

Todo en blando y en segundo plano: si falla un aviso, la escuela no se entera.
La misma cosa no se avisa dos veces en un día (Redis). `LEARNHOUSE_AVISOS_MOVIL=off`
lo apaga todo sin desplegar nada más.
"""

import asyncio
import base64
import hashlib
import hmac
import json
import logging
import os
import struct
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from urllib.parse import urlparse

import httpx
import jwt
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.avisos_movil import AvisoMovil

logger = logging.getLogger(__name__)

ARCHIVO_CLAVE = Path("content") / "privado" / "avisos" / "vapid.pem"
CONTACTO = "mailto:info@holandesnawar.com"
#: Cuánto tiempo guarda el servicio de avisos un aviso si el móvil está apagado.
TTL = 6 * 3600

_tareas: set = set()


# ── Base64 sin relleno (lo que usan los navegadores) ─────────────────────────
def b64(datos: bytes) -> str:
    return base64.urlsafe_b64encode(datos).rstrip(b"=").decode("ascii")


def de_b64(texto: str) -> bytes:
    texto = (texto or "").strip()
    return base64.urlsafe_b64decode(texto + "=" * (-len(texto) % 4))


def _publica_cruda(clave: ec.EllipticCurvePrivateKey | ec.EllipticCurvePublicKey) -> bytes:
    publica = clave.public_key() if isinstance(clave, ec.EllipticCurvePrivateKey) else clave
    return publica.public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)


# ── La clave de la escuela ───────────────────────────────────────────────────
_clave_cache: Optional[ec.EllipticCurvePrivateKey] = None


def clave_privada() -> ec.EllipticCurvePrivateKey:
    global _clave_cache
    if _clave_cache is not None:
        return _clave_cache
    pem = (os.environ.get("LEARNHOUSE_VAPID_PRIVATE_KEY") or "").strip()
    if pem:
        _clave_cache = serialization.load_pem_private_key(pem.encode().replace(b"\\n", b"\n"), password=None)  # type: ignore[assignment]
        return _clave_cache  # type: ignore[return-value]
    if ARCHIVO_CLAVE.exists():
        _clave_cache = serialization.load_pem_private_key(ARCHIVO_CLAVE.read_bytes(), password=None)  # type: ignore[assignment]
        return _clave_cache  # type: ignore[return-value]
    clave = ec.generate_private_key(ec.SECP256R1())
    ARCHIVO_CLAVE.parent.mkdir(parents=True, exist_ok=True)
    tmp = ARCHIVO_CLAVE.with_suffix(".tmp")
    tmp.write_bytes(
        clave.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption())
    )
    os.replace(tmp, ARCHIVO_CLAVE)
    _clave_cache = clave
    return clave


def clave_publica() -> str:
    """La que necesita el navegador para suscribirse (`applicationServerKey`)."""
    return b64(_publica_cruda(clave_privada()))


# ── Cifrado (RFC 8291) ───────────────────────────────────────────────────────
def _hmac(clave: bytes, datos: bytes) -> bytes:
    return hmac.new(clave, datos, hashlib.sha256).digest()


def cifrar(
    mensaje: bytes,
    p256dh: str,
    auth: str,
    *,
    sal: Optional[bytes] = None,
    efimera: Optional[ec.EllipticCurvePrivateKey] = None,
) -> bytes:
    """El cuerpo `aes128gcm` de un aviso para ese móvil. `sal` y `efimera`
    solo se pasan en los tests (para salir igual siempre)."""
    ua_publica = de_b64(p256dh)
    secreto_auth = de_b64(auth)
    efimera = efimera or ec.generate_private_key(ec.SECP256R1())
    as_publica = _publica_cruda(efimera)
    ua = ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), ua_publica)
    compartido = efimera.exchange(ec.ECDH(), ua)
    # IKM = HKDF(auth, ecdh, "WebPush: info" || ua_publica || as_publica, 32)
    prk_clave = _hmac(secreto_auth, compartido)
    ikm = _hmac(prk_clave, b"WebPush: info\x00" + ua_publica + as_publica + b"\x01")
    sal = sal or os.urandom(16)
    prk = _hmac(sal, ikm)
    cek = _hmac(prk, b"Content-Encoding: aes128gcm\x00\x01")[:16]
    nonce = _hmac(prk, b"Content-Encoding: nonce\x00\x01")[:12]
    # Un solo trozo: el mensaje y el 0x02 que dice «último trozo».
    cifrado = AESGCM(cek).encrypt(nonce, mensaje + b"\x02", None)
    tam_trozo = 4096
    return sal + struct.pack("!I", tam_trozo) + bytes([len(as_publica)]) + as_publica + cifrado


def descifrar(cuerpo: bytes, privada_ua: ec.EllipticCurvePrivateKey, auth: str) -> bytes:
    """Lo contrario de `cifrar`, como lo haría el móvil (solo para los tests)."""
    sal = cuerpo[:16]
    largo = cuerpo[20]
    as_publica = cuerpo[21 : 21 + largo]
    cifrado = cuerpo[21 + largo :]
    ua_publica = _publica_cruda(privada_ua)
    compartido = privada_ua.exchange(ec.ECDH(), ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), as_publica))
    prk_clave = _hmac(de_b64(auth), compartido)
    ikm = _hmac(prk_clave, b"WebPush: info\x00" + ua_publica + as_publica + b"\x01")
    prk = _hmac(sal, ikm)
    cek = _hmac(prk, b"Content-Encoding: aes128gcm\x00\x01")[:16]
    nonce = _hmac(prk, b"Content-Encoding: nonce\x00\x01")[:12]
    claro = AESGCM(cek).decrypt(nonce, cifrado, None)
    return claro.rstrip(b"\x00")[:-1]


# ── La firma (VAPID, RFC 8292) ───────────────────────────────────────────────
def cabecera_vapid(endpoint: str, ahora: Optional[float] = None) -> str:
    destino = urlparse(endpoint)
    reclamaciones = {
        "aud": f"{destino.scheme}://{destino.netloc}",
        "exp": int((ahora or time.time()) + 12 * 3600),
        "sub": CONTACTO,
    }
    token = jwt.encode(reclamaciones, clave_privada(), algorithm="ES256")
    return f"vapid t={token}, k={clave_publica()}"


# ── Guardar y quitar móviles ─────────────────────────────────────────────────
def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat()


def apagado() -> bool:
    return (os.environ.get("LEARNHOUSE_AVISOS_MOVIL") or "").strip().lower() in {"off", "0", "no", "false"}


async def suscribir(user_id: int, endpoint: str, p256dh: str, auth: str, dispositivo: str, db_session: AsyncSession) -> AvisoMovil:
    endpoint = (endpoint or "").strip()
    if not endpoint.startswith("https://") or not p256dh or not auth:
        raise ValueError("Faltan datos del navegador")
    de_b64(p256dh)
    de_b64(auth)
    fila = (await db_session.execute(select(AvisoMovil).where(AvisoMovil.endpoint == endpoint))).scalars().first()
    if fila is None:
        fila = AvisoMovil(endpoint=endpoint, created_at=_ahora())
    fila.user_id = user_id
    fila.p256dh = p256dh.strip()
    fila.auth = auth.strip()
    fila.dispositivo = (dispositivo or "")[:160]
    fila.fallos = 0
    db_session.add(fila)
    await db_session.commit()
    await db_session.refresh(fila)
    return fila


async def quitar(user_id: int, endpoint: str, db_session: AsyncSession) -> int:
    filas = (
        await db_session.execute(
            select(AvisoMovil).where(AvisoMovil.endpoint == (endpoint or "").strip(), AvisoMovil.user_id == user_id)
        )
    ).scalars().all()
    for f in filas:
        await db_session.delete(f)
    await db_session.commit()
    return len(filas)


async def mios(user_id: int, db_session: AsyncSession) -> list[dict]:
    filas = (await db_session.execute(select(AvisoMovil).where(AvisoMovil.user_id == user_id))).scalars().all()
    return [
        {"id": f.id, "dispositivo": f.dispositivo, "desde": f.created_at, "ultimo_ok": f.ultimo_ok, "fallos": f.fallos, "endpoint": f.endpoint}
        for f in filas
    ]


# ── Mandar ───────────────────────────────────────────────────────────────────
async def _mandar_uno(cliente: httpx.AsyncClient, fila: AvisoMovil, mensaje: bytes) -> int:
    cuerpo = cifrar(mensaje, fila.p256dh, fila.auth)
    r = await cliente.post(
        fila.endpoint,
        content=cuerpo,
        headers={
            "Content-Encoding": "aes128gcm",
            "Content-Type": "application/octet-stream",
            "TTL": str(TTL),
            "Urgency": "high",
            "Authorization": cabecera_vapid(fila.endpoint),
        },
    )
    return r.status_code


async def mandar(filas: list[AvisoMovil], aviso: dict, db_session: AsyncSession) -> dict:
    """Manda `aviso` ({titulo, texto, url, etiqueta}) a esos móviles. Los que el
    servicio da por muertos (404, 410) se borran; los demás fallos se cuentan."""
    mensaje = json.dumps(
        {
            "title": str(aviso.get("titulo") or "Holandés Nawar")[:120],
            "body": str(aviso.get("texto") or "")[:300],
            "url": str(aviso.get("url") or "/dash")[:300],
            "tag": str(aviso.get("etiqueta") or "")[:80],
        },
        ensure_ascii=False,
    ).encode("utf-8")
    salida = {"enviados": 0, "borrados": 0, "fallidos": 0, "motivos": []}
    async with httpx.AsyncClient(timeout=10) as cliente:
        for fila in filas:
            try:
                estado = await _mandar_uno(cliente, fila, mensaje)
            except Exception as e:  # noqa: BLE001
                estado = 0
                salida["motivos"].append(type(e).__name__)
            if 200 <= estado < 300:
                fila.ultimo_ok = _ahora()
                fila.fallos = 0
                db_session.add(fila)
                salida["enviados"] += 1
            elif estado in (404, 410):
                await db_session.delete(fila)
                salida["borrados"] += 1
            else:
                fila.fallos = (fila.fallos or 0) + 1
                db_session.add(fila)
                salida["fallidos"] += 1
                if estado:
                    salida["motivos"].append(str(estado))
    await db_session.commit()
    return salida


def _primera_vez(clave: str) -> bool:
    if not clave:
        return True
    try:
        from src.core.redis import get_redis_client

        r = get_redis_client()
        if r is None:
            return True
        return bool(r.set(f"aviso-movil:{clave}", "1", nx=True, ex=86400))
    except Exception:  # noqa: BLE001
        return True


async def avisar_admins(aviso: dict, db_session: AsyncSession, clave: str = "") -> dict:
    """A todos los móviles activados (solo los administradores pueden activarlo)."""
    if apagado() or not _primera_vez(clave):
        return {"enviados": 0}
    filas = list((await db_session.execute(select(AvisoMovil))).scalars().all())
    if not filas:
        return {"enviados": 0}
    return await mandar(filas, aviso, db_session)


def avisar_admins_sin_esperar(titulo: str, texto: str, url: str = "/dash", clave: str = "") -> None:
    """Lo mismo, en segundo plano y con su propia conexión: quien llama no
    espera ni se entera si falla."""
    if apagado():
        return

    async def _hacer() -> None:
        try:
            from src.core.events.database import _async_session_factory

            async with _async_session_factory() as db_session:
                r = await avisar_admins({"titulo": titulo, "texto": texto, "url": url, "etiqueta": clave[:80]}, db_session, clave)
            if r.get("fallidos") or r.get("borrados"):
                logger.info("Avisos en el móvil: %s", {k: v for k, v in r.items() if k != "motivos"} | {"motivos": r.get("motivos", [])[:3]})
        except Exception as e:  # noqa: BLE001 - un aviso nunca tira nada
            logger.warning("Avisos en el móvil: %s", e)

    try:
        tarea = asyncio.get_running_loop().create_task(_hacer())
        _tareas.add(tarea)
        tarea.add_done_callback(_tareas.discard)
    except RuntimeError:
        pass  # sin bucle (un hilo): no se avisa
