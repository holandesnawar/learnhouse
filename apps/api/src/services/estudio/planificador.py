"""
El Planificador (25/12/2026): el calendario de campañas y contenido.

Pedido del usuario: «un calendario interno mío, para campañas, hacer y escribir
todo lo que va pasando para un lanzamiento: cuándo subir historias en Insta, qué
día, cuándo toca vídeo, cuándo email, e ir dejando todo ahí apuntado poco a poco,
para una semana antes de la campaña solo ir subiendo todo el material».

Cómo está hecho:

- **Una pieza = una fila de `estudio_item`**, la misma del banco de ideas. Una
  idea sin fecha está en la bandeja; al ponerle día, sale en el calendario. Así
  no hay dos sitios donde apuntar un reel.
- Cada pieza lleva día, hora, campaña, quién la hace, el texto, los archivos y
  los enlaces. Tres momentos: **por preparar** → **listo** (`listo`: el material
  está, solo falta subirlo) → **publicado** (`estado = hecho`).
- **Las campañas son las de siempre** (tabla `campana`, Panel → Dinero →
  Campañas): se crean una vez, aquí se planean y allí se cierran con sus números.
- **El diario** (`tipo = diario`): lo que va pasando en una campaña, una línea y
  su día. Es lo que se lee para la siguiente.
- **Plantillas**: el plan de un lanzamiento, de una clase gratis o de unas
  semanas normales. Solo ponen el esqueleto (qué toca y qué día); los textos los
  escribe el equipo. Nada inventado. La del reto de 7 días (28/12) sí los trae
  (`plantilla_reto.py`).
- **Repetir una campaña**: copia sus piezas a otra con los días corridos, sin
  marcar nada como publicado.
- Además se VEN, sin poder tocarlos aquí, las clases en directo y las vacaciones:
  para no poner un directo encima de la Masterclass.

Solo administradores. Nada se publica solo ni sale en la app de los alumnos.
"""

from __future__ import annotations

import json
import uuid
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Optional

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.campana import Campana
from src.db.estudio import EstudioItem
from src.services.estudio import estudio as E
from src.services.estudio.plantilla_reto import PLANTILLA as RETO

CONTENT_DIR = Path("content")
MAX_ARCHIVO_BYTES = 50 * 1024 * 1024
EXTENSIONES = {
    ".pdf", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".heic", ".doc", ".docx", ".txt", ".md", ".csv",
    ".xls", ".xlsx", ".ppt", ".pptx", ".key", ".mp3", ".m4a", ".wav", ".mp4", ".mov", ".webm", ".srt", ".zip",
}
#: Piezas que no se publican: se hacen. No piden texto ni material.
SIN_MATERIAL = {"tarea", "grabar"}
MAX_SEMANAS_CONTENIDO = 8


# ── plantillas ─────────────────────────────────────────────────────────────


def _p(dia: int, formato: str, titulo: str, objetivo: str = "", hora: str = "", desde: str = "inicio") -> dict:
    return {"dia": dia, "formato": formato, "titulo": titulo, "objetivo": objetivo, "hora": hora, "desde": desde}


