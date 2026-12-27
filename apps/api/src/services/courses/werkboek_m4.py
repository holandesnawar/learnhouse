"""
Los Werkboek del módulo 4, metidos solos en la formación al arrancar (07/12/2026).

El usuario: «¿serías capaz de meter esto por mí? Los cuadernos del módulo 4 en
el orden que toca, como último en la lección, por ejemplo 1.6 Werkboek, con su
PDF… así no lo tengo que hacer manual». Desde aquí no se puede entrar en la
escuela de verdad, así que lo hace el despliegue, como la novedad en borrador
(`services/novedades/borrador_app.py`):

- Los siete PDF (seis lecciones y el extra) viven en el repo
  (`werkboek_m4/m4-<n>.pdf`), ya cortados por lección, sin el marco morado y
  con su portada.
- En la formación se busca el capítulo con las clases `nawar:het-werk/…` (el
  `embed_url` de las clases de holandés) y, para cada lección, la ÚLTIMA clase
  suya antes de que empiece la lección siguiente. El Werkboek va justo
  detrás, con el número siguiente: si la última es «1.6 Spreken», se llama
  «1.7 Werkboek». Las clases de después se corren un puesto.
- Si detrás ya hay una clase que se llama «…Werkboek», esa lección no se toca.
  Una lección que no está en el curso se salta (y lo dice el registro).
- Clase de PDF publicada (TYPE_DOCUMENT): NO cuenta para el 80 % que abre el
  módulo siguiente (`avance_modulos.cuenta_para_avance`).
- Una sola vez por escuela: marca `werkboeks_subidos` (lista) en org_config.
  Si el capítulo no aparece, no se pone la marca y se vuelve a mirar en el
  siguiente arranque. Nunca rompe el arranque.
"""

from __future__ import annotations

import logging
import re
from datetime import datetime
from pathlib import Path
from typing import Any
from uuid import uuid4

from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

MARCA = "m4-v1"
MODULO = "het-werk"
CARPETA = Path(__file__).parent / "werkboek_m4"
FORMACION = "course_8a1d1fab-ffbb-44ef-8f21-04ef63676d6e"

# (lección de courseData, archivo)
LECCIONES = [
    ("m4-les-1-werk-beroep", "m4-1.pdf"),
    ("m4-les-2-hebben-zijn", "m4-2.pdf"),
    ("m4-les-3-om-te", "m4-3.pdf"),
    ("m4-les-4-hoe-laat", "m4-4.pdf"),
    ("m4-les-5-modale-werkwoorden", "m4-5.pdf"),
    ("m4-les-6-g-en-ch", "m4-6.pdf"),
    ("m4-extra-mail-schrijven", "m4-extra.pdf"),
]


def leccion_de(embed: Any) -> str | None:
    """`nawar:het-werk/m4-les-1-werk-beroep/flashcards` → `m4-les-1-werk-beroep`. Pura."""
    m = re.match(r"^nawar:([^/]+)/([^/]+)", str(embed or "").strip())
    if not m or m.group(1) != MODULO:
        return None
    return m.group(2)


def nombre_detras(ultimo: str) -> str:
    """«1.6 Spreken» → «1.7 Werkboek»; «Extra 1.4 Lezen» → «Extra 1.5 Werkboek». Pura."""
    m = re.match(r"^(.{0,12}?)(\d+)\.(\d+)(?!\d)", (ultimo or "").strip())
    if not m:
        return "Werkboek"
    return f"{m.group(1)}{m.group(2)}.{int(m.group(3)) + 1} Werkboek"


def plan(clases: list[dict]) -> tuple[list[dict], list[str]]:
    """Dónde va cada Werkboek. Pura.

    `clases`: las del capítulo EN ORDEN, cada una {name, embed}. Devuelve
    ([{leccion, archivo, detras_de (índice), nombre}], lecciones que faltan o
    ya lo tienen, con el motivo).
    """
    lecs = [leccion_de(c.get("embed")) for c in clases]
    mias = {lid for lid, _ in LECCIONES}
    hechos: list[dict] = []
    saltadas: list[str] = []
    for lid, archivo in LECCIONES:
        if lid not in lecs:
            saltadas.append(f"{lid}: no está en el capítulo")
            continue
        primera = lecs.index(lid)
        # Hasta donde empieza otra lección de este módulo
        fin = len(clases)
        for j in range(primera + 1, len(clases)):
            if lecs[j] and lecs[j] != lid and lecs[j] in mias:
                fin = j
                break
        ultima = max(j for j in range(primera, fin) if lecs[j] == lid)
        siguiente = clases[ultima + 1]["name"] if ultima + 1 < len(clases) else ""
        if "werkboek" in (siguiente or "").lower():
            saltadas.append(f"{lid}: ya tiene su Werkboek")
            continue
        hechos.append({"leccion": lid, "archivo": archivo, "detras_de": ultima, "nombre": nombre_detras(clases[ultima]["name"])})
    return hechos, saltadas


