"""
Progreso y camino de 16 semanas de los alumnos, PARA EL MONITOR (09/12/2026).

Pedido del usuario: «necesito que Miguel pueda ver las fichas de alumnos…
una página de alumnos con seguimiento, progreso y camino de 16 semanas; es
importante que no tenga ningún botón de avisar alumnos, dinero, fichas
complejas, número de teléfono… nada que haga una acción con peso en la
escuela, para que no se le escape nada».

Por eso NO se le abre el panel del administrador (`/dash`): ahí cada sección
nueva nacería visible para él. Sus páginas viven en la sala de profesores →
«Alumnos», y el servidor le da SOLO lo que puede ver:

- Las mismas cuentas que Progreso y Camino (rol de alumno, sin pruebas ni
  Testers), calculadas por las mismas funciones (`listar_alumnos`, `camino`).
- Se copia campo a campo lo que sí puede ver (lista blanca, `progreso_para`
  y `camino_para`, puras con test): nada de correo, teléfono, recordatorios,
  resumen semanal, dinero ni el motivo de una pausa. Un campo que se añada
  mañana a Progreso NO le llega hasta que se ponga aquí a propósito.
- Solo lectura: no hay ninguna ruta suya que cambie nada de un alumno.
"""

from __future__ import annotations

from typing import Any, Optional

from sqlmodel.ext.asyncio.session import AsyncSession

#: Lo que el monitor ve de cada fila de Progreso.
_PROGRESO = (
    "user_id", "nombre", "alta", "ultima_entrada", "donde", "siguiente",
    "hechas", "total", "pct", "modulos", "dias_que_entro", "entradas_7d", "racha",
    "estado", "bienvenida", "lecturas", "por_avance", "aperturas",
)
#: Lo que el monitor ve de cada fila del camino.
_CAMINO = (
    "user_id", "nombre", "grupos", "entro", "semana", "termina", "estado",
    "dias_quedan", "clases_directo", "clases_por_curso",
)


def _pausa(p: Optional[dict]) -> Optional[dict]:
    """La pausa de la formación, sin el motivo ni quién la puso."""
    if not isinstance(p, dict):
        return None
    return {k: p.get(k) for k in ("desde", "hasta", "dias", "estado")}


def _plan(p: Optional[dict]) -> Optional[dict]:
    """Su plan de estudio (para qué quiere el neerlandés, qué días y lo que
    contó al empezar). No lleva nada de contacto ni de dinero."""
    if not isinstance(p, dict):
        return None
    conocerte = p.get("conocerte") if isinstance(p.get("conocerte"), dict) else {}
    return {
        "objetivo": p.get("objetivo") or "",
        "texto": p.get("texto") or "",
        "dias": p.get("dias") or "",
        "hora": p.get("hora") or "",
        "minutos": p.get("minutos") or 0,
        "conocerte": {k: v for k, v in conocerte.items() if k in ("de_donde", "vive_en", "problema", "en_4_meses")},
    }


def progreso_para(fila: dict, grupos: Optional[list] = None, avatar: str = "") -> dict:
    """Una fila de Progreso, con solo lo que ve el monitor. Pura. `avatar`: la
    ruta de su foto ya lista para el navegador (la de Seguimiento)."""
    out: dict[str, Any] = {k: fila.get(k) for k in _PROGRESO if k in fila}
    sa = fila.get("sin_avanzar") if isinstance(fila.get("sin_avanzar"), dict) else {}
    out["sin_avanzar"] = {k: sa.get(k) for k in ("atascado", "dias", "desde", "sin_empezar", "en_pausa") if k in sa}
    out["pausa"] = _pausa(fila.get("pausa"))
    out["plan"] = _plan(fila.get("plan"))
    out["grupos"] = sorted(g for g in (grupos or []) if g)
    out["avatar"] = avatar or ""
    return out


def camino_para(fila: dict) -> dict:
    """Una fila del camino de 16 semanas, con solo lo que ve el monitor. Pura."""
    out: dict[str, Any] = {k: fila.get(k) for k in _CAMINO if k in fila}
    out["pausa"] = _pausa(fila.get("pausa"))
    return out


async def progreso(org_id: int, db_session: AsyncSession) -> dict:
    from src.services.equipo.seguimiento_alumnos import _alumnos
    from src.services.panel.alumnos import listar_alumnos

    datos = await listar_alumnos(org_id, db_session)
    de = {a["user_id"]: a for a in await _alumnos(org_id, db_session)}
    return {
        "alumnos": [
            progreso_para(a, (de.get(a.get("user_id")) or {}).get("grupos"), (de.get(a.get("user_id")) or {}).get("avatar") or "")
            for a in datos.get("alumnos") or []
        ],
        "total_clases": datos.get("total_clases") or 0,
    }


async def camino(org_id: int, db_session: AsyncSession) -> dict:
    from src.services.panel.camino import camino as camino_de_todos

    datos = await camino_de_todos(org_id, db_session)
    return {
        "semanas": datos.get("semanas"),
        "hoy": datos.get("hoy"),
        "alumnos": [camino_para(a) for a in datos.get("alumnos") or []],
        "minimo_min": datos.get("minimo_min"),
        "aviso": datos.get("aviso") or "",
    }
