"""
Las grabaciones de la sala: aparecen solas, se recortan y se publican con un
botón (10/11/2026).

Pedido del usuario: "las grabaciones de Daily que entren automáticamente en la
escuela, con una línea de tiempo con zoom para cortar partes y un botón de
publicar". Hasta ahora las grabaciones se quedaban en Daily y el equipo las
bajaba a mano desde la página del curso para subirlas después a otro sitio.

Cómo va
-------
- **Sin procesar vídeo.** El recorte es VIRTUAL: la grabación se queda en
  Daily tal cual y la escuela guarda QUÉ TROZOS se enseñan. Recortar es
  instantáneo, se deshace cuando se quiera y no hace falta Bunny ni ffmpeg. El
  reproductor del alumno (`ReproductorRecortado.tsx`) se salta lo cortado y su
  barra solo mide lo que se ve.
- **Aparecen solas**: `estudio` lee las grabaciones de la sala del curso
  (`GET /recordings?room_name=` de Daily) y las junta POR DÍA (hora de Países
  Bajos). Si la sala cortó y volvió a grabar (pasa: ver «si la grabación se
  para sola…» en CLAUDE.md), ese día tiene varias PARTES, en orden. Cada día
  se empareja con la semana de la clase del mismo día y, si no hay, con la más
  cercana a un día de distancia (`semana_del_dia`).
- **Publicar** = escribir en `tarea_semana.grabacion_sala` (JSON):
  `{partes: [{id, dur, trozos: [[desde, hasta], …]}], titulo, publicada_at,
  por, vistas: {user_id: iso}}`. `trozos` es lo que SE VE, en segundos de esa
  parte. Una parte que no se quiere enseñar no se manda. Publicar NO borra ni
  cambia nada en Daily; «Quitar» solo vacía la columna.
- **El vídeo**: desde el 18/11/2026, si Bunny ya tiene la grabación, su mp4
  (`bunny.py`: se copian solas y se pueden saltar al momento). Si no,
  `enlace_video` pide a Daily un enlace fresco (caducan) y la
  ruta `/grabaciones/video/{id}` redirige a él. Se guarda 20 minutos en
  memoria: el reproductor pide el vídeo a trozos (cada salto es otra petición)
  y sin esa copia cada una serían dos llamadas a Daily.
- **Quién lo ve**: el equipo, cualquier grabación de la sala de ESE curso. Un
  alumno, solo las partes publicadas en una semana de una clase que ve y cuya
  clase ya ha llegado (`publicada_para_alumnos`).
- **«Vista»**: la grabación de la sala no es una clase del curso, así que el
  recorrido (`trail_step`) no sabe quién la vio. El reproductor avisa cuando
  el alumno pasa de la mitad (`marcar_vista`) y se apunta dentro del mismo
  JSON (`vistas`); el Seguimiento semanal lo cuenta en su columna «Grabación».

Lo que NO hace (dicho, para no creerlo hecho)
---------------------------------------------
- Sin las claves de Bunny en Railway no copia el vídeo a ningún sitio: si la
  grabación se borra en Daily, deja de verse. Con ellas, la copia de Bunny
  sigue (ver `bunny.py`).
- La campana «Ya está la grabación» (`aviso_grabacion` en tareas.py) solo mira
  las clases de vídeo del curso: una grabación publicada desde aquí no avisa
  sola. Para avisar, «Avisar a la clase».
- No se ha probado contra Daily de verdad (no se alcanza desde el entorno de
  desarrollo): con un Daily falso, sí (test_estudio_grabaciones.py).
"""

import json
import logging
import re
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterable, Optional
from zoneinfo import ZoneInfo

from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.courses.courses import Course
from src.db.tareas import TareaSemana
from src.services.salas import salas

logger = logging.getLogger(__name__)

ZONA = ZoneInfo("Europe/Amsterdam")
#: Lo mínimo que dura un trozo que se enseña (menos, se tira).
MINIMO_SEG = 1.0
#: Cuánto vale la copia del enlace del vídeo. Daily los da para una hora.
_ENLACE_SEG = 20 * 60
_enlaces: dict[str, tuple[float, str, str]] = {}
_ID = re.compile(r"[A-Za-z0-9-]{8,64}")


class GrabacionError(Exception):
    def __init__(self, mensaje: str, status: int = 400):
        super().__init__(mensaje)
        self.mensaje = mensaje
        self.status = status


# ── Lógica pura (con test) ──────────────────────────────────────────────────


def limpiar_trozos(trozos: Any, dur: float = 0) -> list[list[float]]:
    """Los trozos que se ven, en orden, sin solapes, dentro de la duración y
    sin trozos de menos de un segundo. Con duración conocida y nada válido, la
    grabación entera. Sin duración (0), una lista vacía quiere decir «entera»."""
    dur = max(0.0, float(dur or 0))
    pares: list[tuple[float, float]] = []
    for t in trozos if isinstance(trozos, (list, tuple)) else []:
        try:
            a, b = float(t[0]), float(t[1])
        except (TypeError, ValueError, IndexError):
            continue
        if a != a or b != b:  # NaN
            continue
        a = max(0.0, a)
        if dur:
            b = min(dur, b)
        if b - a >= MINIMO_SEG:
            pares.append((a, b))
    pares.sort()
    fundidos: list[list[float]] = []
    for a, b in pares:
        if fundidos and a <= fundidos[-1][1]:
            fundidos[-1][1] = max(fundidos[-1][1], b)
        else:
            fundidos.append([a, b])
    salida = [[round(a, 2), round(b, 2)] for a, b in fundidos]
    if not salida and dur >= MINIMO_SEG:
        return [[0.0, round(dur, 2)]]
    return salida


