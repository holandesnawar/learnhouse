"""
Los KPIs de ventas, en Estadísticas → KPIs (20/10/2026).

Pedido del usuario: "cuánto % de llamadas se cierra, cuántas entran al día,
qué porcentaje no se presenta, qué porcentaje ve el anuncio y de ahí cuántos
dejan su mail y datos y cuántos no, cuántos ven el vídeo y continúan y
cuántos en el vídeo se van".

Tres bloques, cada uno con su unidad (no se mezclan):

1. **Embudo de la web** (sesiones anónimas, `embudo_visitas.py`): entran en
   la página → dejan sus datos → play → mitad → vídeo entero → formulario →
   preguntas → reservan. Por embudo y por canal (anuncio de pago u orgánico).
2. **Embudo de ventas** (personas que ENTRARON en el periodo): entran →
   (si vinieron por el proceso de admisión) vídeo entero → terminan las
   preguntas → encajan → reservan llamada → se presentan → pagan. Es una
   cohorte: cada % es sobre la misma gente, así que no se descuadra.
3. **Llamadas con fecha en el periodo**: las de Calendly (si está
   conectado) con su «¿Qué pasó?»: presentadas, no vinieron, sin apuntar,
   futuras, canceladas; % de asistencia, % de no-show y % de cierre (de las
   personas que se presentaron, cuántas han pagado ya).
   Sin Calendly, solo las que tienen «¿Qué pasó?» apuntado.

Más las ventas cobradas en el periodo y una serie por día para la gráfica.
Quien está fuera de los números (`metric_exclusion`) no cuenta en nada.

`calcular` es pura (con test, `test_kpis.py`); `kpis` reúne los datos.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Any, Optional
from zoneinfo import ZoneInfo

ZONA = ZoneInfo("Europe/Amsterdam")

#: Se presentó a la llamada (los resultados de «¿Qué pasó?» menos «No vino»).
VINO = {"pagado", "compra", "piensa", "mas-adelante", "no-encaja"}
#: Desde cuándo se apunta si la persona confirmó su llamada (`confirmar_llamada.py`).
CONFIRMAR_DESDE = "2026-10-27"
_RESERVA = {"reunion", "llamada-equipo"}
_ENTRA_TAMBIEN = {"enlace-pago"}


def _instante(texto: str) -> Optional[datetime]:
    if not texto:
        return None
    try:
        d = datetime.fromisoformat(str(texto).replace("Z", "+00:00"))
    except ValueError:
        return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def dia_nl(texto: str) -> str:
    d = _instante(texto)
    return d.astimezone(ZONA).strftime("%Y-%m-%d") if d else ""


def _pct(parte: int, total: int) -> Optional[float]:
    return round(parte * 100 / total, 1) if total else None


def cuando_entro(ficha: dict) -> str:
    """Su primera matrícula (pidió plaza, dejó sus datos en la admisión,
    llegó al pago…) o el primer enlace de pago que le creó el equipo. Vacío si
    solo bajó una guía: esos no son entradas de ventas."""
    candidatos = [ficha.get("matricula_at") or ""]
    for e in ficha.get("eventos") or []:
        if e.get("kind") in _ENTRA_TAMBIEN:
            candidatos.append(e.get("when") or "")
            break
    fechas = [c for c in candidatos if _instante(c)]
    return min(fechas, key=lambda c: _instante(c)) if fechas else ""


def _llamadas(
    citas: Optional[list[dict]],
    resultados: list[dict],
    eventos_equipo: list[dict],
    pagaron: set[str],
    fuera: set[str],
    desde: str,
    hasta: str,
    ahora: datetime,
    confirmadas: Optional[set[str]] = None,
) -> dict:
    """Las llamadas con fecha en el periodo, una por cita, con su estado.
    `confirmadas`: los ids de las citas que la persona confirmó antes
    (`confirmar_llamada.py`), para comparar el no-show con y sin confirmar."""
    confirmadas = confirmadas or set()
    por_cita = {r["cita_id"]: r for r in resultados if r.get("cita_id")}
    lista: list[dict] = []
    vistas: set[str] = set()

    def entra(email: str, inicio: str) -> bool:
        return bool(email) and email not in fuera and desde <= dia_nl(inicio) <= hasta

    for c in citas or []:
        email = (c.get("email") or "").strip().lower()
        cid = c.get("id") or ""
        res = por_cita.get(cid)
        if (res or {}).get("resultado") == "quitada" or not entra(email, c.get("inicio") or ""):
            continue
        # Una hora que se movió a otra (en Calendly o desde la escuela, 31/10)
        # no es una cancelación: la llamada sigue, con su cita nueva.
        if c.get("reprogramada"):
            continue
        vistas.add(cid)
        lista.append({"email": email, "inicio": c.get("inicio") or "", "cancelada": c.get("estado") == "cancelada",
                      "resultado": (res or {}).get("resultado", ""), "confirmada": cid in confirmadas})
    # Lo apuntado en «¿Qué pasó?» que Calendly ya no devuelve (más de 45 días)
    # o sin Calendly conectado.
    for r in resultados:
        cid = r.get("cita_id") or ""
        email = (r.get("email") or "").strip().lower()
        if cid in vistas or r.get("resultado") == "quitada" or not entra(email, r.get("inicio") or ""):
            continue
        vistas.add(cid)
        lista.append({"email": email, "inicio": r.get("inicio") or "", "cancelada": False, "resultado": r.get("resultado") or "",
                      "confirmada": cid in confirmadas})
    # Sin Calendly: las que agendó el equipo desde la escuela (llevan la hora).
    if citas is None:
        for e in eventos_equipo:
            email = (e.get("email") or "").strip().lower()
            inicio = (e.get("extra") or {}).get("inicio") or ""
            clave = f"equipo:{email}:{inicio}"
            if clave in vistas or not entra(email, inicio):
                continue
            if any(x["email"] == email and dia_nl(x["inicio"]) == dia_nl(inicio) for x in lista):
                continue
            vistas.add(clave)
            lista.append({"email": email, "inicio": inicio, "cancelada": False, "resultado": ""})

    cuentas = {"agendadas": 0, "canceladas": 0, "futuras": 0, "hechas": 0, "presentadas": 0, "no_vino": 0,
               "sin_apuntar": 0, "pagadas_sin_apuntar": 0}
    resultados_n = {k: 0 for k in ("pagado", "compra", "piensa", "mas-adelante", "no-encaja", "no-vino")}
    presentados: set[str] = set()
    for x in lista:
        x["dia"] = dia_nl(x["inicio"])
        if x["cancelada"]:
            cuentas["canceladas"] += 1
            x["estado"] = "cancelada"
            continue
        cuentas["agendadas"] += 1
        res = x["resultado"]
        momento = _instante(x["inicio"])
        if res in resultados_n:
            resultados_n[res] += 1
        if res in VINO:
            cuentas["presentadas"] += 1
            presentados.add(x["email"])
            x["estado"] = "presentada"
        elif res == "no-vino":
            cuentas["no_vino"] += 1
            x["estado"] = "no-vino"
        elif x["email"] in pagaron:
            # Sin «¿Qué pasó?», pero pagó: se presentó (y cerró).
            cuentas["presentadas"] += 1
            cuentas["pagadas_sin_apuntar"] += 1
            presentados.add(x["email"])
            x["estado"] = "presentada"
        elif momento and momento > ahora:
            cuentas["futuras"] += 1
            x["estado"] = "futura"
        else:
            cuentas["sin_apuntar"] += 1
            x["estado"] = "sin-apuntar"
        if momento and momento <= ahora:
            cuentas["hechas"] += 1

    # ¿Sirve confirmar? (27/10): el no-show de las llamadas que la persona
    # confirmó antes contra el de las que no. Solo desde el día en que se
    # empezó a apuntar: antes no se podía confirmar ninguna.
    def _no_show(sel: list[dict]) -> dict:
        nv = sum(1 for x in sel if x["estado"] == "no-vino")
        return {"con_resultado": len(sel), "no_vino": nv, "pct_no_show": _pct(nv, len(sel))}

    comparables = [x for x in lista if x["dia"] >= CONFIRMAR_DESDE and x.get("estado") in ("presentada", "no-vino")]
    confirmacion = {
        "desde": CONFIRMAR_DESDE,
        "confirmadas": sum(1 for x in lista if x.get("estado") != "cancelada" and x.get("confirmada")),
        "si": _no_show([x for x in comparables if x.get("confirmada")]),
        "no": _no_show([x for x in comparables if not x.get("confirmada")]),
    }

    cerradas = {e for e in presentados if e in pagaron}
    van_a_pagar = {x["email"] for x in lista if x.get("resultado") == "compra" and x["email"] not in pagaron}
    con_resultado = cuentas["presentadas"] + cuentas["no_vino"]
    return {
        **cuentas,
        "resultados": resultados_n,
        "personas_presentadas": len(presentados),
        "personas_cerradas": len(cerradas),
        "van_a_pagar_sin_pagar": len(van_a_pagar),
        "pct_asistencia": _pct(cuentas["presentadas"], con_resultado),
        "pct_no_show": _pct(cuentas["no_vino"], con_resultado),
        "pct_cierre": _pct(len(cerradas), len(presentados)),
        "confirmacion": confirmacion,
        "lista": lista,
    }


def _embudo_ventas(entradas: list[dict], citas_por_email: dict[str, list], presentados: set[str], pagaron: set[str]) -> dict:
    """La cohorte de quien entró en el periodo, paso a paso."""
    from src.services.panel.cliente import proceso_admision

    n = len(entradas)
    admision = video = preguntas = encajan = reservan = presentan = pagan = 0
    for f in entradas:
        eventos = f.get("eventos") or []
        proceso = proceso_admision(eventos) or {}
        if proceso.get("embudo") == "admision":
            admision += 1
            if proceso.get("video") == "visto":
                video += 1
        if proceso.get("terminado"):
            preguntas += 1
            if proceso.get("apto"):
                encajan += 1
        email = f["email"]
        # Quien se presentó a una llamada la reservó, aunque la reserva no
        # conste (hecha en Calendly a mano, o de hace más de 45 días).
        if any(e.get("kind") in _RESERVA for e in eventos) or citas_por_email.get(email) or email in presentados:
            reservan += 1
        if email in presentados:
            presentan += 1
        if email in pagaron:
            pagan += 1
    pasos = [
        ("entran", "Entran (dejan sus datos o llegan al pago)", n, None),
        ("admision", "Por el proceso de admisión", admision, n),
        ("video", "Ven el vídeo entero", video, admision),
        ("preguntas", "Terminan las preguntas", preguntas, n),
        ("encajan", "Encajan", encajan, preguntas),
        ("reservan", "Reservan llamada", reservan, n),
        ("presentan", "Se presentan a la llamada", presentan, reservan),
        ("pagan", "Pagan", pagan, n),
    ]
    return {
        "pasos": [
            {"clave": c, "nombre": nombre, "n": v, "sobre": base, "pct": _pct(v, base) if base is not None else None}
            for c, nombre, v, base in pasos
            if c != "video" or v  # sin vídeo en la web, ese paso no existe
        ]
    }


def por_closer(lista: list[dict], closers: dict[str, str], pagaron: set[str]) -> list[dict]:
    """Las llamadas del periodo repartidas por el closer que lleva a cada
    persona (28/10, con la segunda closer): agendadas, presentadas, no vino,
    cerradas (se presentó y ya pagó), % de no-show y % de cierre. Las que no
    tiene nadie, en «Sin asignar». Vacía si no hay ningún closer asignado.
    Función pura."""
    if not any(closers.get(x["email"]) for x in lista):
        return []
    grupos: dict[str, dict] = {}
    for x in lista:
        if x.get("estado") == "cancelada":
            continue
        quien = closers.get(x["email"]) or "Sin asignar"
        g = grupos.setdefault(quien, {"closer": quien, "agendadas": 0, "presentadas": 0, "no_vino": 0, "_vinieron": set()})
        g["agendadas"] += 1
        if x.get("estado") == "presentada":
            g["presentadas"] += 1
            g["_vinieron"].add(x["email"])
        elif x.get("estado") == "no-vino":
            g["no_vino"] += 1
    salida = []
    for g in grupos.values():
        vinieron = g.pop("_vinieron")
        cerradas = sum(1 for e in vinieron if e in pagaron)
        salida.append({
            **g,
            "cerradas": cerradas,
            "pct_no_show": _pct(g["no_vino"], g["presentadas"] + g["no_vino"]),
            "pct_cierre": _pct(cerradas, len(vinieron)),
        })
    return sorted(salida, key=lambda g: (g["closer"] == "Sin asignar", -g["agendadas"], g["closer"]))


def calcular(
    *,
    fichas: list[dict],
    citas: Optional[list[dict]],
    resultados: list[dict],
    pagaron: set[str],
    fuera: set[str],
    visitas: list,
    ventas: list[dict],
    plazos_emails: set[str],
    desde: str,
    hasta: str,
    ahora: datetime,
    closers: Optional[dict[str, str]] = None,
) -> dict:
    from src.services.contactos.embudo_visitas import resumen as resumen_visitas, visitas_por_dia
    from src.services.panel.pipeline import canal_de

    fichas = [f for f in fichas if f["email"] not in fuera]

    # ── entradas ──
    entradas = []
    for f in fichas:
        dia = dia_nl(cuando_entro(f))
        if dia and desde <= dia <= hasta:
            entradas.append({**f, "_dia": dia, "_canal": canal_de(f).get("canal", "organico")})

    eventos_equipo = [e for f in fichas for e in f.get("eventos") or [] if e.get("kind") == "llamada-equipo"]
    from src.services.contactos.confirmar_llamada import ids_confirmadas

    llamadas = _llamadas(citas, resultados, eventos_equipo, pagaron, fuera, desde, hasta, ahora, ids_confirmadas(fichas))
    presentados = {x["email"] for x in llamadas["lista"] if x.get("estado") == "presentada"}

    citas_por_email: dict[str, list] = {}
    for c in citas or []:
        if c.get("estado") != "cancelada":
            citas_por_email.setdefault((c.get("email") or "").lower(), []).append(c)
    # Para la cohorte cuenta cualquier llamada a la que se presentaron, sea del
    # periodo o de después.
    for r in resultados:
        if r.get("resultado") in VINO:
            presentados.add((r.get("email") or "").strip().lower())

    # ── reservas hechas cada día (cuándo reservaron, no para cuándo) ──
    reservas_dia: dict[str, int] = {}
    vistas: set[str] = set()
    for c in citas or []:
        email = (c.get("email") or "").lower()
        dia = dia_nl(c.get("reservada") or "")
        if email in fuera or not (desde <= dia <= hasta) or c.get("reprogramada"):
            continue
        vistas.add(f"{email}:{dia}")
        reservas_dia[dia] = reservas_dia.get(dia, 0) + 1
    for f in fichas:
        for e in f.get("eventos") or []:
            if e.get("kind") not in _RESERVA:
                continue
            dia = dia_nl(e.get("when") or "")
            clave = f"{f['email']}:{dia}"
            if desde <= dia <= hasta and clave not in vistas:
                vistas.add(clave)
                reservas_dia[dia] = reservas_dia.get(dia, 0) + 1

    # ── ventas cobradas en el periodo ──
    propias = [v for v in ventas if v["email"] not in fuera and desde <= dia_nl(v["paid_at"]) <= hasta]
    con_llamada_emails = {x["email"] for x in llamadas["lista"]} | set(citas_por_email) | {
        (r.get("email") or "").lower() for r in resultados
    }
    tipos = {"unico": 0, "plazos": 0, "otro": 0}
    for v in propias:
        if v["email"] in plazos_emails:
            tipos["plazos"] += 1
        elif v.get("recorrido") == "reserva":
            tipos["otro"] += 1
        else:
            tipos["unico"] += 1
    # Vendido ≠ cobrado (22/11/2026, `ventas.py`): `amount_cents` es lo que ha
    # entrado; `vendido_cents`, el total de la venta (con plazos, el del plan).
    ingresos = sum(int(v.get("amount_cents") or 0) for v in propias)
    vendido = sum(max(int(v.get("vendido_cents") or 0), int(v.get("amount_cents") or 0)) for v in propias)
    ventas_bloque = {
        "n": len(propias),
        "vendido_cents": vendido,
        "cobrado_cents": ingresos,
        "por_cobrar_cents": vendido - ingresos,
        # Sobre lo vendido: lo que vale cada venta, no lo que ha entrado.
        "ticket_medio_cents": round(vendido / len(propias)) if propias else None,
        "con_llamada": sum(1 for v in propias if v["email"] in con_llamada_emails),
        "tipos": tipos,
    }

    # ── por día ──
    dias: list[str] = []
    d = date.fromisoformat(desde)
    while d.isoformat() <= hasta:
        dias.append(d.isoformat())
        d += timedelta(days=1)
    visitas_dia = visitas_por_dia(visitas)
    serie = []
    for dia in dias:
        llam = [x for x in llamadas["lista"] if x.get("dia") == dia and x.get("estado") != "cancelada"]
        serie.append(
            {
                "dia": dia,
                "visitas": visitas_dia.get(dia, {}).get("visitas", 0),
                "datos": visitas_dia.get(dia, {}).get("datos", 0),
                "entradas": sum(1 for f in entradas if f["_dia"] == dia),
                "entradas_ads": sum(1 for f in entradas if f["_dia"] == dia and f["_canal"] == "ads"),
                "reservas": reservas_dia.get(dia, 0),
                "llamadas": len(llam),
                "presentadas": sum(1 for x in llam if x["estado"] == "presentada"),
                "no_vino": sum(1 for x in llam if x["estado"] == "no-vino"),
                "ventas": sum(1 for v in propias if dia_nl(v["paid_at"]) == dia),
            }
        )

    n_dias = len(dias) or 1
    n_entradas = len(entradas)
    return {
        "desde": desde,
        "hasta": hasta,
        "dias": n_dias,
        "entradas": {
            "n": n_entradas,
            "ads": sum(1 for f in entradas if f["_canal"] == "ads"),
            "organico": sum(1 for f in entradas if f["_canal"] != "ads"),
            "por_dia": round(n_entradas / n_dias, 1),
        },
        "reservas": {"n": sum(reservas_dia.values()), "por_dia": round(sum(reservas_dia.values()) / n_dias, 1)},
        "embudo_web": resumen_visitas(visitas),
        "embudo_ventas": _embudo_ventas(entradas, citas_por_email, presentados, pagaron),
        "llamadas": {k: v for k, v in llamadas.items() if k != "lista"},
        "por_closer": por_closer(llamadas["lista"], closers or {}, pagaron),
        "ventas": ventas_bloque,
        "serie": serie,
    }


def para_el_closer(datos: dict) -> dict:
    """Los KPIs que ve el closer (25/10/2026, "que el closer vea los KPIs sin
    lo de ventas cobradas"): todo igual, pero de las ventas solo cuántas. Sin
    lo cobrado, el ticket medio ni el reparto por forma de pago. Se quita en el
    servidor, no solo en la pantalla. Función pura."""
    salida = dict(datos)
    salida["ventas"] = {"n": int((datos.get("ventas") or {}).get("n") or 0)}
    # Los números de cada closer, solo para los administradores.
    salida.pop("por_closer", None)
    salida["para_closer"] = True
    return salida


async def kpis(dias: int, db_session) -> dict:
    from sqlmodel import select

    from src.db.contact_seguimiento import CallOutcome
    from src.db.plan_pagos import PlanPagos
    from src.services.contactos.agenda import agenda
    from src.services.contactos.contactos import (
        _emails_con_cuenta,
        _todos_los_eventos,
        emails_que_pagaron,
        fusionar_contactos,
    )
    from src.services.contactos.embudo_visitas import filas_entre
    from src.services.contactos.metricas import emails_excluidos

    dias = max(1, min(366, int(dias or 30)))
    hoy = datetime.now(ZONA).date()
    desde = (hoy - timedelta(days=dias - 1)).isoformat()
    hasta = hoy.isoformat()

    fuera = await emails_excluidos(db_session)
    fichas = fusionar_contactos(await _todos_los_eventos(db_session), await _emails_con_cuenta(db_session))
    pagaron = await emails_que_pagaron(db_session)

    try:
        datos_agenda = await agenda()
    except Exception:  # noqa: BLE001
        datos_agenda = {"configurado": False, "citas": []}
    calendly_ok = bool(datos_agenda.get("configurado")) and not datos_agenda.get("error")
    citas = datos_agenda.get("citas") if calendly_ok else None

    resultados = [
        {"cita_id": r.cita_id, "email": r.email, "resultado": r.resultado, "inicio": r.inicio}
        for r in (await db_session.execute(select(CallOutcome))).scalars().all()
    ]
    # Con los excluidos dentro: `calcular` ya los quita con `fuera`.
    from src.services.stats.ventas import leer_ventas

    ventas = [
        {
            "email": v["email"],
            "paid_at": v["paid_at"],
            "amount_cents": v["cobrado_cents"],
            "vendido_cents": v["vendido_cents"],
            "recorrido": v["recorrido"],
        }
        for v in await leer_ventas(db_session, con_excluidos=True)
    ]
    plazos_emails = {
        (p.email or "").strip().lower() for p in (await db_session.execute(select(PlanPagos))).scalars().all()
    }
    visitas = await filas_entre(desde, hasta, db_session)

    # Quién lleva a cada persona, con el nombre de ahora de cada closer.
    try:
        from src.services.panel.pipeline import guardadas
        from src.services.panel.reparto import _equipo_de_la_escuela

        _, eq = await _equipo_de_la_escuela(db_session)
        nombres = {m["id"]: m.get("nombre") or "" for m in eq}
        closers = {
            e: (nombres.get(g.get("closer_id")) or g.get("closer") or "")
            for e, g in (await guardadas(db_session)).items() if g.get("closer_id")
        }
    except Exception:  # noqa: BLE001
        closers = {}

    salida = calcular(
        fichas=fichas, citas=citas, resultados=resultados, pagaron=pagaron, fuera=fuera, visitas=visitas,
        ventas=ventas, plazos_emails=plazos_emails, desde=desde, hasta=hasta, ahora=datetime.now(timezone.utc),
        closers=closers,
    )
    salida["calendly"] = {
        "conectado": calendly_ok,
        "error": datos_agenda.get("error") or "",
        # La agenda de Calendly llega 45 días atrás: más allá, solo lo apuntado.
        "corto": calendly_ok and dias > 45,
    }
    salida["visitas_desde"] = "2026-10-20"
    return salida
