"""
KPIs, el cuadro nuevo (28/12/2026): de la agenda a la venta, ROAS, CAC, lo que deja
cada venta y de dónde vienen. Solo administradores; el closer sigue con `kpis.py`.

El usuario enseñó el embudo de Pedro Buerbaum (agendas → asistencias → ofertas →
ventas, con lo que se pierde en cada paso) y dijo: «siento que me falta más claridad
en números, mejores métricas, que vaya más fluido, automatizado». Nada se teclea
aquí: sale de Calendly, de «¿Qué pasó?», de las ventas y de Meta (`meta_ads.py`).
Las cuentas, en `formulas.py`.

- **El embudo va por PERSONAS** (`embudo`): quien cambia la hora dos veces cuenta
  una vez, y así todo suma. «Recibió oferta» = vino y no se apuntó «No encaja»: no
  hay que marcar nada más.
- **Ventas, vendido y gasto son los de las fechas elegidas.** Quien agendó en
  noviembre y pagó en diciembre es venta de diciembre.
- Ajustes en org_config `kpis` (`AJUSTES`): IVA, lo que se lleva el cobro, lo que
  cuestan las clases a la semana y el objetivo de cada mes. Dicho por el usuario el
  28/12: IVA al 21 % «por ahora», el monitor 50 € por Spreek Club (dos a la semana) y
  los profes 75 € por clase (dos a la semana).
"""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Any, Iterable, Optional

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.services.stats import formulas as F
from src.services.stats.kpis import VINO, ZONA, _instante, _pct, dia_nl

CLAVE = "kpis"
AJUSTES: dict = {
    "iva_pct": 21.0,
    "cobro_pct": 3.0,  # lo que se queda Klarna, in3 o la tarjeta: estimado
    "clases": [
        {"nombre": "Spreek Club (monitor)", "importe_cents": 5000, "veces": 2},
        {"nombre": "Clases con profe", "importe_cents": 7500, "veces": 2},
    ],
    "objetivo": 20,  # ventas al mes, si ese mes no tiene el suyo
    "objetivos": {},  # {AAAA-MM: ventas}
}
PERIODOS = ("7", "mes", "mes-pasado", "90", "todo")
#: Hasta dónde es razonable llegar en cada paso, para decir cuál rinde más.
METAS = {"asistencia": 75, "oferta": 85, "cierre": 35}
MINIMO_PARA_OPINAR = 10  # con menos personas, un % no dice nada

CANALES = (
    ("anuncios", "Anuncios"),
    ("redes", "Instagram y redes"),
    ("guias", "Guías y correo"),
    ("web", "Web"),
    ("otros", "Google, otras o sin saber"),
)
_REDES = ("instagram", "facebook", "tiktok", "youtube", "whatsapp", "meta", "setter")


# ── Lógica pura (con test) ─────────────────────────────────────────────────


def _num(v: Any, defecto: float, tope: float) -> float:
    try:
        n = float(v)
    except (TypeError, ValueError):
        return defecto
    return min(tope, max(0.0, n)) if n == n else defecto


def normalizar(crudo: Any) -> dict:
    c = crudo if isinstance(crudo, dict) else {}
    clases = [
        {"nombre": str(x.get("nombre") or "Clases")[:60], "importe_cents": int(_num(x.get("importe_cents"), 0, 1e7)), "veces": _num(x.get("veces"), 0, 50)}
        for x in (c.get("clases") if isinstance(c.get("clases"), list) else AJUSTES["clases"])
        if isinstance(x, dict)
    ][:10]
    objetivos = c.get("objetivos") if isinstance(c.get("objetivos"), dict) else {}
    return {
        "iva_pct": _num(c.get("iva_pct"), AJUSTES["iva_pct"], 50),
        "cobro_pct": _num(c.get("cobro_pct"), AJUSTES["cobro_pct"], 30),
        "clases": clases,
        "objetivo": int(_num(c.get("objetivo"), AJUSTES["objetivo"], 9999)),
        "objetivos": {str(k)[:7]: int(_num(v, 0, 9999)) for k, v in objetivos.items() if len(str(k)) >= 7},
    }


