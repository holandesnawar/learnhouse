"""Anuncios por campaña: gasto, ROAS y CAC de cada una y del total (30/12/2026)."""

from datetime import datetime, timezone

import pytest

from src import router as _todas_las_tablas  # noqa: F401
from src.db.contact_event import ContactEvent
from src.db.meta_gasto import MetaGasto
from src.db.organization_config import OrganizationConfig
from src.services.stats import anuncios as A
from src.services.stats import meta_ads as MA


def _v(email, cents=79700):
    return {"email": email, "vendido_cents": cents}


def test_cada_campana_y_el_total_cuadran():
    campanas = [
        {"clave": "vsl", "utm": "vsl", "nombre": "VSL", "gastado_cents": 60000},
        {"clave": "black-friday", "utm": "black-friday", "nombre": "BF", "gastado_cents": 40000},
        {"clave": "nada", "utm": "nada", "nombre": "Nada", "gastado_cents": 0},
    ]
    de_anuncios = {"a@x": {"vsl"}, "b@x": {"vsl", "black-friday"}, "c@x": {"rara"}, "d@x": set()}
    estados = {"a@x": "compro", "b@x": "no-vino", "c@x": "futura", "web@x": "compro"}
    r = A.repartir(campanas, de_anuncios, {"a@x", "b@x", "d@x", "web@x"}, estados, [_v("a@x"), _v("b@x"), _v("web@x")], {"publicidad": 110000, "contenido": 20000})
    f = {x["clave"]: x for x in r["filas"]}
    assert "nada" not in f
    assert (f["vsl"]["leads"], f["vsl"]["agendan"], f["vsl"]["vienen"], f["vsl"]["compran"]) == (2, 2, 1, 2)
    assert f["vsl"]["cac_cents"] == 30000 and f["vsl"]["roas"] == round(159400 / 60000, 2) and f["vsl"]["por_lead_cents"] == 30000
    assert f["black-friday"]["compran"] == 1
    # Sin campaña conocida: su fila, sin coste.
    assert f[A.SIN]["leads"] == 1 and f[A.SIN]["cac_cents"] is None
    assert f[A.APUNTADA]["gastado_cents"] == 10000 and f[A.CONTENIDO]["gastado_cents"] == 20000
    t = r["total"]
    # Quien pasó por dos campañas cuenta una vez; quien vino por la web, ninguna.
    assert t["leads"] == 3 and t["compran"] == 2 and t["gastado_cents"] == 130000 == sum(x["gastado_cents"] for x in r["filas"])
    assert t["cac_cents"] == 65000 and t["roas"] == round(159400 / 110000, 2)


def test_el_utm_sale_tambien_del_enlace_del_anuncio():
    assert MA.utm_del_anuncio({"url_tags": "utm_campaign=vsl"}) == "vsl"
    enlace = "https://www.holandesnawar.com/formacion-nawar-fb?utm_source=facebook&utm_campaign=vsl-oct&utm_content=a"
    assert MA.utm_del_anuncio({"object_story_spec": {"video_data": {"call_to_action": {"value": {"link": enlace}}}}}) == "vsl-oct"
    assert MA.utm_del_anuncio({"asset_feed_spec": {"link_urls": [{"website_url": "https://x.com/?utm_campaign={{campaign.name}}"}]}}, "Reto enero") == "Reto enero"
    assert MA.utm_del_anuncio(None) == "" and MA.utm_del_anuncio({"object_story_spec": {}}) == ""


@pytest.mark.asyncio
async def test_la_pagina_entera_y_contar_lo_de_antes(db, org, monkeypatch):
    monkeypatch.setenv("LEARNHOUSE_META_ADS_TOKEN", "x")
    db.add(OrganizationConfig(org_id=org.id, config={"meta_ads": {"desde": "2026-12-01", "leido_at": "2026-12-30T08:00:00+00:00"}}, creation_date="", update_date=""))
    for dia, cents in (("2026-10-20", 5000), ("2026-12-10", 3000)):
        db.add(MetaGasto(org_id=org.id, dia=dia, campana_id="1", campana="LEADS VSL", utm="vsl", gasto_cents=cents))
    ahora = datetime.now(timezone.utc).isoformat()
    db.add(ContactEvent(email="ana@x.com", kind="admision", utm_source="facebook", utm_medium="paid", utm_campaign="vsl", created_at=ahora))
    db.add(ContactEvent(email="luis@x.com", kind="admision", created_at=ahora))
    await db.commit()
    d = await A.pagina(org.id, "todo", db)
    # Entera, también lo de antes de conectar Meta (eso, en los KPIs, solo si se dice).
    assert [(f["nombre"], f["gastado_cents"], f["leads"]) for f in d["filas"]] == [("LEADS VSL", 8000, 1)]
    assert d["filas"][0]["personas"][0]["email"] == "ana@x.com" and d["filas"][0]["partes"][0]["gastado_cents"] == 8000
    assert (d["filas"][0]["inicio"], d["filas"][0]["ultimo"], d["filas"][0]["total_cents"]) == ("2026-10-20", "2026-12-10", 8000)
    assert d["meses"]["total"] == {"2026-10": 5000, "2026-12": 3000} and d["meses"]["total_cents"] == 8000
    assert d["antes"]["cents"] == 5000 and d["antes"]["campanas"] == ["LEADS VSL"] and not d["todo_contado"]
    await MA.contar_desde(org.id, True, db)
    d = await A.pagina(org.id, "todo", db)
    assert d["total"]["gastado_cents"] == 8000 and d["antes"] is None and d["todo_contado"]
    await MA.contar_desde(org.id, False, db)
    assert (await A.pagina(org.id, "todo", db))["antes"]["cents"] == 5000


