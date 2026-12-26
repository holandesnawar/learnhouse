"""Los temas de las clases en directo (25/12/2026)."""

from datetime import date, datetime

import pytest

from src.db.courses.chapters import Chapter
from src.db.courses.courses import Course
from src.db.organization_config import OrganizationConfig
from src.db.tareas import TareaSemana
from src.services.temas import temas as T
from src.services.temas.banco import BANCO

HOY = date(2027, 1, 13)  # miércoles; su lunes es el 11


def tema(i, nl="", es="", **mas):
    return {"id": i, "titulo": es, "titulo_nl": nl, "modulo": 0, "meses": "", "alias": "", "estado": "", **mas}


def test_reconoce_el_tema_por_su_nombre():
    temas = [tema(1, "Het weer", "El tiempo"), tema(2, "Bij de huisarts", "En el médico", alias="De dokter")]
    assert T.cual_es("Het Weer", temas) == 1
    assert T.cual_es("3. Het weer | con dibujos", temas) == 1
    assert T.cual_es("Bij de huisarts · En el médico", temas) == 2
    assert T.cual_es("de dokter", temas) == 2
    assert T.cual_es("Mijn huis", temas) == 0 == T.cual_es("", temas)
    assert T.nombre_en_el_plan(tema(1, "Sinterklaas", "Sinterklaas")) == "Sinterklaas"


def test_visto_sale_de_las_clases_y_de_las_semanas_pasadas():
    temas = [tema(1, "Het weer"), tema(2, "De buren"), tema(3, "Uit eten")]
    sesiones = [
        {"tema_id": 1, "tipo": "spreek", "fecha": "2027-01-08"},
        {"tema_id": 1, "tipo": "masterclass", "fecha": "2027-01-06"},
        {"tema_id": 1, "tipo": "spreek", "fecha": "2027-01-15"},  # aún no se ha dado
    ]
    plan = {"2027-01-04": {"tema": "Het weer"}, "2026-12-14": {"tema": "x", "tema_id": 2}, "2027-01-18": {"tema": "Uit eten"}}
    v = T.cuando_se_vio(temas, plan, sesiones, HOY)
    assert v[1] == {"clases": {"spreek": ["2027-01-08"], "masterclass": ["2027-01-06"]}, "ultima": "2027-01-08", "previsto": ""}
    assert v[2]["ultima"] == "2026-12-14"
    assert v[3] == {"clases": {}, "ultima": "", "previsto": "2027-01-18"}


def test_proponer_lo_que_no_se_ha_visto_en_su_orden():
    temas = [
        tema(1, "A", modulo=2), tema(2, "B", modulo=1), tema(3, "C", modulo=1), tema(4, "Koningsdag", meses="2"),
        tema(5, "Viejo", estado="archivado"), tema(6, "Propuesto", estado="propuesto"),
    ]
    plan = {"2027-01-25": {"tema": "A mano"}}
    v = T.cuando_se_vio(temas, plan, [{"tema_id": 2, "tipo": "spreek", "fecha": "2027-01-05"}], HOY)
    p = T.proponer(temas, plan, v, HOY, 6, {"2027-02-08"})
    # 18 ene: C (B ya se vio). 25: puesta a mano. 1 feb: el de febrero. 8: vacaciones. 15: A. 22: B, el visto hace más.
    assert [(x["semana"], x["tema_id"]) for x in p] == [("2027-01-18", 3), ("2027-02-01", 4), ("2027-02-15", 1), ("2027-02-22", 2)]
    assert p[1]["motivo"] == "Es de esta época"


def test_uno_de_temporada_vuelve_al_ano_siguiente():
    temas = [tema(1, "Kerst", meses="12"), tema(2, "A")]
    def visto(dia):
        return T.cuando_se_vio(temas, {}, [{"tema_id": 1, "tipo": "spreek", "fecha": dia}], date(2027, 12, 1))
    assert T.proponer(temas, {}, visto("2026-12-15"), date(2027, 12, 1), 1)[0]["tema_id"] == 1
    assert T.proponer(temas, {}, visto("2027-11-30"), date(2027, 12, 1), 1)[0]["tema_id"] == 2


def test_vacaciones_solo_si_cogen_la_semana_entera():
    ev = [{"tipo": "vacaciones", "date": "2026-12-23", "hasta": "2027-01-08"}, {"date": "2027-01-11"}]
    assert T.semanas_de_vacaciones(ev) == {"2026-12-28", "2027-01-04"}
    assert T.semanas_de_vacaciones(None) == set()


