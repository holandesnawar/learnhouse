"""«Qué ve y qué le llega» (24/12/2026): services/panel/acceso_persona.py.
Lo puesto a mano a un alumno gana a sus grupos EN TODOS LOS SITIOS: abrir, la
lista de cursos, la de canales, la campana, los alumnos de la clase y los avisos.
"""

from datetime import datetime
from types import SimpleNamespace

import pytest
from sqlmodel import select

from src.db.acceso_persona import AccesoPersona
from src.db.avisos_movil import AvisoMovil, AvisoMovilEnviado
from src.db.communities.communities import Community
from src.db.courses.courses import Course
from src.db.organization_config import OrganizationConfig
from src.db.usergroup_resources import UserGroupResource
from src.db.usergroup_user import UserGroupUser
from src.db.usergroups import UserGroup
from src.db.user_organizations import UserOrganization
from src.db.users import PublicUser, User
from src.security.rbac.resource_access import AccessAction, ResourceAccessChecker
from src.services.panel import acceso_persona as AP

AHORA = str(datetime.now())


def test_por_que_en_una_frase():
    g = {1: "Programa nuevo", 2: "Beta"}
    assert AP.por_que(True, g, []) == "Para toda la escuela"
    assert AP.por_que(False, {}, [9]) == "Para toda la escuela"
    assert AP.por_que(False, g, [1]) == "Por su grupo «Programa nuevo»"
    assert AP.por_que(False, g, [1, 2]) == "Por sus grupos «Beta» y «Programa nuevo»"
    assert AP.por_que(False, g, [7]) == "No está en «Beta» y «Programa nuevo»"
    assert AP.de_serie(False, g, [7]) is False and AP.de_serie(False, g, [2]) is True


def test_solo_clases_y_canales():
    assert AP.normalizar("course_abcdef") and AP.normalizar("community_abcdef")
    assert AP.normalizar("podcast_abcdef") == "" and AP.normalizar(None) == ""


async def _montar(db, org):
    """Dos clases y dos chats: uno de cada para el grupo «Programa nuevo» (Ana,
    21) y otro para «Beta» (Luis, 22). La 23 es profe."""
    db.add(OrganizationConfig(org_id=org.id, creation_date=AHORA, update_date=AHORA, config={
        "config_version": "2.0", "salas": {"masterclass1": {"directo": True}, "conversatie1": {"directo": True}}}))
    for uid, nombre, rol in ((21, "Ana", 4), (22, "Luis", 4), (23, "Paul", 5)):
        db.add(User(id=uid, username=f"u{uid}", first_name=nombre, last_name="", email=f"u{uid}@ejemplo.com", password="x",
                    user_uuid=f"user_{uid}", creation_date=AHORA, update_date=AHORA))
        db.add(UserOrganization(user_id=uid, org_id=org.id, role_id=rol, creation_date=AHORA, update_date=AHORA))
    for gid, nombre, uid in ((71, "Programa nuevo", 21), (72, "Beta", 22)):
        db.add(UserGroup(id=gid, name=nombre, description="", org_id=org.id, usergroup_uuid=f"ug_{gid}", creation_date=AHORA, update_date=AHORA))
        db.add(UserGroupUser(usergroup_id=gid, user_id=uid, org_id=org.id, creation_date=AHORA, update_date=AHORA))
    for cid, uuid, nombre, gid in ((81, "masterclass1", "Masterclass", 71), (82, "conversatie1", "Conversatieles", 72)):
        db.add(Course(id=cid, org_id=org.id, name=nombre, description="", public=False, published=True, open_to_contributors=False,
                      course_uuid=f"course_{uuid}", creation_date=AHORA, update_date=AHORA))
        db.add(UserGroupResource(usergroup_id=gid, resource_uuid=f"course_{uuid}", org_id=org.id, creation_date=AHORA, update_date=AHORA))
    for cid, uuid, nombre, gid in ((91, "charlanueva", "Charla nueva", 71), (92, "charlabeta1", "Charla beta", 72)):
        db.add(Community(id=cid, org_id=org.id, name=nombre, description="", public=False, community_uuid=f"community_{uuid}",
                         creation_date=AHORA, update_date=AHORA))
        db.add(UserGroupResource(usergroup_id=gid, resource_uuid=f"community_{uuid}", org_id=org.id, creation_date=AHORA, update_date=AHORA))
    await db.commit()


