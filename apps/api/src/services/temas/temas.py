"""
Los temas de las clases en directo (25/12/2026).

Pedido del usuario: «el tema de las clases: qué temas ver, cuáles fueron vistos,
cuáles no, cómo encontrar un tema que siga englobando todo para Spreek Club,
Masterclass y por ahora Conversatieles; la idea es tener temas con antelación
para estar preparado».

Cómo está hecho:

- **UN tema por semana para todas las clases.** El banco (tabla `tema_clase`,
  semilla en `banco.py`) dice de cada tema cómo se trabaja en cada una: qué se
  explica en la Masterclass, las preguntas del Spreek Club, la situación de las
  Conversatieles y la idea para redes.
- **El plan** es el «tema de la semana» que ya salía en la sala de profes
  (org_config `tema_semana`), ahora con el tema del banco del que sale
  (`tema_id`). No hay dos sitios: ponerlo aquí lo enseña allí, y al revés.
- **Visto o sin ver** no se apunta a mano: sale de las semanas ya pasadas del
  plan y del tema de las clases que se dieron de verdad (`tarea_semana.tema`),
  comparando por el nombre sin acentos ni artículos. Si una clase se llamó de
  otra forma, «Es este tema» lo une (`alias`).
- **Proponer**: rellena las próximas semanas vacías con lo que no se ha visto, por
  orden de módulo; los de temporada, en su mes; se salta las vacaciones. Propone:
  no guarda nada hasta que el administrador lo acepta.
- **Ponerlo en las clases**: escribe el tema en las clases de esa semana que aún
  no lo tienen. Una con otro tema puesto no se toca.

Quién: lo ve todo el equipo (para llegar preparado) y cualquiera puede aportar
una nota o proponer un tema. El banco y el plan los lleva la dirección; marcar
«preparado», la dirección y los profes. Los alumnos no ven nada de esto.
"""

from __future__ import annotations

import json
import re
import unicodedata
from datetime import date, datetime, timedelta, timezone
from typing import Any, Iterable, Optional

from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.tareas import TareaSemana
from src.db.temas import TemaClase
from src.services.equipo import tema_semana as TS

MARCA = "temas_semilla"
SEMANAS_A_LA_VISTA = 12
MAX_PROPUESTA = 16
#: Un tema de temporada vuelve a tocar cada año.
DIAS_DE_UN_ANO = 300
TIPOS = [
    {"id": "masterclass", "nombre": "Masterclass"},
    {"id": "spreek", "nombre": "Spreek Club"},
    {"id": "conversacion", "nombre": "Conversatieles"},
]
_ARTICULOS = {"de", "het", "een", "el", "la", "los", "las", "un", "una", "en", "bij", "mijn", "tu", "in", "op"}
_TEXTOS = {"titulo": 120, "titulo_nl": 120, "masterclass": 4000, "spreek": 4000, "conversacion": 4000, "contenido": 4000, "alias": 2000}


class TemaError(Exception):
    def __init__(self, mensaje: str, status: int = 400):
        super().__init__(mensaje)
        self.mensaje = mensaje
        self.status = status


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat()


# ── puras ──────────────────────────────────────────────────────────────────