def fechas(periodo: str, hoy: date, primero: str) -> dict:
    """{desde, hasta, antes: (desde, hasta) | None, mes}. «Este mes» se compara con
    los mismos días del mes pasado, no con el mes entero."""
    uno = hoy.replace(day=1)
    fin_pasado = uno - timedelta(days=1)
    if periodo == "mes":
        ini = fin_pasado.replace(day=1)
        return {"desde": uno.isoformat(), "hasta": hoy.isoformat(), "antes": (ini.isoformat(), min(fin_pasado, ini + timedelta(days=hoy.day - 1)).isoformat()), "mes": uno.isoformat()[:7]}
    if periodo == "mes-pasado":
        ini = fin_pasado.replace(day=1)
        fin2 = ini - timedelta(days=1)
        return {"desde": ini.isoformat(), "hasta": fin_pasado.isoformat(), "antes": (fin2.replace(day=1).isoformat(), fin2.isoformat()), "mes": ini.isoformat()[:7]}
    if periodo == "todo":
        return {"desde": primero or "2026-09-01", "hasta": hoy.isoformat(), "antes": None, "mes": ""}
    n = 90 if periodo == "90" else 7
    ini = hoy - timedelta(days=n - 1)
    return {"desde": ini.isoformat(), "hasta": hoy.isoformat(), "antes": ((ini - timedelta(days=n)).isoformat(), (ini - timedelta(days=1)).isoformat()), "mes": ""}


def embudo(citas: Iterable[dict], resultados: Iterable[dict], pagaron: set[str], fuera: set[str], desde: str, hasta: str, ahora: datetime) -> dict:
    """De la agenda a la venta, una línea por PERSONA con llamada en esas fechas.

    `citas`: las de Calendly y las del archivo {id, email, inicio, cancelada}.
    De cada persona manda lo mejor que se sabe: si vino, lo que pasó la última vez
    que vino; si no, que faltó; si no, que está sin apuntar o cancelada."""
    por_cita = {r["cita_id"]: r for r in resultados if r.get("cita_id")}
    suyas: dict[str, list[dict]] = {}
    vistas: set[str] = set()

    def meter(cid: str, email: str, inicio: str, cancelada: bool) -> None:
        email = (email or "").strip().lower()
        res = (por_cita.get(cid) or {}).get("resultado") or ""
        if cid in vistas or not email or email in fuera or res == "quitada" or not desde <= dia_nl(inicio) <= hasta:
            return
        vistas.add(cid)
        suyas.setdefault(email, []).append({"cuando": _instante(inicio), "res": res, "cancelada": cancelada})

    for c in citas:
        meter(str(c.get("id") or ""), c.get("email") or "", c.get("inicio") or "", bool(c.get("cancelada")))
    for cid, r in por_cita.items():
        meter(cid, r.get("email") or "", r.get("inicio") or "", False)

    estados: dict[str, str] = {}
    sin_apuntar = 0
    for email, lista in suyas.items():
        lista.sort(key=lambda x: x["cuando"].timestamp() if x["cuando"] else 0)
        pasadas = [x for x in lista if not x["cancelada"] and x["cuando"] and x["cuando"] <= ahora]
        vino = [x for x in lista if x["res"] in VINO]
        pendientes = [x for x in pasadas if not x["res"]]
        if email in pagaron and (vino or pendientes):
            estados[email] = "compro"
            continue
        sin_apuntar += len(pendientes)
        if vino:
            estados[email] = vino[-1]["res"] if vino[-1]["res"] != "pagado" else "compro"
        elif pendientes:
            estados[email] = "sin-apuntar"
        elif any(x["res"] == "no-vino" for x in lista):
            estados[email] = "no-vino"
        elif any(not x["cancelada"] for x in lista):
            estados[email] = "futura"
        else:
            estados[email] = "cancelo"

    n = lambda *k: sum(1 for v in estados.values() if v in k)  # noqa: E731
    agendaron = len(estados) - n("futura")
    compraron = n("compro")
    oferta = compraron + n("compra", "piensa", "mas-adelante")
    vinieron = oferta + n("no-encaja")
    return {
        "agendaron": agendaron,
        "vinieron": vinieron,
        "oferta": oferta,
        "compraron": compraron,
        "pct_vinieron": _pct(vinieron, agendaron),
        "pct_oferta": _pct(oferta, vinieron),
        "pct_compraron": _pct(compraron, oferta),
        "no_vino": n("no-vino"),
        "cancelaron": n("cancelo"),
        "sin_apuntar": n("sin-apuntar"),
        "llamadas_sin_apuntar": sin_apuntar,
        "no_encajan": n("no-encaja"),
        "dijo_que_si": n("compra"),
        "piensa": n("piensa"),
        "mas_adelante": n("mas-adelante"),
        "por_venir": n("futura"),
        "estados": estados,
    }


