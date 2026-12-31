"""
El cierre de cada campaña (02/12/2026, Panel → Dinero → Campañas).

Pedido del usuario, al terminar Black Friday: "ver datos, qué se gastó, qué
números sacamos, dónde apunto esto… hubo gastos extra que no apunté… agrupar
en gasto de campaña: qué tipo de campaña, dónde se fue ese dinero, qué quedó en
caja, cuánto se ganó, quién se quedó fuera, quién no terminó los pasos… KPIs
pero en serio".

Qué es de una campaña:

- **La gente**: quien pasó por un enlace con su `utm_campaign` (cualquier vez,
  no solo la que se lleva el mérito) y, en Black Friday, además quien pasó por
  sus páginas o compró el ebook (`personas_de` de la analítica, `campanas` y
  `bf`). Quien está fuera de los números no cuenta.
- **Las ventas**: las de esa gente cobradas entre el primer día y
  `ventas_hasta` (de serie, el último día + 14: las llamadas siguen después).
  Vendido ≠ cobrado, como en todo el panel (`ventas.py`).
- **El dinero que salió**: los gastos apuntados con esa campaña
  (`school_expense.campana_id`, salen también en Gastos y Facturas), lo
  apuntado en Panel → Anuncios con el mismo utm, y la comisión del closer de
  cada venta, CALCULADA como en Clientes (el % de esa venta sobre lo vendido;
  si ya se marcó pagada, lo que se pagó).
- **Dónde se quedó cada persona** (`donde_se_quedo`): una sola etapa, la más
  avanzada, para poder ver quién se quedó fuera y quién no terminó los pasos.

`cierre` es pura (con test, `test_campanas_cierre.py`); `cierre_de` reúne los
datos. No escribe nada.
"""

from __future__ import annotations

import json
import re
from datetime import date, datetime, timedelta, timezone
from statistics import median
from typing import Any, Optional

from src.services.stats.analitica import BLACK_FRIDAY, campana_de, dia_nl
from src.services.stats.formulas import cac, captacion, roas

TIPOS = {
    "lead-magnet": "Lead magnet (ebook, guía, reto)",
    "clase-gratis": "Clase gratis",
    "anuncios": "Anuncios a la formación",
    "lanzamiento": "Lanzamiento / oferta",
    "organico": "Orgánico (redes, setters)",
    "otra": "Otra",
}

DIAS_DE_GRACIA = 14

#: Lo que la persona hace en el formulario de la llamada.
_FORMULARIO = {"agendar-empezado", "admision"}
_KINDS_BF = {"bf-lista", "ebook", "ebook-empezado"}

#: Dónde se quedó, de lo más avanzado a lo menos. (clave, título, qué hacer)
ETAPAS = [
    ("pago", "Compraron la formación", ""),
    ("vino", "Vinieron a la llamada y no compraron", "Seguimiento: el closer, con su «¿Qué pasó?»"),
    ("tiene-llamada", "Tienen la llamada por delante", ""),
    ("sin-apuntar", "Tuvieron llamada y falta apuntar «¿Qué pasó?»", "Apuntarlo en Llamadas: sin eso no se sabe si vinieron"),
    ("no-vino", "No vinieron a su llamada", "Volver a agendar"),
    ("sin-reservar", "Encajan y no reservaron hora", "Llamarles: son los más calientes que se escaparon"),
    ("no-encaja", "No encajan (según sus respuestas)", ""),
    ("a-medias", "Empezaron el formulario de la llamada y no lo terminaron", "Llamarles o escribirles"),
    ("ebook", "Compraron el ebook y no pidieron llamada", "Campaña de correos / WhatsApp"),
    ("pago-ebook", "Abrieron el pago del ebook y no pagaron", ""),
    ("lista", "Solo se apuntaron a la lista", ""),
    ("entro", "Entraron sin dar más pasos", ""),
]
TITULO_ETAPA = {k: t for k, t, _ in ETAPAS}


def _instante(texto: str) -> Optional[datetime]:
    t = (texto or "").strip()
    if not t:
        return None
    try:
        d = datetime.fromisoformat(t.replace("Z", "+00:00").replace(" ", "T"))
    except ValueError:
        try:
            d = datetime.fromisoformat(t[:10])
        except ValueError:
            return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def _pct(parte: float, total: float) -> Optional[float]:
    return round(parte * 100 / total, 1) if total else None


def _div(a: float, b: float) -> Optional[int]:
    return round(a / b) if b else None


def ventas_hasta_de(c: dict) -> str:
    if c.get("ventas_hasta"):
        return c["ventas_hasta"]
    fin = c.get("fin") or ""
    try:
        return (date.fromisoformat(fin) + timedelta(days=DIAS_DE_GRACIA)).isoformat()
    except ValueError:
        return fin


def es_de(persona: dict, utm: str) -> bool:
    """¿Pasó esta persona por la campaña? Función pura."""
    u = campana_de(utm or "")
    if not u:
        return False
    if u == BLACK_FRIDAY and persona.get("bf"):
        return True
    return u in (persona.get("campanas") or [])


def _del_periodo(e: dict, desde: str, hasta: str) -> bool:
    d = dia_nl(e.get("when") or "")
    return bool(d) and (not desde or d >= desde) and (not hasta or d <= hasta)


def _extra(e: dict) -> dict:
    x = e.get("extra")
    return x if isinstance(x, dict) else {}


