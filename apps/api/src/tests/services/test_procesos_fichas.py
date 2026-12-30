"""Las fichas de una pantalla de los procesos: que lo que dicen siga siendo verdad."""

import json
import re
from pathlib import Path
from types import SimpleNamespace

from src.services.equipo import procesos_fichas as F
from src.services.equipo.procesos_auditoria import AUTOR
from src.services.equipo.procesos_equipo import PROCESOS
from src.services.equipo.procesos_pagos import TEXTO, TITULO
from src.services.payments.payments import precio_panel_cents
from src.services.payments.plazos import PLAZOS_PANEL

TEXTOS = {t: x for _, t, _, x in PROCESOS} | {TITULO: TEXTO}
PANEL = (Path(__file__).parents[4] / "web/lib/nawar/panel.ts").read_text()


def test_cada_paso_lleva_a_algo_que_existe():
    assert set(F.FICHAS) <= set(TEXTOS)
    for titulo, ficha in F.FICHAS.items():
        texto = TEXTOS[titulo]
        apartados = set(re.findall(r"^#{2,3} (.+)$", texto, flags=re.M))
        plano = texto.replace("**", "").lower()
        assert ficha["quien"] and ficha["cuando"] and 3 <= len(ficha["pasos"]) <= 6
        # Ya está limpia: guardarla tal cual no la cambia.
        assert F.limpiar(ficha) == ficha
        for p in ficha["pasos"]:
            assert p["ver"] in apartados, p["ver"]
            assert bool(p["boton"]) == bool(p["href"])
            for boton in re.findall(r"«([^»]+)»", p["detalle"]):
                assert boton.lower() in plano, boton
            if p["href"].startswith("proceso:"):
                assert p["href"][8:] in TEXTOS
            elif p["href"]:
                tab = re.search(r"tab=([\w-]+)", p["href"]).group(1)
                assert f"dash('{tab}')" in PANEL, tab


def test_los_precios_son_los_del_cobro():
    todo = json.dumps(F.FICHAS, ensure_ascii=False)
    precio, hoy = precio_panel_cents() // 100, PLAZOS_PANEL[2] // 100
    assert set(re.findall(r"(\d+) €", todo)) == {str(precio), str(hoy)}
    assert "—" not in todo


def test_limpiar_quita_enlaces_de_fuera_y_pasos_vacios():
    f = F.limpiar(
        {
            "quien": "  El   closer ",
            "pasos": [
                {"titulo": "Uno", "boton": "Ir", "href": "https://malo.com"},
                {"titulo": "Dos", "boton": "Ir", "href": "//malo.com"},
                {"titulo": "Tres", "href": "/equipo"},
                {"titulo": " ", "detalle": "sin título"},
                "basura",
            ],
        }
    )
    assert f["quien"] == "El closer" and [p["titulo"] for p in f["pasos"]] == ["Uno", "Dos", "Tres"]
    assert [p["href"] for p in f["pasos"]] == ["", "", "/equipo"] and f["pasos"][2]["boton"] == "Abrir"
    assert F.limpiar({"quien": "x", "pasos": []}) == {} and F.limpiar(None) == {}


def test_la_de_serie_solo_en_los_nuestros_y_se_puede_quitar():
    doc = lambda **k: SimpleNamespace(**{"titulo": TITULO, "creado_por": AUTOR, "ficha": "", **k})  # noqa: E731
    serie = F.FICHAS[TITULO]
    assert F.ficha_de(doc()) == serie
    assert F.ficha_de(doc(creado_por="Rida")) == {}
    assert F.ficha_de(doc(ficha="{}")) == {}
    assert F.ficha_de(doc(ficha="roto")) == serie
    # Igual que la nuestra no se guarda: le siguen llegando los cambios.
    assert F.para_guardar(serie, serie) == "" and F.para_guardar({}, serie) == "{}"


def test_guardar_cambia_la_ficha_y_no_la_pierde_al_cambiar_el_nombre():
    import asyncio

    from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
    from sqlmodel import SQLModel
    from sqlmodel.ext.asyncio.session import AsyncSession

    from src.db.equipo import EquipoDocumento
    from src.services.equipo import procesos as P

    async def prueba():
        motor = create_async_engine("sqlite+aiosqlite:///:memory:")
        async with motor.begin() as c:
            await c.run_sync(lambda x: SQLModel.metadata.create_all(x, tables=[EquipoDocumento.__table__]))
        async with async_sessionmaker(motor, class_=AsyncSession, expire_on_commit=False)() as db:
            d = EquipoDocumento(org_id=1, titulo=TITULO, creado_por=AUTOR, created_at="2026-01-01", cambiado_at="2026-01-01")
            db.add(d)
            await db.commit()
            yo = SimpleNamespace(id=1, first_name="Rida", last_name="", username="admin")

            async def nadie(*_):
                return []

            P.miembros = nadie
            serie = F.FICHAS[TITULO]
            # Abrir y guardar sin tocarla no hace que nadie lo tenga que releer.
            r = await P.guardar(1, d.id, {"titulo": TITULO, "ficha": serie}, yo, db)
            assert r["ficha"] == serie and d.ficha == "" and d.cambiado_at == "2026-01-01"
            # Con otro nombre sigue teniendo su ficha.
            r = await P.guardar(1, d.id, {"titulo": "Cobrar"}, yo, db)
            assert r["ficha"] == serie and d.ficha
            r = await P.guardar(1, d.id, {"ficha": {"quien": "Yo", "pasos": [{"titulo": "Uno"}]}}, yo, db)
            assert r["ficha"]["quien"] == "Yo" and d.cambiado_at > "2026-12"
            r = await P.guardar(1, d.id, {"ficha": {}}, yo, db)
            assert r["ficha"] is None and P.F.ficha_de(d) == {}

    antes = P.miembros
    try:
        asyncio.run(prueba())
    finally:
        P.miembros = antes
