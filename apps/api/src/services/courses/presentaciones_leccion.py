"""
La presentación de cada lección grabada, colgada sola en su vídeo (17/12/2026).

El usuario: «para las lecciones grabadas te falta el botón de ver la
presentación… coge las presentaciones finales… así al hacer clic pueden verla
como PDF… antes lo hacía yo manualmente». El botón es el «Ver la presentación
(PDF)» de debajo del vídeo (`LessonExtras.tsx`), que abre `content.pdf_url` de
la clase «N - Video | …».

- **Los PDF viven en este repositorio**, en `presentaciones_leccion/`, con el
  nombre `m<módulo>-les-<lección>.pdf` (el módulo como lo numera la escuela:
  «MODULE 6 - THUIS & WONEN» es el 6). Al arrancar se copian al volumen
  (`content/orgs/<org_uuid>/presentaciones/`, que /content sirve a todos, como
  las fotos de las novedades) y la clase del vídeo de esa lección recibe el
  enlace. Cloudflare no se usa: desde la sesión no se puede escribir allí.
- **Se mira en cada arranque, sin marca**: así un PDF que llega después entra
  en el siguiente despliegue, y uno cambiado (otro contenido) cambia el enlace
  (lleva `?v=` con su huella, para que nadie vea el viejo de caché).
- **La primera vez que llega el PDF de una lección, gana a lo que hubiera**
  (18/12/2026: el usuario mandó las presentaciones finales de los módulos 5, 6
  y 7 para sustituir los enlaces que ponía a mano). Se apunta en org_config
  `presentaciones_tomadas` (lista de «m5-les-1»…). Después, un enlace puesto a
  mano se respeta: solo se cambia si está vacío, si es uno nuestro, o si es el
  que se copió del vídeo del módulo 5.
- **Arregla lo que copió `videos_gezondheid.py`**: las clases de vídeo de los
  módulos 6 y 7 se hicieron copiando la del módulo 5, con su presentación, su
  descripción y sus tareas. En esos dos módulos, lo que sea igual a lo del
  modelo se vacía (el PDF, solo si no hay uno nuestro para ponerle).
- Nunca rompe el arranque; el registro de Railway dice «Presentaciones: …».
"""

from __future__ import annotations

import hashlib
import logging
import re
import unicodedata
from pathlib import Path
from typing import Any, Optional

from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.services.courses.clases_gezondheid import FORMACION, MODULO_MODELO, nativa
from src.services.courses.videos_gezondheid import MODULOS as MODULOS_COPIADOS, es_video

logger = logging.getLogger(__name__)

CARPETA = Path(__file__).parent / "presentaciones_leccion"
DIRECTORIO = "presentaciones"
MARCA_TOMADAS = "presentaciones_tomadas"