#: `dia` cuenta desde el primer día de la campaña (o desde el último, con
#: `desde = "fin"`). Son títulos de trabajo: dicen QUÉ toca, no el texto.
PLANTILLAS: dict[str, dict] = {
    "lanzamiento": {
        "nombre": "Lanzamiento con fecha de apertura y cierre",
        "explica": "Cuatro semanas antes empiezas a preparar; siete días antes, todo listo.",
        "tipo": "lanzamiento",
        "piezas": [
            _p(-28, "tarea", "Decidir la oferta: qué se vende, precio, fechas y plazas"),
            _p(-24, "tarea", "Escribir los correos y los textos de la página"),
            _p(-21, "grabar", "Grabar los vídeos de la campaña"),
            _p(-17, "tarea", "Página, enlaces y pago probados de principio a fin"),
            _p(-14, "reel", "Reel · el problema que resuelve", "alcance"),
            _p(-11, "carrusel", "Carrusel · algo útil sobre ese problema", "alcance"),
            _p(-9, "reel", "Reel · un error que comete casi todo el mundo", "alcance"),
            _p(-7, "tarea", "Repaso: todo el material de la campaña está subido aquí"),
            _p(-7, "historia", "Historias · encuesta: ¿te pasa esto?", "comunidad"),
            _p(-5, "reel", "Reel · cómo se hace por dentro", "comunidad"),
            _p(-4, "historia", "Historias · se acerca algo, con la fecha", "ventas"),
            _p(-3, "correo", "Correo 1 · algo útil y la fecha de apertura", "ventas"),
            _p(-1, "historia", "Historias · mañana abrimos", "ventas"),
            _p(-1, "correo", "Correo 2 · mañana abrimos", "ventas"),
            _p(0, "correo", "Correo 3 · ya está abierto", "ventas", "09:00"),
            _p(0, "historia", "Historias · ya está abierto, con el enlace", "ventas", "09:30"),
            _p(0, "reel", "Reel · qué es y para quién", "ventas", "18:00"),
            _p(0, "anuncio", "Encender los anuncios", "ventas"),
            _p(1, "historia", "Historias · las dudas que van llegando", "ventas"),
            _p(2, "correo", "Correo 4 · para quién es y para quién no", "ventas"),
            _p(3, "reel", "Reel · un día por dentro", "ventas"),
            _p(4, "directo", "Directo · preguntas y respuestas", "ventas", "19:00"),
            _p(-2, "correo", "Correo · quedan dos días", "ventas", "", "fin"),
            _p(-1, "historia", "Historias · mañana cerramos", "ventas", "", "fin"),
            _p(0, "correo", "Correo · último día", "ventas", "09:00", "fin"),
            _p(0, "historia", "Historias · último día", "ventas", "18:00", "fin"),
            _p(1, "tarea", "Apagar anuncios, correos y la página", "", "", "fin"),
            _p(4, "tarea", "Cerrar la campaña: números y qué repetir (Dinero → Campañas)", "", "", "fin"),
        ],
    },
    "clase-gratis": {
        "nombre": "Clase gratis o evento en directo",
        "explica": "Dos semanas para llenarla y una después para quien vino. El primer día es el del evento.",
        "tipo": "clase-gratis",
        "piezas": [
            _p(-18, "tarea", "Decidir el tema, el día y qué se ofrece al final"),
            _p(-15, "tarea", "Página para apuntarse y correo de confirmación"),
            _p(-14, "grabar", "Grabar los vídeos que invitan"),
            _p(-10, "reel", "Reel · qué te llevas de la clase", "alcance"),
            _p(-8, "historia", "Historias · apúntate, con el enlace", "alcance"),
            _p(-7, "tarea", "Repaso: todo el material está subido aquí"),
            _p(-6, "reel", "Reel · una pregunta que se contesta en la clase", "alcance"),
            _p(-4, "correo", "Correo · invitación a la lista", "alcance"),
            _p(-2, "historia", "Historias · en dos días", "alcance"),
            _p(-1, "correo", "Correo · es mañana, con el enlace", "comunidad"),
            _p(0, "correo", "Correo · hoy, con el enlace", "comunidad", "10:00"),
            _p(0, "historia", "Historias · empezamos en una hora", "comunidad", "18:00"),
            _p(0, "directo", "La clase", "ventas", "19:00"),
            _p(1, "correo", "Correo · la grabación y el siguiente paso", "ventas"),
            _p(3, "correo", "Correo · las preguntas de la clase", "ventas"),
            _p(5, "correo", "Correo · último aviso", "ventas"),
            _p(7, "tarea", "Cerrar la campaña: cuántos vinieron y qué repetir"),
        ],
    },
}
PLANTILLAS["reto"] = RETO

