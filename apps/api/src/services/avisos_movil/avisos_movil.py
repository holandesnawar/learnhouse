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
- Cada venta (`payments/aviso_venta.py`, desde el alta tras pagar) y cada señal
  (`reservas._avisar_senal`).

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
from typing import Any, Optional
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


#: Los servicios de avisos de los navegadores: la suscripción siempre es de uno
#: de estos y la escuela solo manda avisos ahí. Si algún navegador nuevo usa
#: otro, se añade aquí.
SERVICIOS_DE_AVISOS = {
    "fcm.googleapis.com",  # Chrome, Edge en Android, Samsung, Brave, Opera
    "android.googleapis.com",
    "jmt17.google.com",
}
SERVICIOS_DE_AVISOS_SUFIJOS = (
    ".push.apple.com",  # Safari (iPhone, iPad y Mac)
    ".push.services.mozilla.com",  # Firefox
    ".notify.windows.com",  # Edge en Windows
)


def es_servicio_de_avisos(endpoint: str) -> bool:
    try:
        destino = urlparse(endpoint)
        puerto = destino.port
    except ValueError:
        return False
    host = (destino.hostname or "").lower()
    if destino.scheme != "https" or destino.username or puerto not in (None, 443):
        return False
    return host in SERVICIOS_DE_AVISOS or host.endswith(SERVICIOS_DE_AVISOS_SUFIJOS)


async def suscribir(user_id: int, endpoint: str, p256dh: str, auth: str, dispositivo: str, db_session: AsyncSession) -> AvisoMovil:
    endpoint = (endpoint or "").strip()
    if not endpoint or not p256dh or not auth:
        raise ValueError("Faltan datos del navegador")
    if not es_servicio_de_avisos(endpoint):
        raise ValueError("Este navegador no usa un servicio de avisos conocido")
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


async def suscribir_app(user_id: int, token: str, plataforma: str, dispositivo: str, db_session: AsyncSession) -> AvisoMovil:
    """Un móvil con la APP de la escuela (14/12/2026, `fcm.py`): su token de
    Firebase. Si ese token ya era de otra persona (otra cuenta en el mismo
    móvil), pasa a la de ahora: un móvil, una persona."""
    from src.services.avisos_movil import fcm

    token = (token or "").strip()
    if not fcm.token_valido(token):
        raise ValueError("El móvil no ha dado un token de avisos válido")
    endpoint = fcm.endpoint_de(token)
    fila = (await db_session.execute(select(AvisoMovil).where(AvisoMovil.endpoint == endpoint))).scalars().first()
    if fila is None:
        fila = AvisoMovil(endpoint=endpoint, created_at=_ahora())
    plat = (plataforma or "").strip().lower()
    nombre = {"ios": "App · iPhone", "android": "App · Android"}.get(plat, "App")
    fila.user_id = user_id
    fila.p256dh = ""
    fila.auth = ""
    fila.dispositivo = (nombre + (" · " + dispositivo.strip() if (dispositivo or "").strip() else ""))[:160]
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
        {
            "id": f.id, "dispositivo": f.dispositivo, "desde": f.created_at, "ultimo_ok": f.ultimo_ok, "fallos": f.fallos, "endpoint": f.endpoint,
            "app": f.endpoint.startswith("fcm:"),
        }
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
            "title": str(aviso.get("titulo") or "Nawar")[:120],
            "body": str(aviso.get("texto") or "")[:300],
            "url": str(aviso.get("url") or "/dash")[:300],
            "tag": str(aviso.get("etiqueta") or "")[:80],
        },
        ensure_ascii=False,
    ).encode("utf-8")
    salida = {"enviados": 0, "borrados": 0, "fallidos": 0, "motivos": []}
    from src.services.avisos_movil import fcm

    async with httpx.AsyncClient(timeout=10) as cliente:
        for fila in filas:
            try:
                if fcm.es_de_app(fila.endpoint):
                    # La app (iPhone y Android): por Firebase (`fcm.py`).
                    estado, motivo = await fcm.mandar_uno(cliente, fila.endpoint, aviso)
                    if motivo and estado not in (410,):
                        salida["motivos"].append(motivo)
                else:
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


# ══════════════════════════════════════════════════════════════════════════════
# DESDE EL 29/11/2026 (tarde): AVISOS A CADA PERSONA, CON REGLAS
# ══════════════════════════════════════════════════════════════════════════════
# Usuario: «empieza con eso, pero solo para mí de nuevo, así sigo testeando».
#
# QUIÉN PUEDE ACTIVARLOS: ⚠️ DESDE EL 30/11/2026, TODOS («quiero lo de
# notificaciones para todos»): org_config `avisos_movil.para` = "todos" de
# serie; solo un "admins" puesto a mano los vuelve a cerrar. Antes:
# org_config `avisos_movil.para` = "admins" (de serie) o "todos". Con "admins", solo los administradores ven el botón y pueden
# suscribirse; los avisos de alumnos se calculan igual, pero como ningún alumno
# tiene un móvil suscrito, no le llega nada a nadie. Abrirlo a todos = poner
# "todos" en esa clave (y nada más).
#
# LAS REGLAS (para no «petar» a nadie):
# - Cada persona apaga los tipos que no quiera (Mi cuenta, `AvisoMovilPref`).
# - Cada aviso, una sola vez (`AvisoMovilEnviado.clave`, en la base de datos).
# - De 21:00 a 8:00 (Países Bajos) no sale nada: se guarda y sale a las 8
#   (`AvisoMovilCola`); el de una clase que ya habrá pasado, se tira.
# - Como mucho 2 avisos al día que no sean personales (clase, grabación).
#   Los personales (su tarea corregida, la respuesta a su consulta, un mensaje
#   del equipo) no cuentan para el tope: son lo que la persona está esperando.
# - Los de ventas del administrador (llamada, matrícula, pago) no tienen ni
#   horario ni tope: él pidió enterarse al momento.
# - Todo lo de los alumnos sigue además en la campana: el móvil es una copia.
#
# QUÉ SE AVISA A LOS ALUMNOS
# - `correccion`: su tarea corregida (`tareas.corregir`).
# - `consulta`: la respuesta a su consulta (`consultas.admin.answer_consulta`).
# - `mensaje`: un mensaje del equipo en Mensajes (`messages.direct.post_message`;
#   varios seguidos del mismo hilo cuentan como uno cada 30 minutos).
# - `clase`: su clase en directo empieza en 1 hora (la vuelta de cada 5 min,
#   `recordar_clases`, con la hora del recuadro de la clase).
# - `modulo` (30/11/2026): se le ha abierto el siguiente módulo de la formación
#   por su avance (`modulos_abiertos`, en la vuelta, como mucho cada 30 min;
#   solo aperturas de los últimos 3 días; no las de su primer día, que no son
#   novedad). No toca `modulo_abierto`: eso lo sigue apuntando la tarea diaria,
#   que manda el correo.
# - `grabacion`: ya está la grabación, SOLO a quien no vino (al publicarla en
#   Grabaciones o pegar su enlace, `grabacion_publicada`).

