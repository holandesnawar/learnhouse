from datetime import datetime, timezone

from src.services.stats.campanas_cierre import cierre, es_de, pasos_de, ventas_hasta_de

AHORA = datetime(2026, 12, 2, 12, tzinfo=timezone.utc)
BF = {"id": 1, "nombre": "Black Friday 2026", "utm": "black-friday", "inicio": "2026-10-29", "fin": "2026-11-30", "ventas_hasta": ""}


def ev(kind, when, **extra):
    return {"kind": kind, "when": when, "extra": extra, "utm_campaign": extra.pop("utm", "")}


def persona(email, **k):
    base = {"email": email, "nombre": email.split("@")[0], "bf": True, "campanas": [], "reservo": "", "vino": False, "no_vino": False, "fuente": "Instagram", "canal": "organico", "dia": "2026-11-05", "entro": "2026-11-05T10:00:00+00:00"}
    base.update(k)
    return base


def test_fechas_y_pertenencia():
    assert ventas_hasta_de(BF) == "2026-12-14"
    assert es_de(persona("a@x.com"), "black-friday")
    assert not es_de(persona("a@x.com", bf=False), "black-friday")
    assert es_de(persona("a@x.com", bf=False, campanas=["clase-gratis-02nov"]), "clase-gratis-02nov")
    assert not es_de(persona("a@x.com"), "")


def test_pasos_solo_dentro_de_la_campana():
    eventos = [
        ev("cualificacion", "2026-09-01T10:00:00+00:00", apto=False),
        ev("bf-lista", "2026-11-05T10:00:00+00:00"),
        ev("ebook", "2026-11-05T10:05:00+00:00", importe_cents=100),
        ev("admision", "2026-11-06T10:00:00+00:00", ultima="Horas a la semana"),
    ]
    p = pasos_de(eventos, "black-friday", "2026-10-29", "2026-12-14")
    assert p["lista"] and p["ebook"] and p["formulario"]
    assert not p["termino"]  # la de septiembre no cuenta
    assert p["se_quedo_en"] == "Horas a la semana"
    assert p["primero"].startswith("2026-11-05")


def test_cierre_completo():
    fichas = {
        "compra@x.com": {"eventos": [ev("bf-lista", "2026-11-05T10:00:00+00:00"), ev("ebook", "2026-11-05T10:05:00+00:00", importe_cents=100), ev("cualificacion", "2026-11-06T10:00:00+00:00", apto=True)], "telefono": "+316"},
        "noencaja@x.com": {"eventos": [ev("ebook", "2026-11-07T10:00:00+00:00", importe_cents=100), ev("cualificacion", "2026-11-07T11:00:00+00:00", apto=False, motivo_fuera="Sin capacidad de inversión")]},
        "medias@x.com": {"eventos": [ev("bf-lista", "2026-11-08T10:00:00+00:00"), ev("admision", "2026-11-08T10:10:00+00:00", ultima="Edad")]},
        "novino@x.com": {"eventos": [ev("ebook", "2026-11-09T10:00:00+00:00", importe_cents=100)]},
        "otra@x.com": {"eventos": []},
    }
    personas = [
        persona("compra@x.com", reservo="2026-11-06T12:00:00+00:00", reservo_inicio="2026-11-10T18:00:00+00:00", vino=True, canal="ads", fuente="Meta · anuncios", dia="2026-11-05"),
        persona("noencaja@x.com", dia="2026-09-01"),
        persona("medias@x.com"),
        persona("novino@x.com", reservo="2026-11-09T12:00:00+00:00", reservo_inicio="2026-11-12T18:00:00+00:00", no_vino=True),
        persona("otra@x.com", bf=False),
    ]
    ventas = [
        {"email": "compra@x.com", "fecha": "2026-11-10T19:00:00+00:00", "paid_at": "2026-11-10T19:00:00+00:00", "vendido_cents": 59700, "cobrado_cents": 23000, "por_cobrar_cents": 36700, "perdido_cents": 0, "plazos": {"total_cents": 69000}},
        {"email": "otra@x.com", "fecha": "2026-11-10T19:00:00+00:00", "paid_at": "2026-11-10", "vendido_cents": 43500, "cobrado_cents": 43500, "por_cobrar_cents": 0, "perdido_cents": 0, "plazos": None},
    ]
    gastos = [{"id": 7, "fecha": "2026-11-01", "categoria": "contenido", "concepto": "Vídeo UGC", "importe_cents": 15000}]
    anuncios = [{"nombre": "BF lista", "gasto_cents": 30000, "plataforma": "meta"}]
    comisiones = {"compra@x.com": {"cents": 8955, "pagada": False, "pct": 15, "closer": "Diego"}}
    r = cierre(BF, personas, fichas, ventas, gastos, anuncios, comisiones, {"compra@x.com": ["pagado"]}, AHORA)

    assert r["personas"] == 4  # «otra» no pasó por Black Friday
    assert r["nuevos"] == 3 and r["ya_conocian"] == 1
    emb = {e["clave"]: e["n"] for e in r["embudo"]}
    assert emb["ebook"] == 3 and emb["reservaron"] == 2 and emb["vinieron"] == 1 and emb["pagaron"] == 1
    d = r["dinero"]
    assert d["ebook_cents"] == 300
    assert d["formacion"]["vendido_cents"] == 59700 and d["formacion"]["cobrado_cents"] == 23000
    assert d["gasto_total_cents"] == 15000 + 30000 + 8955
    assert d["por_pagar_cents"] == 8955
    # Lo que ha entrado menos lo que ya ha salido (la comisión pendiente aún no).
    assert d["en_caja_cents"] == 23300 - 45000
    assert d["resultado_final_cents"] == 60000 - 53955
    k = r["kpis"]
    assert k["cac_cents"] == 45000  # sin la comisión del closer (28/12)
    assert k["pct_asistencia"] == 50.0
    etapas = {g["clave"]: g for g in r["grupos"]}
    assert etapas["no-encaja"]["personas"][0]["detalle"] == "Sin capacidad de inversión"
    assert etapas["a-medias"]["personas"][0]["detalle"] == "Se quedó en «Edad»"
    assert "no-vino" in etapas and "pago" in etapas
    assert r["motivos_no_encaja"] == [{"motivo": "Sin capacidad de inversión", "n": 1}]
    assert r["ventas"][0]["comision_cents"] == 8955
    assert r["fuentes"][0]["fuente"] == "Meta · anuncios"


