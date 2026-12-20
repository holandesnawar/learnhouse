"""«Mis palabras»: las palabras que el alumno marca «No la domino» (20/12/2026).

Lo pidió una alumna: en las flashcards, «No la domino» solo mandaba la
palabra al final del mismo montón; volvía a salir al minuto y, al cerrar la
lección, se perdía. Ahora se guarda y vuelve OTRO día (repetición espaciada,
como Anki pero sencillo):

- Al marcarla, vuelve mañana (`nivel` 0).
- Cada acierto la manda más lejos: 3, 7 y 14 días (`INTERVALOS`).
- Un fallo la devuelve a mañana.
- Acertada en las cuatro esperas, está aprendida: sale de la lista y suma.

Para todos los alumnos. Sin avisos al móvil (decisión del usuario).

Dónde (sin tabla nueva): `student_progress.palabras`, JSON en texto:
{"items": {vocab_id: {nl, es, leccion, nivel, proxima, alta, fallos,
aciertos}}, "aprendidas": n}. Los días van en hora de Países Bajos.
El navegador completa cada palabra (emoji, ejemplo, audio) con
`courseData.ts` por su id; `nl` y `es` se guardan por si el id cambia.
"""

import json
from datetime import date, datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.student_progress import StudentProgress

NL = ZoneInfo("Europe/Amsterdam")
INTERVALOS = [1, 3, 7, 14]
MAX_ITEMS = 1000


def hoy_nl(ahora: datetime | None = None) -> str:
    return (ahora or datetime.now(NL)).astimezone(NL).date().isoformat()


def _mas(dia: str, n: int) -> str:
    return (date.fromisoformat(dia) + timedelta(days=n)).isoformat()


def leer(crudo: Any) -> dict:
    try:
        d = json.loads(crudo) if isinstance(crudo, str) and crudo.strip() else (crudo or {})
    except ValueError:
        d = {}
    if not isinstance(d, dict):
        d = {}
    items = {}
    for k, v in (d.get("items") or {}).items():
        if isinstance(k, str) and k and isinstance(v, dict) and isinstance(v.get("proxima"), str):
            items[k[:80]] = v
    try:
        aprendidas = max(0, int(d.get("aprendidas") or 0))
    except (TypeError, ValueError):
        aprendidas = 0
    return {"items": items, "aprendidas": aprendidas}


def _texto(v: Any, n: int) -> str:
    return str(v or "").strip()[:n]


def anadir(datos: dict, palabras: Any, hoy: str) -> dict:
    """«No la domino»: entra (o vuelve) a mañana."""
    for p in (palabras if isinstance(palabras, list) else [])[:60]:
        if not isinstance(p, dict):
            continue
        pid = _texto(p.get("id"), 80)
        if not pid:
            continue
        previo = dict(datos["items"].get(pid) or {})
        previo.update({
            "nl": _texto(p.get("nl"), 120) or previo.get("nl", ""),
            "es": _texto(p.get("es"), 160) or previo.get("es", ""),
            "leccion": _texto(p.get("leccion"), 80) or previo.get("leccion", ""),
            "nivel": 0,
            "proxima": _mas(hoy, 1),
        })
        previo.setdefault("alta", hoy)
        previo["fallos"] = int(previo.get("fallos") or 0) + 1
        datos["items"][pid] = previo
    if len(datos["items"]) > MAX_ITEMS:
        orden = sorted(datos["items"], key=lambda k: datos["items"][k].get("alta") or "", reverse=True)
        datos["items"] = {k: datos["items"][k] for k in orden[:MAX_ITEMS]}
    return datos


def repasar(datos: dict, resultados: Any, hoy: str) -> dict:
    """Lo que hizo en el repaso: acierto = más lejos; fallo = mañana."""
    for r in (resultados if isinstance(resultados, list) else [])[:200]:
        if not isinstance(r, dict):
            continue
        pid = _texto(r.get("id"), 80)
        item = datos["items"].get(pid)
        if not item:
            continue
        if r.get("ok"):
            nivel = int(item.get("nivel") or 0) + 1
            item["aciertos"] = int(item.get("aciertos") or 0) + 1
            if nivel >= len(INTERVALOS):
                datos["items"].pop(pid, None)
                datos["aprendidas"] += 1
                continue
            item["nivel"] = nivel
            item["proxima"] = _mas(hoy, INTERVALOS[nivel])
        else:
            item["nivel"] = 0
            item["fallos"] = int(item.get("fallos") or 0) + 1
            item["proxima"] = _mas(hoy, 1)
    return datos


def quitar(datos: dict, ids: Any) -> dict:
    for pid in (ids if isinstance(ids, list) else [])[:200]:
        datos["items"].pop(_texto(pid, 80), None)
    return datos


def para_pantalla(datos: dict, hoy: str) -> dict:
    items = [{"id": k, **v} for k, v in datos["items"].items()]
    items.sort(key=lambda x: (x.get("proxima") or "", x.get("alta") or ""))
    tocan = [i for i in items if (i.get("proxima") or "") <= hoy]
    return {
        "hoy": hoy,
        "tocan_hoy": len(tocan),
        "manana": sum(1 for i in items if i.get("proxima") == _mas(hoy, 1)),
        "total": len(items),
        "aprendidas": datos["aprendidas"],
        "intervalos": INTERVALOS,
        "items": items,
    }


async def _fila(user_id: int, db: AsyncSession, crear: bool) -> StudentProgress | None:
    fila = (await db.execute(select(StudentProgress).where(StudentProgress.user_id == user_id))).scalars().first()
    if not fila and crear:
        ahora = str(datetime.now())
        fila = StudentProgress(user_id=user_id, creation_date=ahora, update_date=ahora)
    return fila


async def mis_palabras(user_id: int, db: AsyncSession) -> dict:
    fila = await _fila(user_id, db, False)
    return para_pantalla(leer(getattr(fila, "palabras", "") if fila else ""), hoy_nl())


async def cambiar(user_id: int, cuerpo: dict, db: AsyncSession) -> dict:
    """{"anadir": [...]} · {"resultados": [{id, ok}]} · {"quitar": [ids]}."""
    if not isinstance(cuerpo, dict):
        raise ValueError("Nada que cambiar")
    fila = await _fila(user_id, db, True)
    hoy = hoy_nl()
    datos = leer(getattr(fila, "palabras", ""))
    if cuerpo.get("anadir"):
        datos = anadir(datos, cuerpo["anadir"], hoy)
    if cuerpo.get("resultados"):
        datos = repasar(datos, cuerpo["resultados"], hoy)
    if cuerpo.get("quitar"):
        datos = quitar(datos, cuerpo["quitar"])
    fila.palabras = json.dumps(datos, ensure_ascii=False)
    db.add(fila)
    await db.commit()
    return para_pantalla(datos, hoy)
