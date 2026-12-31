"""
El gasto en anuncios, leído solo de Meta cada mañana (28/12/2026).

El usuario: «mejores métricas, que vaya más fluido, automatizado… sí, puedes leer
el gasto». Hasta hoy lo gastado se tecleaba en Anuncios.

- Clave en Railway: `LEARNHOUSE_META_ADS_TOKEN` (usuario del sistema del Business
  Manager con permiso `ads_read`: solo mirar) y, si hay más de una cuenta de
  anuncios, `LEARNHOUSE_META_ADS_ACCOUNT` (los números de la cuenta). Sin clave no
  hace nada y todo sigue como antes. NO es la clave de la API de conversiones.
- La primera vez lee desde `PRIMER_DIA`; luego, cada mañana, los últimos 28 días
  (Meta corrige lo de días pasados). Una fila por campaña y día en `meta_gasto`.
- El `utm_campaign` de cada campaña sale de los parámetros de URL de sus anuncios:
  así se une con sus leads sin apuntar nada.
- **Que no cuente doble** (`sin_repetir`, pura): una campaña apuntada a mano en
  Anuncios con el mismo utm deja de contar, manda lo de Meta. Una de Meta sin
  apuntar cuenta desde `desde` (el mes en que se conectó); lo de antes puede estar
  apuntado de otra forma en Gastos.
- **Las campañas de Meta de una campaña nuestra** (29/12/2026; Dinero → Campañas, «Traer
  de Meta»): las que se eligen allí cuentan en todas partes en los días de esa campaña,
  aunque sean de antes de conectar Meta, y pasan a llevar su utm (`con_campana`, pura).
  Si nadie ha elegido (31/12/2026), la escuela pone sola las que llevan su utm o su nombre
  (`suyas`, pura), salvo que ya haya anuncios apuntados a mano: contarían dos veces.
- Toda página que quiera saber lo gastado en una campaña usa `campanas`, no
  `AdCampaign` a pelo.

La clave va en la cabecera, nunca en la dirección, y no se escribe en el registro.
"""

from __future__ import annotations

import json
import logging
import os
import re
from datetime import date, datetime, timedelta, timezone
from typing import Any, Iterable, Optional
from urllib.parse import parse_qs

import httpx
from sqlmodel import delete, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.meta_gasto import MetaGasto

logger = logging.getLogger(__name__)

PRIMER_DIA = "2026-09-01"
REPASO_DIAS = 28
CLAVE = "meta_ads"  # org_config: {desde, leido_at, error, cuenta, moneda}


def _token() -> str:
    return (os.environ.get("LEARNHOUSE_META_ADS_TOKEN") or "").strip()


def configurado() -> bool:
    return bool(_token())


def _base() -> str:
    return (os.environ.get("LEARNHOUSE_META_ADS_URL") or "https://graph.facebook.com").rstrip("/") + "/" + (os.environ.get("LEARNHOUSE_META_ADS_VERSION") or "v26.0")


class MetaError(Exception):
    pass


# ── Lógica pura (con test) ─────────────────────────────────────────────────


def _clave(texto: Any) -> str:
    return str(texto or "").strip().lower()


def a_cents(texto: Any) -> int:
    try:
        return max(0, round(float(texto or 0) * 100))
    except (TypeError, ValueError):
        return 0


def utm_de(parametros: str, campana: str = "") -> str:
    """El utm_campaign de los parámetros de URL de un anuncio. `{{campaign.name}}`
    es el nombre de la campaña; otra cosa entre llaves no se sabe."""
    valor = (parse_qs((parametros or "").lstrip("?")).get("utm_campaign") or [""])[0].strip()
    if "{{campaign.name}}" in valor:
        valor = valor.replace("{{campaign.name}}", campana)
    return "" if "{{" in valor else valor[:120]


def utm_del_anuncio(creative: Any, campana: str = "") -> str:
    """El utm_campaign de un anuncio: de sus parámetros de URL y, si no los tiene, del
    propio enlace del anuncio (hay quien pega ahí los utm)."""
    c = creative if isinstance(creative, dict) else {}
    propio = utm_de(c.get("url_tags") or "", campana)
    if propio:
        return propio
    hallado = re.search(r"utm_campaign=([^&\"'\\\s]+)", json.dumps({k: v for k, v in c.items() if k != "url_tags"}, ensure_ascii=False))
    return utm_de(f"utm_campaign={hallado.group(1)}", campana) if hallado else ""


