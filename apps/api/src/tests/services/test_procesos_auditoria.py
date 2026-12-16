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


def test_se_ordenan_en_subcarpetas_sin_tocar_lo_movido():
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
            # Una escuela que ya tenía los procesos de la primera versión (v1).
            db.add(OrganizationConfig(org_id=org.id, config={P.CLAVE: [P.MARCA]}, creation_date="", update_date=""))
            for seccion, titulo, _, _ in P.PROCESOS:
                db.add(EquipoDocumento(org_id=org.id, titulo=titulo, seccion=seccion, texto="x", creado_por=P.AUTOR))
            # Uno que alguien ya movió a mano: se queda donde está.
            await db.commit()
            uno = (await db.execute(select(EquipoDocumento).where(EquipoDocumento.titulo == "Autoría y antifraude"))).scalar_one()
            uno.seccion = "Mía"
            db.add(uno)
            await db.commit()

            assert await P.ordenar_en_carpetas(db) == [org.id]
            assert await P.ordenar_en_carpetas(db) == []
            docs = {d.titulo: d.seccion for d in (await db.execute(select(EquipoDocumento))).scalars().all()}
            assert docs["Alta de un alumno nuevo"] == "Alumnos / Alta y acompañamiento"
            assert docs["Quejas y reclamaciones"] == "Administración / Dinero y reclamaciones"
            assert docs["Autoría y antifraude"] == "Mía"
            assert all(P.CARPETAS[t] == s for t, s in docs.items() if t != "Autoría y antifraude")

    asyncio.run(prueba())


def test_cada_proceso_tiene_su_subcarpeta_en_su_area():
    for seccion, titulo, _, _ in P.PROCESOS:
        carpeta = P.CARPETAS[titulo]
        assert carpeta.startswith(seccion + " / ") and len(carpeta) <= 80


def test_los_textos_nuevos_paso_a_paso():
    from src.services.equipo.procesos_auditoria_v1 import PROCESOS_V1

    assert [t for _, t, _, _ in P.PROCESOS] == [t for _, t, _, _ in PROCESOS_V1]
    for _, titulo, _, texto in P.PROCESOS:
        assert "## En corto" in texto, titulo
        assert "### 1." in texto or "## Qué usar" in texto, titulo
        assert "Está bien hecho cuando" in texto, titulo


def test_textos_nuevos_solo_en_los_que_nadie_ha_tocado():
    import json

    from src.services.equipo.procesos_auditoria_v1 import PROCESOS_V1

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
            db.add(OrganizationConfig(org_id=org.id, config={P.CLAVE: [P.MARCA, P.MARCA_CARPETAS]}, creation_date="", update_date=""))
            v1 = {t: (r, x) for _, t, r, x in PROCESOS_V1}
            # 1) Sin tocar, en el formato sencillo y movido de carpeta.
            r, x = v1["Pausa de la formación"]
            db.add(EquipoDocumento(org_id=org.id, titulo="Pausa de la formación", seccion="Mi carpeta", resumen=r, texto=x.strip() + "\n", creado_por=P.AUTOR, orden=1))
            # 2) Abierto y guardado tal cual en el editor (JSON).
            r2, x2 = v1["Acceso para auditores"]
            doc_json = json.dumps({"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": linea}]} for linea in x2.splitlines() if linea.strip()]})
            db.add(EquipoDocumento(org_id=org.id, titulo="Acceso para auditores", seccion="A", resumen=r2, texto=doc_json, creado_por=P.AUTOR, orden=2))
            # 3) Retocado a mano: no se toca.
            r3, x3 = v1["Quejas y reclamaciones"]
            db.add(EquipoDocumento(org_id=org.id, titulo="Quejas y reclamaciones", seccion="A", resumen=r3, texto=x3 + "\nUna línea mía.", creado_por=P.AUTOR, orden=3))
            await db.commit()

            assert await P.actualizar_textos(db) == [org.id]
            docs = {d.titulo: d for d in (await db.execute(select(EquipoDocumento))).scalars().all()}
            nuevos = {t: (r, x) for _, t, r, x in P.PROCESOS}
            assert docs["Pausa de la formación"].texto.strip() == nuevos["Pausa de la formación"][1].strip()
            assert docs["Pausa de la formación"].seccion == "Mi carpeta"
            assert docs["Pausa de la formación"].resumen == nuevos["Pausa de la formación"][0]
            assert docs["Acceso para auditores"].texto.strip() == nuevos["Acceso para auditores"][1].strip()
            assert docs["Quejas y reclamaciones"].texto.endswith("Una línea mía.")
            # Una vez.
            assert await P.actualizar_textos(db) == []

    asyncio.run(prueba())
