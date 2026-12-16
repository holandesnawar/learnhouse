"""Carpetas de Procesos: crear vacías, cambiar el nombre (arrastra lo de dentro) y borrar."""

import asyncio

import pytest
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.ext.compiler import compiles
from sqlmodel import SQLModel, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.equipo import EquipoDocumento
from src.db.organization_config import OrganizationConfig
from src.db.organizations import Organization
from src.services.equipo import carpetas_procesos as C
from src.services.equipo.equipo import EquipoError


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


def test_rutas_puras():
    assert C.limpiar(" alumnos/ Consultas  /") == "alumnos / Consultas"
    assert C.dentro_de("Alumnos / Consultas / Privadas", "alumnos / consultas")
    assert not C.dentro_de("Alumnos / Consultas2", "Alumnos / Consultas")
    assert C.cambiar_prefijo("Alumnos / Consultas / Privadas", "Alumnos / Consultas", "Ayuda") == "Ayuda / Privadas"


def test_crear_renombrar_y_borrar():
    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        tablas = [t.__table__ for t in (Organization, OrganizationConfig, EquipoDocumento)]
        async with engine.begin() as conn:
            await conn.run_sync(lambda c: SQLModel.metadata.create_all(c, tables=tablas))
        fab = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
        async with fab() as db:
            org = Organization(name="N", slug="n", email="a@b.c", org_uuid="org_x", creation_date="", update_date="")
            db.add(org)
            await db.flush()
            db.add(OrganizationConfig(org_id=org.id, config={}, creation_date="", update_date=""))
            db.add(EquipoDocumento(org_id=org.id, titulo="Alta", seccion="Alumnos / Entrada", texto=""))
            db.add(EquipoDocumento(org_id=org.id, titulo="Otro", seccion="Ventas", texto=""))
            await db.commit()

            assert await C.crear(org.id, "Ventas / Llamadas", db) == ["Ventas / Llamadas"]
            with pytest.raises(EquipoError):
                await C.crear(org.id, "ventas / llamadas", db)
            # Cambiar el nombre de «Alumnos» se lleva el proceso de dentro.
            await C.renombrar(org.id, "Alumnos", "Alumnado", db)
            docs = {d.titulo: d.seccion for d in (await db.execute(select(EquipoDocumento))).scalars().all()}
            assert docs["Alta"] == "Alumnado / Entrada"
            # Mover una carpeta dentro de otra.
            await C.renombrar(org.id, "Ventas / Llamadas", "Alumnado / Llamadas", db)
            assert "Alumnado / Llamadas" in await C.listar(org.id, db)
            # No se puede meter una carpeta dentro de sí misma ni pisar otra.
            with pytest.raises(EquipoError):
                await C.renombrar(org.id, "Alumnado", "Alumnado / Entrada / X", db)
            with pytest.raises(EquipoError):
                await C.renombrar(org.id, "Alumnado / Llamadas", "Ventas", db)
            # Borrar: solo vacías.
            with pytest.raises(EquipoError):
                await C.borrar(org.id, "Alumnado", db)
            assert await C.borrar(org.id, "Alumnado / Llamadas", db) == ["Alumnado"]

    asyncio.run(prueba())
