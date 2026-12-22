"""Permisos y datos que se mandan (22/12/2026): qué parte de la configuración,
de las demás personas y del contenido le llega a cada uno. En cada caso, que
quien no debe no pueda y que quien sí debe siga pudiendo."""

import io
import re
from datetime import datetime
from pathlib import Path

import pytest
from fastapi import HTTPException, UploadFile
from sqlmodel import select
from starlette.datastructures import Headers
from starlette.requests import Request

from src.db.communities.communities import Community
from src.db.communities.discussions import Discussion
from src.db.courses.activities import Activity, ActivitySubTypeEnum, ActivityTypeEnum
from src.db.courses.chapter_activities import ChapterActivity
from src.db.direct_messages import DirectMessage, DirectThread
from src.db.organization_config import OrganizationConfig
from src.db.resource_authors import ResourceAuthor, ResourceAuthorshipEnum, ResourceAuthorshipStatusEnum
from src.db.roles import Role, RoleTypeEnum
from src.db.user_organizations import UserOrganization
from src.db.usergroup_resources import UserGroupResource
from src.db.usergroup_user import UserGroupUser
from src.db.usergroups import UserGroup
from src.db.users import AnonymousUser, PublicUser, User, UserUpdate, UserUpdatePassword
from src.security.security import security_hash_password
from src.services.orgs import config_publica as CP
from src.tests.conftest import USER_RIGHTS

AHORA = str(datetime.now())


def _req(ver_como=False) -> Request:
    r = Request({"type": "http", "method": "GET", "path": "/", "headers": [], "query_string": b""})
    r.state.ver_como = ver_como
    return r


async def _persona(db, org, uid, rol, nombre="Ana", password="x"):
    """Una cuenta con ese rol (4 alumno, 5 profe, 6 closer)."""
    if (await db.execute(select(Role).where(Role.id == rol))).scalars().first() is None:
        db.add(Role(id=rol, name=f"Rol {rol}", org_id=org.id, role_type=RoleTypeEnum.TYPE_ORGANIZATION,
                    role_uuid=f"role_{rol}", rights=USER_RIGHTS.model_dump(), creation_date=AHORA, update_date=AHORA))
        await db.commit()
    u = User(id=uid, username=f"u{uid}", first_name=nombre, last_name="Prueba", email=f"u{uid}@ejemplo.com",
             password=password, user_uuid=f"user_{uid}", creation_date=AHORA, update_date=AHORA)
    db.add(u)
    await db.commit()
    db.add(UserOrganization(user_id=uid, org_id=org.id, role_id=rol, creation_date=AHORA, update_date=AHORA))
    await db.commit()
    return PublicUser(**u.model_dump())


# ── La configuración ─────────────────────────────────────────────────────────
CONFIG = {
    "config_version": "2.0",
    "customization": {"general": {"color": "#1D0084"}, "events": [{"id": 1}], "roadmap": {"x": 1}, "otra": 1},
    "admin_toggles": {"members": {"signup_mode": "open"}},
    "salas": {"abc": {"activo": True}},
    "portadas": {"recursos": {}},
    "guion_llamada": {"texto": "interno"},
    "acceso_cerrado": {"7": {"motivo": "interno"}},
    "una_clave_nueva": {"x": 1},
}


def test_recortar():
    fuera = CP.recortar(CONFIG, CP.SIN)
    assert set(fuera) == {"config_version", "customization", "admin_toggles"}
    assert set(fuera["customization"]) == {"general"}
    dentro = CP.recortar(CONFIG, CP.DENTRO)
    assert set(dentro) == {"config_version", "customization", "admin_toggles", "salas", "portadas"}
    assert set(dentro["customization"]) == {"general", "events", "roadmap"}
    assert CP.recortar(CONFIG, CP.TODO) == CONFIG
    assert "guion_llamada" in CONFIG and "otra" in CONFIG["customization"]  # la original no se toca
    assert CP.recortar(None, CP.SIN) == {}


