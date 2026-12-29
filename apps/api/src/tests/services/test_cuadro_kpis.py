"""KPIs nuevos, ROAS y CAC con una sola cuenta, y el gasto leído de Meta (28/12/2026)."""

from datetime import date, datetime, timezone

import httpx
import pytest

from src.services.stats import cuadro as C
from src.services.stats import formulas as F
from src.services.stats import meta_ads as MA

AHORA = datetime(2026, 12, 28, 12, 0, tzinfo=timezone.utc)


def test_formulas():
    assert F.roas(398500, 90000) == 4.43 and F.roas(100, 0) is None
    assert F.cac(114000, 12) == 9500 and F.cac(100, 0) is None
    # La comisión no es captar.
    assert F.captacion({"publicidad": 100, "contenido": 50, "comisiones": 999, "profes": 1}) == 150


def test_lo_que_deja_una_venta_con_iva():
    v = F.de_una_venta(79700, 21, 15, 3, 9500)
    assert v["iva_cents"] == 13832 and v["comision_cents"] == 11955 and v["cobro_cents"] == 2391
    assert v["queda_cents"] == 79700 - 13832 - 11955 - 2391 - 9500
    assert v["roas_minimo"] == 1.5
    assert F.de_una_venta(79700, 0, 15, 3, 0)["iva_cents"] == 0


def test_lo_que_cuestan_las_clases():
    mes = F.al_mes(C.AJUSTES["clases"])
    assert mes == round(25000 * 52 / 12)
    assert F.ventas_para_cubrir(mes, 42000) == 3 and F.ventas_para_cubrir(mes, -1) is None


def test_fechas():
    f = C.fechas("mes", date(2026, 12, 28), "")
    assert (f["desde"], f["hasta"], f["antes"], f["mes"]) == ("2026-12-01", "2026-12-28", ("2026-11-01", "2026-11-28"), "2026-12")
    # El 31 de marzo se compara con todo febrero, no con días que no existen.
    assert C.fechas("mes", date(2027, 3, 31), "")["antes"] == ("2027-02-01", "2027-02-28")
    assert C.fechas("mes-pasado", date(2027, 1, 3), "")["desde"] == "2026-12-01"
    assert C.fechas("7", date(2026, 12, 28), "")["antes"] == ("2026-12-15", "2026-12-21")
    assert C.fechas("todo", date(2026, 12, 28), "2026-09-08")["desde"] == "2026-09-08"


def _cita(i, email, dia, cancelada=False):
    return {"id": f"c{i}", "email": email, "inicio": f"2026-12-{dia:02d}T17:00:00Z", "cancelada": cancelada}


def test_embudo_por_personas_y_todo_suma():
    citas = [
        _cita(1, "faltó@x.com", 3), _cita(2, "faltó@x.com", 5),  # faltó y volvió: cuenta una vez
        _cita(3, "compra@x.com", 4), _cita(4, "noencaja@x.com", 6), _cita(5, "cancela@x.com", 7, True),
        _cita(6, "sin@x.com", 8), _cita(7, "futura@x.com", 30), _cita(8, "prueba@x.com", 8), _cita(9, "nada@x.com", 9),
        _cita(10, "quitada@x.com", 9),
    ]
    res = [
        {"cita_id": "c1", "email": "faltó@x.com", "resultado": "no-vino"},
        {"cita_id": "c2", "email": "faltó@x.com", "resultado": "piensa"},
        {"cita_id": "c4", "email": "noencaja@x.com", "resultado": "no-encaja"},
        {"cita_id": "c9", "email": "nada@x.com", "resultado": "no-vino"},
        {"cita_id": "c10", "email": "quitada@x.com", "resultado": "quitada"},
        {"cita_id": "vieja", "email": "vieja@x.com", "resultado": "mas-adelante", "inicio": "2026-12-02T10:00:00Z"},
        {"cita_id": "otro-mes", "email": "otro@x.com", "resultado": "piensa", "inicio": "2026-11-02T10:00:00Z"},
    ]
    e = C.embudo(citas, res, {"compra@x.com", "nada@x.com"}, {"prueba@x.com"}, "2026-12-01", "2026-12-31", AHORA)
    assert e["agendaron"] == 7 and e["por_venir"] == 1
    assert (e["vinieron"], e["oferta"], e["compraron"]) == (4, 3, 1)
    assert e["agendaron"] == e["vinieron"] + e["no_vino"] + e["cancelaron"] + e["sin_apuntar"]
    assert e["vinieron"] == e["oferta"] + e["no_encajan"]
    assert e["oferta"] == e["compraron"] + e["dijo_que_si"] + e["piensa"] + e["mas_adelante"]
    # Pagó sin venir a la llamada: es venta, pero no de este embudo.
    assert e["estados"]["nada@x.com"] == "no-vino" and e["llamadas_sin_apuntar"] == 1


