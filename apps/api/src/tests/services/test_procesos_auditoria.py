"""Los procesos de auditoría se crean una vez, en borrador, sin pisar nada."""

import asyncio

from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.ext.compiler import compiles
from sqlmodel import SQLModel, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.equipo import EquipoDocumento
from src.db.organization_config import OrganizationConfig
from src.db.organizations import Organization
from src.services.equipo import procesos_auditoria as P
from src.services.equipo.procesos import puede_ver


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


def test_los_textos_estan_bien():
    titulos = [t for _, t, _, _ in P.PROCESOS]
    assert len(titulos) == len(set(titulos))
    for seccion, titulo, resumen, texto in P.PROCESOS:
        assert seccion and titulo and resumen
        assert len(titulo) <= 200 and len(resumen) <= 300 and len(seccion) <= 80
        assert "## " in texto
        # Sin rayas: no es como escribe la escuela.
        assert "—" not in texto and "—" not in resumen


def test_se_crean_una_vez_en_borrador_y_no_pisan():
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
            # Uno que ya existía con el mismo título: no se toca.
            db.add(EquipoDocumento(org_id=org.id, titulo="Pausa de la formación", seccion="Mía", texto="lo mío", orden=5))
            await db.commit()

            assert await P.crear_si_toca(db) == [org.id]
            docs = (await db.execute(select(EquipoDocumento))).scalars().all()
            assert len(docs) == len(P.PROCESOS)
            mio = [d for d in docs if d.titulo == "Pausa de la formación"]
            assert len(mio) == 1 and mio[0].texto == "lo mío"
            nuevos = [d for d in docs if d.creado_por == P.AUTOR]
            assert all(d.visible == "asignados" for d in nuevos)
            assert all(min(x.orden for x in nuevos) > 5 for _ in [0])
            # Borrador: el equipo no lo ve, los administradores sí.
            assert not puede_ver(nuevos[0], 7, admin=False)
            assert puede_ver(nuevos[0], 7, admin=True)

            # Segunda vez: nada.
            assert await P.crear_si_toca(db) == []
            assert len((await db.execute(select(EquipoDocumento))).scalars().all()) == len(P.PROCESOS)

    asyncio.run(prueba())