async def meter_si_toca(db: AsyncSession) -> list[int]:
    """Mete los Werkboek en cada escuela que aún no los tenga. Devuelve los org_id tocados."""
    from src.db.courses.activities import Activity, ActivitySubTypeEnum, ActivityTypeEnum
    from src.db.courses.chapter_activities import ChapterActivity
    from src.db.courses.chapters import Chapter
    from src.db.courses.course_chapters import CourseChapter
    from src.db.courses.courses import Course
    from src.db.organization_config import OrganizationConfig
    from src.db.organizations import Organization
    from src.services.utils.upload_content import upload_content

    if not all((CARPETA / a).exists() for _, a in LECCIONES):
        logger.warning("Werkboek M4: faltan PDF en %s", CARPETA)
        return []
    hechos_org: list[int] = []
    curso = (
        await db.execute(select(Course).where(Course.course_uuid.in_([FORMACION, FORMACION.removeprefix("course_")])))  # type: ignore[attr-defined]
    ).scalars().first()
    if curso is None:
        return []
    try:
        fila = (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == curso.org_id))).scalars().first()
        if fila is None or not isinstance(fila.config, dict):
            return []
        marcas = fila.config.get("werkboeks_subidos")
        marcas = marcas if isinstance(marcas, list) else []
        if MARCA in marcas:
            return []
        org = (await db.execute(select(Organization).where(Organization.id == curso.org_id))).scalars().first()
        if org is None:
            return []

        # Los capítulos con clases nawar:het-werk/… (el módulo 4; el extra
        # podría estar en otro capítulo: cada lección va en el suyo).
        caps = (
            await db.execute(
                select(Chapter).join(CourseChapter, CourseChapter.chapter_id == Chapter.id).where(CourseChapter.course_id == curso.id)
            )
        ).scalars().all()
        puestos: set[str] = set()
        ya: set[str] = set()
        ahora = str(datetime.now())
        for capitulo in caps:
            filas = (
                await db.execute(
                    select(ChapterActivity, Activity)
                    .join(Activity, Activity.id == ChapterActivity.activity_id)
                    .where(ChapterActivity.chapter_id == capitulo.id)
                    .order_by(ChapterActivity.order, ChapterActivity.id)  # type: ignore
                )
            ).all()
            clases = [
                {"name": a.name, "embed": (a.content or {}).get("embed_url") if isinstance(a.content, dict) else None}
                for _, a in filas
            ]
            if not any(leccion_de(c["embed"]) for c in clases):
                continue
            poner, saltadas = plan(clases)
            ya |= {s.split(":")[0] for s in saltadas if "ya tiene" in s}
            if not poner:
                continue
            # Órdenes seguidos (0, 1, 2…) en el orden de ahora, con un hueco
            # detrás de cada clase que lleva Werkboek.
            detras = {p["detras_de"]: p for p in poner}
            orden = 0
            for i, (ca, _a) in enumerate(filas):
                if ca.order != orden:
                    ca.order = orden
                    ca.update_date = ahora
                    db.add(ca)
                orden += 1
                p = detras.get(i)
                if not p:
                    continue
                au = f"activity_{uuid4()}"
                nombre_archivo = f"documentpdf_werkboek_{p['archivo']}"
                await upload_content(
                    directory=f"courses/{curso.course_uuid}/activities/{au}/documentpdf",
                    type_of_dir="orgs",
                    uuid=org.org_uuid,
                    file_binary=(CARPETA / p["archivo"]).read_bytes(),
                    file_and_format=nombre_archivo,
                    allowed_formats=None,
                )
                act = Activity(
                    name=p["nombre"],
                    activity_type=ActivityTypeEnum.TYPE_DOCUMENT,
                    activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DOCUMENT_PDF,
                    content={"filename": nombre_archivo, "activity_uuid": au},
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
                        chapter_id=capitulo.id,
                        activity_id=act.id,  # type: ignore
                        course_id=curso.id,
                        org_id=curso.org_id,
                        creation_date=ahora,
                        update_date=ahora,
                    )
                )
                orden += 1
                puestos.add(p["leccion"])
                logger.warning("Werkboek M4: «%s» puesto detrás de «%s»", p["nombre"], filas[i][1].name)
        if not puestos and not ya:
            logger.warning("Werkboek M4: no se encontraron las lecciones del módulo 4 en la formación")
            return []
        for lid, _ in LECCIONES:
            if lid not in puestos and lid not in ya:
                logger.warning("Werkboek M4: %s no está en la formación, sin Werkboek", lid)

        fila.config = {**fila.config, "werkboeks_subidos": marcas + [MARCA]}
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        hechos_org.append(curso.org_id)
        try:
            from src.services.courses.cache import invalidate_course_meta_cache

            invalidate_course_meta_cache(FORMACION)
            invalidate_course_meta_cache(FORMACION.removeprefix("course_"))
        except Exception:  # noqa: BLE001
            pass
    except Exception:  # noqa: BLE001
        await db.rollback()
        logger.exception("Werkboek M4: no se pudieron meter en la formación")
    return hechos_org


