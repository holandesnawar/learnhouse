"""La presentación de cada lección grabada, en su vídeo (17/12/2026)."""

import asyncio

from sqlalchemy.orm.attributes import flag_modified
from pathlib import Path

from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.ext.compiler import compiles
from sqlmodel import SQLModel, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.courses.activities import Activity, ActivitySubTypeEnum, ActivityTypeEnum
from src.db.courses.chapter_activities import ChapterActivity
from src.db.courses.chapters import Chapter
from src.db.courses.course_chapters import CourseChapter
from src.db.courses.courses import Course
from src.db.organization_config import OrganizationConfig
from src.db.organizations import Organization
from src.services.courses import clases_gezondheid as G
from src.services.courses import presentaciones_leccion as P

M5_PDF = "https://docs.holandesnawar.com/presentaciones/m5-les-1.pdf"


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


def test_nombres():
    assert P.modulo_del_capitulo("MODULE 6 - THUIS & WONEN") == 6
    assert P.modulo_del_capitulo("Módulo 10 - Dagelijks leven") == 10
    assert P.modulo_del_capitulo("Introducción") is None
    assert P.es_nuestro("https://app.x/content/orgs/org_1/presentaciones/m6-les-1.pdf?v=1")
    assert not P.es_nuestro(M5_PDF)


def test_contenido_nuevo():
    modelo = {"pdf_url": M5_PDF, "description": "Lección 1 del módulo 5", "tasks": ["Mira el vídeo"]}
    copiado = {"x": 1, "pdf_url": M5_PDF, "description": "Lección 1 del módulo 5", "tasks": ["Mira el vídeo"]}
    nuevo = P.contenido_nuevo(copiado, "https://e/content/orgs/o/presentaciones/m7-les-1.pdf?v=a", modelo, True)
    assert nuevo == {"x": 1, "pdf_url": "https://e/content/orgs/o/presentaciones/m7-les-1.pdf?v=a", "description": "", "tasks": []}
    # Sin PDF nuestro: el del módulo 5 se quita, no se deja el equivocado
    assert P.contenido_nuevo(copiado, "", modelo, True)["pdf_url"] == ""
    # Un enlace puesto a mano no se pisa
    a_mano = {"pdf_url": "https://docs.holandesnawar.com/presentaciones/buena.pdf"}
    assert P.contenido_nuevo(a_mano, "https://e/content/orgs/o/presentaciones/m7-les-1.pdf?v=a", modelo, True) is None
    # El del módulo 5 en su propio módulo (no copiado) se queda sin PDF nuestro
    assert P.contenido_nuevo(dict(copiado), "", modelo, False) is None
    # Ya al día
    puesto = {"pdf_url": "https://e/content/orgs/o/presentaciones/m7-les-1.pdf?v=a"}
    assert P.contenido_nuevo(puesto, "https://e/content/orgs/o/presentaciones/m7-les-1.pdf?v=a", modelo, True) is None
    # Un PDF cambiado (otra huella) cambia el enlace
    assert P.contenido_nuevo(puesto, "https://e/content/orgs/o/presentaciones/m7-les-1.pdf?v=b", modelo, True)["pdf_url"].endswith("v=b")


