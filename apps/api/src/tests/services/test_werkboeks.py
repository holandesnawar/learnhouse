"""Los cuadernos (Werkboek) de cada lección, puestos al arrancar (27/12/2026)."""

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
from src.services.courses import werkboeks as W


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


L1, L2, EX = "les-1-voorstellen", "les-2-voornaamwoorden", "extra-kleuren"


def _c(nombre, leccion=None, parte="lezen", pdf=False):
    return {"name": nombre, "embed": f"nawar:over-jou/{leccion}/{parte}" if leccion else None, "pdf": pdf}


def test_nombre_con_el_numero_siguiente():
    assert W.nombre_detras("5.6 Spreken") == "5.7 Werkboek"
    assert W.nombre_detras("Extra 1.4 Lezen") == "Extra 1.5 Werkboek"
    assert W.nombre_detras("Extra 1 | Kleuren", "Kleuren") == "Werkboek | Kleuren"


def test_cambia_el_que_hay_y_crea_el_que_falta():
    p = W.plan([[
        _c("1 - Video | Jezelf voorstellen"),
        _c("1.1 Samenvatting", L1),
        _c("1.2 Luisteren", L1),
        _c("1.3 Werkboek", pdf=True),
        _c("2 - Video | Pers. Voornaamwoorden"),
        _c("2.1 Samenvatting", L2),
        _c("Extra 1 | Kleuren", EX),
        _c("Presentación del módulo", pdf=True),  # un PDF que no es cuaderno
    ]])
    assert [(x["leccion"], x["i"]) for x in p["cambiar"]] == [(L1, 3)]
    assert [(x["leccion"], x["detras_de"], x["nombre"]) for x in p["crear"]] == [
        (L2, 5, "2.2 Werkboek"),
        (EX, 6, "Werkboek | Kleuren"),
    ]
    assert "m5-les-1-hobbys" in p["faltan"] and p["quitar"] == [] == p["raras"]


def test_una_parte_mal_enlazada_no_descoloca_el_cuaderno():
    """Lo que pasó en el módulo 3: una parte de la 2 abre la lección 3."""
    l3 = "les-3-werkwoorden"
    cap = [
        _c("2.1 Samenvatting", L2),
        _c("2.2 Flashcards", l3),
        {**_c("2.3 Werkboek", pdf=True), "nuestro": True},  # el que se creó de más
        _c("2.3 Oefening", L2),
        _c("2.6 Werkboek", pdf=True),
        _c("3 - Video | De werkwoorden"),
        _c("3.1 Samenvatting", l3),
        _c("3.2 Oefening", l3),
        _c("3.3 Werkboek", pdf=True),
    ]
    p = W.plan([cap])
    assert [(x["leccion"], x["i"]) for x in p["cambiar"]] == [(L2, 4), (l3, 8)]
    assert p["quitar"] == [{"cap": 0, "i": 2}] and p["crear"] == []
    assert p["raras"] == [{"cap": 0, "clase": "2.2 Flashcards", "abre": l3, "es_de": L2}]


def test_uno_nuestro_a_mitad_se_rehace_al_final():
    p = W.plan([[
        _c("2.1 Samenvatting", L2),
        {**_c("2.2 Werkboek", pdf=True), "nuestro": True},
        _c("2.2 Flashcards", "les-3-werkwoorden"),
        _c("2.3 Oefening", L2),
        _c("2.4 Lezen", L2),
    ]])
    assert p["quitar"] == [{"cap": 0, "i": 1}] and not [x for x in p["cambiar"] if x["leccion"] == L2]
    assert [(x["leccion"], x["detras_de"], x["nombre"]) for x in p["crear"]] == [(L2, 4, "2.5 Werkboek")]


def test_enlaces_de_las_dos_partes_mal_puestas():
    assert W.enlace_bueno("2.2 Flashcards", "nawar:boodschappen/m3-les-3-grammatica/flashcards") == "nawar:boodschappen/m3-les-2-grammatica/flashcards"
    assert W.enlace_bueno("5.2 Flashcards", "nawar:vrije-tijd/m5-les-2-meervoud/flashcards") == "nawar:vrije-tijd/m5-les-5-vergelijken/flashcards"
    assert W.enlace_bueno("3.2 Flashcards", "nawar:boodschappen/m3-les-3-grammatica/flashcards") is None
    assert W.enlace_bueno("2.2 Flashcards", "nawar:vrije-tijd/m5-les-2-meervoud/flashcards") is None


