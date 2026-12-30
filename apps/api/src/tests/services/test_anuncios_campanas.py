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
    assert [(f["nombre"], f["gastado_cents"], f["leads"]) for f in d["filas"]] == [("LEADS VSL", 3000, 1)]
    assert d["filas"][0]["personas"][0]["email"] == "ana@x.com" and d["filas"][0]["partes"][0]["gastado_cents"] == 3000
    assert d["antes"]["cents"] == 5000 and d["antes"]["campanas"] == ["LEADS VSL"] and not d["todo_contado"]
    await MA.contar_desde(org.id, True, db)
    d = await A.pagina(org.id, "todo", db)
    assert d["total"]["gastado_cents"] == 8000 and d["antes"] is None and d["todo_contado"]
    await MA.contar_desde(org.id, False, db)
    assert (await A.pagina(org.id, "todo", db))["total"]["gastado_cents"] == 3000
