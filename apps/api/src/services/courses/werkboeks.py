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

MARCA = "todos-2026-12-27c"  # la «b» arregló el módulo 3; la «c», el 5.2 (ver `plan`)
_NUESTRO = "documentpdf_werkboek_todos-2026-12-27_"  # así empiezan los archivos de esta tanda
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


# Dos partes que abrían las tarjetas de otra lección (vistas el 27/12/2026 en
# `raras`): (nombre de la clase, lección que abría, la suya).
MAL_ENLAZADAS = [
    ("2.2 Flashcards", "m3-les-3-grammatica", "m3-les-2-grammatica"),
    ("5.2 Flashcards", "m5-les-2-meervoud", "m5-les-5-vergelijken"),
]


def enlace_bueno(nombre: str, embed: str) -> str | None:
    """El enlace corregido de una parte mal enlazada, o None. Pura."""
    for clase, mala, buena in MAL_ENLAZADAS:
        if (nombre or "").strip() == clase and leccion_de(embed) == mala:
            return embed.replace(f"/{mala}/", f"/{buena}/", 1)
    return None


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


def plan(capitulos: list[list[dict]]) -> dict:
    """Qué se cambia, se crea y se quita en TODO el curso. Pura.

    Cada capítulo es la lista de sus clases EN ORDEN: {name, embed, pdf (es una
    clase de PDF), nuestro (la creó este archivo)}.

    Manda el NÚMERO del nombre («2.x» = lección 2), no la lección a la que apunta
    una clase suelta: una parte mal enlazada (una de la 2 que abre la 3) hizo que
    el 27/12 saliera un «2.3 Werkboek» a mitad de la lección 2. Cada tramo de
    clases con el mismo número es de la lección que más partes tiene en él; las
    que no cuadran salen en `raras`. Las clases sin número (algunos extras) van
    por su sitio.

    Devuelve {cambiar: [{cap, i, leccion, archivo}], crear: [{cap, detras_de,
    leccion, archivo, nombre}], quitar: [{cap, i}], faltan: [leccion],
    raras: [{cap, clase, abre, es_de}]}.
    """
    datos = {lid: (archivo, titulo) for lid, archivo, titulo in LECCIONES}
    lecs = [[leccion_de(c.get("embed")) for c in cap] for cap in capitulos]
    tramos: list[dict] = []
    for k, cap in enumerate(capitulos):
        for i, c in enumerate(cap):
            num = numero_de(c.get("name") or "")
            if num is None:
                continue
            if not tramos or tramos[-1]["cap"] != k or tramos[-1]["num"] != num:
                tramos.append({"cap": k, "num": num, "idx": []})
            tramos[-1]["idx"].append(i)
    votos = []
    for t, tr in enumerate(tramos):
        suyas = [lecs[tr["cap"]][i] for i in tr["idx"] if lecs[tr["cap"]][i] in datos]
        votos += [(-suyas.count(lid), t, lid) for lid in dict.fromkeys(suyas)]
    de_tramo: dict[int, str] = {}
    for _n, t, lid in sorted(votos, key=lambda v: (v[0], v[1])):
        if t not in de_tramo and lid not in de_tramo.values():
            de_tramo[t] = lid

    cambiar: list[dict] = []
    crear: list[dict] = []
    quitar: list[dict] = []
    raras: list[dict] = []
    puestas: set[str] = set()

    def es_cuaderno(c: dict) -> bool:
        return bool(c.get("pdf") and _ES_CUADERNO.search(c.get("name") or ""))

    def repartir(k: int, lid: str, ultima: int, candidatos: list[int]) -> None:
        puestas.add(lid)
        # Uno nuestro a mitad de la lección no vale: se rehace al final.
        for j in [j for j in candidatos if j < ultima and capitulos[k][j].get("nuestro")]:
            quitar.append({"cap": k, "i": j})
            candidatos = [x for x in candidatos if x != j]
        buenos = [j for j in candidatos if not capitulos[k][j].get("nuestro")] or candidatos[-1:]
        if buenos:
            cambiar.append({"cap": k, "i": buenos[0], "leccion": lid, "archivo": datos[lid][0]})
            quitar.extend({"cap": k, "i": j} for j in candidatos if j != buenos[0] and capitulos[k][j].get("nuestro"))
        else:
            crear.append(
                {
                    "cap": k,
                    "detras_de": ultima,
                    "leccion": lid,
                    "archivo": datos[lid][0],
                    "nombre": nombre_detras(capitulos[k][ultima]["name"], datos[lid][1]),
                }
            )

    def sin_numero_detras(k: int, ultima: int) -> list[int]:
        cap = capitulos[k]
        hasta = next((j for j in range(ultima + 1, len(cap)) if lecs[k][j] or numero_de(cap[j].get("name") or "")), len(cap))
        return [j for j in range(ultima + 1, hasta) if es_cuaderno(cap[j])]

    for t, tr in enumerate(tramos):
        k, lid = tr["cap"], de_tramo.get(t)
        if lid is None:
            continue
        for i in tr["idx"]:
            if lecs[k][i] and lecs[k][i] != lid:
                raras.append({"cap": k, "clase": capitulos[k][i]["name"], "abre": lecs[k][i], "es_de": lid})
        ultima = max(i for i in tr["idx"] if not es_cuaderno(capitulos[k][i]))
        repartir(k, lid, ultima, [i for i in tr["idx"] if es_cuaderno(capitulos[k][i])] or sin_numero_detras(k, ultima))

    # Las que no van numeradas
    for lid in datos:
        if lid in puestas:
            continue
        for k, cap in enumerate(capitulos):
            idx = [i for i, x in enumerate(lecs[k]) if x == lid and numero_de(cap[i].get("name") or "") is None]
            if idx:
                repartir(k, lid, idx[-1], sin_numero_detras(k, idx[-1]))
                break
    return {
        "cambiar": cambiar,
        "crear": crear,
        "quitar": quitar,
        "faltan": [lid for lid in datos if lid not in puestas],
        "raras": raras,
    }


