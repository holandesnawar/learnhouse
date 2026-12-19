"""
Avisos a la APP de la escuela (iPhone y Android), por Firebase Cloud Messaging
(14/12/2026).

Usuario: «vamos con todo… apple y android a la vez». La app es la escuela de
siempre dentro de un marco nativo (Capacitor, `apps/movil`). Dentro de la app
el «Web Push» de los navegadores no existe (en el iPhone, nunca), así que la
app le da a la escuela un «token» de Firebase y la escuela manda ahí.

POR QUÉ FIREBASE PARA LOS DOS
- Android solo recibe avisos por Firebase.
- En el iPhone, Firebase se los pasa a Apple (APNs) con la clave .p8 que el
  administrador sube a Firebase. Así la escuela habla con UN solo servicio, por
  HTTPS normal (Apple pide HTTP/2, que la escuela no tiene instalado), y con UN
  solo secreto en Railway.

DÓNDE SE GUARDA
Cada móvil con la app es una fila más de `aviso_movil` (la misma tabla de los
avisos del navegador), con `endpoint = "fcm:<token>"` y sin claves de cifrado.
Así todas las reglas que ya hay (a quién, de noche, el tope, apagar tipos)
valen igual para la app: `mandar` decide por el prefijo.

EL SECRETO
`LEARNHOUSE_FCM_CUENTA`: el JSON entero de la «cuenta de servicio» de Firebase
(Configuración del proyecto → Cuentas de servicio → Generar clave privada).
Vale también en base64. Sin él no se manda nada a la app y no se rompe nada:
`configurado()` lo dice y la pantalla lo enseña.

Con la cuenta se firma (RS256) un JWT y Google lo cambia por un permiso de una
hora (`_permiso`, guardado en memoria hasta 5 minutos antes de caducar).
"""

import base64
import json
import logging
import os
import re
import time
from typing import Any, Optional

import httpx
import jwt

logger = logging.getLogger(__name__)

PREFIJO = "fcm:"
ALCANCE = "https://www.googleapis.com/auth/firebase.messaging"
#: El canal de Android que crea la app (lo crea `lib/nawar/app` al arrancar).
CANAL_ANDROID = "avisos"

_permiso_cache: dict[str, Any] = {"token": "", "hasta": 0.0, "huella": ""}
_TOKEN_VALIDO = re.compile(r"^[A-Za-z0-9_:\-\.]{20,4096}$")


def es_de_app(endpoint: str) -> bool:
    return (endpoint or "").startswith(PREFIJO)


def endpoint_de(token: str) -> str:
    return PREFIJO + (token or "").strip()


def token_valido(token: str) -> bool:
    return bool(_TOKEN_VALIDO.match((token or "").strip()))


def cuenta() -> Optional[dict]:
    """La cuenta de servicio de Firebase, o None si no está puesta o no vale."""
    crudo = (os.environ.get("LEARNHOUSE_FCM_CUENTA") or "").strip()
    if not crudo:
        return None
    texto = crudo
    if not texto.startswith("{"):
        try:
            texto = base64.b64decode(texto).decode("utf-8")
        except Exception:  # noqa: BLE001
            return None
    try:
        datos = json.loads(texto)
    except Exception:  # noqa: BLE001
        return None
    if not isinstance(datos, dict):
        return None
    if not datos.get("client_email") or not datos.get("private_key") or not datos.get("project_id"):
        return None
    return datos


def configurado() -> bool:
    return cuenta() is not None


def mensaje(token: str, aviso: dict) -> dict:
    """El cuerpo para la API v1 de Firebase (puro, con test)."""
    titulo = str(aviso.get("titulo") or "Holandés Nawar")[:120]
    texto = str(aviso.get("texto") or "")[:300]
    url = str(aviso.get("url") or "/")[:300]
    etiqueta = str(aviso.get("etiqueta") or "")[:80]
    android_notif: dict[str, Any] = {
        "channel_id": CANAL_ANDROID,
        "color": "#1D0084",
        "icon": "ic_stat_nawar",
        "default_sound": True,
    }
    if etiqueta:
        android_notif["tag"] = etiqueta
    aps: dict[str, Any] = {"sound": "default"}
    if etiqueta:
        aps["thread-id"] = etiqueta
    return {
        "message": {
            "token": token,
            "notification": {"title": titulo, "body": texto},
            # Lo que lee la app al tocar el aviso: a qué página ir.
            "data": {"url": url, "tag": etiqueta},
            "android": {"priority": "HIGH", "ttl": "21600s", "notification": android_notif},
            "apns": {
                "headers": {"apns-priority": "10", "apns-expiration": str(int(time.time()) + 6 * 3600)},
                "payload": {"aps": aps},
            },
        }
    }


def _huella(datos: dict) -> str:
    return str(datos.get("client_email")) + "|" + str(datos.get("private_key_id") or "")


