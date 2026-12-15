"""
Las clases del módulo de la salud (Gezondheid), creadas solas al arrancar
(15/12/2026).

El usuario: «¿serías capaz de subirme lo que está pendiente del módulo 6?…
crea los curriculums con los nombres que íbamos llevando en módulos
anteriores… así no tengo que ir creando cada clase a mano y ponerle el
nombre». El contenido (seis lecciones) está en `courseData.ts`, módulo
`gezondheid`; aquí solo se cuelgan las clases del curso, como hacía él a mano
con el selector de ejercicios: una por parte, con
`embed_url = nawar:gezondheid/<lección>/<parte>`.

- **Dónde**: el capítulo de la formación que se llama «…Gezondheid…». Si no
  hay ninguno, uno VACÍO que se llame «Module 6» / «Módulo 6». Si no aparece
  ninguno, no se pone la marca y se vuelve a mirar en el siguiente arranque.
- **Los nombres se copian del módulo 5** (el capítulo con clases
  `nawar:vrije-tijd/…`, hecho a mano): el orden de las partes y cómo se
  llama cada una («1.1 Samenvatting», «1.2 Flashcards»…). Sin módulo 5, los
  de `POR_DEFECTO`. Se numera «<lección>.<n>» seguido.
- **Sin vídeos ni Werkboek**: los vídeos de cada lección y los cuadernos los
  pone el equipo (no se sabe qué vídeo es de qué lección).
- Una lección que ya tiene clases en ese capítulo no se toca. Las nuevas van
  al final del capítulo, publicadas.
- Una sola vez por escuela: marca `clases_modulos` (lista) en org_config.
  Nunca rompe el arranque.
"""

from __future__ import annotations

import logging
import re
import unicodedata
from datetime import datetime
from typing import Any
from uuid import uuid4

from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

MARCA = "m6-gezondheid-v1"
MODULO = "gezondheid"
MODULO_MODELO = "vrije-tijd"
FORMACION = "course_8a1d1fab-ffbb-44ef-8f21-04ef63676d6e"

LECCIONES = [
    "m6-les-1-lichaam",
    "m6-les-2-pijn",
    "m6-les-3-voelen",
    "m6-les-4-sinds",
    "m6-les-5-dokter",
    "m6-les-6-s-en-z",
]
# Las seis tienen todas las partes.
PARTES = ["resumen", "flashcards", "vocabulary", "lezen", "luisteren", "spreken"]

POR_DEFECTO: list[tuple[str, str]] = [
    ("resumen", "Samenvatting"),
    ("flashcards", "Flashcards"),
    ("vocabulary", "Oefening"),
    ("lezen", "Lezen"),
    ("luisteren", "Luisteren"),
    ("spreken", "Spreken"),
]


