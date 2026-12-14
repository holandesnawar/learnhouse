"""Avisos en el móvil (29/11/2026): el cifrado, la firma y qué se hace con
los móviles que el servicio de avisos da por muertos."""

import json
from unittest.mock import patch

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec

from src.services.avisos_movil import avisos_movil as AM


@pytest.fixture(autouse=True)
def clave_en_tmp(tmp_path, monkeypatch):
    monkeypatch.setattr(AM, "ARCHIVO_CLAVE", tmp_path / "vapid.pem")
    monkeypatch.setattr(AM, "_clave_cache", None)
    monkeypatch.delenv("LEARNHOUSE_VAPID_PRIVATE_KEY", raising=False)
    yield


def _movil():
    privada = ec.generate_private_key(ec.SECP256R1())
    auth = AM.b64(b"0123456789abcdef")
    return privada, AM.b64(AM._publica_cruda(privada)), auth


def test_lo_que_sale_lo_descifra_el_movil():
    privada, p256dh, auth = _movil()
    mensaje = json.dumps({"title": "📞 Llamada reservada", "body": "Ana · jue 4 dic"}).encode()
    cuerpo = AM.cifrar(mensaje, p256dh, auth)
    # Cabecera aes128gcm: 16 de sal, 4 del tamaño del trozo, 1 del largo de la clave y la clave (65).
    assert cuerpo[20] == 65 and len(cuerpo) == 16 + 4 + 1 + 65 + len(mensaje) + 1 + 16
    assert AM.descifrar(cuerpo, privada, auth) == mensaje


def test_con_http_ece_si_esta():
    """Si la librería de referencia está instalada (no hace falta en la escuela),
    descifra lo nuestro igual."""
    ece = pytest.importorskip("http_ece")
    privada, p256dh, auth = _movil()
    cuerpo = AM.cifrar(b"hola", p256dh, auth)
    claro = ece.decrypt(cuerpo, private_key=privada, auth_secret=AM.de_b64(auth), version="aes128gcm")
    assert claro == b"hola"


def test_la_clave_se_crea_una_vez_y_se_queda():
    k1 = AM.clave_publica()
    AM._clave_cache = None
    assert AM.clave_publica() == k1
    assert len(AM.de_b64(k1)) == 65


def test_la_firma_vapid_dice_a_quien_va():
    cab = AM.cabecera_vapid("https://fcm.googleapis.com/fcm/send/abc", ahora=1_800_000_000)
    token = cab.split("t=")[1].split(",")[0]
    publica = AM.clave_privada().public_key()
    datos = jwt.decode(token, publica, algorithms=["ES256"], audience="https://fcm.googleapis.com", options={"verify_exp": False})
    assert datos["sub"].startswith("mailto:") and datos["exp"] == 1_800_000_000 + 12 * 3600
    assert cab.endswith("k=" + AM.clave_publica())


@pytest.mark.asyncio
async def test_un_movil_muerto_se_borra_y_uno_vivo_queda():
    _, p256dh, auth = _movil()
    vivo = AM.AvisoMovil(id=1, user_id=1, endpoint="https://push.example/vivo", p256dh=p256dh, auth=auth)
    muerto = AM.AvisoMovil(id=2, user_id=1, endpoint="https://push.example/muerto", p256dh=p256dh, auth=auth)
    vistos = []

    def responder(req: httpx.Request):
        vistos.append(req)
        return httpx.Response(410 if "muerto" in str(req.url) else 201)

    class Db:
        borrados: list = []
        def add(self, x): pass
        async def delete(self, x): self.borrados.append(x)
        async def commit(self): pass

    real = httpx.AsyncClient
    with patch.object(AM.httpx, "AsyncClient", lambda **k: real(transport=httpx.MockTransport(responder), **k)):
        db = Db()
        r = await AM.mandar([vivo, muerto], {"titulo": "Prueba", "texto": "hola"}, db)
    assert r["enviados"] == 1 and r["borrados"] == 1 and db.borrados == [muerto]
    assert vivo.ultimo_ok
    req = vistos[0]
    assert req.headers["Content-Encoding"] == "aes128gcm" and req.headers["Authorization"].startswith("vapid t=")


