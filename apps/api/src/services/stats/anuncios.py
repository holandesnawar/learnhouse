"""
Anuncios por campaña: lo gastado, el ROAS y el CAC de cada una y del total (30/12/2026).

El usuario: «la clave de anuncios ya está puesta, así que ahora debería saber cuánto
estamos gastando, el ROAS, el CAC y todo esto, dividido en cada campaña junto con el
total de media». Panel → Marketing → Anuncios. Solo administradores.

- **Lo gastado en cada campaña, entero** (31/12/2026: «sale que este mes gasté 600 euros,
  pero en Black Friday gasté unos 1000»). Se abre con el total de cada campaña desde que
  empezó, si sigue en marcha y, debajo, cuánto fue cada mes (`meses`). Aquí se enseña TODO
  lo leído de Meta, también lo de antes de conectarla; en los KPIs y en Gastos eso solo
  cuenta si se dice (`antes`). Contado, las dos páginas dicen lo mismo: mismas personas
  (`cuadro.personas`, `cuadro.canal`), mismo gasto (`cuadro._gasto`) y las cuentas de
  `formulas.py`. Aquí solo se reparte por campaña.
- Una persona es de una campaña si llegó por un anuncio y alguno de sus enlaces llevaba
  el `utm_campaign` de esa campaña. Si pasó por dos, cuenta en las dos y **una sola vez en
  el total**. Quien vino por anuncios sin que se sepa la campaña sale en su propia fila.
- Leads: los que llegaron por primera vez en estas fechas. Llamadas: las de estas fechas.
  Ventas: las cobradas en estas fechas, aunque llegaran antes.
- `antes`: lo de Meta que aún no cuenta en los KPIs ni en Gastos (podía estar apuntado a
  mano) y que la página deja contar (`meta_ads.contar_desde`).

`repartir` es pura, con test (`test_anuncios_campanas.py`).
"""

from __future__ import annotations

from datetime import datetime
from typing import Any, Iterable, Optional

from sqlmodel.ext.asyncio.session import AsyncSession

from src.services.stats import formulas as F

SIN = "sin-campana"
CONTENIDO = "contenido"
APUNTADA = "gastos"


def _clave(utm: str) -> str:
    """`black-friday` junta sus variantes, como en la analítica."""
    from src.services.stats.analitica import campana_de

    return campana_de(utm or "")


def claves_de(ficha: dict) -> set[str]:
    """Las campañas por las que ha pasado esta persona."""
    return ({_clave(e.get("utm_campaign") or "") for e in ficha.get("eventos") or []} | {_clave(ficha.get("utm_campaign") or "")}) - {""}


