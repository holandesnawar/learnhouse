"""El reto de la semana (23/12/2026): services/opdracht/opdracht.py."""

from datetime import datetime, timezone

import pytest
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.compiler import compiles
from sqlmodel import select

from src.services.opdracht import opdracht as O
from src.services.opdracht.banco import BANCO


@compiles(JSONB, "sqlite")
def _jsonb_en_sqlite(tipo, compilador, **kw):
    return "JSON"


def test_el_banco_esta_entero():
    assert len(BANCO) == 15 and len({r["clave"] for r in BANCO}) == 15
    for r in BANCO:
        d = O.limpiar_datos(r)
        assert d["duracion"]["facil"] and d["duracion"]["completa"] and d["frases"] and 12 in d["estandares"], d["titulo"]
        assert all(f["es"] for f in d["frases"])
        if d["tipo"] == "conversacion":
            assert d["quien"] and all(t["ejemplo"] and t["es"] for t in d["turnos"])
            # La primera y la última respuesta van en las dos versiones.
            assert d["turnos"][0]["facil"] and d["turnos"][-1]["facil"]
            facil, todo = O.turnos_de(d, "facil"), O.turnos_de(d, "completa")
            assert 2 < len(facil) < len(todo)
            for n, v in (("facil", facil), ("completa", todo)):
                assert d["duracion"][n].startswith(f"{len(v)} "), (d["titulo"], n)
        else:
            assert d["ejemplo"] and len([p for p in d["puntos"] if p["facil"]]) < len(d["puntos"])


def test_un_reto_sin_nada_que_decir_no_se_guarda():
    with pytest.raises(O.RetoError):
        O.limpiar_datos({"titulo": "x", "situacion": "y", "tipo": "solo", "puntos": []})


def test_semanas_y_plazos():
    assert O.lunes_de("2026-12-27") == "2026-12-21" and O.lunes_de("nada") == ""
    assert O.se_puede_entregar("2026-12-21", "2026-12-21") and O.se_puede_entregar("2026-12-21", "2027-01-03")
    assert not O.se_puede_entregar("2026-12-21", "2027-01-04") and not O.se_puede_entregar("2026-12-21", "2026-12-20")
    assert O.seguidas(["2026-12-14", "2026-12-07"], "2026-12-21") == 2
    assert O.seguidas(["2026-12-21", "2026-12-07"], "2026-12-21") == 1
    assert O.orden_para_rellenar([1, 2, 3], [2], 3) == [3, 1, 2] and O.orden_para_rellenar([1, 2], [], 1) == [1]


def test_cuando_avisa():
    def h(d, hora):
        return O.avisa_del_reto(datetime(2026, 12, d, hora - 1, 30, tzinfo=timezone.utc))

    assert h(21, 9) == "nuevo" and h(21, 13) == "" and h(27, 11) == "ultimo" and h(23, 10) == ""


def test_progreso_compara_con_el_anterior():
    p = lambda **k: {"tarea": 2, "vocabulario": 2, "gramatica": 1, "comunicacion": 1, "total": 6, **k}  # noqa: E731
    r = O.progreso_de([
        {"semana_id": 2, "lunes": "2026-12-21", "titulo": "B", "nivel": "facil", "puntos": p(gramatica=2, total=7)},
        {"semana_id": 1, "lunes": "2026-12-14", "titulo": "A", "nivel": "facil", "puntos": p()},
        {"semana_id": 3, "lunes": "2026-12-28", "titulo": "C", "nivel": "facil", "puntos": {}},
    ])
    assert [x["titulo"] for x in r] == ["A", "B"] and r[0]["cambios"] == {} and r[1]["cambios"]["gramatica"] == 1


ADMIN, PROFE, ANA, LUIS = 1, 2, 3, 4