def duracion_visible(trozos: Iterable[Iterable[float]], dur: float = 0) -> float:
    """Los segundos que se ven. Sin trozos, la duración entera."""
    lista = [list(t) for t in trozos or []]
    if not lista:
        return float(dur or 0)
    return round(sum(b - a for a, b in lista), 2)


def a_real(trozos: Iterable[Iterable[float]], visible: float) -> float:
    """El segundo de la grabación que corresponde a un segundo de lo que se ve."""
    lista = [list(t) for t in trozos or []]
    v = max(0.0, float(visible or 0))
    if not lista:
        return v
    for a, b in lista:
        if v <= b - a:
            return round(a + v, 2)
        v -= b - a
    return lista[-1][1]


def a_visible(trozos: Iterable[Iterable[float]], real: float) -> float:
    """Al revés: dónde cae en lo que se ve un segundo de la grabación. Un
    segundo cortado cae al principio del trozo siguiente."""
    lista = [list(t) for t in trozos or []]
    r = max(0.0, float(real or 0))
    if not lista:
        return r
    antes = 0.0
    for a, b in lista:
        if r < a:
            return round(antes, 2)
        if r <= b:
            return round(antes + (r - a), 2)
        antes += b - a
    return round(antes, 2)


def dia_nl(inicio: Any) -> str:
    """El día (AAAA-MM-DD, hora de Países Bajos) en que empezó una grabación.
    Vale el `start_ts` de Daily o una fecha en texto."""
    if not inicio:
        return ""
    try:
        if isinstance(inicio, (int, float)) or str(inicio).isdigit():
            momento = datetime.fromtimestamp(int(inicio), tz=timezone.utc)
        else:
            momento = datetime.fromisoformat(str(inicio).replace("Z", "+00:00"))
            if momento.tzinfo is None:
                momento = momento.replace(tzinfo=timezone.utc)
    except (TypeError, ValueError, OSError):
        return ""
    return momento.astimezone(ZONA).date().isoformat()


def hora_nl(inicio: str) -> str:
    try:
        momento = datetime.fromisoformat(str(inicio).replace("Z", "+00:00"))
    except (TypeError, ValueError):
        return ""
    if momento.tzinfo is None:
        momento = momento.replace(tzinfo=timezone.utc)
    return momento.astimezone(ZONA).strftime("%H:%M")


def _dias_entre(a: str, b: str) -> Optional[int]:
    try:
        return abs((datetime.fromisoformat(a[:10]) - datetime.fromisoformat(b[:10])).days)
    except (TypeError, ValueError):
        return None


def semana_del_dia(dia: str, semanas: Iterable[dict]) -> Optional[dict]:
    """La semana de la clase a la que corresponde lo grabado ese día: la del
    mismo día; si no, la más cercana a UN día de distancia (una clase que
    acaba pasada la medianoche, o movida de día a última hora). Si hay dos a
    un día, la anterior (lo normal es grabar después de la fecha, no antes)."""
    if not dia:
        return None
    lista = [s for s in semanas if s.get("fecha")]
    for s in lista:
        if s["fecha"] == dia:
            return s
    cerca = [s for s in lista if _dias_entre(s["fecha"], dia) == 1]
    if not cerca:
        return None
    return sorted(cerca, key=lambda s: (s["fecha"] > dia, s["fecha"]))[0]


def leer(texto: Any) -> dict:
    """Lo guardado en `tarea_semana.grabacion_sala`, limpio. Vacío = {}."""
    if isinstance(texto, dict):
        datos = texto
    else:
        try:
            datos = json.loads(texto) if texto else {}
        except (TypeError, ValueError):
            datos = {}
    if not isinstance(datos, dict):
        return {}
    partes = []
    for p in datos.get("partes") or []:
        if not isinstance(p, dict) or not _ID.fullmatch(str(p.get("id") or "")):
            continue
        dur = max(0.0, float(p.get("dur") or 0))
        partes.append({"id": str(p["id"]), "dur": dur, "trozos": limpiar_trozos(p.get("trozos"), dur)})
    enlace = enlace_de(datos.get("enlace")) if not partes else None
    if not partes and not enlace:
        return {}
    vistas = datos.get("vistas") if isinstance(datos.get("vistas"), dict) else {}
    return {
        "partes": partes,
        **({"enlace": enlace} if enlace else {}),
        "titulo": str(datos.get("titulo") or "")[:160],
        "publicada_at": str(datos.get("publicada_at") or ""),
        "por": str(datos.get("por") or "")[:120],
        "vistas": {str(k): str(v) for k, v in vistas.items()},
    }