def pasos_de(eventos: list[dict], utm: str, desde: str, hasta: str) -> dict:
    """Lo que hizo una persona DENTRO de la campaña (sus eventos entre el
    primer día y `hasta`). Función pura."""
    u = campana_de(utm or "")
    dentro = [e for e in eventos if _del_periodo(e, desde, hasta)]
    kinds = {e.get("kind") for e in dentro}
    cual = [e for e in dentro if e.get("kind") == "cualificacion"]
    ultima = cual[-1] if cual else None
    formulario = [e for e in dentro if e.get("kind") in _FORMULARIO]
    ebook = [e for e in dentro if e.get("kind") == "ebook"]
    # El primer momento de la campaña: su primer toque con esa campaña (o con
    # las páginas de Black Friday); si no, su primer evento del periodo.
    primero = ""
    for e in dentro:
        if campana_de(e.get("utm_campaign") or "") == u or (u == BLACK_FRIDAY and e.get("kind") in _KINDS_BF):
            primero = e.get("when") or ""
            break
    return {
        "lista": "bf-lista" in kinds,
        "ebook": bool(ebook),
        "ebook_cents": sum(int(_extra(e).get("importe_cents") or 0) for e in ebook),
        "ebook_n": len(ebook),
        "pago_ebook": "ebook-empezado" in kinds,
        "formulario": bool(formulario) or bool(cual),
        "se_quedo_en": str(_extra(formulario[-1]).get("ultima") or "") if formulario else "",
        "termino": ultima is not None,
        "encaja": bool(_extra(ultima).get("apto")) if ultima else False,
        "motivo": str(_extra(ultima).get("motivo_fuera") or "").strip() if ultima else "",
        "primero": primero or (dentro[0].get("when") if dentro else ""),
    }


def donde_se_quedo(p: dict, pasos: dict, vendio: bool, reservo: bool, ahora: datetime) -> str:
    """Una sola etapa por persona: la más avanzada. Función pura."""
    if vendio:
        return "pago"
    if reservo:
        if p.get("vino"):
            return "vino"
        if p.get("no_vino"):
            return "no-vino"
        cuando = _instante(p.get("reservo_inicio") or "")
        if cuando is None or cuando > ahora:
            return "tiene-llamada"
        return "sin-apuntar"
    if pasos["termino"]:
        return "sin-reservar" if pasos["encaja"] else "no-encaja"
    if pasos["formulario"]:
        return "a-medias"
    if pasos["ebook"]:
        return "ebook"
    if pasos["pago_ebook"]:
        return "pago-ebook"
    if pasos["lista"]:
        return "lista"
    return "entro"


