"""El módulo 6, «Thuis & wonen»: capítulo y clases creados solos (17/12/2026)."""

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
from src.services.courses import clases_thuis as T


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


def test_las_lecciones_existen_en_course_data():
    texto = (Path(__file__).resolve().parents[4] / "web/lib/exercises-app/courseData.ts").read_text()
    assert "id: 'thuis-wonen'" in texto
    for lid, partes in T.LECCIONES:
        assert re.search(rf"id: '{lid}',\s*\n\s*moduleId: 'thuis-wonen'", texto), lid
        bloque = texto.split(f"id: '{lid}'", 1)[1].split("moduleId:", 2)[1]
        assert ("type: 'spreken'" in bloque) == ("spreken" in partes), lid


def test_donde_va():
    caps = [{"name": "MODULE 5 - Hobby", "order": 5}, {"name": "MODULE 7 - GEZONDHEID", "order": 6}]
    assert T.donde_va(caps) == 6
    assert T.donde_va([{"name": "MODULE 7", "order": 3}]) == 3
    assert T.donde_va([{"name": "Intro", "order": 0}]) == 1


def test_crea_capitulo_entre_el_5_y_el_7_y_sus_clases():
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
            db.add(OrganizationConfig(org_id=org.id, config={"clases_modulos": ["m6-gezondheid-v1"]}, creation_date="", update_date=""))
            curso = Course(name="Formación", description="", public=False, published=True, open_to_contributors=False,
                           org_id=org.id, course_uuid=T.FORMACION, creation_date="", update_date="")
            db.add(curso)
            await db.flush()
            m5 = Chapter(name="MODULE 5 - HOBBY´s & VRIJE TIJD", description="", org_id=org.id, course_id=curso.id, chapter_uuid="chapter_5", creation_date="", update_date="")
            m7 = Chapter(name="MODULE 7 - GEZONDHEID", description="", org_id=org.id, course_id=curso.id, chapter_uuid="chapter_7", creation_date="", update_date="")
            db.add(m5)
            db.add(m7)
            await db.flush()
            for o, ch in ((5, m5), (6, m7)):
                db.add(CourseChapter(order=o, course_id=curso.id, chapter_id=ch.id, org_id=org.id, creation_date="", update_date=""))
            for o, (n, parte) in enumerate([("1.1 Samenvatting", "resumen"), ("1.2 Flashcards", "flashcards"), ("1.3 Oefeningen", "vocabulary"),
                                            ("1.4 Lezen", "lezen"), ("1.5 Luisteren", "luisteren"), ("1.6 Spreken", "spreken")]):
                a = Activity(name=n, activity_type=ActivityTypeEnum.TYPE_DYNAMIC, activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DYNAMIC_EMBED,
                             content={"embed_url": f"nawar:vrije-tijd/m5-les-1-hobbys/{parte}"}, published=True, org_id=org.id,
                             course_id=curso.id, activity_uuid=f"activity_{o}", creation_date="", update_date="")
                db.add(a)
                await db.flush()
                db.add(ChapterActivity(order=o, chapter_id=m5.id, activity_id=a.id, course_id=curso.id, org_id=org.id, creation_date="", update_date=""))
            await db.commit()

            assert await T.crear_si_toca(db) == [org.id]
            ordenes = (await db.execute(
                select(CourseChapter, Chapter).join(Chapter, Chapter.id == CourseChapter.chapter_id).order_by(CourseChapter.order)
            )).all()
            assert [ch.name for _, ch in ordenes] == ["MODULE 5 - HOBBY´s & VRIJE TIJD", T.NOMBRE_CAPITULO, "MODULE 7 - GEZONDHEID"]
            assert [cc.order for cc, _ in ordenes] == [5, 6, 7]
            m6 = ordenes[1][1]
            filas = (await db.execute(
                select(ChapterActivity, Activity).join(Activity, Activity.id == ChapterActivity.activity_id)
                .where(ChapterActivity.chapter_id == m6.id).order_by(ChapterActivity.order)
            )).all()
            nombres = [a.name for _, a in filas]
            total = sum(len(p) for _, p in T.LECCIONES)
            assert len(nombres) == total
            assert nombres[:2] == ["1.1 Samenvatting", "1.2 Flashcards"]
            assert all(a.published and a.content["embed_url"].startswith("nawar:thuis-wonen/") for _, a in filas)
            # Una sola vez
            assert await T.crear_si_toca(db) == []
            assert len((await db.execute(select(Chapter))).all()) == 3

    asyncio.run(prueba())