def enlace_de(valor: Any) -> Optional[dict]:
    """Un enlace de grabación pegado a mano (14/11/2026): Bunny, YouTube o
    Vimeo, ya como reproductor. Acepta lo guardado ({tipo, url, original}) o
    el texto pegado. None si no se reconoce. Pura."""
    from src.services.tareas.tareas import video_de

    original = valor.get("original") if isinstance(valor, dict) else valor
    original = str(original or "").strip()[:500]
    if not original:
        return None
    v = video_de("", "", {"enlace": original})
    if not v or v.get("tipo") == "archivo":
        return None
    return {"tipo": v["tipo"], "url": v["url"], "original": original}


def segundos_de(g: dict) -> float:
    """Lo que dura lo publicado, sumando sus partes."""
    return round(sum(duracion_visible(p["trozos"], p["dur"]) for p in g.get("partes") or []), 2)


def para_la_semana(texto: Any, user_id: Optional[int] = None, equipo: bool = False) -> Optional[dict]:
    """Lo que la semana le da a la pantalla: las partes y sus trozos, cuánto
    dura y si ESA persona ya la vio. Al equipo, además, quién la publicó y
    cuántos la han visto. None si no hay nada publicado."""
    g = leer(texto)
    if not g:
        return None
    salida: dict = {
        "partes": g["partes"],
        "enlace": g.get("enlace"),
        "titulo": g["titulo"],
        "segundos": segundos_de(g),
        "vista": str(user_id) in g["vistas"] if user_id else False,
    }
    if equipo:
        salida.update({"publicada_at": g["publicada_at"], "por": g["por"], "vistas": len(g["vistas"])})
    return salida


def vistas_guardadas(texto: Any) -> dict:
    """Quién la vio, aunque la grabación ya no esté (16/11/2026): al quitarla
    o cambiar el enlace no se pierde. Pura."""
    try:
        datos = json.loads(texto) if isinstance(texto, str) and texto else (texto if isinstance(texto, dict) else {})
    except (TypeError, ValueError):
        datos = {}
    v = datos.get("vistas") if isinstance(datos, dict) and isinstance(datos.get("vistas"), dict) else {}
    return {str(k): str(x) for k, x in v.items()}


def quienes_la_vieron(texto: Any) -> set[int]:
    return {int(k) for k in leer(texto).get("vistas", {}) if str(k).isdigit()}


def agrupar(grabaciones: Iterable[dict], semanas: list[dict], publicadas: dict[str, dict]) -> list[dict]:
    """Las grabaciones de la sala, por día y con su semana. `grabaciones` son
    las de `salas.grabacion_de`; `publicadas`, {id de la grabación: {semana_id,
    tema, trozos}} de lo ya publicado. El día más reciente, primero; dentro,
    las partes en el orden en que se grabaron."""
    por_dia: dict[str, list[dict]] = {}
    for g in grabaciones:
        dia = dia_nl(g.get("inicio"))
        if not dia or not g.get("id"):
            continue
        por_dia.setdefault(dia, []).append(g)
    dias = []
    for dia in sorted(por_dia, reverse=True):
        partes = []
        for g in sorted(por_dia[dia], key=lambda x: x.get("inicio") or ""):
            pub = publicadas.get(g["id"])
            partes.append(
                {
                    "id": g["id"],
                    "inicio": g.get("inicio") or "",
                    "hora": hora_nl(g.get("inicio") or ""),
                    "dur": int(g.get("duracion_seg") or 0),
                    "estado": g.get("estado") or "",
                    "lista": (g.get("estado") or "") == "finished" and int(g.get("duracion_seg") or 0) > 0,
                    "personas": int(g.get("personas") or 0),
                    "trozos": pub["trozos"] if pub else None,
                }
            )
        semana = semana_del_dia(dia, semanas)
        en = next((publicadas[p["id"]] for p in partes if p["id"] in publicadas), None)
        dias.append(
            {
                "dia": dia,
                "partes": partes,
                "dur": sum(p["dur"] for p in partes),
                "semana": {"id": semana["id"], "tema": semana.get("tema") or "", "fecha": semana["fecha"]} if semana else None,
                "publicada": {"semana_id": en["semana_id"], "tema": en["tema"], "fecha": en["fecha"], "segundos": en["segundos"]} if en else None,
            }
        )
    return dias


def publicada_para_alumnos(filas: Iterable[Any], grabacion_id: str, hoy: str) -> bool:
    """¿Esa grabación está publicada en alguna semana cuya clase ya ha llegado?"""
    for s in filas:
        fecha = getattr(s, "fecha", "") or ""
        if fecha and fecha > hoy:
            continue
        if any(p["id"] == grabacion_id for p in leer(getattr(s, "grabacion_sala", "")).get("partes", [])):
            return True
    return False


# ── Con Daily y la base de datos ────────────────────────────────────────────


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat()


# ── Modo de ejemplo (la escuela de pruebas) ─────────────────────────────────
#
# La escuela de pruebas no tiene clave de Daily (a propósito: ninguna clave de
# fuera), así que ahí no habría nada que recortar. Con los datos de prueba
# encendidos (`LEARNHOUSE_DATOS_DE_PRUEBA=si`) y SIN clave de Daily, cada clase
# ya dada de las últimas semanas trae una «grabación» de mentira: un vídeo de 3
# minutos con un reloj en pantalla (`services/demo/grabacion_de_ejemplo.mp4`),
# para probar el recorte y lo que ve el alumno. En producción (con clave de
# Daily, o sin los datos de prueba) esto no hace nada.