async def test_la_escuela_segun_quien_pregunta(db, org, admin_user, monkeypatch):
    from src.services.courses.activities import activities as A  # noqa: F401  (importa sin fallos)
    from src.services.orgs.orgs import get_organization_by_slug, get_organization_by_uuid, get_orgs_by_user

    guardado = {}
    monkeypatch.setattr("src.services.orgs.cache.get_cached_org_by_slug", lambda slug: guardado.get(slug))
    monkeypatch.setattr("src.services.orgs.cache.set_cached_org_by_slug", lambda slug, datos: guardado.update({slug: datos}))
    monkeypatch.setattr("src.services.orgs.cache.get_cached_org_config", lambda oid: None)
    monkeypatch.setattr("src.services.orgs.cache.set_cached_org_config", lambda oid, datos: None)
    db.add(OrganizationConfig(org_id=org.id, config=CONFIG, creation_date=AHORA, update_date=AHORA))
    await db.commit()
    alumno = await _persona(db, org, 40, 4)
    profe = await _persona(db, org, 50, 5)
    closer = await _persona(db, org, 60, 6)

    def claves(o):
        cfg = o.config["config"] if isinstance(o.config, dict) else o.config.config
        return set(cfg)

    # Dos vueltas: la primera sin copia en Redis y la segunda con ella. Quien
    # llena la copia (aquí, alguien sin sesión) no decide lo que ven los demás.
    for _ in range(2):
        anonimo = claves(await get_organization_by_slug(_req(), org.slug, db, AnonymousUser()))
        assert "guion_llamada" not in anonimo and "salas" not in anonimo and "customization" in anonimo
        for quien in (alumno, profe, closer):
            vistas = claves(await get_organization_by_slug(_req(), org.slug, db, quien))
            assert {"salas", "portadas", "resolved_features"} <= vistas
            assert not {"guion_llamada", "acceso_cerrado", "una_clave_nueva"} & vistas
        todas = claves(await get_organization_by_slug(_req(), org.slug, db, admin_user))
        assert set(CONFIG) <= todas
    assert "guion_llamada" in str(guardado[org.slug])  # la copia es la entera

    assert "guion_llamada" not in claves(await get_organization_by_uuid(_req(), org.org_uuid, db, alumno))
    assert "guion_llamada" in claves(await get_organization_by_uuid(_req(), org.org_uuid, db, admin_user))
    assert "guion_llamada" not in claves((await get_orgs_by_user(_req(), db, alumno.id))[0])
    assert "guion_llamada" in claves((await get_orgs_by_user(_req(), db, admin_user.id))[0])


def test_las_claves_que_lee_la_web_estan_en_alguna_lista():
    """Si una pantalla lee `org.config.config.<clave>` y no está en las listas de
    `config_publica.py`, un alumno la vería vacía: aquí se avisa."""
    web = Path(__file__).resolve().parents[4] / "web"
    if not (web / "components").exists():
        pytest.skip("sin la web al lado")
    leidas = set()
    for carpeta in ("app", "components", "lib", "services"):
        for f in (web / carpeta).rglob("*.ts*"):
            if "/app/admin/" in str(f):
                continue
            leidas |= set(re.findall(r"config\??\.config\??\.([a-zA-Z_]+)", f.read_text(errors="ignore")))
    assert leidas - CP.DE_LA_ESCUELA - CP.SOLO_ADMINISTRADORES == set()


# ── Los datos de las demás personas ──────────────────────────────────────────
async def _con_canal(db, org, autor_id, publico=True):
    canal = Community(id=5, name="General", description="", public=publico, org_id=org.id, community_uuid="community_a",
                      creation_date=AHORA, update_date=AHORA)
    db.add(canal)
    await db.commit()
    d = Discussion(id=9, title="Hola clase", content="", community_id=5, org_id=org.id, author_id=autor_id,
                   discussion_uuid="discussion_a", creation_date=AHORA, update_date=AHORA)
    db.add(d)
    await db.commit()
    return canal, d


