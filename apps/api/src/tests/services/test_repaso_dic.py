"""Lo arreglado en el repaso del 25/12/2026: contar a todos, buscar como una
persona y no dar por faltados a todos cuando la clase no se dio."""

from datetime import datetime, timezone
from pathlib import Path

import pytest

from src.services.automations.builtin import BUILTIN_FLOWS
from src.services.contactos.contactos import coincide, contar_leads
from src.services.search.normalization import busca_persona
from src.services.tareas.tareas import no_se_dio

AHORA = datetime(2026, 12, 25, 12, 0, tzinfo=timezone.utc)


def _f(primero, plaza="", fuera=False):
    return {"primer_contacto": {"when": primero}, "matricula_at": plaza, "fuera_de_metricas": fuera}


def test_contar_leads_sin_las_pruebas():
    fichas = [
        _f("2026-12-24T10:00:00+00:00", "2026-12-24T10:00:00+00:00"),
        _f("2026-12-01T10:00:00+00:00", "2026-12-23T10:00:00+00:00"),
        _f("2026-10-01T10:00:00+00:00"),
        _f("2026-12-24T10:00:00+00:00", fuera=True),
        _f(""),
    ]
    assert contar_leads(fichas, AHORA) == {"leads_7d": 1, "leads_30d": 2, "matriculas_7d": 2, "matriculas_30d": 2}
    # Más de 500: se cuentan todos.
    assert contar_leads([_f("2026-12-24T10:00:00+00:00")] * 900, AHORA)["leads_30d"] == 900


def test_coincide_como_en_la_web():
    assert coincide("lucia", "Lucía Prieto")
    assert coincide("ruiz oscar", "Óscar Ruiz", "a@b.com")
    assert coincide("06 1234 5678", "Ana", "+31612345678")
    assert not coincide("lucia gil", "Lucía Prieto")
    assert not coincide("9 9", "Ana", "+31612345678")


def test_no_se_dio():
    assert no_se_dio(set(), [])
    assert no_se_dio(None, [{"segundos": 30}])
    assert not no_se_dio({"4"}, [])
    # El profe estuvo y no vino nadie: la clase se dio.
    assert not no_se_dio(set(), [{"segundos": 1800}])


def test_el_mapa_de_automatizaciones_apunta_a_archivos_que_existen():
    raiz = Path(__file__).resolve().parents[2]
    for flujo in BUILTIN_FLOWS:
        assert flujo["steps"]
        for paso in flujo["steps"]:
            assert (raiz / paso["where"].split(" · ")[0]).exists(), paso["where"]


@pytest.mark.asyncio
async def test_buscar_usuarios_por_nombre_y_apellido(db):
    from sqlmodel import select

    from src.db.users import User

    for i, (n, a, c) in enumerate([("Lucía", "Prieto", "lp@x.com"), ("Óscar", "Ruiz Gil", "o_r@x.com")]):
        db.add(User(username=f"u{i}", first_name=n, last_name=a, email=c, password="x", user_uuid=f"user_{i}", creation_date="", update_date=""))
    await db.commit()

    async def hallar(q):
        return [u.first_name for u in (await db.execute(select(User).where(*busca_persona(q)))).scalars().all() if u.username in ("u0", "u1")]

    assert await hallar("lucia prieto") == ["Lucía"]
    assert await hallar("GIL oscar") == ["Óscar"]
    assert await hallar("o_r@") == ["Óscar"]  # el guion bajo no es un comodín
    assert await hallar("lucia ruiz") == []
    assert len(await hallar("")) == 2