_DEMO = "demo-"
VIDEO_DE_EJEMPLO = Path(__file__).resolve().parent.parent / "demo" / "grabacion_de_ejemplo.mp4"
_DEMO_SEG = 180


def modo_ejemplo() -> bool:
    import os

    return (os.environ.get("LEARNHOUSE_DATOS_DE_PRUEBA") or "").strip().lower() == "si" and not salas.clave_api() and VIDEO_DE_EJEMPLO.is_file()


def _id_de_ejemplo(course_uuid: str, fecha: str) -> str:
    return f"{_DEMO}{fecha.replace('-', '')}-{salas.nombre_sala(course_uuid)[-8:]}"


def es_de_ejemplo(course_uuid: str, grabacion_id: str) -> bool:
    return modo_ejemplo() and (grabacion_id or "").startswith(_DEMO) and (grabacion_id or "").endswith(salas.nombre_sala(course_uuid)[-8:])


def grabaciones_de_ejemplo(course_uuid: str, semanas: Iterable[dict], hoy: str) -> list[dict]:
    """Una grabación de mentira por cada clase ya dada de las últimas 4 semanas."""
    out = []
    for s in semanas:
        fecha = s.get("fecha") or ""
        try:
            dias = (datetime.fromisoformat(hoy) - datetime.fromisoformat(fecha)).days
        except ValueError:
            continue
        if dias < 0 or dias > 28:
            continue
        try:
            inicio = datetime.fromisoformat(f"{fecha}T19:00:00").replace(tzinfo=ZoneInfo("Europe/Amsterdam"))
        except ValueError:
            continue
        out.append(
            salas.grabacion_de(
                {
                    "id": _id_de_ejemplo(course_uuid, fecha),
                    "room_name": salas.nombre_sala(course_uuid),
                    "start_ts": int(inicio.timestamp()),
                    "duration": _DEMO_SEG,
                    "status": "finished",
                    "max_participants": 6,
                }
            )
        )
    return out


async def _de_la_sala(course_uuid: str) -> list[dict]:
    """Las grabaciones de la sala de este curso, como las da `salas`."""
    datos = await salas._daily("GET", "/recordings", params={"room_name": salas.nombre_sala(course_uuid), "limit": 100})
    return [salas.grabacion_de(r) for r in (datos.get("data") or []) if isinstance(r, dict)]


async def estudio(course: Course, db_session: AsyncSession) -> dict:
    """Todo lo que pinta el estudio de grabaciones de una clase. Si Daily
    falla, las semanas salen igual y `aviso` lleva el motivo tal cual."""
    from src.services.tareas import tareas as T

    filas = await T.semanas_de(course.org_id, course.course_uuid, db_session)
    semanas = T._orden_reciente([T._semana_dict(s) for s in filas])
    clases = await T._clases([s["chapter_uuid"] for s in semanas], db_session)
    publicadas: dict[str, dict] = {}
    lista_semanas = []
    for s in filas:
        g = leer(getattr(s, "grabacion_sala", ""))
        d = next((x for x in semanas if x["id"] == s.id), None)
        if d is None:
            continue
        for p in g.get("partes", []):
            publicadas[p["id"]] = {
                "semana_id": s.id, "tema": s.tema, "fecha": s.fecha, "trozos": p["trozos"], "segundos": segundos_de(g),
            }
    for d in semanas:
        fila = next((f for f in filas if f.id == d["id"]), None)
        lista_semanas.append(
            {
                "id": d["id"],
                "tema": d["tema"],
                "fecha": d["fecha"],
                "grabacion_sala": para_la_semana(getattr(fila, "grabacion_sala", "") if fila else "", equipo=True),
                # Ya tiene una grabación subida a mano como clase del curso.
                "subida": any(c["tipo"] == "grabacion" for c in clases.get(d["chapter_uuid"], [])),
            }
        )
    aviso = ""
    grabadas: list[dict] = []
    if modo_ejemplo():
        from src.services.panel.tandas import hoy_nl

        grabadas = grabaciones_de_ejemplo(course.course_uuid, semanas, hoy_nl())
        aviso = "Escuela de pruebas: estas grabaciones son un vídeo de ejemplo (3 minutos con un reloj) para probar el recorte. En la escuela de verdad salen las que graba la sala."
    elif not salas.clave_api():
        aviso = "Falta la clave de Daily en Railway (LEARNHOUSE_DAILY_API_KEY): no se pueden leer las grabaciones."
    else:
        try:
            grabadas = await _de_la_sala(course.course_uuid)
        except salas.SalaError as exc:
            aviso = f"No se pudieron leer las grabaciones de la sala. {exc.mensaje}"
    dias = agrupar(grabadas, semanas, publicadas)
    bunny_info = await _con_bunny(course.course_uuid, grabadas, dias)
    return {
        "curso": course.name,
        "course_uuid": salas.uuid_curso(course.course_uuid),
        "dias": dias,
        "semanas": lista_semanas,
        "aviso": aviso,
        "bunny": bunny_info,
    }


async def _copiar_a_bunny(course_uuid: str, ids: list[str]) -> None:
    """En segundo plano: pide a Bunny cada grabación (ver `bunny.py`)."""
    from src.services.salas import bunny

    for gid in ids:
        try:
            enlace = await enlace_daily(course_uuid, gid)
            await bunny.copiar(gid, enlace)
        except Exception as exc:  # noqa: BLE001
            logger.warning("Bunny: no se pudo copiar la grabación %s. %s", gid, getattr(exc, "mensaje", exc))


