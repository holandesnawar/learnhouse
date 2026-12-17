"""El vídeo de cada lección del módulo Gezondheid, de Bunny, delante de su N.1 (17/12/2026)."""

import asyncio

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
from src.services.courses import videos_gezondheid as V

G5 = "11111111-2222-3333-4444-555555555555"


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


def _guid(n: int) -> str:
    return f"aaaaaaaa-bbbb-cccc-dddd-00000000000{n}"


def test_titulos_de_bunny():
    assert V.leccion_de_titulo("Module 7 - Les 3") == 3
    assert V.leccion_de_titulo("Module 7 _ Les 1.mp4") == 1
    assert V.leccion_de_titulo("M7 L4") == 4
    assert V.leccion_de_titulo("m7l6") == 6
    assert V.leccion_de_titulo("Módulo 7 lección 2") == 2
    assert V.leccion_de_titulo("Gezondheid les 5") == 5
    assert V.leccion_de_titulo("Module 5 - Les 3") is None
    assert V.leccion_de_titulo("M5 L3") is None
    assert V.leccion_de_titulo("Module 7 - Les 8") is None
    assert V.leccion_de_titulo("daily-abc") is None
    # 17/12: los títulos del módulo 6 en Drive (y seguramente en Bunny)
    assert V.leccion_de_titulo("Les 4 M6.mov", 6, "thuis") == 4
    assert V.leccion_de_titulo("M6 Les 1.mov", 6, "thuis") == 1
    assert V.leccion_de_titulo("Module 6 - Les 6 - Uitspraak van 'ng' & 'nk'.mp4", 6, "thuis") == 6
    assert V.leccion_de_titulo("Module 6 - Les 5 - Tegenstellingen", 6, "thuis") == 5
    assert V.leccion_de_titulo("Les 4 M6.mov") is None  # no es del 7
    assert V.leccion_de_titulo("Les 1 M7") == 1
    assert V.leccion_de_titulo("Module 7 - Les 6") == 6
    assert V.leccion_de_titulo("Les 2 M5", 6, "thuis") is None


def test_elegir_el_preparado_y_el_mas_nuevo():
    v = V.elegir([
        {"title": "Module 7 - Les 1", "guid": "a", "status": 4, "dateUploaded": "2026-12-01"},
        {"title": "Module 7 - Les 1", "guid": "b", "status": 4, "dateUploaded": "2026-12-10"},
        {"title": "Module 7 - Les 1 (v2)", "guid": "c", "status": 2, "dateUploaded": "2026-12-15"},
        {"title": "Module 7 - Les 2", "guid": "d", "status": 4},
    ])
    assert v[1]["guid"] == "b" and v[2]["guid"] == "d"


def test_nombre_y_orden():
    assert V.es_video("1 - Video | Woordenschat") == 1
    assert V.es_video("1.1 Samenvatting") is None
    assert V.separador("1 - Video | Woordenschat") == " - Video | "
    clases = [(10, "1.1 Samenvatting"), (11, "1.2 Flashcards"), (20, "2.1 Samenvatting"), (30, "3.1 Samenvatting"), (99, "Werkboek")]
    assert V.ordenar(clases, {1: 1, 3: 3, 7: 7}) == [1, 10, 11, 20, 3, 30, 99, 7]


def test_cuelga_los_videos_en_su_sitio(monkeypatch):
    async def falsos(biblioteca):
        assert biblioteca == "675650"
        return [{"title": f"Module 7 - Les {n}", "guid": _guid(n), "status": 4} for n in range(1, 7)] + [
            {"title": "Module 5 - Les 1", "guid": "zzz", "status": 4}
        ], ""

    monkeypatch.setattr(V, "videos_de_bunny", falsos)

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
            m7 = Chapter(name="MODULE 7 - GEZONDHEID", description="", org_id=org.id, course_id=curso.id, chapter_uuid="chapter_7", creation_date="", update_date="")
            db.add(m5)
            db.add(m7)
            await db.flush()
            for o, ch in enumerate((m5, m7)):
                db.add(CourseChapter(order=o, course_id=curso.id, chapter_id=ch.id, org_id=org.id, creation_date="", update_date=""))
            video = Activity(
                name="1 - Video | Woordenschat", activity_type=ActivityTypeEnum.TYPE_DYNAMIC,
                activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DYNAMIC_PAGE,
                content={"type": "doc", "content": [{"type": "blockBunny", "attrs": {"src": f"https://iframe.mediadelivery.net/embed/675650/{G5}"}}]},
                published=True, org_id=org.id, course_id=curso.id, activity_uuid="activity_v5", creation_date="", update_date="",
            )
            db.add(video)
            await db.flush()
            db.add(ChapterActivity(order=0, chapter_id=m5.id, activity_id=video.id, course_id=curso.id, org_id=org.id, creation_date="", update_date=""))
            a5 = Activity(name="1.1 Samenvatting", activity_type=ActivityTypeEnum.TYPE_DYNAMIC, activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DYNAMIC_EMBED,
                          content={"embed_url": "nawar:vrije-tijd/m5-les-1-hobbys/resumen"}, published=True, org_id=org.id,
                          course_id=curso.id, activity_uuid="activity_51", creation_date="", update_date="")
            db.add(a5)
            await db.flush()
            db.add(ChapterActivity(order=1, chapter_id=m5.id, activity_id=a5.id, course_id=curso.id, org_id=org.id, creation_date="", update_date=""))
            await db.commit()
            assert await G.crear_si_toca(db) == [org.id]

            assert await V.colgar_si_toca(db) == [org.id]
            filas = (await db.execute(
                select(ChapterActivity, Activity).join(Activity, Activity.id == ChapterActivity.activity_id)
                .where(ChapterActivity.chapter_id == m7.id).order_by(ChapterActivity.order)
            )).all()
            nombres = [a.name for _, a in filas]
            assert len(nombres) == 42
            assert nombres[0] == "1 - Video | Het lichaam & klachten"
            assert nombres[1] == "1.1 Samenvatting"
            assert nombres[7] == "2 - Video | Ik heb pijn"
            assert nombres[35] == "6 - Video | Uitspraak s & z"
            assert [c.order for c, _ in filas] == list(range(42))
            primero = filas[0][1]
            assert primero.published and primero.activity_sub_type == ActivitySubTypeEnum.SUBTYPE_DYNAMIC_PAGE
            assert primero.content["content"][0]["attrs"]["src"].endswith(_guid(1))
            # Una sola vez
            assert await V.colgar_si_toca(db) == []
            assert len((await db.execute(select(ChapterActivity).where(ChapterActivity.chapter_id == m7.id))).all()) == 42

    asyncio.run(prueba())


def test_sin_clave_no_pone_la_marca(monkeypatch):
    async def sin(biblioteca):
        return [], "no hay clave"

    monkeypatch.setattr(V, "videos_de_bunny", sin)
    assert V.bunny_de({"uri": f"https://iframe.mediadelivery.net/embed/675650/{G5}", "type": "bunny"}) == ("675650", G5)