def test_un_extra_metido_en_medio():
    p = W.plan([[
        _c("1.1 Samenvatting", L1),
        _c("Kleuren", EX),
        _c("1.2 Werkboek", pdf=True),
        _c("2.1 Samenvatting", L2),
        _c("2.2 Cuaderno de repaso", pdf=True),
    ]])
    assert [(x["leccion"], x["i"]) for x in p["cambiar"]] == [(L1, 2), (L2, 4)]
    assert [(x["leccion"], x["detras_de"]) for x in p["crear"]] == [(EX, 1)]


def test_el_extra_que_ya_lo_tiene_se_queda_igual():
    p = W.plan([[_c("Kleuren", EX), {**_c("Werkboek | Kleuren", pdf=True), "nuestro": True}]])
    assert [(x["leccion"], x["i"]) for x in p["cambiar"]] == [(EX, 1)] and not p["crear"] and not p["quitar"]


def test_estan_los_pdf_y_no_sobra_ninguno():
    archivos = [a for _, a, _ in W.LECCIONES]
    assert len(set(archivos)) == len(archivos) == len({lid for lid, _, _ in W.LECCIONES}) == 34
    assert {f.name for f in W.CARPETA.glob("*.pdf")} == set(archivos)
    for a in archivos:
        assert (W.CARPETA / a).read_bytes()[:5] == b"%PDF-", a