from zoneinfo import ZoneInfo  # noqa: E402

ZONA = ZoneInfo("Europe/Amsterdam")
CLAVE_AJUSTE = "avisos_movil"
HORA_EMPIEZA = 8
HORA_ACABA = 21
TOPE_DIA = 2
MINUTOS_ANTES_CLASE = 60

#: Cada tipo: a quién es (`alumno` / `admin`), si es personal (no cuenta para el
#: tope; de noche espera a la mañana igual que los demás) y el ejemplo del botón
#: «probar».
TIPOS: dict[str, dict] = {
    # En el orden en que se enseñan (ventana del Inicio y Mi cuenta): lo que
    # más importa primero.
    "plan": {
        # Lo pidió el alumno en «Tu plan»: a SU hora, aunque sea de noche, y
        # no cuenta para el tope (es uno al día como mucho).
        "para": "alumno", "personal": True, "a_su_hora": True, "nombre": "Tu rato de neerlandés",
        "descripcion": "Los días y a la hora que elegiste en tu plan, si ese día aún no has entrado.",
        "ejemplo": ("Tu rato de neerlandés", "Hoy te tocaban 15 minutos. Sigue donde lo dejaste.", "/"),
    },
    "clase": {
        "para": "alumno", "personal": False, "nombre": "Tu clase empieza en 1 hora",
        "descripcion": "Una hora antes de cada clase en directo de tu grupo.",
        "ejemplo": ("Tu clase empieza en 1 hora", "Conversatieles · hoy 19:00 · «Mijn huis»", "/clases"),
    },
    "correccion": {
        "para": "alumno", "personal": True, "nombre": "Tu tarea corregida",
        "descripcion": "Cuando el profe te corrige una tarea.",
        "ejemplo": ("Tu tarea está corregida", "Paul te ha corregido «Mijn huis». Tiene una nota de voz para ti.", "/clases"),
    },
    "reto": {
        # 23/12/2026: el reto de la semana (services/opdracht). Mientras no esté
        # abierto a los alumnos, solo le sale en Mi cuenta a un administrador.
        "para": "alumno", "personal": False, "en_pruebas": True, "nombre": "Tu reto de la semana",
        "descripcion": "El lunes, tu reto nuevo; el domingo, solo si aún no lo has entregado.",
        "ejemplo": ("Tu reto de la semana", "Llama al médico. Grábalo cuando te venga bien.", "/reto"),
    },
    "reto7": {
        # 30/12/2026: el reto gratis de 7 días (services/reto/recordatorio.py). Quien
        # lo hace no es alumno: a los alumnos no se les enseña en Mi cuenta.
        "para": "alumno", "personal": True, "a_su_hora": True, "en_pruebas": True, "nombre": "Reto gratis: tu día de hoy",
        "descripcion": "A quien hace el reto de 7 días, a la hora que eligió y si ese día aún no lo ha hecho.",
        "ejemplo": ("Día 3: tu día", "Cuentas a qué te dedicas. Diez minutos.", "/auth/reto"),
    },
    "modulo": {
        "para": "alumno", "personal": True, "nombre": "Módulo nuevo abierto",
        "descripcion": "Cuando se te abre el siguiente módulo de la formación.",
        "ejemplo": ("Se te ha abierto el módulo 3", "MODULE 3 - Eten en drinken. Ya puedes empezarlo.", "/course/8a1d1fab-ffbb-44ef-8f21-04ef63676d6e"),
    },
    "consulta": {
        "para": "alumno", "personal": True, "nombre": "Respuesta a tu consulta",
        "descripcion": "Cuando el equipo responde una consulta tuya.",
        "ejemplo": ("Ya tienes respuesta a tu consulta", "«¿Cuándo se usa het y cuándo de?»", "/consultas?ver=mias"),
    },
    "mensaje": {
        "para": "alumno", "personal": True, "nombre": "Mensajes del equipo",
        "descripcion": "Cuando alguien del equipo te escribe en Mensajes.",
        "ejemplo": ("Rida", "Hola Ana, ¿qué tal la semana? Te dejo…", "/mensajes"),
    },
    "ayuda": {
        "para": "alumno", "personal": True, "nombre": "Respuesta a tu solicitud de ayuda",
        "descripcion": "Cuando el equipo contesta una solicitud tuya de Ayuda y soporte.",
        "ejemplo": ("Te hemos respondido", "«No me carga el vídeo»: prueba a recargar la página…", "/soporte"),
    },
    "grabacion": {
        "para": "alumno", "personal": False, "nombre": "La grabación, si no pudiste venir",
        "descripcion": "Cuando se sube la grabación de una clase a la que no fuiste.",
        "ejemplo": ("Ya está la grabación de tu clase", "Conversatieles · «Mijn huis». Por si no pudiste venir.", "/clases"),
    },
    "papeleta": {
        # 02/12/2026: creado APAGADO de serie («crea esa notificación, pero no
        # la actives»). Se enciende en Correos y avisos → Avisos a los alumnos.
        "para": "alumno", "personal": False, "apagado_de_serie": True, "nombre": "Cerca de su siguiente papeleta",
        "descripcion": "A mitad de mes, cuántos puntos le faltan para la siguiente papeleta del sorteo.",
        "ejemplo": ("Te faltan 3 puntos para otra papeleta", "Termina una clase o entrega tu tarea y entras más veces en el sorteo de diciembre.", "/logros"),
    },
    "tablero": {
        # 11/12/2026: los Tableros. Al equipo (y a quien se le comparte un
        # tablero): personal, como un mensaje, sale también de noche.
        "para": "equipo", "personal": True, "nombre": "Tableros: te mencionan o te comparten",
        "descripcion": "Cuando alguien te menciona con @ en un comentario de un tablero, o te comparte un tablero.",
        "ejemplo": ("Rida te ha mencionado", "«Lección 3 · Hoe laat is het?»: @Paul ¿puedes revisar el guion?", "/tableros"),
    },
    "chat-equipo": {
        # 22/12/2026: el chat del equipo (services/equipo/chat_equipo.py).
        "para": "equipo", "personal": True, "nombre": "Chat del equipo",
        "descripcion": "Los mensajes de tus compañeros: siempre si te escriben o te mencionan; los demás de un canal, como mucho uno cada 10 minutos.",
        "ejemplo": ("Paul en Clases", "¿Alguien puede dar la clase del jueves?", "/equipo/chat"),
    },
    "reunion": {
        # 28/12/2026: services/equipo/reuniones.py.
        "para": "equipo", "personal": True, "nombre": "Reuniones",
        "descripcion": "Cuando te proponen una reunión, se confirma, cambia o se cancela, y 15 minutos antes de empezar.",
        "ejemplo": ("Rida propone una reunión", "Preparar enero: di qué horas te van", "/equipo?vista=reuniones"),
    },
    "para-hoy": {
        # 24/12/2026: services/equipo/para_hoy.py. A los monitores y administradores.
        "para": "equipo", "personal": True, "nombre": "A quién escribir hoy",
        "descripcion": "De lunes a viernes a las 9:00, los alumnos a los que toca escribir o llamar ese día.",
        "ejemplo": ("Hoy te toca escribir a 4 alumnos", "Ana, Luis y 2 más", "/equipo?vista=alumnos"),
    },
    "mensaje-alumno": {
        # 28/12/2026: lo que un alumno escribe en Mensajes. Al «equipo Nawar», a
        # los administradores; a una persona concreta, a esa persona.
        "para": "equipo", "personal": True, "nombre": "Mensajes de los alumnos",
        "descripcion": "Cuando un alumno te escribe en Mensajes, a ti o al equipo Nawar.",
        "ejemplo": ("Ana López", "Hola, ¿a qué hora es la Masterclass de esta semana?", "/mensajes"),
    },
    "mencion": {
        # 28/12/2026: services/communities/avisar_movil.py.
        "para": "equipo", "personal": True, "nombre": "Te mencionan o comentan lo tuyo",
        "descripcion": "Cuando alguien te menciona por tu nombre en la comunidad o comenta una publicación tuya.",
        "ejemplo": ("Ana te ha mencionado en Victorias", "@Rida hoy he hecho mi primera llamada en neerlandés", "/communities"),
    },
    "llamada": {
        "para": "admin", "personal": True, "nombre": "Llamada reservada",
        "descripcion": "Cada llamada que se reserva en Calendly o en la web.",
        "ejemplo": ("📞 Llamada reservada", "Ana López · jue 4 dic, 18:00 · la lleva Belén", "/dash/estadisticas?tab=llamadas"),
    },
    "matricula": {
        "para": "admin", "personal": True, "nombre": "Matrícula nueva",
        "descripcion": "Cada persona nueva que pide plaza.",
        "ejemplo": ("🆕 Matrícula nueva", "Ana López · proceso de admisión", "/dash/estadisticas?tab=matriculas"),
    },
    "soporte": {
        "para": "admin", "personal": True, "nombre": "Consultas y fallos avisados",
        "descripcion": "Cada consulta nueva, del tablón o privada, cada vez que el alumno contesta, y cuando avisa de un fallo en un ejercicio.",
        "ejemplo": ("💬 Consulta nueva: ¿cuándo se usa het?", "Ana López · No entiendo la diferencia entre de y het…", "/dash/consultas"),
    },
    "pago": {
        "para": "admin", "personal": True, "nombre": "Ventas y señales",
        "descripcion": "Cada venta, con lo que vale, cómo la paga y quién la lleva, y cada señal.",
        "ejemplo": ("💶 Venta nueva · 797 €", "Ana López · pagó 400 € y faltan 3 pagos · con Diego", "/dash/estadisticas?tab=cobros"),
    },
}