def test_cuelga_en_el_video(tmp_path, monkeypatch):
    carpeta = tmp_path / "pdfs"
    carpeta.mkdir()
    (carpeta / "m7-les-1.pdf").write_bytes(b"%PDF-1.4 hola")
    (carpeta / "m5-les-1.pdf").write_bytes(b"%PDF-1.4 cinco")
    (carpeta / "notas.txt").write_text("no")
    monkeypatch.setattr(P, "CARPETA", carpeta)
    monkeypatch.chdir(tmp_path)
    subidos = []

    async def subir(**kw):
        subidos.append(kw["file_and_format"])
        destino = Path(f"content/orgs/{kw['uuid']}/{kw['directory']}")
        destino.mkdir(parents=True, exist_ok=True)
        (destino / kw["file_and_format"]).write_bytes(kw["file_binary"])

    import src.services.utils.upload_content as U
    monkeypatch.setattr(U, "upload_content", subir)

    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        tablas = [t.__table__ for t in (Organization, OrganizationConfig, Course, Chapter, CourseChapter, Activity, ChapterActivity)]
        async with engine.begin() as conn:
            await conn.run_sync(lambda c: SQLModel.metadata.create_all(c, tables=tablas))
        fab = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
        async with fab() as db:
            org = Organization(name="Nawar", slug="n", email="a@b.c", org_uuid="org_x", creation_date="", update_date="")
            db.add(org)
            await db.flush()
            db.add(OrganizationConfig(org_id=org.id, config={}, creation_date="", update_date=""))
            curso = Course(name="Formación", description="", public=False, published=True, open_to_contributors=False,
                           org_id=org.id, course_uuid=G.FORMACION, creation_date="", update_date="")
            db.add(curso)
            await db.flush()
            m5 = Chapter(name="MODULE 5 - Hobby's", description="", org_id=org.id, course_id=curso.id, chapter_uuid="c5", creation_date="", update_date="")
            m7 = Chapter(name="MODULE 7 - GEZONDHEID", description="", org_id=org.id, course_id=curso.id, chapter_uuid="c7", creation_date="", update_date="")
            db.add(m5)
            db.add(m7)
            await db.flush()
            for o, ch in enumerate((m5, m7)):
                db.add(CourseChapter(order=o, course_id=curso.id, chapter_id=ch.id, org_id=org.id, creation_date="", update_date=""))
            base = {"type": "doc", "content": [], "pdf_url": M5_PDF, "description": "Del módulo 5", "tasks": ["Tarea 5"]}

            def clase(nombre, contenido, cap, orden, uuid):
                a = Activity(name=nombre, activity_type=ActivityTypeEnum.TYPE_DYNAMIC,
                             activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DYNAMIC_PAGE, content=contenido, published=True,
                             org_id=org.id, course_id=curso.id, activity_uuid=uuid, creation_date="", update_date="")
                return a, cap, orden

            filas = [
                clase("1 - Video | Woordenschat", dict(base), m5, 0, "a1"),
                clase("1.1 Samenvatting", {"embed_url": "nawar:vrije-tijd/m5-les-1-hobbys/resumen"}, m5, 1, "a2"),
                clase("1 - Video | Het lichaam", dict(base), m7, 0, "a3"),
                clase("2 - Video | Ik heb pijn", dict(base), m7, 1, "a4"),
            ]
            for a, cap, orden in filas:
                db.add(a)
                await db.flush()
                db.add(ChapterActivity(order=orden, chapter_id=cap.id, activity_id=a.id, course_id=curso.id, org_id=org.id, creation_date="", update_date=""))
            await db.commit()

            assert await P.colgar_si_toca(db) == [org.id]
            todas = {a.activity_uuid: a.content for a in (await db.execute(select(Activity))).scalars().all()}
            assert "/content/orgs/org_x/presentaciones/m7-les-1.pdf?v=" in todas["a3"]["pdf_url"]
            assert todas["a3"]["description"] == "" and todas["a3"]["tasks"] == []
            assert todas["a4"]["pdf_url"] == ""  # la del 5 fuera, aún sin la suya
            # La primera vez, el PDF nuestro gana al enlace puesto a mano
            assert "/presentaciones/m5-les-1.pdf?v=" in todas["a1"]["pdf_url"]
            assert todas["a1"]["description"] == "Del módulo 5"  # lo suyo no se toca
            assert sorted(subidos) == ["m5-les-1.pdf", "m7-les-1.pdf"]
            conf = (await db.execute(select(OrganizationConfig))).scalars().first()
            assert conf.config["presentaciones_tomadas"] == ["m5-les-1", "m7-les-1"]
            # Otra vez: nada que hacer
            assert await P.colgar_si_toca(db) == []
            assert len(subidos) == 2
            # Después, un enlace cambiado a mano se respeta
            a1 = (await db.execute(select(Activity).where(Activity.activity_uuid == "a1"))).scalars().first()
            a1.content = {**a1.content, "pdf_url": "https://docs.holandesnawar.com/otra.pdf"}
            flag_modified(a1, "content")
            db.add(a1)
            await db.commit()
            assert await P.colgar_si_toca(db) == []
            a1 = (await db.execute(select(Activity).where(Activity.activity_uuid == "a1"))).scalars().first()
            assert a1.content["pdf_url"] == "https://docs.holandesnawar.com/otra.pdf"

    asyncio.run(prueba())
