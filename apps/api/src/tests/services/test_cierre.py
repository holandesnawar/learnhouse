"""Fin de curso (28/12/2026): services/panel/cierre.py. Las clases en directo son 16
semanas; quién sigue lo decide una persona y nada se manda ni se cierra sin eso."""

from datetime import date, datetime, timedelta
from unittest.mock import patch

import pytest
from sqlmodel import select

from src.db.cierre_alumno import CierreAlumno
from src.db.user_organizations import UserOrganization
from src.services.panel import acceso_cerrado, acceso_persona as AP, cierre as C
from src.services.panel.tandas import hoy_nl
from src.tests.services.test_acceso_persona import _montar

A = {"nombre": "Ana Ruiz", "entro": "2026-09-08", "acceso_hasta": "2027-03-08", "hechas": 210, "directo": 14, "certificado": "", "faltan": [6, 7], "sin_subir": [8, 9, 10]}


def test_la_propuesta():
    assert C.propuesta(70, 12, 6, 2) == "sigue"
    assert C.propuesta(10, 1, 0, 40) == "termina"
    assert C.propuesta(60, 0, 0, 30) == "mirar"  # estudia, pero no viene ni entra
    assert C.propuesta(0, 0, 0, None) == "termina"


def test_la_carta_de_quien_sigue():
    t = C.carta(A, "sigue", "2026-12-28", "2026-12-28")["texto"]
    assert "Son 210 lecciones hechas y 14 clases en directo." in t and "terminan hoy" in t
    assert "sin fecha de fin" in t and "[llamada]" in t and "Intermedio" in t
    assert "te faltan los módulos 6 y 7" in t and "[certificado]" not in t
    assert "terminan el 4 de enero" in C.carta(A, "sigue", "2027-01-04", "2026-12-28")["texto"]
    con = C.carta({**A, "certificado": "AB-1"}, "sigue", "2026-12-28", "2026-12-28")["texto"]
    assert "[certificado]" in con and "te faltan" not in con
    assert "te avisaremos" in C.carta({**A, "faltan": [], "superado": True}, "sigue", "2026-12-28", "2026-12-28")["texto"]
    assert "Has superado" not in C.carta({**A, "faltan": []}, "sigue", "2026-12-28", "2026-12-28")["texto"]


def test_a_quien_termina_ni_llamada_ni_venta():
    t = C.carta(A, "termina", "2026-12-28", "2026-12-28")["texto"]
    assert "[llamada]" not in t and "Intermedio" not in t
    assert "hasta el 8 de marzo" in t and "sin fecha de fin" not in t
    # Quien compró con acceso indefinido no lo pierde.
    nuevo = C.carta({**A, "entro": C.INDEFINIDO_DESDE}, "termina", "2027-04-18", "2027-04-10")["texto"]
    assert "se queda abierta" in nuevo and "8 de marzo" not in nuevo


def test_el_ultimo_dia_nunca_ya_paso():
    assert C.ultimo_dia("2026-12-20", "2026-12-28") == "2026-12-28"
    assert C.ultimo_dia("2027-01-10", "2026-12-28") == "2027-01-10"


async def _entro_hace(db, uid, dias):
    m = (await db.execute(select(UserOrganization).where(UserOrganization.user_id == uid))).scalars().first()
    m.creation_date = str(datetime.now() - timedelta(days=dias))
    db.add(m)
    await db.commit()


async def _ve(db, org, uid):
    return {c["nombre"] for c in (await AP.ficha(org.id, uid, db))["clases"] if c["ve"]}


@pytest.fixture
async def escuela(db, org):
    await _montar(db, org)
    await _entro_hace(db, 21, 115)
    await C.encender(org.id, True, db)
    AP.olvidar()
    acceso_cerrado.olvidar()
    yield db, org
    AP.olvidar()
    acceso_cerrado.olvidar()