def repartir(
    campanas: Iterable[dict],
    de_anuncios: dict[str, set[str]],
    leads: set[str],
    estados: dict[str, str],
    ventas: Iterable[dict],
    gasto: dict[str, int],
) -> dict:
    """`campanas`: {clave, utm, nombre, gastado_cents, …}. `de_anuncios`: {correo: sus
    campañas} de quien vino por un anuncio. `gasto`: {publicidad, contenido} de las
    fechas; lo que no es de ninguna campaña sale en su fila y el total cuadra."""
    ventas = [v for v in ventas if v["email"] in de_anuncios]
    campanas = list(campanas)
    conocidas = {c["utm"] for c in campanas if c["utm"]}

    def cuentas(es) -> dict:
        suyas = [v for v in ventas if es(v["email"])]
        agendan = [m for m, e in estados.items() if e != "futura" and m in de_anuncios and es(m)]
        return {
            "leads": sum(1 for m in leads if m in de_anuncios and es(m)),
            "agendan": len(agendan),
            "vienen": sum(1 for m in agendan if estados[m] not in ("no-vino", "cancelo", "sin-apuntar")),
            "compran": len(suyas),
            "vendido_cents": sum(int(v["vendido_cents"] or 0) for v in suyas),
        }

    def con_ratios(f: dict, anuncios_cents: int) -> dict:
        g = f["gastado_cents"]
        return {**f, "por_lead_cents": round(g / f["leads"]) if g and f["leads"] else None, "cac_cents": F.cac(g, f["compran"]) if g else None, "roas": F.roas(f["vendido_cents"], anuncios_cents)}

    filas = []
    for c in campanas:
        n = cuentas(lambda m, u=c["utm"]: bool(u) and u in de_anuncios[m])
        filas.append(con_ratios({**c, **n}, c["gastado_cents"]))
    filas = [f for f in filas if f["gastado_cents"] or f["leads"] or f["agendan"] or f["compran"]]
    filas.sort(key=lambda f: (-f["gastado_cents"], -f["leads"]))

    publicidad, contenido = int(gasto.get("publicidad") or 0), int(gasto.get("contenido") or 0)
    vacia = {"leads": 0, "agendan": 0, "vienen": 0, "compran": 0, "vendido_cents": 0}
    sueltas = cuentas(lambda m: not (de_anuncios[m] & conocidas))
    if any(sueltas.values()):
        filas.append(con_ratios({"clave": SIN, "utm": "", "nombre": "Sin saber qué campaña", "gastado_cents": 0, **sueltas}, 0))
    resto = publicidad - sum(c["gastado_cents"] for c in campanas)
    if resto > 0:
        filas.append(con_ratios({"clave": APUNTADA, "utm": "", "nombre": "Otra publicidad, apuntada en Gastos", "gastado_cents": resto, **vacia}, resto))
    if contenido:
        filas.append(con_ratios({"clave": CONTENIDO, "utm": "", "nombre": "Vídeos y contenido, apuntado en Gastos", "gastado_cents": contenido, **vacia}, 0))
    total = con_ratios({"gastado_cents": publicidad + contenido, **cuentas(lambda m: True)}, publicidad)
    return {"filas": filas, "total": {**total, "publicidad_cents": publicidad, "contenido_cents": contenido}}


