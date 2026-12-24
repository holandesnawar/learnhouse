"""Los caminos del Panel único en los Procesos (24/12/2026)."""

import pytest
from sqlalchemy.ext.asyncio import AsyncSession as _AS  # noqa: F401
from sqlalchemy.ext.asyncio import create_async_engine
from sqlmodel import SQLModel, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.equipo import EquipoDocumento
from src.db.organization_config import OrganizationConfig
from src.services.equipo import procesos_auditoria_textos, procesos_equipo, procesos_monitor, procesos_para_hoy, procesos_spreekclub, rutas_panel as R


def test_repetirlo_no_cambia_nada_mas():
    for viejo, nuevo in R.CAMBIOS:
        assert R.poner(viejo) == nuevo or viejo in ("Sala de profesores → ",)
        assert R.poner(nuevo) == nuevo


def test_los_textos_del_codigo_ya_estan_al_dia():
    for m in (procesos_auditoria_textos, procesos_equipo, procesos_monitor, procesos_para_hoy, procesos_spreekclub):
        with open(m.__file__, encoding="utf-8") as f:
            codigo = f.read()
        assert R.poner(codigo) == codigo, m.__name__


@pytest.mark.asyncio
async def test_una_vez_tambien_los_retocados_a_mano_y_sin_volver_a_leerlos():
    motor = create_async_engine("sqlite+aiosqlite://")
    async with motor.begin() as c:
        await c.run_sync(lambda s: SQLModel.metadata.create_all(s, tables=[EquipoDocumento.__table__, OrganizationConfig.__table__]))
    async with AsyncSession(motor, expire_on_commit=False) as db:
        db.add(OrganizationConfig(org_id=1, config={"otra": 1}, creation_date="", update_date=""))
        db.add(EquipoDocumento(org_id=1, titulo="Mío", texto='{"text":"Ve a Sala de profesores → Calendario"}', cambiado_at="antes"))
        db.add(EquipoDocumento(org_id=1, titulo="Nada", texto="Llama a la persona"))
        await db.commit()
        assert await R.al_dia(db) == [1]
        docs = {d.titulo: d for d in (await db.execute(select(EquipoDocumento))).scalars().all()}
        assert docs["Mío"].texto == '{"text":"Ve a Panel → Clases → Calendario"}'
        assert docs["Mío"].cambiado_at == "antes"
        assert docs["Nada"].texto == "Llama a la persona"
        cfg = (await db.execute(select(OrganizationConfig))).scalars().first().config
        assert cfg["otra"] == 1 and R.MARCA in cfg[R.CLAVE]
        assert await R.al_dia(db) == []
    await motor.dispose()
