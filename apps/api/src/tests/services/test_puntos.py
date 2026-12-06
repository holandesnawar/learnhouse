"""Puntos y sorteo del mes (29/11/2026): lo puro, y que en pruebas NINGÚN
alumno lo vea ni pueda ganar el sorteo."""

import asyncio
import random
from datetime import datetime, timezone
from unittest.mock import patch

from src.services.puntos import puntos as P


def test_niveles():
    assert P.nivel_de(0)["nombre"] == "Beginner"
    n = P.nivel_de(60)
    assert n["nombre"] == "Op weg" and n["siguiente"] == "Doorzetter" and n["faltan"] == 40
    assert n["numero"] == 2 and n["significa"] == "en camino"
    assert P.nivel_de(900)["siguiente"] is None and P.nivel_de(900)["numero"] == len(P.NIVELES)


def test_ranking_puro():
    # Empates con la misma posición; quien tiene 0 no sale.
    assert P.clasificar({1: 10, 2: 30, 3: 10, 4: 0, 5: 5}) == [(1, 2, 30), (2, 1, 10), (2, 3, 10), (4, 5, 5)]
    assert P.nombre_corto_persona("María García López") == "María G."
    assert P.nombre_corto_persona("Ana") == "Ana"
    # La semana empieza el lunes en hora de Países Bajos.
    assert P.semana_de("2026-11-29T22:30:00Z") == "2026-11-23"  # domingo 23:30 en NL
    assert P.semana_de("2026-11-29T23:30:00Z") == "2026-11-30"  # ya es lunes en NL
    r = P.resumen([{"puntos": 5, "cuando": "2026-11-30T10:00:00Z"}, {"puntos": 3, "cuando": "2026-11-20T10:00:00Z"}],
                  "2026-11", semana="2026-11-30")
    assert r["puntos_semana"] == 5 and r["puntos_mes"] == 8


def test_resumen_del_mes_y_papeletas():
    ev = [
        {"tipo": "modulo", "puntos": 20, "cuando": "2026-12-03T10:00:00Z"},
        {"tipo": "tarea", "puntos": 5, "cuando": "2026-12-04T10:00:00Z"},
        {"tipo": "clase", "puntos": 1, "cuando": "2026-11-30T23:30:00Z"},  # ya es 1 dic en NL (UTC+1)
        {"tipo": "clase", "puntos": 1, "cuando": "2026-11-20T10:00:00Z"},
    ]
    r = P.resumen(ev, "2026-12")
    assert r["puntos_mes"] == 26 and r["puntos_total"] == 27
    assert r["papeletas"] == 2 and r["para_la_siguiente"] == 4
    assert P.ultimo_dia_del_mes("2026-12") == "2026-12-31"
    assert P.ultimo_dia_del_mes("2027-02") == "2027-02-28"


def test_el_azar_respeta_las_papeletas():
    assert P.elegir_ganador({1: 0, 2: 0}) is None
    assert P.elegir_ganador({1: 0, 2: 3}) == 2
    cuenta = {1: 0, 2: 0}
    azar = random.Random(7)
    for _ in range(4000):
        cuenta[P.elegir_ganador({1: 1, 2: 3}, azar)] += 1
    assert 0.2 < cuenta[1] / 4000 < 0.3


def test_ajuste_de_serie_es_pruebas():
    a = P.leer_ajuste({})
    assert a["para"] == "pruebas" and a["pruebas"] == []
    assert P.leer_ajuste({"puntos": {"pruebas": ["5", 5, "x", 0, 7]}})["pruebas"] == [5, 7]


def test_en_pruebas_un_alumno_no_lo_ve():
    async def prueba():
        async def ajuste(org_id, db):
            return {"para": "pruebas", "pruebas": [7], "premio": "x"}

        async def es_admin(uid, org_id, db):
            return uid == 1

        with patch.object(P, "ajuste", ajuste), patch.object(P, "es_admin", es_admin):
            assert await P.lo_ve(1, 1, None)  # administrador
            assert await P.lo_ve(7, 1, None)  # la cuenta de pruebas
            assert not await P.lo_ve(10, 1, None)  # un alumno cualquiera
            assert await P.mios(10, 1, None) == {"ve": False}
            assert await P.ranking(10, 1, None) == {"ve": False}

    asyncio.run(prueba())


def test_el_sorteo_de_prueba_solo_entre_las_cuentas_de_la_lista():
    async def prueba():
        guardados = []

        class Db:
            def add(self, f):
                guardados.append(f)

            async def commit(self):
                pass

        async def ajuste(org_id, db):
            return {"para": "pruebas", "pruebas": [7], "premio": "Sesión"}

        async def eventos_de(ids, org_id, db):
            assert ids == [7]  # nunca los alumnos de verdad
            return {7: [{"tipo": "modulo", "puntos": 20, "cuando": "2026-12-02T10:00:00Z"}]}

        async def personas(org_id, ids, db):
            return {7: {"user_id": 7, "nombre": "Rida Nawar"}}

        async def sorteos(org_id, db):
            return [{"ganador_id": guardados[-1].ganador_id, "pruebas": guardados[-1].pruebas}]

        with patch.object(P, "ajuste", ajuste), patch.object(P, "eventos_de", eventos_de), patch.object(
            P, "_personas", personas
        ), patch.object(P, "sorteos", sorteos):
            r = await P.hacer_sorteo(1, "2026-12", "admin", Db())
        assert r == {"ganador_id": 7, "pruebas": True}

    asyncio.run(prueba())