async def pagina(org_id: int, periodo: str, db: AsyncSession) -> dict:
    from src.services.panel.ads import listar
    from src.services.payments.payments import _desde_cuando, precio_panel_cents
    from src.services.stats import cuadro as C
    from src.services.stats import meta_ads as MA
    from src.services.stats.analitica import _gasto_en
    from src.services.stats.campanas_cierre import clave_de, listar as nuestras, meta_a_mano
    from src.services.stats.gastos import leer_gastos
    from src.services.stats.kpis import ZONA, dia_nl
    from src.services.stats.ventas import leer_ventas
    from src.services.vision.calculo import pct_closer
    from src.services.vision.campanas import leer_ajustes as ajustes_vision

    periodo = periodo if periodo in C.PERIODOS else "mes"
    hoy = datetime.now(ZONA).date()
    f = C.fechas(periodo, hoy, (_desde_cuando() or "")[:10])
    desde, hasta = f["desde"], f["hasta"]
    if periodo == "todo":
        desde = min(desde, MA.PRIMER_DIA)

    p = await C.personas(db, desde, hasta)
    fichas = p["fichas"]
    de_anuncios = {m: claves_de(x) for m, x in fichas.items() if C.canal(x) == "anuncios"}
    leads = {m for m in de_anuncios if desde <= dia_nl((fichas[m].get("primer_contacto") or {}).get("when") or "") <= hasta}
    ventas = [v for v in await leer_ventas(db) if desde <= dia_nl(v["fecha"]) <= hasta]
    gasto, a_mano_en_gastos = await C._gasto(org_id, desde, hasta, db, MA.PRIMER_DIA)

    # Lo apuntado a mano que es de Meta ya está en lo leído: aquí se dice y no se suma.
    apuntado = [
        {"concepto": g["concepto"], "importe_cents": g["importe_cents"], "fecha": (g["fecha"] or "")[:10], "de_meta": bool(meta_a_mano([g]))}
        for g in (await leer_gastos(org_id, db))[0]
        if g["categoria"] == "publicidad" and not (g.get("fijo_id") or g.get("de_meta") or g.get("anuncio_id")) and desde <= (g["fecha"] or "")[:10] <= hasta
    ]

    filas_meta, corte = await MA.filas_de(org_id, db)
    alias = MA.tambien(filas_meta, _clave)
    de_anuncios = {m: {alias.get(k, k) for k in v} for m, v in de_anuncios.items()}

    # Las campañas: las de Meta que cuentan y las apuntadas a mano que siguen contando.
    apuntadas = await listar(org_id, db)
    if filas_meta:
        gasto["publicidad"] -= sum(g["importe_cents"] for g in apuntado if g["de_meta"])
    quedan, cuentan = MA.sin_repetir(apuntadas, filas_meta, MA.PRIMER_DIA)
    nombres = {clave_de(c): c["nombre"] for c in await nuestras(org_id, db)}
    siguen = {c["id"] for c in quedan}
    campanas: list[dict] = []
    vistas: set[str] = set()
    for c in MA.juntar(apuntadas, cuentan, ""):  # solo los días que cuentan: igual que los KPIs
        utm = _clave(c["utm_campaign"])
        clave = utm or (f"meta:{(c.get('partes') or [{}])[0].get('meta_id', '')}" if c["de_meta"] else f"a:{c['id']}")
        gastado = _gasto_en({**c, "inicio": c["inicio"] or c.get("creada") or ""}, desde, hasta, hasta) if c["de_meta"] or c["id"] in siguen else 0
        ya = next((x for x in campanas if x["clave"] == clave), None)
        if clave in vistas and ya:  # «bf» y «black-friday» son la misma
            ya["gastado_cents"] += gastado
            ya["partes"] += [x for x in _partes(cuentan, utm, c, desde, hasta) if c["de_meta"]]
            continue
        vistas.add(clave)
        campanas.append(
            {
                "clave": clave, "utm": utm, "nombre": nombres.get(utm) or c["nombre"], "id": c["id"], "plataforma": c["plataforma"], "de_meta": bool(c["de_meta"]),
                "gastado_cents": gastado, "partes": _partes(cuentan, utm, c, desde, hasta),
            }
        )
    dia = hoy.isoformat()
    for c in campanas:
        vida = MA.recorrido([x for x in cuentan if (_clave(x.get("utm") or "") == c["utm"] if c["utm"] else f"meta:{x['campana_id']}" == c["clave"])], dia)
        if not vida["total_cents"]:  # apuntada a mano: lo que se escribió
            a = next((x for x in apuntadas if x["id"] == c["id"]), {})
            ini = a.get("inicio") or a.get("creada") or ""
            vida = {"inicio": ini, "ultimo": a.get("fin") or "", "activa": bool(ini) and (not a.get("fin") or a["fin"] >= dia), "total_cents": int(a.get("gasto_cents") or 0), "meses": {}}
        c.update({"inicio": vida["inicio"], "ultimo": vida["ultimo"], "activa": vida["activa"], "total_cents": vida["total_cents"], "meses": vida["meses"]})
    r = repartir(campanas, de_anuncios, leads, p["estados"], ventas, gasto)
    r["filas"].sort(key=lambda x: 2 if x["clave"] in (SIN, APUNTADA, CONTENIDO) else 0 if x.get("activa") else 1)  # primero las que gastan ahora
    pagaron = {v["email"] for v in ventas}
    for fila in r["filas"]:
        if fila["clave"] in (CONTENIDO, APUNTADA):
            continue
        suyos = [m for m, k in de_anuncios.items() if (fila["utm"] in k if fila["utm"] else fila["clave"] == SIN and not k & {c["utm"] for c in campanas if c["utm"]})]
        suyos = [m for m in suyos if m in leads or m in pagaron or p["estados"].get(m, "futura") != "futura"]
        fila["personas"] = [
            {"email": m, "nombre": fichas[m].get("nombre") or "", "etapa": "alumno" if m in pagaron else fichas[m].get("etapa") or "lead", "when": (fichas[m].get("primer_contacto") or {}).get("when") or ""}
            for m in sorted(suyos, key=lambda m: (m not in pagaron, -_orden((fichas[m].get("primer_contacto") or {}).get("when") or "")))
        ][:200]

    aj = await C.leer_ajustes(org_id, db)
    comision = pct_closer(hoy.isoformat(), (await ajustes_vision(org_id, db)).get("closer") or [])
    estado = await MA.estado(org_id, db)
    return {
        "periodo": periodo,
        "desde": desde,
        "hasta": hasta,
        **r,
        "meses": meses_de(campanas),
        "apuntado": apuntado,
        # Por debajo de este ROAS, el anuncio cuesta más de lo que deja la venta.
        "roas_minimo": F.de_una_venta(precio_panel_cents(), aj["iva_pct"], comision, aj["cobro_pct"], 0)["roas_minimo"],
        "meta": estado,
        "antes": _antes(filas_meta, corte, apuntadas),
        "todo_contado": bool(corte) and corte <= MA.PRIMER_DIA and estado["conectado"] > MA.PRIMER_DIA,
        "a_mano": [c["nombre"] for c in apuntadas if c["id"] in siguen and c["plataforma"] == "meta" and c["gasto_cents"]] if filas_meta else [],
        "gastos_a_mano": a_mano_en_gastos,
    }


