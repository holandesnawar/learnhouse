"""
Los vídeos de las seis lecciones del módulo de la salud (Gezondheid), colgados
solos al arrancar (17/12/2026).

El usuario: «está todo en bunny los id de los videos y todas las lecciones
creadas, solo tienes que darle a los botones de subir… crear lección en el
curso y por orden como el módulo 5 igual». Las clases N.1…N.6 ya las creó
`clases_gezondheid.py`; faltaba la clase del vídeo de cada lección,
«N - Video | <título>», delante de su N.1, como en el módulo 5.

- **La forma se copia del módulo 5**: la primera clase «N - Video | …» del
  capítulo con clases `nawar:vrije-tijd/…`. Se copia tal cual (tipo, subtipo,
  contenido, detalles) y solo se cambia el vídeo de Bunny (el guid) y el
  nombre. De ahí sale también la biblioteca de Bunny.
- **Los vídeos se buscan en Bunny por el título**: «Module 7 - Les 3», «M7 L3»,
  «Gezondheid les 3»… (`leccion_de_titulo`). Si una lección tiene varios, el
  ya preparado y el más nuevo. La clave: la de `LIBRARY_API_BUNNY` si es la
  misma biblioteca, o `LEARNHOUSE_BUNNY_LECCIONES_KEY` (la clave de la
  biblioteca de las lecciones, Bunny → Stream → la biblioteca → API).
- **Orden**: cada vídeo justo antes de la primera clase «N.» de su lección; el
  capítulo se renumera seguido.
- Una lección que ya tiene su vídeo no se toca. La marca (`clases_modulos`
  = «m7-videos-v1») solo se pone cuando están los seis: si falta la clave o
  algún vídeo, se vuelve a mirar en el siguiente arranque. El registro de
  Railway lo dice con «Vídeos módulo N: …». Nunca rompe el arranque.
- Desde la tarde del 17/12 vale para varios módulos (`MODULOS`): el 7 y el 6
  («Thuis & wonen»), y el título de Bunny puede ser «Les 4 M6», «M6 Les 1»…
"""

from __future__ import annotations

import json
import logging
import os
import re
import unicodedata
from datetime import datetime
from typing import Any, Optional
from uuid import uuid4

import httpx
from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.services.courses.clases_gezondheid import (
    FORMACION,
    MODULO_MODELO,
    nativa,
)

logger = logging.getLogger(__name__)

MARCA = "m7-videos-v1"
MODULO_NUM = 7
TITULOS = {
    1: "Het lichaam & klachten",
    2: "Ik heb pijn",
    3: "Zich voelen",
    4: "Sinds",
    5: "Bij de dokter",
    6: "Uitspraak s & z",
}

#: Cada módulo con sus vídeos (17/12/2026: también el 6, «Thuis & wonen»).
#: `palabra`: con qué se reconoce su capítulo en la formación y, si el título
#: de Bunny no dice el número del módulo, que es suyo.
MODULOS = [
    {"marca": MARCA, "num": 7, "palabra": "gezond", "titulos": TITULOS},
    {
        "marca": "m6-videos-v1",
        "num": 6,
        "palabra": "thuis",
        "titulos": {
            1: "Het huis",
            2: "Niet & geen",
            3: "Voorzetsels van plaats",
            4: "Aan het ...",
            5: "Tegenstellingen",
            6: "Uitspraak ng & nk",
        },
    },
]
API = "https://video.bunnycdn.com"

_RE_BUNNY = re.compile(r"mediadelivery\.net/(?:embed|play)/(\d+)/([0-9a-fA-F-]{36})")
_RE_VIDEO = re.compile(r"^\s*(\d+)(\s*-\s*v[ií]deo\s*\|\s*)", re.IGNORECASE)


def _norm(t: str) -> str:
    t = "".join(c for c in unicodedata.normalize("NFD", t or "") if unicodedata.category(c) != "Mn").lower()
    t = re.sub(r"\.(mp4|mov|m4v|webm)\b", " ", t)
    return re.sub(r"[_\-.|,:()\[\]]+", " ", t)


def es_video(nombre: str) -> Optional[int]:
    """«1 - Video | Woordenschat» → 1. Pura."""
    m = _RE_VIDEO.match(nombre or "")
    return int(m.group(1)) if m else None