def test_para_subir_y_niveles_alcanzados():
    tabla = P.clasificar({1: 30, 2: 20, 3: 20, 4: 5})
    assert P.para_subir(tabla, 1) is None  # ya va primero
    assert P.para_subir(tabla, 4) == {"puesto": 2, "faltan": 16}
    assert P.para_subir(tabla, 3) == {"puesto": 1, "faltan": 11}
    assert P.para_subir(tabla, 99) is None
    ev = [{"puntos": 20, "cuando": "2026-12-01T10:00:00Z"}, {"puntos": 25, "cuando": "2026-12-02T10:00:00Z"},
          {"puntos": 60, "cuando": "2026-12-05T10:00:00Z"}]
    n = P.nivel_alcanzado(ev)
    assert [x["numero"] for x in n] == [2, 3] and n[0]["cuando"].startswith("2026-12-02")


def test_el_primer_sorteo_es_el_de_diciembre_y_el_premio_nuevo():
    assert P.mes_del_sorteo(datetime(2026, 11, 29, 12, tzinfo=timezone.utc)) == "2026-12"
    assert P.mes_del_sorteo(datetime(2027, 1, 3, 12, tzinfo=timezone.utc)) == "2027-01"
    assert P.leer_ajuste({"puntos": {"premio": "Una sesión 1 a 1 de 30 minutos con un profe"}})["premio"] == P.PREMIO_DE_SERIE
    assert P.leer_ajuste({"puntos": {"premio": "Una sesión 1 a 1 de 1 hora con un profe"}})["premio"] == "Una sesión privada de 1 hora con un profe"
    assert P.leer_ajuste({"puntos": {"premio": "Un libro"}})["premio"] == "Un libro"


def test_premios_racha_y_fama():
    ev = [
        {"tipo": "clase", "puntos": 1, "cuando": "2026-12-01T09:00:00Z"},
        {"tipo": "clase", "puntos": 1, "cuando": "2026-12-01T18:00:00Z"},
        {"tipo": "directo", "puntos": 5, "cuando": "2026-12-03T12:00:00Z"},
        {"tipo": "clase", "puntos": 1, "cuando": "2026-11-30T09:00:00Z"},
    ]
    st = P.stats_del_mes(ev, "2026-12")
    assert st == {"puntos": 7, "dias": 2, "directos": 1}
    g = P.ganadores({1: st, 2: {"puntos": 9, "dias": 1, "directos": 0}, 3: {"puntos": 0, "dias": 0, "directos": 0}})
    assert g == {"puntos": [2], "dias": [1], "directos": [1]}
    assert P.ganadores({1: {"puntos": 0, "dias": 0, "directos": 0}}) == {"puntos": [], "dias": [], "directos": []}
    # Racha: semanas del 23/11 y del 30/11 con puntos.
    ev2 = [{"puntos": 1, "cuando": "2026-11-24T10:00:00Z"}, {"puntos": 1, "cuando": "2026-12-01T10:00:00Z"}]
    assert P.racha_semanas(ev2, "2026-11-30") == 2
    # Esta semana aún nada: sigue viva desde la anterior.
    assert P.racha_semanas(ev2, "2026-12-07") == 2
    assert P.racha_semanas(ev2, "2026-12-14") == 0
    assert P.meses_entre("2026-11", "2027-01") == ["2026-11", "2026-12", "2027-01"]


def test_el_anuncio_para_victorias():
    t = P.texto_anuncio(
        "diciembre 2026",
        {"puntos": [("María G.", 120)], "dias": [("Ana P.", 18), ("Luis R.", 18)], "directos": [("Luis R.", 1)]},
        {"ganador": "Carla M.", "premio": "Una sesión 1 a 1 de 1 hora con un profe"},
        "enero 2027",
    )
    assert "Los ganadores de diciembre" in t
    assert "Más puntos: María G. (120 puntos)" in t
    assert "Constancia: Ana P. y Luis R. (18 días)" in t
    assert "En directo: Luis R. (1 clase)" in t
    assert "Sorteo: Carla M." in t and "En enero empezamos" in t
    assert "nadie ha sumado" in P.texto_anuncio("diciembre 2026", {"puntos": [], "dias": [], "directos": []})
    assert P._mes_anterior("2027-01") == "2026-12" and P._mes_anterior("2026-12") == "2026-11"


def test_fuera_no_compite():
    """06/12/2026: una cuenta de prueba fuera de los puntos se lee bien y no
    se repite, y guardar la lista no toca el resto del ajuste."""
    from src.services.puntos.puntos import leer_ajuste, CLAVE

    a = leer_ajuste({CLAVE: {"para": "alumnos", "pruebas": [3], "fuera": [7, "7", "x", 0, 9]}})
    assert a["fuera"] == [7, 9]
    assert a["pruebas"] == [3] and a["para"] == "alumnos"
    assert leer_ajuste({})["fuera"] == []