# ── El logo nuevo en los que ya están puestos (27/12/2026) ──────────────────
# Los PDF del repo llevan ya el logo nuevo, pero los del curso son una copia
# hecha el 07/12. Se cambia el archivo de cada clase «Werkboek» que siga siendo
# la nuestra (por su nombre de archivo): el nombre nuevo evita que alguien vea
# el viejo de la caché. Una sola vez; la clase y su progreso no cambian.
MARCA_LOGO = "m4-logo-v1"
_NUESTRO = re.compile(r"^documentpdf_werkboek_(m4-(?:\d|extra)\.pdf)$")


async def renovar_logo(db: AsyncSession) -> int:
    """Pone el PDF con el logo nuevo en los Werkboek del módulo 4. Devuelve cuántos."""
    from src.db.courses.activities import Activity
    from src.db.courses.courses import Course
    from src.db.organization_config import OrganizationConfig
    from src.db.organizations import Organization
    from src.services.utils.upload_content import upload_content

    curso = (
        await db.execute(select(Course).where(Course.course_uuid.in_([FORMACION, FORMACION.removeprefix("course_")])))  # type: ignore[attr-defined]
    ).scalars().first()
    if curso is None:
        return 0
    try:
        fila = (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == curso.org_id))).scalars().first()
        org = (await db.execute(select(Organization).where(Organization.id == curso.org_id))).scalars().first()
        if org is None or fila is None or not isinstance(fila.config, dict):
            return 0
        marcas = fila.config.get("werkboeks_subidos")
        marcas = marcas if isinstance(marcas, list) else []
        if MARCA_LOGO in marcas:
            return 0
        n = 0
        for act in (await db.execute(select(Activity).where(Activity.course_id == curso.id))).scalars().all():
            m = _NUESTRO.match(str((act.content or {}).get("filename") or "")) if isinstance(act.content, dict) else None
            if not m or not (CARPETA / m.group(1)).exists():
                continue
            nombre = f"documentpdf_werkboek_logo2_{m.group(1)}"
            await upload_content(
                directory=f"courses/{curso.course_uuid}/activities/{act.activity_uuid}/documentpdf",
                type_of_dir="orgs",
                uuid=org.org_uuid,
                file_binary=(CARPETA / m.group(1)).read_bytes(),
                file_and_format=nombre,
                allowed_formats=None,
            )
            act.content = {**act.content, "filename": nombre}
            flag_modified(act, "content")
            db.add(act)
            n += 1
        fila.config = {**fila.config, "werkboeks_subidos": marcas + [MARCA_LOGO]}
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        try:
            from src.services.courses.cache import invalidate_course_meta_cache

            invalidate_course_meta_cache(FORMACION)
            invalidate_course_meta_cache(FORMACION.removeprefix("course_"))
        except Exception:  # noqa: BLE001
            pass
        return n
    except Exception:  # noqa: BLE001
        await db.rollback()
        logger.exception("Werkboek M4: no se pudo cambiar el logo")
        return 0
