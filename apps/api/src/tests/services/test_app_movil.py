"""La app de la escuela (14/12/2026): borrar la cuenta desde dentro y los
archivos de los enlaces que abren la app."""

from unittest.mock import patch

import pytest
from fastapi import HTTPException

from src.db import avisos_movil as _am  # noqa: F401  (registra la tabla)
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
