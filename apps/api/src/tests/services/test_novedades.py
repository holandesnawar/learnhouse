"""Lo nuevo al estilo Circle (04/12/2026): quién ve las novedades, que un
borrador no salga a nadie, la campana y Guardado."""

import asyncio
import json

from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlmodel import SQLModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.novedades import Guardado, Novedad, NovedadLeida
from src.db.organization_config import OrganizationConfig
from src.services.novedades import novedades as N


def test_ajuste_y_quien_ve():
    assert N.leer_ajuste({}) == {"pruebas": [], "todos": False}
    assert N.leer_ajuste({"estilo_nuevo": {"pruebas": ["3", 3, "x", 0, 9]}}) == {"pruebas": [3, 9], "todos": False}
    borrador = Novedad(titulo="a", publicada_at="", para="todos")
    pruebas = Novedad(titulo="b", publicada_at="2026-12-04T10:00:00+00:00", para="pruebas")
    todos = Novedad(titulo="c", publicada_at="2026-12-04T10:00:00+00:00", para="todos")
    # El borrador solo lo ve el administrador.
    assert N.la_ve(borrador, True, True) and not N.la_ve(borrador, False, True)
    # «pruebas» solo quien ve lo nuevo; «todos», todo el mundo.
    assert N.la_ve(pruebas, False, True) and not N.la_ve(pruebas, False, False)
    assert N.la_ve(todos, False, False)


def test_texto_plano_del_editor():
    doc = {"type": "doc", "content": [
        {"type": "heading", "content": [{"type": "text", "text": "Puntos"}]},
        {"type": "paragraph", "content": [{"type": "text", "text": "Ya puedes "}, {"type": "text", "text": "ganar puntos."}]},
    ]}
    assert N.texto_plano(json.dumps(doc)) == "Puntos Ya puedes ganar puntos."
    assert N.texto_plano("hola   que tal") == "hola que tal"
    assert N.texto_plano("x" * 50, 10) == "x" * 10 + "…"


def test_lista_campana_y_guardado(monkeypatch):
    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(
                lambda c: SQLModel.metadata.create_all(
                    c, tables=[Novedad.__table__, NovedadLeida.__table__, Guardado.__table__, OrganizationConfig.__table__]
                )
            )
        fabrica = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

        admins = {1}

        async def es_admin(uid, org_id, db):
            return uid in admins

        monkeypatch.setattr(N, "es_admin", es_admin)
        async with fabrica() as db:
            db.add(OrganizationConfig(org_id=1, config={"estilo_nuevo": {"pruebas": [2]}}, creation_date="", update_date=""))
            await db.commit()

            assert await N.ve_lo_nuevo(1, 1, db) and await N.ve_lo_nuevo(2, 1, db)
            assert not await N.ve_lo_nuevo(3, 1, db)

            borrador = await N.crear(1, {"titulo": "Borrador"}, 1, "Rida", db)
            pub = await N.crear(1, {"titulo": "Ya hay puntos", "cuerpo": "Hola", "publicar": True}, 1, "Rida", db)

            # El alumno (3) no ve nada: está en pruebas.
            assert (await N.listar(3, 1, db))["novedades"] == []
            assert await N.avisos(3, [1], db) == []
            # La cuenta de pruebas (2) ve la publicada, no el borrador.
            l2 = await N.listar(2, 1, db)
            assert [n["titulo"] for n in l2["novedades"]] == ["Ya hay puntos"] and l2["sin_leer"] == 1
            av = await N.avisos(2, [1], db)
            assert av and av[0]["kind"] == "novedad" and av[0]["url"] == f"/novedades/{pub['id']}"
            # Abrirla la da por leída y deja de salir en la campana.
            await N.obtener(2, 1, pub["id"], db)
            assert await N.avisos(2, [1], db) == []
            assert (await N.listar(2, 1, db))["sin_leer"] == 0
            # El administrador ve el borrador, primero.
            assert [n["titulo"] for n in (await N.listar(1, 1, db))["novedades"]][0] == "Borrador"

            # Abierta a todos: ya la ve el alumno.
            await N.cambiar(1, pub["id"], {"para": "todos"}, db)
            assert [n["titulo"] for n in (await N.listar(3, 1, db))["novedades"]] == ["Ya hay puntos"]

            # Guardado: guardar, ver el estado y quitar.
            r = await N.alternar(2, 1, {"tipo": "post", "ref": "discussion_abc", "titulo": "Mi post", "url": "/community/x"}, db)
            assert r == {"guardado": True}
            assert await N.estado_guardados(2, "post", ["discussion_abc", "otro"], db) == ["discussion_abc"]
            assert [g["titulo"] for g in await N.guardados(2, 1, db)] == ["Mi post"]
            assert await N.alternar(2, 1, {"tipo": "post", "ref": "discussion_abc"}, db) == {"guardado": False}
            assert await N.guardados(2, 1, db) == []

            # Borrar una novedad se lleva sus marcas.
            await N.borrar(1, borrador["id"], db)
            assert [n["titulo"] for n in (await N.listar(1, 1, db))["novedades"]] == ["Ya hay puntos"]

    asyncio.run(prueba())


