"""Los dos espacios y el chat del equipo (22/12/2026): espacios.py y chat_equipo.py.

Lo que no puede fallar: que un alumno (o cualquiera que no toque) lea el chat
del equipo. Se prueba con la puerta de verdad (`check_resource_access`)."""

from datetime import datetime
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.compiler import compiles

from src.services.equipo import chat_equipo as C
from src.services.equipo import espacios as X


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


def test_quien_tiene_los_dos_espacios():
    nada = X.leer({})
    assert nada == {"todos": False, "pruebas": [], "canales": False}
    assert X.lo_ve(1, 1, nada) and X.lo_ve(2, 9, nada)
    assert not X.lo_ve(5, 2, nada)  # un profe, en pruebas no
    assert X.lo_ve(5, 2, X.leer({X.CLAVE: {"pruebas": ["2", "x", 2]}}))
    abierto = X.leer({X.CLAVE: {"todos": True}})
    assert X.lo_ve(5, 3, abierto)
    assert not X.lo_ve(4, 3, abierto) and not X.lo_ve(6, 3, abierto)  # alumno y closer, nunca
    assert not X.lo_ve(4, 3, X.leer({X.CLAVE: {"pruebas": [3]}}))


def test_entra():
    assert C.entra("canal", "", 1, True)
    assert not C.entra("canal", "", 1, False)
    assert not C.entra("canal", "[2, 3]", 1, True)
    assert C.entra("directo", "[1, 2]", 1, True)
    assert not C.entra("directo", "", 1, True) and not C.entra("directo", "roto", 1, True)


def test_avisos_de_trabajo():
    assert X.es_de_trabajo("channel", "/equipo/chat/abc")
    assert X.es_de_trabajo("clase", "/equipo?vista=calendario")
    assert X.es_de_trabajo("corregir", "/seguimiento")
    assert not X.es_de_trabajo("channel", "/community/abc")
    assert not X.es_de_trabajo("semana", "/presentacion/3")


def test_clave_del_aviso():
    a, b, c = datetime(2026, 12, 22, 10, 1), datetime(2026, 12, 22, 10, 9), datetime(2026, 12, 22, 10, 11)
    assert C.clave_aviso("c", "m1", False, a) == C.clave_aviso("c", "m2", False, b)
    assert C.clave_aviso("c", "m1", False, a) != C.clave_aviso("c", "m3", False, c)
    assert C.clave_aviso("c", "m1", True, a) != C.clave_aviso("c", "m2", True, a)


ADMIN, PAUL, LUNA, ANA, OTRO_ADMIN, CLOSER = 1, 2, 3, 4, 5, 6


@pytest.fixture
async def db(monkeypatch):
    from sqlalchemy.ext.asyncio import create_async_engine
    from sqlmodel import SQLModel
    from sqlmodel.ext.asyncio.session import AsyncSession

    from src.db.communities.communities import Community
    from src.db.communities.discussions import Discussion
    from src.db.community_engagement import ChannelReadState, NotificationDismissed, NotificationSeen
    from src.db.moderacion import ModeracionBloqueo
    from src.db.organization_config import OrganizationConfig
    from src.db.organizations import Organization
    from src.db.resource_authors import ResourceAuthor
    from src.db.roles import Role
    from src.db.usergroup_resources import UserGroupResource
    from src.db.usergroup_user import UserGroupUser
    from src.db.usergroups import UserGroup
    from src.db.user_organizations import UserOrganization
    from src.db.users import User

    motor = create_async_engine("sqlite+aiosqlite://")
    tablas = [
        t.__table__
        for t in (
            User, Role, ResourceAuthor, Organization, OrganizationConfig, UserOrganization, UserGroup, UserGroupUser, UserGroupResource,
            Community, Discussion, ChannelReadState, ModeracionBloqueo,
            NotificationSeen, NotificationDismissed,
        )
    ]
    async with motor.begin() as c:
        await c.run_sync(lambda s: SQLModel.metadata.create_all(s, tables=tablas))
    async with AsyncSession(motor, expire_on_commit=False) as s:
        s.add(Organization(id=1, name="N", slug="n", email="n@e.com", org_uuid="org_1", creation_date="", update_date=""))
        s.add(OrganizationConfig(id=1, org_id=1, config={X.CLAVE: {"pruebas": [PAUL, LUNA]}}))
        for uid, nombre, rol in (
            (ADMIN, "Rida", 1), (PAUL, "Paul", 5), (LUNA, "Luna", 5), (ANA, "Ana", 4), (OTRO_ADMIN, "Eva", 1), (CLOSER, "Diego", 6),
        ):
            s.add(User(id=uid, username=nombre.lower(), first_name=nombre, last_name="", email=f"{nombre}@e.com", password="x", user_uuid=f"u{uid}"))
            s.add(UserOrganization(user_id=uid, org_id=1, role_id=rol, creation_date="", update_date=""))
        s.add(Community(id=1, org_id=1, name="Comunidad", community_uuid="community_alumnos", public=False))
        await s.commit()
        yield s
    await motor.dispose()