def _sin_tildes(t: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", t or "") if unicodedata.category(c) != "Mn").lower()


def nativa(embed: Any) -> tuple[str, str, str] | None:
    """`nawar:gezondheid/m6-les-1-lichaam/lezen` → (módulo, lección, parte). Pura."""
    m = re.match(r"^nawar:([^/]+)/([^/]+)(?:/([^/]+))?$", str(embed or "").strip())
    if not m:
        return None
    return m.group(1), m.group(2), m.group(3) or ""


def sin_numero(nombre: str) -> str:
    """«1.2 Flashcards» → «Flashcards». Pura."""
    return re.sub(r"^\s*\d+\.\d+\s*[-–:.]?\s*", "", nombre or "").strip()


def partes_del_modelo(clases: list[dict]) -> list[tuple[str, str]]:
    """El orden y el nombre de cada parte, sacados de un módulo hecho a mano. Pura.

    `clases`: las del capítulo modelo EN ORDEN, cada una {name, embed}. Se queda
    con la primera vez que sale cada parte. Lo que falte, de `POR_DEFECTO`.
    """
    vistas: list[tuple[str, str]] = []
    for c in clases:
        n = nativa(c.get("embed"))
        if not n or n[0] != MODULO_MODELO or not n[2]:
            continue
        if n[2] in [p for p, _ in vistas]:
            continue
        nombre = sin_numero(c.get("name") or "")
        if nombre:
            vistas.append((n[2], nombre))
    for parte, nombre in POR_DEFECTO:
        if parte not in [p for p, _ in vistas]:
            vistas.append((parte, nombre))
    return vistas


def capitulo_destino(capitulos: list[dict]) -> dict | None:
    """El capítulo de la salud. Pura.

    `capitulos`: {id, name, n_clases}. Gana el que lleva «gezondheid» en el
    nombre; si no, uno vacío que se llame módulo 6.
    """
    for c in capitulos:
        if "gezondheid" in _sin_tildes(c.get("name") or ""):
            return c
    for c in capitulos:
        if re.search(r"\bmod(ule|ulo)?\s*0?6\b", _sin_tildes(c.get("name") or "")) and not c.get("n_clases"):
            return c
    return None


def plan(partes: list[tuple[str, str]], ya: set[str]) -> list[dict]:
    """Las clases que hay que crear, en orden. Pura."""
    nuevas: list[dict] = []
    for i, lid in enumerate(LECCIONES, 1):
        if lid in ya:
            continue
        k = 0
        for parte, nombre in partes:
            if parte not in PARTES:
                continue
            k += 1
            nuevas.append({"leccion": lid, "name": f"{i}.{k} {nombre}", "embed": f"nawar:{MODULO}/{lid}/{parte}"})
    return nuevas


async def crear_si_toca(db: AsyncSession) -> list[int]:
    """Cuelga las clases del módulo en la formación, una vez. Devuelve los org_id tocados."""
    from src.db.courses.activities import Activity, ActivitySubTypeEnum, ActivityTypeEnum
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
        if MARCA in marcas:
            return []

        caps = (
            await db.execute(
                select(Chapter).join(CourseChapter, CourseChapter.chapter_id == Chapter.id).where(CourseChapter.course_id == curso.id)
            )
        ).scalars().all()
        clases_de: dict[int, list] = {}
        for cap in caps:
            clases_de[cap.id] = (  # type: ignore[index]
                await db.execute(
                    select(ChapterActivity, Activity)
                    .join(Activity, Activity.id == ChapterActivity.activity_id)
                    .where(ChapterActivity.chapter_id == cap.id)
                    .order_by(ChapterActivity.order, ChapterActivity.id)  # type: ignore
                )
            ).all()

        def info(a) -> dict:
            return {"name": a.name, "embed": (a.content or {}).get("embed_url") if isinstance(a.content, dict) else None}

        destino = capitulo_destino([{"id": c.id, "name": c.name, "n_clases": len(clases_de[c.id])} for c in caps])  # type: ignore[index]
        if destino is None:
            logger.warning("Clases Gezondheid: no hay capítulo «Gezondheid» en la formación; se vuelve a mirar en el próximo arranque")
            return []

        modelo: list[dict] = []
        for cap in caps:
            cl = [info(a) for _, a in clases_de[cap.id]]  # type: ignore[index]
            if any((nativa(c["embed"]) or ("",))[0] == MODULO_MODELO for c in cl):
                modelo = cl
                break
        partes = partes_del_modelo(modelo)

        filas = clases_de[destino["id"]]
        ya = {n[1] for _, a in filas if (n := nativa(info(a)["embed"])) and n[0] == MODULO}
        nuevas = plan(partes, ya)
        ahora = str(datetime.now())
        orden = max([ca.order or 0 for ca, _ in filas], default=-1) + 1
        for n in nuevas:
            au = f"activity_{uuid4()}"
            act = Activity(
                name=n["name"],
                activity_type=ActivityTypeEnum.TYPE_DYNAMIC,
                activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DYNAMIC_EMBED,
                content={"embed_url": n["embed"]},
                published=True,
                org_id=curso.org_id,
                course_id=curso.id,
                activity_uuid=au,
                creation_date=ahora,
                update_date=ahora,
            )
            db.add(act)
            await db.flush()
            db.add(
                ChapterActivity(
                    order=orden,
                    chapter_id=destino["id"],
                    activity_id=act.id,  # type: ignore
                    course_id=curso.id,
                    org_id=curso.org_id,
                    creation_date=ahora,
                    update_date=ahora,
                )
            )
            orden += 1
        logger.warning(
            "Clases Gezondheid: %s clases nuevas en «%s» (%s lecciones ya estaban); partes: %s",
            len(nuevas), destino["name"], len(ya), ", ".join(nombre for _, nombre in partes),
        )
        fila.config = {**fila.config, "clases_modulos": marcas + [MARCA]}
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        try:
            from src.services.courses.cache import invalidate_course_meta_cache

            invalidate_course_meta_cache(FORMACION)
            invalidate_course_meta_cache(FORMACION.removeprefix("course_"))
        except Exception:  # noqa: BLE001
            pass
        return [curso.org_id]
    except Exception:  # noqa: BLE001
        await db.rollback()
        logger.exception("Clases Gezondheid: no se pudieron crear")
        return []
