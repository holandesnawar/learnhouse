"""Lo que va dirigido a alguien del equipo, también a su móvil (28/12/2026): los
mensajes de los alumnos, las menciones y los comentarios en lo suyo."""

import asyncio
from types import SimpleNamespace
from unittest.mock import patch

from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.ext.compiler import compiles
from sqlmodel import SQLModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.avisos_movil import AvisoMovil, AvisoMovilEnviado, AvisoMovilPref
from src.db.communities.communities import Community
from src.db.communities.discussion_comments import DiscussionComment
from src.db.communities.discussions import Discussion
from src.db.organization_config import OrganizationConfig
from src.db.organizations import Organization
from src.db.user_organizations import UserOrganization
from src.db.users import User
from src.services.avisos_movil import avisos_movil as AM
from src.services.communities import avisar_movil
from src.services.messages import direct


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


ADMIN, PROFE, ANA, LUIS = 1, 2, 10, 11


def _escuela(fn):
    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(lambda c: SQLModel.metadata.create_all(c, tables=[t.__table__ for t in (
                AvisoMovil, AvisoMovilEnviado, AvisoMovilPref, Community, Discussion, DiscussionComment,
                Organization, OrganizationConfig, User, UserOrganization)]))
        async with async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)() as db:
            db.add(Organization(id=1, name="Escuela", slug="e", email="e@x.es", org_uuid="org_1"))
            for uid, nombre, rol in [(ADMIN, "Rida", 1), (PROFE, "Paul", 5), (ANA, "Ana", 4), (LUIS, "Luis", 4)]:
                db.add(User(id=uid, username=f"u{uid}", first_name=nombre, last_name="", email=f"{uid}@x.es", user_uuid=f"u{uid}"))
                db.add(UserOrganization(user_id=uid, org_id=1, role_id=rol, creation_date="", update_date=""))
                db.add(AvisoMovil(user_id=uid, endpoint=f"fcm:{uid}"))
            db.add(Community(id=1, org_id=1, name="Victorias", community_uuid="community_v"))
            db.add(Community(id=2, org_id=1, name="General", community_uuid="community_g", equipo="canal"))
            await db.commit()
            enviados = []

            async def mandar(filas, aviso, db_session):
                enviados.append(([f.user_id for f in filas], aviso))
                return {"enviados": len(filas)}

            async def ve_todo(*a):
                return None

            async def nadie(*a):
                return set()

            with patch.object(AM, "mandar", mandar), patch("src.services.communities.engagement._canales_que_ve", ve_todo), patch(
                "src.services.moderacion.moderacion.bloqueados_de", nadie
            ):
                await fn(db, enviados)
        await engine.dispose()

    asyncio.run(prueba())


def _post(i, autor, texto, canal=1):
    return Discussion(id=i, title="Mi semana", content=texto, community_id=canal, org_id=1, author_id=autor, discussion_uuid=f"discussion_{i}")


def test_la_mencion_llega_al_equipo_y_no_a_los_alumnos():
    async def f(db, enviados):
        db.add(_post(1, ANA, "Gracias @rida y @luis por ayudarme"))
        db.add(_post(2, ANA, "Hola @all"))
        db.add(_post(3, PROFE, "Aviso para @rida", canal=2))
        db.add(_post(4, ADMIN, "Yo mismo, @rida"))
        await db.commit()
        assert await avisar_movil.de_la_publicacion(1, db) == 1
        assert [a[0] for a in enviados] == [[ADMIN]]
        assert enviados[0][1]["titulo"] == "Ana te ha mencionado en Victorias"
        # Ni un @all, ni el chat del equipo (tiene el suyo), ni lo que escribe uno mismo.
        for i in (2, 3, 4):
            assert await avisar_movil.de_la_publicacion(i, db) == 0
        # La misma mención, una sola vez.
        await avisar_movil.de_la_publicacion(1, db)
        assert len(enviados) == 1

    _escuela(f)


def test_el_comentario_llega_a_quien_escribio_si_es_del_equipo():
    async def f(db, enviados):
        db.add(_post(1, ADMIN, "¿Qué tal la semana?"))
        db.add(_post(2, LUIS, "Hoy he pedido un café"))
        for i, post, autor in [(1, 1, ANA), (2, 1, ADMIN), (3, 2, ANA)]:
            db.add(DiscussionComment(id=i, content="Muy bien", discussion_id=post, author_id=autor, comment_uuid=f"comment_{i}"))
        await db.commit()
        assert [await avisar_movil.del_comentario(i, db) for i in (1, 2, 3)] == [1, 0, 0]
        assert enviados[0][0] == [ADMIN] and enviados[0][1]["titulo"] == "Ana ha comentado tu publicación"
        assert enviados[0][1]["url"].endswith("/discussion/1") or "discussion" in enviados[0][1]["url"]

    _escuela(f)


def test_el_mensaje_de_un_alumno_al_equipo_o_a_una_persona():
    admins, persona = [], []
    with patch.object(AM, "avisar_admins_sin_esperar", lambda *a, **k: admins.append((a, k))), patch.object(
        AM, "avisar_usuario_sin_esperar", lambda *a: persona.append(a)
    ):
        m = SimpleNamespace(id=7, body="Hola, *una duda*", audio_file="")
        direct._avisar_al_equipo(SimpleNamespace(id=3, staff_id=None), m, "Ana López", False)
        direct._avisar_al_equipo(SimpleNamespace(id=4, staff_id=PROFE), SimpleNamespace(id=8, body="", audio_file="x.webm"), "Ana López", False)
    assert admins == [(("Ana López", "Hola, una duda", "/mensajes?hilo=3"), {"clave": "mensaje-alumno:7"})]
    assert persona == [(PROFE, "mensaje-alumno", "Ana López", "Ha mandado una nota de voz.", "/mensajes?hilo=4", "mensaje-alumno:8")]


def test_a_los_administradores_se_les_puede_apagar():
    async def f(db, enviados):
        with patch.object(AM, "_primera_vez", lambda c: True):
            aviso = {"titulo": "Ana", "texto": "Hola", "url": "/mensajes", "etiqueta": ""}
            await AM.avisar_admins(aviso, db, "mensaje-alumno:1")
            assert enviados == [([ADMIN], aviso)]
            await AM.guardar_apagados(ADMIN, ["mensaje-alumno"], db)
            await AM.avisar_admins(aviso, db, "mensaje-alumno:2")
            assert len(enviados) == 1

    _escuela(f)


def test_los_tipos_nuevos_solo_los_ve_el_equipo():
    nuevos = {"mensaje-alumno", "mencion"}
    assert not nuevos & {t["id"] for t in AM.tipos_para(False)}
    assert nuevos <= {t["id"] for t in AM.tipos_para(False, equipo=True)}