def sin_repetir(apuntadas: list[dict], filas: list[dict], desde: str) -> tuple[list[dict], list[dict]]:
    """(las apuntadas a mano que siguen contando, las filas de Meta que cuentan)."""
    de_meta = {_clave(f["utm"]) for f in filas if f.get("utm")}
    a_mano = {_clave(a.get("utm_campaign")) for a in apuntadas} - {""}
    cuentan = [f for f in filas if f["dia"] >= desde or f.get("elegida") or _clave(f.get("utm")) in a_mano]
    if not filas:
        return apuntadas, []
    quedan = [
        a for a in apuntadas
        if _clave(a.get("utm_campaign")) not in de_meta
        and not (a.get("plataforma") == "meta" and (a.get("inicio") or "") >= desde)
    ]
    return quedan, cuentan


def con_campana(filas: list[dict], nuestras: list[dict]) -> list[dict]:
    """Las filas de Meta, con las que son de una campaña nuestra marcadas (`elegida`)
    y con su utm. `nuestras`: [{clave, ids, inicio, fin, enteras}]; sin fin, hasta hoy.
    Las `enteras` cuentan de principio a fin: los anuncios suelen empezar antes."""
    out = []
    for f in filas:
        c = next((c for c in nuestras if f["campana_id"] in c["ids"] and (f["campana_id"] in (c.get("enteras") or ()) or (c["inicio"] or "") <= f["dia"] <= (c["fin"] or "9999"))), None)
        out.append({**f, "utm": c["clave"], "utm_meta": f.get("utm") or "", "elegida": True} if c else f)
    return out


def tambien(filas: Iterable[dict], es: Any = None) -> dict[str, str]:
    """{utm de sus anuncios: clave de nuestra campaña}: la gente que trae una campaña de Meta
    puesta en una nuestra también es suya. Solo si TODO lo de ese utm es de la misma."""
    es = es or _clave
    por: dict[str, set[str]] = {}
    for f in filas:
        u = es(f.get("utm_meta") if f.get("elegida") else f.get("utm") or "")
        if u:
            por.setdefault(u, set()).add(es(f["utm"]) if f.get("elegida") else "")
    return {u: next(iter(c)) for u, c in por.items() if len(c) == 1 and "" not in c}


def suyas(filas: Iterable[dict], clave: str, es: Any = None) -> list[str]:
    """Las campañas de Meta que son de esta sin que nadie lo diga: llevan su utm o su nombre."""
    es = es or _clave
    return sorted({f["campana_id"] for f in filas if clave and clave in (es(f.get("utm") or ""), es(f.get("campana") or ""))})


def recorrido(filas: Iterable[dict], hoy: str) -> dict:
    """Desde cuándo y hasta cuándo ha gastado, si sigue en marcha (gastó en los dos últimos
    días) y cuánto cada mes. Lo gastado de principio a fin, no lo de unas fechas."""
    con = [f for f in filas if int(f.get("gasto_cents") or 0) > 0]
    meses: dict[str, int] = {}
    for f in con:
        meses[f["dia"][:7]] = meses.get(f["dia"][:7], 0) + int(f["gasto_cents"])
    ultimo = max((f["dia"] for f in con), default="")
    return {
        "inicio": min((f["dia"] for f in con), default=""),
        "ultimo": ultimo,
        "activa": bool(ultimo) and ultimo >= (date.fromisoformat(hoy) - timedelta(days=2)).isoformat(),
        "total_cents": sum(meses.values()),
        "meses": meses,
    }