def test_apagado_con_la_variable(monkeypatch):
    monkeypatch.setenv("LEARNHOUSE_AVISOS_MOVIL", "off")
    assert AM.apagado()


# ── Desde el 29/11/2026 (tarde): avisos a cada persona, con reglas ──────────
from datetime import datetime, timezone  # noqa: E402

from sqlalchemy.ext.asyncio import create_async_engine  # noqa: E402
from sqlmodel import SQLModel, select  # noqa: E402
from sqlmodel.ext.asyncio.session import AsyncSession  # noqa: E402

from src.db.avisos_movil import AvisoMovil, AvisoMovilCola, AvisoMovilEnviado, AvisoMovilPref  # noqa: E402


def _utc(dia: str, hora: str) -> datetime:
    """Una hora de Países Bajos (invierno, UTC+1) pasada a UTC."""
    h, m = (int(x) for x in hora.split(":"))
    return datetime.fromisoformat(f"{dia}T{h:02d}:{m:02d}:00").replace(tzinfo=AM.ZONA).astimezone(timezone.utc)


def test_la_noche_va_de_las_21_a_las_8():
    assert AM.es_de_noche(_utc("2026-12-01", "21:00"))
    assert AM.es_de_noche(_utc("2026-12-01", "07:59"))
    assert not AM.es_de_noche(_utc("2026-12-01", "08:00"))
    assert not AM.es_de_noche(_utc("2026-12-01", "20:59"))


def test_lo_de_la_noche_sale_a_las_8():
    assert AM.proxima_manana(_utc("2026-12-01", "23:30")) == _utc("2026-12-02", "08:00")
    assert AM.proxima_manana(_utc("2026-12-02", "02:00")) == _utc("2026-12-02", "08:00")


def test_el_tope_solo_cuenta_lo_no_personal():
    assert AM.cabe("clase", 1) and not AM.cabe("clase", 2)
    assert AM.cabe("correccion", 10)


def test_el_aviso_de_clase_sale_entre_1_hora_y_10_minutos_antes():
    empieza = AM.empieza_la_clase("2026-12-01", "19:00")
    assert empieza == _utc("2026-12-01", "19:00")
    assert AM.toca_aviso_de_clase(empieza, _utc("2026-12-01", "18:00"))
    assert AM.toca_aviso_de_clase(empieza, _utc("2026-12-01", "18:45"))
    assert not AM.toca_aviso_de_clase(empieza, _utc("2026-12-01", "17:55"))
    assert not AM.toca_aviso_de_clase(empieza, _utc("2026-12-01", "18:55"))
    assert AM.empieza_la_clase("2026-12-01", "") is None


def test_el_alumno_no_ve_los_tipos_de_ventas():
    alumno = {t["id"] for t in AM.tipos_para(False)}
    admin = {t["id"] for t in AM.tipos_para(True)}
    assert alumno == {"correccion", "consulta", "mensaje", "plan", "clase", "grabacion", "modulo", "papeleta", "ayuda"}
    # En la ventana y en Mi cuenta, lo que más importa primero.
    assert [t["id"] for t in AM.tipos_para(False)][:3] == ["plan", "clase", "correccion"]
    assert {"llamada", "matricula", "pago", "soporte"} <= admin
    assert AM.leer_apagados('["clase","inventado"]') == {"clase"}


def _con_base(fn):
    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        tablas = [t.__table__ for t in (AvisoMovil, AvisoMovilCola, AvisoMovilEnviado, AvisoMovilPref)]
        async with engine.begin() as conn:
            await conn.run_sync(lambda c: SQLModel.metadata.create_all(c, tables=tablas))
        async with AsyncSession(engine) as db:
            db.add(AvisoMovil(user_id=5, endpoint="https://push.example/a", p256dh="x", auth="y"))
            await db.commit()
            enviados = []

            async def falso_mandar(filas, aviso, db_session):
                enviados.append(aviso)
                return {"enviados": len(filas)}

            with patch.object(AM, "mandar", falso_mandar):
                await fn(db, enviados)
        await engine.dispose()

    import asyncio

    import asyncio

    asyncio.run(prueba())