def normal(texto: str) -> str:
    """«Het Weer» → «weer»: sin acentos, sin signos y sin artículos. Pura."""
    t = unicodedata.normalize("NFD", str(texto or "").lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    palabras = [p for p in re.sub(r"[^a-z0-9]+", " ", t).split() if p]
    utiles = [p for p in palabras if p not in _ARTICULOS]
    return " ".join(utiles or palabras)


def tipo_de_clase(nombre: str) -> str:
    from src.services.equipo.monitores import es_masterclass, es_spreekclub

    if es_masterclass(nombre):
        return "masterclass"
    return "spreek" if es_spreekclub(nombre) else "conversacion"


def nombre_en_el_plan(t: dict) -> str:
    """«Bij de huisarts · En el médico». Pura."""
    nl, es = t.get("titulo_nl") or "", t.get("titulo") or ""
    return (f"{nl} · {es}" if nl and es and normal(nl) != normal(es) else nl or es)[: TS.TOPE_TEMA]


def nombres_de(t: dict) -> set[str]:
    todos = [t.get("titulo") or "", t.get("titulo_nl") or "", nombre_en_el_plan(t), *(t.get("alias") or "").splitlines()]
    return {n for n in (normal(x) for x in todos) if n}


def cual_es(texto: str, temas: list[dict]) -> int:
    """El tema del banco que es ese texto, o 0. Mira el texto entero y sus
    partes («1. Het weer | Con dibujos»). Pura."""
    if not normal(texto):
        return 0
    texto = re.sub(r"^\s*\d+\s*[.)\-]\s*", "", texto)
    partes = [texto, *re.split(r"[·|—–:]| - ", texto)]
    candidatos = {normal(p) for p in partes} - {""}
    for t in temas:
        if candidatos & nombres_de(t):
            return int(t["id"])
    return 0


def _lunes(d: date) -> date:
    return d - timedelta(days=d.weekday())


def _dia(texto: Any) -> Optional[date]:
    try:
        return date.fromisoformat(str(texto or "")[:10])
    except ValueError:
        return None


def cuando_se_vio(temas: list[dict], plan: dict[str, dict], sesiones: list[dict], hoy: date) -> dict[int, dict]:
    """De cada tema: los días en que se dio en cada clase, la última vez y para
    qué semana está previsto. Pura."""
    salida = {int(t["id"]): {"clases": {}, "ultima": "", "previsto": ""} for t in temas}
    este_lunes = _lunes(hoy).isoformat()
    for s in sesiones:
        ident = s.get("tema_id") or 0
        if ident not in salida or s["fecha"] > hoy.isoformat():
            continue
        x = salida[ident]
        x["clases"].setdefault(s["tipo"], []).append(s["fecha"])
        x["ultima"] = max(x["ultima"], s["fecha"])
    for lunes, p in plan.items():
        ident = int(p.get("tema_id") or 0) or cual_es(p.get("tema") or "", temas)
        if ident not in salida:
            continue
        x = salida[ident]
        if lunes >= este_lunes:
            x["previsto"] = min(filter(None, [x["previsto"], lunes]))
        else:
            x["ultima"] = max(x["ultima"], lunes)
    for x in salida.values():
        for k in x["clases"]:
            x["clases"][k] = sorted(set(x["clases"][k]))
    return salida


def en_su_mes(t: dict, lunes: date) -> bool:
    meses = {int(m) for m in re.findall(r"\d+", t.get("meses") or "")}
    # El jueves dice de qué mes es la semana.
    return (lunes + timedelta(days=3)).month in meses


def proponer(temas: list[dict], plan: dict[str, dict], visto: dict[int, dict], hoy: date, semanas: int, sin_clase: Iterable[str] = ()) -> list[dict]:
    """Las próximas semanas sin tema, con uno que no se ha visto. Pura."""
    cerradas = set(sin_clase)
    activos = [t for t in temas if not t.get("estado")]
    usados = {i for i, v in visto.items() if v["previsto"]}

    def nuevo(t: dict, lunes: date) -> bool:
        ultima = _dia(visto.get(int(t["id"]), {}).get("ultima"))
        if ultima is None:
            return True
        return bool(t.get("meses")) and (lunes - ultima).days > DIAS_DE_UN_ANO

    # Los del módulo 1 al 10 y luego los de todo el año.
    orden = sorted(activos, key=lambda t: (t["modulo"] or 99, t["id"]))
    salida = []
    lunes = _lunes(hoy)
    n = max(1, min(MAX_PROPUESTA, int(semanas or 1)))
    for _ in range(n):
        lunes += timedelta(days=7)
        clave = lunes.isoformat()
        if clave in plan or clave in cerradas:
            continue
        libres = [t for t in orden if t["id"] not in usados]
        elegido = next((t for t in libres if t.get("meses") and en_su_mes(t, lunes) and nuevo(t, lunes)), None)
        motivo = "Es de esta época" if elegido else ""
        if elegido is None:
            elegido = next((t for t in libres if not t.get("meses") and nuevo(t, lunes)), None)
            motivo = "Aún no se ha visto"
        if elegido is None:
            de_siempre = [t for t in libres if not t.get("meses")]
            if not de_siempre:
                break
            elegido = min(de_siempre, key=lambda t: visto.get(int(t["id"]), {}).get("ultima") or "")
            motivo = "Es el que hace más tiempo que se vio"
        usados.add(elegido["id"])
        salida.append({"semana": clave, "tema_id": elegido["id"], "tema": nombre_en_el_plan(elegido), "motivo": motivo})
    return salida


def semanas_de_vacaciones(eventos: Any) -> set[str]:
    """Los lunes de las semanas con vacaciones de lunes a viernes enteras. Pura."""
    salida: set[str] = set()
    for ev in eventos if isinstance(eventos, list) else []:
        if not isinstance(ev, dict) or ev.get("tipo") != "vacaciones":
            continue
        d0 = _dia(ev.get("date"))
        d1 = _dia(ev.get("hasta")) or d0
        if d0 is None or d1 is None or d1 < d0 or (d1 - d0).days > 200:
            continue
        lunes = _lunes(d0)
        while lunes <= d1:
            if d0 <= lunes and lunes + timedelta(days=4) <= d1:
                salida.add(lunes.isoformat())
            lunes += timedelta(days=7)
    return salida


# ── leer ───────────────────────────────────────────────────────────────────


def _lista(texto: Any) -> list[dict]:
    try:
        d = json.loads(texto or "[]")
    except (ValueError, TypeError):
        return []
    return [x for x in d if isinstance(x, dict)] if isinstance(d, list) else []


def tema_dict(t: TemaClase) -> dict:
    return {
        "id": t.id, "titulo": t.titulo, "titulo_nl": t.titulo_nl, "modulo": t.modulo or 0, "meses": t.meses or "",
        "masterclass": t.masterclass or "", "spreek": t.spreek or "", "conversacion": t.conversacion or "", "contenido": t.contenido or "",
        "enlaces": _lista(t.enlaces), "aportes": _lista(t.aportes), "alias": t.alias or "",
        "estado": t.estado or "", "preparado": bool(t.preparado), "revisado": bool(t.revisado), "autor": t.autor or "",
    }


async def _temas(org_id: int, db: AsyncSession) -> list[dict]:
    filas = (await db.execute(select(TemaClase).where(TemaClase.org_id == org_id))).scalars().all()
    return sorted((tema_dict(t) for t in filas), key=lambda t: (t["modulo"] or 99, t["id"]))


async def _el_tema(org_id: int, tema_id: int, db: AsyncSession) -> TemaClase:
    t = (await db.execute(select(TemaClase).where(TemaClase.id == tema_id, TemaClase.org_id == org_id))).scalars().first()
    if t is None:
        raise TemaError("Ese tema ya no está", 404)
    return t


async def _sesiones(org_id: int, temas: list[dict], db: AsyncSession) -> list[dict]:
    from src.services.tareas.tareas import clases_en_directo

    clases = {c["uuid"]: c["nombre"] for c in await clases_en_directo(org_id, db)}
    filas = (await db.execute(select(TareaSemana).where(TareaSemana.org_id == org_id))).scalars().all()
    return sorted(
        [
            {"id": s.id, "clase": clases[s.course_uuid], "tipo": tipo_de_clase(clases[s.course_uuid]), "fecha": s.fecha, "tema": s.tema or "",
             "tema_id": cual_es(s.tema or "", temas), "course_uuid": s.course_uuid}
            for s in filas
            if s.fecha and s.course_uuid in clases
        ],
        key=lambda s: (s["fecha"], s["clase"]),
    )


def _eventos(config: Any) -> Any:
    config = config if isinstance(config, dict) else {}
    de_ahora = config.get("customization")
    ev = (de_ahora or {}).get("events") if isinstance(de_ahora, dict) else None
    ev = ev if ev is not None else config.get("events")
    return ev.get("items") or ev.get("events") if isinstance(ev, dict) else ev


async def _todo(org_id: int, db: AsyncSession) -> tuple[list[dict], dict, list[dict], dict, set[str], date]:
    from src.services.lecturas.lecturas import _fila, hoy_nl

    hoy = hoy_nl()
    config = (await _fila(org_id, db)).config
    temas = await _temas(org_id, db)
    plan = TS.leer(config)
    sesiones = await _sesiones(org_id, temas, db)
    return temas, plan, sesiones, cuando_se_vio(temas, plan, sesiones, hoy), semanas_de_vacaciones(_eventos(config)), hoy


async def pagina(org_id: int, admin: bool, monitor: bool, db: AsyncSession) -> dict:
    temas, plan, sesiones, visto, vacaciones, hoy = await _todo(org_id, db)
    lunes = _lunes(hoy)
    ultima = max([lunes + timedelta(days=7 * (SEMANAS_A_LA_VISTA - 1)), *(d for d in (_dia(k) for k in plan) if d)])
    semanas = []
    while lunes <= ultima:
        clave, fin = lunes.isoformat(), (lunes + timedelta(days=6)).isoformat()
        p = plan.get(clave) or {}
        semanas.append({
            "semana": clave, "tema": p.get("tema") or "", "nota": p.get("nota") or "",
            "tema_id": int(p.get("tema_id") or 0) or cual_es(p.get("tema") or "", temas),
            "vacaciones": clave in vacaciones,
            "sesiones": [s for s in sesiones if clave <= s["fecha"] <= fin],
        })
        lunes += timedelta(days=7)
    dadas = [s for s in reversed(sesiones) if s["fecha"] <= hoy.isoformat()]
    return {
        "hoy": hoy.isoformat(), "admin": admin, "puede_preparar": admin or not monitor, "tipos": TIPOS,
        "temas": [{**t, "visto": visto[t["id"]]} for t in temas], "semanas": semanas, "historial": dadas[:200],
    }


# ── escribir ───────────────────────────────────────────────────────────────


def _aplicar(t: TemaClase, datos: dict) -> None:
    for k, tope in _TEXTOS.items():
        if datos.get(k) is not None:
            setattr(t, k, str(datos[k]).strip()[:tope])
    if not t.titulo and not t.titulo_nl:
        raise TemaError("Ponle un título")
    if datos.get("modulo") is not None:
        t.modulo = max(0, min(10, int(datos["modulo"] or 0)))
    if datos.get("meses") is not None:
        t.meses = ",".join(str(m) for m in sorted({int(m) for m in re.findall(r"\d+", str(datos["meses"])) if 1 <= int(m) <= 12}))
    if datos.get("enlaces") is not None:
        from src.services.estudio.estudio import limpiar_enlaces

        t.enlaces = json.dumps(limpiar_enlaces(datos["enlaces"]))
    if datos.get("estado") in ("", "archivado"):
        t.estado = datos["estado"]
    for k in ("preparado", "revisado"):
        if datos.get(k) is not None:
            setattr(t, k, bool(datos[k]))
    t.updated_at = _ahora()


async def crear(org_id: int, datos: dict, autor: str, admin: bool, db: AsyncSession) -> dict:
    t = TemaClase(org_id=org_id, autor=autor[:120], created_at=_ahora())
    _aplicar(t, datos)
    if not admin:
        t.estado, t.preparado, t.revisado = "propuesto", False, False
    db.add(t)
    await db.commit()
    await db.refresh(t)
    return tema_dict(t)


async def cambiar(org_id: int, tema_id: int, datos: dict, admin: bool, monitor: bool, db: AsyncSession) -> dict:
    if not admin:
        # Un profe marca que está preparado; lo demás lo lleva la dirección.
        datos = {k: v for k, v in datos.items() if k in ("preparado", "revisado") and not monitor}
        if not datos:
            raise TemaError("Esto lo cambia la dirección. Deja una nota en el tema.", 403)
    t = await _el_tema(org_id, tema_id, db)
    _aplicar(t, datos)
    db.add(t)
    await db.commit()
    await db.refresh(t)
    return tema_dict(t)


async def borrar(org_id: int, tema_id: int, db: AsyncSession) -> None:
    await db.delete(await _el_tema(org_id, tema_id, db))
    await db.commit()


async def aportar(org_id: int, tema_id: int, texto: str, user_id: int, nombre: str, db: AsyncSession) -> dict:
    texto = (texto or "").strip()[:2000]
    if not texto:
        raise TemaError("Escribe algo")
    t = await _el_tema(org_id, tema_id, db)
    notas = _lista(t.aportes)
    notas.append({"id": max([int(n.get("id") or 0) for n in notas], default=0) + 1, "por": nombre[:120], "por_id": user_id, "at": _ahora(), "texto": texto})
    t.aportes = json.dumps(notas[-60:])
    db.add(t)
    await db.commit()
    await db.refresh(t)
    return tema_dict(t)


async def quitar_aporte(org_id: int, tema_id: int, aporte_id: int, user_id: int, admin: bool, db: AsyncSession) -> dict:
    t = await _el_tema(org_id, tema_id, db)
    notas = _lista(t.aportes)
    quien = next((n for n in notas if n.get("id") == aporte_id), None)
    if quien is not None and not admin and quien.get("por_id") != user_id:
        raise TemaError("Solo la quita quien la escribió", 403)
    t.aportes = json.dumps([n for n in notas if n.get("id") != aporte_id])
    db.add(t)
    await db.commit()
    await db.refresh(t)
    return tema_dict(t)


async def poner_semanas(org_id: int, cambios: list[dict], por: str, db: AsyncSession) -> int:
    """Pone (o quita, con `tema_id` 0 y sin texto) el tema de cada semana."""
    from src.services.lecturas.lecturas import _fila, lunes_de

    fila = await _fila(org_id, db)
    config = json.loads(json.dumps(fila.config or {}))
    plan = TS.leer(config)
    por_id = {t["id"]: t for t in await _temas(org_id, db)}
    n = 0
    for c in cambios[:60]:
        lunes = lunes_de(c.get("semana"))
        if not lunes:
            raise TemaError("Esa semana no vale")
        ident = int(c.get("tema_id") or 0)
        if ident and ident not in por_id:
            raise TemaError("Ese tema ya no está", 404)
        antes = plan.get(lunes) or {}
        texto = nombre_en_el_plan(por_id[ident]) if ident else str(c.get("tema") or "")
        nota = c.get("nota") if c.get("nota") is not None else (antes.get("nota") if texto and antes.get("tema") == texto else "")
        plan = TS.poner(plan, lunes, texto, str(nota or ""), por, datetime.now().isoformat(), ident)
        n += 1
    config[TS.CLAVE] = plan
    fila.config = config
    fila.update_date = str(datetime.now())
    flag_modified(fila, "config")
    db.add(fila)
    await db.commit()
    return n


async def propuesta(org_id: int, semanas: int, db: AsyncSession) -> list[dict]:
    temas, plan, _, visto, vacaciones, hoy = await _todo(org_id, db)
    return proponer(temas, plan, visto, hoy, semanas, vacaciones)


async def poner_en_las_clases(org_id: int, semana: str, db: AsyncSession) -> int:
    """Escribe el tema en las clases de esa semana que aún no lo tienen."""
    from src.services.tareas import tareas as T

    temas, plan, sesiones, _, _, _ = await _todo(org_id, db)
    p = plan.get(semana)
    d = _dia(semana)
    if not p or d is None:
        raise TemaError("Esa semana aún no tiene tema")
    ident = int(p.get("tema_id") or 0)
    del_banco = next((t for t in temas if t["id"] == ident), None)
    # Al alumno le sale el nombre en neerlandés, como hasta ahora («Mijn huis»).
    nombre = (del_banco or {}).get("titulo_nl") or (del_banco or {}).get("titulo") or p["tema"]
    fin = (d + timedelta(days=6)).isoformat()
    n = 0
    for s in sesiones:
        if semana <= s["fecha"] <= fin and not s["tema"].strip():
            await T.editar_semana(await T.tarea(s["id"], db), {"tema": nombre}, db)
            n += 1
    return n


async def unir(org_id: int, tema_id: int, texto: str, db: AsyncSession) -> dict:
    """«Es este tema»: a partir de ahora, ese nombre cuenta como el tema."""
    texto = " ".join(str(texto or "").split())[:160]
    if not normal(texto):
        raise TemaError("Ese nombre está vacío")
    t = await _el_tema(org_id, tema_id, db)
    if normal(texto) not in nombres_de(tema_dict(t)):
        t.alias = "\n".join([*(t.alias or "").splitlines(), texto]).strip()[: _TEXTOS["alias"]]
        db.add(t)
        await db.commit()
        await db.refresh(t)
    return tema_dict(t)


# ── la semilla, una vez al arrancar ─────────────────────────────────────────


async def sembrar_si_toca(db: AsyncSession) -> list[int]:
    from src.db.organization_config import OrganizationConfig
    from src.services.temas.banco import BANCO

    hechas = []
    for fila in (await db.execute(select(OrganizationConfig))).scalars().all():
        config = json.loads(json.dumps(fila.config or {}))
        if config.get(MARCA):
            continue
        for b in BANCO:
            db.add(TemaClase(org_id=fila.org_id, created_at=_ahora(), updated_at=_ahora(), **b))
        config[MARCA] = ["v1"]
        fila.config = config
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        hechas.append(fila.org_id)
    return hechas