def posibles(filas: list[dict], clave: str, inicio: str, fin: str, ids: Iterable[str], es: Any = None, enteras: Iterable[str] = ()) -> list[dict]:
    """Lo que gastó cada campaña de Meta en estos días, para elegir cuáles son de esta.
    `sugerida`: su utm o su nombre dicen que lo es (`es` normaliza: analitica.campana_de)."""
    es = es or _clave
    ids = set(ids)
    por: dict[str, dict] = {}
    for f in filas:
        if f["campana_id"] not in enteras and not ((inicio or "") <= f["dia"] <= (fin or "9999")):
            continue
        g = por.setdefault(f["campana_id"], {"id": f["campana_id"], "nombre": f["campana"], "gasto_cents": 0, "sugerida": False, "elegida": f["campana_id"] in ids})
        g["gasto_cents"] += int(f["gasto_cents"] or 0)
        g["sugerida"] = g["sugerida"] or bool(clave) and clave in (es(f.get("utm") or ""), es(f["campana"] or ""))
    return sorted((g for g in por.values() if g["gasto_cents"] > 0 or g["elegida"]), key=lambda g: (not g["elegida"], not g["sugerida"], -g["gasto_cents"]))


def juntar(apuntadas: list[dict], filas: list[dict], desde: str) -> list[dict]:
    """Las campañas de anuncios con su gasto de verdad: las apuntadas (con lo de
    Meta si se sabe) y las que solo están en Meta (`de_meta`, sin id)."""
    por: dict[str, dict] = {}
    for f in filas:
        k = _clave(f.get("utm")) or f"meta:{f['campana_id']}"
        g = por.setdefault(k, {"gasto_cents": 0, "impresiones": 0, "clics": 0, "inicio": f["dia"], "fin": f["dia"], "nombre": f["campana"], "utm": f.get("utm") or "", "dias": {}, "elegida": False, "partes": {}})
        for c in ("gasto_cents", "impresiones", "clics"):
            g[c] += int(f.get(c) or 0)
        g["inicio"], g["fin"] = min(g["inicio"], f["dia"]), max(g["fin"], f["dia"])
        g["elegida"] = g["elegida"] or bool(f.get("elegida"))
        p = g["partes"].setdefault(f["campana_id"], {"meta_id": f["campana_id"], "nombre": f["campana"], "gasto_cents": 0, "inicio": f["dia"]})
        p["gasto_cents"] += int(f.get("gasto_cents") or 0)
        p["inicio"] = min(p["inicio"], f["dia"])
        g["dias"][f["dia"]] = g["dias"].get(f["dia"], 0) + int(f.get("gasto_cents") or 0)
    out = []
    usadas: set[str] = set()
    for a in apuntadas:
        k = _clave(a.get("utm_campaign"))
        g = por.get(k) if k else None
        if g and k not in usadas:
            usadas.add(k)
            out.append({**a, "gasto_cents": g["gasto_cents"], "dias": g["dias"], "partes": list(g["partes"].values()), "impresiones": g["impresiones"], "clics": g["clics"], "de_meta": True})
        elif g:
            out.append({**a, "gasto_cents": 0, "de_meta": True})  # dos apuntadas con el mismo utm
        else:
            out.append({**a, "de_meta": False})
    for k, g in sorted(por.items(), key=lambda x: x[1]["inicio"], reverse=True):
        if k in usadas or (g["fin"] < desde and not g["elegida"]) or not g["gasto_cents"]:
            continue
        out.append(
            {
                "id": None, "nombre": g["nombre"] or "Campaña de Meta", "plataforma": "meta", "utm_campaign": g["utm"], "inicio": g["inicio"], "fin": "",
                "gasto_cents": g["gasto_cents"], "notas": "", "dias": g["dias"], "partes": list(g["partes"].values()), "impresiones": g["impresiones"], "clics": g["clics"], "de_meta": True,
            }
        )
    return out


def como_gastos(filas: Iterable[dict]) -> list[dict]:
    """Una línea por campaña y mes, para Gastos."""
    por: dict[tuple[str, str], dict] = {}
    for f in filas:
        g = por.setdefault((f["dia"][:7], f["campana_id"]), {"fecha": f["dia"], "nombre": f["campana"], "cents": 0})
        g["fecha"] = min(g["fecha"], f["dia"])
        g["cents"] += int(f["gasto_cents"] or 0)
    return [
        {
            "id": None, "fecha": g["fecha"], "categoria": "publicidad", "concepto": f"Meta: {g['nombre']}", "importe_cents": g["cents"],
            "nota": "Leído de Meta", "antiguo_id": None, "de_meta": True,
        }
        for g in por.values()
        if g["cents"] > 0
    ]


# ── Hablar con Meta ────────────────────────────────────────────────────────