@pytest.fixture
async def db(monkeypatch, tmp_path):
    from sqlalchemy.ext.asyncio import create_async_engine
    from sqlmodel import SQLModel
    from sqlmodel.ext.asyncio.session import AsyncSession

    from src.db.opdracht import Opdracht, OpdrachtEntrega, OpdrachtMensaje, OpdrachtSemana
    from src.db.organization_config import OrganizationConfig
    from src.db.user_organizations import UserOrganization
    from src.db.users import User

    import src.services.tareas.tareas as T

    monkeypatch.setattr(T, "CONTENT_DIR", tmp_path)
    avisos = []
    monkeypatch.setattr(O, "_avisar_al_alumno", lambda *a: avisos.append(a))
    monkeypatch.setattr(O, "hoy_nl", lambda ahora=None: "2026-12-23")

    async def _no(*a, **k):
        return False

    async def _caras(*a, **k):
        return {}

    monkeypatch.setattr("src.services.equipo.auditores.es_auditor", _no)
    monkeypatch.setattr("src.services.equipo.monitores.es_monitor", _no)
    monkeypatch.setattr("src.security.superadmin.is_user_superadmin", _no)
    monkeypatch.setattr("src.services.novedades.novedades._caras", _caras)
    motor = create_async_engine("sqlite+aiosqlite://")
    tablas = [m.__table__ for m in (User, UserOrganization, OrganizationConfig, Opdracht, OpdrachtSemana, OpdrachtEntrega, OpdrachtMensaje)]
    async with motor.begin() as con:
        await con.run_sync(lambda c: SQLModel.metadata.create_all(c, tables=tablas))
    async with AsyncSession(motor, expire_on_commit=False) as s:
        for uid, nombre, rol in ((ADMIN, "Rida", 1), (PROFE, "Paul", 5), (ANA, "Ana", 4), (LUIS, "Luis", 4)):
            s.add(User(id=uid, username=nombre.lower(), first_name=nombre, last_name="X", email=f"{nombre}@x.nl", password="x", user_uuid=f"u{uid}"))
            s.add(UserOrganization(user_id=uid, org_id=1, role_id=rol, creation_date="", update_date=""))
        s.add(OrganizationConfig(org_id=1, config={"estilo_nuevo": {"pruebas": [ANA]}}, creation_date="", update_date=""))
        await s.commit()
        s.info["avisos"] = avisos
        yield s
    await motor.dispose()


async def test_en_pruebas_solo_lo_ven_los_de_la_lista(db):
    assert (await O.acceso(ADMIN, 1, db))["corrige"]
    ana = await O.acceso(ANA, 1, db)
    assert ana["alumno"] and not ana["equipo"]
    for uid in (LUIS, PROFE):
        assert not any((await O.acceso(uid, 1, db)).values())


async def test_con_el_acceso_cerrado_no_hay_reto(db, monkeypatch):
    async def pausa(user, _db):
        return {"manual": True} if user.id == ANA else None

    monkeypatch.setattr("src.services.payments.pausa.pausa_de", pausa)
    assert not (await O.acceso(ANA, 1, db))["alumno"]