def separador(nombre_modelo: str) -> str:
    """Lo que va entre el número y el título en el módulo 5 (« - Video | »). Pura."""
    m = _RE_VIDEO.match(nombre_modelo or "")
    return m.group(2) if m else " - Video | "


def bunny_de(contenido: Any) -> Optional[tuple[str, str]]:
    """(biblioteca, guid) del vídeo de Bunny de una clase. Pura."""
    crudo = contenido if isinstance(contenido, str) else json.dumps(contenido or {}, ensure_ascii=False)
    m = _RE_BUNNY.search(crudo)
    return (m.group(1), m.group(2)) if m else None


_RE_MOD = re.compile(r"\bm(?:odule|odulo|od)?\s*0?(\d{1,2})(?!\d)")
_RE_LES = re.compile(r"(?:(?<=\d)|\b)(?:les|lesson|leccion|l)\s*0?(\d)(?!\d)")


def leccion_de_titulo(titulo: str, num: int = MODULO_NUM, palabra: str = "gezond") -> Optional[int]:
    """El número de lección si el título es de un vídeo del módulo `num`. Pura.

    Vale «Module 7 - Les 3», «Module 7 _ Les 3.mp4», «M7 L3», «M7L3»,
    «Módulo 7 lección 3», «Les 4 M6», «M6 Les 1», «Gezondheid les 5».
    """
    t = _norm(titulo)
    mod = _RE_MOD.search(t)
    es_del_modulo = (mod is not None and int(mod.group(1)) == num) or (mod is None and palabra in t)
    if not es_del_modulo:
        return None
    resto = t[: mod.start()] + " " + t[mod.end():] if mod else t
    les = _RE_LES.search(resto) or (_RE_LES.search(t[mod.start():]) if mod else None)
    if les and 1 <= int(les.group(1)) <= 6:
        return int(les.group(1))
    return None


def elegir(videos: list[dict], num: int = MODULO_NUM, palabra: str = "gezond") -> dict[int, dict]:
    """{lección: vídeo de Bunny}. Con varios, el preparado (status 4) y el más nuevo. Pura."""
    por: dict[int, list[dict]] = {}
    for v in videos:
        n = leccion_de_titulo(str(v.get("title") or ""), num, palabra)
        if n and v.get("guid"):
            por.setdefault(n, []).append(v)
    salen: dict[int, dict] = {}
    for n, vs in por.items():
        vs.sort(key=lambda v: (int(v.get("status") or 0) == 4, str(v.get("dateUploaded") or "")), reverse=True)
        salen[n] = vs[0]
    return salen


def con_otro_video(contenido: Any, guid_viejo: str, guid_nuevo: str, uuid_viejo: str, uuid_nuevo: str) -> Any:
    """El contenido de la clase modelo con el vídeo (y su id de clase) cambiado. Pura."""
    if contenido is None:
        return None
    crudo = json.dumps(contenido, ensure_ascii=False)
    crudo = crudo.replace(guid_viejo, guid_nuevo)
    if uuid_viejo:
        crudo = crudo.replace(uuid_viejo, uuid_nuevo)
    return json.loads(crudo)


def ordenar(clases: list[tuple[int, str]], videos: dict[int, int]) -> list[int]:
    """Los ids del capítulo en su orden nuevo: cada vídeo justo antes de la
    primera clase «N.» de su lección. Pura.

    `clases`: (id, nombre) en el orden de ahora, SIN los vídeos nuevos.
    `videos`: {lección: id de la clase del vídeo}.
    """
    salen: list[int] = []
    puestos: set[int] = set()
    for cid, nombre in clases:
        m = re.match(r"^\s*(\d+)\.\d+", nombre or "")
        if m:
            n = int(m.group(1))
            if n in videos and n not in puestos:
                salen.append(videos[n])
                puestos.add(n)
        salen.append(cid)
    for n in sorted(videos):
        if n not in puestos:
            salen.append(videos[n])
    return salen


def _claves(biblioteca: str) -> list[str]:
    salen = []
    propia = (os.environ.get("LEARNHOUSE_BUNNY_LECCIONES_KEY") or "").strip()
    if propia:
        salen.append(propia)
    from src.services.salas import bunny as B

    if B.clave() and B.clave() not in salen:
        salen.append(B.clave())
    return salen