def palanca(e: dict, ticket_cents: int, dias: int) -> Optional[dict]:
    """Qué paso rinde más si llega a su meta (`METAS`). Los demás pasos, como están."""
    if e["agendaron"] < MINIMO_PARA_OPINAR or not e["compraron"]:
        return None
    pasos = {"asistencia": (e["vinieron"], e["agendaron"]), "oferta": (e["oferta"], e["vinieron"]), "cierre": (e["compraron"], e["oferta"])}
    mejor = None
    for clave, (a, b) in pasos.items():
        ahora = a * 100 / b if b else 0
        if not ahora or ahora >= METAS[clave]:
            continue
        mas = e["compraron"] * (METAS[clave] / ahora - 1) * 30 / max(1, dias)
        if mejor is None or mas > mejor["ventas_al_mes"]:
            mejor = {"clave": clave, "ahora": round(ahora), "meta": METAS[clave], "ventas_al_mes": round(mas, 1)}
    if mejor is None:
        return {"clave": "agendas", "ahora": 0, "meta": 0, "ventas_al_mes": 0, "cents": 0}
    mejor["cents"] = round(mejor["ventas_al_mes"] * ticket_cents)
    return mejor


def canal(ficha: Optional[dict]) -> str:
    """La fila de «De dónde vienen». El mismo reparto que el tablero de Contactos
    (`lib/nawar/origenContacto.ts`): si se cambia uno, cambiar el otro."""
    if not ficha:
        return "otros"
    from src.services.panel.pipeline import canal_de

    c = canal_de(ficha)
    d = (c.get("detalle") or "").strip().lower()
    if c.get("canal") == "ads":
        return "anuncios"
    if d.startswith(_REDES):
        return "redes"
    if d.startswith("correo") or d in ("guía", "guia"):
        return "guias"
    if d.startswith("web") or "black friday" in d:
        return "web"
    if d:
        return "otros"
    primera = ((ficha.get("pasos") or [""]) or [""])[0] or ""
    kind = (ficha.get("primer_contacto") or {}).get("kind") or ""
    if primera.startswith(("guia-", "gracias-")) or kind.startswith("guia"):
        return "guias"
    return "redes" if kind == "instagram" else "otros"


