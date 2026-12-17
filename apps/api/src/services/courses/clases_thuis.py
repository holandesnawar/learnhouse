"""
El módulo 6 de la formación, «Thuis & wonen», puesto solo al arrancar
(17/12/2026).

El usuario: «¿y el módulo 6 dónde están sus lecciones? Ese está entero en
Bunny… las presentaciones las tienes aquí». El contenido (seis lecciones) está
en `courseData.ts`, módulo `thuis-wonen`, sacado de las presentaciones de los
profes. Aquí se monta en el curso lo que el equipo hacía a mano:

- **El capítulo**: «MODULE 6 - THUIS & WONEN», justo detrás del módulo 5 y
  delante del 7 (el orden importa: la apertura por avance mira el capítulo
  ANTERIOR). Si ya hay uno con «thuis» en el nombre, se usa ese.
- **Las clases**: una por parte de cada lección, `nawar:thuis-wonen/<lección>/<parte>`,
  con los nombres y el orden del módulo 5 («1.1 Samenvatting»…), publicadas,
  al final del capítulo. Una lección que ya tiene clases ahí no se toca.
- **Los vídeos** («N - Video | …») los pone `videos_gezondheid.py` después,
  buscándolos en Bunny por el título («M6 Les 1», «Les 4 M6»…).
- Una vez por escuela: marca `clases_modulos` = «m6-thuis-v1». Nunca rompe el
  arranque; si algo falla, el registro dice «Clases Thuis: …».
"""

from __future__ import annotations

import logging
from datetime import datetime
from uuid import uuid4

from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.services.courses.clases_gezondheid import FORMACION, MODULO_MODELO, nativa, partes_del_modelo

logger = logging.getLogger(__name__)

MARCA = "m6-thuis-v1"
MODULO = "thuis-wonen"
NOMBRE_CAPITULO = "MODULE 6 - THUIS & WONEN"

#: (lección, partes que tiene). Las de `courseData.ts`.
LECCIONES: list[tuple[str, list[str]]] = [
    ("thuis-les-1-huis", ["resumen", "flashcards", "vocabulary", "lezen", "luisteren", "spreken"]),
    ("thuis-les-2-niet-geen", ["resumen", "flashcards", "vocabulary", "lezen", "luisteren", "spreken"]),
    ("thuis-les-3-voorzetsels", ["resumen", "flashcards", "vocabulary", "lezen", "luisteren", "spreken"]),
    ("thuis-les-4-aan-het", ["resumen", "flashcards", "vocabulary", "lezen", "luisteren", "spreken"]),
    ("thuis-les-5-tegenstellingen", ["resumen", "flashcards", "vocabulary", "lezen", "luisteren", "spreken"]),
    ("thuis-les-6-ng-nk", ["resumen", "flashcards", "vocabulary", "lezen", "luisteren", "spreken"]),
]


def _sin_tildes(t: str) -> str:
    import unicodedata

    return "".join(c for c in unicodedata.normalize("NFD", t or "") if unicodedata.category(c) != "Mn").lower()


def plan(partes: list[tuple[str, str]], ya: set[str]) -> list[dict]:
    """Las clases que hay que crear, en orden. Pura."""
    nuevas: list[dict] = []
    for i, (lid, tiene) in enumerate(LECCIONES, 1):
        if lid in ya:
            continue
        k = 0
        for parte, nombre in partes:
            if parte not in tiene:
                continue
            k += 1
            nuevas.append({"leccion": lid, "name": f"{i}.{k} {nombre}", "embed": f"nawar:{MODULO}/{lid}/{parte}"})
    return nuevas


def donde_va(capitulos: list[dict]) -> int:
    """El orden que le toca al capítulo nuevo: detrás del módulo 5 o, si no
    hay, delante del 7; si no hay ninguno, al final. Pura.

    `capitulos`: {name, order, es_m5}."""
    from src.services.courses.avance_modulos import numero_de_modulo

    m5 = [c for c in capitulos if c.get("es_m5") or numero_de_modulo(c.get("name")) == 5]
    if m5:
        return max(int(c.get("order") or 0) for c in m5) + 1
    m7 = [c for c in capitulos if numero_de_modulo(c.get("name")) == 7]
    if m7:
        return min(int(c.get("order") or 0) for c in m7)
    return max([int(c.get("order") or 0) for c in capitulos], default=-1) + 1


