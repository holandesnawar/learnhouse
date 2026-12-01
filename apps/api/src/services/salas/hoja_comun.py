"""
«Enseñar a todas las salas» (01/12/2026).

Usuario: «al dividir en grupos del Spreek Club, que la pizarra se comparta en
las otras salas también, para que el profe deje el ejercicio y pueda ir de
sala en sala corrigiendo… un botón tipo compartir esto para todas las salas
hasta que él no lo apague».

Por qué no se hace con Daily: lo que se comparte en la llamada se queda en la
sala principal; en las salas pequeñas no se ve. Así que no pasa por Daily:
- La pizarra del profe manda cada pocos segundos una FOTO de la página entera
  (JPEG, ~100 KB) a la escuela, solo si ha cambiado, y una de «sigo aquí»
  cada 15 s.
- La página de la sala de cada alumno pregunta cada 5 s si hay hoja y qué
  versión, y si cambió, baja la foto y la pinta al lado de la llamada. Da
  igual en qué sala pequeña esté.
- «Dejar de enseñar» la quita; si la pizarra del profe deja de mandar (cerró
  la pestaña), a los 45 s deja de salir sola.

Se guarda en la MEMORIA del proceso de la API (una sola foto por clase, la
última): no hay tabla ni archivo. Si la API se reinicia se pierde, y vuelve
con el siguiente «sigo aquí» del profe.

Carga: con 50 alumnos son ~10 preguntas por segundo, muy baratas (no tocan la
base de datos: el permiso para ver el curso se recuerda 10 min por persona),
y una foto nueva por alumno solo cuando el profe escribe.
"""

import time
from typing import Optional

#: Sin «sigo aquí» del profe en este tiempo, la hoja deja de salir.
CADUCA_SEG = 45
#: La foto, como mucho (la pantalla manda ~100-300 KB).
MAX_BYTES = 3 * 1024 * 1024
#: Cuánto se recuerda que alguien puede ver un curso.
PERMISO_SEG = 600

_HOJAS: dict[str, dict] = {}
_PERMISOS: dict[tuple[int, str], float] = {}


def _clave(course_uuid: str) -> str:
    return str(course_uuid or "").replace("course_", "", 1)


def poner(course_uuid: str, datos: bytes, tipo: str, por: str, ahora: Optional[float] = None) -> dict:
    """Guarda la foto. Si es la misma que ya había, solo renueva el «sigo aquí»
    (la versión no cambia y los alumnos no la vuelven a bajar)."""
    ahora = time.time() if ahora is None else ahora
    k = _clave(course_uuid)
    antes = _HOJAS.get(k)
    if antes and antes["datos"] == datos:
        antes["at"] = ahora
        return estado(course_uuid, ahora)
    version = int(ahora * 1000)
    if antes and version <= antes["version"]:
        version = antes["version"] + 1
    _HOJAS[k] = {"datos": datos, "tipo": tipo, "por": por, "version": version, "at": ahora}
    return estado(course_uuid, ahora)


def sigo_aqui(course_uuid: str, ahora: Optional[float] = None) -> dict:
    h = _HOJAS.get(_clave(course_uuid))
    if h:
        h["at"] = time.time() if ahora is None else ahora
    return estado(course_uuid, ahora)


def quitar(course_uuid: str) -> None:
    _HOJAS.pop(_clave(course_uuid), None)


def _viva(course_uuid: str, ahora: Optional[float] = None) -> Optional[dict]:
    ahora = time.time() if ahora is None else ahora
    k = _clave(course_uuid)
    h = _HOJAS.get(k)
    if not h:
        return None
    if ahora - h["at"] > CADUCA_SEG:
        _HOJAS.pop(k, None)
        return None
    return h


def estado(course_uuid: str, ahora: Optional[float] = None) -> dict:
    h = _viva(course_uuid, ahora)
    if not h:
        return {"activo": False, "version": 0, "por": ""}
    return {"activo": True, "version": h["version"], "por": h["por"]}


def foto(course_uuid: str, ahora: Optional[float] = None) -> Optional[tuple[bytes, str, int]]:
    h = _viva(course_uuid, ahora)
    return (h["datos"], h["tipo"], h["version"]) if h else None


def puede_ver(user_id: int, course_uuid: str, ahora: Optional[float] = None) -> bool:
    ahora = time.time() if ahora is None else ahora
    hasta = _PERMISOS.get((int(user_id), _clave(course_uuid)))
    return bool(hasta and hasta > ahora)


def recordar_permiso(user_id: int, course_uuid: str, ahora: Optional[float] = None) -> None:
    ahora = time.time() if ahora is None else ahora
    if len(_PERMISOS) > 5000:
        for k in [k for k, v in _PERMISOS.items() if v <= ahora]:
            _PERMISOS.pop(k, None)
    _PERMISOS[(int(user_id), _clave(course_uuid))] = ahora + PERMISO_SEG
