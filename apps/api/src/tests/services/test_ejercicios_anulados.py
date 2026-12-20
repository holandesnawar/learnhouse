import asyncio

from sqlalchemy.ext.asyncio import create_async_engine
from sqlmodel import SQLModel
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.exercise_attempts import ExerciseAttempt
from src.services.exercise_attempts.anulados import limpiar, limpiar_si_toca

VIEJO = "Casi todas las palabras que EMPIEZAN con ese sonido se escriben con -g."
NUEVO = (
    'Piensa en el sonido raspado de la g, el de "goed" o "lachen". Casi todas las palabras '
    "que EMPIEZAN con ese sonido se escriben con g, no con ch."
)


def test_limpiar_cuenta_como_acierto():
    assert limpiar([VIEJO, "otra"], 5, 7) == (["otra"], 6, 1)
    assert limpiar([VIEJO], 7, 7) == ([], 7, 1)
    assert limpiar(["otra"], 3, 7) == (["otra"], 3, 0)
    # el enunciado nuevo, ya bien hecho, sí cuenta como fallo
    assert limpiar([NUEVO], 3, 7) == ([NUEVO], 3, 0)


def test_limpia_en_la_base_de_datos():
    async def go():
        motor = create_async_engine("sqlite+aiosqlite://")
        async with motor.begin() as c:
            await c.run_sync(lambda s: ExerciseAttempt.__table__.create(s, checkfirst=True))
        async with AsyncSession(motor) as db:
            db.add(ExerciseAttempt(user_id=1, section_key="a", score=5, total=7,
                                   failed_labels=[VIEJO, "Un SUSTANTIVO que acaba en ese sonido + T se escribe con…"]))
            db.add(ExerciseAttempt(user_id=2, section_key="a", score=6, total=7, failed_labels=[NUEVO]))
            await db.commit()
            assert await limpiar_si_toca(db) == 1
            assert await limpiar_si_toca(db) == 0
            filas = (await db.exec(ExerciseAttempt.__table__.select())).all()
            por = {f.user_id: f for f in filas}
            assert por[1].score == 7 and por[1].failed_labels == []
            assert por[2].failed_labels == [NUEVO]
        await motor.dispose()

    asyncio.run(go())