async def test_decidir_manda_el_correo_y_cierra_las_clases_al_dia_siguiente(escuela):
    db, org = escuela
    lista = (await C.pagina(org.id, db))["alumnos"]
    assert [a["user_id"] for a in lista] == [21] and lista[0]["cierre"] is None  # Luis acaba de entrar
    # Sin decisión, la tarea diaria no toca a nadie.
    assert (await C.tarea_diaria(org.id, db))["clases_cerradas"] == 0
    assert await _ve(db, org, 21) == {"Masterclass"}
    carta = lista[0]["cartas"]["sigue"]
    with patch("src.services.users.emails.send_cierre_curso_email", return_value={}) as correo:
        await C.decidir(org.id, 21, {"decision": "sigue", "correo": True, **carta}, "Rida", 1, db)
    correo.assert_called_once()
    assert [b[0] for b in correo.call_args.kwargs["botones"]] == ["llamada"]
    f = (await db.execute(select(CierreAlumno))).scalars().one()
    assert f.correo_at and f.clases_hasta == hoy_nl() and not f.cerradas_at
    # Hoy todavía viene; mañana ya no.
    assert (await C.tarea_diaria(org.id, db))["clases_cerradas"] == 0
    f.clases_hasta = (date.fromisoformat(hoy_nl()) - timedelta(days=1)).isoformat()
    db.add(f)
    await db.commit()
    assert (await C.tarea_diaria(org.id, db)) == {"clases_cerradas": 1, "fuera": 0, "fallos": 0}
    assert await _ve(db, org, 21) == set()
    assert (await C.tarea_diaria(org.id, db))["clases_cerradas"] == 0
    await C.deshacer(org.id, 21, "Rida", db)
    assert await _ve(db, org, 21) == {"Masterclass"} and not (await C.de_todos(db))


async def test_a_los_6_meses_solo_se_cierra_a_quien_termina_aqui(escuela):
    db, org = escuela
    await _entro_hace(db, 21, 200)
    await _entro_hace(db, 22, 200)
    with patch.object(C, "INDEFINIDO_DESDE", "2999-01-01"):
        for uid, d in ((21, "termina"), (22, "sigue")):
            await C.decidir(org.id, uid, {"decision": d}, "Rida", 1, db)
        assert (await C.tarea_diaria(org.id, db))["fuera"] == 1
    acceso_cerrado.olvidar()
    assert await acceso_cerrado.cerrado_de(21, db) and not await acceso_cerrado.cerrado_de(22, db)


async def test_quien_entro_con_acceso_indefinido_no_se_cierra(escuela):
    db, org = escuela
    await _entro_hace(db, 21, 200)
    with patch.object(C, "INDEFINIDO_DESDE", "2000-01-01"):
        await C.decidir(org.id, 21, {"decision": "termina"}, "Rida", 1, db)
        assert (await C.tarea_diaria(org.id, db))["fuera"] == 0


async def test_quien_no_esta_terminando_no_se_puede_cerrar(escuela):
    db, org = escuela
    with pytest.raises(C.CierreError):
        await C.decidir(org.id, 22, {"decision": "termina"}, "Rida", 1, db)


async def test_apagado_no_sale_ni_se_cierra_nada(escuela):
    db, org = escuela
    await C.guardar_enlace(org.id, "https://calendly.com/x", db)
    assert await C.activo(org.id, db)  # guardar el enlace no lo apaga
    await C.encender(org.id, False, db)
    assert (await C.pagina(org.id, db))["activo"] is False and await C.enlace_llamada(org.id, db)
    with patch("src.services.users.emails.send_cierre_curso_email") as correo:
        with pytest.raises(C.CierreError):
            await C.decidir(org.id, 21, {"decision": "sigue", "correo": True, "asunto": "a", "texto": "b"}, "Rida", 1, db)
    correo.assert_not_called()
    db.add(CierreAlumno(org_id=org.id, user_id=21, decision="termina", clases_hasta="2020-01-01", por="", at=""))
    await db.commit()
    assert await C.tarea_diaria(org.id, db) == {"clases_cerradas": 0, "fuera": 0, "fallos": 0}
    assert await _ve(db, org, 21) == {"Masterclass"}