# ── Lo puro (con test) ───────────────────────────────────────────────────────


def es_de_noche(ahora: datetime) -> bool:
    h = ahora.astimezone(ZONA).hour
    return h >= HORA_ACABA or h < HORA_EMPIEZA


def proxima_manana(ahora: datetime) -> datetime:
    """Las 8:00 (Países Bajos) que vienen: hoy si aún no han llegado, si no mañana."""
    local = ahora.astimezone(ZONA)
    ocho = local.replace(hour=HORA_EMPIEZA, minute=0, second=0, microsecond=0)
    if local >= ocho:
        from datetime import timedelta

        ocho = (local + timedelta(days=1)).replace(hour=HORA_EMPIEZA, minute=0, second=0, microsecond=0)
    return ocho.astimezone(timezone.utc)


def inicio_del_dia(ahora: datetime) -> datetime:
    return ahora.astimezone(ZONA).replace(hour=0, minute=0, second=0, microsecond=0).astimezone(timezone.utc)


def cabe(tipo: str, enviados_hoy: int) -> bool:
    """¿Cabe otro aviso hoy? Los personales, siempre."""
    if (TIPOS.get(tipo) or {}).get("personal"):
        return True
    return enviados_hoy < TOPE_DIA


def empieza_la_clase(fecha: str, hora: str) -> Optional[datetime]:
    """El momento en que empieza una clase (fecha AAAA-MM-DD + «19:00»), o None."""
    try:
        h, m = (int(x) for x in str(hora or "").split(":")[:2])
        d = datetime.strptime(str(fecha or "")[:10], "%Y-%m-%d")
        return d.replace(hour=h, minute=m, tzinfo=ZONA).astimezone(timezone.utc)
    except (ValueError, TypeError):
        return None


def toca_aviso_de_clase(empieza: datetime, ahora: datetime) -> bool:
    """Desde 1 hora antes hasta 10 minutos antes de empezar."""
    from datetime import timedelta

    falta = empieza - ahora
    return timedelta(minutes=10) <= falta <= timedelta(minutes=MINUTOS_ANTES_CLASE)