async def _publico(db, uid):
    return PublicUser(**(await db.execute(select(User).where(User.id == uid))).scalars().first().model_dump())


async def _abre(db, uid, recurso, accion=AccessAction.READ) -> bool:
    pide = SimpleNamespace(state=SimpleNamespace(), headers={}, url=SimpleNamespace(path="/"))
    return (await ResourceAccessChecker(pide, db, await _publico(db, uid)).check_access(recurso, accion)).allowed


async def _todo_lo_que_ve(db, org, uid) -> dict:
    """Lo mismo preguntado en cada sitio: tienen que coincidir siempre."""
    from src.services.communities.communities import get_communities_by_org
    from src.services.communities.engagement import _canales_que_ve
    from src.services.courses.courses import get_courses_orgslug
    from src.services.panel import organizar
    from src.services.tareas import tareas as T

    pide = SimpleNamespace(state=SimpleNamespace(), headers={}, url=SimpleNamespace(path="/"))
    quien = await _publico(db, uid)
    cursos = {c.course_uuid for c in (await db.execute(select(Course))).scalars().all()}
    lista = {c.course_uuid for c in await get_courses_orgslug(pide, quien, org.slug, db, 1, 100)}
    abre = {c for c in cursos if await _abre(db, uid, c)}
    alumnos = set()
    una_a_una = set()
    for c in (await db.execute(select(Course))).scalars().all():
        if uid in {a["user_id"] for a in await T.alumnos_del_curso(org.id, c, db)}:
            alumnos.add(c.course_uuid)
        if await T._ve_el_curso(uid, c, db):
            una_a_una.add(c.course_uuid)
    org_ve = {f"course_{u}" for a in (await organizar.panel(org.id, db))["alumnos"] if a["id"] == uid for u in a["clases"]}
    ficha = await AP.ficha(org.id, uid, db)
    en_ficha = {c["recurso"] for c in ficha["clases"] if c["ve"]}
    clases_ficha = {c["recurso"] for c in ficha["clases"]}
    assert lista == abre == alumnos == una_a_una == en_ficha, (lista, abre, alumnos, una_a_una, en_ficha)
    assert org_ve == lista & clases_ficha
    canales = {c.id: c.community_uuid for c in (await db.execute(select(Community))).scalars().all()}
    lista_c = {c.community_uuid for c in await get_communities_by_org(pide, org.id, quien, db, 1, 50)}
    campana = {canales[i] for i in await _canales_que_ve(uid, [org.id], db)}
    abre_c = {c for c in canales.values() if await _abre(db, uid, c)}
    en_ficha_c = {c["recurso"] for c in ficha["canales"] if c["ve"]}
    assert lista_c == campana == abre_c == en_ficha_c, (lista_c, campana, abre_c, en_ficha_c)
    return {"clases": lista, "canales": lista_c}


async def test_lo_puesto_a_mano_gana_en_todos_los_sitios(db, org):
    await _montar(db, org)
    normal = {"clases": {"course_masterclass1"}, "canales": {"community_charlanueva"}}
    assert await _todo_lo_que_ve(db, org, 21) == normal
    # Se le enciende la de la beta y se le apaga la suya; con los chats, igual.
    await AP.poner(org.id, 21, "course_conversatie1", True, "Admin", db)
    await AP.poner(org.id, 21, "course_masterclass1", False, "Admin", db)
    await AP.poner(org.id, 21, "community_charlabeta1", True, "Admin", db)
    await AP.poner(org.id, 21, "community_charlanueva", False, "Admin", db)
    assert await _todo_lo_que_ve(db, org, 21) == {"clases": {"course_conversatie1"}, "canales": {"community_charlabeta1"}}
    # Encender una clase no deja cambiarla.
    assert not await _abre(db, 21, "course_conversatie1", AccessAction.UPDATE)
    # A los demás no les cambia nada.
    assert await _todo_lo_que_ve(db, org, 22) == {"clases": {"course_conversatie1"}, "canales": {"community_charlabeta1"}}
    # Volver a lo normal lo deja como estaba y sin filas.
    for r in ("course_conversatie1", "community_charlabeta1"):
        await AP.poner(org.id, 21, r, None, "Admin", db)
    f = await AP.poner(org.id, 21, "course_masterclass1", True, "Admin", db)  # lo mismo que su grupo
    await AP.poner(org.id, 21, "community_charlanueva", None, "Admin", db)
    assert next(c for c in f["clases"] if c["recurso"] == "course_masterclass1")["a_mano"] is None
    assert (await db.execute(select(AccesoPersona))).scalars().all() == []
    assert await _todo_lo_que_ve(db, org, 21) == normal


