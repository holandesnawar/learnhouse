"""Consultas como ticket (14/12/2026): la conversación de las públicas y los
tiempos de todas juntas."""

import pytest

from src.services.consultas import hilo as H
from src.services.soporte import soporte as S


def test_resumen_y_autor():
    assert H.resumen([]) == {"n": 0, "espera_equipo": False, "ultimo_at": ""}
    r = H.resumen([{"equipo": True, "at": "1"}, {"equipo": False, "at": "2"}])
    assert r == {"n": 2, "espera_equipo": True, "ultimo_at": "2"}
    assert H.es_autor({"author_email": " Ana@X.com "}, "ana@x.com")
    assert not H.es_autor({"author_email": ""}, "")
    assert not H.es_autor(None, "ana@x.com")


def test_publicas_cuentan_en_los_tiempos():
    publicas = [
        {"id": "a", "resolved": True, "created_at": "2026-12-14T09:00:00+00:00", "resolved_at": "2026-12-14T10:00:00+00:00"},
        {"id": "b", "resolved": False, "created_at": "2026-12-14T09:00:00+00:00", "resolved_at": None},
        # Respondida, pero la alumna ha vuelto a escribir: abierta otra vez.
        {"id": "c", "resolved": True, "created_at": "2026-12-14T09:00:00+00:00", "resolved_at": "2026-12-14T11:00:00+00:00"},
    ]
    planas = S.planas_de_publicas(publicas, {"c": {"espera_equipo": True}})
    assert [p["estado"] for p in planas] == ["resuelta", "abierta", "abierta"]
    assert planas[0]["primera_respuesta_at"] and not planas[1]["primera_respuesta_at"]
    assert planas[2]["primera_respuesta_at"] and not planas[2]["resuelta_at"]


def test_categorias_de_consulta_son_tipos():
    for c in ("gramatica", "comunidad", "recursos", "tecnico", "metodo", "acceso"):
        assert c in S.TIPOS


@pytest.mark.asyncio
async def test_conversacion(monkeypatch):
    from sqlalchemy.ext.asyncio import create_async_engine
    from sqlmodel import SQLModel
    from sqlmodel.ext.asyncio.session import AsyncSession

    avisos = []
    monkeypatch.setattr(H, "_avisar_al_equipo", lambda c, m: avisos.append("equipo"))
    monkeypatch.setattr(H, "_avisar_al_alumno", lambda c, m: avisos.append("alumno"))
    motor = create_async_engine("sqlite+aiosqlite://")
    async with motor.begin() as c:
        await c.run_sync(SQLModel.metadata.create_all, tables=[H.ConsultaMensaje.__table__])

    class U:
        def __init__(self, i, n):
            self.id, self.first_name, self.last_name, self.email, self.username = i, n, "", f"{n.lower()}@x.com", n

    consulta = {"id": "q1", "title": "¿de o het?", "author_email": "ana@x.com", "author_name": "Ana"}
    async with AsyncSession(motor, expire_on_commit=False) as db:
        # Otra alumna no puede escribir en una consulta que no es suya.
        with pytest.raises(Exception):
            await H.escribir(1, "q1", U(6, "Eva"), False, "yo también", db, consulta=consulta)
        await H.escribir(1, "q1", U(5, "Ana"), False, "¿Y con plural?", db, consulta=consulta)
        assert avisos[-1] == "equipo"
        assert (await H.resumenes(1, db))["q1"]["espera_equipo"] is True
        await H.escribir(1, "q1", U(1, "Rida"), True, "Siempre de", db, consulta=consulta)
        assert avisos[-1] == "alumno"
        mensajes = await H.hilo(1, "q1", db)
        assert [m["equipo"] for m in mensajes] == [False, True]
        assert (await H.resumenes(1, db))["q1"]["espera_equipo"] is False
        with pytest.raises(Exception):
            await H.escribir(1, "q1", U(1, "Rida"), True, "   ", db, consulta=consulta)


def test_auditor_sin_conversatieles():
    from src.services.equipo.auditores import ocultas_al_auditor

    en_directo = {"course_rood", "course_blauw", "course_master", "course_spreek"}
    assert ocultas_al_auditor({}, en_directo, {"course_master", "course_spreek"}) == {"course_rood", "course_blauw"}