async def test_publicaciones_y_autores_sin_correo(db, org, admin_user, course, activity):
    from src.services.communities.discussions import get_discussion
    from src.services.courses.contributors import get_course_contributors
    from src.services.courses.courses import get_course_meta

    alumno = await _persona(db, org, 40, 4)
    otro = await _persona(db, org, 41, 4, "Leo")
    await _con_canal(db, org, otro.id)
    leida = (await get_discussion(_req(), "discussion_a", alumno, db)).model_dump()
    assert leida["author"]["first_name"] == "Leo" and leida["author"]["user_uuid"] == "user_41"
    assert not {"email", "is_superadmin", "last_login_at", "details", "extra_metadata"} & set(leida["author"])

    db.add(ResourceAuthor(resource_uuid=course.course_uuid, user_id=otro.id, authorship=ResourceAuthorshipEnum.CREATOR,
                          authorship_status=ResourceAuthorshipStatusEnum.ACTIVE, creation_date=AHORA, update_date=AHORA))
    await db.commit()
    meta = (await get_course_meta(_req(), course.course_uuid, False, alumno, db)).model_dump()
    assert meta["authors"][0]["user"]["first_name"] == "Leo" and "email" not in meta["authors"][0]["user"]
    # La lista de colaboradores: el correo, solo a quien puede cambiar el curso.
    assert "email" not in (await get_course_contributors(_req(), course.course_uuid, alumno, db))[0]["user"]
    assert (await get_course_contributors(_req(), course.course_uuid, admin_user, db))[0]["user"]["email"] == "u41@ejemplo.com"


async def test_el_perfil_lleva_el_correo_solo_a_quien_toca(db, org, admin_user):
    from src.services.users.users import read_user_by_id, read_user_by_username, read_user_by_uuid

    alumno = await _persona(db, org, 40, 4)
    otro = await _persona(db, org, 41, 4, "Leo")
    profe = await _persona(db, org, 50, 5)
    for quien, correo in ((alumno, None), (profe, None), (otro, "u41@ejemplo.com"), (admin_user, "u41@ejemplo.com")):
        for perfil in (
            await read_user_by_id(_req(), db, quien, 41),
            await read_user_by_uuid(_req(), db, quien, "user_41"),
            await read_user_by_username(_req(), db, quien, "u41"),
        ):
            assert perfil.email == correo and perfil.first_name == "Leo"
            assert not {"is_superadmin", "extra_metadata", "signup_method"} & set(perfil.model_dump())


async def test_quien_esta_en_un_grupo(db, org, admin_user):
    from src.services.users.usergroups import get_users_linked_to_usergroup

    alumno = await _persona(db, org, 40, 4)
    profe = await _persona(db, org, 50, 5)
    db.add(UserGroup(id=30, name="Beta", description="", org_id=org.id, usergroup_uuid="ug", creation_date=AHORA, update_date=AHORA))
    db.add(UserGroupUser(usergroup_id=30, user_id=40, org_id=org.id, creation_date=AHORA, update_date=AHORA))
    await db.commit()
    with pytest.raises(HTTPException) as e:
        await get_users_linked_to_usergroup(_req(), db, alumno, 30)
    assert e.value.status_code == 403
    assert (await get_users_linked_to_usergroup(_req(), db, profe, 30))[0].email is None
    assert (await get_users_linked_to_usergroup(_req(), db, admin_user, 30))[0].email == "u40@ejemplo.com"