async def test_de_grabar_a_la_correccion(db):
    await O.rellenar(1, db, semanas=9, desde="2026-11-02")
    semanas = (await db.execute(select(O.OpdrachtSemana).order_by(O.OpdrachtSemana.lunes))).scalars().all()
    assert len(semanas) == 9 and semanas[7].lunes == "2026-12-21"
    s, o = await O._semana(semanas[7].id, 1, db)
    assert o.clave == "medico"
    assert (await O.rellenar(1, db, semanas=9, desde="2026-11-02"))["puestas"] == 0
    # Una semana cerrada y una que no ha llegado.
    for otra in (semanas[0], semanas[8]):
        with pytest.raises(O.RetoError):
            await O.entregar(otra, (await O._semana(otra.id, 1, db))[1], ANA, "facil", "", {}, [], db)

    facil = O.turnos_de(O.limpiar_datos(O._json(o.datos, {})), "facil")
    voz = {t: ("a.webm", b"voz%d" % t, 4) for t in facil}
    with pytest.raises(O.RetoError, match="falta grabar una"):
        await O.entregar(s, o, ANA, "facil", "", {t: v for t, v in voz.items() if t != facil[0]}, [], db)
    e = await O.entregar(s, o, ANA, "facil", "", voz, [], db)
    ruta0, _ = await O.audio_de(e, "clip", facil[0], db)
    # Cambia solo la primera: las demás se quedan y la vieja se borra del disco.
    e = await O.entregar(s, o, ANA, "facil", "", {facil[0]: ("b.webm", b"otra", 5)}, facil[1:], db)
    nueva, _ = await O.audio_de(e, "clip", facil[0], db)
    assert nueva.read_bytes() == b"otra" and not ruta0.exists() and len(O.clips_de(e)) == len(facil)
    assert [p["que"] for p in await O.pendientes(1, db)] == ["corregir"]

    puntos = {"tarea": 3, "vocabulario": 2, "gramatica": 2, "comunicacion": 2}
    with pytest.raises(O.RetoError, match="criterio"):
        await O.corregir(e, {"tarea": 3}, [], "x", None, 0, PROFE, "Paul Plaat", db)
    with pytest.raises(O.RetoError, match="nota de voz"):
        await O.corregir(e, puntos, [], "", None, 0, PROFE, "Paul Plaat", db)
    e = await O.corregir(e, puntos, [{"nl": "keelpijn", "audio": ("k.webm", b"k"), "seg": 1}, {"nl": " "}], "", ("c.webm", b"bien"), 40, PROFE, "Paul Plaat", db)
    d = await O.entrega_dict(e, 1, db)
    assert d["puntos"]["total"] == 9 and d["puntos"]["nivel"] == 2 and d["puntos"]["estandares"] == [9, 10, 11, 12]
    assert d["palabras"] == [{"nl": "keelpijn", "tiene_audio": True, "seg": 1, "hecha": False}] and d["chat"][0]["tipo"] == "correccion"
    assert len(db.info["avisos"]) == 1 and await O.pendientes(1, db) == []
    with pytest.raises(O.RetoError):
        await O.entregar(s, o, ANA, "facil", "", voz, [], db)

    m = await O.mio(1, ANA, db)
    assert m["actual"]["estado"] == "corregida" and m["actual"]["sin_ver"] and m["seguidas"] == 1 and len(m["progreso"]) == 1
    assert (await O.avisos_alumno(ANA, 1, db))[0]["title"] == "Paul te ha corregido el reto"
    await O.marcar_vista(e, "alumno", db)
    assert await O.avisos_alumno(ANA, 1, db) == []
    await O.palabra_hecha(e, 0, db)
    await O.escribir(e, "alumno", ANA, "Ana X", "¡Gracias!", None, 0, db)
    assert [p["que"] for p in await O.pendientes(1, db)] == ["contesta"]
    assert (await O.avisos_equipo(ADMIN, 1, db))[0]["title"] == "1 reto te espera"
    await O.escribir(e, "equipo", PROFE, "Paul", "Graag gedaan", None, 0, db)
    assert await O.pendientes(1, db) == []

    with pytest.raises(O.RetoError, match="no se puede cambiar"):
        await O.programar(1, "2026-12-21", 1, db)
    p = await O.panel_equipo(1, db, await O.acceso(ADMIN, 1, db))
    assert [a["nombre"] for a in p["alumnos"]] == ["Ana X"] and p["alumnos"][0]["semanas"][str(s.id)] == "corregida" and len(p["banco"]) == 15
    # Al borrar la cuenta: sus 5 grabaciones, la palabra y la nota de voz.
    assert len(await O.archivos_de(ANA, db)) == len(facil) + 2


async def test_cambiar_un_reto_lo_deja_sin_revisar(db):
    await O.sembrar(1, db)
    r = await O.guardar_reto(1, 1, db, revisado=True, autor="Paul")
    assert r["revisado_por"] == "Paul"
    assert (await O.guardar_reto(1, 1, db, {"titulo": r["titulo"]}))["revisado_por"] == "Paul"
    assert (await O.guardar_reto(1, 1, db, {"titulo": "Otro"}))["revisado_por"] == ""