def test_la_semilla_esta_completa():
    assert len(BANCO) == 29
    assert {b["modulo"] for b in BANCO} == set(range(11))
    nombres = [n for b in BANCO for n in {T.normal(b["titulo"]), T.normal(b["titulo_nl"])}]
    assert len(nombres) == len(set(nombres))
    for b in BANCO:
        assert len(b["spreek"].splitlines()) == 5 and all(q.endswith("?") for q in b["spreek"].splitlines())
        assert b["masterclass"] and b["conversacion"] and b["contenido"]


async def _escuela(db):
    a = str(datetime.now())
    db.add(OrganizationConfig(org_id=1, creation_date=a, update_date=a, config={"salas": {"mc": {"directo": True}, "sc": {"directo": True}}}))
    for cid, cu, nombre in ((1, "course_mc", "Masterclass"), (2, "course_sc", "Spreek Club")):
        db.add(Course(id=cid, name=nombre, description="", public=False, published=True, open_to_contributors=False, org_id=1, course_uuid=cu, creation_date=a, update_date=a))
    await db.commit()


async def test_plan_y_ponerlo_en_las_clases(db, org, monkeypatch):
    from src.services.lecturas import lecturas

    monkeypatch.setattr(lecturas, "hoy_nl", lambda: HOY)
    await _escuela(db)
    assert await T.sembrar_si_toca(db) == [1]
    assert await T.sembrar_si_toca(db) == []
    d = await T.pagina(1, True, False, db)
    assert len(d["temas"]) == 29 and len(d["semanas"]) == T.SEMANAS_A_LA_VISTA
    propuesta = await T.propuesta(1, 3, db)
    # En enero toca primero el de los propósitos; luego, el módulo 1.
    assert [p["tema"] for p in propuesta] == ["Goede voornemens · Propósitos de Año Nuevo", "Kennismaken · Conocer a alguien", "Waarom Nederland? · Por qué estás en Países Bajos"]
    assert await T.poner_semanas(1, propuesta, "Rida", db) == 3

    for i, (cu, fecha, puesto) in enumerate((("mc", "2027-01-20", ""), ("sc", "2027-01-22", "Otra cosa"), ("sc", "2027-01-18", ""))):
        db.add(Chapter(id=i + 1, name="Clase", description="", org_id=1, course_id=1, chapter_uuid=f"ch{i}", creation_date="", update_date=""))
        db.add(TareaSemana(org_id=1, course_uuid=cu, chapter_uuid=f"ch{i}", tema=puesto, fecha=fecha))
    await db.commit()
    # Solo las que no tienen tema; la que lleva otro no se toca.
    assert await T.poner_en_las_clases(1, "2027-01-18", db) == 2
    semana = next(s for s in (await T.pagina(1, True, False, db))["semanas"] if s["semana"] == "2027-01-18")
    assert [(s["tipo"], s["tema"]) for s in semana["sesiones"]] == [("spreek", "Goede voornemens"), ("masterclass", "Goede voornemens"), ("spreek", "Otra cosa")]
    assert semana["sesiones"][0]["tema_id"] == semana["tema_id"]
    # Quitar el de una semana.
    await T.poner_semanas(1, [{"semana": "2027-01-18", "tema_id": 0}], "Rida", db)
    with pytest.raises(T.TemaError):
        await T.poner_en_las_clases(1, "2027-01-18", db)


async def test_quien_puede_que(db, org):
    t = await T.crear(1, {"titulo": "Los bancos"}, "Tom", False, db)
    assert t["estado"] == "propuesto"
    with pytest.raises(T.TemaError):
        await T.cambiar(1, t["id"], {"titulo": "Otro"}, False, False, db)
    with pytest.raises(T.TemaError):
        await T.cambiar(1, t["id"], {"preparado": True}, False, True, db)
    assert (await T.cambiar(1, t["id"], {"preparado": True, "titulo": "Otro"}, False, False, db))["titulo"] == "Los bancos"
    assert (await T.cambiar(1, t["id"], {"estado": ""}, True, False, db))["estado"] == ""
    con = await T.aportar(1, t["id"], "Traigo fotos", 8, "Tom", db)
    with pytest.raises(T.TemaError):
        await T.quitar_aporte(1, t["id"], con["aportes"][0]["id"], 9, False, db)
    assert (await T.quitar_aporte(1, t["id"], con["aportes"][0]["id"], 8, False, db))["aportes"] == []
    unido = await T.unir(1, t["id"], "De bank", db)
    assert T.cual_es("de bank", [unido]) == t["id"]