#: Una semana normal de contenido (0 = lunes).
SEMANA_NORMAL = [
    _p(0, "historia", "Historias · la pregunta de la semana", "comunidad"),
    _p(1, "reel", "Reel · {idea}", "alcance"),
    _p(2, "comunidad", "Publicación en la comunidad · {tema}", "comunidad"),
    _p(3, "carrusel", "Carrusel · {tema}: palabras y frases", "alcance"),
    _p(4, "reel", "Reel · un error frecuente", "alcance"),
]


def _dia(texto: Any) -> Optional[date]:
    try:
        return date.fromisoformat(str(texto or "")[:10])
    except ValueError:
        return None


_DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
_MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]


def _en_letra(d: date) -> str:
    """«el lunes 11 de enero». Pura."""
    return f"el {_DIAS[d.weekday()]} {d.day} de {_MESES[d.month - 1]}"


def piezas_de_plantilla(clave: str, inicio: str, fin: str = "", hoy: Optional[date] = None) -> list[dict]:
    """Las piezas con su día. Las del cierre cuentan desde el último día. En una
    campaña corta, las de en medio que caerían en los dos últimos días no se
    ponen (ahí mandan las del cierre). Lo que ya habría pasado se pone HOY: si se
    empieza tarde, sigue haciendo falta decidir la oferta. Pura."""
    plantilla = PLANTILLAS.get(clave)
    d0 = _dia(inicio)
    if plantilla is None or d0 is None:
        return []
    d1 = _dia(fin) or d0
    if d1 < d0:
        d1 = d0
    con_cierre = any(p["desde"] == "fin" for p in plantilla["piezas"])
    salida = []
    for p in plantilla["piezas"]:
        if p["desde"] == "fin":
            if d1 == d0 and p["dia"] <= 0:
                continue  # Un solo día: ya lo dicen las de la apertura.
            dia = d1 + timedelta(days=p["dia"])
            if p["dia"] < 0 and dia <= d0:
                continue
        else:
            dia = d0 + timedelta(days=p["dia"])
            if con_cierre and p["dia"] > 0 and dia >= d1 - timedelta(days=1):
                continue
        if hoy and dia < hoy:
            if p["formato"] not in SIN_MATERIAL:
                continue
            dia = hoy
        pieza = {"fecha": dia.isoformat(), "hora": p["hora"], "formato": p["formato"], "titulo": p["titulo"], "objetivo": p["objetivo"]}
        if p.get("texto"):
            pieza["texto"] = p["texto"].replace("{dia}", _en_letra(d0))
        salida.append(pieza)
    return sorted(salida, key=lambda x: (x["fecha"], x["hora"] or "99"))


def piezas_de_semanas(lunes: str, semanas: int, temas: dict[str, dict], hoy: Optional[date] = None) -> list[dict]:
    """El esqueleto de N semanas normales; donde haya tema de la semana, el
    contenido habla de lo mismo que las clases y el reel sale con la idea del
    banco de temas. `temas`: {lunes: {tema, idea}}. Pura."""
    d = _dia(lunes)
    if d is None:
        return []
    d -= timedelta(days=d.weekday())
    salida = []
    for n in range(max(1, min(MAX_SEMANAS_CONTENIDO, int(semanas or 1)))):
        inicio = d + timedelta(days=7 * n)
        suyo = temas.get(inicio.isoformat()) or {}
        tema = suyo.get("tema") or ""
        for p in SEMANA_NORMAL:
            dia = inicio + timedelta(days=p["dia"])
            if hoy and dia < hoy:
                continue
            titulo = p["titulo"].replace("{idea}", suyo.get("idea") or tema or "por decidir")
            titulo = titulo.replace("{tema}", tema) if tema else titulo.replace("{tema}: ", "").replace("{tema}", "por decidir")
            salida.append({"fecha": dia.isoformat(), "hora": p["hora"], "formato": p["formato"], "titulo": titulo, "objetivo": p["objetivo"]})
    return salida