def por_canal(leads: dict[str, str], estados: dict[str, str], ventas: list[dict], canal_de_email, gasto: dict[str, int]) -> list[dict]:
    """`leads`: {correo: canal} de quien llegó en estas fechas. `canal_de_email`:
    correo → canal, para quien agenda o compra. `gasto`: {publicidad, contenido}."""
    filas = {k: {"canal": k, "nombre": nombre, "leads": 0, "agendan": 0, "vienen": 0, "compran": 0, "vendido_cents": 0} for k, nombre in CANALES}
    for c in leads.values():
        filas[c]["leads"] += 1
    for email, estado in estados.items():
        if estado == "futura":
            continue
        f = filas[canal_de_email(email)]
        f["agendan"] += 1
        f["vienen"] += estado not in ("no-vino", "cancelo", "sin-apuntar")
    for v in ventas:
        f = filas[canal_de_email(v["email"])]
        f["compran"] += 1
        f["vendido_cents"] += int(v["vendido_cents"] or 0)
    out = []
    for k, f in filas.items():
        de_pago = k == "anuncios"
        f["gastado_cents"] = F.captacion(gasto) if de_pago else 0
        f["cac_cents"] = F.cac(f["gastado_cents"], f["compran"]) if de_pago else None
        f["roas"] = F.roas(f["vendido_cents"], int(gasto.get("publicidad") or 0)) if de_pago else None
        if any(f[c] for c in ("leads", "agendan", "compran", "gastado_cents")):
            out.append(f)
    return out


def trozo_del_mes(importe_cents: int, mes: str, desde: str, hasta: str) -> int:
    """La parte de un gasto fijo mensual que cae dentro de estas fechas."""
    ini = date.fromisoformat(f"{mes}-01")
    fin = (ini + timedelta(days=32)).replace(day=1) - timedelta(days=1)
    a, b = max(ini, date.fromisoformat(desde)), min(fin, date.fromisoformat(hasta))
    return round(importe_cents * ((b - a).days + 1) / fin.day) if b >= a else 0


# ── Leer ───────────────────────────────────────────────────────────────────


async def leer_ajustes(org_id: int, db: AsyncSession) -> dict:
    from src.db.organization_config import OrganizationConfig

    fila = (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))).scalars().first()
    return normalizar((fila.config or {}).get(CLAVE) if fila and isinstance(fila.config, dict) else None)


async def guardar_ajustes(org_id: int, datos: dict, db: AsyncSession) -> dict:
    from sqlalchemy.orm.attributes import flag_modified

    from src.db.organization_config import OrganizationConfig

    fila = (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))).scalars().first()
    if fila is None:
        raise LookupError("No existe la configuración de la escuela")
    limpios = normalizar({**(await leer_ajustes(org_id, db)), **datos})
    fila.config = {**(fila.config or {}), CLAVE: limpios}
    flag_modified(fila, "config")
    db.add(fila)
    await db.commit()
    return limpios


async def _gasto(org_id: int, desde: str, hasta: str, db: AsyncSession, corte: str = "") -> tuple[dict[str, int], bool]:
    """({publicidad, contenido} de estas fechas, si hay publicidad a mano además de
    la de Meta). Lo de Meta, día a día; un anuncio apuntado a mano, repartido entre
    sus días; un gasto fijo, la parte que toca. `corte`: desde qué día cuenta lo de Meta,
    si no es el guardado (la página de Anuncios lo enseña todo)."""
    from src.services.panel.ads import listar
    from src.services.stats import meta_ads as MA
    from src.services.stats.analitica import _gasto_en
    from src.services.stats.gastos import expandir_fijos, leer_gastos

    gasto = {c: 0 for c in F.CAPTACION}
    lista, fijos = await leer_gastos(org_id, db)
    a_mano = False
    for g in lista:
        if g["categoria"] not in gasto or g.get("fijo_id") or g.get("de_meta") or g.get("anuncio_id"):
            continue
        if desde <= (g["fecha"] or "")[:10] <= hasta:
            gasto[g["categoria"]] += int(g["importe_cents"] or 0)
            a_mano = a_mano or g["categoria"] == "publicidad"
    for fecha, cat, cents in expandir_fijos(fijos, hasta[:7]):
        if cat in gasto:
            gasto[cat] += trozo_del_mes(cents, fecha[:7], desde, hasta)
    filas, meta_desde = await MA.filas_de(org_id, db)
    apuntadas, filas = MA.sin_repetir(await listar(org_id, db), filas, corte or meta_desde)
    for c in apuntadas:
        gasto["publicidad"] += _gasto_en({**c, "inicio": c["inicio"] or c["creada"]}, desde, hasta, hasta)
    gasto["publicidad"] += sum(f["gasto_cents"] for f in filas if desde <= f["dia"] <= hasta)
    return gasto, a_mano and any(desde <= f["dia"] <= hasta for f in filas)


