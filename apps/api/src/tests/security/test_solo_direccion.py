"""Lo que solo toca la dirección y quién ve un curso sin grupos (22/12/2026)."""

from pathlib import Path
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from src.db.user_organizations import UserOrganization
from src.security.solo_direccion import es_direccion, solo_direccion


@pytest.mark.asyncio
async def test_solo_administradores(db):
    for uid, rol in ((21, 1), (22, 2), (23, 5), (24, 4)):
        db.add(UserOrganization(user_id=uid, org_id=1, role_id=rol, creation_date="", update_date=""))
    await db.commit()
    assert await es_direccion(21, db) and await es_direccion(22, db)
    assert not await es_direccion(23, db) and not await es_direccion(24, db)
    assert not await es_direccion(99, db) and not await es_direccion(0, db)
    with pytest.raises(HTTPException) as e:
        await solo_direccion(SimpleNamespace(id=24), db)
    assert e.value.status_code == 403
    assert (await solo_direccion(SimpleNamespace(id=21), db)).id == 21


def test_las_rutas_llevan_la_puerta():
    from src.router import v1_router

    def lleva(ruta):
        return any(getattr(d.call, "__name__", "") == "solo_direccion" for d in ruta.dependant.dependencies)

    vistas = [r for r in v1_router.routes if "/ai/" in getattr(r, "path", "") or "/courses/migrate/" in getattr(r, "path", "")]
    assert len(vistas) > 8 and all(lleva(r) for r in vistas)


def test_los_permisos_se_miran_sobre_la_ruta_de_verdad(tmp_path, monkeypatch):
    import src.routers.local_content as LC

    monkeypatch.setattr(LC, "CONTENT_DIR", tmp_path)
    (tmp_path / "privado").mkdir()
    (tmp_path / "privado" / "a.txt").write_text("x")
    for escrita in ("privado/a.txt", "./privado/a.txt", "x/../privado/a.txt", "%70rivado/a.txt", "%2570rivado/a.txt"):
        r = LC._validate_content_path(escrita)
        if r is not None:
            assert LC._relativa(Path(r)).split("/")[0] == "privado"