async def copiar_las_nuevas(org_id: int, db_session: AsyncSession) -> dict:
    """La tarea de cada 15 minutos (`grabaciones-bunny.yaml`, 26/11/2026).

    Antes, una grabación solo se le pedía a Bunny al abrir el estudio de
    grabaciones, así que al ir a recortar salía «Bunny la está preparando
    (0 %)» y la de Daily, que se congela. Ahora, en cuanto Daily termina una
    grabación (unos minutos después de quedarse la sala vacía, apagada o
    no), esta tarea se la pide a Bunny, y una copia atascada (sin empezar en
    2 horas, o con error) se tira y se vuelve a pedir. Al abrir el estudio,
    la clase ya está lista. Solo cifras en lo que devuelve: el registro de
    GitHub es público."""
    from src.services.panel.camino import _cursos_con_sala
    from src.services.salas import bunny

    if not bunny.configurado():
        return {"activo": False, "motivo": "sin Bunny"}
    if not salas.clave_api():
        return {"activo": False, "motivo": "sin Daily"}
    cursos = await _cursos_con_sala(org_id, db_session)
    videos = await bunny._videos(fresco=True)
    out = {"activo": True, "salas": len(cursos), "pedidas": 0, "reintentadas": 0, "listas": 0, "preparando": 0, "errores": 0}
    for c in cursos:
        try:
            grabadas = await _de_la_sala(c["uuid"])
        except salas.SalaError as exc:
            out["errores"] += 1
            logger.warning("Bunny: no se pudieron leer las grabaciones de una sala. %s", exc.mensaje)
            continue
        ya: set[str] = set()
        for g in grabadas:
            v = videos.get(g["id"])
            if not v:
                continue
            if bunny.atascada(v) and await bunny.tirar(g["id"], v):
                out["reintentadas"] += 1
                continue
            ya.add(g["id"])
            estado = bunny.resumen(v)["estado"]
            if estado == "lista":
                out["listas"] += 1
            elif estado == "preparando":
                out["preparando"] += 1
        for gid in bunny.para_copiar(grabadas, ya, limite=10):
            try:
                olvidar_enlace(gid)
                await bunny.copiar(gid, await enlace_daily(c["uuid"], gid))
                out["pedidas"] += 1
            except Exception as exc:  # noqa: BLE001 - la siguiente vuelta lo intenta otra vez
                out["errores"] += 1
                logger.warning("Bunny: no se pudo pedir la grabación %s. %s", gid, getattr(exc, "mensaje", exc))
    return out


async def _con_bunny(course_uuid: str, grabadas: list[dict], dias: list[dict]) -> dict:
    """Pone a cada parte en qué está en Bunny y pide las que faltan. Nunca
    rompe el estudio: si Bunny falla, se dice y ya."""
    from src.services.salas import bunny

    if not bunny.configurado():
        return {"activo": False}
    try:
        ids = [p["id"] for d in dias for p in d["partes"] if not str(p["id"]).startswith(_DEMO)]
        # Una copia atascada (sin empezar en 2 horas, o con error) se tira y
        # se vuelve a pedir abajo, igual que hace la tarea de cada 15 minutos.
        videos = await bunny._videos()
        for gid in ids:
            v = videos.get(gid)
            if v and bunny.atascada(v):
                await bunny.tirar(gid, v)
        est = await bunny.estados(ids)
        for d in dias:
            for p in d["partes"]:
                if p["id"] in est:
                    p["bunny"] = est[p["id"]]
        ya = {gid for gid, e in est.items() if e.get("estado") != "no"}
        pedir = bunny.para_copiar(grabadas, ya)
        if pedir:
            bunny.en_segundo_plano(_copiar_a_bunny(course_uuid, pedir))
            for d in dias:
                for p in d["partes"]:
                    if p["id"] in pedir:
                        p["bunny"] = {"estado": "preparando", "progreso": 0}
        return {"activo": True, "error": bunny.ultimo_error()}
    except Exception as exc:  # noqa: BLE001
        logger.warning("Bunny: %s", exc)
        return {"activo": True, "error": str(getattr(exc, "mensaje", exc))}


async def _info(course_uuid: str, grabacion_id: str) -> dict:
    """La grabación en Daily, si es de la sala de ESTE curso."""
    if not _ID.fullmatch(grabacion_id or ""):
        raise GrabacionError("Grabación no válida.", 400)
    if es_de_ejemplo(course_uuid, grabacion_id):
        return {"id": grabacion_id, "room_name": salas.nombre_sala(course_uuid), "duration": _DEMO_SEG, "status": "finished"}
    try:
        info = await salas._daily("GET", f"/recordings/{grabacion_id}")
    except salas.SalaError as exc:
        raise GrabacionError(exc.mensaje, exc.status if 400 <= exc.status < 600 else 502) from exc
    if str(info.get("room_name") or "") != salas.nombre_sala(course_uuid):
        raise GrabacionError("Esa grabación no es de esta clase.", 404)
    return info


_de_esta_sala: dict[tuple[str, str], float] = {}