def cierre(
    campana: dict,
    personas: list[dict],
    fichas: dict[str, dict],
    ventas: list[dict],
    gastos: list[dict],
    anuncios: list[dict],
    comisiones: dict[str, dict],
    resultados: dict[str, list[str]],
    ahora: datetime,
    precio_ebook_cents: int = 100,
    todas: bool = False,
) -> dict:
    """Todo el cierre de una campaña. Función pura.

    personas: las de `analitica.personas_de` (con `campanas`, `bf`, `reservo`,
      `vino`, `no_vino`, `fuente`, `canal`, `dia`, `pais`).
    fichas: {email: ficha} de `fusionar_contactos` (eventos y teléfono).
    ventas: las de `ventas.leer_ventas`.
    gastos: los apuntados con esta campaña [{id, fecha, categoria, concepto,
      importe_cents, proveedor, nota}].
    anuncios: lo de Panel → Anuncios con su utm [{nombre, gasto_cents}].
    comisiones: {email: {cents, pagada, pct, closer}} de cada venta.
    resultados: {email: [«¿Qué pasó?»…]}.
    todas: contar también las ventas de esas fechas de gente que NO pasó por
      la campaña (03/12/2026: «solo hay 6 ventas, no puede ser»: en Black
      Friday los closers vendieron con sus condiciones a leads de antes, que
      no habían pisado sus páginas). Sin esto, salen aparte en `otras_ventas`.
    """
    utm = campana.get("utm") or ""
    desde = campana.get("inicio") or ""
    hasta_v = ventas_hasta_de(campana)
    hoy = ahora.astimezone(timezone(timedelta(hours=1))).date().isoformat()

    ventas_por: dict[str, list[dict]] = {}
    for v in ventas:
        d = dia_nl(v.get("paid_at") or v.get("fecha") or "")
        if d and (not desde or d >= desde) and (not hasta_v or d <= hasta_v):
            ventas_por.setdefault(v.get("email") or "", []).append({**v, "dia": d})

    gente: list[dict] = []
    por_persona = {(p.get("email") or ""): p for p in personas}
    de_la_campana = {e for e, p in por_persona.items() if e and any(es_de(p, u) for u in [utm, *(campana.get("utms") or [])])}
    # Ventas de esas fechas de gente que no pasó por la campaña.
    otras_emails = [e for e in ventas_por if e and e not in de_la_campana]
    elegidas = list(personas)
    if todas:
        for e in otras_emails:
            if e not in por_persona:
                elegidas.append({"email": e, "nombre": "", "fuente": "Sin rastro en la escuela", "canal": "", "dia": ventas_por[e][0]["dia"]})
    for p in elegidas:
        email0 = p.get("email") or ""
        if not (email0 in de_la_campana or (todas and email0 in otras_emails)):
            continue
        email = p.get("email") or ""
        f = fichas.get(email) or {}
        pasos = pasos_de(f.get("eventos") or [], utm, desde, hasta_v)
        suyas = ventas_por.get(email, [])
        reservo = bool(p.get("reservo")) and (dia_nl(p.get("reservo") or "") or "") >= (desde or "")
        etapa = donde_se_quedo(p, pasos, bool(suyas), reservo, ahora)
        nuevo = (p.get("dia") or "") >= (desde or "")
        dia = dia_nl(pasos["primero"]) or p.get("dia") or ""
        gente.append(
            {
                "email": email,
                "nombre": p.get("nombre") or f.get("nombre") or "",
                "telefono": f.get("telefono") or "",
                "fuente": p.get("fuente") or "",
                "canal": p.get("canal") or "",
                "pais": p.get("pais") or "",
                "nuevo": nuevo,
                "dia": dia,
                "etapa": etapa,
                "pasos": pasos,
                "reservo": reservo,
                "vino": bool(p.get("vino")) and reservo,
                "no_vino": bool(p.get("no_vino")) and reservo,
                "ventas": suyas,
                "resultados": resultados.get(email) or [],
                "entro_at": p.get("entro") or "",
                "por_campana": email in de_la_campana,
            }
        )

    n = len(gente)
    ebook_n = sum(1 for g in gente if g["pasos"]["ebook"])
    ebook_cents = sum(g["pasos"]["ebook_cents"] or (precio_ebook_cents * g["pasos"]["ebook_n"]) for g in gente if g["pasos"]["ebook"])
    lista_n = sum(1 for g in gente if g["pasos"]["lista"])
    pidieron = sum(1 for g in gente if g["pasos"]["formulario"] or g["reservo"])
    terminaron = sum(1 for g in gente if g["pasos"]["termino"] or g["reservo"])
    encajan = sum(1 for g in gente if (g["pasos"]["termino"] and g["pasos"]["encaja"]) or g["reservo"])
    reservaron = sum(1 for g in gente if g["reservo"])
    vinieron = sum(1 for g in gente if g["vino"])
    no_vinieron = sum(1 for g in gente if g["no_vino"])
    compradores = [g for g in gente if g["ventas"]]
    pagaron = len(compradores)
    nuevos = sum(1 for g in gente if g["nuevo"])

    from src.services.stats.ventas import totales

    sus_ventas = [v for g in compradores for v in g["ventas"]]
    tot = totales(sus_ventas)

    # El dinero que salió.
    lineas: list[dict] = []
    for gto in gastos:
        lineas.append(
            {
                "id": gto.get("id"),
                "categoria": gto.get("categoria") or "otros",
                "concepto": gto.get("concepto") or "",
                "proveedor": gto.get("proveedor") or "",
                "fecha": gto.get("fecha") or "",
                "importe_cents": int(gto.get("importe_cents") or 0),
                "nota": gto.get("nota") or "",
                "origen": "apuntado",
            }
        )
    for a in anuncios:
        if int(a.get("gasto_cents") or 0) > 0:
            lineas.append(
                {
                    "id": None,
                    "categoria": "publicidad",
                    "concepto": f"Anuncios: {a.get('nombre') or ''}".strip(),
                    "proveedor": "Meta" if "meta" in (a.get("plataforma") or "meta").lower() else a.get("plataforma") or "",
                    "fecha": a.get("inicio") or "",
                    "importe_cents": int(a["gasto_cents"]),
                    "nota": "Leído de Meta" if a.get("de_meta") else "Se cambia en Panel → Anuncios",
                    "origen": "anuncios",
                }
            )
    com_total = 0
    com_pagada = 0
    com_detalle = []
    for g in compradores:
        c = comisiones.get(g["email"])
        if not c or not c.get("cents"):
            continue
        cents = int(c["cents"])
        com_total += cents
        if c.get("pagada"):
            com_pagada += cents
        com_detalle.append({"nombre": g["nombre"] or g["email"], "closer": c.get("closer") or "", "cents": cents, "pagada": bool(c.get("pagada")), "pct": c.get("pct")})
    if com_total:
        lineas.append(
            {
                "id": None,
                "categoria": "comisiones",
                "concepto": "Comisión del closer (calculada de cada venta)",
                "proveedor": "",
                "fecha": "",
                "importe_cents": com_total,
                "nota": f"Pagada {com_pagada / 100:.0f} € de {com_total / 100:.0f} €. Se marca en Dinero → Clientes.",
                "origen": "comision",
            }
        )

    por_cat: dict[str, int] = {}
    for ln in lineas:
        por_cat[ln["categoria"]] = por_cat.get(ln["categoria"], 0) + ln["importe_cents"]
    gasto_total = sum(por_cat.values())
    anuncios_cents = por_cat.get("publicidad", 0)

    ingresos_cobrados = tot["cobrado_cents"] + ebook_cents
    ingresos_vendidos = tot["vendido_cents"] + ebook_cents
    gasto_sin_com_pendiente = gasto_total - (com_total - com_pagada)
    dinero = {
        "ebook_cents": ebook_cents,
        "ebook_n": ebook_n,
        "formacion": tot,
        "ingresos_cobrados_cents": ingresos_cobrados,
        "ingresos_vendidos_cents": ingresos_vendidos,
        "gasto_total_cents": gasto_total,
        "por_categoria": sorted(({"categoria": k, "cents": v} for k, v in por_cat.items()), key=lambda x: -x["cents"]),
        "lineas": sorted(lineas, key=lambda x: -x["importe_cents"]),
        "comisiones": {"total_cents": com_total, "pagada_cents": com_pagada, "detalle": com_detalle},
        # Lo que ha entrado menos lo que ya ha salido (la comisión pendiente aún no).
        "en_caja_cents": ingresos_cobrados - gasto_sin_com_pendiente,
        "por_cobrar_cents": tot["por_cobrar_cents"],
        "por_pagar_cents": com_total - com_pagada,
        # Si se cobra todo lo vendido y se paga todo lo que se debe.
        "resultado_final_cents": ingresos_vendidos - gasto_total,
        "resultado_hoy_cents": ingresos_cobrados - gasto_sin_com_pendiente,
    }

    dias_compra = []
    for g in compradores:
        a = _instante(g["pasos"]["primero"] or g["entro_at"])
        b = _instante(g["ventas"][0].get("paid_at") or g["ventas"][0].get("fecha") or "")
        if a and b and b >= a:
            dias_compra.append((b - a).total_seconds() / 86400)

    kpis = {
        "coste_por_persona_cents": _div(gasto_total, n),
        "coste_por_nuevo_cents": _div(gasto_total, nuevos),
        "coste_por_ebook_cents": _div(gasto_total, ebook_n) if ebook_n else None,
        "coste_por_reserva_cents": _div(gasto_total, reservaron),
        "coste_por_llamada_hecha_cents": _div(gasto_total, vinieron),
        # La cuenta de toda la escuela (`formulas.py`): la comisión del closer no va en el CAC.
        "cac_cents": cac(captacion(por_cat), pagaron),
        "roas": roas(ingresos_vendidos, anuncios_cents),
        "retorno": round(ingresos_vendidos / gasto_total, 2) if gasto_total else None,
        "ebook_cubre_anuncios_pct": _pct(ebook_cents, anuncios_cents) if anuncios_cents and ebook_n else None,
        "ticket_medio_cents": tot["ticket_medio_cents"],
        "pct_ebook": _pct(ebook_n, n) if ebook_n else None,
        "pct_pidieron": _pct(pidieron, n),
        "pct_encajan": _pct(encajan, terminaron),
        "pct_reservaron": _pct(reservaron, n),
        "pct_asistencia": _pct(vinieron, vinieron + no_vinieron),
        "pct_cierre": _pct(sum(1 for g in compradores if g["vino"] or g["reservo"]), vinieron),
        "pct_venta": _pct(pagaron, n),
        "dias_hasta_comprar": round(median(dias_compra), 1) if dias_compra else None,
    }

    embudo = [
        {"clave": "entraron", "titulo": "Entraron", "n": n},
    ]
    if lista_n:
        embudo.append({"clave": "lista", "titulo": "Lista", "n": lista_n})
    if ebook_n:
        embudo.append({"clave": "ebook", "titulo": "Ebook", "n": ebook_n})
    embudo += [
        {"clave": "pidieron", "titulo": "Pidieron llamada", "n": pidieron},
        {"clave": "terminaron", "titulo": "Terminaron preguntas", "n": terminaron},
        {"clave": "encajan", "titulo": "Encajan", "n": encajan},
        {"clave": "reservaron", "titulo": "Reservaron", "n": reservaron},
        {"clave": "vinieron", "titulo": "Vinieron", "n": vinieron},
        {"clave": "pagaron", "titulo": "Compraron", "n": pagaron},
    ]
    for i, e in enumerate(embudo):
        e["pct_total"] = _pct(e["n"], n)
        e["pct_paso"] = _pct(e["n"], embudo[i - 1]["n"]) if i else None

    # Dónde se quedó cada uno (lo que no fue venta, con su gente).
    grupos = []
    for clave, titulo, hacer in ETAPAS:
        suyos = [g for g in gente if g["etapa"] == clave]
        if not suyos:
            continue
        grupos.append(
            {
                "clave": clave,
                "titulo": titulo,
                "hacer": hacer,
                "n": len(suyos),
                "pct": _pct(len(suyos), n),
                "personas": [
                    {
                        "email": g["email"],
                        "nombre": g["nombre"],
                        "telefono": g["telefono"],
                        "fuente": g["fuente"],
                        "dia": g["dia"],
                        "detalle": _detalle(g),
                    }
                    for g in sorted(suyos, key=lambda g: g["dia"], reverse=True)[:300]
                ],
            }
        )

    # Los motivos de quien no encaja.
    motivos: dict[str, int] = {}
    for g in gente:
        if g["etapa"] == "no-encaja":
            m = g["pasos"]["motivo"] or "Sin motivo guardado"
            motivos[m] = motivos.get(m, 0) + 1

    # Por origen.
    por_fuente: dict[str, dict] = {}
    for g in gente:
        f = g["fuente"] or "Sin dato"
        r = por_fuente.setdefault(f, {"fuente": f, "canal": g["canal"], "personas": 0, "ebook": 0, "reservaron": 0, "vinieron": 0, "pagaron": 0, "vendido_cents": 0})
        r["personas"] += 1
        r["ebook"] += 1 if g["pasos"]["ebook"] else 0
        r["reservaron"] += 1 if g["reservo"] else 0
        r["vinieron"] += 1 if g["vino"] else 0
        if g["ventas"]:
            r["pagaron"] += 1
            r["vendido_cents"] += sum(int(v.get("vendido_cents") or 0) for v in g["ventas"])
    fuentes = sorted(por_fuente.values(), key=lambda r: (-r["vendido_cents"], -r["personas"]))
    for r in fuentes:
        r["pct_venta"] = _pct(r["pagaron"], r["personas"])

    # Día a día, del primer día hasta el último de las ventas (o hoy).
    serie = []
    try:
        d0 = date.fromisoformat(desde)
        d1 = date.fromisoformat(min(hasta_v or hoy, hoy))
        if (d1 - d0).days <= 120:
            entradas = {}
            for g in gente:
                entradas[g["dia"]] = entradas.get(g["dia"], 0) + 1
            ventas_dia: dict[str, int] = {}
            for v in sus_ventas:
                ventas_dia[v["dia"]] = ventas_dia.get(v["dia"], 0) + 1
            d = d0
            while d <= d1:
                k = d.isoformat()
                serie.append({"dia": k, "entraron": entradas.get(k, 0), "ventas": ventas_dia.get(k, 0)})
                d += timedelta(days=1)
    except ValueError:
        serie = []

    # Las ventas de esas fechas que no son de gente de la campaña: siempre se
    # enseñan (para que se vea POR QUÉ no cuentan), cuenten o no.
    otras_ventas = []
    for e in otras_emails:
        vs = ventas_por[e]
        p = por_persona.get(e) or {}
        f = fichas.get(e) or {}
        otras_ventas.append(
            {
                "email": e,
                "nombre": p.get("nombre") or f.get("nombre") or (vs[0].get("nombre") or ""),
                "fuente": p.get("fuente") or ("Sin rastro en la escuela" if not p else "Sin dato"),
                "entro": p.get("dia") or "",
                "dia": vs[0]["dia"],
                "vendido_cents": sum(int(v.get("vendido_cents") or 0) for v in vs),
                "cobrado_cents": sum(int(v.get("cobrado_cents") or 0) for v in vs),
                "plazos": bool(vs[0].get("plazos")),
                "closer": (comisiones.get(e) or {}).get("closer") or "",
                "contada": todas,
            }
        )
    otras_ventas.sort(key=lambda x: x["dia"])
    tot_otras = totales([v for e in otras_emails for v in ventas_por[e]])

    ventas_lista = [
        {
            "email": g["email"],
            "nombre": g["nombre"],
            "fuente": g["fuente"],
            "dia": g["ventas"][0]["dia"],
            "vendido_cents": sum(int(v.get("vendido_cents") or 0) for v in g["ventas"]),
            "cobrado_cents": sum(int(v.get("cobrado_cents") or 0) for v in g["ventas"]),
            "plazos": bool(g["ventas"][0].get("plazos")),
            "closer": (comisiones.get(g["email"]) or {}).get("closer") or "",
            "comision_cents": int((comisiones.get(g["email"]) or {}).get("cents") or 0),
            "ebook": g["pasos"]["ebook"],
            "por_campana": g["por_campana"],
        }
        for g in sorted(compradores, key=lambda g: g["ventas"][0]["dia"])
    ]

    return {
        "personas": n,
        "nuevos": nuevos,
        "ya_conocian": n - nuevos,
        "ventas_hasta": hasta_v,
        "embudo": embudo,
        "dinero": dinero,
        "kpis": kpis,
        "grupos": grupos,
        "motivos_no_encaja": sorted(({"motivo": k, "n": v} for k, v in motivos.items()), key=lambda x: -x["n"]),
        "fuentes": fuentes,
        "serie": serie,
        "ventas": ventas_lista,
        "todas": todas,
        "otras_ventas": otras_ventas,
        "otras_totales": {"ventas": len(otras_emails), "vendido_cents": tot_otras["vendido_cents"], "cobrado_cents": tot_otras["cobrado_cents"]},
    }