def test_publicidad_a_mano_que_parece_de_meta():
    from src.services.stats.campanas_cierre import _ids, meta_a_mano

    g = lambda concepto, cat="publicidad", prov="": {"concepto": concepto, "categoria": cat, "proveedor": prov, "importe_cents": 100}  # noqa: E731
    assert [x["concepto"] for x in meta_a_mano([g("Anuncios BF"), g("Campaña", prov="Meta"), g("TikTok"), g("Vídeo para Instagram", "contenido")])] == ["Anuncios BF", "Campaña"]
    assert _ids('["12", 7, "x"]') == ["12", "7"] and _ids("") == [] and _ids(None) == []


def test_llamada_pasada_sin_apuntar():
    personas = [persona("a@x.com", reservo="2026-11-06T12:00:00+00:00", reservo_inicio="2026-11-10T18:00:00+00:00")]
    r = cierre(BF, personas, {"a@x.com": {"eventos": []}}, [], [], [], {}, {}, AHORA)
    assert r["grupos"][0]["clave"] == "sin-apuntar"


def test_otras_ventas_de_esas_fechas():
    """«Solo hay 6 ventas, no puede ser» (03/12/2026): las ventas de las
    fechas de gente que no pasó por Black Friday salen aparte y, con
    `todas`, cuentan en el cierre. También quien no tiene rastro."""
    personas = [persona("bf@x.com"), persona("antes@x.com", bf=False, fuente="Meta · anuncios", dia="2026-10-10")]
    ventas = [
        {"email": "bf@x.com", "fecha": "2026-11-10", "paid_at": "2026-11-10", "vendido_cents": 59700, "cobrado_cents": 59700, "por_cobrar_cents": 0, "perdido_cents": 0, "plazos": None},
        {"email": "antes@x.com", "fecha": "2026-11-20", "paid_at": "2026-11-20", "vendido_cents": 69000, "cobrado_cents": 23000, "por_cobrar_cents": 46000, "perdido_cents": 0, "plazos": {"total_cents": 69000}},
        {"email": "mano@x.com", "nombre": "Ana Mano", "fecha": "2026-11-25", "paid_at": "2026-11-25", "vendido_cents": 43500, "cobrado_cents": 43500, "por_cobrar_cents": 0, "perdido_cents": 0, "plazos": None},
        {"email": "viejo@x.com", "fecha": "2026-10-01", "paid_at": "2026-10-01", "vendido_cents": 43500, "cobrado_cents": 43500, "por_cobrar_cents": 0, "perdido_cents": 0, "plazos": None},
    ]
    fichas = {"bf@x.com": {"eventos": []}, "antes@x.com": {"eventos": []}}
    r = cierre(BF, personas, fichas, ventas, [], [], {}, {}, AHORA)
    assert r["dinero"]["formacion"]["ventas"] == 1
    assert r["otras_totales"]["ventas"] == 2  # la de octubre no es de esas fechas
    assert {o["email"] for o in r["otras_ventas"]} == {"antes@x.com", "mano@x.com"}
    assert next(o for o in r["otras_ventas"] if o["email"] == "mano@x.com")["fuente"] == "Sin rastro en la escuela"

    t = cierre(BF, personas, fichas, ventas, [], [], {}, {}, AHORA, todas=True)
    assert t["todas"] and t["dinero"]["formacion"]["ventas"] == 3
    assert t["dinero"]["formacion"]["vendido_cents"] == 59700 + 69000 + 43500
    assert {v["email"]: v["por_campana"] for v in t["ventas"]} == {"bf@x.com": True, "antes@x.com": False, "mano@x.com": False}
