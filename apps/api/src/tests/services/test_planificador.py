"""El Planificador (25/12/2026): campañas y contenido en el calendario."""

from datetime import date

import pytest

from src.db.campana import Campana
from src.db.school_expense import SchoolExpense  # noqa: F401 — la tabla tiene que existir al borrar una campaña
from src.services.estudio import estudio as E
from src.services.estudio import planificador as P


class Persona:
    id, first_name, last_name, username = 1, "Rida", "", "rida"


def test_la_plantilla_de_lanzamiento_cae_en_sus_dias():
    piezas = P.piezas_de_plantilla("lanzamiento", "2027-03-01", "2027-03-08")
    por_titulo = {p["titulo"]: p["fecha"] for p in piezas}
    assert por_titulo["Correo 3 · ya está abierto"] == "2027-03-01"
    assert por_titulo["Repaso: todo el material de la campaña está subido aquí"] == "2027-02-22"
    assert por_titulo["Correo · último día"] == "2027-03-08"
    assert por_titulo["Apagar anuncios, correos y la página"] == "2027-03-09"
    assert piezas == sorted(piezas, key=lambda x: (x["fecha"], x["hora"] or "99"))
    # Campaña corta: en los dos últimos días mandan las del cierre.
    corta = [p["titulo"] for p in P.piezas_de_plantilla("lanzamiento", "2027-03-01", "2027-03-03")]
    assert "Correo · último día" in corta and "Correo 4 · para quién es y para quién no" not in corta
    # De un solo día: sin «mañana cerramos».
    un_dia = [p["titulo"] for p in P.piezas_de_plantilla("lanzamiento", "2027-03-01", "")]
    assert "Correo · último día" not in un_dia and "Apagar anuncios, correos y la página" in un_dia
    assert P.piezas_de_plantilla("no-existe", "2027-03-01") == [] == P.piezas_de_plantilla("lanzamiento", "")


def test_si_se_empieza_tarde_lo_que_hay_que_hacer_pasa_a_hoy():
    hoy = date(2027, 2, 20)
    piezas = P.piezas_de_plantilla("lanzamiento", "2027-03-01", "2027-03-08", hoy)
    assert min(p["fecha"] for p in piezas) == "2027-02-20"
    assert {p["formato"] for p in piezas if p["fecha"] == "2027-02-20"} <= {"tarea", "grabar", "historia", "reel"}
    titulos = [p["titulo"] for p in piezas]
    assert "Decidir la oferta: qué se vende, precio, fechas y plazas" in titulos
    # Un reel de hace una semana ya no se sube.
    assert "Reel · el problema que resuelve" not in titulos


def test_la_plantilla_del_reto_trae_los_textos():
    piezas = P.piezas_de_plantilla("reto", "2027-01-11", "2027-01-17", date(2026, 12, 29))
    por = {p["titulo"]: p for p in piezas}
    assert por["Anuncio 1 · Mis dos audios"]["fecha"] == "2027-01-04"
    assert por["Historias · día 1"]["fecha"] == "2027-01-11"
    assert all(p["texto"] and "{dia}" not in p["texto"] for p in piezas)
    assert "Empezamos el lunes 11 de enero" in por["Historias · ¿te pasa esto?"]["texto"]
    # Tres anuncios y seis reels, y lo que ya habría pasado se pone hoy.
    assert sum(p["formato"] == "anuncio" for p in piezas) == 3 and sum(p["formato"] == "reel" for p in piezas) == 6
    assert min(p["fecha"] for p in piezas) == "2026-12-29"


def test_semanas_normales_con_el_tema_de_clase():
    piezas = P.piezas_de_semanas("2027-01-06", 2, {"2027-01-04": {"tema": "Los vecinos", "idea": "Cómo quejarte del ruido"}}, date(2027, 1, 5))
    assert ("2027-01-07", "Carrusel · Los vecinos: palabras y frases") in {(p["fecha"], p["titulo"]) for p in piezas}
    assert ("2027-01-05", "Reel · Cómo quejarte del ruido") in {(p["fecha"], p["titulo"]) for p in piezas}
    assert ("2027-01-12", "Reel · por decidir") in {(p["fecha"], p["titulo"]) for p in piezas}
    # El lunes 4 ya pasó.
    assert min(p["fecha"] for p in piezas) == "2027-01-05"
    assert ("Carrusel · palabras y frases") in {p["titulo"] for p in piezas}


