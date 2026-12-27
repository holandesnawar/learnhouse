"""
Los cuadernos (Werkboek) de la formación, puestos solos al arrancar (27/12/2026).

El usuario pasó los 34 cuadernos con el logo nuevo: «me los puedes subir en el
lugar de los antiguos, con el nombre y todo bien ya listo en la escuela». Desde
aquí no se puede entrar en la escuela de verdad, así que lo hace el despliegue.
Sustituye a `werkboek_m4.py`, que solo sabía del módulo 4.

- Los PDF viven en `werkboeks/m<módulo>-<lección>.pdf` (y `-extra-<n>`). La
  lección de cada uno es la de su código QR (`LECCIONES`; el QR abre
  `/leccion/<lección>/flashcards`).
- **Si la lección ya tiene su Werkboek** (la clase de PDF que va detrás de su
  última parte), se cambia SOLO el archivo: la clase, su nombre, su sitio y quién
  la ha hecho se quedan. El PDF de antes no se borra del volumen.
- **Si no lo tiene**, se crea detrás de la última parte de la lección, con el
  número siguiente («5.6 Spreken» → «5.7 Werkboek»), publicada.
- Una lección que no está en el curso se salta (lo dice el registro).
- Clase de PDF: NO cuenta para el 80 % que abre el módulo siguiente
  (`avance_modulos.cuenta_para_avance`).
- Una sola vez por escuela: marca en `werkboeks_subidos` de org_config. Para
  otra tanda: los PDF nuevos en la carpeta, sus líneas en `LECCIONES` y otra
  `MARCA`. El nombre del archivo lleva la marca, así nadie ve el viejo guardado.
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

MARCA = "todos-2026-12-27"
CARPETA = Path(__file__).parent / "werkboeks"
FORMACION = "course_8a1d1fab-ffbb-44ef-8f21-04ef63676d6e"

# (lección de courseData, archivo, título por si la lección no va numerada)
LECCIONES: list[tuple[str, str, str]] = [
    ("les-1-voorstellen", "m1-1.pdf", "Jezelf voorstellen"),
    ("les-2-voornaamwoorden", "m1-2.pdf", "Persoonlijke voornaamwoorden"),
    ("les-3-werkwoorden", "m1-3.pdf", "De werkwoorden"),
    ("les-4-nummers", "m1-4.pdf", "De nummers"),
    ("les-5-alfabet", "m1-5.pdf", "Het alfabet"),
    ("les-6-uitspraak-klinkers", "m1-6.pdf", "Uitspraak a/aa, e/ee, o/oo"),
    ("extra-kleuren", "m1-extra-1.pdf", "Kleuren"),
    ("extra-basisvragen", "m1-extra-2.pdf", "Basisvragen"),
    ("extra-landen-talen", "m1-extra-3.pdf", "Landen en talen"),
    ("m2-les-1-familie", "m2-1.pdf", "Familie & relaties"),
    ("m2-les-2-zinsstructuur", "m2-2.pdf", "Zinnen maken"),
    ("m2-les-3-kalender", "m2-3.pdf", "Kalender, dagen en momenten"),
    ("m2-les-4-lidwoorden", "m2-4.pdf", "Lidwoorden & bezit"),
    ("m2-les-5-voorzetsels", "m2-5.pdf", "Om, op, in"),
    ("m2-les-6-uitspraak-tweeklanken", "m2-6.pdf", "Uitspraak ei, ij & ui"),
    ("m3-les-1-eten-en-drinken", "m3-1.pdf", "Eten en drinken"),
    ("m3-les-2-grammatica", "m3-2.pdf", "Ik wil / Mag ik"),
    ("m3-les-3-grammatica", "m3-3.pdf", "Vragende woorden"),
    ("m3-les-4-voegwoorden", "m3-4.pdf", "Voegwoorden"),
    ("m3-les-5-aantallen", "m3-5.pdf", "Aantallen & graag"),
    ("m3-les-6-repaso", "m3-6.pdf", "Boodschappen doen"),
    ("m4-les-1-werk-beroep", "m4-1.pdf", "Werk & Beroep"),
    ("m4-les-2-hebben-zijn", "m4-2.pdf", "Hebben & Zijn"),
    ("m4-les-3-om-te", "m4-3.pdf", "Om…te"),
    ("m4-les-4-hoe-laat", "m4-4.pdf", "Hoe laat is het?"),
    ("m4-les-5-modale-werkwoorden", "m4-5.pdf", "Modale werkwoorden"),
    ("m4-les-6-g-en-ch", "m4-6.pdf", "De -g en de -ch"),
    ("m4-extra-mail-schrijven", "m4-extra-1.pdf", "Een mail schrijven"),
    ("m5-les-1-hobbys", "m5-1.pdf", "Hobby's & vrije tijd"),
    ("m5-les-2-meervoud", "m5-2.pdf", "Meervoud"),
    ("m5-les-3-dit-dat-deze-die", "m5-3.pdf", "Dit, dat, deze, die"),
    ("m5-les-4-bijvoeglijk", "m5-4.pdf", "Bijvoeglijke naamwoorden"),
    ("m5-les-5-vergelijken", "m5-5.pdf", "Trappen van vergelijking"),
    ("m5-les-6-u-en-uu", "m5-6.pdf", "Uitspraak: u en uu"),
]

_ES_CUADERNO = re.compile(r"werk\s*(?:boek|book)|cuaderno", re.I)


def leccion_de(embed: Any) -> str | None:
    """`nawar:het-werk/m4-les-1-werk-beroep/flashcards` → `m4-les-1-werk-beroep`. Pura."""
    m = re.match(r"^nawar:[^/]+/([^/]+)", str(embed or "").strip())
    return m.group(1) if m else None


def numero_de(nombre: str) -> tuple[str, str] | None:
    """La lección que dice el nombre: «2.6 Werkboek» → ("", "2"). Pura."""
    m = re.match(r"^(.{0,12}?)(\d+)\.\d+(?!\d)", (nombre or "").strip())
    return (m.group(1).strip().lower(), m.group(2)) if m else None


def nombre_detras(ultimo: str, titulo: str = "") -> str:
    """«1.6 Spreken» → «1.7 Werkboek»; sin número, «Werkboek | Kleuren». Pura."""
    m = re.match(r"^(.{0,12}?)(\d+)\.(\d+)(?!\d)", (ultimo or "").strip())
    if m:
        return f"{m.group(1)}{m.group(2)}.{int(m.group(3)) + 1} Werkboek"
    return f"Werkboek | {titulo}" if titulo else "Werkboek"


def plan(clases: list[dict], mias: set[str] | None = None) -> tuple[list[dict], list[dict], list[str]]:
    """Qué se cambia y qué se crea en UN capítulo. Pura.

    `clases`: las del capítulo EN ORDEN, {name, embed, pdf (es una clase de PDF)}.
    `mias`: las lecciones que tocan en este capítulo (todas si no se dice).
    Devuelve (cambiar [{leccion, archivo, i}], crear [{leccion, archivo,
    detras_de, nombre}], las que no están).
    """
    lecs = [leccion_de(c.get("embed")) for c in clases]
    cambiar: list[dict] = []
    crear: list[dict] = []
    faltan: list[str] = []
    todas = {lid for lid, _, _ in LECCIONES}
    for lid, archivo, titulo in LECCIONES:
        if mias is not None and lid not in mias:
            continue
        if lid not in lecs:
            faltan.append(lid)
            continue
        primera = lecs.index(lid)
        fin = len(clases)
        for j in range(primera + 1, len(clases)):
            if lecs[j] and lecs[j] != lid and lecs[j] in todas:
                fin = j
                break
        ultima = max(j for j in range(primera, fin) if lecs[j] == lid)
        # Su cuaderno: el que lleva su mismo número («2.6 Werkboek» para la 2) o,
        # si no va numerado, el que está detrás de su última parte.
        num = numero_de(clases[ultima]["name"])
        libres = [
            j
            for j, c in enumerate(clases)
            if c.get("pdf") and _ES_CUADERNO.search(c.get("name") or "") and all(x["i"] != j for x in cambiar)
        ]
        hasta = next((j for j in range(ultima + 1, len(clases)) if lecs[j]), len(clases))
        iguales = [j for j in libres if num and numero_de(clases[j]["name"]) == num]
        suyo = min(iguales, key=lambda j: (j < ultima, abs(j - ultima)), default=None)
        if suyo is None:
            suyo = next((j for j in libres if ultima < j < hasta and (num is None or numero_de(clases[j]["name"]) is None)), None)
        if suyo is not None:
            cambiar.append({"leccion": lid, "archivo": archivo, "i": suyo})
        else:
            crear.append(
                {"leccion": lid, "archivo": archivo, "detras_de": ultima, "nombre": nombre_detras(clases[ultima]["name"], titulo)}
            )
    return cambiar, crear, faltan


async def poner_si_toca(db: AsyncSession) -> dict | None:
    """Pone los cuadernos, una vez. Devuelve {cambiados, creados, faltan} o None."""
    from src.db.courses.activities import Activity, ActivitySubTypeEnum, ActivityTypeEnum
    from src.db.courses.chapter_activities import ChapterActivity
    from src.db.courses.course_chapters import CourseChapter
    from src.db.courses.courses import Course
    from src.db.organization_config import OrganizationConfig
    from src.db.organizations import Organization
    from src.services.utils.upload_content import upload_content

    curso = (
        await db.execute(select(Course).where(Course.course_uuid.in_([FORMACION, FORMACION.removeprefix("course_")])))  # type: ignore[attr-defined]
    ).scalars().first()
    if curso is None:
        return None
    try:
        fila = (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == curso.org_id))).scalars().first()
        org = (await db.execute(select(Organization).where(Organization.id == curso.org_id))).scalars().first()
        if org is None or fila is None or not isinstance(fila.config, dict):
            return None
        marcas = fila.config.get("werkboeks_subidos")
        marcas = marcas if isinstance(marcas, list) else []
        if MARCA in marcas:
            return None
        if not all((CARPETA / a).exists() for _, a, _ in LECCIONES):
            logger.warning("Werkboeks: faltan PDF en %s", CARPETA)
            return None

        async def subir(activity_uuid: str, archivo: str) -> str:
            nombre = f"documentpdf_werkboek_{MARCA}_{archivo}"
            await upload_content(
                directory=f"courses/{curso.course_uuid}/activities/{activity_uuid}/documentpdf",
                type_of_dir="orgs",
                uuid=org.org_uuid,
                file_binary=(CARPETA / archivo).read_bytes(),
                file_and_format=nombre,
                allowed_formats=None,
            )
            return nombre

        ids_cap = (
            await db.execute(select(CourseChapter.chapter_id).where(CourseChapter.course_id == curso.id).order_by(CourseChapter.order))  # type: ignore
        ).scalars().all()
        capitulos: list[tuple[int, list, list[dict]]] = []
        for cid in ids_cap:
            filas = (
                await db.execute(
                    select(ChapterActivity, Activity)
                    .join(Activity, Activity.id == ChapterActivity.activity_id)
                    .where(ChapterActivity.chapter_id == cid)
                    .order_by(ChapterActivity.order, ChapterActivity.id)  # type: ignore
                )
            ).all()
            clases = [
                {
                    "name": a.name,
                    "embed": (a.content or {}).get("embed_url") if isinstance(a.content, dict) else None,
                    "pdf": a.activity_sub_type == ActivitySubTypeEnum.SUBTYPE_DOCUMENT_PDF,
                }
                for _, a in filas
            ]
            capitulos.append((cid, filas, clases))
        # Cada lección, en el capítulo donde tiene más partes
        donde: dict[str, int] = {}
        for lid, _, _ in LECCIONES:
            cuantas = [sum(leccion_de(c["embed"]) == lid for c in clases) for _, _, clases in capitulos]
            if cuantas and max(cuantas) > 0:
                donde[lid] = cuantas.index(max(cuantas))
        if not donde:
            logger.warning("Werkboeks: no se encontraron las lecciones en la formación")
            return None

        ahora = str(datetime.now())
        cambiados: list[str] = []
        creados: list[str] = []
        for n, (cid, filas, clases) in enumerate(capitulos):
            mias = {lid for lid, k in donde.items() if k == n}
            if not mias:
                continue
            cambiar, crear, _ = plan(clases, mias)
            for p in cambiar:
                act = filas[p["i"]][1]
                act.content = {**(act.content or {}), "filename": await subir(act.activity_uuid, p["archivo"]), "activity_uuid": act.activity_uuid}
                act.update_date = ahora
                flag_modified(act, "content")
                db.add(act)
                cambiados.append(p["leccion"])
                logger.warning("Werkboeks: «%s» tiene ya el cuaderno nuevo (%s)", act.name, p["archivo"])
            if not crear:
                continue
            # Órdenes seguidos, con un hueco detrás de cada lección que lo estrena
            detras = {p["detras_de"]: p for p in crear}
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
                act = Activity(
                    name=p["nombre"],
                    activity_type=ActivityTypeEnum.TYPE_DOCUMENT,
                    activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DOCUMENT_PDF,
                    content={"filename": await subir(au, p["archivo"]), "activity_uuid": au},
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
                        chapter_id=cid,
                        activity_id=act.id,  # type: ignore
                        course_id=curso.id,
                        org_id=curso.org_id,
                        creation_date=ahora,
                        update_date=ahora,
                    )
                )
                orden += 1
                creados.append(p["leccion"])
                logger.warning("Werkboeks: «%s» creado detrás de «%s»", p["nombre"], filas[i][1].name)
        faltan = [lid for lid, _, _ in LECCIONES if lid not in donde]
        if faltan:
            logger.warning("Werkboeks: no están en la formación: %s", ", ".join(faltan))

        fila.config = {**fila.config, "werkboeks_subidos": marcas + [MARCA]}
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        try:
            from src.services.courses.cache import invalidate_course_meta_cache

            invalidate_course_meta_cache(FORMACION)
            invalidate_course_meta_cache(FORMACION.removeprefix("course_"))
        except Exception:  # noqa: BLE001
            pass
        return {"cambiados": cambiados, "creados": creados, "faltan": faltan}
    except Exception:  # noqa: BLE001
        await db.rollback()
        logger.exception("Werkboeks: no se pudieron poner en la formación")
        return None
