"""La cuenta de auditoría (14/12/2026, certificación ARP): se crea desde el
panel, ve toda la escuela, no escribe en la comunidad y no cuenta en nada."""

import pytest

from src.db import usergroup_resources as _ugr  # noqa: F401  (registra las tablas)
from src.db import usergroup_user as _ugu  # noqa: F401
from src.db import usergroups as _ug  # noqa: F401
from src.db import metric_exclusion as _me  # noqa: F401
from src.db.communities import communities as _co  # noqa: F401
from src.services.equipo import auditores as A


def test_nombres_del_grupo():
    assert A.es_grupo_auditores("Auditores")
    assert A.es_grupo_auditores("auditoría")
    assert A.es_grupo_auditores("AUDITOR")
    assert not A.es_grupo_auditores("Alumnos")
    clave = A.contrasena_nueva()
    assert len(clave) == 14 and clave.count("-") == 2
    assert not set(clave.replace("-", "")) & set("0O1lI")


@pytest.mark.asyncio
async def test_crear_ver_y_quitar_la_cuenta(db):
    from sqlmodel import select

    from src.db.communities.communities import Community
    from src.db.metric_exclusion import MetricExclusion
    from src.db.user_organizations import UserOrganization
    from src.db.usergroup_resources import UserGroupResource
    from src.db.users import User
    from src.security.security import security_verify_password
    from src.services.panel.tandas import closer_solo_mira
    from src.services.panel.testers import ids_testers

    db.add(User(id=1, username="rida", first_name="Rida", last_name="", email="rida@x.nl", user_uuid="u1", creation_date="", update_date=""))
    db.add(UserOrganization(user_id=1, org_id=1, role_id=1, creation_date="", update_date=""))
    await db.commit()

    r = await A.crear_cuenta(1, "Certificaciones@ARPcertificate.com", "ARP", db)
    assert r["email"] == "certificaciones@arpcertificate.com" and r["login_url"].endswith("/login")
    uid = r["id"]
    u = await db.get(User, uid)
    assert security_verify_password(r["contrasena"], u.password)
    rol = (await db.execute(select(UserOrganization.role_id).where(UserOrganization.user_id == uid))).scalars().first()
    assert rol == 4
    assert await A.es_auditor(uid, 1, db)
    assert not await A.es_auditor(1, 1, db)
    assert uid in await ids_testers(1, db)
    fuera = (await db.execute(select(MetricExclusion.email))).scalars().all()
    assert "certificaciones@arpcertificate.com" in fuera
    assert [c["id"] for c in (await A.listar(1, db))["cuentas"]] == [uid]

    # Volver a crearla no duplica nada y cambia la contraseña.
    r2 = await A.crear_cuenta(1, "certificaciones@arpcertificate.com", "", db)
    assert r2["id"] == uid and r2["contrasena"] != r["contrasena"]
    assert len((await A.listar(1, db))["cuentas"]) == 1
    r3 = await A.nueva_contrasena(1, uid, db)
    u = await db.get(User, uid)
    assert security_verify_password(r3["contrasena"], u.password)

    # En un canal cerrado a un grupo, solo mira.
    db.add(Community(id=7, org_id=1, name="Victorias", community_uuid="community_v", public=False, creation_date="", update_date=""))
    db.add(UserGroupResource(usergroup_id=999, resource_uuid="community_v", org_id=1, creation_date="", update_date=""))
    await db.commit()
    assert await closer_solo_mira(uid, "community_v", db)
    assert not await closer_solo_mira(1, "community_v", db)

    # Con el correo de alguien del equipo, no; y su contraseña sigue igual.
    antes = (await db.get(User, 1)).password
    with pytest.raises(ValueError):
        await A.crear_cuenta(1, "rida@x.nl", "", db)
    assert (await db.get(User, 1)).password == antes

    await A.quitar_acceso(1, uid, db)
    assert not await A.es_auditor(uid, 1, db)
    assert (await A.listar(1, db))["cuentas"] == []


@pytest.mark.asyncio
async def test_la_cuenta_de_apple_y_google_escribe(db):
    from src.db.communities.communities import Community
    from src.services.panel.tandas import closer_solo_mira

    db.add(Community(id=8, org_id=1, name="Victorias", community_uuid="community_w", public=False, creation_date="", update_date=""))
    await db.commit()
    uid = (await A.crear_cuenta(1, "app@x.nl", "", db, revision=True))["id"]
    # Ve lo mismo que un auditor (sin candados, fuera de los números)…
    assert await A.es_auditor(uid, 1, db) and uid in await A.ids_auditores(1, db)
    # …pero escribe en la comunidad y entrega tareas.
    assert not await A.solo_mira(uid, 1, db)
    assert not await closer_solo_mira(uid, "community_w", db)
    assert [c["revision"] for c in (await A.listar(1, db))["cuentas"]] == [True]
    # Pasarla a auditoría la deja solo mirando.
    await A.crear_cuenta(1, "app@x.nl", "", db)
    assert await A.solo_mira(uid, 1, db) and await closer_solo_mira(uid, "community_w", db)
    assert [c["revision"] for c in (await A.listar(1, db))["cuentas"]] == [False]