async def test_crear_repetir_mover_y_borrar_la_campana(db, org):
    from src.services.stats import campanas_cierre as CC

    a = Campana(org_id=1, nombre="Enero", inicio="2027-01-10", fin="2027-01-17")
    b = Campana(org_id=1, nombre="Abril", inicio="2027-04-10", fin="2027-04-17")
    db.add(a)
    db.add(b)
    await db.commit()
    await P._crear(1, [{"fecha": "2027-01-08", "titulo": "Correo 1", "formato": "correo", "texto": "Hola", "hora": "9:00", "enlaces": [{"url": "drive.google.com/x"}]}], a.id, Persona(), db)
    pieza = (await P._piezas(1, db, campana_id=a.id))[0]
    assert pieza["hora"] == "09:00" and pieza["enlaces"] == [{"url": "https://drive.google.com/x", "titulo": ""}]
    await E.cambiar(1, pieza["id"], {"listo": True, "estado": "hecho", "canales": {"instagram": True}}, 1, True, db)

    # Repetir: los mismos días respecto a la apertura, sin nada marcado.
    copia = (await P.repetir(1, a.id, b.id, Persona(), db))[0]
    assert copia["fecha"] == "2027-04-08" and copia["texto"] == "Hola" and copia["campana_id"] == b.id
    assert copia["estado"] == "idea" and not copia["listo"] and copia["canales"] == {}
    with pytest.raises(E.EstudioError):
        await P.repetir(1, a.id, a.id, Persona(), db)

    # Mover: lo publicado se queda donde estaba.
    assert await P.mover_campana(1, a.id, 7, db) == 0
    assert await P.mover_campana(1, b.id, 7, db) == 1
    assert (await P._piezas(1, db, campana_id=b.id))[0]["fecha"] == "2027-04-15"

    # Borrar la campaña no borra lo escrito.
    assert await CC.borrar(1, b.id, db)
    assert [p["titulo"] for p in await P._piezas(1, db, campana_id=0)] == ["Correo 1"]


async def test_el_diario_no_sale_en_la_pizarra_y_el_closer_no_planea(db, org):
    await E.crear(1, {"tipo": "diario", "titulo": "Hoy entraron 12", "fecha": "2027-01-11", "campana_id": 3}, Persona(), True, db)
    assert await E.listar(1, True, db) == []
    assert (await P._piezas(1, db, ("diario",)))[0]["campana_id"] == 3
    x = await E.crear(1, {"tipo": "nota", "titulo": "Objeción", "campana_id": 3, "listo": True, "hora": "10:00"}, Persona(), False, db)
    assert x["area"] == "ventas" and x["campana_id"] == 0 and not x["listo"] and x["hora"] == ""


async def test_archivos(db, org, tmp_path, monkeypatch):
    monkeypatch.setattr(P, "CONTENT_DIR", tmp_path)
    i = await E.crear(1, {"tipo": "idea", "titulo": "Reel"}, Persona(), True, db)
    with pytest.raises(E.EstudioError):
        await P.subir(1, i["id"], "x.exe", b"a", Persona(), db)
    con = await P.subir(1, i["id"], "guion.txt", b"hola", Persona(), db)
    assert "ruta" not in con["archivos"][0]
    ruta, nombre = await P.archivo(1, i["id"], con["archivos"][0]["id"], db)
    assert nombre == "guion.txt" and ruta.read_bytes() == b"hola"
    # Al borrar la pieza, su archivo se va del disco.
    await E.borrar(1, i["id"], 1, True, db)
    assert not ruta.exists()
    assert P._ruta("privado/estudio/../../x") is None and P._ruta("orgs/1/x") is None


def test_resumen_y_lo_de_hoy():
    def p(fecha, estado="idea", listo=False):
        return {"fecha": fecha, "estado": estado, "listo": listo, "hora": ""}

    piezas = [p("2027-01-10"), p("2027-01-11", listo=True), p("2027-01-09", "hecho"), p("2027-01-20"), p("2026-12-20"), p("")]
    assert P.resumen(piezas, "2027-01-11") == {"total": 5, "hechas": 1, "listas": 1, "por_preparar": 3, "tarde": 2}
    assert [x["fecha"] for x in P.de_hoy(piezas, "2027-01-11")] == ["2027-01-10", "2027-01-11"]


async def test_el_calendario_entero(db, org):
    from src.db.organization_config import OrganizationConfig

    db.add(OrganizationConfig(org_id=1, creation_date="", update_date="", config={"tema_semana": {"2027-01-04": {"tema": "De buren"}}}))
    db.add(Campana(org_id=1, nombre="Enero", inicio="2027-01-10", fin="2027-01-17"))
    await db.commit()
    d = await P.calendario(1, db)
    assert d["temas"] == {"2027-01-04": "De buren"}
    assert d["campanas"][0]["resumen"]["total"] == 0
    assert {f["id"] for f in d["formatos"]} == E._FORMATOS
    assert all(x["formato"] in E._FORMATOS for t in P.PLANTILLAS.values() for x in t["piezas"])


def test_el_texto_del_reto_llega_entero_a_la_pieza():
    from src.db.estudio import EstudioItem
    from src.services.estudio import estudio as E

    for p in P.piezas_de_plantilla("reto", "2027-01-11", "2027-01-17", date(2026, 12, 29)):
        i = EstudioItem(org_id=1, tipo="idea", area="contenido")
        E._aplicar(i, {**p, "estado": "idea", "campana_id": 1}, True)
        assert i.texto == p["texto"].strip() and i.titulo == p["titulo"] and i.formato == p["formato"]
