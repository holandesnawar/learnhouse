"""Seguimiento: cómo va cada alumno, su próximo paso, sus tutorías y su historia (28/12/2026)."""

import asyncio
from datetime import date, timedelta

import pytest
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine
from sqlmodel import SQLModel, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.seguimiento_contacto import SeguimientoContacto
from src.db.seguimiento_paso import SeguimientoPaso
from src.db.user_organizations import UserOrganization
from src.services.equipo import pasos as P

HOY = date(2026, 12, 28)


def senales(**kw):
    return {
        "alta": "2026-11-01", "ultima_entrada": "2026-12-27", "camino": "en-curso", "semana": 8, "dias_sin_avanzar": 2,
        "directo_14d": {"posibles": 3, "fue": 2}, **kw,
    }


def test_como_va_solo():
    va = lambda **kw: P.como_va(senales(**kw), [], HOY)  # noqa: E731
    assert va() == {"estado": "bien", "por_que": "Al día"}
    assert va(ultima_entrada="2026-12-17") == {"estado": "atencion", "por_que": "11 días sin entrar"}
    assert va(directo_14d={"posibles": 3, "fue": 0}) == {"estado": "regular", "por_que": "No viene a las clases"}
    # Dos cosas a medias ya es para mirarlo.
    r = va(directo_14d={"posibles": 3, "fue": 0}, tareas_seguidas_sin=2)
    assert r["estado"] == "atencion" and r["por_que"] == "No viene a las clases · 2 tareas sin entregar"
    assert va(alta="2026-12-25")["por_que"] == "Entró hace 3 días" and va(alta="2026-12-25")["estado"] == "nuevo"
    assert va(pausa="activa", ultima_entrada="2026-11-01")["estado"] == "pausa"
    assert va(camino="terminado")["estado"] == "terminado"
    assert va(modulo_nuevo="el módulo 2")["por_que"] == "Ha superado un módulo"
    # Deber un pago no dice nada de cómo va, y el monitor no lo ve.
    assert va(debe_pago=True)["estado"] == "bien"


def test_lo_que_marca_una_persona_esta_semana_manda():
    notas = [{"estado": "bien", "por": "Miguel Ruiz"}, {"estado": "regular", "por": "Rida Nawar"}, {"estado": "", "por": "Otro"}]
    assert P.como_va(senales(ultima_entrada="2026-12-01"), notas, HOY) == {"estado": "regular", "por_que": "Lo dice Rida"}


def test_sugerido():
    assert P.sugerido({"estado": "hoy", "motivo": "sin-entrar", "canal": "llamada", "por_que": "Lleva…"})["que"] == "Llamarle"
    assert P.sugerido({"estado": "hoy", "motivo": "pago", "canal": "whatsapp"}) is None
    assert P.sugerido({"estado": "esperando"}) is None


def test_barrita_e_historia():
    assert P.hechas_en({"hechas": 3, "directo": {"fue": 1}, "tareas": [{"estado": "corregida"}, {"estado": "pendiente"}]}) == 5
    contactos = [
        {"at": "2026-12-21T10:00", "dia": "2026-12-21", "canal": "whatsapp", "resultado": "enviado", "nota": "", "motivo": "sin-entrar", "por": "Miguel"},
        {"at": "2026-12-22T10:00", "dia": "2026-12-22", "canal": "llamada", "resultado": "hablado", "nota": "", "motivo": "volver", "por": "Miguel"},
        {"at": "2026-12-23T10:00", "dia": "2026-12-23", "canal": "", "resultado": "pospuesto", "nota": "", "motivo": "volver", "por": "Miguel"},
    ]
    paso = {"tipo": "tutoria", "numero": 1, "que": "Reunión de bienvenida", "resultado": "hablado", "nota": "Quiere hablar en su trabajo", "hecho_at": "2026-12-22T10:00", "hecho_dia": "2026-12-22", "hecho_por": "Miguel"}
    nota = {"como_va": "Bien", "necesita": "Hablar más", "preocupa": "", "cambiado_at": "2026-12-24T10:00", "semana": "2026-12-21", "por": "Rida", "estado": "bien"}
    h = P.historia(contactos, [nota], [paso, {**paso, "hecho_at": ""}])
    assert [x["titulo"] for x in h] == ["Nota", "Reunión de bienvenida", "WhatsApp"]
    assert h[0]["texto"] == "Bien\nNecesita: Hablar más" and h[1]["tutoria"] == 1 and h[2]["texto"] == "No entra"


def test_poner_cerrar_y_deshacer(monkeypatch):
    async def gente(org_id, db):
        return [{"id": 9, "nombre": "Miguel", "rol": "Monitor", "avatar": ""}, {"id": 5, "nombre": "Paul", "rol": "Profe", "avatar": ""}]

    monkeypatch.setattr("src.services.equipo.equipo.miembros", gente)
    from src.services.panel.tandas import hoy_nl

    hoy = hoy_nl()
    ayer = (date.fromisoformat(hoy) - timedelta(days=1)).isoformat()

    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        tablas = [SeguimientoPaso.__table__, SeguimientoContacto.__table__, UserOrganization.__table__]
        async with engine.begin() as conn:
            await conn.run_sync(lambda c: SQLModel.metadata.create_all(c, tables=tablas))
        async with async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)() as db:
            db.add(UserOrganization(user_id=7, org_id=1, role_id=4, creation_date="", update_date=""))
            await db.commit()
            crear = lambda **d: P.crear(1, 7, {"quien_id": 9, "dia": hoy, **d}, "Rida", 1, db)  # noqa: E731
            for mal in ({"que": "Llamarle", "dia": ayer}, {"que": ""}, {"que": "Llamarle", "quien_id": 77}):
                with pytest.raises(P.PasoError):
                    await crear(**mal)
            with pytest.raises(P.PasoError):
                await P.crear(1, 8, {"que": "x", "quien_id": 9, "dia": hoy}, "Rida", 1, db)

            p = await crear(que="Llamarle", motivo="sin-entrar")
            assert p["quien"] == "Miguel" and not p["vencido"]
            # Otro profe no cierra el paso de Miguel; Miguel, sí.
            with pytest.raises(P.PasoError):
                await P.hacer(1, p["id"], {"resultado": "hablado"}, "Paul", 5, False, db)
            await P.hacer(1, p["id"], {"resultado": "no-contesta"}, "Miguel", 9, False, db)
            c = (await db.execute(select(SeguimientoContacto))).scalars().all()
            assert [(x.motivo, x.canal, x.resultado) for x in c] == [("sin-entrar", "llamada", "no-contesta")]
            await P.deshacer(1, p["id"], db)
            assert not (await db.execute(select(SeguimientoContacto))).scalars().all()

            # Las tutorías van solas del 1 al 3, de una en una.
            for n in (1, 2, 3):
                t = await crear(tipo="tutoria", hora="18:00")
                assert (t["numero"], t["que"], t["hora"]) == (n, P.TUTORIAS[n], "18:00")
                with pytest.raises(P.PasoError):
                    await crear(tipo="tutoria")
                await P.cambiar(1, t["id"], {"quien_id": 5, "hora": "25:00"}, db)
                assert (await P.hacer(1, t["id"], {"nota": "Bien"}, "Miguel", 9, True, db))["hecho_dia"] == hoy
            with pytest.raises(P.PasoError):
                await crear(tipo="tutoria")
            c = (await db.execute(select(SeguimientoContacto))).scalars().all()
            assert [x.motivo for x in c] == ["bienvenida", "check-in", "check-in"]
        await engine.dispose()

    asyncio.run(prueba())