def _norm(t: str) -> str:
    t = unicodedata.normalize("NFKD", t or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", t).strip()


def archivos(carpeta: Optional[Path] = None) -> dict[tuple[int, int], Path]:
    """{(módulo, lección): ruta} de los PDF de la carpeta. Pura salvo leer la carpeta."""
    carpeta = carpeta or CARPETA
    salen: dict[tuple[int, int], Path] = {}
    if not carpeta.is_dir():
        return salen
    for p in sorted(carpeta.iterdir()):
        m = re.fullmatch(r"m(\d{1,2})-les-(\d{1,2})\.pdf", p.name.lower())
        if m and p.stat().st_size > 0:
            salen[(int(m.group(1)), int(m.group(2)))] = p
    return salen


def modulo_del_capitulo(nombre: str) -> Optional[int]:
    """«MODULE 6 - THUIS & WONEN» → 6. Pura."""
    m = re.match(r"^\s*(?:module|modulo|mod)\s*(\d{1,2})\b", _norm(nombre))
    return int(m.group(1)) if m else None


def es_nuestro(url: str) -> bool:
    return f"/{DIRECTORIO}/m" in (url or "") and "/content/orgs/" in (url or "")


def huella(ruta: Path) -> str:
    return hashlib.sha1(ruta.read_bytes()).hexdigest()[:10]


def contenido_nuevo(
    contenido: Any,
    url_nuestra: str,
    modelo: dict,
    copiado: bool,
    forzar: bool = False,
) -> Optional[dict]:
    """El contenido de la clase del vídeo con su presentación puesta y lo
    copiado del módulo 5 quitado, o None si no cambia nada. Pura.

    `url_nuestra`: el enlace de nuestro PDF ("" si no hay PDF para esa lección).
    `modelo`: {pdf_url, description, tasks} del vídeo del módulo 5.
    `copiado`: la clase es de un módulo hecho copiando el del 5 (el 6 y el 7).
    `forzar`: es la primera vez que llega el PDF de esta lección: gana siempre.
    """
    if not isinstance(contenido, dict):
        return None
    nuevo = dict(contenido)
    actual = str(nuevo.get("pdf_url") or "").strip()
    del_modelo = copiado and bool(modelo.get("pdf_url")) and actual == str(modelo.get("pdf_url") or "").strip()
    if url_nuestra:
        if actual != url_nuestra and (forzar or not actual or es_nuestro(actual) or del_modelo):
            nuevo["pdf_url"] = url_nuestra
    elif copiado and del_modelo:
        nuevo["pdf_url"] = ""
    if copiado:
        if modelo.get("description") and str(nuevo.get("description") or "").strip() == str(modelo["description"]).strip():
            nuevo["description"] = ""
        if modelo.get("tasks") and nuevo.get("tasks") == modelo["tasks"]:
            nuevo["tasks"] = []
    return nuevo if nuevo != contenido else None


async def colgar_si_toca(db: AsyncSession) -> list[int]:
    """Pone la presentación de cada lección en su vídeo. Devuelve los org_id tocados."""
    from src.db.courses.activities import Activity
    from src.db.courses.chapter_activities import ChapterActivity
    from src.db.courses.chapters import Chapter
    from src.db.courses.course_chapters import CourseChapter
    from src.db.courses.courses import Course
    from src.db.organization_config import OrganizationConfig
    from src.db.organizations import Organization
    from src.services.users.emails import _school_url
    from src.services.utils.upload_content import upload_content

    pdfs = archivos()
    copiados = {int(m["num"]) for m in MODULOS_COPIADOS}

    curso = (
        await db.execute(select(Course).where(Course.course_uuid.in_([FORMACION, FORMACION.removeprefix("course_")])))  # type: ignore[attr-defined]
    ).scalars().first()
    if curso is None:
        return []
    try:
        org = (await db.execute(select(Organization).where(Organization.id == curso.org_id))).scalars().first()
        if org is None:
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
                    select(Activity)
                    .join(ChapterActivity, ChapterActivity.activity_id == Activity.id)
                    .where(ChapterActivity.chapter_id == cap.id)
                    .order_by(ChapterActivity.order, ChapterActivity.id)  # type: ignore
                )
            ).scalars().all()

        # El vídeo modelo del módulo 5 (el que se copió para el 6 y el 7).
        modelo: dict = {}
        for cap in caps:
            filas = filas_de[cap.id]  # type: ignore[index]
            if not any((nativa((a.content or {}).get("embed_url") if isinstance(a.content, dict) else None) or ("",))[0] == MODULO_MODELO for a in filas):
                continue
            for a in filas:
                if es_video(a.name) and isinstance(a.content, dict):
                    modelo = {k: a.content.get(k) for k in ("pdf_url", "description", "tasks")}
                    break
            break

        fila_conf = (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org.id))).scalars().first()
        conf = fila_conf.config if fila_conf is not None and isinstance(fila_conf.config, dict) else {}
        tomadas = set(conf.get(MARCA_TOMADAS) or [])
        nuevas_tomadas: list[str] = []

        base = f"{_school_url().rstrip('/')}/content/orgs/{org.org_uuid}/{DIRECTORIO}"
        puestas: list[str] = []
        limpias = 0
        subidos: set[tuple[int, int]] = set()
        for cap in caps:
            num = modulo_del_capitulo(cap.name or "")
            if num is None:
                continue
            for a in filas_de[cap.id]:  # type: ignore[index]
                n = es_video(a.name)
                if not n:
                    continue
                ruta = pdfs.get((num, n))
                url = f"{base}/{ruta.name}?v={huella(ruta)}" if ruta else ""
                if ruta and (num, n) not in subidos and not Path(f"content/orgs/{org.org_uuid}/{DIRECTORIO}/{ruta.name}").exists():
                    # El enlace puede estar ya puesto y el archivo no (un
                    # volumen nuevo): se vuelve a copiar.
                    await upload_content(
                        directory=DIRECTORIO,
                        type_of_dir="orgs",
                        uuid=org.org_uuid,
                        file_binary=ruta.read_bytes(),
                        file_and_format=ruta.name,
                        allowed_formats=None,
                    )
                    subidos.add((num, n))
                forzar = bool(ruta) and ruta.stem not in tomadas and fila_conf is not None
                if forzar:
                    nuevas_tomadas.append(ruta.stem)  # type: ignore[union-attr]
                nuevo = contenido_nuevo(a.content, url, modelo, num in copiados, forzar)
                if nuevo is None:
                    continue
                if ruta and nuevo.get("pdf_url") == url and (num, n) not in subidos:
                    await upload_content(
                        directory=DIRECTORIO,
                        type_of_dir="orgs",
                        uuid=org.org_uuid,
                        file_binary=ruta.read_bytes(),
                        file_and_format=ruta.name,
                        allowed_formats=None,
                    )
                    subidos.add((num, n))
                if nuevo.get("pdf_url") == url and url:
                    puestas.append(f"M{num} L{n}")
                else:
                    limpias += 1
                a.content = nuevo
                flag_modified(a, "content")
                db.add(a)
        if nuevas_tomadas and fila_conf is not None:
            fila_conf.config = {**conf, MARCA_TOMADAS: sorted(tomadas | set(nuevas_tomadas))}
            flag_modified(fila_conf, "config")
            db.add(fila_conf)
        if puestas or limpias or nuevas_tomadas:
            await db.commit()
            logger.warning(
                "Presentaciones: puestas %s; %d vídeos limpiados de lo copiado del módulo 5",
                ", ".join(puestas) or "ninguna", limpias,
            )
            return [org.id]  # type: ignore[list-item]
        faltan = [f"M{m} L{l}" for (m, l) in sorted(pdfs)]
        if not pdfs:
            logger.warning("Presentaciones: aún no hay ningún PDF en %s", CARPETA.name)
        else:
            logger.info("Presentaciones: todo al día (%s)", ", ".join(faltan))
        return []
    except Exception:  # noqa: BLE001
        await db.rollback()
        logger.exception("Presentaciones: no se pudieron colgar")
        return []
