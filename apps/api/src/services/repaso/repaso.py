"""El repaso diario de 5 minutos (20/12/2026).

Usuario: «dale con el repaso diario de 5 minutos… grabar y oírse».

Las preguntas las arma el NAVEGADOR con el contenido de `courseData.ts` (las
lecciones que el alumno ya ha tocado, los ejercicios que falló y las palabras
que falla en el propio repaso): ver `lib/nawar/repasoDiario.ts`. Aquí solo se
guarda lo que hace falta para el día siguiente y para la racha.

Dónde (sin tabla nueva): `student_progress.repaso`, JSON en texto:

- `dias`: los días (hora de Países Bajos, AAAA-MM-DD) con el repaso hecho,
  los 120 últimos.
- `palabras`: {id_de_la_pregunta: {"mal": n, "bien": n, "ultima": día}}. Lo
  que se falla vuelve antes; lo que se acierta varias veces, más tarde. Como
  mucho 500 (las más recientes).
- `hablados`: cuántas frases ha dicho en voz alta en total.

Nada se graba en el servidor: la voz del alumno se queda en su móvil.
"""

import json
from datetime import date, datetime, timedelta
from typing import Any
from zoneinfo import ZoneInfo

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.student_progress import StudentProgress

NL = ZoneInfo("Europe/Amsterdam")
MAX_DIAS = 120
MAX_PALABRAS = 500


def hoy_nl(ahora: datetime | None = None) -> str:
    return (ahora or datetime.now(NL)).astimezone(NL).date().isoformat()


def leer(crudo: Any) -> dict:
    try:
        d = json.loads(crudo) if isinstance(crudo, str) and crudo.strip() else (crudo or {})
    except ValueError:
        d = {}
    if not isinstance(d, dict):
        d = {}
    dias = [x for x in d.get("dias") or [] if isinstance(x, str) and len(x) == 10]
    palabras = {k: v for k, v in (d.get("palabras") or {}).items() if isinstance(k, str) and isinstance(v, dict)}
    try:
        hablados = max(0, int(d.get("hablados") or 0))
    except (TypeError, ValueError):
        hablados = 0
    return {"dias": sorted(set(dias)), "palabras": palabras, "hablados": hablados}


def racha(dias: list[str], hoy: str) -> int:
    """Días seguidos con el repaso hecho, contando hasta hoy. Si hoy aún no lo
    ha hecho, la racha de ayer sigue viva."""
    hechos = set(dias)
    d = date.fromisoformat(hoy)
    if hoy not in hechos:
        d -= timedelta(days=1)
    n = 0
    while d.isoformat() in hechos:
        n += 1
        d -= timedelta(days=1)
    return n


def apuntar(previo: dict, hoy: str, resultados: Any, hablados: Any) -> dict:
    datos = leer(previo)
    lista = resultados if isinstance(resultados, list) else []
    if not lista and not hablados:
        raise ValueError("Repaso vacío")
    for r in lista[:40]:
        if not isinstance(r, dict):
            continue
        pid = str(r.get("id") or "")[:80]
        if not pid:
            continue
        p = dict(datos["palabras"].get(pid) or {})
        clave = "bien" if r.get("ok") else "mal"
        p[clave] = int(p.get(clave) or 0) + 1
        p["ultima"] = hoy
        datos["palabras"][pid] = p
    if len(datos["palabras"]) > MAX_PALABRAS:
        orden = sorted(datos["palabras"], key=lambda k: datos["palabras"][k].get("ultima") or "", reverse=True)
        datos["palabras"] = {k: datos["palabras"][k] for k in orden[:MAX_PALABRAS]}
    try:
        datos["hablados"] += max(0, min(int(hablados or 0), 20))
    except (TypeError, ValueError):
        pass
    if hoy not in datos["dias"]:
        datos["dias"] = sorted(datos["dias"] + [hoy])[-MAX_DIAS:]
    return datos


def para_pantalla(datos: dict, hoy: str) -> dict:
    return {
        "hoy": hoy,
        "hecho_hoy": hoy in datos["dias"],
        "racha": racha(datos["dias"], hoy),
        "dias_total": len(datos["dias"]),
        "hablados": datos["hablados"],
        "palabras": datos["palabras"],
    }


async def _fila(user_id: int, db: AsyncSession) -> StudentProgress | None:
    return (await db.execute(select(StudentProgress).where(StudentProgress.user_id == user_id))).scalars().first()


async def mi_repaso(user_id: int, db: AsyncSession) -> dict:
    fila = await _fila(user_id, db)
    return para_pantalla(leer(getattr(fila, "repaso", "") if fila else ""), hoy_nl())


async def guardar(user_id: int, cuerpo: dict, db: AsyncSession) -> dict:
    fila = await _fila(user_id, db)
    if not fila:
        ahora = str(datetime.now())
        fila = StudentProgress(user_id=user_id, creation_date=ahora, update_date=ahora)
    hoy = hoy_nl()
    datos = apuntar(leer(getattr(fila, "repaso", "")), hoy, cuerpo.get("resultados"), cuerpo.get("hablados"))
    fila.repaso = json.dumps(datos, ensure_ascii=False)
    db.add(fila)
    await db.commit()
    return para_pantalla(datos, hoy)
