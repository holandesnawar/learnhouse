"""El aviso de cada venta a los administradores: móvil y campana."""

import asyncio
from datetime import datetime, timezone
from unittest.mock import patch

from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool
from sqlmodel import SQLModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.contact_event import ContactEvent  # noqa: F401 (crea su tabla)
from src.db.enrollment import Enrollment
from src.db.panel_negocio import LeadPipeline
from src.db.plan_pagos import PlanPagos
from src.services.avisos_movil import avisos_movil as AM
from src.services.payments import aviso_venta as AV

HOY = datetime(2027, 1, 2, 12, tzinfo=timezone.utc)


def test_los_textos():
    assert AV.textos({"vendido_cents": 79700, "cobrado_cents": 79700}, "Ana López", "Diego Sosa") == (
        "💶 Venta nueva · 797 €", "Ana López · con Diego")
    plan = {"vendido_cents": 79700, "cobrado_cents": 40000, "plazos": {"cuotas": 4, "pagadas": 1}}
    assert AV.textos(plan, "Ana", "")[1] == "Ana · pagó 400 € y faltan 3 pagos"
    plan["plazos"]["pagadas"] = 3
    assert AV.textos(plan, "Ana", "")[1].endswith("y falta 1 pago")
    # Sin cifras, el aviso sale igual.
    assert AV.textos(None, "", "") == ("💶 Venta nueva", "Alguien")
    assert AV.euros(123456) == "1.234,56 €"


def _con_base(fn):
    async def correr():
        motor = create_async_engine("sqlite+aiosqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
        async with motor.begin() as c:
            await c.run_sync(lambda s: SQLModel.metadata.create_all(s, checkfirst=True, tables=[
                t for t in SQLModel.metadata.sorted_tables if t.name in
                ("enrollment", "plan_pagos", "lead_pipeline", "metric_exclusion", "contact_event")]))
        fabrica = async_sessionmaker(motor, class_=AsyncSession, expire_on_commit=False)
        async with fabrica() as db:
            db.add(Enrollment(id=1, email="ana@x.com", first_name="Ana", last_name="López", status="paid", amount_cents=40000, paid_at="2027-01-02T09:00:00+00:00", created_at="2027-01-02"))
            db.add(Enrollment(id=2, email="viejo@x.com", first_name="Leo", last_name="", status="paid", amount_cents=59700, paid_at="2026-11-02T09:00:00+00:00", created_at="2026-11-02"))
            db.add(Enrollment(id=3, email="casi@x.com", first_name="Eva", last_name="", status="pending", created_at="2027-01-02"))
            db.add(PlanPagos(email="ana@x.com", enrollment_id=1, stripe_subscription_id="sub_1", cuotas=4, cuota_cents=13234, total_cents=79700, primero_cents=40000, cuotas_pagadas=1, pagado_cents=40000, estado="activo", created_at="2027-01-02", updated_at="2027-01-02"))
            db.add(LeadPipeline(email="ana@x.com", etapa="agendado", closer="Diego Sosa", closer_id=7, asignado_at="2027-01-01T10:00:00+00:00", updated_at="2027-01-01T10:00:00+00:00"))
            await db.commit()
        await fn(fabrica)
        await motor.dispose()

    asyncio.run(correr())


def test_al_movil_y_en_la_campana():
    async def f(fabrica):
        mandados = []

        async def avisar_admins(aviso, db, clave=""):
            mandados.append((aviso, clave))
            return {}

        async def admin(uid, org, db):
            return uid == 1

        with patch("src.core.events.database._async_session_factory", fabrica), patch.object(AM, "avisar_admins", avisar_admins):
            await AV.avisar("Ana@x.com", "Ana López")
            # Alguien sin matrícula a la vista: sale igual, sin cifra.
            await AV.avisar("nadie@x.com", "Nadie")
        assert mandados[0][0]["titulo"] == "💶 Venta nueva · 797 €"
        assert mandados[0][0]["texto"] == "Ana López · pagó 400 € y faltan 3 pagos · con Diego"
        assert mandados[0][1] == "pago:ana@x.com" and AM._tipo_de_clave(mandados[0][1]) == "pago"
        assert mandados[1][0]["titulo"] == "💶 Venta nueva"

        with patch.object(AM, "es_admin", admin):
            async with fabrica() as db:
                suyas = await AV.para_la_campana(1, [1], db, HOY)
                assert [(x["id"], x["title"]) for x in suyas] == [("venta:1", "Venta nueva · 797 €")]
                assert suyas[0]["excerpt"].endswith("con Diego")
                # Dinero: a nadie que no sea de la dirección.
                assert await AV.para_la_campana(2, [1], db, HOY) == []

    _con_base(f)
