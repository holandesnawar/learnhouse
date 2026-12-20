"""Ejercicios que estaban mal hechos por NUESTRA culpa: no cuentan como fallo.

Cuando un ejercicio estaba mal planteado (p. ej. hablaba de «ese sonido» sin
decir cuál; lo vio una alumna el 19/12/2026) y se arregla, a quien ya lo
contestó mal se le quita ese fallo de su progreso: sale de sus «fallaste en…»
y se le cuenta como acierto (`score + 1`, nunca más que `total`).

Cómo funciona: el intento de cada sección (`exercise_attempt`) guarda los
ENUNCIADOS que falló (`failed_labels`). En `ANULADOS` va el enunciado VIEJO de
cada ejercicio anulado. Al arrancar la escuela (`limpiar_si_toca`) se buscan
los intentos que lo llevan y se limpian. Es idempotente: una vez quitado, no
se vuelve a encontrar, así que no hace falta marca.

Para anular otro: añadir aquí su enunciado tal como estaba ANTES de cambiarlo.
"""

from __future__ import annotations

import logging

from sqlalchemy import String, cast, or_
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.exercise_attempts import ExerciseAttempt

logger = logging.getLogger(__name__)

# Enunciado viejo → por qué se anuló.
ANULADOS: dict[str, str] = {
    # Módulo 4, lección 6 (m4l6e-10 y m4l6e-13): no decían de qué sonido hablaban.
    "Casi todas las palabras que EMPIEZAN con ese sonido se escriben con -g.": "m4l6e-10",
    "Un SUSTANTIVO que acaba en ese sonido + T se escribe con…": "m4l6e-13",
}

# Trozos sin acentos ni signos raros, para buscar en el JSON con LIKE
# (el JSON puede escribir «…» como \u2026).
_TROZOS = ["EMPIEZAN con ese sonido", "acaba en ese sonido + T"]


def limpiar(failed_labels: list | None, score: int, total: int) -> tuple[list, int, int]:
    """Quita los enunciados anulados. Devuelve (fallos, nota, cuántos quitó)."""
    fallos = list(failed_labels or [])
    quedan = [f for f in fallos if f not in ANULADOS]
    quitados = len(fallos) - len(quedan)
    nota = min(total, (score or 0) + quitados) if total else score or 0
    return quedan, nota, quitados


async def limpiar_si_toca(db: AsyncSession) -> int:
    """Limpia los intentos con ejercicios anulados. Devuelve cuántos tocó."""
    filas = (
        await db.execute(
            select(ExerciseAttempt).where(
                or_(*[cast(ExerciseAttempt.failed_labels, String).like(f"%{t}%") for t in _TROZOS])
            )
        )
    ).scalars().all()
    tocados = 0
    for fila in filas:
        quedan, nota, quitados = limpiar(fila.failed_labels, fila.score, fila.total)
        if not quitados:
            continue
        fila.failed_labels = quedan
        fila.score = nota
        db.add(fila)
        tocados += 1
    if tocados:
        await db.commit()
    logger.warning("Ejercicios anulados: %s intentos limpiados", tocados)
    return tocados
