"""Reportar y bloquear (22/12/2026): services/moderacion/moderacion.py."""

from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.compiler import compiles

from src.services.moderacion import moderacion as M


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):  # la tabla de usuarios lleva JSONB
    return "JSON"


def test_motivos():
    assert M.motivo_valido("spam") == "spam"
    assert M.motivo_valido("<script>") == "otro"
    assert M.motivo_valido(None) == "otro"


def test_el_correo_va_escapado():
    asunto, cuerpo = M.correo_del_reporte("odio", "General", "Luis", "Ana", "<img src=x>\nhola", "me da <b>miedo</b>")
    assert asunto == "Reporte en General: Odio o discriminación"
    assert "<img" not in cuerpo and "&lt;img" in cuerpo and "<b>miedo" not in cuerpo


ADMIN, PROFE, ANA, LUIS, FUERA = 1, 2, 3, 4, 5


@pytest.fixture
async def db(monkeypatch):
    from sqlalchemy.ext.asyncio import create_async_engine
    from sqlmodel import SQLModel
    from sqlmodel.ext.asyncio.session import AsyncSession

    from src.db.communities.communities import Community
    from src.db.communities.discussion_comment_votes import DiscussionCommentVote
    from src.db.communities.discussion_comments import DiscussionComment
    from src.db.communities.discussion_reactions import DiscussionReaction
    from src.db.communities.discussion_votes import DiscussionVote
    from src.db.communities.discussions import Discussion
    from src.db.direct_messages import DirectMessage, DirectThread
    from src.db.moderacion import ModeracionBloqueo, ModeracionReporte
    from src.db.user_organizations import UserOrganization
    from src.db.users import User

    avisos = []
    monkeypatch.setattr(M, "_avisar", lambda fila: avisos.append(fila.id))

    async def _canales(user_id, org_ids, db_session):
        return {1} if user_id != FUERA else set()

    monkeypatch.setattr("src.services.communities.engagement._canales_que_ve", _canales)

    async def _super(user_id, db_session):
        return False

    monkeypatch.setattr("src.security.superadmin.is_user_superadmin", _super)

    motor = create_async_engine("sqlite+aiosqlite://")
    tablas = [
        t.__table__
        for t in (
            User, UserOrganization, Community, Discussion, DiscussionComment, DiscussionCommentVote,
            DiscussionReaction, DiscussionVote, DirectThread, DirectMessage, ModeracionReporte, ModeracionBloqueo,
        )
    ]
    async with motor.begin() as c:
        await c.run_sync(lambda s: SQLModel.metadata.create_all(s, tables=tablas))
    async with AsyncSession(motor, expire_on_commit=False) as s:
        for uid, nombre, rol in ((ADMIN, "Rida", 1), (PROFE, "Paul", 5), (ANA, "Ana", 4), (LUIS, "Luis", 4), (FUERA, "Eva", 4)):
            s.add(User(id=uid, username=nombre.lower(), first_name=nombre, last_name="", email=f"{nombre}@e.com", password="x", user_uuid=f"u{uid}"))
            s.add(UserOrganization(user_id=uid, org_id=1, role_id=rol, creation_date="", update_date=""))
        s.add(Community(id=1, org_id=1, name="General", community_uuid="community_c1", public=False))
        for i, autor in ((1, LUIS), (2, ANA), (3, PROFE)):
            s.add(Discussion(id=i, title=f"Hola {i}", content="", community_id=1, org_id=1, author_id=autor, discussion_uuid=f"d{i}", creation_date=f"2026-12-22 10:0{i}:00"))
        s.add(DiscussionComment(id=1, content="Qué mal", discussion_id=2, author_id=LUIS, comment_uuid="c1", creation_date="2026-12-22 10:05:00"))
        s.add(DirectThread(id=1, org_id=1, student_id=ANA, staff_id=PROFE, created_at="", last_message_at=""))
        s.add(DirectMessage(id=1, thread_id=1, author_id=PROFE, body="Hola Ana", created_at=""))
        await s.commit()
        s.info["avisos"] = avisos
        yield s
    await motor.dispose()


def quien(uid):
    return SimpleNamespace(id=uid)


async def test_reportar_guarda_avisa_y_no_repite(db):
    r = await M.reportar(1, quien(ANA), "publicacion", "d1", "ofensivo", "me insulta", False, db)
    assert r == {"ok": True, "bloqueada": False, "aviso": ""}
    await M.reportar(1, quien(ANA), "publicacion", "d1", "spam", "", False, db)  # otra vez: no se repite
    await M.reportar(1, quien(PROFE), "publicacion", "d1", "spam", "", False, db)  # otra persona: sí
    d = await M.lista(1, db)
    assert d["pendientes"] == 2 and len(db.info["avisos"]) == 2
    uno = d["reportes"][-1]
    assert uno["autor"] == "Luis" and uno["por"] == "Ana" and uno["texto"].startswith("Hola 1") and uno["sigue"]
    assert (await M.avisos_campana(1, db))[0]["title"].startswith("2 reportes")