async def videos_de_bunny(biblioteca: str) -> tuple[list[dict], str]:
    """Todos los vídeos de la biblioteca y, si no se pudo, el motivo."""
    claves = _claves(biblioteca)
    if not claves:
        return [], "no hay clave de Bunny (LEARNHOUSE_BUNNY_LECCIONES_KEY)"
    motivo = ""
    async with httpx.AsyncClient(timeout=20) as c:
        for clave in claves:
            salen: list[dict] = []
            try:
                for pagina in range(1, 21):
                    r = await c.get(
                        f"{API}/library/{biblioteca}/videos",
                        params={"page": pagina, "itemsPerPage": 100, "orderBy": "date"},
                        headers={"AccessKey": clave, "accept": "application/json"},
                    )
                    if r.status_code >= 400:
                        raise ValueError(f"Bunny contestó {r.status_code}")
                    datos = r.json() if r.content else {}
                    items = datos.get("items") if isinstance(datos, dict) else None
                    salen.extend(items or [])
                    total = int((datos or {}).get("totalItems") or 0) if isinstance(datos, dict) else 0
                    if not items or pagina * 100 >= total:
                        break
                return salen, ""
            except Exception as exc:  # noqa: BLE001
                motivo = f"{exc} con la biblioteca {biblioteca}"
    return [], motivo or "no se pudo leer Bunny"


async def colgar_si_toca(db: AsyncSession) -> list[int]:
    """Cuelga el vídeo de cada lección de los módulos de `MODULOS`. Devuelve
    los org_id tocados."""
    tocados: list[int] = []
    for cfg in MODULOS:
        for org in await _colgar(db, cfg):
            if org not in tocados:
                tocados.append(org)
    return tocados


def capitulo_de(capitulos: list[dict], palabra: str) -> dict | None:
    """El capítulo de la formación cuyo nombre lleva `palabra`. Pura."""
    for c in capitulos:
        if palabra in _norm(c.get("name") or ""):
            return c
    return None


