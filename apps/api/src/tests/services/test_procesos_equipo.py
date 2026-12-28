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


def test_la_llamada_manda_a_como_cobrar_y_no_lo_repite():
    texto = P.PROCESOS[1][3]
    assert "Aquí termina este proceso y empieza «Cómo cobrar»" in texto and "**797 €" in texto
    assert not [x for x in ("in3", "Scalapay", "Klarna", "señal", "597") if x in texto]


def test_lo_hablado_con_el_closer_esta_en_los_procesos():
    llamada, cobros = P.PROCESOS[1][3], P.PROCESOS[2][3]
    assert "tres tutorías" in llamada and "desde el ordenador" in llamada
    assert "devuelto el cobro" in cobros and "por escrito antes de poner la pausa" in cobros
    from src.services.equipo import procesos_monitor as M
    assert "Las tres tutorías" in M.TEXTO and len(M.HUELLAS) >= 4


def test_la_llamada_se_pone_al_dia_y_las_clases_se_juntan(monkeypatch):
    from src.services.equipo import carpetas_procesos as C
    from src.services.equipo.procesos_pagos import huella

    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(lambda c: SQLModel.metadata.create_all(c, tables=[t.__table__ for t in (Organization, OrganizationConfig, EquipoDocumento)]))
        async with async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)() as db:
            db.add(OrganizationConfig(org_id=1, config={C.CLAVE: ["Cada semana de clase / Vacía"]}, creation_date="", update_date=""))
            titulo = P.PROCESOS[1][1]
            monkeypatch.setattr(P, "HUELLAS_LLAMADA", {huella("la de antes")})
            db.add(EquipoDocumento(org_id=1, titulo=titulo, creado_por=P.AUTOR, texto="## La de **antes**", seccion="Ventas / Llamadas"))
            db.add(EquipoDocumento(org_id=2, titulo=titulo, creado_por=P.AUTOR, texto="retocada", seccion="Ventas / Llamadas"))
            db.add(EquipoDocumento(org_id=1, titulo="Antes de la clase", texto="", seccion="Cada semana de clase"))
            db.add(EquipoDocumento(org_id=1, titulo="Spreek Club", texto="", seccion="Clases y evaluación / Clases en directo"))
            await db.commit()
            assert await P.llamada_al_dia(db) == [1] and await P.llamada_al_dia(db) == []
            # Los cobros, igual; y se guardan como los guarda el editor.
            monkeypatch.setattr(P, "HUELLAS_COBROS", {huella("cobros de antes")})
            db.add(EquipoDocumento(org_id=1, titulo=P.PROCESOS[2][1], creado_por=P.AUTOR, texto="Cobros de antes", seccion="x"))
            await db.commit()
            assert await P.llamada_al_dia(db) == [1] and await P.llamada_al_dia(db) == []
            assert await C.juntar_clases(db) == [1] and await C.juntar_clases(db) == []
            docs = {(d.org_id, d.titulo): d for d in (await db.execute(select(EquipoDocumento))).scalars().all()}
            assert "Aquí termina este proceso" in docs[1, titulo].texto and docs[2, titulo].texto == "retocada"
            assert docs[1, "Antes de la clase"].seccion == docs[1, "Spreek Club"].seccion
            assert await C.listar(1, db) == ["Clases y evaluación / Clases en directo / Vacía"]

    asyncio.run(prueba())


def test_la_bienvenida_en_los_procesos_y_al_final_de_los_retocados():
    from src.services.equipo import procesos_monitor as M, procesos_pagos as C
    from src.services.equipo.procesos_auditoria_textos import PROCESOS as A

    alta = next(p[3] for p in A if p[1] == "Alta de un alumno nuevo")
    for texto in (P.PROCESOS[1][3], C.TEXTO, M.TEXTO, alta):
        assert "reunión de bienvenida" in texto
    assert set(P.BIENVENIDA) == {P.PROCESOS[1][1], C.TITULO, M.TITULO, "Alta de un alumno nuevo"}

    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(lambda c: SQLModel.metadata.create_all(c, tables=[t.__table__ for t in (Organization, OrganizationConfig, EquipoDocumento)]))
        async with async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)() as db:
            db.add(OrganizationConfig(org_id=1, config={}, creation_date="", update_date=""))
            db.add(EquipoDocumento(org_id=1, titulo=P.PROCESOS[1][1], texto='{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Lo mío"}]}]}'))
            db.add(EquipoDocumento(org_id=1, titulo=C.TITULO, texto="Ya habla de la reunión de bienvenida"))
            db.add(EquipoDocumento(org_id=1, titulo="Otro", texto="nada"))
            await db.commit()
            assert await P.bienvenida_al_dia(db) == [1] and await P.bienvenida_al_dia(db) == []
            uno, dos, tres = (await db.execute(select(EquipoDocumento).order_by(EquipoDocumento.id))).scalars().all()
            assert uno.texto.startswith('{"type": "doc"') and "Lo mío" in uno.texto and "avisa a Miguel" in uno.texto
            assert dos.texto == "Ya habla de la reunión de bienvenida" and tres.texto == "nada"

    asyncio.run(prueba())
