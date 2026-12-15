"""Las clases del módulo Gezondheid, creadas solas en su capítulo (15/12/2026)."""

import asyncio
import re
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


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


def test_las_lecciones_existen_en_course_data():
    texto = (Path(__file__).resolve().parents[4] / "web/lib/exercises-app/courseData.ts").read_text()
    assert "id: 'gezondheid'" in texto
    for lid in G.LECCIONES:
        assert re.search(rf"id: '{lid}',\s*\n\s*moduleId: 'gezondheid'", texto), lid


def test_nombres_copiados_del_modulo_5():
    modelo = [
        {"name": "1 - Video | Hobby's", "embed": "https://iframe.mediadelivery.net/embed/1/x"},
        {"name": "1.1 Samenvatting", "embed": "nawar:vrije-tijd/m5-les-1-hobbys/resumen"},
        {"name": "1.2 Flashcards", "embed": "nawar:vrije-tijd/m5-les-1-hobbys/flashcards"},
        {"name": "1.3 Oefeningen", "embed": "nawar:vrije-tijd/m5-les-1-hobbys/vocabulary"},
        {"name": "1.4 Lezen", "embed": "nawar:vrije-tijd/m5-les-1-hobbys/lezen"},
        {"name": "1.5 Luisteren", "embed": "nawar:vrije-tijd/m5-les-1-hobbys/luisteren"},
        {"name": "1.6 Werkboek", "embed": None},
        {"name": "2.1 Samenvatting", "embed": "nawar:vrije-tijd/m5-les-2-meervoud/resumen"},
    ]
    partes = G.partes_del_modelo(modelo)
    assert partes[:5] == [("resumen", "Samenvatting"), ("flashcards", "Flashcards"), ("vocabulary", "Oefeningen"), ("lezen", "Lezen"), ("luisteren", "Luisteren")]
    assert partes[5] == ("spreken", "Spreken")  # falta en el modelo: el de siempre
    nuevas = G.plan(partes, set())
    assert len(nuevas) == 36
    assert nuevas[0] == {"leccion": "m6-les-1-lichaam", "name": "1.1 Samenvatting", "embed": "nawar:gezondheid/m6-les-1-lichaam/resumen"}
    assert nuevas[-1]["name"] == "6.6 Spreken"
    assert len(G.plan(partes, {"m6-les-1-lichaam"})) == 30


def test_capitulo_destino():
    caps = [{"id": 1, "name": "MODULE 6 - Thuis & wonen", "n_clases": 0}, {"id": 2, "name": "MODULE 7 - Gezondheid", "n_clases": 0}]
    assert G.capitulo_destino(caps)["id"] == 2
    assert G.capitulo_destino([{"id": 3, "name": "Módulo 6", "n_clases": 0}])["id"] == 3
    assert G.capitulo_destino([{"id": 3, "name": "Módulo 6", "n_clases": 4}]) is None
    assert G.capitulo_destino([{"id": 4, "name": "MODULE 5"}]) is None


def test_crea_las_clases_una_vez():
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
            m5 = Chapter(name="MODULE 5 - Hobby's", description="", org_id=org.id, course_id=curso.id, chapter_uuid="chapter_5", creation_date="", update_date="")
            m6 = Chapter(name="MODULE 6 - Gezondheid", description="", org_id=org.id, course_id=curso.id, chapter_uuid="chapter_6", creation_date="", update_date="")
            db.add(m5)
            db.add(m6)
            await db.flush()
            for o, ch in enumerate((m5, m6)):
                db.add(CourseChapter(order=o, course_id=curso.id, chapter_id=ch.id, org_id=org.id, creation_date="", update_date=""))
            for o, (n, parte) in enumerate([("1.1 Samenvatting", "resumen"), ("1.2 Woordenschat", "flashcards"), ("1.3 Spreken", "spreken")]):
                a = Activity(name=n, activity_type=ActivityTypeEnum.TYPE_DYNAMIC, activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DYNAMIC_EMBED,
                             content={"embed_url": f"nawar:vrije-tijd/m5-les-1-hobbys/{parte}"}, published=True, org_id=org.id,
                             course_id=curso.id, activity_uuid=f"activity_{o}", creation_date="", update_date="")
                db.add(a)
                await db.flush()
                db.add(ChapterActivity(order=o, chapter_id=m5.id, activity_id=a.id, course_id=curso.id, org_id=org.id, creation_date="", update_date=""))
            await db.commit()

            assert await G.crear_si_toca(db) == [org.id]
            filas = (await db.execute(
                select(ChapterActivity, Activity).join(Activity, Activity.id == ChapterActivity.activity_id)
                .where(ChapterActivity.chapter_id == m6.id).order_by(ChapterActivity.order)
            )).all()
            nombres = [a.name for _, a in filas]
            assert nombres[:3] == ["1.1 Samenvatting", "1.2 Woordenschat", "1.3 Spreken"]
            assert len(nombres) == 36 and nombres[-1] == "6.6 Luisteren"
            assert all(a.published and a.content["embed_url"].startswith("nawar:gezondheid/") for _, a in filas)
            assert [c.order for c, _ in filas] == list(range(36))
            # Una sola vez
            assert await G.crear_si_toca(db) == []
            assert len((await db.execute(select(ChapterActivity).where(ChapterActivity.chapter_id == m6.id))).all()) == 36

    asyncio.run(prueba())