async def test_el_buscador_solo_ensena_los_canales_de_cada_uno(db, org, admin_user):
    from src.services.search.search import search_across_org

    alumno = await _persona(db, org, 40, 4)
    del_grupo = await _persona(db, org, 41, 4, "Leo")
    profe = await _persona(db, org, 50, 5)
    await _con_canal(db, org, del_grupo.id, publico=False)
    db.add(UserGroup(id=30, name="Beta", description="", org_id=org.id, usergroup_uuid="ug", creation_date=AHORA, update_date=AHORA))
    db.add(UserGroupResource(usergroup_id=30, resource_uuid="community_a", org_id=org.id, creation_date=AHORA, update_date=AHORA))
    db.add(UserGroupUser(usergroup_id=30, user_id=41, org_id=org.id, creation_date=AHORA, update_date=AHORA))
    await db.commit()

    async def ve(quien):
        mensajes = await search_across_org(_req(), quien, org.slug, "Hola", db)
        canales = await search_across_org(_req(), quien, org.slug, "General", db)
        return len(mensajes.discussions), len(canales.communities)

    assert await ve(alumno) == (0, 0)
    for quien in (del_grupo, profe, admin_user):
        assert await ve(quien) == (1, 1)
    personas = (await search_across_org(_req(), alumno, org.slug, "Leo", db)).users
    assert personas and "email" not in personas[0].model_dump()


# ── Lo que no está publicado y los candados ──────────────────────────────────
async def test_lo_no_publicado_solo_para_quien_edita(db, org, admin_user, course, chapter, activity):
    from src.services.courses.activities.activities import get_activities, get_activity, get_activityby_id
    from src.services.courses.activities.versioning import get_activity_state, get_activity_versions
    from src.services.courses.chapters import get_chapter, get_course_chapters
    from src.services.courses.courses import get_course_meta
    from src.services.courses.transfer.export_service import export_courses_batch

    alumno = await _persona(db, org, 40, 4)
    db.add(Activity(id=2, name="Borrador", activity_type=ActivityTypeEnum.TYPE_DYNAMIC,
                    activity_sub_type=ActivitySubTypeEnum.SUBTYPE_DYNAMIC_PAGE, content={"a": 1}, published=False,
                    org_id=org.id, course_id=course.id, activity_uuid="activity_borrador", creation_date=AHORA, update_date=AHORA))
    await db.commit()
    db.add(ChapterActivity(order=2, chapter_id=chapter.id, activity_id=2, course_id=course.id, org_id=org.id,
                           creation_date=AHORA, update_date=AHORA))
    await db.commit()

    async def codigo(cosa):
        try:
            await cosa
            return 200
        except HTTPException as e:
            return e.status_code

    assert await codigo(get_activity(_req(), "activity_borrador", alumno, db)) == 404
    assert await codigo(get_activityby_id(_req(), 2, alumno, db)) == 404
    assert await codigo(get_activity(_req(), "activity_borrador", admin_user, db)) == 200
    assert await codigo(get_activityby_id(_req(), 2, admin_user, db)) == 200
    assert await codigo(get_activity(_req(), "activity_test", alumno, db)) == 200

    for quien, n in ((alumno, 1), (admin_user, 2)):
        meta = await get_course_meta(_req(), course.course_uuid, True, quien, db)
        assert len(meta.chapters[0].activities) == n
        assert len((await get_course_chapters(_req(), course.id, db, quien, True))[0].activities) == n
        assert len((await get_chapter(_req(), chapter.id, quien, db)).activities) == n
        assert len(await get_activities(_req(), chapter.id, quien, db)) == 1

    # Historial de una clase y exportar el curso: solo quien lo edita.
    assert await codigo(get_activity_versions(_req(), "activity_test", alumno, db)) == 403
    assert await codigo(get_activity_state(_req(), "activity_test", alumno, db)) == 403
    assert await codigo(get_activity_versions(_req(), "activity_test", admin_user, db)) == 200
    assert await codigo(export_courses_batch(_req(), [course.course_uuid], alumno, db)) == 403


async def test_el_candado_vale_tambien_por_id_y_por_modulo(db, org, admin_user, course, chapter, activity):
    from src.services.courses.activities.activities import get_activities, get_activityby_id

    alumno = await _persona(db, org, 40, 4)
    activity.lock_type = "restricted"
    activity.content = {"secreto": 1}
    db.add(activity)
    await db.commit()
    for lista in (await get_activities(_req(), chapter.id, alumno, db), [await get_activityby_id(_req(), activity.id, alumno, db)]):
        assert lista[0].is_locked and lista[0].content == {}
    assert (await get_activityby_id(_req(), activity.id, admin_user, db)).content == {"secreto": 1}