def test_los_pone_una_vez_y_conserva_la_clase(tmp_path, monkeypatch):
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
            cfg = OrganizationConfig(org_id=org.id, config={"werkboeks_subidos": ["m4-v1", "m4-logo-v1"]}, creation_date="", update_date="")
            db.add(cfg)
            curso = Course(name="Formación", description="", public=False, published=True, open_to_contributors=False,
                           org_id=org.id, course_uuid=W.FORMACION, creation_date="", update_date="")
            db.add(curso)
            await db.flush()

            async def capitulo(n, modulo, lecciones, con_cuaderno):
                ch = Chapter(name=f"MODULE {n}", description="", org_id=org.id, course_id=curso.id, chapter_uuid=f"chapter_{n}", creation_date="", update_date="")
                db.add(ch)
                await db.flush()
                db.add(CourseChapter(order=n, course_id=curso.id, chapter_id=ch.id, org_id=org.id, creation_date="", update_date=""))
                o = 0
                for i, lid in enumerate(lecciones, 1):
                    partes = [(f"{i}.{k} {p}", f"nawar:{modulo}/{lid}/{p}") for k, p in enumerate(("resumen", "lezen"), 1)]
                    if con_cuaderno:
                        partes.append((f"{i}.3 Werkboek", None))
                    for nombre, e in partes:
                        a = Activity(
                            name=nombre,
                            activity_type=ActivityTypeEnum.TYPE_DYNAMIC if e else ActivityTypeEnum.TYPE_DOCUMENT,
                            activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DYNAMIC_EMBED if e else ActivitySubTypeEnum.SUBTYPE_DOCUMENT_PDF,
                            content={"embed_url": e} if e else {"filename": "documentpdf_viejo.pdf"},
                            published=True, org_id=org.id, course_id=curso.id, activity_uuid=f"activity_{n}_{o}", creation_date="", update_date="")
                        db.add(a)
                        await db.flush()
                        db.add(ChapterActivity(order=o, chapter_id=ch.id, activity_id=a.id, course_id=curso.id, org_id=org.id, creation_date="", update_date=""))
                        o += 1
                return ch.id

            m1 = [lid for lid, a, _ in W.LECCIONES if a.startswith("m1-") and "extra" not in a]
            m5 = [lid for lid, a, _ in W.LECCIONES if a.startswith("m5-")]
            c1 = await capitulo(1, "over-jou", m1, True)
            c5 = await capitulo(5, "vrije-tijd", m5, False)
            await db.commit()

            async def lista(cid):
                return (await db.execute(
                    select(ChapterActivity, Activity).join(Activity, Activity.id == ChapterActivity.activity_id)
                    .where(ChapterActivity.chapter_id == cid).order_by(ChapterActivity.order)
                )).all()

            antes = [(a.name, a.activity_uuid) for _, a in await lista(c1)]
            r = await W.poner_si_toca(db)
            assert r["cambiados"] == m1 and r["creados"] == m5 and len(r["faltan"]) == 34 - 12

            # Módulo 1: las mismas clases, con otro archivo
            f1 = await lista(c1)
            assert [(a.name, a.activity_uuid) for _, a in f1] == antes
            wb = [a for _, a in f1 if "Werkboek" in a.name]
            base = tmp_path / "content/orgs/org_x/courses" / W.FORMACION / "activities"
            for i, a in enumerate(wb, 1):
                assert a.content["filename"] == f"{W._NUESTRO}m1-{i}.pdf"
                assert (base / a.activity_uuid / "documentpdf" / a.content["filename"]).read_bytes() == (W.CARPETA / f"m1-{i}.pdf").read_bytes()

            # Módulo 5: uno nuevo al final de cada lección
            f5 = await lista(c5)
            assert [a.name for _, a in f5][:4] == ["1.1 resumen", "1.2 lezen", "1.3 Werkboek", "2.1 resumen"]
            assert [c.order for c, _ in f5] == list(range(18))
            nuevos = [a for _, a in f5 if "Werkboek" in a.name]
            assert len(nuevos) == 6 and all(a.published and a.activity_type == ActivityTypeEnum.TYPE_DOCUMENT for a in nuevos)

            # El detalle que se mira desde fuera
            d = await W.detalle(db, curso.id)
            assert [x["pdf"] for x in d["puestos"]] == [f"m1-{i}" for i in range(1, 7)] + [f"m5-{i}" for i in range(1, 7)] and not d["raras"]

            # La segunda vuelta quita el que se creó de más y deja lo demás como está
            mal = Activity(name="1.2 Werkboek", activity_type=ActivityTypeEnum.TYPE_DOCUMENT, activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DOCUMENT_PDF,
                           content={"filename": W._NUESTRO + "m1-2.pdf"}, published=True, org_id=org.id, course_id=curso.id,
                           activity_uuid="activity_mal", creation_date="x", update_date="x")
            db.add(mal)
            await db.flush()
            db.add(ChapterActivity(order=0, chapter_id=c1, activity_id=mal.id, course_id=curso.id, org_id=org.id, creation_date="", update_date=""))
            cfg.config = {**cfg.config, "werkboeks_subidos": ["m4-v1", "m4-logo-v1"]}
            db.add(cfg)
            await db.commit()
            r = await W.poner_si_toca(db)
            assert r["quitados"] == 1 and r["cambiados"] == [] == r["creados"]
            assert [(a.name, a.activity_uuid) for _, a in await lista(c1)] == antes and mal.published is False

            # El módulo 5 de verdad: el de la lección 5 a mitad y sus tarjetas mal enlazadas
            f5 = await lista(c5)
            ca, wb5 = next((c, a) for c, a in f5 if a.name == "5.3 Werkboek")
            wb5.name = "5.2 Werkboek"
            ca.order = -1 + next(c.order for c, a in f5 if a.name == "5.2 lezen")
            otra = next(a for _, a in f5 if a.name == "5.2 lezen")
            otra.name, otra.content = "5.2 Flashcards", {"embed_url": "nawar:vrije-tijd/m5-les-2-meervoud/flashcards"}
            sig = Activity(name="5.3 Oefening", activity_type=ActivityTypeEnum.TYPE_DYNAMIC, activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DYNAMIC_EMBED,
                           content={"embed_url": "nawar:vrije-tijd/m5-les-5-vergelijken/oefeningen"}, published=True, org_id=org.id, course_id=curso.id,
                           activity_uuid="activity_sig", creation_date="", update_date="")
            db.add(sig)
            await db.flush()
            db.add(ChapterActivity(order=ca.order + 1, chapter_id=c5, activity_id=sig.id, course_id=curso.id, org_id=org.id, creation_date="", update_date=""))
            cfg.config = {**cfg.config, "werkboeks_subidos": ["m4-v1", "m4-logo-v1"]}
            db.add_all([ca, wb5, otra, cfg])
            await db.commit()
            r = await W.poner_si_toca(db)
            assert r["creados"] == ["m5-les-5-vergelijken"] and r["quitados"] == 1
            cinco = [a for _, a in await lista(c5) if a.name.startswith("5.")]
            assert [a.name for a in cinco] == ["5.1 resumen", "5.2 Flashcards", "5.3 Oefening", "5.4 Werkboek"]
            assert cinco[1].content["embed_url"] == "nawar:vrije-tijd/m5-les-5-vergelijken/flashcards"
            assert (await W.detalle(db, curso.id))["raras"] == []

            # Una sola vez, y sin perder las marcas de antes
            assert await W.poner_si_toca(db) is None
            assert cfg.config["werkboeks_subidos"] == ["m4-v1", "m4-logo-v1", W.MARCA]
            assert len(await lista(c5)) == 19  # 18 y la que añade esta prueba

    asyncio.run(prueba())