async def test_no_se_reporta_lo_propio_ni_lo_que_no_se_ve(db):
    for uid, tipo, objeto, codigo in (
        (ANA, "publicacion", "d2", 400),  # es suyo
        (FUERA, "publicacion", "d1", 404),  # un canal que no ve
        (FUERA, "comentario", "c1", 404),
        (LUIS, "mensaje", "1", 403),  # una conversación ajena
        (ANA, "publicacion", "no-existe", 404),
        (ANA, "persona", "1", 400),
        (ANA, "mensaje", "x", 404),
    ):
        with pytest.raises(HTTPException) as e:
            await M.reportar(1, quien(uid), tipo, objeto, "otro", "", False, db)
        assert e.value.status_code == codigo, (uid, tipo, objeto)
    assert not db.info["avisos"]


async def test_quitar_lo_borra_y_cierra_todos(db):
    from src.db.communities.discussion_comments import DiscussionComment
    from src.db.communities.discussions import Discussion
    from src.db.direct_messages import DirectMessage

    await M.reportar(1, quien(ANA), "comentario", "c1", "ofensivo", "", False, db)
    await M.reportar(1, quien(PROFE), "comentario", "c1", "ofensivo", "", False, db)
    rid = (await M.lista(1, db))["reportes"][0]["id"]
    d = await M.resolver(1, rid, "quitar", ADMIN, db)
    assert d["pendientes"] == 0 and {r["estado"] for r in d["reportes"]} == {"quitado"}
    assert d["reportes"][0]["resuelto_por"] == "Rida"
    assert await db.get(DiscussionComment, 1) is None

    await M.reportar(1, quien(ANA), "mensaje", "1", "otro", "", False, db)
    rid = (await M.lista(1, db))["reportes"][0]["id"]
    await M.resolver(1, rid, "descartar", ADMIN, db)
    assert await db.get(DirectMessage, 1) is not None

    await M.reportar(1, quien(LUIS), "publicacion", "d2", "spam", "", False, db)
    rid = (await M.lista(1, db))["reportes"][0]["id"]
    with pytest.raises(HTTPException):
        await M.resolver(2, rid, "quitar", ADMIN, db)  # otra escuela
    await M.resolver(1, rid, "quitar", ADMIN, db)
    assert await db.get(Discussion, 2) is None


async def test_a_quien_se_puede_bloquear(db):
    await M.bloquear(1, ANA, LUIS, db)
    await M.bloquear(1, ANA, LUIS, db)  # dos veces no da error
    await M.bloquear(1, ANA, PROFE, db)
    assert await M.bloqueados_de(ANA, db) == {LUIS, PROFE}
    assert {b["nombre"] for b in await M.mis_bloqueos(ANA, db)} == {"Luis", "Paul"}
    for uid, otro, codigo in ((ANA, ADMIN, 400), (ANA, ANA, 400), (PROFE, LUIS, 400), (ANA, 99, 404)):
        with pytest.raises(HTTPException) as e:
            await M.bloquear(1, uid, otro, db)
        assert e.value.status_code == codigo
    await M.desbloquear(ANA, LUIS, db)
    assert await M.bloqueados_de(ANA, db) == {PROFE}


async def test_reportar_y_bloquear_a_la_vez(db):
    assert (await M.reportar(1, quien(ANA), "publicacion", "d1", "odio", "", True, db))["bloqueada"]
    assert await M.bloqueados_de(ANA, db) == {LUIS}


async def test_lo_del_bloqueado_no_sale(db, monkeypatch):
    from src.services.communities import comments, discussions, engagement
    from src.services.messages import direct

    async def _vale(*a, **k):
        return None

    monkeypatch.setattr(discussions, "check_resource_access", _vale)
    monkeypatch.setattr(comments, "check_resource_access", _vale)
    ana = quien(ANA)

    async def canal():
        return [d.discussion_uuid for d in await discussions.get_discussions_by_community(None, "community_c1", ana, db, limit=50)]

    assert set(await canal()) == {"d1", "d2", "d3"}
    assert len(await comments.get_comments_by_discussion(None, "d2", ana, db)) == 1
    assert (await engagement.ultimos_por_canal(ana, db))[0]["autor"] == "Paul"

    await M.bloquear(1, ANA, LUIS, db)
    await M.bloquear(1, ANA, PROFE, db)
    assert await canal() == ["d2"]
    assert await comments.get_comments_by_discussion(None, "d2", ana, db) == []
    with pytest.raises(HTTPException):
        await discussions.get_discussion(None, "d1", ana, db)
    assert (await engagement.ultimos_por_canal(ana, db))[0]["autor"] == "Tú"

    # Los «sin leer»: a Ana no le cuenta nada; a Luis, lo de Ana y lo de Paul.
    from src.db.communities.communities import Community

    canales = [await db.get(Community, 1)]
    assert await engagement._resumen_nuevos(ANA, canales, {}, "", db) == {}
    assert (await engagement._resumen_nuevos(LUIS, canales, {}, "", db))[1]["n"] == 2

    # Y Paul no puede escribirle en su conversación.
    async def _org(user_id, db_session):
        return 1

    monkeypatch.setattr(direct, "_default_org_id", _org)
    with pytest.raises(HTTPException) as e:
        await direct.post_message(1, "¿Hola?", None, 0, quien(PROFE), db)
    assert e.value.status_code == 403


