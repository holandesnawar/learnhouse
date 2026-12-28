"""
La rúbrica de las tareas semanales y los 12 estándares A1 (21/12/2026).

Decidido con el usuario (documento «Estándares A1, rúbrica y diploma»): cada
tarea semanal es una tarea seria con cinco partes (situación, lo que tiene que
incluir, formato, frases útiles y los estándares que trabaja) y se corrige con
una rúbrica de 4 criterios de 0 a 3 (nota sobre 12). La nota cuenta como
prueba de los estándares de esa tarea; de ahí saldrá la tabla de cada alumno y
el Diploma Nawar A1 (siguientes pasos).

Todo esto va APARTE de lo que ya había, para no romper nada:
- `tarea_semana.rubrica` (JSON): las cinco partes de la tarea. Vacío = una
  tarea de antes, con su enunciado de siempre.
- `tarea_entrega.rubrica` (JSON): los 4 criterios puntuados. Vacío = una
  corrección de antes, sin rúbrica.
- El enunciado, la entrega y la corrección de siempre no cambian.

**Interruptor** (org_config `rubrica` = {activo, desde}), APAGADO de serie:
- Apagado: la preparan y corrigen solo los administradores, y como alumno la
  ven solo ellos y la lista de pruebas de Novedades (`la_ve_como_alumno`,
  28/12/2026: «que me la enseñe solo a mí y a mi cuenta de test»). Una tarea
  escrita solo con la rúbrica (`es_de_rubrica`) NO existe para nadie más:
  profes y alumnos ven esa semana sin tarea. Las tareas de antes, con su
  enunciado escrito a mano, siguen igual para todos.
- Encendido: todo el equipo prepara y corrige con la rúbrica, y el alumno ve
  la tarea con sus cinco partes, «Así se corrige» y su nota.
Se enciende en Panel → Alumnos → Tareas (`pagina.py`), pensado para el 1 de enero.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any, Optional

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.organization_config import OrganizationConfig

CLAVE = "rubrica"

ESTANDARES: list[dict] = [
    {"n": 1, "habilidad": "Escuchar", "texto": "Entender preguntas personales y presentaciones"},
    {"n": 2, "habilidad": "Escuchar", "texto": "Entender números, horas, fechas y precios"},
    {"n": 3, "habilidad": "Leer", "texto": "Entender avisos y mensajes cortos"},
    {"n": 4, "habilidad": "Leer", "texto": "Encontrar un dato concreto en un texto"},
    {"n": 5, "habilidad": "Escribir", "texto": "Escribir un mensaje corto personal"},
    {"n": 6, "habilidad": "Escribir", "texto": "Rellenar un formulario con sus datos"},
    {"n": 7, "habilidad": "Hablar", "texto": "Presentarse y hablar de su familia y su trabajo"},
    {"n": 8, "habilidad": "Hablar", "texto": "Contar su día y su rutina"},
    {"n": 9, "habilidad": "Conversar", "texto": "Preguntar y responder en el día a día"},
    {"n": 10, "habilidad": "Conversar", "texto": "Pedir una cita o quedar"},
    {"n": 11, "habilidad": "Base", "texto": "Usar la gramática del A1"},
    {"n": 12, "habilidad": "Base", "texto": "Pronunciar de forma que se entienda"},
]
NUMEROS = {e["n"] for e in ESTANDARES}

CRITERIOS: list[dict] = [
    {
        "id": "tarea",
        "nombre": "Tarea",
        "niveles": [
            "No responde a lo que se pide",
            "Responde a una parte",
            "Cubre todo lo que se pide",
            "Lo cubre y añade detalles propios",
        ],
    },
    {
        "id": "vocabulario",
        "nombre": "Vocabulario",
        "niveles": [
            "Casi todo en español o inglés",
            "Palabras sueltas, con huecos",
            "Usa bien el vocabulario del módulo",
            "Variado, más allá del módulo",
        ],
    },
    {
        "id": "gramatica",
        "nombre": "Gramática",
        "niveles": [
            "No se entiende la frase",
            "Errores que dificultan entender",
            "Frases simples correctas; algún error que no impide entender",
            "Casi sin errores; une frases (en, maar, want)",
        ],
    },
    {
        "id": "comunicacion",
        "nombre": "Comunicación",
        "niveles": [
            "No se entiende",
            "Se entiende con esfuerzo",
            "Se entiende sin esfuerzo",
            "Natural para el nivel",
        ],
        # En una tarea oral es pronunciación y fluidez; en una escrita,
        # ortografía y orden del texto.
    },
]
IDS_CRITERIOS = [c["id"] for c in CRITERIOS]

NIVELES = ["No lo logra", "En camino", "Logrado", "Por encima"]

TIPOS = {
    "escrita": "Escrita",
    "oral": "Oral",
    "interaccion": "Interacción",
}

MAX_INCLUIR = 8
MAX_FRASES = 8
MAX_ESTANDARES = 4


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat()


def _json(texto: Any) -> dict:
    if isinstance(texto, dict):
        return texto
    try:
        valor = json.loads(texto or "{}")
    except (TypeError, ValueError):
        return {}
    return valor if isinstance(valor, dict) else {}


def _lineas(valor: Any, tope: int, largo: int) -> list[str]:
    if isinstance(valor, str):
        valor = valor.splitlines()
    if not isinstance(valor, list):
        return []
    salida: list[str] = []
    for x in valor:
        t = str(x or "").strip().lstrip("-•·").strip()
        if t:
            salida.append(t[:largo])
        if len(salida) >= tope:
            break
    return salida


# ── La tarea (sus cinco partes) ─────────────────────────────────────────────


def limpiar_tarea(datos: Any) -> dict:
    """Las cinco partes de una tarea, limpias. Una tarea sin situación ni
    puntos a incluir se queda vacía (= tarea de antes). Pura."""
    d = datos if isinstance(datos, dict) else {}
    tipo = str(d.get("tipo") or "").strip().lower()
    if tipo not in TIPOS:
        tipo = "escrita"
    est: list[int] = []
    for x in d.get("estandares") or []:
        try:
            n = int(x)
        except (TypeError, ValueError):
            continue
        if n in NUMEROS and n not in est:
            est.append(n)
    est = sorted(est)[:MAX_ESTANDARES]
    tarea = {
        "tipo": tipo,
        "estandares": est,
        "situacion": str(d.get("situacion") or "").strip()[:600],
        "incluir": _lineas(d.get("incluir"), MAX_INCLUIR, 240),
        "formato": str(d.get("formato") or "").strip()[:120],
        "frases": _lineas(d.get("frases"), MAX_FRASES, 160),
    }
    if not tarea["situacion"] and not tarea["incluir"]:
        return {}
    # De qué tarea del banco salió (página «Tareas», 24/12/2026).
    clave = str(d.get("clave") or "").strip()[:40]
    if clave:
        tarea["clave"] = clave
    return tarea


def texto_de(tarea: dict) -> str:
    """El enunciado de siempre escrito a partir de las cinco partes, para una
    semana que no tenía: así las pantallas de antes (y quien aún no ve la
    rúbrica) siguen enseñando la tarea. Pura."""
    if not tarea:
        return ""
    partes = [tarea.get("situacion") or ""]
    if tarea.get("incluir"):
        partes.append("Tiene que incluir:\n" + "\n".join(f"- {x}" for x in tarea["incluir"]))
    if tarea.get("formato"):
        partes.append(f"Formato: {tarea['formato']}")
    if tarea.get("frases"):
        partes.append("Frases útiles: " + " · ".join(tarea["frases"]))
    return "\n\n".join(p for p in partes if p).strip()[:4000]


def leer_tarea(texto: Any) -> dict:
    d = _json(texto)
    return limpiar_tarea(d) if d else {}


# ── La corrección (4 criterios) ──────────────────────────────────────────────


def nivel_de(puntos: dict) -> Optional[int]:
    """De la nota sobre 12 al nivel que cuenta para los estándares: 10-12 → 3,
    7-9 → 2, 4-6 → 1, 0-3 → 0. Un 0 en «Tarea» deja como mucho 1 (no se logra
    un estándar sin hacer lo que se pide). Sin los 4 criterios, None. Pura."""
    valores = [puntos.get(c) for c in IDS_CRITERIOS]
    if any(not isinstance(v, int) for v in valores):
        return None
    total = sum(valores)  # type: ignore[arg-type]
    nivel = 3 if total >= 10 else 2 if total >= 7 else 1 if total >= 4 else 0
    if puntos.get("tarea") == 0:
        nivel = min(nivel, 1)
    return nivel


def limpiar_puntos(datos: Any) -> dict:
    """Los 4 criterios (0-3 cada uno). Un criterio que falta se queda sin
    puntuar. Pura."""
    d = datos if isinstance(datos, dict) else {}
    puntos: dict[str, Any] = {}
    for c in IDS_CRITERIOS:
        v = d.get(c)
        try:
            v = int(v)
        except (TypeError, ValueError):
            continue
        if 0 <= v <= 3:
            puntos[c] = v
    return puntos


def leer_puntos(texto: Any) -> dict:
    """Lo guardado en `tarea_entrega.rubrica`, con su total y su nivel. Vacío
    si no se corrigió con rúbrica. Pura."""
    d = _json(texto)
    puntos = limpiar_puntos(d)
    if not puntos:
        return {}
    completo = len(puntos) == len(IDS_CRITERIOS)
    salida = {
        **puntos,
        "total": sum(puntos.values()) if completo else None,
        "nivel": nivel_de(puntos),
        "estandares": [n for n in (d.get("estandares") or []) if n in NUMEROS],
        "por": str(d.get("por") or ""),
        "at": str(d.get("at") or ""),
    }
    return salida


def guardar_puntos(datos: Any, estandares: list[int], autor: str) -> str:
    """JSON para `tarea_entrega.rubrica`. Guarda también qué estándares
    trabajaba la tarea en ese momento: si luego se cambian, la prueba no se
    mueve. Pura."""
    puntos = limpiar_puntos(datos)
    if not puntos:
        return ""
    return json.dumps(
        {**puntos, "estandares": [n for n in estandares if n in NUMEROS], "por": (autor or "")[:120], "at": _ahora()},
        ensure_ascii=False,
    )


# ── El interruptor ───────────────────────────────────────────────────────────


def leer_config(config: Any) -> dict:
    valor = (config or {}).get(CLAVE) if isinstance(config, dict) else None
    valor = valor if isinstance(valor, dict) else {}
    return {"activo": bool(valor.get("activo")), "desde": str(valor.get("desde") or ""), "at": str(valor.get("at") or ""), "clase": str(valor.get("clase") or "")}


def puede_ver(cfg: dict, equipo: bool, admin: bool) -> dict:
    """Qué ve cada uno. Apagado: solo los administradores (preparar y
    corregir). Encendido: el equipo prepara y corrige; el alumno ve. Pura."""
    activo = bool(cfg.get("activo"))
    return {
        "preparar": admin or (activo and equipo),
        "alumno": activo,
    }


def es_de_rubrica(semana: Any) -> bool:
    """¿La tarea de esa semana salió solo de la rúbrica? Su enunciado lo escribió
    la escuela con las cinco partes. Con la rúbrica apagada es una prueba: los
    alumnos de verdad no la ven. Pura."""
    tarea = leer_tarea(getattr(semana, "rubrica", ""))
    return bool(tarea) and (getattr(semana, "enunciado", "") or "").strip() == texto_de(tarea)


async def encendida(org_id: int, db_session: AsyncSession) -> bool:
    return (await config(org_id, db_session))["activo"]


async def la_ve_como_alumno(user_id: int, org_id: int, db_session: AsyncSession) -> bool:
    """Encendida, todos; apagada, los administradores y la lista de pruebas."""
    if await encendida(org_id, db_session):
        return True
    from src.services.novedades.novedades import en_pruebas

    return await en_pruebas(user_id, org_id, db_session)


async def _fila(org_id: int, db_session: AsyncSession) -> Optional[OrganizationConfig]:
    return (
        await db_session.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))
    ).scalars().first()


async def config(org_id: int, db_session: AsyncSession) -> dict:
    fila = await _fila(org_id, db_session)
    return leer_config(fila.config if fila else {})


async def poner_activo(org_id: int, activo: bool, desde: str, db_session: AsyncSession) -> dict:
    fila = await _fila(org_id, db_session)
    if fila is None:
        return leer_config({})
    cfg = json.loads(json.dumps(fila.config or {}))
    cfg[CLAVE] = {**(cfg.get(CLAVE) or {}), "activo": bool(activo), "desde": (desde or "")[:10], "at": _ahora()}
    fila.config = cfg
    fila.update_date = str(datetime.now())
    db_session.add(fila)
    await db_session.commit()
    return leer_config(cfg)


async def poner_clase(org_id: int, course_uuid: str, db_session: AsyncSession) -> None:
    """De qué clase en directo cuelgan las tareas semanales (pagina.py)."""
    fila = await _fila(org_id, db_session)
    if fila is None:
        return
    cfg = json.loads(json.dumps(fila.config or {}))
    cfg[CLAVE] = {**(cfg.get(CLAVE) or {}), "clase": course_uuid[:80]}
    fila.config = cfg
    fila.update_date = str(datetime.now())
    db_session.add(fila)
    await db_session.commit()


def catalogo() -> dict:
    """Lo que necesita la pantalla para pintar la rúbrica y los estándares."""
    return {"estandares": ESTANDARES, "criterios": CRITERIOS, "niveles": NIVELES, "tipos": TIPOS}