async def crear_si_toca(db: AsyncSession) -> list[int]:
    """Crea el capítulo y las clases del módulo 6, una vez. Devuelve los org_id tocados."""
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

        pares = (
            await db.execute(
                select(CourseChapter, Chapter).join(Chapter, Chapter.id == CourseChapter.chapter_id).where(CourseChapter.course_id == curso.id)
            )
        ).all()
        clases_de: dict[int, list] = {}
        for _, cap in pares:
            clases_de[cap.id] = (  # type: ignore[index]
                await db.execute(
                    select(ChapterActivity, Activity)
                    .join(Activity, Activity.id == ChapterActivity.activity_id)
                    .where(ChapterActivity.chapter_id == cap.id)
                    .order_by(ChapterActivity.order, ChapterActivity.id)  # type: ignore
                )
            ).all()

        def embed(a):
            return (a.content or {}).get("embed_url") if isinstance(a.content, dict) else None

        def es_m5(cap) -> bool:
            return any((nativa(embed(a)) or ("",))[0] == MODULO_MODELO for _, a in clases_de[cap.id])  # type: ignore[index]

        ahora = str(datetime.now())
        destino = next((cap for _, cap in pares if "thuis" in _sin_tildes(cap.name)), None)
        modelo_cap = next((cap for _, cap in pares if es_m5(cap)), None)
        if destino is None:
            posicion = donde_va([{"name": cap.name, "order": cc.order, "es_m5": es_m5(cap)} for cc, cap in pares])
            for cc, _ in pares:
                if int(cc.order or 0) >= posicion:
                    cc.order = int(cc.order or 0) + 1
                    db.add(cc)
            destino = Chapter(
                name=NOMBRE_CAPITULO,
                description="",
                thumbnail_image="",
                lock_type=modelo_cap.lock_type if modelo_cap is not None else Chapter.model_fields["lock_type"].default,
                org_id=curso.org_id,
                course_id=curso.id,
                chapter_uuid=f"chapter_{uuid4()}",
                creation_date=ahora,
                update_date=ahora,
            )
            db.add(destino)
            await db.flush()
            db.add(
                CourseChapter(
                    order=posicion,
                    course_id=curso.id,
                    chapter_id=destino.id,  # type: ignore[arg-type]
                    org_id=curso.org_id,
                    creation_date=ahora,
                    update_date=ahora,
                )
            )
            clases_de[destino.id] = []  # type: ignore[index]
            logger.warning("Clases Thuis: capítulo «%s» creado en el sitio %s", NOMBRE_CAPITULO, posicion)

        modelo = [{"name": a.name, "embed": embed(a)} for _, a in clases_de[modelo_cap.id]] if modelo_cap is not None else []  # type: ignore[index]
        partes = partes_del_modelo(modelo)
        filas = clases_de[destino.id]  # type: ignore[index]
        ya = {n[1] for _, a in filas if (n := nativa(embed(a))) and n[0] == MODULO}
        nuevas = plan(partes, ya)
        orden = max([ca.order or 0 for ca, _ in filas], default=-1) + 1
        for n in nuevas:
            act = Activity(
                name=n["name"],
                activity_type=ActivityTypeEnum.TYPE_DYNAMIC,
                activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DYNAMIC_EMBED,
                content={"embed_url": n["embed"]},
                published=True,
                org_id=curso.org_id,
                course_id=curso.id,
                activity_uuid=f"activity_{uuid4()}",
                creation_date=ahora,
                update_date=ahora,
            )
            db.add(act)
            await db.flush()
            db.add(
                ChapterActivity(
                    order=orden,
                    chapter_id=destino.id,  # type: ignore[arg-type]
                    activity_id=act.id,  # type: ignore[arg-type]
                    course_id=curso.id,
                    org_id=curso.org_id,
                    creation_date=ahora,
                    update_date=ahora,
                )
            )
            orden += 1
        logger.warning("Clases Thuis: %s clases nuevas en «%s» (%s lecciones ya estaban)", len(nuevas), destino.name, len(ya))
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
        logger.exception("Clases Thuis: no se pudieron crear")
        return []