async def test_la_ficha_dice_por_que_y_quien(db, org):
    await _montar(db, org)
    f = await AP.ficha(org.id, 21, db)
    por = {c["nombre"]: (c["ve"], c["por_que"]) for c in f["clases"]}
    assert por["Masterclass"] == (True, "Por su grupo «Programa nuevo»")
    assert por["Conversatieles"] == (False, "No está en «Beta»")
    f = await AP.poner(org.id, 21, "course_conversatie1", True, "Rosa", db)
    c = next(c for c in f["clases"] if c["nombre"] == "Conversatieles")
    assert c["ve"] and not c["normal"] and c["a_mano"]["por"] == "Rosa"


async def test_sin_publicar_y_equipo(db, org):
    await _montar(db, org)
    curso = (await db.execute(select(Course).where(Course.course_uuid == "course_conversatie1"))).scalars().first()
    await AP.poner(org.id, 21, "course_conversatie1", True, "Admin", db)
    curso.published = False
    db.add(curso)
    await db.commit()
    # Encendida a mano y luego despublicada: es un borrador, no se abre.
    assert not await _abre(db, 21, "course_conversatie1")
    with pytest.raises(AP.AccesoError):
        await AP.poner(org.id, 22, "course_conversatie1", True, "Admin", db)
    with pytest.raises(AP.AccesoError):
        await AP.poner(org.id, 23, "course_masterclass1", False, "Admin", db)  # un profe, no
    with pytest.raises(AP.AccesoError):
        await AP.poner(org.id, 21, "course_noexiste", True, "Admin", db)
    # Una fila vieja de quien ya es profe no le quita nada.
    db.add(AccesoPersona(org_id=org.id, user_id=23, recurso="course_masterclass1", ve=False))
    await db.commit()
    assert 23 not in await AP.mapa(db) and await _abre(db, 23, "course_masterclass1")


async def test_el_correo_de_un_canal(db, org):
    from src.services.notifications.broadcast import list_org_recipients

    await _montar(db, org)
    await AP.poner(org.id, 21, "community_charlabeta1", True, "Admin", db)
    await AP.poner(org.id, 22, "community_charlabeta1", False, "Admin", db)
    van = {e for e, _ in await list_org_recipients(org.id, db, grupos=[72], canal="community_charlabeta1")}
    assert van == {"u21@ejemplo.com"}
    assert {e for e, _ in await list_org_recipients(org.id, db, grupos=[72])} == {"u22@ejemplo.com"}


async def test_los_avisos_de_un_alumno(db, org):
    await _montar(db, org)
    db.add(AvisoMovil(user_id=21, endpoint="fcm:x"))
    db.add(AvisoMovilEnviado(user_id=21, clave="hecho:clase:1", tipo="clase", at="2026-12-24T17:00:00+00:00",
                             titulo="Tu clase empieza en 1 hora", texto="Masterclass · hoy 19:00"))
    db.add(AvisoMovilEnviado(user_id=21, clave="hecho:clase:0", tipo="clase", at="2026-12-17T17:00:00+00:00"))
    db.add(AvisoMovilEnviado(user_id=21, clave="clase:1", tipo="", at="2026-12-24T17:00:00+00:00"))  # la marca, no un aviso
    await db.commit()
    a = await AP.avisos(org.id, 21, db)
    assert a["moviles"] == 1 and len(a["enviados"]) == 2
    assert {e["texto"] for e in a["enviados"]} == {"Masterclass · hoy 19:00", ""}
    assert isinstance(a["campana"], list)


async def test_la_cabecera_de_sesion_caducada():
    from src.core.middleware.sesion import SesionCaducadaMiddleware

    async def probar(marcada: bool) -> list:
        salida = []

        async def app(scope, receive, send):
            if marcada:
                scope.setdefault("state", {})["sesion_caducada"] = True
            await send({"type": "http.response.start", "status": 200, "headers": [(b"a", b"b")]})

        async def send(m):
            salida.append(m)

        await SesionCaducadaMiddleware(app)({"type": "http"}, None, send)
        return salida[0]["headers"]

    assert (b"x-sesion-caducada", b"1") in await probar(True)
    assert await probar(False) == [(b"a", b"b")]