_RESULTADO = {"piensa": "lo piensa", "mas-adelante": "quiere empezar más adelante", "no-encaja": "no encaja", "compra": "va a pagar", "pagado": "pagó", "no-vino": "no vino"}


def _detalle(g: dict) -> str:
    e = g["etapa"]
    if e == "no-encaja":
        return g["pasos"]["motivo"] or ""
    if e == "a-medias":
        q = g["pasos"]["se_quedo_en"]
        return f"Se quedó en «{q}»" if q else ""
    if e == "vino":
        r = [_RESULTADO.get(x, x) for x in g["resultados"] if x not in ("quitada",)]
        return ("¿Qué pasó?: " + ", ".join(r)) if r else "Sin «¿Qué pasó?» apuntado"
    if e == "pago" and g["ventas"]:
        return f"{sum(int(v.get('vendido_cents') or 0) for v in g['ventas']) / 100:.0f} €"
    return ""


# ---------------------------------------------------------------------------
# Lo que toca la base de datos.
# ---------------------------------------------------------------------------


def _fila(c: Any) -> dict:
    return {
        "id": c.id,
        "nombre": c.nombre,
        "tipo": c.tipo,
        "tipo_nombre": TIPOS.get(c.tipo, "Otra"),
        "utm": c.utm,
        "inicio": c.inicio,
        "fin": c.fin,
        "ventas_hasta": c.ventas_hasta,
        "objetivo": c.objetivo,
        "conclusiones": c.conclusiones,
        "cerrada_at": c.cerrada_at,
        "meta": _ids(c.meta),
        "meta_enteras": _enteras(c.meta),
    }