def test_cuando_gasto_cada_campana():
    f = lambda dia, cents=1000: {"dia": dia, "gasto_cents": cents}  # noqa: E731
    r = MA.recorrido([f("2026-11-29"), f("2026-10-30", 500), f("2026-12-20", 0)], "2026-12-31")
    assert r == {"inicio": "2026-10-30", "ultimo": "2026-11-29", "activa": False, "total_cents": 1500, "meses": {"2026-11": 1000, "2026-10": 500}}
    assert MA.recorrido([f("2026-12-29")], "2026-12-31")["activa"] and MA.recorrido([], "2026-12-31")["inicio"] == ""


@pytest.mark.asyncio
async def test_cada_campana_con_lo_gastado_y_las_que_no_son_de_ninguna(db, org, monkeypatch):
    from src.db.campana import Campana
    from src.db.school_expense import SchoolExpense
    from src.services.stats import campanas_cierre as CC

    monkeypatch.setenv("LEARNHOUSE_META_ADS_TOKEN", "x")
    db.add(OrganizationConfig(org_id=org.id, config={"meta_ads": {"desde": "2026-12-01", "leido_at": "x"}}, creation_date="", update_date=""))
    bf = Campana(org_id=org.id, nombre="Black Friday 2026", utm="black-friday", inicio="2026-10-29", fin="2026-11-30")
    db.add(bf)
    for dia, cid, nombre, utm, cents in (
        ("2026-10-25", "8", "VENTAS | Black Friday", "", 1000), ("2026-11-20", "8", "VENTAS | Black Friday", "", 60000),
        ("2026-11-21", "9", "Ebook", "bf-ads", 39000), ("2026-12-29", "5", "LEADS | Reto enero", "reto-ene", 7000),
    ):
        db.add(MetaGasto(org_id=org.id, dia=dia, campana_id=cid, campana=nombre, utm=utm, gasto_cents=cents))
    await db.commit()
    d = await CC.con_anuncios(org.id, db)
    # La escuela reconoce las de Black Friday por su nombre y por su utm, sin marcar nada.
    assert d["campanas"][0]["anuncios"]["total_cents"] == 100000 and d["campanas"][0]["meta_ids"] == ["8", "9"]
    assert [(s["id"], s["total_cents"], s["utm"]) for s in d["sueltas"]] == [("5", 7000, "reto-ene")]
    filas, corte = await MA.filas_de(org.id, db)
    assert sum(f["gasto_cents"] for f in MA.sin_repetir([], filas, corte)[1]) == 107000  # también en Gastos y KPIs
    a = await A.pagina(org.id, "todo", db)
    assert {(f["nombre"], f["gastado_cents"]) for f in a["filas"]} == {("LEADS | Reto enero", 7000), ("Black Friday 2026", 100000)}
    assert a["antes"] is None
    # Con los anuncios ya apuntados a mano no se suman solos: contarían dos veces.
    db.add(SchoolExpense(org_id=org.id, fecha="2026-11-30", categoria="publicidad", concepto="Anuncios de Meta", importe_cents=100000, campana_id=bf.id))
    await db.commit()
    assert await CC.con_meta(org.id, db, await MA.filas_crudas(org.id, db)) == []
    a = await A.pagina(org.id, "todo", db)
    assert a["total"]["publicidad_cents"] == 107000 and a["apuntado"][0]["de_meta"]
    # La de enero empezó a gastar antes que nuestra campaña: puesta en ella, cuenta entera.
    ahora = datetime.now(timezone.utc).isoformat()
    db.add(ContactEvent(email="eva@x.com", kind="admision", utm_source="facebook", utm_medium="paid", utm_campaign="reto-ene", created_at=ahora))
    ene = await CC.guardar(org.id, {"nombre": "Enero", "inicio": "2027-01-11", "fin": "2027-01-17", "meta": ["*5"]}, db)
    d = await CC.con_anuncios(org.id, db)
    assert next(c for c in d["campanas"] if c["id"] == ene["id"])["anuncios"]["total_cents"] == 7000 and "5" not in [s["id"] for s in d["sueltas"]]
    # Y la gente que trajo también es suya, aunque nuestra campaña no lleve ese utm.
    a = await A.pagina(org.id, "todo", db)
    assert next(f for f in a["filas"] if f["nombre"] == "Enero")["leads"] == 1
    assert (await CC.cierre_de(org.id, ene["id"], db))["personas"] == 1
    assert (await CC.guardar(org.id, {"meta": ["5"]}, db, ene["id"]))["meta_enteras"] == ["5"]  # al guardarla otra vez, sigue entera
    # Y si se dice que ninguna, ninguna.
    await CC.guardar(org.id, {"meta": ["0"]}, db, bf.id)
    assert [n["ids"] for n in await CC.con_meta(org.id, db, []) if n["id"] == bf.id] == [["0"]]
