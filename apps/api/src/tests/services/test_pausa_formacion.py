"""La pausa de la formación (03/12/2026): una vez, 2 meses como mucho; cierra
las clases en directo y no la formación; alarga el camino y los 6 meses."""

import asyncio

import pytest
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlmodel import SQLModel, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.organization_config import OrganizationConfig
from src.db.pausa_formacion import PausaFormacion
from src.db.user_organizations import UserOrganization
from src.services.panel import camino as C
from src.services.panel import pausa_formacion as PF


def test_fechas():
    assert PF.dias_de("2026-12-01", "2026-12-31") == 31
    assert PF.estado_de("2026-12-01", "2026-12-31", "2026-11-30") == "programada"
    assert PF.estado_de("2026-12-01", "2026-12-31", "2026-12-31") == "activa"
    assert PF.estado_de("2026-12-01", "2026-12-31", "2027-01-01") == "terminada"
    assert PF.dias_pasados("2026-12-01", "2026-12-31", "2026-12-01") == 0
    assert PF.dias_pasados("2026-12-01", "2026-12-31", "2026-12-11") == 10
    assert PF.dias_pasados("2026-12-01", "2026-12-31", "2027-02-01") == 31
    assert PF.validar("2026-12-03", "2027-02-01", "2026-12-03") == ("2026-12-03", "2027-02-01")
    with pytest.raises(PF.PausaError):
        PF.validar("2026-12-03", "2027-02-02", "2026-12-03")  # 62 días
    with pytest.raises(PF.PausaError):
        PF.validar("2026-12-10", "2026-12-05", "2026-12-03")
    with pytest.raises(PF.PausaError):
        PF.validar("2026-11-01", "2026-11-20", "2026-12-03")
    assert PF.acceso_hasta("2026-08-31", 0) == "2027-02-28"
    assert PF.acceso_hasta("2026-09-10", 30) == "2027-04-09"
    assert PF.limpiar_whatsapp("+31 6 1234 5678") == "31612345678"
    assert PF.limpiar_whatsapp("0031612345678") == "31612345678"
    assert PF.limpiar_whatsapp("123") == ""


def test_el_camino_se_para():
    sin = C.semana_del_camino("2026-09-01", "2026-10-13")
    assert sin["semana"] == 7 and sin["termina"] == "2026-12-21"
    con = C.semana_del_camino("2026-09-01", "2026-10-13", pausa={"desde": "2026-10-06", "hasta": "2026-10-19"})
    assert con["estado"] == "en-pausa" and con["semana"] == 6 and con["termina"] == "2027-01-04"
    despues = C.semana_del_camino("2026-09-01", "2026-10-20", pausa={"desde": "2026-10-06", "hasta": "2026-10-19"})
    assert despues["semana"] == 6 and despues["estado"] == "en-curso"


def test_poner_cerrar_y_terminar(monkeypatch):
    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(
                lambda c: SQLModel.metadata.create_all(
                    c, tables=[PausaFormacion.__table__, UserOrganization.__table__, OrganizationConfig.__table__]
                )
            )
        fabrica = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
        hoy = {"v": "2026-12-03"}
        monkeypatch.setattr(PF, "_hoy", lambda: hoy["v"])
        async with fabrica() as db:
            db.add(UserOrganization(user_id=7, org_id=1, role_id=4, creation_date="", update_date=""))
            db.add(UserOrganization(user_id=8, org_id=1, role_id=5, creation_date="", update_date=""))
            db.add(OrganizationConfig(org_id=1, config={"salas": {"clase1": {"activo": True}}}, creation_date="", update_date=""))
            await db.commit()

            class U:
                id = 7
                is_superadmin = False

            with pytest.raises(PF.PausaError) as e:
                await PF.poner(1, 8, {"desde": "2026-12-03", "hasta": "2026-12-20"}, "Rida", 1, db)
            assert e.value.status == 404

            # Programada: aún no cierra nada, y quitarla la borra (no la gasta).
            await PF.poner(1, 7, {"desde": "2026-12-10", "hasta": "2027-01-10"}, "Rida", 1, db)
            assert not await PF.cierra(U(), "course_clase1", db)
            assert await PF.terminar(1, 7, "Rida", db) is None
            assert (await db.execute(select(PausaFormacion))).scalars().all() == []

            # Activa: cierra las clases en directo, no la formación.
            await PF.poner(1, 7, {"desde": "2026-12-01", "hasta": "2026-12-31", "motivo": "Viaje"}, "Rida", 1, db)
            assert await PF.cierra(U(), "course_clase1", db)
            assert not await PF.cierra(U(), "course_formacion", db)
            mia = await PF.mi_pausa(U(), db)
            assert mia["estado"] == "activa" and mia["hasta"] == "2026-12-31"

            # Cambiar el final sí; el principio de una pausa empezada, no.
            await PF.poner(1, 7, {"desde": "2026-12-03", "hasta": "2027-01-15"}, "Rida", 1, db)
            fila = (await db.execute(select(PausaFormacion))).scalars().one()
            assert fila.desde == "2026-12-01" and fila.hasta == "2027-01-15"

            # Terminar antes: el último día pasa a ser ayer y cuenta como usada.
            hoy["v"] = "2026-12-10"
            d = await PF.terminar(1, 7, "Rida", db)
            assert d["hasta"] == "2026-12-09" and d["estado"] == "terminada"
            assert not await PF.cierra(U(), "course_clase1", db)
            with pytest.raises(PF.PausaError) as e:
                await PF.poner(1, 7, {"desde": "2026-12-20", "hasta": "2026-12-30"}, "Rida", 1, db)
            assert e.value.status == 409
            assert (await PF.ver(1, 7, db))["puede"] is False
        await engine.dispose()

    asyncio.run(prueba())
