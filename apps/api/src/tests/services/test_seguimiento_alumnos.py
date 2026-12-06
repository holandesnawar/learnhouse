"""Las notas internas de seguimiento de cada alumno, semana a semana
(03/12/2026): una por alumno y semana, se cambian, y vacía se borra."""

import asyncio

import pytest
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlmodel import SQLModel, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.seguimiento_alumno import SeguimientoAlumno
from src.db.user_organizations import UserOrganization
from src.services.equipo import seguimiento_alumnos as SA


def test_lunes_y_vacia():
    assert SA.lunes_de("2026-12-03") == "2026-11-30"
    assert SA.lunes_de("2026-12-06") == "2026-11-30"
    assert SA.lunes_de("nada") == ""
    assert SA.vacia("", "", "", "")
    assert not SA.vacia("", "", "", "bien")


def test_guardar_cambiar_y_borrar():
    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(
                lambda c: SQLModel.metadata.create_all(c, tables=[SeguimientoAlumno.__table__, UserOrganization.__table__])
            )
        fabrica = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
        async with fabrica() as db:
            db.add(UserOrganization(user_id=7, org_id=1, role_id=4, creation_date="", update_date=""))
            db.add(UserOrganization(user_id=8, org_id=1, role_id=5, creation_date="", update_date=""))
            await db.commit()

            n = await SA.guardar(1, 7, "2026-12-03", {"estado": "atencion", "como_va": " Le cuesta hablar ", "preocupa": "El examen"}, "Rida", 1, db)
            assert n["semana"] == "2026-11-30" and n["como_va"] == "Le cuesta hablar" and n["estado"] == "atencion"
            # La misma semana se cambia, no se repite.
            await SA.guardar(1, 7, "2026-12-05", {"estado": "regular", "necesita": "Más práctica"}, "Rida", 1, db)
            filas = (await db.execute(select(SeguimientoAlumno))).scalars().all()
            assert len(filas) == 1 and filas[0].estado == "regular" and filas[0].necesita == "Más práctica"
            # Vacía = se borra.
            assert await SA.guardar(1, 7, "2026-11-30", {}, "Rida", 1, db) is None
            assert (await db.execute(select(SeguimientoAlumno))).scalars().all() == []

            with pytest.raises(SA.SeguimientoError):
                await SA.guardar(1, 7, "2026-11-30", {"estado": "fatal"}, "Rida", 1, db)
            with pytest.raises(SA.SeguimientoError) as e:
                await SA.guardar(1, 8, "2026-11-30", {"como_va": "x"}, "Rida", 1, db)
            assert e.value.status == 404
        await engine.dispose()

    asyncio.run(prueba())


def test_el_monitor_escribe_su_propia_nota():
    """06/12/2026: el monitor añade la suya, con su nombre y su fecha, sin
    tocar la de la dirección; cada monitor la suya."""

    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(
                lambda c: SQLModel.metadata.create_all(c, tables=[SeguimientoAlumno.__table__, UserOrganization.__table__])
            )
        fabrica = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
        async with fabrica() as db:
            db.add(UserOrganization(user_id=7, org_id=1, role_id=4, creation_date="", update_date=""))
            await db.commit()

            await SA.guardar(1, 7, "2026-12-03", {"como_va": "Va bien"}, "Rida", 1, db)
            m = await SA.guardar(1, 7, "2026-12-03", {"como_va": "En el Spreekclub habla poco"}, "Miguel", 9, db, como_monitor=True)
            assert m["tipo"] == "monitor" and m["por"] == "Miguel" and m["creado_at"]
            # Otra vez el mismo monitor: cambia la suya, no crea otra.
            await SA.guardar(1, 7, "2026-12-04", {"necesita": "Más confianza"}, "Miguel", 9, db, como_monitor=True)
            # Otro monitor, otra nota.
            await SA.guardar(1, 7, "2026-12-04", {"como_va": "Bien"}, "Tom", 10, db, como_monitor=True)
            # La dirección cambia la suya sin tocar las del monitor.
            await SA.guardar(1, 7, "2026-12-04", {"como_va": "Mejor"}, "Rida", 1, db)
            filas = (await db.execute(select(SeguimientoAlumno))).scalars().all()
            assert len(filas) == 3
            por = {(f.tipo or "", f.por_id): f for f in filas}
            assert por[("", 1)].como_va == "Mejor"
            assert por[("monitor", 9)].necesita == "Más confianza" and por[("monitor", 9)].como_va == ""
            assert por[("monitor", 10)].como_va == "Bien"
            # El monitor borra la suya y la de la dirección sigue.
            assert await SA.guardar(1, 7, "2026-11-30", {}, "Miguel", 9, db, como_monitor=True) is None
            assert len((await db.execute(select(SeguimientoAlumno))).scalars().all()) == 2
        await engine.dispose()

    asyncio.run(prueba())