async def enlace_video(course_uuid: str, grabacion_id: str, con_bunny: bool = True) -> str:
    """El vídeo para reproducirlo: el mp4 de Bunny si ya está listo (se puede
    saltar al momento, ver `bunny.py`) y si no, el de Daily. Solo de una
    grabación de ESTA sala. `con_bunny=False` (el reproductor ya falló dos
    veces) va directo a Daily."""
    from src.services.salas import bunny

    if con_bunny and bunny.configurado() and not es_de_ejemplo(course_uuid, grabacion_id):
        clave = (salas.nombre_sala(course_uuid), grabacion_id)
        if time.time() - _de_esta_sala.get(clave, 0) > _ENLACE_SEG:
            await _info(course_uuid, grabacion_id)
            if len(_de_esta_sala) > 500:
                _de_esta_sala.clear()
            _de_esta_sala[clave] = time.time()
        mp4 = await bunny.mp4_listo(grabacion_id)
        if mp4:
            return mp4
    return await enlace_daily(course_uuid, grabacion_id)


async def fuente_video(course_uuid: str, grabacion_id: str, con_bunny: bool = True) -> dict:
    """{tipo, url} para el reproductor: el mp4 de Bunny, su lista HLS o, si
    Bunny aún no la tiene, el enlace de Daily (tipo "daily", un mp4 que no se
    puede saltar bien). Solo de una grabación de ESTA sala (18/11/2026)."""
    from src.services.salas import bunny

    if con_bunny and bunny.configurado() and not es_de_ejemplo(course_uuid, grabacion_id):
        clave = (salas.nombre_sala(course_uuid), grabacion_id)
        if time.time() - _de_esta_sala.get(clave, 0) > _ENLACE_SEG:
            await _info(course_uuid, grabacion_id)
            if len(_de_esta_sala) > 500:
                _de_esta_sala.clear()
            _de_esta_sala[clave] = time.time()
        f = await bunny.fuente_lista(grabacion_id)
        if f.get("url"):
            return f
    return {"tipo": "daily", "url": await enlace_daily(course_uuid, grabacion_id)}


async def enlace_daily(course_uuid: str, grabacion_id: str) -> str:
    """Un enlace de Daily al vídeo. Solo de una grabación de ESTA sala. Se
    guarda 20 minutos (ver la cabecera)."""
    sala = salas.nombre_sala(course_uuid)
    guardado = _enlaces.get(grabacion_id)
    if guardado and guardado[2] == sala and time.time() - guardado[0] < _ENLACE_SEG:
        return guardado[1]
    await _info(course_uuid, grabacion_id)
    if es_de_ejemplo(course_uuid, grabacion_id):
        return "/api/v1/grabaciones/ejemplo.mp4"
    try:
        datos = await salas._daily("GET", f"/recordings/{grabacion_id}/access-link")
    except salas.SalaError as exc:
        raise GrabacionError(exc.mensaje, exc.status if 400 <= exc.status < 600 else 502) from exc
    enlace = str(datos.get("download_link") or "")
    if not enlace:
        raise GrabacionError("Daily aún no da el vídeo de esa grabación (¿se está procesando?).", 409)
    if len(_enlaces) > 300:
        _enlaces.clear()
    _enlaces[grabacion_id] = (time.time(), enlace, sala)
    return enlace


def olvidar_enlace(grabacion_id: str) -> None:
    _enlaces.pop(grabacion_id, None)


async def publicar(s: TareaSemana, course: Course, datos: dict, autor: str, db_session: AsyncSession) -> dict:
    """Publica en la semana las partes que llegan, con sus trozos. Cada parte
    se comprueba en Daily: tiene que ser de la sala de esta clase y estar
    terminada. La duración es la que dice Daily, no la que mande la pantalla."""
    pedidas = datos.get("partes") if isinstance(datos.get("partes"), list) else []
    partes = []
    vistos: set[str] = set()
    for p in pedidas[:12]:
        gid = str((p or {}).get("id") or "") if isinstance(p, dict) else ""
        if gid in vistos:
            continue
        vistos.add(gid)
        info = await _info(course.course_uuid, gid)
        if str(info.get("status") or "") not in ("finished", ""):
            raise GrabacionError("Esa grabación aún no ha terminado de procesarse en Daily. Prueba en unos minutos.", 409)
        dur = float(info.get("duration") or 0)
        trozos = limpiar_trozos(p.get("trozos"), dur)
        if dur and not trozos:
            continue
        partes.append({"id": gid, "dur": dur, "trozos": trozos})
    if not partes:
        raise GrabacionError("No hay nada que publicar: elige al menos una parte de la grabación.", 400)
    from src.services.tareas.tareas import bloquear_semana

    s = await bloquear_semana(s, db_session)
    # Quien ya la vio sigue contando (16/11/2026: también al cambiarla; es la
    # grabación de la misma clase).
    nuevo = {
        "partes": partes,
        "titulo": str(datos.get("titulo") or "").strip()[:160],
        "publicada_at": _ahora(),
        "por": (autor or "")[:120],
        "vistas": vistas_guardadas(getattr(s, "grabacion_sala", "")),
    }
    s.grabacion_sala = json.dumps(nuevo, ensure_ascii=False)
    s.updated_at = _ahora()
    db_session.add(s)
    await db_session.commit()
    from src.services.salas import bunny

    if bunny.configurado():
        bunny.en_segundo_plano(_copiar_a_bunny(course.course_uuid, [p["id"] for p in partes if not p["id"].startswith(_DEMO)]))
    # Aviso en el móvil a quien no vino (29/11/2026; solo la primera vez que
    # se publica la grabación de esta semana: la clave es por semana).
    try:
        from src.services.avisos_movil.avisos_movil import grabacion_publicada_sin_esperar

        grabacion_publicada_sin_esperar(s.id)
    except Exception:  # noqa: BLE001
        pass
    return para_la_semana(nuevo, equipo=True) or {}