def _ids(texto: Any) -> list[str]:
    try:
        v = json.loads(texto or "[]")
    except (TypeError, ValueError):
        return []
    limpios = [str(x).removeprefix("*") for x in v] if isinstance(v, list) else []
    return [x for x in limpios if x.isdigit()]


def _enteras(texto: Any) -> list[str]:
    """Las que cuentan de principio a fin, no solo en las fechas de la campaña: van con «*»."""
    try:
        v = json.loads(texto or "[]")
    except (TypeError, ValueError):
        return []
    return [str(x)[1:] for x in v if str(x)[:1] == "*" and str(x)[1:].isdigit()] if isinstance(v, list) else []


def clave_de(c: dict) -> str:
    """Con qué se unen sus anuncios: su utm o, si no tiene, su número."""
    return c["utm"] or f"campana-{c['id']}"


_DE_META = re.compile(r"\b(meta|facebook|instagram|fb|ig|ads|anuncios?)\b", re.I)


def meta_a_mano(gastos: list[dict]) -> list[dict]:
    """Los gastos de publicidad apuntados a mano que parecen de Meta: si además se trae
    lo leído, contarían dos veces."""
    return [
        {"concepto": g["concepto"], "importe_cents": g["importe_cents"]}
        for g in gastos
        if g["categoria"] == "publicidad" and _DE_META.search(f"{g['concepto']} {g.get('proveedor') or ''}")
    ]