def leer_apagados(texto: str) -> set[str]:
    try:
        v = json.loads(texto or "[]")
    except (ValueError, TypeError):
        return set()
    return {str(x) for x in v if str(x) in TIPOS} if isinstance(v, list) else set()


def tipos_para(es_admin: bool, encendidos: Optional[set[str]] = None, equipo: bool = False) -> list[dict]:
    """Los tipos que se enseñan a esa persona en Mi cuenta. El administrador ve
    también los de alumnos (para probarlos). Con `encendidos`, al alumno solo
    le salen los que la escuela tiene encendidos. Los del equipo (`tablero`),
    al equipo y a los administradores."""
    return [
        {"id": k, "nombre": v["nombre"], "descripcion": v["descripcion"], "para": v["para"]}
        for k, v in TIPOS.items()
        if (v["para"] == "alumno" and (es_admin or ((encendidos is None or k in encendidos) and not v.get("en_pruebas"))))
        or (v["para"] == "equipo" and (es_admin or equipo))
        or (es_admin and v["para"] == "admin")
    ]


def encendidos_escuela(cfg: Any) -> set[str]:
    """Los avisos a alumnos que la escuela tiene encendidos (02/12/2026, Correos
    y avisos → Avisos a los alumnos). org_config `avisos_movil.escuela` =
    {tipo: bool}; lo que no está, como venga de serie. Pura, con test."""
    guardado = {}
    if isinstance(cfg, dict) and isinstance(cfg.get("escuela"), dict):
        guardado = cfg["escuela"]
    out = set()
    for k, v in TIPOS.items():
        if v["para"] != "alumno":
            continue
        de_serie = not v.get("apagado_de_serie")
        valor = guardado.get(k)
        if (bool(valor) if isinstance(valor, bool) else de_serie):
            out.add(k)
    return out


def ejemplo(tipo: str) -> dict:
    t = TIPOS.get(tipo)
    if not t:
        return {"titulo": "Nawar", "texto": "Los avisos funcionan en este móvil ✅", "url": "/", "etiqueta": "prueba"}
    titulo, texto, url = t["ejemplo"]
    return {"titulo": titulo, "texto": texto + " (ejemplo)", "url": url, "etiqueta": f"prueba-{tipo}"}


# ── Quién puede y qué quiere ─────────────────────────────────────────────────


async def _config_org(org_id: int, db_session: AsyncSession) -> dict:
    from src.db.organization_config import OrganizationConfig

    fila = (
        await db_session.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))
    ).scalars().first()
    cfg = getattr(fila, "config", None) if fila else None
    return cfg if isinstance(cfg, dict) else {}


async def para_quien(org_id: int, db_session: AsyncSession) -> str:
    try:
        v = (await _config_org(org_id, db_session)).get(CLAVE_AJUSTE) or {}
        # Desde el 30/11/2026, abiertos a todos de serie («quiero lo de
        # notificaciones para todos»). Solo un "admins" puesto a mano los cierra.
        return "admins" if isinstance(v, dict) and v.get("para") == "admins" else "todos"
    except Exception:  # noqa: BLE001
        return "todos"


async def encendidos(org_id: int, db_session: AsyncSession) -> set[str]:
    try:
        return encendidos_escuela((await _config_org(org_id, db_session)).get(CLAVE_AJUSTE) or {})
    except Exception:  # noqa: BLE001
        return encendidos_escuela({})


async def guardar_encendido(org_id: int, tipo: str, encendido: bool, db_session: AsyncSession) -> set[str]:
    from sqlalchemy.orm.attributes import flag_modified

    from src.db.organization_config import OrganizationConfig

    if TIPOS.get(tipo, {}).get("para") != "alumno":
        raise ValueError("Ese aviso no existe")
    fila = (
        await db_session.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))
    ).scalars().first()
    if fila is None:
        raise ValueError("La escuela no tiene configuración")
    cfg = dict(fila.config or {})
    ajuste = dict(cfg.get(CLAVE_AJUSTE) or {}) if isinstance(cfg.get(CLAVE_AJUSTE), dict) else {}
    escuela = dict(ajuste.get("escuela") or {}) if isinstance(ajuste.get("escuela"), dict) else {}
    escuela[tipo] = bool(encendido)
    ajuste["escuela"] = escuela
    cfg[CLAVE_AJUSTE] = ajuste
    fila.config = cfg
    flag_modified(fila, "config")
    db_session.add(fila)
    await db_session.commit()
    return encendidos_escuela(ajuste)


async def es_admin(user_id: int, org_id: int, db_session: AsyncSession) -> bool:
    from src.services.orgs.acceso import rol_en_la_escuela
    from src.security.rbac.constants import ADMIN_OR_MAINTAINER_ROLE_IDS
    from src.security.rbac.rbac import is_user_superadmin

    if await is_user_superadmin(user_id, db_session):
        return True
    return (await rol_en_la_escuela(user_id, org_id, db_session)) in ADMIN_OR_MAINTAINER_ROLE_IDS


async def puede_activar(user_id: int, org_id: int, db_session: AsyncSession) -> bool:
    if await es_admin(user_id, org_id, db_session):
        return True
    return await para_quien(org_id, db_session) == "todos"


async def ids_admins(org_id: int, db_session: AsyncSession, entre: Optional[set] = None) -> set[int]:
    """De `entre` (o de todos los que tienen móvil), los administradores."""
    if entre is None:
        entre = {int(u) for u in (await db_session.execute(select(AvisoMovil.user_id))).scalars().all()}
    salida = set()
    for uid in entre:
        try:
            if await es_admin(uid, org_id, db_session):
                salida.add(uid)
        except Exception:  # noqa: BLE001
            continue
    return salida


async def apagados_de(user_id: int, db_session: AsyncSession) -> set[str]:
    from src.db.avisos_movil import AvisoMovilPref

    fila = (await db_session.execute(select(AvisoMovilPref).where(AvisoMovilPref.user_id == user_id))).scalars().first()
    return leer_apagados(fila.apagados) if fila else set()


async def guardar_apagados(user_id: int, apagados: list, db_session: AsyncSession) -> list[str]:
    from src.db.avisos_movil import AvisoMovilPref

    limpios = sorted(leer_apagados(json.dumps([str(x) for x in (apagados or [])])))
    fila = (await db_session.execute(select(AvisoMovilPref).where(AvisoMovilPref.user_id == user_id))).scalars().first()
    if fila is None:
        fila = AvisoMovilPref(user_id=user_id)
    fila.apagados = json.dumps(limpios)
    fila.updated_at = _ahora()
    db_session.add(fila)
    await db_session.commit()
    return limpios