async def poner_enlace(s: TareaSemana, datos: dict, autor: str, db_session: AsyncSession) -> dict:
    """La grabación de la semana como un ENLACE pegado (14/11/2026; usuario:
    "no sé cómo subir el link de la clase grabada… que no se duplique como un
    capítulo y vea dos títulos iguales"). Va en el mismo sitio que la de la
    sala (`grabacion_sala`): una semana, una grabación, sin crear clases en
    el curso. Sustituye a lo que hubiera."""
    enlace = enlace_de(datos.get("url"))
    if not enlace:
        raise GrabacionError(
            "No reconozco ese enlace. Pega el enlace de Bunny, YouTube o Vimeo.", 400
        )
    from src.services.tareas.tareas import bloquear_semana

    s = await bloquear_semana(s, db_session)
    nuevo = {
        "partes": [],
        "enlace": enlace,
        "titulo": str(datos.get("titulo") or "").strip()[:160],
        "publicada_at": _ahora(),
        "por": (autor or "")[:120],
        "vistas": vistas_guardadas(getattr(s, "grabacion_sala", "")),
    }
    s.grabacion_sala = json.dumps(nuevo, ensure_ascii=False)
    s.updated_at = _ahora()
    db_session.add(s)
    await db_session.commit()
    # (29/11/2026) Aquí se llamaba a Bunny con `course` y `partes`, que en
    # esta función no existen: el enlace se guardaba y la pantalla recibía un
    # error. Un enlace pegado no tiene nada de Daily que copiar.
    # Aviso en el móvil a quien no vino (29/11/2026; solo la primera vez que
    # se publica la grabación de esta semana: la clave es por semana).
    try:
        from src.services.avisos_movil.avisos_movil import grabacion_publicada_sin_esperar

        grabacion_publicada_sin_esperar(s.id)
    except Exception:  # noqa: BLE001
        pass
    return para_la_semana(nuevo, equipo=True) or {}


async def quitar(s: TareaSemana, db_session: AsyncSession) -> dict:
    """Deja de enseñarla. En Daily no se toca nada. Quién la vio se guarda
    (16/11/2026): si se vuelve a poner, sigue contando."""
    from src.services.tareas.tareas import bloquear_semana

    s = await bloquear_semana(s, db_session)
    vistas = vistas_guardadas(getattr(s, "grabacion_sala", ""))
    s.grabacion_sala = json.dumps({"vistas": vistas}, ensure_ascii=False) if vistas else ""
    s.updated_at = _ahora()
    db_session.add(s)
    await db_session.commit()
    return {"ok": True}


async def marcar_vista(s: TareaSemana, user_id: int, db_session: AsyncSession) -> dict:
    """El alumno pasó de la mitad: cuenta como vista (una vez)."""
    from src.services.tareas.tareas import bloquear_semana

    s = await bloquear_semana(s, db_session)
    g = leer(getattr(s, "grabacion_sala", ""))
    if not g:
        raise GrabacionError("Esa semana no tiene grabación publicada.", 404)
    if str(user_id) not in g["vistas"]:
        g["vistas"][str(user_id)] = _ahora()
        s.grabacion_sala = json.dumps(g, ensure_ascii=False)
        db_session.add(s)
        await db_session.commit()
    return {"ok": True, "vista": True}


# ── Por qué no carga una grabación (17/11/2026) ─────────────────────────────
# El usuario: «la parte de cortar se queda cargando todo el tiempo, el vídeo
# en negro». Desde el entorno de desarrollo Daily no se alcanza, así que la
# escuela mira el archivo ELLA misma (pide su primer mega con un rango) y dice
# qué es: si Daily deja pedir trozos (sin eso el navegador tiene que bajarlo
# entero antes de enseñar nada), si es un mp4 con el índice («moov») al
# principio o al final, si es otra cosa (HLS, WebM) y cuánto pesa.

def leer_cajas(datos: bytes) -> list[str]:
    """Las cajas de primer nivel de un mp4 que caben en `datos`, en orden.
    Para en cuanto una caja se sale de lo leído (su tipo sí se apunta)."""
    cajas: list[str] = []
    i = 0
    while i + 8 <= len(datos) and len(cajas) < 30:
        tam = int.from_bytes(datos[i : i + 4], "big")
        tipo = datos[i + 4 : i + 8].decode("latin-1", "replace")
        if not re.fullmatch(r"[a-zA-Z0-9 ]{4}", tipo):
            break
        cajas.append(tipo)
        if tam == 1 and i + 16 <= len(datos):
            tam = int.from_bytes(datos[i + 8 : i + 16], "big")
        elif tam == 0:
            break
        if tam < 8:
            break
        i += tam
    return cajas


