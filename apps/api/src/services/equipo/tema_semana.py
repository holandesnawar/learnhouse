"""
El tema de la semana en la sala de profes (03/12/2026).

Pedido del usuario: «cada semana en la sala de profes estaría bien que
saliese el tema de la semana, para aclarar que ese será el tema de la
conversación».

- Un tema por semana (lunes a domingo, hora de Países Bajos), para todo el
  equipo: profes, monitores y administradores lo ven arriba de la sala.
- Lo escribe un administrador: el tema y, si quiere, una nota corta (qué
  vocabulario, qué preguntas). Se puede dejar puesto el de la semana que viene.
- Sin tabla: org_config `tema_semana` = {"<lunes AAAA-MM-DD>": {tema, nota,
  por, at, tema_id}}. Se guardan las últimas 104 semanas (dos años): es también
  el historial de qué temas se han visto (25/12/2026). `tema_id` es el tema del
  banco del que sale (`services/temas/temas.py`); escrito a mano, no lo lleva.
- Tema vacío = se quita el de esa semana.
- Solo el equipo: los alumnos no lo ven.
"""

from __future__ import annotations

import json
from datetime import date, datetime, timedelta
from typing import Any, Optional

from sqlmodel.ext.asyncio.session import AsyncSession

CLAVE = "tema_semana"
MAX_SEMANAS = 104
TOPE_TEMA = 140
TOPE_NOTA = 600


def _linea(valor: Any, tope: int) -> str:
    return " ".join(str(valor or "").split())[:tope]


def leer(config: Any) -> dict[str, dict]:
    valor = config.get(CLAVE) if isinstance(config, dict) else None
    if not isinstance(valor, dict):
        return {}
    return {k: v for k, v in valor.items() if isinstance(v, dict) and (v.get("tema") or "").strip()}


def de_la_semana(temas: dict[str, dict], lunes: str) -> Optional[dict]:
    t = temas.get(lunes)
    if not t:
        return None
    return {"semana": lunes, "tema": t.get("tema") or "", "nota": t.get("nota") or "", "por": t.get("por") or "", "tema_id": int(t.get("tema_id") or 0)}


def para_la_sala(temas: dict[str, dict], hoy: date) -> dict:
    """Este lunes y el siguiente. Pura."""
    lunes = hoy - timedelta(days=hoy.weekday())
    este = lunes.isoformat()
    siguiente = (lunes + timedelta(days=7)).isoformat()
    return {
        "este_lunes": este,
        "siguiente_lunes": siguiente,
        "actual": de_la_semana(temas, este),
        "siguiente": de_la_semana(temas, siguiente),
    }


def poner(temas: dict[str, dict], lunes: str, tema: str, nota: str, por: str, ahora: str, tema_id: int = 0) -> dict[str, dict]:
    """Devuelve los temas con el de esa semana puesto (o quitado). Cambiar solo
    la nota no suelta el tema del banco. Pura."""
    nuevos = dict(temas)
    tema = _linea(tema, TOPE_TEMA)
    if not tema:
        nuevos.pop(lunes, None)
    else:
        antes = temas.get(lunes) or {}
        ident = int(tema_id or 0) or (int(antes.get("tema_id") or 0) if antes.get("tema") == tema else 0)
        nuevos[lunes] = {"tema": tema, "nota": str(nota or "").strip()[:TOPE_NOTA], "por": por, "at": ahora}
        if ident:
            nuevos[lunes]["tema_id"] = ident
    return dict(sorted(nuevos.items())[-MAX_SEMANAS:])


async def para_mi(org_id: int, db_session: AsyncSession) -> dict:
    from src.services.lecturas.lecturas import _fila, hoy_nl

    return para_la_sala(leer((await _fila(org_id, db_session)).config), hoy_nl())


async def guardar(org_id: int, semana: Any, tema: Any, nota: Any, por: str, db_session: AsyncSession) -> dict:
    from src.services.lecturas.lecturas import _fila, hoy_nl, lunes_de

    lunes = lunes_de(semana)
    if not lunes:
        raise ValueError("Esa semana no vale")
    fila = await _fila(org_id, db_session)
    config = json.loads(json.dumps(fila.config or {}))
    config[CLAVE] = poner(leer(config), lunes, str(tema or ""), str(nota or ""), por, datetime.now().isoformat())
    fila.config = config
    fila.update_date = str(datetime.now())
    db_session.add(fila)
    await db_session.commit()
    return para_la_sala(leer(config), hoy_nl())
