"""El certificado de la formación: los 10 módulos superados, ni el 100 % ni menos."""
from datetime import datetime, timedelta

from src.services.courses import certificado_formacion as CF

DIA = datetime(2027, 4, 1)


def _modulos(n=10, clases=10):
    intro = {"uuid": "c0", "nombre": "Introducción", "numero": None, "clases": [1, 2]}
    return [intro] + [
        {"uuid": f"c{m}", "nombre": f"MODULE {m} - X", "numero": m, "clases": [m * 100 + i for i in range(clases)]}
        for m in range(1, n + 1)
    ]


def _hechas(modulos, por_modulo=8):
    out = {}
    for m in modulos:
        if m["numero"]:
            for i, c in enumerate(m["clases"][:por_modulo]):
                out[c] = DIA + timedelta(days=m["numero"], hours=i)
    return out


def test_con_el_80_de_cada_modulo_basta():
    ms = _modulos()
    assert CF.superada(ms, _hechas(ms, 8))
    assert not CF.superada(ms, _hechas(ms, 7))


def test_un_modulo_flojo_no_se_compensa_con_otros():
    ms = _modulos()
    hechas = _hechas(ms, 10)
    for c in ms[4]["clases"][:5]:
        hechas.pop(c)
    assert not CF.superada(ms, hechas)


def test_sin_los_10_modulos_subidos_nadie_lo_recibe():
    siete = _modulos(7)
    assert not CF.superada(siete, _hechas(siete, 10))
    # Y uno a medio grabar tampoco cuenta, aunque se haga entero.
    ms = _modulos()
    ms[10]["clases"] = ms[10]["clases"][:4]
    assert not CF.superada(ms, _hechas(ms, 10))


def test_se_avisa_una_sola_vez_con_la_clase_que_lo_completa():
    ms = _modulos()
    hechas = _hechas(ms, 8)
    ultima = ms[10]["clases"][7]
    assert CF.acaba_de_superarla(ms, hechas, ultima)
    # La siguiente que haga ya no es «la que lo completa».
    otra = ms[10]["clases"][8]
    assert not CF.acaba_de_superarla(ms, {**hechas, otra: DIA}, otra)


# ── Con base de datos ──
from unittest.mock import AsyncMock, patch  # noqa: E402

import pytest  # noqa: E402
from sqlmodel import select  # noqa: E402

from src.db.courses.activities import Activity, ActivitySubTypeEnum, ActivityTypeEnum  # noqa: E402
from src.db.courses.certifications import CertificateUser, Certifications  # noqa: E402
from src.db.courses.chapter_activities import ChapterActivity  # noqa: E402
from src.db.courses.chapters import Chapter  # noqa: E402
from src.db.courses.course_chapters import CourseChapter  # noqa: E402
from src.db.trail_runs import TrailRun  # noqa: E402
from src.db.trail_steps import TrailStep  # noqa: E402
from src.db.trails import Trail  # noqa: E402
from src.services.courses import avance_modulos as AM  # noqa: E402
from src.services.courses.certifications import check_course_completion_and_create_certificate as mirar  # noqa: E402

F = "2027-04-28 10:00:00"


async def _formacion(db, org, course, user, modulos):
    course.course_uuid = f"course_{AM.FORMACION_UUID}"
    db.add(course)
    db.add(Trail(id=1, org_id=org.id, user_id=user.id, trail_uuid="t", creation_date=F, update_date=F))
    db.add(TrailRun(id=1, trail_id=1, course_id=course.id, org_id=org.id, user_id=user.id, creation_date=F, update_date=F))
    await db.flush()
    for m in range(1, modulos + 1):
        db.add(Chapter(id=900 + m, name=f"MODULE {m} - X", org_id=org.id, course_id=course.id, chapter_uuid=f"ch{m}", creation_date=F, update_date=F))
        db.add(CourseChapter(order=m, course_id=course.id, chapter_id=900 + m, org_id=org.id, creation_date=F, update_date=F))
        for i in range(10):
            aid = 10000 + m * 100 + i
            db.add(Activity(id=aid, name=f"{i}", activity_type=ActivityTypeEnum.TYPE_DYNAMIC, activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DYNAMIC_PAGE,
                            content={}, published=True, org_id=org.id, course_id=course.id, activity_uuid=f"a{aid}", creation_date=F, update_date=F))
            db.add(ChapterActivity(order=i, chapter_id=900 + m, activity_id=aid, course_id=course.id, org_id=org.id, creation_date=F, update_date=F))
    await db.commit()


async def _hacer(db, org, course, user, modulos, por_modulo):
    for m in modulos:
        for i in range(por_modulo):
            db.add(TrailStep(complete=True, teacher_verified=False, grade="", data={}, trailrun_id=1, trail_id=1, activity_id=10000 + m * 100 + i,
                             course_id=course.id, org_id=org.id, user_id=user.id, creation_date=F, update_date=F))
    await db.commit()


@pytest.mark.asyncio
@pytest.mark.parametrize("subidos,por_modulo,lo_recibe", [(10, 8, True), (10, 7, False), (7, 10, False)])
async def test_quien_lo_recibe_de_verdad(db, org, course, regular_user, mock_request, subidos, por_modulo, lo_recibe):
    await _formacion(db, org, course, regular_user, subidos)
    assert await CF.asegurar_plantilla(db) is True
    assert await CF.asegurar_plantilla(db) is False  # la que hay no se repite ni se toca
    await _hacer(db, org, course, regular_user, range(1, subidos + 1), por_modulo)
    with (
        patch("src.services.courses.certifications.track", new_callable=AsyncMock),
        patch("src.services.courses.certifications.dispatch_webhooks", new_callable=AsyncMock),
        patch("src.services.users.emails.send_certificate_ready_email") as correo,
    ):
        assert await mirar(mock_request, regular_user.id, course.id, db) is lo_recibe
        assert await mirar(mock_request, regular_user.id, course.id, db) is False  # nunca dos
    dados = (await db.execute(select(CertificateUser))).scalars().all()
    assert len(dados) == (1 if lo_recibe else 0) and correo.call_count == len(dados)
    if lo_recibe:
        codigo = dados[0].user_certification_uuid
        visto = await CF.comprobar(f" {codigo.lower()} ", db)
        assert visto and visto["codigo"] == codigo and visto["curso"] == CF.NOMBRE
        assert set(visto) == {"codigo", "documento", "nombre", "curso", "fecha"}  # ni correo ni usuario
    assert await CF.comprobar("AB-20270428-1a2b-00000000", db) is None
    assert (await db.execute(select(Certifications))).scalars().one()