def peticion():
    return SimpleNamespace(state=SimpleNamespace())


def quien(uid, superadmin=False):
    from src.db.users import PublicUser

    return PublicUser(id=uid, username=f"u{uid}", first_name="A", last_name="", email=f"u{uid}@e.com", user_uuid=f"u{uid}", is_superadmin=superadmin)


async def abre(db, uid, uuid, superadmin=False) -> bool:
    from src.security.rbac import AccessAction, check_resource_access

    try:
        await check_resource_access(peticion(), db, quien(uid, superadmin), uuid, AccessAction.READ)
        return True
    except HTTPException as e:
        assert e.status_code in (401, 403)
        return False


async def test_un_alumno_no_entra_nunca(db):
    from src.db.users import AnonymousUser
    from src.security.rbac import AccessAction, check_resource_access

    d = await C.lista(1, quien(ADMIN), db)
    assert [c["nombre"] for c in d["canales"]] == ["General", "Clases", "Contenido"]
    assert [p["id"] for p in d["personas"]] == [OTRO_ADMIN, LUNA, PAUL]
    general = d["canales"][0]["uuid"]
    assert await abre(db, ADMIN, general) and await abre(db, PAUL, general)
    assert not await abre(db, ANA, general) and not await abre(db, CLOSER, general)
    with pytest.raises(HTTPException):
        await check_resource_access(peticion(), db, AnonymousUser(), general, AccessAction.READ)
    # Fuera de la lista de pruebas, el profe tampoco.
    await X.guardar(1, db, pruebas=[PAUL])
    assert not await abre(db, LUNA, general)
    # La segunda vez no se crean otros tres.
    assert len((await C.lista(1, quien(ADMIN), db))["canales"]) == 3


async def test_un_directo_es_solo_de_los_dos(db):
    uuid = await C.abrir_directo(1, PAUL, LUNA, db)
    assert await C.abrir_directo(1, LUNA, PAUL, db) == uuid  # la misma, no otra
    assert await abre(db, PAUL, uuid) and await abre(db, LUNA, uuid)
    assert not await abre(db, ADMIN, uuid) and not await abre(db, OTRO_ADMIN, uuid, superadmin=True) and not await abre(db, ANA, uuid)
    assert (await C.lista(1, quien(PAUL), db))["directos"][0]["nombre"] == "Luna"
    assert (await C.lista(1, quien(ADMIN), db))["directos"] == []
    with pytest.raises(C.EquipoError):
        await C.abrir_directo(1, PAUL, ANA, db)


