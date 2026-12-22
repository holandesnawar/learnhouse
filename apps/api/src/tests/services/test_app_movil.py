"""La app de la escuela (14/12/2026): borrar la cuenta desde dentro y los
archivos de los enlaces que abren la app."""

from unittest.mock import patch

import pytest
from fastapi import HTTPException

import src.router  # noqa: F401  (registra todas las tablas)
from src.services.app_movil import app_movil as APP


def test_archivos_de_enlaces(monkeypatch):
    monkeypatch.delenv("LEARNHOUSE_APPLE_TEAM_ID", raising=False)
    monkeypatch.delenv("LEARNHOUSE_ANDROID_SHA256", raising=False)
    assert APP.apple_app_site_association() is None and APP.assetlinks() is None
    monkeypatch.setenv("LEARNHOUSE_APPLE_TEAM_ID", "ab12cd34ef")
    d = APP.apple_app_site_association()["applinks"]["details"][0]
    assert d["appIDs"] == ["AB12CD34EF.com.holandesnawar.escuela"]
    assert APP.apple_app_site_association()["webcredentials"]["apps"] == ["AB12CD34EF.com.holandesnawar.escuela"]
    assert d["components"][-1] == {"/": "/*"} and all(c.get("exclude") for c in d["components"][:-1])
    huella = ":".join(["AB"] * 32)
    monkeypatch.setenv("LEARNHOUSE_ANDROID_SHA256", huella.lower() + ", no-vale")
    a = APP.assetlinks()[0]
    assert a["target"]["sha256_cert_fingerprints"] == [huella]
    monkeypatch.setenv("LEARNHOUSE_APPLE_TEAM_ID", "corto")
    assert APP.apple_app_site_association() is None


@pytest.mark.asyncio
async def test_borrar_mi_cuenta(db):
    from sqlmodel import select

    from src.db.avisos_movil import AvisoMovil
    from src.db.user_organizations import UserOrganization
    from src.db.users import User
    from src.security.security import security_hash_password

    clave = "Una-clave-123"
    db.add(User(id=7, username="ana", first_name="Ana", last_name="L", email="ana@x.nl", user_uuid="u7", password=security_hash_password(clave), creation_date="", update_date=""))
    db.add(UserOrganization(user_id=7, org_id=1, role_id=4, creation_date="", update_date=""))
    db.add(User(id=8, username="paul", first_name="Paul", last_name="", email="paul@x.nl", user_uuid="u8", password=security_hash_password(clave), creation_date="", update_date=""))
    db.add(UserOrganization(user_id=8, org_id=1, role_id=5, creation_date="", update_date=""))
    db.add(AvisoMovil(user_id=7, endpoint="fcm:tok"))
    await db.commit()

    class U:
        id = 7

    with pytest.raises(HTTPException) as e:
        await APP.borrar_mi_cuenta(None, U, "mal", db)
    assert e.value.status_code == 403 and await db.get(User, 7) is not None

    # Un profe no se borra desde la app.
    class P:
        id = 8

    with pytest.raises(HTTPException):
        await APP.borrar_mi_cuenta(None, P, clave, db)

    with patch.object(APP, "_avisar_a_los_administradores") as aviso:
        r = await APP.borrar_mi_cuenta(None, U, clave, db)
    assert r["ok"] and aviso.called
    assert (await db.execute(select(User).where(User.id == 7))).scalars().first() is None
    assert not (await db.execute(select(UserOrganization).where(UserOrganization.user_id == 7))).scalars().all()
    assert not (await db.execute(select(AvisoMovil).where(AvisoMovil.user_id == 7))).scalars().all()
    assert (await db.execute(select(User).where(User.id == 8))).scalars().first() is not None


@pytest.mark.asyncio
async def test_borrar_la_cuenta_borra_lo_suyo_y_no_lo_de_otros(db, tmp_path, monkeypatch):
    from sqlmodel import select


    from src.db.communities.discussion_comments import DiscussionComment
    from src.db.communities.discussions import Discussion
    from src.db.direct_messages import DirectMessage, DirectThread
    from src.db.moderacion import ModeracionBloqueo
    from src.db.resenas import Resena
    from src.db.tareas import TareaEntrega
    from src.db.users import User
    from src.services.app_movil import borrar_datos as BD

    monkeypatch.setattr(BD, "CONTENT_DIR", tmp_path)
    audio = tmp_path / "privado/tareas/o/a.webm"
    foto = tmp_path / "users/u7/avatars/f.png"
    for f in (audio, foto):
        f.parent.mkdir(parents=True)
        f.write_bytes(b"x")
    for uid in (7, 8):
        db.add(User(id=uid, username=f"p{uid}", first_name="P", last_name="", email=f"p{uid}@x.nl", user_uuid=f"u{uid}", password="", creation_date="", update_date=""))
        db.add(TareaEntrega(tarea_id=1, user_id=uid, texto="hoi", audio="privado/tareas/o/a.webm" if uid == 7 else ""))
        db.add(Resena(user_id=uid))
        db.add(DirectThread(id=uid, org_id=1, student_id=uid))
        db.add(DirectMessage(thread_id=uid, author_id=uid, body="hola"))
        db.add(Discussion(id=uid, title="t", community_id=1, org_id=1, author_id=uid, discussion_uuid=f"d{uid}", creation_date="", update_date=""))
    # Un comentario del que se queda en lo del que se va, y al revés.
    db.add(DiscussionComment(id=1, content="a", discussion_id=7, author_id=8, comment_uuid="c1", creation_date="", update_date=""))
    db.add(DiscussionComment(id=2, content="b", discussion_id=8, author_id=7, comment_uuid="c2", creation_date="", update_date=""))
    db.add(DiscussionComment(id=3, content="c", discussion_id=8, author_id=8, comment_uuid="c3", creation_date="", update_date=""))
    db.add(ModeracionBloqueo(org_id=1, user_id=8, bloqueado_id=7))
    await db.commit()

    archivos = await BD.borrar_datos(7, db)
    await db.commit()
    BD.quitar_archivos(archivos, "u7")

    async def ids(modelo, columna):
        return sorted((await db.execute(select(getattr(modelo, columna)))).scalars().all())

    assert await ids(TareaEntrega, "user_id") == [8] and await ids(Resena, "user_id") == [8]
    assert await ids(DirectThread, "student_id") == [8] and await ids(DirectMessage, "author_id") == [8]
    assert await ids(Discussion, "author_id") == [8] and await ids(DiscussionComment, "id") == [3]
    assert not await ids(ModeracionBloqueo, "id")
    assert not audio.exists() and not foto.exists()
    # Nada de fuera de privado/ se puede borrar por aquí.
    assert BD._archivo("../x") is None and BD._archivo("orgs/logo.png") is None and BD._archivo("privado/../orgs/l.png") is None


def test_todas_las_tablas_con_alumno_estan_pensadas():
    """Una tabla nueva con `user_id` sin clave ajena: o se borra, o se dice por qué no."""

    from sqlmodel import SQLModel

    from src.services.app_movil.borrar_datos import _SUELTAS

    # Se quedan a propósito (o no son de un alumno).
    fuera = {"moderacion_reporte", "estado_evento", "sorteo_puntos"}
    puestas = {n for n, _, _ in _SUELTAS}
    assert all(n in SQLModel.metadata.tables for n in puestas), puestas - set(SQLModel.metadata.tables)
    faltan = {
        t.name for t in SQLModel.metadata.sorted_tables
        if "user_id" in t.c and not t.c.user_id.foreign_keys and t.name not in puestas | fuera
    }
    assert not faltan, faltan
