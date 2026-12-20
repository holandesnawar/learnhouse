"""
La parte nueva de pronunciación, «Uitspraak», al final de la lección 1 del
módulo 6 (20/12/2026, EN PRUEBAS).

El usuario: «vamos a ver dónde poder meter este tipo de ejercicios, puedes
probar en módulo 6 al final de las lecciones, una más al final dentro de la 1…
nadie tiene acceso al módulo 6 ahora mismo… así la veo solo yo». O sea: una
clase más en la formación, `nawar:thuis-wonen/thuis-les-1-huis/uitspraak`,
detrás de la última clase de la lección 1 del módulo 6, con el número siguiente
(«1.6 Spreken» → «1.7 Uitspraak»). Las clases de detrás se corren un sitio.

Lo que se ve dentro: «Dilo tú» frase a frase (`LessonViewer`, sección
`uitspraak`), el bloque `uitspraak` de la lección en `courseData.ts`.

Una vez por escuela (marca «m6-uitspraak-v1» en `clases_modulos`). Si la
lección 1 del módulo 6 aún no está en el curso, no pone la marca y lo vuelve a
mirar en el siguiente arranque. Nunca rompe el arranque.
"""

from __future__ import annotations

import logging
import re
from datetime import datetime
from uuid import uuid4

from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.services.courses.clases_gezondheid import FORMACION, nativa

logger = logging.getLogger(__name__)

MARCA = "m6-uitspraak-v1"
MODULO = "thuis-wonen"
LECCION = "thuis-les-1-huis"
PARTE = "uitspraak"
NOMBRE = "Uitspraak"


def numero(nombre: str) -> tuple[int, int] | None:
    """«1.6 Spreken» → (1, 6). Pura."""
    m = re.match(r"^\s*(\d+)\.(\d+)\b", nombre or "")
    return (int(m.group(1)), int(m.group(2))) if m else None


def es_video_de(nombre: str, n: int) -> bool:
    m = re.match(r"^\s*(\d+)\s*[-–—.:]\s*v[ií]deo\b", nombre or "", re.I)
    return bool(m and int(m.group(1)) == n)


def plan(clases: list[dict]) -> dict | None:
    """Dónde va la clase nueva y cómo se llama. Pura.

    `clases`: las del capítulo EN ORDEN, cada una {name, embed}. Devuelve
    {indice, name} (la nueva va DETRÁS de `indice`) o None si ya está o la
    lección no está en el capítulo.
    """
    if any((n := nativa(c.get("embed"))) and n[1] == LECCION and n[2] == PARTE for c in clases):
        return None
    de_la_leccion = [
        i
        for i, c in enumerate(clases)
        if ((n := nativa(c.get("embed"))) and n[1] == LECCION) or es_video_de(c.get("name") or "", 1)
    ]
    if not de_la_leccion:
        return None
    ultima = max(de_la_leccion)
    # Lo que viene justo detrás y sigue siendo de la lección 1 («1.7 Werkboek»).
    while ultima + 1 < len(clases) and (numero(clases[ultima + 1].get("name") or "") or (0,))[0] == 1:
        ultima += 1
    k = max([nm[1] for c in clases if (nm := numero(c.get("name") or "")) and nm[0] == 1], default=0) + 1
    return {"indice": ultima, "name": f"1.{k} {NOMBRE}"}


async def crear_si_toca(db: AsyncSession) -> list[int]:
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

        def embed(a):
            return (a.content or {}).get("embed_url") if isinstance(a.content, dict) else None

        for cap in caps:
            filas = (
                await db.execute(
                    select(ChapterActivity, Activity)
                    .join(Activity, Activity.id == ChapterActivity.activity_id)
                    .where(ChapterActivity.chapter_id == cap.id)
                    .order_by(ChapterActivity.order, ChapterActivity.id)  # type: ignore
                )
            ).all()
            clases = [{"name": a.name, "embed": embed(a)} for _, a in filas]
            if not any((n := nativa(c["embed"])) and n[0] == MODULO and n[1] == LECCION for c in clases):
                continue
            p = plan(clases)
            if p is not None:
                ahora = str(datetime.now())
                # Órdenes seguidos: lo de detrás se corre un sitio.
                for i, (ca, _) in enumerate(filas):
                    nuevo = i if i <= p["indice"] else i + 1
                    if ca.order != nuevo:
                        ca.order = nuevo
                        db.add(ca)
                act = Activity(
                    name=p["name"],
                    activity_type=ActivityTypeEnum.TYPE_DYNAMIC,
                    activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DYNAMIC_EMBED,
                    content={"embed_url": f"nawar:{MODULO}/{LECCION}/{PARTE}"},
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
                        order=p["indice"] + 1,
                        chapter_id=cap.id,  # type: ignore[arg-type]
                        activity_id=act.id,  # type: ignore[arg-type]
                        course_id=curso.id,
                        org_id=curso.org_id,
                        creation_date=ahora,
                        update_date=ahora,
                    )
                )
                logger.warning("Uitspraak M6: «%s» puesta en «%s»", p["name"], cap.name)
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
        logger.warning("Uitspraak M6: la lección 1 del módulo 6 aún no está en el curso")
        return []
    except Exception:  # noqa: BLE001
        await db.rollback()
        logger.exception("Uitspraak M6: no se pudo poner")
        return []
