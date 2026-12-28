from datetime import date

from src.services.payments import pausa as PA
from src.services.payments.avisos_cobro import con_aviso, leer_avisos, paso_que_toca
from src.services.users.emails import send_recordatorio_cobro_email

D = date(2026, 12, 1)


def test_paso_que_toca():
    assert paso_que_toca(None, D, []) is None
    assert paso_que_toca(D, date(2026, 12, 2), []) is None  # día 1: aún nada
    assert paso_que_toca(D, date(2026, 12, 4), []) == 2  # día 3
    assert paso_que_toca(D, date(2026, 12, 5), [2]) is None
    assert paso_que_toca(D, date(2026, 12, 8), [2]) == 3  # día 7
    assert paso_que_toca(D, date(2026, 12, 9), [2, 3]) is None
    # La tarea no corrió unos días: sale solo el último aviso, no los dos.
    assert paso_que_toca(D, date(2026, 12, 10), []) == 3


def test_avisos_por_factura():
    t = con_aviso("in_1", [2])
    assert leer_avisos(t, "in_1") == [2]
    assert leer_avisos(t, "in_2") == []  # otra cuota empieza de cero
    assert leer_avisos("", "in_1") == [] and leer_avisos("basura", "in_1") == []


def test_regla_con_recordatorios_y_enlace():
    assert PA.limpiar_regla({})["recordatorios"] is True
    assert PA.limpiar_regla({"recordatorios": False})["recordatorios"] is False
    imp = PA.con_impago("", "in_1", "2026-12-01T10:00:00+00:00", 23000, "https://invoice.stripe.com/i/x")
    p = PA.pausa_del_plan(regla={}, estado="fallido", impago=imp, sin_pausa=False, hoy="2026-12-02")
    assert p["pagar_url"] == "https://invoice.stripe.com/i/x"


def test_los_dos_correos():
    a = send_recordatorio_cobro_email("a@x.com", {"paso": 2, "nombre": "Ana Ruiz", "numero": 2, "cuotas": 3, "importe_cents": 23000, "pagar_url": "https://p"}, preview=True)
    b = send_recordatorio_cobro_email("a@x.com", {"paso": 3, "nombre": "Ana", "numero": 2, "cuotas": 3, "importe_cents": 23000, "pagar_url": "https://p", "hoy": "2026-12-17"}, preview=True)
    assert "Recordatorio" in a["subject"] and "230 €" in a["html"] and "https://p" in a["html"]
    assert "Último aviso" in b["subject"] and "14 días" in b["html"]
    # 14 días desde el día siguiente al aviso: hasta el viernes 1 de enero.
    assert "viernes 1 de enero" in b["html"] and "incassobureau" in b["html"]
    assert "Cerraremos tu acceso" in b["html"] and "40 €" in b["html"]
    c = send_recordatorio_cobro_email("a@x.com", {"paso": 3, "pagar_url": "", "importe_cents": 50000}, preview=True)
    assert "75 €" in c["html"] and "te pasamos el enlace" in c["html"]


def test_a_mano_que_pagar_y_con_que_enlace():
    import json
    from types import SimpleNamespace

    from src.services.payments.avisos_cobro import para_el_correo

    imp = PA.con_impago("", "in_1", "2026-12-01T10:00:00+00:00", 23000, "https://invoice.stripe.com/i/x")
    p = SimpleNamespace(impago=imp, cuotas_pagadas=1, cuota_cents=23000, cuotas=4, total_cents=92000, cobros_extra="")
    assert para_el_correo(p) == {"url": "https://invoice.stripe.com/i/x", "cents": 23000, "numero": 2, "factura": "in_1"}
    # Stripe cortó el plan: sin cuota de la suscripción, el enlace de «Cobrar lo que falta».
    extra = json.dumps({"in_9": {"n": [3, 4], "c": 46000, "url": "https://invoice.stripe.com/i/y", "estado": "abierta", "at": "2026-12-03"}})
    p2 = SimpleNamespace(impago="", cuotas_pagadas=2, cuota_cents=23000, cuotas=4, total_cents=92000, cobros_extra=extra)
    assert para_el_correo(p2) == {"url": "https://invoice.stripe.com/i/y", "cents": 46000, "numero": 3, "factura": ""}
    # Sin nada abierto: el correo sale sin botón.
    p3 = SimpleNamespace(impago="", cuotas_pagadas=2, cuota_cents=23000, cuotas=4, total_cents=92000, cobros_extra="")
    assert para_el_correo(p3)["url"] == ""


def test_el_ultimo_aviso_no_llega_el_mismo_dia_que_el_primero():
    from src.services.payments.avisos_cobro import desde_efectivo

    # Stripe falló el 20/11 pero el primer aviso salió el 2/12 (tarea parada).
    d = desde_efectivo(date(2026, 11, 20), ["2026-12-02T09:00:00+00:00"])
    assert d == date(2026, 12, 2)
    assert paso_que_toca(d, date(2026, 12, 2), []) is None
    assert paso_que_toca(d, date(2026, 12, 5), []) == 2
    # Un aviso de una cuota anterior no cuenta.
    assert desde_efectivo(date(2026, 11, 20), ["2026-10-01T09:00:00+00:00"]) == date(2026, 11, 20)


def test_el_enlace_suelto_del_pago_que_toca_gana():
    import json
    from types import SimpleNamespace

    from src.services.payments.avisos_cobro import para_el_correo

    imp = PA.con_impago("", "in_sub3", "2026-11-20T10:00:00+00:00", 13500, "https://invoice.stripe.com/i/sub3")
    extra = json.dumps({"in_x": {"n": [3], "c": 13500, "url": "https://invoice.stripe.com/i/x", "estado": "abierta", "at": "2026-12-03"}})
    p = SimpleNamespace(impago=imp, cuotas_pagadas=2, cuota_cents=13500, cobros_extra=extra)
    assert para_el_correo(p)["url"].endswith("/x")