def corridas(piezas: list[dict], de: str, a: str) -> list[dict]:
    """Las piezas de una campaña con los días corridos del primer día de una al
    de la otra. Se quedan el texto, el formato y los enlaces; no lo publicado, ni
    lo listo, ni los archivos (son de la otra). Pura."""
    d0, d1 = _dia(de), _dia(a)
    if d0 is None or d1 is None:
        return []
    salto = d1 - d0
    salida = []
    for p in piezas:
        f = _dia(p.get("fecha"))
        if f is None:
            continue
        salida.append({**{k: p.get(k) for k in ("titulo", "texto", "formato", "objetivo", "hora", "responsable", "enlaces")}, "fecha": (f + salto).isoformat()})
    return salida


def resumen(piezas: list[dict], hoy: str) -> dict:
    """Cuántas hay, cuántas están listas o publicadas y cuáles van tarde. Pura."""
    vivas = [p for p in piezas if p.get("fecha")]
    hechas = [p for p in vivas if p["estado"] == "hecho"]
    pendientes = [p for p in vivas if p["estado"] != "hecho"]
    return {
        "total": len(vivas),
        "hechas": len(hechas),
        "listas": len([p for p in pendientes if p["listo"]]),
        "por_preparar": len([p for p in pendientes if not p["listo"]]),
        "tarde": len([p for p in pendientes if p["fecha"] < hoy]),
    }


def de_hoy(piezas: list[dict], hoy: str) -> list[dict]:
    """Lo que hay que subir (o hacer) hoy, más lo que se quedó atrás en los
    últimos 7 días. Pura."""
    d = _dia(hoy)
    desde = (d - timedelta(days=7)).isoformat() if d else hoy
    return sorted(
        [p for p in piezas if p.get("fecha") and p["estado"] != "hecho" and desde <= p["fecha"] <= hoy],
        key=lambda p: (p["fecha"], p["hora"] or "99"),
    )


# ── leer y escribir ────────────────────────────────────────────────────────


async def _piezas(org_id: int, db: AsyncSession, tipos: tuple[str, ...] = ("idea",), campana_id: Optional[int] = None) -> list[dict]:
    consulta = select(EstudioItem).where(EstudioItem.org_id == org_id, EstudioItem.tipo.in_(tipos))  # type: ignore[attr-defined]
    if campana_id is not None:
        consulta = consulta.where(EstudioItem.campana_id == campana_id)
    filas = (await db.execute(consulta)).scalars().all()
    return sorted((E.item_dict(f) for f in filas), key=lambda p: (p["fecha"] or "9999", p["hora"] or "99", p["created_at"]))


async def _campana(org_id: int, campana_id: int, db: AsyncSession) -> Campana:
    c = (await db.execute(select(Campana).where(Campana.id == campana_id, Campana.org_id == org_id))).scalars().first()
    if c is None:
        raise E.EstudioError("Esa campaña ya no está", 404)
    return c


async def _clases(org_id: int, desde: str, hasta: str, db: AsyncSession) -> list[dict]:
    """Las clases en directo creadas en esas fechas, para verlas detrás."""
    from src.db.tareas import TareaSemana
    from src.services.tareas.tareas import clases_en_directo

    nombres = {c["uuid"]: c["nombre"] for c in await clases_en_directo(org_id, db)}
    filas = (
        await db.execute(select(TareaSemana).where(TareaSemana.org_id == org_id, TareaSemana.fecha >= desde, TareaSemana.fecha <= hasta))
    ).scalars().all()
    return sorted(
        [{"fecha": s.fecha, "nombre": nombres[s.course_uuid], "tema": s.tema} for s in filas if s.course_uuid in nombres],
        key=lambda c: (c["fecha"], c["nombre"]),
    )