def test_un_aviso_una_sola_vez_y_solo_a_quien_tiene_movil():
    async def f(db, enviados):
        dia = _utc("2026-12-01", "12:00")
        r = await AM.avisar_usuario(5, "correccion", "T", "x", "/tarea/1", "correccion:1", db, ahora=dia)
        assert r["enviados"] == 1
        r = await AM.avisar_usuario(5, "correccion", "T", "x", "/tarea/1", "correccion:1", db, ahora=dia)
        assert r["motivo"] == "ya"
        r = await AM.avisar_usuario(9, "correccion", "T", "x", "/tarea/1", "correccion:2", db, ahora=dia)
        assert r["motivo"] == "sin-movil"
        assert len(enviados) == 1

    _con_base(f)


def test_de_noche_espera_a_la_manana_y_la_clase_caducada_se_tira():
    async def f(db, enviados):
        noche = _utc("2026-12-01", "23:00")
        r = await AM.avisar_usuario(5, "grabacion", "T", "x", "/g", "grabacion:1", db, ahora=noche)
        assert r["motivo"] == "a-la-manana" and not enviados
        r = await AM.avisar_usuario(
            5, "clase", "T", "x", "/s", "clase:1", db, ahora=noche, caduca=_utc("2026-12-01", "23:30")
        )
        assert r["motivo"] == "caduca-de-noche"
        assert await AM.enviar_cola(db, _utc("2026-12-02", "07:00")) == 0
        assert await AM.enviar_cola(db, _utc("2026-12-02", "08:05")) == 1
        assert enviados[0]["url"] == "/g"
        assert (await db.execute(select(AvisoMovilCola))).first() is None

    _con_base(f)


def test_tope_de_2_al_dia_y_tipos_apagados():
    async def f(db, enviados):
        dia = _utc("2026-12-01", "12:00")
        for n in range(3):
            await AM.avisar_usuario(5, "clase", "T", "x", "/s", f"clase:{n}", db, ahora=dia)
        assert len(enviados) == 2
        await AM.avisar_usuario(5, "correccion", "T", "x", "/t", "correccion:9", db, ahora=dia)
        assert len(enviados) == 3
        await AM.guardar_apagados(5, ["mensaje"], db)
        r = await AM.avisar_usuario(5, "mensaje", "T", "x", "/m", "mensaje:1", db, ahora=dia)
        assert r["motivo"] == "lo-apago" and len(enviados) == 3

    _con_base(f)


def test_el_recordatorio_del_plan_sale_a_su_hora_y_una_vez():
    """«Tu rato de neerlandés»: su día, a su hora (aunque sea de noche), si no
    ha entrado hoy; una vez, y apunta el día para que el correo no repita."""
    import json as _json

    import src.db.users  # noqa: F401  (para la clave ajena de student_progress)
    from src.db.student_progress import StudentProgress, StudentVisitDay

    async def prueba():
        engine = create_async_engine("sqlite+aiosqlite:///:memory:")
        tablas = [t.__table__ for t in (AvisoMovil, AvisoMovilCola, AvisoMovilEnviado, AvisoMovilPref, StudentProgress, StudentVisitDay)]
        async with engine.begin() as conn:
            await conn.run_sync(lambda c: SQLModel.metadata.create_all(c, tables=tablas))
        async with AsyncSession(engine) as db:
            db.add(AvisoMovil(user_id=5, endpoint="https://push.example/a", p256dh="x", auth="y"))
            db.add(AvisoMovil(user_id=6, endpoint="https://push.example/b", p256dh="x", auth="y"))
            plan = {"objetivo": "trabajo", "dias": [1], "hora": "21:00", "minutos": 15, "recordar": True}
            db.add(StudentProgress(user_id=5, plan=_json.dumps(plan), last_visit_date="2026-11-30"))
            # El 6 ya ha entrado hoy: no se le recuerda.
            db.add(StudentProgress(user_id=6, plan=_json.dumps(plan), last_visit_date="2026-12-01"))
            await db.commit()
            enviados = []

            async def falso_mandar(filas, aviso, db_session):
                enviados.append(aviso)
                return {"enviados": len(filas)}

            with patch.object(AM, "mandar", falso_mandar):
                # Martes 1/12: antes de su hora, nada; a las 21:10 (de noche), sí.
                assert await AM.recordar_plan(db, _utc("2026-12-01", "20:30")) == 0
                assert await AM.recordar_plan(db, _utc("2026-12-01", "21:10")) == 1
                assert await AM.recordar_plan(db, _utc("2026-12-01", "21:40")) == 0
            assert len(enviados) == 1 and enviados[0]["titulo"] == "Tu rato de neerlandés"
            f = (await db.execute(select(StudentProgress).where(StudentProgress.user_id == 5))).scalars().first()
            assert "2026-12-01" in _json.loads(f.plan)["avisos"]
        await engine.dispose()

    import asyncio

    import asyncio

    asyncio.run(prueba())


