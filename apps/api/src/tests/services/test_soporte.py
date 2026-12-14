"""Ayuda y soporte (14/12/2026): horas laborables, plazos y cifras."""

from datetime import datetime, timezone
from zoneinfo import ZoneInfo

import pytest

from src.services.soporte import soporte as S

NL = ZoneInfo("Europe/Amsterdam")


def nl(*a):
    return datetime(*a, tzinfo=NL)


def test_horas_habiles():
    # Del lunes 9:00 al lunes 13:00: 4 h.
    assert S.horas_habiles(nl(2026, 12, 14, 9), nl(2026, 12, 14, 13)) == 4
    # Del viernes 17:00 al lunes 10:00: 1 h el viernes + 1 h el lunes.
    assert S.horas_habiles(nl(2026, 12, 11, 17), nl(2026, 12, 14, 10)) == 2
    # De noche no cuenta.
    assert S.horas_habiles(nl(2026, 12, 14, 20), nl(2026, 12, 15, 8)) == 0
    # Al revés, 0.
    assert S.horas_habiles(nl(2026, 12, 15, 10), nl(2026, 12, 14, 10)) == 0


def test_vence():
    # Viernes 17:00 + 8 h laborables = lunes 16:00.
    assert S.vence(nl(2026, 12, 11, 17)).astimezone(NL) == nl(2026, 12, 14, 16)
    # Sábado: empieza a contar el lunes a las 9 → 17:00.
    assert S.vence(nl(2026, 12, 12, 11)).astimezone(NL) == nl(2026, 12, 14, 17)
    # Con otro compromiso: 2 h, de 10 a 14.
    h = S.horario_de({"soporte": {"horas": 2, "desde": 10, "hasta": 14}})
    assert S.vence(nl(2026, 12, 14, 13), h).astimezone(NL) == nl(2026, 12, 15, 11)


def test_horario_sano():
    assert S.horario_de({}) == S.DE_SERIE
    assert S.horario_de({"soporte": {"horas": 0, "desde": 20, "hasta": 3}}) == {"horas": 1, "desde": 20, "hasta": 21}


def test_metricas():
    ahora = datetime(2026, 12, 18, 12, tzinfo=timezone.utc)
    filas = [
        # Contestada en 1 h laborable, resuelta, 👍.
        {"estado": "resuelta", "created_at": nl(2026, 12, 14, 10).isoformat(), "primera_respuesta_at": nl(2026, 12, 14, 11).isoformat(), "resuelta_at": nl(2026, 12, 14, 12).isoformat(), "valoracion": 1},
        # Contestada en 10 h laborables: fuera de plazo, 👎.
        {"estado": "respondida", "created_at": nl(2026, 12, 14, 9).isoformat(), "primera_respuesta_at": nl(2026, 12, 15, 10).isoformat(), "resuelta_at": "", "valoracion": -1},
        # Abierta desde el lunes: ya vencida.
        {"estado": "abierta", "created_at": nl(2026, 12, 14, 9).isoformat(), "primera_respuesta_at": "", "resuelta_at": "", "valoracion": 0},
    ]
    m = S.metricas(filas, S.DE_SERIE, ahora)
    assert m["total"] == 3 and m["abiertas"] == 1 and m["abiertas_fuera_de_plazo"] == 1
    assert m["contestadas"] == 2 and m["dentro_del_plazo"] == 1 and m["pct_dentro"] == 50
    assert m["primera_mediana_h"] == 5.5
    assert m["valoradas"] == 2 and m["pct_bien"] == 50


@pytest.mark.asyncio
async def test_ciclo_de_una_solicitud(monkeypatch):
    from sqlalchemy.ext.asyncio import create_async_engine
    from sqlmodel import SQLModel
    from sqlmodel.ext.asyncio.session import AsyncSession

    avisos = []
    monkeypatch.setattr(S, "_avisar_al_equipo", lambda fila, texto, nueva: avisos.append(("equipo", nueva)))
    monkeypatch.setattr(S, "_avisar_al_alumno", lambda fila, por, texto: avisos.append(("alumno", por)))

    async def _sin_horario(org_id, db):
        return dict(S.DE_SERIE)

    monkeypatch.setattr(S, "_horario", _sin_horario)
    motor = create_async_engine("sqlite+aiosqlite://")
    async with motor.begin() as c:
        await c.run_sync(SQLModel.metadata.create_all, tables=[S.SoporteSolicitud.__table__])

    class U:
        def __init__(self, i, n):
            self.id, self.first_name, self.last_name, self.email, self.username = i, n, "", f"{n.lower()}@x.com", n

    ana, rida, otra = U(5, "Ana"), U(1, "Rida"), U(6, "Eva")
    async with AsyncSession(motor, expire_on_commit=False) as db:
        with pytest.raises(Exception):
            await S.crear(1, ana, "acceso", "", "", "", "", db)
        s = await S.crear(1, ana, "acceso", "No me carga el vídeo", "Desde ayer", "/course/x", "Safari", db)
        assert s["estado"] == "abierta" and avisos[-1] == ("equipo", True)
        # Otra alumna no la ve ni la puede tocar.
        assert (await S.mias(1, otra.id, db))["solicitudes"] == []
        with pytest.raises(Exception):
            await S.responder_alumno(1, s["id"], otra, "hola", db)
        r = await S.responder_equipo(1, s["id"], rida, "Recarga la página", False, db)
        assert r["estado"] == "respondida" and r["primera_respuesta_at"] and avisos[-1] == ("alumno", "Rida")
        mia = (await S.mias(1, ana.id, db))["solicitudes"][0]
        assert mia["sin_ver"] is True and "email" not in mia
        assert len(await S.avisos_campana(ana.id, 1, False, db)) == 1
        await S.visto(1, s["id"], ana, db)
        assert (await S.mias(1, ana.id, db))["solicitudes"][0]["sin_ver"] is False
        # Contesta: vuelve a «abierta» y la campana del administrador lo dice.
        a = await S.responder_alumno(1, s["id"], ana, "Sigue igual", db)
        assert a["estado"] == "abierta"
        assert [x["kind"] for x in await S.avisos_campana(rida.id, 1, True, db)] == ["soporte"]
        f = await S.responder_equipo(1, s["id"], rida, "Arreglado", True, db)
        assert f["estado"] == "resuelta" and f["resuelta_at"]
        v = await S.valorar(1, s["id"], ana, 1, "rápido", db)
        assert v["valoracion"] == 1
        eq = await S.para_el_equipo(1, db)
        assert eq["metricas"]["resueltas"] == 1 and eq["metricas"]["bien"] == 1
        assert len(eq["solicitudes"][0]["mensajes"]) == 4
        assert await S.avisos_campana(rida.id, 1, True, db) == []
