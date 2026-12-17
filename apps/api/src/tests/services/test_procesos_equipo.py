"""Los procesos de ventas y cobros: se crean una vez, en borrador, en sus
carpetas, y no pisan uno que ya exista con el mismo título."""

import asyncio

from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.ext.compiler import compiles
from sqlmodel import SQLModel, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.equipo import EquipoDocumento
from src.db.organization_config import OrganizationConfig
from src.db.organizations import Organization
from src.services.equipo import procesos_equipo as P
from src.services.equipo.procesos_auditoria_textos import PROCESOS as AUDITORIA


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


def test_textos_limpios_y_sin_repetir_titulos():
    titulos = {t.lower() for _, t, _, _ in AUDITORIA}
    for carpeta, titulo, resumen, texto in P.PROCESOS:
        assert titulo.lower() not in titulos
        assert "—" not in texto and "## Paso a paso" in texto and "## Está bien hecho cuando" in texto
        assert " / " in carpeta and resumen


def test_se_crean_una_vez_en_borrador():
    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        tablas = [t.__table__ for t in (Organization, OrganizationConfig, EquipoDocumento)]
        async with engine.begin() as conn:
            await conn.run_sync(lambda c: SQLModel.metadata.create_all(c, tables=tablas))
        fab = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
        async with fab() as db:
            org = Organization(name="Nawar", slug="n", email="a@b.c", org_uuid="org_x", creation_date="", update_date="")
            db.add(org)
            await db.flush()
            db.add(OrganizationConfig(org_id=org.id, config={}, creation_date="", update_date=""))
            # Uno ya escrito a mano con el mismo título no se duplica.
            db.add(EquipoDocumento(org_id=org.id, titulo="La llamada de venta y el cierre", seccion="Ventas", texto="mío"))
            await db.commit()

            assert await P.crear_si_toca(db) == [org.id]
            assert await P.crear_si_toca(db) == []
            docs = (await db.execute(select(EquipoDocumento))).scalars().all()
            assert len(docs) == 3
            nuevos = [d for d in docs if d.creado_por == "Holandés Nawar"]
            assert len(nuevos) == 2
            assert all(d.visible == "asignados" and " / " in d.seccion for d in nuevos)

    asyncio.run(prueba())