async def con_meta(org_id: int, db_session, filas: list[dict]) -> list[dict]:
    """Las campañas con sus campañas de Meta (`meta_ads.con_campana`): las elegidas en su
    cierre o, si nadie ha elegido, las que llevan su utm o su nombre."""
    from src.services.stats.meta_ads import suyas

    out = []
    a_mano = None
    for c in await listar(org_id, db_session):
        clave, ids, enteras = clave_de(c), c["meta"], c["meta_enteras"]
        if not ids:
            ids = enteras = suyas(filas, clave, campana_de)
            if ids:
                a_mano = await _publicidad_a_mano(org_id, db_session) if a_mano is None else a_mano
                if ya_apuntado(c, a_mano):
                    ids = []
        if ids:
            out.append({"id": c["id"], "clave": clave, "ids": ids, "inicio": c["inicio"], "fin": c["fin"], "enteras": enteras})
    return out


def ya_apuntado(c: dict, a_mano: list[dict]) -> bool:
    """¿Hay anuncios de esta campaña apuntados a mano? Los suyos o, sin campaña, los de sus fechas."""
    return any(
        g["campana_id"] == c["id"] or (not g["campana_id"] and (c["inicio"] or "")[: len(g["fecha"])] <= g["fecha"] <= (c["fin"] or "9999")[: len(g["fecha"])])
        for g in a_mano
    )


async def _publicidad_a_mano(org_id: int, db_session) -> list[dict]:
    from sqlmodel import select

    from src.db.school_expense import SchoolExpense
    from src.db.school_stats import ManualEntry

    gastos = (await db_session.execute(select(SchoolExpense).where(SchoolExpense.org_id == org_id, SchoolExpense.categoria == "publicidad"))).scalars().all()
    viejos = (await db_session.execute(select(ManualEntry).where(ManualEntry.org_id == org_id, ManualEntry.kind == "cost"))).scalars().all()
    return [
        {"campana_id": g.campana_id or 0, "fecha": (g.fecha or "")[:10]}
        for g in gastos
        if not g.fijo_id and g.fecha and _DE_META.search(f"{g.concepto} {g.proveedor or ''}")
    ] + [{"campana_id": 0, "fecha": (m.period or "")[:7]} for m in viejos if (m.value or 0) > 0 and m.period]


async def con_anuncios(org_id: int, db_session) -> dict:
    """Todas las campañas con lo gastado en cada una de principio a fin, y las de Meta que
    no son de ninguna (31/12/2026: «en la parte de campañas debe salir también lo que se ha
    gastado en total en cada campaña en ads»)."""
    from sqlmodel import select

    from src.db.school_expense import SchoolExpense
    from src.services.panel.ads import listar as anuncios_a_mano
    from src.services.stats import meta_ads as MA

    hoy = datetime.now(timezone.utc).date().isoformat()
    lista = await listar(org_id, db_session)
    filas, _ = await MA.filas_de(org_id, db_session)
    nuestras = {n["id"]: n["ids"] for n in await con_meta(org_id, db_session, await MA.filas_crudas(org_id, db_session))}
    otros: dict[int, int] = {}
    for g in (await db_session.execute(select(SchoolExpense).where(SchoolExpense.org_id == org_id, SchoolExpense.campana_id > 0))).scalars().all():
        if not g.fijo_id:
            otros[g.campana_id] = otros.get(g.campana_id, 0) + int(g.importe_cents or 0)
    quedan, _ = MA.sin_repetir(await anuncios_a_mano(org_id, db_session), filas, MA.PRIMER_DIA)
    claves = {clave_de(c) for c in lista}
    for c in lista:
        r = MA.recorrido([f for f in filas if campana_de(f["utm"] or "") == clave_de(c)], hoy)
        c["anuncios"] = {**r, "total_cents": r["total_cents"] + sum(int(a["gasto_cents"] or 0) for a in quedan if a["utm_campaign"] and campana_de(a["utm_campaign"]) == clave_de(c))}
        c["otros_cents"] = otros.get(c["id"], 0)
        c["meta_ids"] = nuestras.get(c["id"], c["meta"])
    por: dict[str, list[dict]] = {}
    for f in filas:
        if campana_de(f["utm"] or "") not in claves:
            por.setdefault(f["campana_id"], []).append(f)
    sueltas = [{"id": k, "nombre": v[-1]["campana"] or "Campaña sin nombre", "utm": v[-1]["utm"] or "", **MA.recorrido(v, hoy)} for k, v in por.items()]
    return {"campanas": lista, "sueltas": sorted((s for s in sueltas if s["total_cents"]), key=lambda s: s["ultimo"], reverse=True)}