async def calendario(org_id: int, db: AsyncSession) -> dict:
    """Todo lo del Planificador de una vez: son unos cientos de piezas."""
    from src.services.equipo import tema_semana as TS
    from src.services.lecturas.lecturas import _fila, hoy_nl
    from src.services.stats.campanas_cierre import TIPOS, listar as campanas

    hoy = hoy_nl()
    piezas = await _piezas(org_id, db)
    salida: dict[str, Any] = {
        "hoy": hoy.isoformat(),
        "piezas": piezas,
        "diario": list(reversed(await _piezas(org_id, db, ("diario",)))),
        "campanas": [
            {**c, "resumen": resumen([p for p in piezas if p["campana_id"] == c["id"]], hoy.isoformat())} for c in await campanas(org_id, db)
        ],
        "tipos_campana": TIPOS,
        "formatos": E.FORMATOS + E.FORMATOS_PLAN,
        "objetivos": E.OBJETIVOS,
        "canales": E.CANALES,
        "plantillas": [{"id": k, "nombre": v["nombre"], "explica": v["explica"], "tipo": v["tipo"], "n": len(v["piezas"])} for k, v in PLANTILLAS.items()],
        "clases": [],
        "temas": {},
    }
    # Lo de fuera, en blando: el calendario sale aunque falle.
    try:
        salida["temas"] = {k: v["tema"] for k, v in TS.leer((await _fila(org_id, db)).config).items()}
        salida["clases"] = await _clases(org_id, (hoy - timedelta(days=62)).isoformat(), (hoy + timedelta(days=200)).isoformat(), db)
    except Exception:  # noqa: BLE001
        import logging

        logging.getLogger(__name__).exception("Planificador: no se pudieron leer las clases")
    return salida


async def _crear(org_id: int, piezas: list[dict], campana_id: int, autor, db: AsyncSession) -> list[dict]:
    ahora = datetime.now(timezone.utc)
    filas = []
    for n, p in enumerate(piezas):
        i = EstudioItem(org_id=org_id, tipo="idea", area="contenido", autor_id=int(getattr(autor, "id", 0) or 0), autor=E.nombre_de(autor)[:120])
        i.created_at = i.updated_at = (ahora + timedelta(microseconds=n)).isoformat()
        E._aplicar(i, {**p, "estado": "idea", "campana_id": campana_id}, True)
        db.add(i)
        filas.append(i)
    await db.commit()
    for i in filas:
        await db.refresh(i)
    return [E.item_dict(i) for i in filas]


async def con_plantilla(org_id: int, campana_id: int, clave: str, autor, db: AsyncSession) -> list[dict]:
    from src.services.lecturas.lecturas import hoy_nl

    c = await _campana(org_id, campana_id, db)
    if clave not in PLANTILLAS:
        raise E.EstudioError("Esa plantilla no existe")
    if not c.inicio:
        raise E.EstudioError("Pon antes el primer día de la campaña")
    return await _crear(org_id, piezas_de_plantilla(clave, c.inicio, c.fin, hoy_nl()), campana_id, autor, db)


async def semanas_normales(org_id: int, lunes: str, semanas: int, autor, db: AsyncSession) -> list[dict]:
    from src.services.equipo import tema_semana as TS
    from src.services.lecturas.lecturas import _fila, hoy_nl

    from src.services.temas.temas import _temas

    banco = {t["id"]: t for t in await _temas(org_id, db)}
    temas = {}
    for k, v in TS.leer((await _fila(org_id, db)).config).items():
        t = banco.get(int(v.get("tema_id") or 0)) or {}
        temas[k] = {"tema": t.get("titulo") or v["tema"], "idea": (t.get("contenido") or "").split("\n")[0].strip().rstrip(".")}
    piezas = piezas_de_semanas(lunes, semanas, temas, hoy_nl())
    if not piezas:
        raise E.EstudioError("Esas semanas ya han pasado")
    return await _crear(org_id, piezas, 0, autor, db)


async def repetir(org_id: int, de: int, a: int, autor, db: AsyncSession) -> list[dict]:
    if de == a:
        raise E.EstudioError("Elige otra campaña")
    origen, destino = await _campana(org_id, de, db), await _campana(org_id, a, db)
    if not origen.inicio or not destino.inicio:
        raise E.EstudioError("Las dos campañas necesitan su primer día")
    piezas = corridas(await _piezas(org_id, db, campana_id=de), origen.inicio, destino.inicio)
    if not piezas:
        raise E.EstudioError("Esa campaña no tiene nada en el calendario")
    return await _crear(org_id, piezas, a, autor, db)