async def _org_id(db_session: AsyncSession) -> int:
    from src.db.organizations import Organization

    org = (await db_session.execute(select(Organization).order_by(Organization.id).limit(1))).scalars().first()  # type: ignore[arg-type]
    return int(org.id) if org and org.id else 0


# ── Avisar a una persona ─────────────────────────────────────────────────────


async def _ya_avisado(user_id: int, clave: str, db_session: AsyncSession) -> bool:
    from src.db.avisos_movil import AvisoMovilEnviado

    return (
        await db_session.execute(
            select(AvisoMovilEnviado.id).where(AvisoMovilEnviado.user_id == user_id, AvisoMovilEnviado.clave == clave).limit(1)
        )
    ).first() is not None


async def _enviados_hoy(user_id: int, ahora: datetime, db_session: AsyncSession) -> int:
    """Los avisos NO personales que ya le han llegado hoy."""
    from src.db.avisos_movil import AvisoMovilEnviado

    no_personales = [k for k, v in TIPOS.items() if not v["personal"]]
    filas = (
        await db_session.execute(
            select(AvisoMovilEnviado.id).where(
                AvisoMovilEnviado.user_id == user_id,
                AvisoMovilEnviado.tipo.in_(no_personales),  # type: ignore[attr-defined]
                AvisoMovilEnviado.at >= inicio_del_dia(ahora).isoformat(),
            )
        )
    ).all()
    return len(filas)


async def _a_sus_moviles(user_id: int, tipo: str, aviso: dict, db_session: AsyncSession, ahora: datetime) -> dict:
    """Manda ya (si cabe en el tope). Apunta lo que se ha enviado."""
    from src.db.avisos_movil import AvisoMovilEnviado

    filas = list((await db_session.execute(select(AvisoMovil).where(AvisoMovil.user_id == user_id))).scalars().all())
    if not filas:
        return {"enviados": 0, "motivo": "sin-movil"}
    if not cabe(tipo, await _enviados_hoy(user_id, ahora, db_session)):
        return {"enviados": 0, "motivo": "tope"}
    r = await mandar(filas, aviso, db_session)
    if r.get("enviados"):
        db_session.add(AvisoMovilEnviado(user_id=user_id, clave="hecho:" + str(aviso.get("etiqueta") or ""), tipo=tipo, at=ahora.isoformat(),
            # Lo que decía, para enseñarlo en la ficha del alumno (24/12/2026).
            titulo=str(aviso.get("titulo") or "")[:160], texto=str(aviso.get("texto") or "")[:300]))
        await db_session.commit()
    return r


async def avisar_usuario(
    user_id: int,
    tipo: str,
    titulo: str,
    texto: str,
    url: str,
    clave: str,
    db_session: AsyncSession,
    ahora: Optional[datetime] = None,
    caduca: Optional[datetime] = None,
) -> dict:
    """Un aviso a una persona, con todas las reglas. `clave` única por cosa
    («correccion:123»): la misma clave no se avisa dos veces."""
    from src.db.avisos_movil import AvisoMovilCola, AvisoMovilEnviado

    if apagado() or tipo not in TIPOS or not user_id:
        return {"enviados": 0, "motivo": "apagado"}
    ahora = ahora or datetime.now(timezone.utc)
    tiene = (await db_session.execute(select(AvisoMovil.id).where(AvisoMovil.user_id == user_id).limit(1))).first()
    if tiene is None:
        return {"enviados": 0, "motivo": "sin-movil"}
    if tipo in await apagados_de(user_id, db_session):
        return {"enviados": 0, "motivo": "lo-apago"}
    if TIPOS[tipo]["para"] == "alumno":
        # La escuela puede apagar un tipo para todos (Avisos a los alumnos).
        try:
            org_id = await _org_id(db_session)
        except Exception:  # noqa: BLE001 — sin saber la escuela, como de serie
            await db_session.rollback()
            org_id = 0
        activos = await encendidos(org_id, db_session) if org_id else encendidos_escuela({})
        if tipo not in activos:
            return {"enviados": 0, "motivo": "apagado-escuela"}
    clave = (clave or "")[:200]
    if clave:
        if await _ya_avisado(user_id, clave, db_session):
            return {"enviados": 0, "motivo": "ya"}
        db_session.add(AvisoMovilEnviado(user_id=user_id, clave=clave, tipo="", at=ahora.isoformat()))
        await db_session.commit()
    aviso = {"titulo": titulo, "texto": texto, "url": url, "etiqueta": (clave or tipo)[:80]}
    if TIPOS[tipo]["para"] == "alumno" and not TIPOS[tipo].get("a_su_hora") and es_de_noche(ahora):
        cuando = proxima_manana(ahora)
        if caduca is not None and caduca <= cuando:
            return {"enviados": 0, "motivo": "caduca-de-noche"}
        db_session.add(
            AvisoMovilCola(
                user_id=user_id, tipo=tipo, aviso=json.dumps(aviso, ensure_ascii=False),
                enviar_desde=cuando.isoformat(), caduca=caduca.isoformat() if caduca else "", created_at=ahora.isoformat(),
            )
        )
        await db_session.commit()
        return {"enviados": 0, "motivo": "a-la-manana"}
    return await _a_sus_moviles(user_id, tipo, aviso, db_session, ahora)


def avisar_usuario_sin_esperar(user_id: int, tipo: str, titulo: str, texto: str, url: str, clave: str) -> None:
    """Lo mismo en segundo plano, con su propia conexión. Nunca lanza."""
    if apagado():
        return

    async def _hacer() -> None:
        try:
            from src.core.events.database import _async_session_factory

            async with _async_session_factory() as db_session:
                await avisar_usuario(user_id, tipo, titulo, texto, url, clave, db_session)
        except Exception as e:  # noqa: BLE001
            logger.warning("Avisos en el móvil (%s): %s", tipo, e)

    _en_segundo_plano(_hacer())