# ── La cuenta ────────────────────────────────────────────────────────────────
async def test_uno_mismo_no_cambia_su_correo(db, org, admin_user):
    from src.services.users.users import update_user

    alumno = await _persona(db, org, 40, 4)
    datos = {"username": "u40", "first_name": "Ana María", "last_name": "Prueba"}
    # Guardar su nombre con el correo de siempre funciona (la pantalla lo manda).
    assert (await update_user(_req(), db, 40, alumno, UserUpdate(email="U40@ejemplo.com", **datos))).first_name == "Ana María"
    with pytest.raises(HTTPException) as e:
        await update_user(_req(), db, 40, alumno, UserUpdate(email="nuevo@ejemplo.com", **datos))
    assert e.value.status_code == 403 and "escríbenos" in e.value.detail
    assert (await db.get(User, 40)).email == "u40@ejemplo.com"
    # El administrador sí puede cambiar el suyo.
    propio = UserUpdate(username="admin", first_name="A", last_name="B", email="otro@test.com")
    assert (await update_user(_req(), db, admin_user.id, admin_user, propio)).email == "otro@test.com"


async def test_cambiar_la_contrasena_cierra_las_sesiones_de_antes(db, org):
    from src.services.users.users import update_user_password

    alumno = await _persona(db, org, 40, 4, password=security_hash_password("Antigua-2026!"))
    await update_user_password(_req(), db, alumno, 40, UserUpdatePassword(old_password="Antigua-2026!", new_password="Nueva-2026-larga!"))
    cuando = (await db.get(User, 40)).password_changed_at
    assert cuando is not None and cuando.tzinfo is None and cuando.microsecond == 0


# ── Subidas y avisos ─────────────────────────────────────────────────────────
class _Contador(io.BytesIO):
    leido = 0

    def read(self, n=-1):
        trozo = super().read(n)
        self.leido += len(trozo)
        return trozo


def _archivo(nombre, tipo, peso, principio=b""):
    f = _Contador(principio + b"0" * (peso - len(principio)))
    return f, UploadFile(file=f, filename=nombre, headers=Headers({"content-type": tipo}))


async def test_una_subida_enorme_no_se_carga_entera(monkeypatch):
    from src.security.file_validation import validate_upload
    from src.services.communities import attachments as AD

    f, subida = _archivo("a.pdf", "application/pdf", 5000, b"%PDF-")
    with pytest.raises(HTTPException) as e:
        validate_upload(subida, ["document"], max_size=100)
    assert e.value.status_code == 413 and f.leido == 101
    f, subida = _archivo("a.pdf", "application/pdf", 100, b"%PDF-")
    assert len(validate_upload(subida, ["document"], max_size=100)[1]) == 100

    monkeypatch.setattr(AD, "MAX_IMAGE_BYTES", 100)
    monkeypatch.setattr(AD, "MAX_AUDIO_BYTES", 100)
    for nombre, tipo, principio in (("a.jpg", "image/jpeg", b"\xff\xd8\xff"), ("a.m4a", "audio/mp4", b"")):
        f, subida = _archivo(nombre, tipo, 5000, principio)
        with pytest.raises(HTTPException):
            await AD.upload_attachment(subida, "org_test")
        assert f.leido <= 101


def test_solo_servicios_de_avisos_conocidos():
    from src.services.avisos_movil.avisos_movil import es_servicio_de_avisos as ok

    for bueno in (
        "https://fcm.googleapis.com/fcm/send/abc",
        "https://web.push.apple.com/QGx",
        "https://updates.push.services.mozilla.com/wpush/v2/abc",
        "https://wns2-am3p.notify.windows.com/w/?token=abc",
    ):
        assert ok(bueno)
    for malo in ("http://fcm.googleapis.com/x", "https://ejemplo.com/x", "https://fcm.googleapis.com.ejemplo.com/x",
                 "https://fcm.googleapis.com:8443/x", "https://a@fcm.googleapis.com/x", "https://localhost/x", "x"):
        assert not ok(malo)