def test_el_modulo_abierto_solo_si_es_novedad():
    ahora = _utc("2026-12-10", "12:00")
    entrada = _utc("2026-12-01", "10:00")
    estado = {
        "m1": {"uuid": "m1", "numero": 1, "abierto": True, "como": "entrada", "abre": entrada},
        "m3": {"uuid": "m3", "numero": 3, "abierto": True, "como": "avance", "abre": _utc("2026-12-09", "08:00")},
        "m4": {"uuid": "m4", "numero": 4, "abierto": True, "como": "empezado", "abre": _utc("2026-12-09", "09:00")},
        "m5": {"uuid": "m5", "numero": 5, "abierto": True, "como": "mano", "abre": _utc("2026-12-01", "08:00")},
        "m6": {"uuid": "m6", "numero": 6, "abierto": False, "como": "avance", "abre": _utc("2026-12-12", "08:00")},
        "m7": {"uuid": "m7", "numero": 7, "abierto": True, "como": "mano", "abre": _utc("2026-12-10", "11:00")},
    }
    assert [p["uuid"] for p in AM.modulos_para_avisar(estado, entrada, ahora)] == ["m3", "m7"]
    # Lo abierto a mano en su primera hora no es novedad.
    assert AM.modulos_para_avisar({"x": {"uuid": "x", "abierto": True, "como": "mano", "abre": entrada}}, entrada, ahora) == []


def test_abiertos_a_todos_de_serie():
    async def prueba():
        class Falso:
            pass
        import src.services.avisos_movil.avisos_movil as mod

        async def sin_nada(org_id, db):
            return {}

        async def cerrados(org_id, db):
            return {"avisos_movil": {"para": "admins"}}

        viejo = mod._config_org
        try:
            mod._config_org = sin_nada
            assert await mod.para_quien(1, Falso()) == "todos"
            mod._config_org = cerrados
            assert await mod.para_quien(1, Falso()) == "admins"
        finally:
            mod._config_org = viejo

    import asyncio

    asyncio.run(prueba())


def test_avisos_de_la_escuela_y_papeleta():
    # De serie, todos los de alumnos encendidos menos la papeleta.
    enc = AM.encendidos_escuela({})
    assert "papeleta" not in enc and {"plan", "clase", "correccion"} <= enc
    # Lo guardado manda: encender la papeleta, apagar la grabación.
    enc = AM.encendidos_escuela({"escuela": {"papeleta": True, "grabacion": False}})
    assert "papeleta" in enc and "grabacion" not in enc
    # Al alumno solo le salen en Mi cuenta los encendidos; al admin, todos.
    alumno = {t["id"] for t in AM.tipos_para(False, {"plan", "clase"})}
    assert alumno == {"plan", "clase"}
    admin = {t["id"] for t in AM.tipos_para(True, {"plan"})}
    assert {"papeleta", "grabacion", "llamada"} <= admin
    t, x = AM.texto_papeleta(0, 3, "diciembre de 2026")
    assert t == "Te faltan 3 puntos para tu primera papeleta" and "diciembre" in x
    t, x = AM.texto_papeleta(2, 1, "diciembre")
    assert t == "Te falta 1 punto para otra papeleta"