def test_palanca():
    e = {"agendaron": 64, "vinieron": 41, "oferta": 33, "compraron": 12}
    p = C.palanca(e, 79700, 30)
    assert p["clave"] == "asistencia" and p["ahora"] == 64 and p["ventas_al_mes"] == 2.0
    assert C.palanca({**e, "agendaron": 5}, 79700, 30) is None  # con cinco no se opina
    assert C.palanca({"agendaron": 20, "vinieron": 18, "oferta": 17, "compraron": 8}, 79700, 30)["clave"] == "agendas"


def test_canales():
    v = [{"email": "a@x.com", "vendido_cents": 79700}, {"email": "z@x.com", "vendido_cents": 59700}]
    filas = C.por_canal({"a@x.com": "anuncios", "b@x.com": "redes"}, {"a@x.com": "compro", "b@x.com": "no-vino", "c@x.com": "futura"}, v, lambda m: {"a@x.com": "anuncios", "b@x.com": "redes"}.get(m, "otros"), {"publicidad": 20000, "contenido": 10000})
    por = {f["canal"]: f for f in filas}
    assert set(por) == {"anuncios", "redes", "otros"}
    assert por["anuncios"]["cac_cents"] == 30000 and por["anuncios"]["roas"] == 3.98
    assert por["redes"]["agendan"] == 1 and por["redes"]["vienen"] == 0 and por["redes"]["cac_cents"] is None
    assert sum(f["compran"] for f in filas) == 2


def test_ajustes_y_trozo_del_mes():
    a = C.normalizar({"iva_pct": "abc", "objetivos": {"2027-01": 25, "x": 1}, "clases": [{"nombre": "A", "importe_cents": 100, "veces": 1}]})
    assert a["iva_pct"] == 21 and a["objetivos"] == {"2027-01": 25} and len(a["clases"]) == 1
    assert C.normalizar(None)["clases"][0]["importe_cents"] == 5000
    assert C.trozo_del_mes(31000, "2026-12", "2026-12-22", "2026-12-28") == 7000
    assert C.trozo_del_mes(31000, "2026-11", "2026-12-01", "2026-12-28") == 0


# ── Meta ────────────────────────────────────────────────────────────────────


def _f(dia, cid="1", utm="vsl", cents=1000):
    return {"dia": dia, "campana_id": cid, "campana": f"C{cid}", "utm": utm, "gasto_cents": cents, "impresiones": 10, "clics": 1}


def test_utm_de():
    assert MA.utm_de("utm_source=facebook&utm_campaign=vsl-matricula-oct26&utm_content={{ad.name}}") == "vsl-matricula-oct26"
    assert MA.utm_de("utm_campaign={{campaign.name}}", "Reto enero") == "Reto enero"
    assert MA.utm_de("utm_campaign={{campaign.id}}") == "" and MA.utm_de("") == ""


def test_meta_no_cuenta_doble():
    a_mano = [
        {"utm_campaign": "VSL", "plataforma": "meta", "inicio": "2026-10-10", "gasto_cents": 5000},
        {"utm_campaign": "otra", "plataforma": "meta", "inicio": "2026-12-05", "gasto_cents": 7000},
        {"utm_campaign": "yt", "plataforma": "youtube", "inicio": "2026-12-05", "gasto_cents": 9000},
        {"utm_campaign": "vieja", "plataforma": "meta", "inicio": "2026-10-01", "gasto_cents": 3000},
    ]
    filas = [_f("2026-10-11"), _f("2026-12-02"), _f("2026-10-12", "2", "suelta"), _f("2026-12-03", "2", "suelta")]
    quedan, cuentan = MA.sin_repetir(a_mano, filas, "2026-12-01")
    # La que se sabe por Meta deja de contar a mano, y se cuenta entera por Meta.
    assert [a["utm_campaign"] for a in quedan] == ["yt", "vieja"]
    assert [(f["campana_id"], f["dia"]) for f in cuentan] == [("1", "2026-10-11"), ("1", "2026-12-02"), ("2", "2026-12-03")]
    # Sin nada de Meta, todo como antes.
    assert MA.sin_repetir(a_mano, [], "") == (a_mano, [])


