"""El proceso del monitor: se crea una vez, en borrador, y sus mensajes son
los mismos que el botón WhatsApp de Seguimiento."""

import asyncio
import re
from pathlib import Path

from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.ext.compiler import compiles
from sqlmodel import SQLModel, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.equipo import EquipoDocumento
from src.db.organization_config import OrganizationConfig
from src.db.organizations import Organization
from src.services.equipo import procesos_monitor as M


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


def test_los_mensajes_son_los_del_boton():
    ts = Path(__file__).resolve().parents[4] / "web" / "lib" / "nawar" / "mensajesMonitor.ts"
    if not ts.exists():
        return
    textos = re.findall(r"texto:\s*'((?:[^'\\]|\\.)*)'", ts.read_text(encoding="utf-8"))
    assert len(textos) >= 6
    for t in textos:
        t = t.replace("\\n", "\n").replace("\\'", "'").replace("{nombre}", "[nombre]").replace("{yo}", "[tu nombre]")
        assert t in M.TEXTO, t[:60]
    assert "—" not in M.TEXTO


def test_se_crea_una_vez_en_borrador():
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
            await db.commit()

            assert await M.crear_si_toca(db) == [org.id]
            assert await M.crear_si_toca(db) == []
            docs = (await db.execute(select(EquipoDocumento))).scalars().all()
            assert len(docs) == 1
            d = docs[0]
            assert d.titulo == M.TITULO and d.seccion == M.CARPETA and d.visible == "asignados"

    asyncio.run(prueba())