async def personas(db: AsyncSession, desde: str, hasta: str) -> dict:
    """Quién hay y en qué quedó su llamada en estas fechas. Lo usan los KPIs y la página
    de Anuncios (`anuncios.py`): así las dos dicen lo mismo."""
    from src.db.archivo_llamadas import LlamadaArchivo
    from src.db.contact_seguimiento import CallOutcome
    from src.services.contactos.agenda import agenda
    from src.services.contactos.contactos import _emails_con_cuenta, _todos_los_eventos, emails_que_pagaron, fusionar_contactos
    from src.services.contactos.metricas import emails_excluidos

    fuera = await emails_excluidos(db)
    fichas = {x["email"]: x for x in fusionar_contactos(await _todos_los_eventos(db), await _emails_con_cuenta(db)) if x["email"] not in fuera}
    pagaron = await emails_que_pagaron(db)
    try:
        datos = await agenda()
    except Exception:  # noqa: BLE001
        datos = {"configurado": False, "citas": []}
    citas = [
        {"id": c.get("id"), "email": c.get("email"), "inicio": c.get("inicio"), "cancelada": c.get("estado") == "cancelada"}
        for c in datos.get("citas") or []
        if not c.get("reprogramada")
    ]
    movidas = {str(c.get("id")) for c in datos.get("citas") or [] if c.get("reprogramada")}
    # Calendly solo mira 45 días atrás: lo de antes está en el archivo de llamadas.
    citas += [
        {"id": a.cita_id, "email": a.email, "inicio": a.inicio, "cancelada": a.cancelada}
        for a in (await db.execute(select(LlamadaArchivo))).scalars().all()
        if a.cita_id not in movidas
    ]
    resultados = [{"cita_id": r.cita_id, "email": r.email, "resultado": r.resultado, "inicio": r.inicio} for r in (await db.execute(select(CallOutcome))).scalars().all()]
    e = embudo(citas, resultados, pagaron, fuera, desde, hasta, datetime.now(timezone.utc))
    estados = e.pop("estados")
    return {"fichas": fichas, "citas": citas, "datos": datos, "embudo": e, "estados": estados}