def test_una_campana_nuestra_trae_lo_de_antes_de_conectar():
    bf = {"clave": "black-friday", "ids": ["8", "9"], "inicio": "2026-10-29", "fin": "2026-11-30"}
    crudas = [_f("2026-10-20", "8", ""), _f("2026-11-02", "8", ""), _f("2026-11-27", "9", "bf-ads", 2500), _f("2026-11-28", "1", "vsl"), _f("2026-12-02", "9", "bf-ads")]
    filas = MA.con_campana(crudas, [bf])
    assert [(f["utm"], bool(f.get("elegida"))) for f in filas] == [("", False), ("black-friday", True), ("black-friday", True), ("vsl", False), ("bf-ads", False)]
    # Cuenta en Gastos y KPIs aunque Meta se conectara en diciembre; lo no elegido, no.
    _, cuentan = MA.sin_repetir([], filas, "2026-12-01")
    assert [f["dia"] for f in cuentan] == ["2026-11-02", "2026-11-27", "2026-12-02"]
    # Lo apuntado a mano en Anuncios con ese utm deja de contar.
    assert MA.sin_repetir([{"utm_campaign": "Black-Friday", "plataforma": "meta", "inicio": "2026-10-29", "gasto_cents": 9}], filas, "2026-12-01")[0] == []
    g = next(x for x in MA.juntar([], filas, "2026-12-01") if x["utm_campaign"] == "black-friday")
    assert g["gasto_cents"] == 3500 and [p["gasto_cents"] for p in g["partes"]] == [1000, 2500]
    from src.services.stats.analitica import campana_de

    p = MA.posibles(crudas, "black-friday", "2026-10-29", "2026-11-30", ["8"], campana_de)
    assert [(x["id"], x["gasto_cents"], x["elegida"], x["sugerida"]) for x in p] == [("8", 1000, True, False), ("9", 2500, False, True), ("1", 1000, False, False)]


def test_campanas_juntas_y_gastos():
    todas = MA.juntar([{"id": 7, "nombre": "Mía", "utm_campaign": "VSL", "gasto_cents": 1, "plataforma": "meta", "inicio": "2026-10-10"}], [_f("2026-10-11"), _f("2026-12-02"), _f("2026-12-03", "2", "")], "2026-12-01")
    assert todas[0]["id"] == 7 and todas[0]["gasto_cents"] == 2000 and todas[0]["de_meta"]
    assert todas[1]["id"] is None and todas[1]["utm_campaign"] == "" and todas[1]["nombre"] == "C2"
    g = MA.como_gastos([_f("2026-12-02"), _f("2026-12-01"), _f("2026-11-30")])
    assert sorted((x["fecha"], x["importe_cents"]) for x in g) == [("2026-11-30", 1000), ("2026-12-01", 2000)]


@pytest.mark.asyncio
async def test_leer_de_meta_con_paginas_y_sin_la_clave_en_la_direccion(monkeypatch):
    vistas = []

    def responde(req: httpx.Request) -> httpx.Response:
        vistas.append(req)
        if req.url.path.endswith("/me/adaccounts"):
            return httpx.Response(200, json={"data": [{"account_id": "99"}]})
        if req.url.path.endswith("/insights"):
            if req.url.params.get("after"):
                return httpx.Response(200, json={"data": [{"campaign_id": "2", "campaign_name": "B", "spend": "3.10", "date_start": "2026-12-02"}]})
            return httpx.Response(200, json={"data": [{"campaign_id": "1", "campaign_name": "A", "spend": "12.345", "impressions": "900", "clicks": "20", "date_start": "2026-12-01", "account_currency": "EUR"}], "paging": {"cursors": {"after": "X"}, "next": "https://…"}})
        return httpx.Response(200, json={"data": [{"campaign_id": "1", "creative": {"url_tags": "utm_campaign=vsl"}}, {"campaign_id": "2"}]})

    real = httpx.AsyncClient
    monkeypatch.setenv("LEARNHOUSE_META_ADS_TOKEN", "secreto")
    monkeypatch.setattr(MA.httpx, "AsyncClient", lambda **k: real(transport=httpx.MockTransport(responde)))
    filas, info = await MA.leer_de_meta("2026-12-01", "2026-12-02")
    assert [(f["campana_id"], f["gasto_cents"], f["utm"]) for f in filas] == [("1", 1234, "vsl"), ("2", 310, "")]
    assert info == {"cuenta": "act_99", "moneda": "EUR"}
    assert all("secreto" not in str(r.url) and r.headers["authorization"] == "Bearer secreto" for r in vistas)