async def _colgar(db: AsyncSession, cfg: dict) -> list[int]:
    """Los vídeos de UN módulo."""
    MARCA_M = cfg["marca"]
    TITULOS_M = cfg["titulos"]
    etiqueta = f"Vídeos módulo {cfg['num']}"
    from src.db.courses.activities import Activity
    from src.db.courses.chapter_activities import ChapterActivity
    from src.db.courses.chapters import Chapter
    from src.db.courses.course_chapters import CourseChapter
    from src.db.courses.courses import Course
    from src.db.organization_config import OrganizationConfig

    curso = (
        await db.execute(select(Course).where(Course.course_uuid.in_([FORMACION, FORMACION.removeprefix("course_")])))  # type: ignore[attr-defined]
    ).scalars().first()
    if curso is None:
        return []
    try:
        fila = (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == curso.org_id))).scalars().first()
        if fila is None or not isinstance(fila.config, dict):
            return []
        marcas = fila.config.get("clases_modulos")
        marcas = marcas if isinstance(marcas, list) else []
        if MARCA_M in marcas:
            return []

        caps = (
            await db.execute(
                select(Chapter).join(CourseChapter, CourseChapter.chapter_id == Chapter.id).where(CourseChapter.course_id == curso.id)
            )
        ).scalars().all()
        filas_de: dict[int, list] = {}
        for cap in caps:
            filas_de[cap.id] = (  # type: ignore[index]
                await db.execute(
                    select(ChapterActivity, Activity)
                    .join(Activity, Activity.id == ChapterActivity.activity_id)
                    .where(ChapterActivity.chapter_id == cap.id)
                    .order_by(ChapterActivity.order, ChapterActivity.id)  # type: ignore
                )
            ).all()

        def embed(a) -> Any:
            return (a.content or {}).get("embed_url") if isinstance(a.content, dict) else None

        destino = capitulo_de([{"id": c.id, "name": c.name} for c in caps], cfg["palabra"])
        if destino is None:
            logger.warning("%s: no hay capítulo «%s» en la formación", etiqueta, cfg["palabra"])
            return []

        modelo = None
        for cap in caps:
            filas = filas_de[cap.id]  # type: ignore[index]
            if not any((nativa(embed(a)) or ("",))[0] == MODULO_MODELO for _, a in filas):
                continue
            for _, a in filas:
                if es_video(a.name) and bunny_de(a.content):
                    modelo = a
                    break
            break
        if modelo is None:
            logger.warning("%s: no encuentro en el módulo 5 una clase «N - Video | …» con un vídeo de Bunny", etiqueta)
            return []
        biblioteca, guid_modelo = bunny_de(modelo.content)  # type: ignore[misc]

        filas = filas_de[destino["id"]]
        ya = {n for _, a in filas if (n := es_video(a.name))}
        faltan = [n for n in TITULOS_M if n not in ya]
        if not faltan:
            elegidos: dict[int, dict] = {}
        else:
            videos, motivo = await videos_de_bunny(biblioteca)
            if motivo:
                logger.warning(
                    "%s: no se pudo leer la biblioteca de Bunny (%s). Hace falta la clave de esa biblioteca en LEARNHOUSE_BUNNY_LECCIONES_KEY",
                    etiqueta, motivo,
                )
                return []
            elegidos = {n: v for n, v in elegir(videos, cfg["num"], cfg["palabra"]).items() if n in faltan}
            sin = [n for n in faltan if n not in elegidos]
            if sin:
                parecidos = [str(v.get("title") or "")[:60] for v in videos if str(cfg["num"]) in str(v.get("title") or "") or cfg["palabra"] in _norm(str(v.get("title") or ""))]
                logger.warning(
                    "%s: en Bunny no encuentro el vídeo de las lecciones %s. Títulos parecidos: %s",
                    etiqueta,
                    ", ".join(map(str, sin)), "; ".join(parecidos[:20]) or "ninguno",
                )

        ahora = str(datetime.now())
        sep = separador(modelo.name)
        nuevos: dict[int, int] = {}
        for n, v in sorted(elegidos.items()):
            au = f"activity_{uuid4()}"
            act = Activity(
                name=f"{n}{sep}{TITULOS_M[n]}",
                activity_type=modelo.activity_type,
                activity_sub_type=modelo.activity_sub_type,
                content=con_otro_video(modelo.content, guid_modelo, str(v["guid"]), modelo.activity_uuid, au),
                details=con_otro_video(modelo.details, guid_modelo, str(v["guid"]), modelo.activity_uuid, au),
                published=True,
                org_id=curso.org_id,
                course_id=curso.id,
                activity_uuid=au,
                creation_date=ahora,
                update_date=ahora,
            )
            db.add(act)
            await db.flush()
            nuevos[n] = act.id  # type: ignore[assignment]
            db.add(
                ChapterActivity(
                    order=0,
                    chapter_id=destino["id"],
                    activity_id=act.id,  # type: ignore
                    course_id=curso.id,
                    org_id=curso.org_id,
                    creation_date=ahora,
                    update_date=ahora,
                )
            )
        await db.flush()

        if nuevos:
            actuales = [(a.id, a.name) for _, a in filas]
            orden = ordenar(actuales, nuevos)
            enlaces = (
                await db.execute(select(ChapterActivity).where(ChapterActivity.chapter_id == destino["id"]))
            ).scalars().all()
            pos = {aid: i for i, aid in enumerate(orden)}
            for ca in enlaces:
                if ca.activity_id in pos:
                    ca.order = pos[ca.activity_id]
                    db.add(ca)

        completos = len(ya) + len(nuevos) >= len(TITULOS_M)
        logger.warning(
            "%s: %s vídeos nuevos en «%s» (biblioteca %s); %s ya estaban%s",
            etiqueta,
            len(nuevos), destino["name"], biblioteca, len(ya), "" if completos else "; faltan, se vuelve a mirar en el próximo arranque",
        )
        if completos:
            fila.config = {**fila.config, "clases_modulos": marcas + [MARCA_M]}
            flag_modified(fila, "config")
            db.add(fila)
        await db.commit()
        if nuevos:
            try:
                from src.services.courses.cache import invalidate_course_meta_cache

                invalidate_course_meta_cache(FORMACION)
                invalidate_course_meta_cache(FORMACION.removeprefix("course_"))
            except Exception:  # noqa: BLE001
                pass
        return [curso.org_id] if (nuevos or completos) else []
    except Exception:  # noqa: BLE001
        await db.rollback()
        logger.exception("%s: no se pudieron colgar", etiqueta)
        return []