# ── Las consultas del tablón (Supabase, aquí de mentira) ─────────────────────


@pytest.fixture
def tablon(monkeypatch):
    from src.services.consultas import admin as A

    filas = {
        "q1": {"id": "q1", "title": "¿De o het?", "content": "<p>Sois <b>unos</b></p>inútiles", "author_name": "Luis", "author_email": "LUIS@e.com"},
        "q2": {"id": "q2", "title": "De Ana", "content": "x", "author_name": "Ana", "author_email": "ana@e.com"},
        "q3": {"id": "q3", "title": "De nadie", "content": "x", "author_name": "Pepe", "author_email": "ya@no.esta"},
    }
    estado = {"caido": False}

    def _cae():
        if estado["caido"]:
            raise HTTPException(status_code=502, detail="Supabase no contesta")

    async def una(cid):
        _cae()
        return filas.get(cid)

    async def todas(status=None):
        _cae()
        return list(filas.values())

    async def borra(cid):
        _cae()
        if not filas.pop(cid, None):
            raise HTTPException(status_code=404, detail="Esa consulta ya no existe")

    monkeypatch.setattr(A, "una_consulta", una)
    monkeypatch.setattr(A, "list_consultas", todas)
    monkeypatch.setattr(A, "delete_consulta", borra)
    return SimpleNamespace(filas=filas, estado=estado)


async def _tabla_de_mensajes(db):
    from src.db.consulta_mensaje import ConsultaMensaje

    con = await db.connection()
    await con.run_sync(lambda s: ConsultaMensaje.__table__.create(s))
    db.add(ConsultaMensaje(id=1, org_id=1, consulta_id="q1", user_id=LUIS, nombre="Luis", equipo=False, texto="Y tontos", created_at="1"))
    db.add(ConsultaMensaje(id=2, org_id=1, consulta_id="q1", user_id=PROFE, nombre="Paul", equipo=True, texto="Respuesta del profe", created_at="2"))
    await db.commit()
    return ConsultaMensaje


async def test_reportar_una_consulta_y_quitarla(db, tablon):
    ana = SimpleNamespace(id=ANA, email="Ana@e.com")
    Mensaje = await _tabla_de_mensajes(db)
    r = await M.reportar(1, ana, "consulta", "q1", "ofensivo", "", True, db)
    # El tablón que se le manda ya va sin las de Luis; a él le sigue saliendo.
    from src.services.consultas import tablon as T

    async def que_ve(uid):
        T._cache["version"] = -1
        return [c["id"] for c in await T.tablon("", await M.correos_bloqueados(uid, db))]

    assert r["bloqueada"] and "q1" not in await que_ve(ANA)
    assert "q1" in await que_ve(LUIS)
    uno = (await M.lista(1, db))["reportes"][0]
    assert uno["autor"] == "Luis" and uno["donde"] == "Consultas" and uno["url"] == "/consultas?id=q1" and uno["sigue"]
    assert uno["texto"] == "¿De o het?\nSois unos\ninútiles\nY tontos"  # sin HTML ni lo del equipo

    # Si Supabase no contesta: la lista sale igual y quitar da el error sin cerrar el reporte.
    tablon.estado["caido"] = True
    assert (await M.lista(1, db))["reportes"][0]["sigue"]
    with pytest.raises(HTTPException):
        await M.resolver(1, uno["id"], "quitar", ADMIN, db)
    tablon.estado["caido"] = False
    assert (await M.lista(1, db))["pendientes"] == 1

    assert (await M.resolver(1, uno["id"], "quitar", ADMIN, db))["pendientes"] == 0
    assert "q1" not in tablon.filas and await db.get(Mensaje, 1) is None


async def test_consulta_propia_borrada_o_de_quien_no_tiene_cuenta(db, tablon):
    await _tabla_de_mensajes(db)
    ana = SimpleNamespace(id=ANA, email="Ana@e.com")
    for cid, codigo in (("q2", 400), ("no-existe", 404)):
        with pytest.raises(HTTPException) as e:
            await M.reportar(1, ana, "consulta", cid, "otro", "", False, db)
        assert e.value.status_code == codigo
    r = await M.reportar(1, ana, "consulta", "q3", "spam", "", True, db)
    assert not r["bloqueada"] and "ya no tiene cuenta" in r["aviso"]
    assert (await M.lista(1, db))["reportes"][0]["donde"] == "Consultas · firmada por Pepe"