async def _permiso(cliente: httpx.AsyncClient, datos: dict) -> str:
    ahora = time.time()
    huella = _huella(datos)
    if _permiso_cache["token"] and _permiso_cache["huella"] == huella and _permiso_cache["hasta"] > ahora + 300:
        return str(_permiso_cache["token"])
    destino = datos.get("token_uri") or "https://oauth2.googleapis.com/token"
    firmado = jwt.encode(
        {"iss": datos["client_email"], "scope": ALCANCE, "aud": destino, "iat": int(ahora), "exp": int(ahora) + 3600},
        datos["private_key"],
        algorithm="RS256",
        headers={"kid": datos.get("private_key_id")} if datos.get("private_key_id") else None,
    )
    r = await cliente.post(
        destino,
        data={"grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer", "assertion": firmado},
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    if r.status_code != 200:
        raise RuntimeError(f"Google no dio permiso para Firebase ({r.status_code})")
    j = r.json()
    _permiso_cache.update({"token": j.get("access_token", ""), "hasta": ahora + float(j.get("expires_in") or 3600), "huella": huella})
    return str(_permiso_cache["token"])


def token_muerto(estado: int, cuerpo: Any) -> bool:
    """Firebase dice que ese móvil ya no existe (app borrada, token viejo)."""
    if estado == 404:
        return True
    if estado == 400:
        try:
            detalles = (cuerpo or {}).get("error", {}).get("details", []) or []
            for d in detalles:
                if str(d.get("errorCode") or "") in {"UNREGISTERED", "INVALID_ARGUMENT"} and "token" in json.dumps(cuerpo).lower():
                    return True
        except Exception:  # noqa: BLE001
            return False
    return False


async def mandar_uno(cliente: httpx.AsyncClient, endpoint: str, aviso: dict) -> tuple[int, str]:
    """Manda a un móvil con la app. Devuelve (estado, motivo). Estado 410 =
    ese móvil ya no existe (la fila se borra, como con el navegador)."""
    datos = cuenta()
    if datos is None:
        return 0, "sin-firebase"
    token = endpoint[len(PREFIJO):]
    permiso = await _permiso(cliente, datos)
    r = await cliente.post(
        f"https://fcm.googleapis.com/v1/projects/{datos['project_id']}/messages:send",
        json=mensaje(token, aviso),
        headers={"Authorization": f"Bearer {permiso}"},
    )
    if 200 <= r.status_code < 300:
        return r.status_code, ""
    try:
        cuerpo = r.json()
    except Exception:  # noqa: BLE001
        cuerpo = {}
    if token_muerto(r.status_code, cuerpo):
        return 410, "token-viejo"
    return r.status_code, motivo_de(r.status_code, cuerpo)


#: Qué quiere decir cada código de Firebase, para el administrador (19/12/2026:
#: «UNAUTHENTICATED, 401» no le decía nada a nadie). El más habitual con el
#: iPhone es THIRD_PARTY_AUTH_ERROR: Apple no acepta la clave .p8 que tiene
#: Firebase (otra clave, otro Key ID, otro Team ID o la app de otro id).
_EXPLICACION = {
    "THIRD_PARTY_AUTH_ERROR": "Apple no acepta la clave de avisos que tiene Firebase: en Firebase → Configuración del proyecto → Cloud Messaging → la app de iOS, vuelve a subir la clave .p8 con su Key ID y el Team ID",
    "SENDER_ID_MISMATCH": "el móvil se registró con otro proyecto de Firebase",
    "QUOTA_EXCEEDED": "Firebase ha cortado por demasiados avisos seguidos; prueba en un rato",
    "UNAVAILABLE": "Firebase no contesta ahora mismo; prueba en un rato",
    "INTERNAL": "fallo dentro de Firebase; prueba en un rato",
    "INVALID_ARGUMENT": "Firebase no entiende el aviso",
    "UNREGISTERED": "este móvil ya no tiene la app registrada",
    "UNAUTHENTICATED": "casi siempre es la clave de Apple en Firebase (Configuración del proyecto → Cloud Messaging → la app de iOS: vuelve a subir la .p8 con su Key ID y el Team ID)",
    "PERMISSION_DENIED": "la cuenta de servicio de LEARNHOUSE_FCM_CUENTA no tiene permiso para mandar avisos en ese proyecto",
}


def motivo_de(estado: int, cuerpo: Any) -> str:
    """El motivo de un fallo de Firebase, en claro: primero su `errorCode`
    (lo que de verdad dice qué pasa), luego el `status` y el código HTTP."""
    codigo = ""
    estado_txt = ""
    try:
        error = (cuerpo or {}).get("error", {}) or {}
        estado_txt = str(error.get("status") or "")
        for d in error.get("details", []) or []:
            if d.get("errorCode"):
                codigo = str(d["errorCode"])
                break
    except Exception:  # noqa: BLE001
        pass
    clave = codigo or estado_txt
    if not clave:
        return str(estado)
    explicacion = _EXPLICACION.get(codigo) or _EXPLICACION.get(estado_txt) or ""
    return f"{clave} ({estado})" + (f": {explicacion}" if explicacion else "")