def avisar_por_correo_sin_esperar(email: str, tipo: str, titulo: str, texto: str, url: str, clave: str) -> None:
    """Igual, buscando a la persona por su correo (las consultas viven fuera)."""
    if apagado() or not email:
        return

    async def _hacer() -> None:
        try:
            from src.core.events.database import _async_session_factory
            from src.db.users import User

            async with _async_session_factory() as db_session:
                uid = (
                    await db_session.execute(select(User.id).where(User.email == email.strip().lower()))
                ).scalars().first()
                if uid is None:
                    uid = (await db_session.execute(select(User.id).where(User.email == email.strip()))).scalars().first()
                if uid:
                    await avisar_usuario(int(uid), tipo, titulo, texto, url, clave, db_session)
        except Exception as e:  # noqa: BLE001
            logger.warning("Avisos en el móvil (%s): %s", tipo, e)

    _en_segundo_plano(_hacer())


def _en_segundo_plano(corrutina) -> None:
    try:
        tarea = asyncio.get_running_loop().create_task(corrutina)
        _tareas.add(tarea)
        tarea.add_done_callback(_tareas.discard)
    except RuntimeError:
        corrutina.close()  # sin bucle (un hilo): no se avisa


# ── Los avisos de ventas, al administrador ───────────────────────────────────


def _tipo_de_clave(clave: str) -> str:
    pref = (clave or "").split(":", 1)[0]
    return pref if pref in ("llamada", "matricula", "pago", "soporte", "mensaje-alumno") else ""


async def avisar_admins(aviso: dict, db_session: AsyncSession, clave: str = "") -> dict:
    """A los móviles de los administradores (solo a ellos: desde que los
    alumnos también podrán activarlos, ya no vale «todos los móviles»)."""
    if apagado() or not _primera_vez(clave):
        return {"enviados": 0}
    filas = list((await db_session.execute(select(AvisoMovil))).scalars().all())
    if not filas:
        return {"enviados": 0}
    org_id = await _org_id(db_session)
    admins = await ids_admins(org_id, db_session, {f.user_id for f in filas})
    tipo = _tipo_de_clave(clave)
    if tipo:
        admins = {u for u in admins if tipo not in await apagados_de(u, db_session)}
    filas = [f for f in filas if f.user_id in admins]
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

    _en_segundo_plano(_hacer())


# ── La vuelta de cada 5 minutos ──────────────────────────────────────────────


async def enviar_cola(db_session: AsyncSession, ahora: Optional[datetime] = None) -> int:
    """Lo que esperaba a la mañana y ya puede salir."""
    from src.db.avisos_movil import AvisoMovilCola

    ahora = ahora or datetime.now(timezone.utc)
    if es_de_noche(ahora):
        return 0
    filas = list(
        (
            await db_session.execute(
                select(AvisoMovilCola).where(AvisoMovilCola.enviar_desde <= ahora.isoformat()).order_by(AvisoMovilCola.id).limit(200)  # type: ignore[arg-type]
            )
        ).scalars().all()
    )
    enviados = 0
    for f in filas:
        await db_session.delete(f)
        await db_session.commit()
        if f.caduca and f.caduca <= ahora.isoformat():
            continue
        try:
            aviso = json.loads(f.aviso or "{}")
        except ValueError:
            continue
        r = await _a_sus_moviles(f.user_id, f.tipo, aviso, db_session, ahora)
        enviados += int(r.get("enviados") or 0)
    return enviados


async def recordar_clases(org_id: int, db_session: AsyncSession, ahora: Optional[datetime] = None) -> int:
    """«Tu clase empieza en 1 hora» a los alumnos con móvil de cada clase de hoy."""
    ahora = ahora or datetime.now(timezone.utc)
    con_movil = {int(u) for u in (await db_session.execute(select(AvisoMovil.user_id))).scalars().all()}
    if not con_movil:
        return 0
    from src.services.notifications.resumen_semanal import _clases_de_la_semana, lunes_de

    hoy = ahora.astimezone(ZONA).date()
    clases, _tareas_pend = await _clases_de_la_semana(org_id, lunes_de(hoy), hoy.isoformat(), db_session)
    hechos = 0
    for uid, lista in clases.items():
        if uid not in con_movil:
            continue
        for c in lista:
            if c.get("fecha") != hoy.isoformat():
                continue
            empieza = empieza_la_clase(c["fecha"], c.get("hora") or "")
            if empieza is None or not toca_aviso_de_clase(empieza, ahora):
                continue
            palabra = c.get("palabra") or "clase"
            tema = f" · «{c['tema']}»" if c.get("tema") else ""
            url = str(c.get("url") or "")
            url = "/sala/" + url.rsplit("/course/", 1)[-1] if "/course/" in url else "/clases"
            titulo = "Tu sesión empieza en 1 hora" if palabra == "sesión" else "Tu clase empieza en 1 hora"
            r = await avisar_usuario(
                uid, "clase", titulo, f"{c.get('curso', '')} · hoy {c.get('hora')}{tema}", url,
                f"clase:{c['fecha']}:{url}", db_session, ahora=ahora, caduca=empieza,
            )
            hechos += int(r.get("enviados") or 0)
    return hechos