async def cuadro(org_id: int, periodo: str, db: AsyncSession) -> dict:
    from src.services.payments.payments import _desde_cuando, precio_panel_cents
    from src.services.stats import meta_ads as MA
    from src.services.stats.dinero import cobros_de
    from src.services.stats.gastos import fijo_activo, leer_gastos
    from src.services.stats.ventas import leer_ventas
    from src.services.vision.calculo import pct_closer
    from src.services.vision.campanas import leer_ajustes as ajustes_vision

    hoy = datetime.now(ZONA).date()
    f = fechas(periodo if periodo in PERIODOS else "mes", hoy, (_desde_cuando() or "")[:10])
    desde, hasta = f["desde"], f["hasta"]

    p = await personas(db, desde, hasta)
    fichas, citas, datos, e, estados = p["fichas"], p["citas"], p["datos"], p["embudo"], p["estados"]
    # «Al mes» se cuenta desde la primera llamada que se conoce, no desde el inicio de los tiempos.
    primera = min((d for c in citas if desde <= (d := dia_nl(c["inicio"] or "")) <= hasta), default=desde)
    # Con menos de dos semanas no se estira a un mes: saldría una cifra inflada.
    dias_llamadas = max((date.fromisoformat(hasta) - date.fromisoformat(primera)).days + 1, 7 if periodo == "7" else 14)

    todas = await leer_ventas(db)
    entre = lambda d, a, b: a <= dia_nl(d) <= b  # noqa: E731
    ventas = [v for v in todas if entre(v["fecha"], desde, hasta)]
    vendido = sum(v["vendido_cents"] for v in ventas)
    cobrado = sum(c for v in todas for d, c in cobros_de(v) if entre(d, desde, hasta))
    gasto, publicidad_doble = await _gasto(org_id, desde, hasta, db)

    leads = {}
    for email, x in fichas.items():
        dia = dia_nl((x.get("primer_contacto") or {}).get("when") or "")
        if dia and desde <= dia <= hasta:
            leads[email] = canal(x)
    canales = por_canal(leads, estados, ventas, lambda m: canal(fichas.get(m)), gasto)
    anuncios = next((c for c in canales if c["canal"] == "anuncios"), {})

    aj = await leer_ajustes(org_id, db)
    captado = F.captacion(gasto)
    cac_total = F.cac(captado, len(ventas))
    precio = precio_panel_cents()
    comision = pct_closer(hoy.isoformat(), (await ajustes_vision(org_id, db)).get("closer") or [])
    venta = F.de_una_venta(precio, aj["iva_pct"], comision, aj["cobro_pct"], cac_total or 0)
    _, fijos = await leer_gastos(org_id, db)
    clases = F.al_mes(aj["clases"])
    programas = sum(x["importe_cents"] for x in fijos if fijo_activo(x, hoy.isoformat()[:7]) and x["categoria"] in ("herramientas", "servicios", "otros"))

    antes = None
    if f["antes"]:
        a, b = f["antes"]
        previas = [v for v in todas if entre(v["fecha"], a, b)]
        antes = {"desde": a, "hasta": b, "ventas": len(previas), "vendido_cents": sum(v["vendido_cents"] for v in previas)}
    meta = await MA.estado(org_id, db)
    from src.services.stats.meta_compras import estado as compras_en_meta

    meta["compras"] = await compras_en_meta(db, desde, hasta)
    return {
        "periodo": periodo if periodo in PERIODOS else "mes",
        "desde": desde,
        "hasta": hasta,
        "ventas": len(ventas),
        "vendido_cents": vendido,
        "cobrado_cents": cobrado,
        "antes": antes,
        "objetivo": (aj["objetivos"].get(f["mes"]) or aj["objetivo"]) if f["mes"] else None,
        "mes": f["mes"],
        "embudo": e,
        "ventas_sin_llamada": sum(1 for v in ventas if estados.get(v["email"]) != "compro"),
        "gasto": {**gasto, "total_cents": captado},
        "cac_cents": cac_total,
        "cac_anuncios_cents": anuncios.get("cac_cents"),
        "roas": anuncios.get("roas"),
        "vendido_anuncios_cents": anuncios.get("vendido_cents") or 0,
        "venta": {**venta, "comision_pct": comision, "iva_pct": aj["iva_pct"], "cobro_pct": aj["cobro_pct"]},
        "fijo": {
            "clases_cents": clases,
            "programas_cents": programas,
            "ventas": F.ventas_para_cubrir(clases + programas, venta["queda_cents"]),
        },
        "palanca": palanca(e, round(vendido / len(ventas)) if ventas else precio, dias_llamadas),
        "canales": canales,
        "falta": {
            "sin_apuntar": e["llamadas_sin_apuntar"],
            "sin_gasto": captado == 0 and not meta["leido_at"],
            "publicidad_doble": publicidad_doble,
            "calendly": datos.get("error") or ("" if datos.get("configurado") else "Calendly no está conectado"),
        },
        "meta": meta,
        "ajustes": aj,
    }
