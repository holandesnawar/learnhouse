"""«Lo que tienes que hacer» (23/12/2026): services/equipo/hoy.py."""

import json
from types import SimpleNamespace

import pytest

from src.services.equipo import hoy as H

ADMIN, PAUL, LUNA = 1, 2, 3
COLS = [{"id": 1, "orden": 1}, {"id": 2, "orden": 2}, {"id": 3, "orden": 3}]


def _t(i, col, estado, vence=""):
    return {"id": i, "titulo": f"Les {i}", "columna_id": col, "estado": estado, "vence": vence, "orden": i}


def test_modulo_de():
    m = H.modulo_de({"id": 9, "titulo": "Module 01"}, [_t(1, 3, "hecho"), _t(2, 1, "por_hacer"), _t(3, 2, "en_marcha")], COLS, "2026-12-23")
    assert (m["total"], m["hechas"], m["vencidas"]) == (3, 1, 0)
    assert m["siguiente"]["id"] == 3  # lo que ya está en marcha, antes
    m = H.modulo_de({"id": 9, "titulo": ""}, [_t(2, 1, "por_hacer", "2026-12-20"), _t(3, 2, "en_marcha")], COLS, "2026-12-23")
    assert m["siguiente"]["id"] == 2 and m["vencidas"] == 1  # con fecha, primero
    assert H.modulo_de({"id": 9, "titulo": ""}, [], COLS, "2026-12-23")["siguiente"] is None


def test_es_su_modulo():
    assert H.es_su_modulo([{"id": 2}], 2)
    assert not H.es_su_modulo([{"id": 2, "editar": False}], 2)
    assert not H.es_su_modulo([{"id": 2, "oculto": True}], 2)
    assert not H.es_su_modulo([{"id": 3}], 2)


@pytest.fixture
async def db():
    from sqlalchemy.dialects.postgresql import JSONB
    from sqlalchemy.ext.asyncio import create_async_engine
    from sqlalchemy.ext.compiler import compiles
    from sqlmodel import SQLModel
    from sqlmodel.ext.asyncio.session import AsyncSession

    from src.db.equipo import EquipoDocumento
    from src.db.organizations import Organization
    from src.db.produccion import ProdColumna, ProdCurso, ProdTablero, ProdTarjeta
    from src.db.roles import Role
    from src.db.user_organizations import UserOrganization
    from src.db.usergroup_user import UserGroupUser
    from src.db.usergroups import UserGroup
    from src.db.users import User

    compiles(JSONB, "sqlite")(lambda *a, **k: "JSON")
    motor = create_async_engine("sqlite+aiosqlite://")
    tablas = [t.__table__ for t in (User, Role, Organization, UserOrganization, UserGroup, UserGroupUser, EquipoDocumento, ProdCurso, ProdTablero, ProdColumna, ProdTarjeta)]
    async with motor.begin() as c:
        await c.run_sync(lambda s: SQLModel.metadata.create_all(s, tables=tablas))
    async with AsyncSession(motor, expire_on_commit=False) as s:
        s.add(Organization(id=1, name="N", slug="n", email="n@e.com", org_uuid="org_1", creation_date="", update_date=""))
        for uid, nombre, rol in ((ADMIN, "Rida", 1), (PAUL, "Paul", 5), (LUNA, "Luna", 5)):
            s.add(User(id=uid, username=nombre.lower(), first_name=nombre, last_name="", email=f"{nombre}@e.com", password="x", user_uuid=f"u{uid}"))
            s.add(UserOrganization(user_id=uid, org_id=1, role_id=rol, creation_date="", update_date=""))
        s.add(ProdCurso(id=1, org_id=1, nombre="A1-A2"))
        s.add(ProdTablero(id=1, org_id=1, curso_id=1, titulo="Module 01", compartido=json.dumps([{"id": LUNA, "editar": True, "oculto": True}])))
        s.add(ProdTablero(id=2, org_id=1, curso_id=1, titulo="YouTube"))
        for i in (1, 2):
            for n in (1, 2, 3):
                s.add(ProdColumna(id=i * 10 + n, org_id=1, tablero_id=i, titulo=str(n), orden=n))
        s.add(ProdTarjeta(id=1, org_id=1, tablero_id=1, columna_id=11, titulo="Les 1", asignados=json.dumps([{"id": PAUL}])))
        s.add(ProdTarjeta(id=2, org_id=1, tablero_id=1, columna_id=11, titulo="Encargo", asignados=json.dumps([{"id": PAUL, "por_id": ADMIN}])))
        s.add(ProdTarjeta(id=3, org_id=1, tablero_id=2, columna_id=21, titulo="Grabar", asignados=json.dumps([{"id": PAUL}])))
        s.add(EquipoDocumento(id=1, org_id=1, titulo="Dar clase", asignados=json.dumps({PAUL: "2026-12-01"}), created_at="2026-12-01"))
        await s.commit()
        yield s
    await motor.dispose()


async def test_asignar_un_modulo_le_sale_en_hoy(db):
    from src.services.equipo.equipo import EquipoError

    autor = SimpleNamespace(id=ADMIN, first_name="Rida", last_name="", username="rida", email="")
    antes = await H.resumen(1, PAUL, False, True, db)
    assert "equipo" not in antes and antes["yo"]["modulos"] == []
    await H.asignar_modulo(1, 1, PAUL, True, autor, db)
    yo = (await H.resumen(1, PAUL, False, True, db))["yo"]
    assert [m["titulo"] for m in yo["modulos"]] == ["Module 01"] and yo["modulos"][0]["total"] == 2
    # Lo suyo del módulo va en su barra; lo que le han puesto y lo de otro tablero, como tarea.
    assert sorted(t["titulo"] for t in yo["tareas"]) == ["Encargo", "Grabar"]
    assert [p["titulo"] for p in yo["procesos"]] == ["Dar clase"]
    # La revisión oculta de Luna sigue y no le sale como suya.
    todo = await H.resumen(1, ADMIN, True, False, db)
    assert [(p["nombre"], len(p["modulos"])) for p in todo["equipo"]] == [("Luna", 0), ("Paul", 1)]
    await H.asignar_modulo(1, 1, PAUL, False, autor, db)
    from src.db.produccion import ProdTablero

    assert [c["id"] for c in json.loads((await db.get(ProdTablero, 1)).compartido)] == [LUNA]
    with pytest.raises(EquipoError):
        await H.asignar_modulo(1, 1, 99, True, autor, db)