async def listar(org_id: int, db_session) -> list[dict]:
    from sqlmodel import select

    from src.db.campana import Campana

    filas = (await db_session.execute(select(Campana).where(Campana.org_id == org_id))).scalars().all()
    return sorted((_fila(c) for c in filas), key=lambda c: c["inicio"] or "", reverse=True)


def _fecha(t: str) -> str:
    try:
        return date.fromisoformat((t or "").strip()[:10]).isoformat()
    except ValueError:
        return ""


async def guardar(org_id: int, datos: dict, db_session, campana_id: Optional[int] = None) -> dict:
    from sqlmodel import select

    from src.db.campana import Campana

    if campana_id:
        c = (await db_session.execute(select(Campana).where(Campana.id == campana_id, Campana.org_id == org_id))).scalars().first()
        if c is None:
            raise LookupError("No existe esa campaña")
    else:
        c = Campana(org_id=org_id, created_at=datetime.now(timezone.utc).isoformat())
    if "nombre" in datos:
        c.nombre = str(datos.get("nombre") or "").strip()[:120] or "Campaña"
    if "tipo" in datos:
        c.tipo = datos.get("tipo") if datos.get("tipo") in TIPOS else "otra"
    if "utm" in datos:
        c.utm = campana_de(str(datos.get("utm") or ""))[:120]
    for k in ("inicio", "fin", "ventas_hasta"):
        if k in datos:
            setattr(c, k, _fecha(str(datos.get(k) or "")))
    if c.inicio and c.fin and c.fin < c.inicio:
        c.inicio, c.fin = c.fin, c.inicio
    if "objetivo" in datos:
        c.objetivo = str(datos.get("objetivo") or "").strip()[:500]
    if "conclusiones" in datos:
        c.conclusiones = str(datos.get("conclusiones") or "")[:20000]
    if "meta" in datos:
        texto = json.dumps(datos.get("meta") or [])
        enteras = {*_enteras(texto), *_enteras(c.meta)}
        c.meta = json.dumps([f"*{x}" if x in enteras else x for x in _ids(texto)][:60])
    if "cerrada" in datos:
        c.cerrada_at = datetime.now(timezone.utc).isoformat() if datos.get("cerrada") else ""
    db_session.add(c)
    await db_session.commit()
    await db_session.refresh(c)
    return _fila(c)


async def borrar(org_id: int, campana_id: int, db_session) -> bool:
    """Borra la campaña. Sus gastos NO se borran: se quedan en Gastos sin
    campaña."""
    from sqlmodel import select

    from src.db.campana import Campana
    from src.db.school_expense import SchoolExpense

    c = (await db_session.execute(select(Campana).where(Campana.id == campana_id, Campana.org_id == org_id))).scalars().first()
    if c is None:
        return False
    for g in (await db_session.execute(select(SchoolExpense).where(SchoolExpense.campana_id == campana_id))).scalars().all():
        g.campana_id = 0
        db_session.add(g)
    # Sus piezas del Planificador se quedan en el calendario, sin campaña.
    from src.services.estudio.planificador import soltar_campana

    await soltar_campana(org_id, campana_id, db_session)
    await db_session.delete(c)
    await db_session.commit()
    return True


def sugerida_black_friday() -> dict:
    """La de Black Friday 2026, para crearla con un toque."""
    return {
        "nombre": "Black Friday 2026",
        "tipo": "lead-magnet",
        "utm": BLACK_FRIDAY,
        "inicio": "2026-10-29",
        "fin": "2026-11-30",
        "ventas_hasta": "2026-12-14",
        "objetivo": "Ebook «Holandés sin miedo» a 1 € como entrada, campaña de correos y llamada con la oferta de Black Friday.",
    }