async def _capitulos(db: AsyncSession, course_id: int) -> list[tuple[int, str, list, list[dict]]]:
    """Cada capítulo de la formación: (id, nombre, filas, clases para `plan`)."""
    from src.db.courses.activities import Activity, ActivitySubTypeEnum
    from src.db.courses.chapter_activities import ChapterActivity
    from src.db.courses.chapters import Chapter
    from src.db.courses.course_chapters import CourseChapter

    out = []
    caps = (
        await db.execute(
            select(CourseChapter.chapter_id, Chapter.name)
            .join(Chapter, Chapter.id == CourseChapter.chapter_id)
            .where(CourseChapter.course_id == course_id)
            .order_by(CourseChapter.order)  # type: ignore
        )
    ).all()
    for cid, nombre in caps:
        filas = (
            await db.execute(
                select(ChapterActivity, Activity)
                .join(Activity, Activity.id == ChapterActivity.activity_id)
                .where(ChapterActivity.chapter_id == cid)
                .order_by(ChapterActivity.order, ChapterActivity.id)  # type: ignore
            )
        ).all()
        clases = []
        for _, a in filas:
            cont = a.content if isinstance(a.content, dict) else {}
            clases.append(
                {
                    "name": a.name,
                    "embed": cont.get("embed_url"),
                    "pdf": a.activity_sub_type == ActivitySubTypeEnum.SUBTYPE_DOCUMENT_PDF,
                    # Creada por este archivo y sin tocar después
                    "nuestro": _NUESTRO in str(cont.get("filename") or "") and a.creation_date == a.update_date,
                }
            )
        out.append((cid, nombre, filas, clases))
    return out


async def detalle(db: AsyncSession, course_id: int) -> dict:
    """Qué cuaderno lleva cada lección y qué partes abren otra lección: solo títulos."""
    caps = await _capitulos(db, course_id)
    p = plan([c for _, _, _, c in caps])
    puestos = []
    for _cid, nombre, filas, clases in caps:
        for (_, a), c in zip(filas, clases):
            if c["pdf"] and _ES_CUADERNO.search(a.name or ""):
                m = re.search(r"(m\d-(?:extra-)?\d)\.pdf$", str((a.content or {}).get("filename") or ""))
                puestos.append({"modulo": nombre, "clase": a.name, "pdf": m.group(1) if m else "", "publicada": bool(a.published)})
    return {"puestos": puestos, "faltan": p["faltan"], "raras": [{**r, "cap": caps[r["cap"]][1]} for r in p["raras"]]}