async def recordar_plan(db_session: AsyncSession, ahora: Optional[datetime] = None) -> int:
    """«Tu rato de neerlandés», por el móvil, a la hora que eligió en «Tu plan»,
    los días que eligió, si ese día aún no ha entrado. Las MISMAS reglas que el
    correo (`plan.toca_recordar`: dentro de las 3 horas siguientes a su hora,
    uno al día y se calla tras 3 seguidos sin volver) y la misma marca
    (`plan["avisos"]`): si sale por el móvil, el correo de ese día ya no sale.
    Solo a quien tiene la casilla «Recuérdamelo» y un móvil con avisos."""
    from src.db.student_progress import StudentProgress, StudentVisitDay
    from src.services.plan import plan as PL

    ahora = ahora or datetime.now(timezone.utc)
    ahora_nl = ahora.astimezone(ZONA)
    hoy = ahora_nl.date().isoformat()
    con_movil = {int(u) for u in (await db_session.execute(select(AvisoMovil.user_id))).scalars().all()}
    if not con_movil:
        return 0
    filas = list(
        (await db_session.execute(select(StudentProgress).where(StudentProgress.user_id.in_(list(con_movil))))).scalars().all()  # type: ignore[attr-defined]
    )
    entraron = set(
        (
            await db_session.execute(
                select(StudentVisitDay.user_id).where(StudentVisitDay.user_id.in_(list(con_movil)), StudentVisitDay.day == hoy)  # type: ignore[attr-defined]
            )
        ).scalars()
    )
    # Leído antes del bucle: cada aviso hace commit y deja las filas caducadas.
    datos = [(f.id, int(f.user_id), f.plan, f.last_visit_date or "") for f in filas]
    hechos = 0
    for fila_id, uid, crudo, ultima in datos:
        try:
            plan = PL.leer(crudo)
            entro = uid in entraron or ultima == hoy
            if not PL.toca_recordar(plan, ahora_nl, entro, ultima):
                continue
            minutos = int(plan.get("minutos") or 0)
            texto = (f"Hoy te tocaban {minutos} minutos." if minutos else "Hoy te tocaba.") + " Sigue donde lo dejaste."
            r = await avisar_usuario(
                uid, "plan", "Tu rato de neerlandés", texto, "/", f"plan:{hoy}", db_session, ahora=ahora
            )
            if r.get("enviados"):
                fila = await db_session.get(StudentProgress, fila_id)
                p2 = PL.leer(fila.plan)
                p2["avisos"] = (p2["avisos"] + [hoy])[-10:]
                fila.plan = json.dumps(p2, ensure_ascii=False)
                db_session.add(fila)
                await db_session.commit()
                hechos += 1
        except Exception as e:  # noqa: BLE001
            logger.warning("Avisos en el móvil (plan): %s", e)
            try:
                await db_session.rollback()
            except Exception:  # noqa: BLE001
                pass
    return hechos


async def grabacion_publicada(semana_id: int, db_session: AsyncSession) -> int:
    """«Ya está la grabación», solo a quien NO vino a esa clase (si no se sabe
    quién vino, a todos los de la clase)."""
    from src.db.tareas import TareaSemana
    from src.services.tareas import tareas as T

    s = await db_session.get(TareaSemana, semana_id)
    if s is None:
        return 0
    con_movil = {int(u) for u in (await db_session.execute(select(AvisoMovil.user_id))).scalars().all()}
    if not con_movil:
        return 0
    lista = await T.lista_de_clase(s.org_id, s, db_session)
    curso = await T.curso_de(s.course_uuid, db_session)
    nombre = getattr(curso, "name", "") or "Tu clase"
    tema = f" · «{s.tema.strip()}»" if (s.tema or "").strip() else ""
    hechos = 0
    for a in lista.get("alumnos") or []:
        uid = int(a.get("user_id") or 0)
        if uid not in con_movil or a.get("va_a_otra"):
            continue
        fue = a.get("fue")
        if fue is None:
            fue = a.get("en_sala")
        if fue:
            continue
        r = await avisar_usuario(
            uid, "grabacion", "Ya está la grabación de tu clase", f"{nombre}{tema}. Por si no pudiste venir.",
            f"/grabacion/{T.uuid_curso(s.course_uuid)}/semana-{s.id}", f"grabacion:{s.id}", db_session,
        )
        hechos += int(r.get("enviados") or 0)
    return hechos


def grabacion_publicada_sin_esperar(semana_id: int) -> None:
    if apagado():
        return

    async def _hacer() -> None:
        try:
            from src.core.events.database import _async_session_factory

            async with _async_session_factory() as db_session:
                await grabacion_publicada(semana_id, db_session)
        except Exception as e:  # noqa: BLE001
            logger.warning("Avisos en el móvil (grabación): %s", e)

    _en_segundo_plano(_hacer())


#: Cada cuánto se mira si a alguien se le ha abierto un módulo (es la cuenta
#: más cara de la vuelta: una por alumno con móvil).
MINUTOS_ENTRE_MODULOS = 30
DIAS_AVISO_MODULO = 3
_ultima_de_modulos: dict[str, datetime] = {}


def modulos_para_avisar(estado: dict, entrada: Optional[datetime], ahora: datetime) -> list[dict]:
    """Puro, con test. De los módulos de un alumno (`estado_avance`), los que se
    le han abierto de verdad hace poco: por su avance o a mano (no los de su
    primer día ni los que se quedan abiertos por haberlos empezado), en los
    últimos 3 días y ya abiertos."""
    from datetime import timedelta

    salida = []
    for paso in (estado or {}).values():
        abre = paso.get("abre")
        if not paso.get("abierto") or paso.get("como") not in ("avance", "mano") or abre is None:
            continue
        if abre > ahora or abre < ahora - timedelta(days=DIAS_AVISO_MODULO):
            continue
        if entrada is not None and abre <= entrada + timedelta(hours=1):
            continue
        salida.append(paso)
    return salida


async def modulos_abiertos(org_id: int, db_session: AsyncSession, ahora: Optional[datetime] = None, forzar: bool = False) -> int:
    """«Se te ha abierto el módulo N»: a los alumnos con móvil, una vez por
    módulo (`modulo:<capítulo>`). Mira el avance de cada uno como mucho cada
    30 minutos. No apunta nada en `modulo_abierto`: de eso y del correo se
    encarga la tarea diaria."""
    from datetime import timedelta

    from src.services.courses import avance_modulos as AV
    from src.services.courses.locks import get_drip_settings

    ahora = ahora or datetime.now(timezone.utc)
    ultima = _ultima_de_modulos.get("ultima")
    if not forzar and ultima and ahora - ultima < timedelta(minutes=MINUTOS_ENTRE_MODULOS):
        return 0
    _ultima_de_modulos["ultima"] = ahora
    con_movil = {int(u) for u in (await db_session.execute(select(AvisoMovil.user_id))).scalars().all()}
    if not con_movil:
        return 0
    drip = await get_drip_settings(org_id, db_session)
    if not drip:
        return 0
    con_avance = await AV.ids_con_avance(org_id, db_session, drip)
    hechos = 0
    for uid in sorted(con_movil & con_avance):
        try:
            estado = await AV.estado_avance(uid, org_id, db_session, drip=drip, ahora=ahora)
            if not estado:
                continue
            entrada = await AV.entrada_de_alumno(uid, org_id, db_session)
            for paso in modulos_para_avisar(estado, entrada, ahora):
                numero = paso.get("numero")
                titulo = f"Se te ha abierto el módulo {numero}" if numero else "Tienes un módulo nuevo"
                r = await avisar_usuario(
                    uid, "modulo", titulo, f"{paso.get('nombre') or 'Formación'}. Ya puedes empezarlo.",
                    f"/course/{AV.FORMACION_UUID}", f"modulo:{paso['uuid']}", db_session, ahora=ahora,
                )
                hechos += int(r.get("enviados") or 0)
        except Exception as e:  # noqa: BLE001
            logger.warning("Avisos en el móvil (módulos): %s", e)
            try:
                await db_session.rollback()
            except Exception:  # noqa: BLE001
                pass
    return hechos