async def mover_campana(org_id: int, campana_id: int, dias: int, db: AsyncSession) -> int:
    """Corre los días de lo que aún no se ha publicado (si el lanzamiento se
    retrasa una semana, no hay que arrastrar pieza a pieza)."""
    await _campana(org_id, campana_id, db)
    dias = max(-365, min(365, int(dias or 0)))
    n = 0
    for i in (
        await db.execute(select(EstudioItem).where(EstudioItem.org_id == org_id, EstudioItem.campana_id == campana_id, EstudioItem.tipo == "idea"))
    ).scalars().all():
        f = _dia(i.fecha)
        if not dias or f is None or i.estado == "hecho":
            continue
        i.fecha = (f + timedelta(days=dias)).isoformat()
        db.add(i)
        n += 1
    await db.commit()
    return n


async def soltar_campana(org_id: int, campana_id: int, db: AsyncSession) -> None:
    """Al borrar una campaña, sus piezas se quedan en el calendario, sueltas."""
    for i in (await db.execute(select(EstudioItem).where(EstudioItem.org_id == org_id, EstudioItem.campana_id == campana_id))).scalars().all():
        i.campana_id = 0
        db.add(i)


# ── archivos ───────────────────────────────────────────────────────────────


def _ruta(relativa: str) -> Optional[Path]:
    if not relativa or ".." in relativa or not relativa.startswith("privado/estudio/"):
        return None
    base = CONTENT_DIR.resolve()
    ruta = (base / relativa).resolve()
    return ruta if str(ruta).startswith(str(base)) else None


def borrar_del_disco(relativa: str) -> None:
    ruta = _ruta(relativa)
    if ruta and ruta.is_file():
        try:
            ruta.unlink()
        except OSError:
            pass


async def subir(org_id: int, item_id: int, nombre: str, datos: bytes, autor, db: AsyncSession) -> dict:
    i = await E._el_item(org_id, item_id, db)
    ext = Path(nombre or "").suffix.lower()
    if ext not in EXTENSIONES:
        raise E.EstudioError("Ese tipo de archivo no se admite")
    if not datos:
        raise E.EstudioError("El archivo está vacío")
    if len(datos) > MAX_ARCHIVO_BYTES:
        raise E.EstudioError("Pasa de 50 MB. Un vídeo grande, mejor en Drive: pega aquí su enlace.")
    archivos = E._lista(i.archivos)
    if len(archivos) >= 20:
        raise E.EstudioError("Esa pieza ya tiene 20 archivos")
    ident = uuid.uuid4().hex
    relativa = f"privado/estudio/{org_id}/{ident}{ext}"
    ruta = CONTENT_DIR / relativa
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_bytes(datos)
    archivos.append({"id": ident, "nombre": Path(nombre).name[:200], "ext": ext, "tamano": len(datos), "subido": E._ahora(), "por": E.nombre_de(autor), "ruta": relativa})
    i.archivos = json.dumps(archivos)
    i.updated_at = E._ahora()
    db.add(i)
    await db.commit()
    await db.refresh(i)
    return E.item_dict(i)


async def archivo(org_id: int, item_id: int, archivo_id: str, db: AsyncSession) -> Optional[tuple[Path, str]]:
    i = await E._el_item(org_id, item_id, db)
    for a in E._lista(i.archivos):
        if a.get("id") == archivo_id:
            ruta = _ruta(str(a.get("ruta") or ""))
            if ruta and ruta.is_file():
                return ruta, a.get("nombre") or ruta.name
    return None


async def quitar_archivo(org_id: int, item_id: int, archivo_id: str, db: AsyncSession) -> dict:
    i = await E._el_item(org_id, item_id, db)
    quedan = []
    for a in E._lista(i.archivos):
        if a.get("id") == archivo_id:
            borrar_del_disco(str(a.get("ruta") or ""))
        else:
            quedan.append(a)
    i.archivos = json.dumps(quedan)
    i.updated_at = E._ahora()
    db.add(i)
    await db.commit()
    await db.refresh(i)
    return E.item_dict(i)