async def poner_si_toca(db: AsyncSession) -> dict | None:
    """Pone los cuadernos, una vez. Devuelve {cambiados, creados, faltan} o None."""
    from src.db.courses.activities import Activity, ActivitySubTypeEnum, ActivityTypeEnum
    from src.db.courses.chapter_activities import ChapterActivity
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
            nombre = f"{_NUESTRO}{archivo}"
            await upload_content(
                directory=f"courses/{curso.course_uuid}/activities/{activity_uuid}/documentpdf",
                type_of_dir="orgs",
                uuid=org.org_uuid,
                file_binary=(CARPETA / archivo).read_bytes(),
                file_and_format=nombre,
                allowed_formats=None,
            )
            return nombre

        caps = await _capitulos(db, curso.id or 0)
        p = plan([c for _, _, _, c in caps])
        if not p["cambiar"] and not p["crear"]:
            logger.warning("Werkboeks: no se encontraron las lecciones en la formación")
            return None

        ahora = str(datetime.now())
        cambiados: list[str] = []
        for x in p["cambiar"]:
            act = caps[x["cap"]][2][x["i"]][1]
            if (act.content or {}).get("filename") == f"{_NUESTRO}{x['archivo']}":
                continue  # ya lleva el suyo
            act.content = {**(act.content or {}), "filename": await subir(act.activity_uuid, x["archivo"]), "activity_uuid": act.activity_uuid}
            act.update_date = ahora
            flag_modified(act, "content")
            db.add(act)
            cambiados.append(x["leccion"])
            logger.warning("Werkboeks: «%s» lleva ahora %s", act.name, x["archivo"])
        for x in p["raras"]:
            act = next((a for _, a in caps[x["cap"]][2] if a.name == x["clase"] and leccion_de((a.content or {}).get("embed_url")) == x["abre"]), None)
            nuevo = enlace_bueno(x["clase"], str((act.content or {}).get("embed_url") or "")) if act else None
            if act and nuevo:
                act.content = {**act.content, "embed_url": nuevo}
                act.update_date = ahora
                flag_modified(act, "content")
                db.add(act)
                logger.warning("Werkboeks: «%s» abre ya su lección (%s)", act.name, x["es_de"])
        # Los que creamos de más: fuera del capítulo (la clase queda sin publicar)
        for x in p["quitar"]:
            ca, act = caps[x["cap"]][2][x["i"]]
            act.published = False
            db.add(act)
            await db.delete(ca)
            logger.warning("Werkboeks: «%s» estaba de más, fuera", act.name)
        creados: list[str] = []
        for k, (cid, _nombre, filas, _clases) in enumerate(caps):
            detras = {x["detras_de"]: x for x in p["crear"] if x["cap"] == k}
            if not detras:
                continue
            # Órdenes seguidos, con un hueco detrás de cada lección que lo estrena
            orden = 0
            for i, (ca, _a) in enumerate(filas):
                if {"cap": k, "i": i} not in p["quitar"]:
                    if ca.order != orden:
                        ca.order = orden
                        ca.update_date = ahora
                        db.add(ca)
                    orden += 1
                x = detras.get(i)
                if not x:
                    continue
                au = f"activity_{uuid4()}"
                act = Activity(
                    name=x["nombre"],
                    activity_type=ActivityTypeEnum.TYPE_DOCUMENT,
                    activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DOCUMENT_PDF,
                    content={"filename": await subir(au, x["archivo"]), "activity_uuid": au},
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
                creados.append(x["leccion"])
                logger.warning("Werkboeks: «%s» creado detrás de «%s»", x["nombre"], filas[i][1].name)
        faltan = p["faltan"]
        if faltan:
            logger.warning("Werkboeks: no están en la formación: %s", ", ".join(faltan))
        for r in p["raras"]:
            logger.warning("Werkboeks: «%s» abre %s y es de %s", r["clase"], r["abre"], r["es_de"])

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
        return {"cambiados": cambiados, "creados": creados, "faltan": faltan, "quitados": len(p["quitar"])}
    except Exception:  # noqa: BLE001
        await db.rollback()
        logger.exception("Werkboeks: no se pudieron poner en la formación")
        return None
