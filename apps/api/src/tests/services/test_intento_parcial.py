"""Repetir una práctica ya terminada y dejarla a medias no borra la nota (22/12/2026)."""

import asyncio
from types import SimpleNamespace

from sqlalchemy.ext.asyncio import create_async_engine
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.exercise_attempts import ExerciseAttempt, ExerciseAttemptCreate
from src.services.exercise_attempts.exercise_attempts import PARCIAL, save_attempt

YO = SimpleNamespace(id=7)


def _guardar(pasos):
    """Guarda un intento detrás de otro y devuelve cómo queda el último."""

    async def go():
        motor = create_async_engine("sqlite+aiosqlite://")
        async with motor.begin() as c:
            await c.run_sync(lambda s: ExerciseAttempt.__table__.create(s, checkfirst=True))
        async with AsyncSession(motor, expire_on_commit=False) as db:
            for score, total, fallos in pasos:
                r = await save_attempt(
                    "les-1-vocabulary",
                    ExerciseAttemptCreate(score=score, total=total, failed_labels=fallos),
                    YO,
                    db,
                )
        await motor.dispose()
        return r["score"], r["total"], r["failed_labels"]

    return asyncio.run(go())


def test_a_medias_no_pisa_una_terminada():
    assert _guardar([(28, 30, ["a", "b"]), (3, 30, ["c", PARCIAL])]) == (28, 30, ["a", "b"])
    assert _guardar([(28, 30, ["a"]), (0, 0, [PARCIAL])]) == (28, 30, ["a"])


def test_sin_nota_no_pisa_una_nota():
    assert _guardar([(28, 30, ["a"]), (0, 0, [])]) == (28, 30, ["a"])


def test_lo_demas_como_siempre():
    # terminarla otra vez cambia la nota, aunque sea peor
    assert _guardar([(28, 30, ["a"]), (25, 30, ["x"])]) == (25, 30, ["x"])
    # a medias → un poco más → terminada
    assert _guardar([(3, 30, [PARCIAL]), (9, 30, ["y", PARCIAL])]) == (9, 30, ["y", PARCIAL])
    assert _guardar([(9, 30, ["y", PARCIAL]), (27, 30, ["y"])]) == (27, 30, ["y"])
    assert _guardar([(9, 30, ["y", PARCIAL]), (0, 0, [])]) == (0, 0, [])