def meses_de(campanas: Iterable[dict]) -> dict:
    """Cuánto gastó cada campaña cada mes, para ver de dónde sale lo de un mes."""
    filas = [{"clave": c["clave"], "nombre": c["nombre"], "activa": c["activa"], "meses": c["meses"], "total_cents": sum(c["meses"].values())} for c in campanas if c["meses"]]
    columnas = sorted({m for f in filas for m in f["meses"]})
    return {
        "columnas": columnas,
        "filas": sorted(filas, key=lambda f: (not f["activa"], -f["total_cents"])),
        "total": {m: sum(f["meses"].get(m, 0) for f in filas) for m in columnas},
        "total_cents": sum(f["total_cents"] for f in filas),
    }


def _orden(when: str) -> float:
    try:
        return datetime.fromisoformat(when.replace("Z", "+00:00")).timestamp()
    except ValueError:
        return 0.0


def _partes(filas: Iterable[dict], utm: str, c: dict, desde: str, hasta: str) -> list[dict]:
    """Las campañas de Meta que hay dentro de una (comparten enlace), con lo gastado en estas fechas."""
    suyas = {x["meta_id"] for x in c.get("partes") or []}
    por: dict[str, dict] = {}
    for f in filas:
        if f["campana_id"] in suyas and desde <= f["dia"] <= hasta and (_clave(f.get("utm") or "") == utm):
            x = por.setdefault(f["campana_id"], {"nombre": f["campana"], "gastado_cents": 0})
            x["gastado_cents"] += int(f["gasto_cents"] or 0)
    return sorted((x for x in por.values() if x["gastado_cents"]), key=lambda x: -x["gastado_cents"])


def _antes(filas: Iterable[dict], corte: str, apuntadas: Iterable[dict]) -> Optional[dict]:
    """Lo que Meta gastó antes de conectarla y no está contando."""
    from src.services.stats.meta_ads import sin_repetir

    filas = list(filas)
    cuentan = {id(f) for f in sin_repetir(list(apuntadas), filas, corte)[1]}
    fuera: list[dict[str, Any]] = [f for f in filas if id(f) not in cuentan and f["gasto_cents"]]
    if not fuera:
        return None
    return {"cents": sum(f["gasto_cents"] for f in fuera), "campanas": sorted({f["campana"] for f in fuera if f["campana"]}), "desde": min(f["dia"] for f in fuera), "hasta": max(f["dia"] for f in fuera)}
