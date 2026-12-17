"""«Parar acceso» (ficha del alumno) y «Cerrar el plan» (Pagos a plazos), 17/12/2026."""

import asyncio
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.ext.compiler import compiles
from sqlmodel import SQLModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.organization_config import OrganizationConfig
from src.db.plan_pagos import PlanPagos
from src.db.user_organizations import UserOrganization
from src.db.users import User
from src.services.panel import acceso_cerrado as AC
from src.services.payments import pausa as PA
from src.services.payments import plazos as PL


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


def _db():
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    tablas = [t.__table__ for t in (OrganizationConfig, UserOrganization, User, PlanPagos)]

    async def crear():
        async with engine.begin() as conn:
            await conn.run_sync(lambda c: SQLModel.metadata.create_all(c, tables=tablas))
        return async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    return crear


def test_parar_y_abrir_el_acceso(monkeypatch):
    enviados = []
    import src.services.users.emails as E

    monkeypatch.setattr(E, "send_acceso_cerrado_email", lambda to, datos, preview=False: enviados.append((to, datos)) or True)

    async def prueba():
        fab = await _db()()
        async with fab() as db:
            db.add(OrganizationConfig(org_id=1, config={}, creation_date="", update_date=""))
            db.add(User(id=5, username="ana", email="ana@x.com", first_name="Ana", last_name="R", user_uuid="u5", password="x"))
            db.add(User(id=6, username="profe", email="p@x.com", first_name="P", last_name="", user_uuid="u6", password="x"))
            db.add(UserOrganization(user_id=5, org_id=1, role_id=4, creation_date="", update_date=""))
            db.add(UserOrganization(user_id=6, org_id=1, role_id=5, creation_date="", update_date=""))
            await db.commit()
            AC.olvidar()

            assert (await AC.estado(1, 5, db))["cerrado"] is False
            # Sin correo
            r = await AC.cerrar(1, 5, "devolución", False, "Rida", db)
            assert r["cerrado"] and not r["avisado"] and enviados == []
            ana = SimpleNamespace(id=5, email="ana@x.com", is_superadmin=False)
            info = await PA.pausa_de(ana, db)
            assert info and info["manual"]
            acceso = await PA.acceso_de(ana, db)
            assert acceso["pausado"] and acceso["cerrado"]
            # Volver a abrir
            await AC.abrir(1, 5, db)
            assert await PA.pausa_de(ana, db) is None
            # Con correo
            r = await AC.cerrar(1, 5, "", True, "Rida", db)
            assert r["avisado"] and enviados[0][0] == "ana@x.com"
            # Al equipo, no
            with pytest.raises(HTTPException):
                await AC.cerrar(1, 6, "", False, "Rida", db)
            with pytest.raises(HTTPException):
                await AC.cerrar(1, 99, "", False, "Rida", db)

    asyncio.run(prueba())


def test_cerrar_el_plan_lo_saca_de_los_que_deben():
    async def prueba():
        fab = await _db()()
        async with fab() as db:
            p = PlanPagos(email="g@x.com", estado="cancelado", cuotas=3, cuotas_pagadas=1, impago='{"desde": "2026-12-01", "factura": "in_1"}')
            db.add(p)
            await db.commit()
            assert len(await PA._planes_con_deuda(db)) == 1
            r = await PL.cerrar_plan(p.id, "devuelto", "Rida", False, db)
            assert r == {"hecho": [], "fallos": []}
            assert await PA._planes_con_deuda(db) == []
            assert PL.resumen(p)["cerrado"]["motivo"] == "devuelto"
            with pytest.raises(HTTPException):
                await PL.cerrar_plan(p.id, "", "Rida", False, db)
            await PL.reabrir_plan(p.id, db)
            assert PL.resumen(p)["cerrado"] is None

    asyncio.run(prueba())
