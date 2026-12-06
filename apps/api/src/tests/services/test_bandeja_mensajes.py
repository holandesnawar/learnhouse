"""La bandeja de Mensajes, de una vez (06/12/2026). Antes cada conversación
hacía unas siete consultas; tiene que dar lo mismo que contar hilo a hilo."""

import asyncio

from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.ext.compiler import compiles
from sqlmodel import SQLModel, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.direct_messages import DirectMessage, DirectThread
from src.db.organization_config import OrganizationConfig
from src.db.organizations import Organization
from src.db.user_organizations import UserOrganization
from src.db.users import User
from src.services.messages.direct import (
    _sin_asteriscos,
    _thread_rows,
    _unread_for_staff,
    _unread_for_student,
)


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):  # la tabla de usuarios lleva JSONB
    return "JSON"


def test_sin_asteriscos():
    assert _sin_asteriscos("Desde hoy, *todo lo que haces* cuenta") == "Desde hoy, todo lo que haces cuenta"
    assert _sin_asteriscos("2*3*4") == "2*3*4"


def test_bandeja_de_una_vez_da_lo_mismo():
    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        tablas = [
            DirectThread.__table__, DirectMessage.__table__, User.__table__,
            Organization.__table__, OrganizationConfig.__table__, UserOrganization.__table__,
        ]
        async with engine.begin() as conn:
            await conn.run_sync(lambda c: SQLModel.metadata.create_all(c, tables=tablas))
        fabrica = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
        async with fabrica() as db:
            db.add(Organization(id=1, name="Escuela", slug="escuela", email="e@x.es", org_uuid="org_1"))
            for uid, nombre in [(10, "Ana"), (11, "Luis"), (20, "Paul")]:
                db.add(User(id=uid, username=nombre.lower(), first_name=nombre, last_name="", email=f"{nombre}@x.es", user_uuid=f"u{uid}"))
            hilos = [
                DirectThread(org_id=1, student_id=10, staff_read_at="2026-11-20 10:00:00", student_read_at="2026-11-21 00:00:00"),
                DirectThread(org_id=1, student_id=11, staff_id=20, staff_read_at="", student_read_at=""),
            ]
            for h in hilos:
                db.add(h)
            await db.commit()
            for tid, autor, fecha, texto in [
                (hilos[0].id, 10, "2026-11-19 09:00:00", "hola"),
                (hilos[0].id, 10, "2026-11-21 09:00:00", "otra"),
                (hilos[0].id, None, "2026-11-22 09:00:00", "*Bienvenida* a la escuela"),
                (hilos[1].id, 11, "2026-11-01 09:00:00", "pregunta"),
                (hilos[1].id, 20, "2026-11-02 09:00:00", "respuesta"),
            ]:
                db.add(DirectMessage(thread_id=tid, author_id=autor, created_at=fecha, body=texto))
            await db.commit()
            todos = (await db.execute(select(DirectThread))).scalars().all()

            equipo = await _thread_rows(list(todos), True, db)
            assert [f.unread for f in equipo] == [await _unread_for_staff(t, db) for t in todos] == [1, 1]
            assert equipo[0].title == "Ana" and equipo[0].last_message_preview == "Bienvenida a la escuela"
            assert equipo[1].last_message_preview == "respuesta"

            alumno = await _thread_rows(list(todos), False, db)
            assert [f.unread for f in alumno] == [await _unread_for_student(t, db) for t in todos] == [1, 1]
            assert alumno[1].title == "Paul"
        await engine.dispose()

    asyncio.run(prueba())