def test_rida_nawar_lo_ve_mientras_nadie_guarde_la_lista(monkeypatch):
    assert N._sin_acentos("  Rída NAWAR ") == "rida nawar"

    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with engine.begin() as conn:
            await conn.run_sync(lambda c: SQLModel.metadata.create_all(c, tables=[OrganizationConfig.__table__]))
        fabrica = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

        async def es_admin(uid, org_id, db):
            return False

        async def por_defecto(org_id, db):
            return [5]  # la cuenta llamada «Rida Nawar»

        monkeypatch.setattr(N, "es_admin", es_admin)
        monkeypatch.setattr(N, "_por_defecto", por_defecto)
        async with fabrica() as db:
            db.add(OrganizationConfig(org_id=1, config={}, creation_date="", update_date=""))
            await db.commit()
            # Sin lista guardada: entra Rida Nawar, nadie más.
            assert await N.ve_lo_nuevo(5, 1, db) and not await N.ve_lo_nuevo(6, 1, db)
            # Guardada la lista, manda lo guardado.
            await N.guardar_ajuste(1, [6], db)
            assert not await N.ve_lo_nuevo(5, 1, db) and await N.ve_lo_nuevo(6, 1, db)

    asyncio.run(prueba())


def test_el_correo_de_una_novedad():
    """06/12/2026: «el botón de enviar por mail, a todos y a mí de prueba»."""
    doc = {"type": "doc", "content": [
        {"type": "heading", "attrs": {"level": 2}, "content": [{"type": "text", "text": "Qué cambia"}]},
        {"type": "paragraph", "content": [
            {"type": "text", "text": "Ahora hay "},
            {"type": "text", "text": "puntos", "marks": [{"type": "bold"}]},
            {"type": "text", "text": " y <niveles>."},
        ]},
        {"type": "bulletList", "content": [{"type": "listItem", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "Uno"}]}]}]},
        {"type": "media", "attrs": {"tipo": "imagen", "src": "/content/orgs/x/foto.jpg"}},
        {"type": "media", "attrs": {"tipo": "video", "src": "https://www.youtube-nocookie.com/embed/abc"}},
    ]}
    base = "https://app.holandesnawar.com"
    h = N.cuerpo_a_html(json.dumps(doc), base, base + "/novedades/7")
    assert "<h2>Qué cambia</h2>" in h
    assert "<strong>puntos</strong>" in h and "&lt;niveles&gt;" in h
    assert "<li>Uno</li>" in h
    assert 'src="https://app.holandesnawar.com/content/orgs/x/foto.jpg"' in h
    assert "Ver el vídeo en la escuela" in h and "/novedades/7" in h
    n = Novedad(id=7, titulo="Puntos", resumen="r", cuerpo="", portada="/content/p.jpg")
    c = N.correo_de(n, base)
    assert c["title"] == "Puntos" and c["cta_url"] == base + "/novedades/7"
    assert "content/p.jpg" in c["body_html"] and "<p>r</p>" in c["body_html"]
    assert N.url_absoluta("javascript:alert(1)", base) == ""


def test_lo_nuevo_para_toda_la_escuela():
    """06/12/2026: `todos` abre lo nuevo a todos; sin él, como antes."""
    assert N.leer_ajuste({N.CLAVE: {"pruebas": [1], "todos": True}}) == {"pruebas": [1], "todos": True}
    assert N.leer_ajuste({N.CLAVE: {"pruebas": [1]}})["todos"] is False
    assert N.leer_ajuste({N.CLAVE: {"todos": "si"}})["todos"] is False