# ── «Te faltan 3 puntos para otra papeleta» (02/12/2026, APAGADO de serie) ──

DIA_PAPELETA = 15
HORA_PAPELETA = 11


def texto_papeleta(papeletas: int, faltan: int, mes_nombre: str) -> tuple[str, str]:
    """El aviso de mitad de mes. Pura, con test."""
    mes = (mes_nombre or "").split(" ")[0]
    pts = "1 punto" if faltan == 1 else f"{faltan} puntos"
    te = "Te falta" if faltan == 1 else "Te faltan"
    if papeletas <= 0:
        return (
            f"{te} {pts} para tu primera papeleta",
            f"Con ella entras en el sorteo de {mes}. Una clase o una tarea y ya casi lo tienes.",
        )
    return (
        f"{te} {pts} para otra papeleta",
        f"Ya tienes {papeletas} para el sorteo de {mes}. Cuantas más, más opciones de ganar.",
    )


async def recordar_papeletas(org_id: int, db_session: AsyncSession, ahora: Optional[datetime] = None, forzar: bool = False) -> int:
    """El día 15 de cada mes, desde las 11:00 (hora NL), a cada alumno con
    móvil que ve sus puntos: cuántos le faltan para la siguiente papeleta. Solo
    si la escuela tiene encendido el aviso «papeleta» (de serie, apagado). Una
    vez al mes por escuela (marca con user_id 0) y por alumno (su clave)."""
    from src.db.avisos_movil import AvisoMovilEnviado
    from src.services.puntos import puntos as P

    ahora = ahora or datetime.now(timezone.utc)
    nl = ahora.astimezone(ZONA)
    if not forzar and (nl.day != DIA_PAPELETA or nl.hour < HORA_PAPELETA):
        return 0
    if "papeleta" not in await encendidos(org_id, db_session):
        return 0
    mes = P.mes_actual(ahora)
    if mes != P.mes_del_sorteo(ahora):
        return 0
    marca = f"vuelta-papeleta:{mes}"
    if not forzar and await _ya_avisado(0, marca, db_session):
        return 0
    db_session.add(AvisoMovilEnviado(user_id=0, clave=marca, tipo="", at=ahora.isoformat()))
    await db_session.commit()
    con_movil = sorted({int(u) for u in (await db_session.execute(select(AvisoMovil.user_id))).scalars().all()})
    ven = [u for u in con_movil if await P.lo_ve(u, org_id, db_session)]
    if not ven:
        return 0
    from src.security.rbac.constants import STUDENT_ROLE_ID
    from src.services.orgs.acceso import rol_en_la_escuela

    alumnos = [u for u in ven if (await rol_en_la_escuela(u, org_id, db_session)) == STUDENT_ROLE_ID]
    eventos = await P.eventos_de(alumnos, org_id, db_session)
    hechos = 0
    for uid in alumnos:
        r = P.resumen(eventos.get(uid, []), mes)
        titulo, texto = texto_papeleta(r["papeletas"], r["para_la_siguiente"], P.nombre_del_mes(mes))
        out = await avisar_usuario(uid, "papeleta", titulo, texto, "/logros", f"papeleta:{mes}", db_session, ahora=ahora)
        hechos += int(out.get("enviados") or 0)
    return hechos


async def vuelta(db_session: AsyncSession, ahora: Optional[datetime] = None) -> dict:
    """Cada 5 minutos (`core/events/events.py`): la cola de la mañana, los
    avisos de clase y limpiar las marcas de más de 40 días."""
    from datetime import timedelta

    from src.db.avisos_movil import AvisoMovilEnviado

    ahora = ahora or datetime.now(timezone.utc)
    salida = {"cola": 0, "clases": 0, "plan": 0, "modulos": 0, "papeletas": 0}
    if apagado():
        return salida
    salida["cola"] = await enviar_cola(db_session, ahora)
    org_id = await _org_id(db_session)
    if org_id:
        salida["clases"] = await recordar_clases(org_id, db_session, ahora)
    salida["plan"] = await recordar_plan(db_session, ahora)
    if org_id:
        salida["modulos"] = await modulos_abiertos(org_id, db_session, ahora)
        try:
            salida["papeletas"] = await recordar_papeletas(org_id, db_session, ahora)
        except Exception:  # noqa: BLE001 — que no pare lo demás
            try:
                await db_session.rollback()
            except Exception:  # noqa: BLE001
                pass
        # Las reuniones del equipo que empiezan ya (28/12/2026).
        try:
            from src.services.equipo.reuniones import avisar_las_que_empiezan

            salida["reuniones"] = await avisar_las_que_empiezan(org_id, db_session, ahora)
        except Exception:  # noqa: BLE001
            try:
                await db_session.rollback()
            except Exception:  # noqa: BLE001
                pass
        # A quién escribir hoy (24/12/2026): de lunes a viernes, a las 9.
        try:
            from src.services.equipo.para_hoy import avisar_por_la_manana

            salida["para_hoy"] = await avisar_por_la_manana(org_id, db_session, ahora)
        except Exception:  # noqa: BLE001
            try:
                await db_session.rollback()
            except Exception:  # noqa: BLE001
                pass
        # El reto de la semana (23/12/2026): lunes y domingo.
        try:
            from src.services.opdracht.opdracht import recordar as recordar_reto

            salida["reto"] = await recordar_reto(org_id, db_session, ahora)
        except Exception:  # noqa: BLE001
            try:
                await db_session.rollback()
            except Exception:  # noqa: BLE001
                pass
    viejas = list(
        (
            await db_session.execute(
                select(AvisoMovilEnviado).where(AvisoMovilEnviado.at < (ahora - timedelta(days=40)).isoformat()).limit(500)
            )
        ).scalars().all()
    )
    for v in viejas:
        await db_session.delete(v)
    if viejas:
        await db_session.commit()
    return salida