async def _pedir(cliente: httpx.AsyncClient, ruta: str, **params) -> list[dict]:
    """Todas las páginas de una lista. El cursor, y no `paging.next`, porque esa
    dirección lleva la clave dentro."""
    out: list[dict] = []
    for _ in range(60):
        r = await cliente.get(f"{_base()}/{ruta}", params=params, headers={"Authorization": f"Bearer {_token()}"})
        datos = r.json() if r.headers.get("content-type", "").startswith(("application/json", "text/javascript")) else {}
        if r.status_code != 200:
            raise MetaError(str((datos.get("error") or {}).get("message") or f"Meta contestó {r.status_code}")[:300])
        out.extend(datos.get("data") or [])
        despues = ((datos.get("paging") or {}).get("cursors") or {}).get("after")
        if not despues or not (datos.get("paging") or {}).get("next"):
            break
        params["after"] = despues
    return out


async def _cuenta(cliente: httpx.AsyncClient) -> str:
    puesta = (os.environ.get("LEARNHOUSE_META_ADS_ACCOUNT") or "").strip().removeprefix("act_")
    if puesta:
        return f"act_{puesta}"
    cuentas = await _pedir(cliente, "me/adaccounts", fields="account_id,name,currency", limit=50)
    if len(cuentas) == 1:
        return f"act_{cuentas[0]['account_id']}"
    if not cuentas:
        raise MetaError("Esa clave no ve ninguna cuenta de anuncios: hay que asignársela en el Business Manager.")
    raise MetaError("Esa clave ve varias cuentas de anuncios: pon en Railway LEARNHOUSE_META_ADS_ACCOUNT con el número de la buena.")


async def leer_de_meta(desde: str, hasta: str) -> tuple[list[dict], dict]:
    async with httpx.AsyncClient(timeout=25.0) as cliente:
        cuenta = await _cuenta(cliente)
        filas = await _pedir(
            cliente, f"{cuenta}/insights", level="campaign", time_increment=1, limit=500,
            time_range=json.dumps({"since": desde, "until": hasta}),
            fields="campaign_id,campaign_name,spend,impressions,clicks,account_currency",
        )
        utms: dict[str, str] = {}
        nombres = {f.get("campaign_id"): f.get("campaign_name") or "" for f in filas}
        try:
            try:
                anuncios = await _pedir(cliente, f"{cuenta}/ads", fields="campaign_id,creative{url_tags,object_story_spec,asset_feed_spec}", limit=100)
            except MetaError:  # si no deja leer el enlace, al menos los parámetros
                anuncios = await _pedir(cliente, f"{cuenta}/ads", fields="campaign_id,creative{url_tags}", limit=200)
            for a in anuncios:
                cid = a.get("campaign_id")
                utm = utm_del_anuncio(a.get("creative"), nombres.get(cid, ""))
                if cid and utm:
                    utms.setdefault(cid, utm)
        except (MetaError, httpx.HTTPError) as exc:
            logger.warning("Meta: el gasto se lee, pero no los enlaces de los anuncios (%s)", type(exc).__name__)
    monedas = {f.get("account_currency") for f in filas if f.get("account_currency")}
    return (
        [
            {
                "dia": str(f.get("date_start") or "")[:10], "campana_id": str(f.get("campaign_id") or ""), "campana": str(f.get("campaign_name") or "")[:250],
                "utm": utms.get(f.get("campaign_id") or "", ""), "gasto_cents": a_cents(f.get("spend")),
                "impresiones": int(f.get("impressions") or 0), "clics": int(f.get("clicks") or 0),
            }
            for f in filas
        ],
        {"cuenta": cuenta, "moneda": next(iter(monedas), "")},
    )


# ── Guardar y leer ─────────────────────────────────────────────────────────


async def _config(org_id: int, db: AsyncSession):
    from src.db.organization_config import OrganizationConfig

    return (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))).scalars().first()


async def estado(org_id: int, db: AsyncSession) -> dict:
    fila = await _config(org_id, db)
    v = (fila.config or {}).get(CLAVE) if fila and isinstance(fila.config, dict) else None
    v = v if isinstance(v, dict) else {}
    return {"configurado": configurado(), "desde": v.get("desde") or "", "conectado": v.get("conectado") or v.get("desde") or "", "leido_at": v.get("leido_at") or "", "error": v.get("error") or "", "moneda": v.get("moneda") or ""}