async def test_no_sale_en_la_comunidad_ni_en_la_campana_de_quien_no_toca(db):
    from src.db.communities.discussions import Discussion
    from src.services.communities.communities import get_communities_by_org
    from src.services.communities.engagement import _canales_que_ve, _channel_items, _mention_items, get_unread
    from src.db.users import User

    general = (await C.lista(1, quien(ADMIN), db))["canales"][0]["uuid"]
    directo = await C.abrir_directo(1, PAUL, LUNA, db)
    from sqlmodel import select

    from src.db.communities.communities import Community

    ids = {c.community_uuid: c.id for c in (await db.execute(select(Community))).scalars().all()}
    for i, (canal, texto) in enumerate(((general, "@all reunión el jueves"), (directo, "Hola Luna"))):
        db.add(Discussion(id=i + 1, title="", content=texto, community_id=ids[canal], org_id=1, author_id=PAUL, discussion_uuid=f"d{i}", creation_date=str(datetime.now())))
    await db.commit()

    for uid in (ADMIN, ANA, LUNA):
        nombres = [c.name for c in await get_communities_by_org(peticion(), 1, quien(uid), db, limit=50)]
        assert nombres == ["Comunidad"], uid
    assert await _canales_que_ve(ANA, [1], db) == {1}
    assert ids[directo] not in await _canales_que_ve(ADMIN, [1], db)
    assert await get_unread(None, quien(ANA), db) == []
    sin_leer = {r.community_uuid: (r.unread, r.mentions) for r in await get_unread(None, quien(LUNA), db)}
    assert sin_leer == {general: (1, 1), directo: (1, 0)}  # @all sí avisa al equipo aquí

    async def campana(uid):
        u = (await db.execute(select(User).where(User.id == uid))).scalars().first()
        return [(x["title"], x["url"]) for x in await _mention_items(u, [1], db) + await _channel_items(u, [1], db)]

    assert await campana(ANA) == []
    de_luna = await campana(LUNA)
    assert ("Paul te ha escrito", C.ruta_del_canal(directo)) in de_luna
    assert ("Paul te ha mencionado en General", C.ruta_del_canal(general)) in de_luna
    assert all("te ha escrito" not in t for t, _ in await campana(ADMIN))


async def test_canales_a_mano(db):
    await C.lista(1, quien(ADMIN), db)
    uuid = await C.crear_canal(1, "  Reel   de enero ", "", [PAUL, ANA], ADMIN, db)
    assert await abre(db, PAUL, uuid) and await abre(db, ADMIN, uuid)
    assert not await abre(db, LUNA, uuid) and not await abre(db, ANA, uuid)
    await C.cambiar_canal(1, uuid, "Reels", None, ADMIN, db)
    with pytest.raises(C.EquipoError):
        await C.crear_canal(1, " ", "", [], ADMIN, db)
    with pytest.raises(C.EquipoError):  # un canal de la comunidad no se borra por aquí
        await C.borrar_canal(1, "community_alumnos", ADMIN, db)
    await C.borrar_canal(1, uuid, ADMIN, db)
    assert uuid not in [c["uuid"] for c in (await C.lista(1, quien(ADMIN), db))["canales"]]


async def test_avisar_en_el_movil(db, monkeypatch):
    from sqlmodel import select

    from src.db.communities.communities import Community

    mandados = []
    monkeypatch.setattr(
        "src.services.avisos_movil.avisos_movil.avisar_usuario_sin_esperar",
        lambda uid, tipo, titulo, texto, url, clave: mandados.append((uid, tipo, titulo, texto, url)),
    )
    uuid = await C.abrir_directo(1, PAUL, LUNA, db)
    canal = (await db.execute(select(Community).where(Community.community_uuid == uuid))).scalars().first()
    await C.avisar(canal, SimpleNamespace(content="¿Puedes el jueves?", title="", discussion_uuid="d9"), PAUL, db)
    assert mandados == [(LUNA, "chat-equipo", "Paul", "¿Puedes el jueves?", C.ruta_del_canal(uuid))]


async def test_la_campana_de_cada_espacio_se_apaga_sola(db):
    from sqlmodel import select

    from src.db.community_engagement import NotificationSeen
    from src.services.communities.engagement import mark_notifications_seen

    async def marcas():
        r = (await db.execute(select(NotificationSeen).where(NotificationSeen.user_id == PAUL))).scalars().first()
        return r.last_seen_at, r.trabajo_at

    await mark_notifications_seen(quien(PAUL), db, "escuela")
    escuela, trabajo = await marcas()
    assert escuela and trabajo < escuela  # lo de trabajo sigue sin ver
    await mark_notifications_seen(quien(PAUL), db, "trabajo")
    escuela2, trabajo2 = await marcas()
    assert escuela2 == escuela and trabajo2 > escuela
    await mark_notifications_seen(quien(PAUL), db)  # sin espacios (alumnos): una sola marca
    assert (await marcas())[1] == ""