async def cierre_de(org_id: int, campana_id: int, db_session, todas: bool = False) -> dict:
    from sqlmodel import select

    from src.db.campana import Campana
    from src.db.contact_seguimiento import CallOutcome
    from src.db.school_expense import SchoolExpense
    from src.services.contactos.agenda import agenda
    from src.services.contactos.contactos import _emails_con_cuenta, _todos_los_eventos, emails_que_pagaron, fusionar_contactos
    from src.services.contactos.metricas import emails_excluidos
    from src.services.panel import comisiones as C
    from src.services.stats.analitica import personas_de
    from src.services.stats.ventas import leer_ventas, por_email

    c = (await db_session.execute(select(Campana).where(Campana.id == campana_id, Campana.org_id == org_id))).scalars().first()
    if c is None:
        raise LookupError("No existe esa campaña")
    campana = _fila(c)

    fuera = await emails_excluidos(db_session)
    fichas = fusionar_contactos(await _todos_los_eventos(db_session), await _emails_con_cuenta(db_session))
    pagaron = await emails_que_pagaron(db_session)
    try:
        datos_agenda = await agenda()
    except Exception:  # noqa: BLE001
        datos_agenda = {"configurado": False, "citas": []}
    citas = [x for x in (datos_agenda.get("citas") or []) if not x.get("reprogramada")] if datos_agenda.get("configurado") and not datos_agenda.get("error") else []
    resultados_l = [
        {"cita_id": r.cita_id, "email": r.email, "resultado": r.resultado, "inicio": r.inicio}
        for r in (await db_session.execute(select(CallOutcome))).scalars().all()
    ]
    ventas = await leer_ventas(db_session)
    dinero = por_email(ventas)
    personas = personas_de(
        fichas, citas, resultados_l, pagaron,
        {e: d["vendido_cents"] for e, d in dinero.items()}, fuera, "ficha", datetime.now(timezone.utc),
        {e: d["cobrado_cents"] for e, d in dinero.items()},
    )
    resultados: dict[str, list[str]] = {}
    for r in resultados_l:
        if r["email"]:
            resultados.setdefault(r["email"].strip().lower(), []).append(r["resultado"])

    gastos = [
        {"id": g.id, "fecha": g.fecha, "categoria": g.categoria, "concepto": g.concepto, "importe_cents": g.importe_cents, "proveedor": g.proveedor or "", "nota": g.nota or ""}
        for g in (await db_session.execute(select(SchoolExpense).where(SchoolExpense.org_id == org_id, SchoolExpense.campana_id == campana_id))).scalars().all()
        if not g.fijo_id
    ]
    from src.services.stats import meta_ads as MA

    anuncios = []
    clave = clave_de(campana)
    for a in await MA.campanas(org_id, db_session):
        if campana_de(a["utm_campaign"] or "") == clave:
            # Varias campañas de Meta en una nuestra: una línea cada una.
            for p in a.get("partes") or [{}]:
                anuncios.append({**{k: a[k] for k in ("nombre", "gasto_cents", "inicio", "plataforma", "de_meta")}, **p})

    # La comisión de cada venta, como en Clientes.
    comisiones: dict[str, dict] = {}
    try:
        from src.services.panel.pipeline import guardadas
        from src.services.panel.tareas import equipo
        from src.services.vision.calculo import pct_closer
        from src.services.vision.campanas import leer_ajustes

        tramos = (await leer_ajustes(org_id, db_session)).get("closer") or []
        pagadas = await C.pagadas(db_session)
        elegidos = await C.pcts_elegidos(db_session)
        llamada = await C.con_llamada(db_session)
        nombres = {m["id"]: m.get("nombre") or "" for m in await equipo(org_id, db_session)}
        repartidas = await guardadas(db_session)
        for v in ventas:
            e = v["email"]
            g = repartidas.get(e) or {}
            closer = nombres.get(g.get("closer_id")) or g.get("closer") or ""
            if not (e in llamada or closer) and e not in pagadas:
                continue
            pct = C.pct_ok(elegidos.get(e)) or pct_closer((v.get("paid_at") or v.get("fecha") or "")[:10], tramos)
            pagada = pagadas.get(e)
            cents = int(pagada.get("importe_cents") or 0) if pagada else round(int(v.get("vendido_cents") or 0) * pct / 100)
            comisiones[e] = {"cents": cents, "pagada": bool(pagada), "pct": pct, "closer": closer}
    except Exception:  # noqa: BLE001
        await db_session.rollback()

    # La gente de sus anuncios de Meta, aunque el enlace llevara otro utm.
    campana["utms"] = [u for u, k in MA.tambien((await MA.filas_de(org_id, db_session))[0], campana_de).items() if k == clave and u != campana["utm"]]

    precio = 100  # el ebook guarda lo que cobró Stripe; esto solo si faltara

    datos = cierre(campana, personas, {f["email"]: f for f in fichas}, ventas, gastos, anuncios, comisiones, resultados, datetime.now(timezone.utc), precio, todas)
    datos["campana"] = campana
    estado_meta = await MA.estado(org_id, db_session)
    cuentan = {a.get("meta_id") for a in anuncios}
    crudas = await MA.filas_crudas(org_id, db_session)
    suyas = next((n for n in await con_meta(org_id, db_session, crudas) if n["id"] == campana_id), {"ids": campana["meta"], "enteras": campana["meta_enteras"]})
    datos["meta"] = {
        **{k: estado_meta[k] for k in ("configurado", "leido_at", "error")},
        "posibles": [
            {**p, "cuenta": p["id"] in cuentan}
            for p in MA.posibles(crudas, clave, campana["inicio"], campana["fin"], suyas["ids"], campana_de, suyas["enteras"])
        ],
        "a_mano": meta_a_mano(gastos),
    }
    datos["calendly"] = bool(citas)
    return datos