async def _apuntar(org_id: int, db: AsyncSession, **cambios) -> dict:
    from sqlalchemy.orm.attributes import flag_modified

    fila = await _config(org_id, db)
    if fila is None:
        return {}
    antes = (fila.config or {}).get(CLAVE)
    v = {**(antes if isinstance(antes, dict) else {}), **cambios}
    fila.config = {**(fila.config or {}), CLAVE: v}
    flag_modified(fila, "config")
    db.add(fila)
    await db.commit()
    return v


async def sincronizar(org_id: int, db: AsyncSession, hoy: Optional[date] = None) -> dict:
    """Lee el gasto de Meta y lo guarda. Solo cifras en lo que devuelve."""
    if not configurado():
        return {"configurado": False}
    hoy = hoy or datetime.now(timezone.utc).date()
    antes = await estado(org_id, db)
    inicio = PRIMER_DIA if not antes["leido_at"] else (hoy - timedelta(days=REPASO_DIAS)).isoformat()
    try:
        filas, info = await leer_de_meta(inicio, hoy.isoformat())
    except (MetaError, httpx.HTTPError, ValueError) as exc:
        motivo = str(exc) if isinstance(exc, MetaError) else "Meta no contesta ahora."
        await _apuntar(org_id, db, error=motivo[:300])
        return {"configurado": True, "ok": False, "motivo": motivo[:300]}
    await db.execute(delete(MetaGasto).where(MetaGasto.org_id == org_id, MetaGasto.dia >= inicio))  # type: ignore[arg-type]
    for f in filas:
        if f["dia"] and f["campana_id"]:
            db.add(MetaGasto(org_id=org_id, **f))
    # Lo de hace más de un mes conserva el utm si ahora se sabe.
    utms = {f["campana_id"]: f["utm"] for f in filas if f["utm"]}
    for v in (await db.execute(select(MetaGasto).where(MetaGasto.org_id == org_id, MetaGasto.dia < inicio, MetaGasto.utm == ""))).scalars().all():
        if utms.get(v.campana_id):
            v.utm = utms[v.campana_id]
            db.add(v)
    await db.commit()
    await _apuntar(
        org_id, db, error="", leido_at=datetime.now(timezone.utc).isoformat(), desde=antes["desde"] or hoy.replace(day=1).isoformat(), conectado=antes["conectado"] or hoy.replace(day=1).isoformat(), moneda=info["moneda"],
    )
    return {"configurado": True, "ok": True, "filas": len(filas), "campanas": len({f["campana_id"] for f in filas}), "sin_utm": len({f["campana_id"] for f in filas if not f["utm"]})}


async def contar_desde(org_id: int, todo: bool, db: AsyncSession) -> dict:
    """Desde qué día cuenta lo de Meta (30/12/2026): `todo`, desde lo primero que se leyó;
    si no, desde el mes en que se conectó. Solo si ya se ha leído."""
    e = await estado(org_id, db)
    if e["leido_at"]:
        await _apuntar(org_id, db, desde=PRIMER_DIA if todo else e["conectado"], conectado=e["conectado"])
    return await estado(org_id, db)


async def filas_crudas(org_id: int, db: AsyncSession) -> list[dict]:
    return [
        {c: getattr(f, c) for c in ("dia", "campana_id", "campana", "utm", "gasto_cents", "impresiones", "clics")}
        for f in (await db.execute(select(MetaGasto).where(MetaGasto.org_id == org_id).order_by(MetaGasto.dia))).scalars().all()  # type: ignore[arg-type]
    ]


async def filas_de(org_id: int, db: AsyncSession) -> tuple[list[dict], str]:
    filas = await filas_crudas(org_id, db)
    if filas:
        from src.services.stats.campanas_cierre import con_meta

        filas = con_campana(filas, await con_meta(org_id, db, filas))
    return filas, ((await estado(org_id, db))["desde"] if filas else "")


async def campanas(org_id: int, db: AsyncSession) -> list[dict]:
    """Las campañas de anuncios con su gasto, leído de Meta si se puede."""
    from src.services.panel.ads import listar

    filas, desde = await filas_de(org_id, db)
    return juntar(await listar(org_id, db), filas, desde)
