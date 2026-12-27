"""Los Werkboek del módulo 4, al final de cada lección (07/12/2026)."""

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
from src.services.courses import werkboek_m4 as W


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


def _c(nombre, leccion=None, parte="lezen"):
    return {"name": nombre, "embed": f"nawar:het-werk/{leccion}/{parte}" if leccion else None}


def test_nombre_con_el_numero_siguiente():
    assert W.nombre_detras("1.6 Spreken") == "1.7 Werkboek"
    assert W.nombre_detras("2.10 Oefening") == "2.11 Werkboek"
    assert W.nombre_detras("Extra 1.4 Lezen") == "Extra 1.5 Werkboek"
    assert W.nombre_detras("Spreken") == "Werkboek"


def test_va_detras_de_la_ultima_de_su_leccion():
    l1, l2 = "m4-les-1-werk-beroep", "m4-les-2-hebben-zijn"
    clases = [
        _c("1 - Video | Werk & Beroep"),
        _c("1.1 Samenvatting", l1, "resumen"),
        _c("1.2 Flashcards", l1, "flashcards"),
        _c("1.3 Spreken", l1, "spreken"),
        _c("2 - Video | Hebben & Zijn"),
        _c("2.1 Samenvatting", l2, "resumen"),
        _c("2.2 Werkboek"),  # la 2 ya lo tiene
        _c("1.4 Lezen suelta al final", l1, "lezen"),  # una de la 1 colgada al final no cuenta
    ]
    poner, saltadas = W.plan(clases)
    assert poner[0]["leccion"] == l1 and poner[0]["detras_de"] == 3 and poner[0]["nombre"] == "1.4 Werkboek"
    assert all(p["leccion"] != l2 for p in poner)
    assert any(l2 in s and "ya tiene" in s for s in saltadas)
    assert any("m4-les-3" in s and "no está" in s for s in saltadas)


def test_estan_los_pdf_en_el_repo():
    for _, a in W.LECCIONES:
        f = W.CARPETA / a
        assert f.exists() and f.read_bytes()[:5] == b"%PDF-", a


def test_mete_los_werkboek_en_su_sitio_una_vez(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)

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
                           org_id=org.id, course_uuid=W.FORMACION, creation_date="", update_date="")
            db.add(curso)
            await db.flush()
            ch = Chapter(name="MODULE 4 - Het werk", description="", org_id=org.id, course_id=curso.id, chapter_uuid="chapter_4", creation_date="", update_date="")
            db.add(ch)
            await db.flush()
            db.add(CourseChapter(order=0, course_id=curso.id, chapter_id=ch.id, org_id=org.id, creation_date="", update_date=""))
            nombres = []
            for i, (lid, _) in enumerate(W.LECCIONES[:6], 1):
                for k, parte in enumerate(("resumen", "flashcards", "lezen"), 1):
                    nombres.append((f"{i}.{k} {parte}", f"nawar:het-werk/{lid}/{parte}"))
            for o, (n, e) in enumerate(nombres):
                a = Activity(name=n, activity_type=ActivityTypeEnum.TYPE_DYNAMIC, activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DYNAMIC_EMBED,
                             content={"embed_url": e}, published=True, org_id=org.id, course_id=curso.id, activity_uuid=f"activity_{o}",
                             creation_date="", update_date="")
                db.add(a)
                await db.flush()
                db.add(ChapterActivity(order=o, chapter_id=ch.id, activity_id=a.id, course_id=curso.id, org_id=org.id, creation_date="", update_date=""))
            await db.commit()

            assert await W.meter_si_toca(db) == [org.id]
            filas = (await db.execute(
                select(ChapterActivity, Activity).join(Activity, Activity.id == ChapterActivity.activity_id)
                .where(ChapterActivity.chapter_id == ch.id).order_by(ChapterActivity.order)
            )).all()
            orden = [a.name for _, a in filas]
            assert orden[:5] == ["1.1 resumen", "1.2 flashcards", "1.3 lezen", "1.4 Werkboek", "2.1 resumen"]
            assert orden[-1] == "6.4 Werkboek" and orden.count("1.4 Werkboek") == 1
            assert [c.order for c, _ in filas] == list(range(len(filas)))
            wb = [a for _, a in filas if "Werkboek" in a.name]
            assert len(wb) == 6 and all(a.published and a.activity_type == ActivityTypeEnum.TYPE_DOCUMENT for a in wb)
            f = tmp_path / "content/orgs/org_x/courses" / W.FORMACION / "activities" / wb[0].activity_uuid / "documentpdf" / wb[0].content["filename"]
            assert f.exists() and f.read_bytes()[:5] == b"%PDF-"
            # Una sola vez
            assert await W.meter_si_toca(db) == []
            n = len((await db.execute(select(ChapterActivity))).all())
            assert n == len(filas)

            # El logo nuevo: cambia el archivo de los nuestros, una vez, y no toca otros
            otro = Activity(name="1.9 Werkboek", activity_type=ActivityTypeEnum.TYPE_DOCUMENT, activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DOCUMENT_PDF,
                            content={"filename": "documentpdf_mio.pdf"}, published=True, org_id=org.id, course_id=curso.id, activity_uuid="activity_otro",
                            creation_date="", update_date="")
            db.add(otro)
            await db.commit()
            uuid0 = wb[0].activity_uuid
            assert await W.renovar_logo(db) == 6
            assert otro.content["filename"] == "documentpdf_mio.pdf"
            assert wb[0].activity_uuid == uuid0 and wb[0].content["filename"].startswith("documentpdf_werkboek_logo2_m4-")
            assert (f.parent / wb[0].content["filename"]).read_bytes()[:5] == b"%PDF-"
            assert await W.renovar_logo(db) == 0

    asyncio.run(prueba())
