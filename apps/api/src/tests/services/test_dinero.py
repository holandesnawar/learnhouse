"""Dinero → Resumen (28/12/2026): cada pago en el mes en que entró."""

from src.services.stats.dinero import cobros_de, por_meses
from src.services.stats.ventas import venta_de


def test_cada_cuota_cuenta_en_su_mes_y_los_gastos_se_restan():
    plan = {
        "estado": "activo", "cuotas": 4, "cuotas_pagadas": 2, "total_cents": 79700,
        "pagos": [{"fecha": "2026-11-20T10:00:00", "importe_cents": 30000}, {"fecha": "2026-12-20T10:00:00", "importe_cents": 16567}],
    }
    a_plazos = venta_de({"id": 1, "email": "a@x.nl", "amount_cents": 46567, "fecha": "2026-11-20T10:00:00"}, plan)
    unica = venta_de({"id": 2, "email": "b@x.nl", "amount_cents": 59700, "fecha": "2026-10-02T10:00:00"})
    assert cobros_de(unica) == [("2026-10-02T10:00:00", 59700)]
    assert cobros_de(a_plazos) == [("2026-11-20T10:00:00", 30000), ("2026-12-20T10:00:00", 16567)]

    filas = por_meses(
        [a_plazos, unica], [("2026-12-28", 5000)], [{"mes": "2026-12", "gastos_cents": 10000, "por_categoria": {"profes": 10000, "otros": 0}}], "2027-01"
    )
    assert [f["mes"] for f in filas] == ["2027-01", "2026-12", "2026-11", "2026-10"]
    enero, dic, nov, octubre = filas
    assert (enero["cobrado_cents"], enero["queda_cents"]) == (0, 0)
    assert (dic["ventas"], dic["vendido_cents"], dic["cobrado_cents"], dic["queda_cents"]) == (0, 0, 21567, 11567)
    assert dic["por_categoria"] == {"profes": 10000}
    assert (nov["ventas"], nov["vendido_cents"], nov["cobrado_cents"]) == (1, 79700, 30000)
    assert octubre["cobrado_cents"] == 59700


def test_lo_que_no_cuadra_con_el_plan_va_al_primer_dia():
    v = venta_de(
        {"id": 1, "email": "a@x.nl", "amount_cents": 20000, "fecha": "2026-11-01"},
        {"estado": "activo", "total_cents": 60000, "pagos": [{"fecha": "2026-11-01", "importe_cents": 15000}]},
    )
    assert cobros_de(v) == [("2026-11-01", 15000), ("2026-11-01", 5000)]
    assert por_meses([], [], [], "2026-12")[0]["cobrado_cents"] == 0
