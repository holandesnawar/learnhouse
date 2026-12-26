"""El proceso del Spreek Club se crea una vez, en borrador, junto a los demás."""

import asyncio

from src.services.equipo import procesos_equipo, procesos_spreekclub as P
from src.tests.services.test_procesos_equipo import (
    AsyncSession, EquipoDocumento, Organization, OrganizationConfig, SQLModel, async_sessionmaker, create_async_engine, select,
)


def test_se_crea_una_vez_y_no_quita_la_marca_de_los_otros():
    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        tablas = [t.__table__ for t in (Organization, OrganizationConfig, EquipoDocumento)]
        async with engine.begin() as conn:
            await conn.run_sync(lambda c: SQLModel.metadata.create_all(c, tables=tablas))
        async with async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)() as db:
            org = Organization(name="Nawar", slug="n", email="a@b.c", org_uuid="org_x", creation_date="", update_date="")
            db.add(org)
            await db.flush()
            db.add(OrganizationConfig(org_id=org.id, config={}, creation_date="", update_date=""))
            await db.commit()
            assert await procesos_equipo.crear_si_toca(db) == [org.id]
            assert await P.crear_si_toca(db) == [org.id]
            assert await P.crear_si_toca(db) == [] and await procesos_equipo.crear_si_toca(db) == []
            d = (await db.execute(select(EquipoDocumento).where(EquipoDocumento.titulo == P.TITULO))).scalars().all()
            assert len(d) == 1 and d[0].visible == "asignados" and d[0].seccion.endswith("Clases en directo")

    asyncio.run(prueba())


def test_texto_limpio():
    assert "—" not in P.TEXTO and "## Paso a paso" in P.TEXTO and "## Está bien hecho cuando" in P.TEXTO
