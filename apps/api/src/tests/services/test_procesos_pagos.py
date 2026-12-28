"""El proceso de las formas de pago: una vez, en borrador, con sus fotos, y con
los precios que se cobran de verdad."""

import asyncio
import json

from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlalchemy.ext.compiler import compiles
from sqlmodel import SQLModel, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.equipo import EquipoDocumento
from src.db.organization_config import OrganizationConfig
from src.db.organizations import Organization
from src.services.equipo import procesos_pagos as P


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


def test_el_texto_pasa_entero_al_editor():
    d = P.a_editor("## Uno\n| A | B |\n| **x** | y |\n\n- a\n- b\n\n1. c\n2. d\n\n> ojo\n\n![foto]\nfin **ya**.", "/content/z/")
    tipos = [p["type"] for p in d["content"]]
    assert tipos == ["heading", "table", "bulletList", "orderedList", "blockquote", "media", "paragraph"]
    tabla = d["content"][1]["content"]
    assert [c["type"] for c in tabla[0]["content"]] == ["tableHeader"] * 2 and tabla[1]["content"][0]["type"] == "tableCell"
    assert len(d["content"][2]["content"]) == len(d["content"][3]["content"]) == 2
    assert d["content"][5]["attrs"]["src"] == "/content/z/foto.webp"
    assert d["content"][6]["content"][1] == {"type": "text", "text": "ya", "marks": [{"type": "bold"}]}


def test_fotos_y_precios():
    from src.services.payments.payments import precio_panel_cents
    from src.services.payments.plazos import PLAZOS_PANEL

    fotos = P.fotos_de(P.TEXTO)
    assert len(fotos) == 9 and all((P.CARPETA_FOTOS / f"{f}.webp").exists() for f in fotos)
    assert "—" not in P.TEXTO and "## Paso a paso" in P.TEXTO and "## Está bien hecho cuando" in P.TEXTO
    precio = precio_panel_cents() // 100
    assert f"4 de {precio / 4:.2f} €".replace(".", ",") in P.TEXTO
    cuotas, total = PLAZOS_PANEL[0], PLAZOS_PANEL[1]
    assert f"{precio} € hoy" in P.TEXTO and f"{precio // 3} € hoy, {precio // 3} € en 30 días" in P.TEXTO
    assert f"{cuotas} pagos de {total // 100 // cuotas} € ({total // 100} €)" in P.TEXTO


def test_se_crea_una_vez_en_borrador(monkeypatch):
    subidas = []

    async def falso(**k):
        subidas.append((k["directory"], k["uuid"], k["file_and_format"], len(k["file_binary"])))

    monkeypatch.setattr("src.services.utils.upload_content.upload_content", falso)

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
            assert await P.crear_si_toca(db) == [org.id]
            assert await P.crear_si_toca(db) == []
            (doc,) = (await db.execute(select(EquipoDocumento))).scalars().all()
            assert doc.visible == "asignados" and doc.titulo == P.TITULO
            assert "/content/orgs/org_x/procesos/5-in3-plan-" in doc.texto
            assert json.loads(doc.texto)["type"] == "doc"
            assert len(subidas) == 9 and all(s[0] == "procesos" and s[1] == "org_x" and s[3] for s in subidas)


            # Con un texto nuevo se pone al día solo... hasta que alguien lo cambia.
            doc.texto = "el de antes"
            await db.commit()
            assert await P.crear_si_toca(db) == [org.id]
            assert json.loads(doc.texto)["type"] == "doc" and doc.visible == "asignados"
            doc.texto, doc.updated_at = "retocado en el panel", "2099-01-01"
            await db.commit()
            assert await P.crear_si_toca(db) == []
            assert doc.texto == "retocado en el panel"

            # Asignarlo cambia la fecha pero no la letra: el texto nuevo llega igual.
            monkeypatch.setattr(P, "HUELLAS", {P.huella(json.dumps(P.a_editor("## Uno de **antes**", "/x/")))})
            doc.texto = json.dumps(P.a_editor("## Uno de antes", "/y/"))
            await db.commit()
            assert await P.crear_si_toca(db) == [org.id]
            assert "Un «sí» sin pagar" in doc.texto

    asyncio.run(prueba())