def _mb(n: int) -> str:
    return f"{n / 1_048_576:.0f} MB" if n >= 1_048_576 else f"{max(n, 0) / 1024:.0f} KB"


def explicar_video(d: dict) -> str:
    """El veredicto, en una frase, de lo que se ha visto del archivo."""
    status = int(d.get("status") or 0)
    if status not in (200, 206):
        return f"Daily contesta {status or 'sin respuesta'} al pedir el vídeo: el enlace no sirve ahora mismo."
    primeros: bytes = d.get("primeros") or b""
    tam = int(d.get("tamano") or 0)
    peso = f" ({_mb(tam)})" if tam else ""
    if primeros[:7] == b"#EXTM3U":
        return "No es un vídeo suelto sino una lista HLS (trozos): Chrome no la reproduce tal cual."
    if primeros[:4] == b"\x1aE\xdf\xa3":
        return f"Es un vídeo WebM{peso}: Chrome lo reproduce; Safari no."
    if status == 200:
        return (
            f"Daily no deja pedir trozos del vídeo{peso}: el navegador tiene que bajarlo entero antes de "
            "enseñar nada, y con una clase larga parece que se queda cargando."
        )
    cajas = d.get("cajas") or []
    # Un mp4 EN TROZOS (17/11/2026, la grabación de 1 h 33 min y 3,4 GB del
    # 16/11: «ftyp · moov · styp»). El «moov» de delante no tiene el índice de
    # los fotogramas: solo dice la duración. Sin un índice de trozos («sidx»
    # para todo el archivo o «mfra» al final), para saltar al minuto 6 el
    # navegador tiene que bajar todo lo de antes, y con un archivo así de
    # grande se queda la rueda girando. Antes esto salía como «está bien».
    if "styp" in cajas or "moof" in cajas:
        return (
            f"Es un mp4 en trozos{peso} sin índice para saltar: el navegador solo puede ir a un minuto "
            "cuando ya ha bajado todo lo de antes, y con una clase larga parece congelado. Se ve desde el "
            "principio, pero saltar adelante tarda muchísimo. Puedes recortar igualmente con la línea de abajo."
        )
    if "moov" in cajas and ("mdat" not in cajas or cajas.index("moov") < cajas.index("mdat")):
        return f"El archivo está bien: mp4{peso} con el índice al principio. Si no carga, es el navegador o la red."
    if "mdat" in cajas:
        return (
            f"Es un mp4{peso} con el índice («moov») al FINAL del archivo: el navegador tiene que llegar hasta "
            "el final antes de enseñar nada. Con una clase larga tarda mucho o no llega."
        )
    return f"No se reconoce el archivo{peso} (empieza por «{primeros[:12]!r}»)."


async def diagnostico(course_uuid: str, grabacion_id: str) -> dict:
    """Qué es el vídeo de una grabación y por qué podría no cargar (equipo)."""
    import httpx

    info = await _info(course_uuid, grabacion_id)
    clave = str(info.get("s3key") or "")
    out: dict[str, Any] = {
        "estado": str(info.get("status") or ""),
        "duracion": int(info.get("duration") or 0),
        "archivo": clave.rsplit(".", 1)[-1].lower() if "." in clave else "",
    }
    from src.services.salas import bunny

    en_bunny = ""
    if bunny.configurado():
        d = await bunny.detalle(grabacion_id)
        out["bunny"] = {k: v for k, v in d.items() if k != "mp4_url"}
        en_bunny = bunny.explicar(d)
        if d.get("estado") == "lista" and (d.get("mp4_code") in (200, 206) or d.get("hls_code") in (200, 206)):
            out.update(status=200, veredicto=en_bunny)
            return out
        if d.get("estado") == "no" and not d.get("error_lista"):
            bunny.en_segundo_plano(_copiar_a_bunny(course_uuid, [grabacion_id]))
    olvidar_enlace(grabacion_id)
    enlace = await enlace_daily(course_uuid, grabacion_id)
    if enlace.startswith("/"):
        out.update(veredicto="Es el vídeo de ejemplo de la escuela de pruebas.", status=200)
        return out
    try:
        async with httpx.AsyncClient(timeout=25, follow_redirects=True) as c:
            r = await c.get(enlace, headers={"Range": "bytes=0-1048575"})
    except Exception as exc:  # noqa: BLE001
        out.update(status=0, veredicto=(en_bunny + " " if en_bunny else "") + f"No se pudo pedir el vídeo a Daily: {exc}")
        return out
    rango = r.headers.get("content-range", "")
    tam = 0
    m = re.search(r"/(\d+)$", rango)
    if m:
        tam = int(m.group(1))
    elif r.status_code == 200:
        tam = int(r.headers.get("content-length") or 0)
    primeros = r.content[:1_048_576]
    d = {"status": r.status_code, "tamano": tam, "primeros": primeros, "cajas": leer_cajas(primeros)}
    out.update(
        status=r.status_code,
        tipo=r.headers.get("content-type", ""),
        acepta_rangos=r.status_code == 206,
        tamano=tam,
        cajas=d["cajas"][:12],
        servidor=httpx.URL(str(r.url)).host,
        veredicto=(f"{en_bunny} Mientras, la de Daily: {explicar_video(d)}" if en_bunny else explicar_video(d)),
    )
    return out