# ── Encuestas y recuentos de un canal que no se ve ───────────────────────────
async def test_encuesta_y_recuento_solo_de_canales_que_ves(db, org, admin_user):
    from src.services.communities.comments import get_comment_count
    from src.services.communities.engagement import poll_results, vote_poll

    alumno = await _persona(db, org, 40, 4)
    del_grupo = await _persona(db, org, 41, 4, "Leo")
    await _con_canal(db, org, 41, publico=False)
    db.add(UserGroup(id=30, name="Beta", description="", org_id=org.id, usergroup_uuid="ug", creation_date=AHORA, update_date=AHORA))
    db.add(UserGroupResource(usergroup_id=30, resource_uuid="community_a", org_id=org.id, creation_date=AHORA, update_date=AHORA))
    db.add(UserGroupUser(usergroup_id=30, user_id=41, org_id=org.id, creation_date=AHORA, update_date=AHORA))
    await db.commit()
    for cosa in (
        lambda: vote_poll("discussion_a", 0, _req(), alumno, db),
        lambda: poll_results("discussion_a", _req(), alumno, db),
        lambda: get_comment_count("discussion_a", _req(), alumno, db),
    ):
        with pytest.raises(HTTPException) as e:
            await cosa()
        assert e.value.status_code == 403
    assert (await vote_poll("discussion_a", 1, _req(), del_grupo, db)).my_vote == 1
    assert (await poll_results("discussion_a", _req(), admin_user, db)).total == 1
    assert await get_comment_count("discussion_a", _req(), del_grupo, db) == 0


# ── «Ver como» ───────────────────────────────────────────────────────────────
async def test_ver_como_no_deja_nada_por_leido(db, org, admin_user):
    from src.db.novedades import Novedad, NovedadLeida
    from src.routers import messages as M
    from src.routers import novedades as RN

    alumno = await _persona(db, org, 40, 4)

    async def hilos():
        return (await db.execute(select(DirectThread))).scalars().all()

    # Sin conversación todavía: mirar no se la abre.
    assert await M.api_unread(_req(True), alumno, db) == {"unread": 0}
    assert await M.api_threads(_req(True), alumno, db) == []
    assert (await M.api_my_thread(_req(True), alumno, db)).messages == []
    assert await hilos() == []

    # Con un mensaje del equipo: el alumno lo lee; quien mira como él, no.
    db.add(DirectThread(id=3, org_id=org.id, student_id=40, created_at="2026-12-01T10:00:00", last_message_at="2026-12-01T10:00:00"))
    await db.commit()
    db.add(DirectMessage(thread_id=3, author_id=admin_user.id, body="Hola", created_at="2026-12-01T10:00:00"))
    await db.commit()
    assert (await M.api_thread(_req(True), 3, True, alumno, db)).messages[0].body == "Hola"
    assert (await M.api_unread(_req(True), alumno, db))["unread"] == 1
    await M.api_thread(_req(), 3, True, alumno, db)
    assert (await M.api_unread(_req(), alumno, db))["unread"] == 0

    db.add(Novedad(id=8, org_id=org.id, titulo="Nueva", publicada_at="2026-12-04T10:00:00+00:00", para="todos",
                   autor_id=admin_user.id, created_at="2026-12-04T10:00:00+00:00"))
    await db.commit()
    await RN.api_una(_req(True), org.id, 8, alumno, db)
    assert (await db.execute(select(NovedadLeida))).scalars().all() == []
    await RN.api_una(_req(), org.id, 8, alumno, db)
    assert len((await db.execute(select(NovedadLeida))).scalars().all()) == 1


def test_solo_mira_lo_dice_la_sesion():
    from src.security.auth import solo_mira

    assert solo_mira(_req(True)) and not solo_mira(_req())
    sin_marca = Request({"type": "http", "method": "GET", "path": "/", "headers": []})
    assert not solo_mira(sin_marca)
