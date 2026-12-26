"""«Para hoy»: una recomendación por alumno, en su paso, y sin agobiarle."""

from datetime import date

from src.services.equipo import para_hoy as P

HOY = date(2026, 12, 24)


def alumno(**kw):
    return {
        "nombre": "Ana García", "alta": "2026-11-01", "ultima_entrada": "2026-12-23T10:00:00Z", "camino": "en-curso",
        "semana": 7, "dias_sin_avanzar": 2, "directo_14d": {"posibles": 3, "fue": 2}, "seguir": "Over jou, 1.4 Lezen", "contactos": [], **kw,
    }


def toque(motivo, dia, resultado="enviado", canal="whatsapp", **kw):
    return {"user_id": 1, "motivo": motivo, "dia": dia, "at": dia + "T10:00:00", "resultado": resultado, "canal": canal, **kw}


def test_quien_va_bien_no_sale():
    assert P.recomendar(alumno(), HOY)["estado"] == "bien"


def test_no_entra_primero_whatsapp_luego_llamada_y_luego_direccion():
    a = alumno(ultima_entrada="2026-12-15")
    r = P.recomendar(a, HOY)
    assert (r["motivo"], r["canal"], r["paso"], r["para"]) == ("sin-entrar", "whatsapp", 1, "monitor")
    # Recién escrito: se espera.
    assert P.recomendar({**a, "contactos": [toque("sin-entrar", "2026-12-23")]}, HOY)["estado"] == "esperando"
    r = P.recomendar({**a, "contactos": [toque("sin-entrar", "2026-12-20")]}, HOY)
    assert (r["canal"], r["paso"]) == ("llamada", 2)
    r = P.recomendar({**a, "contactos": [toque("sin-entrar", "2026-12-17"), toque("sin-entrar", "2026-12-20", "no-contesta", "llamada")]}, HOY)
    assert (r["para"], r["paso"]) == ("direccion", 3)


def test_si_vuelve_a_entrar_el_caso_se_cierra_solo():
    c = [toque("sin-entrar", "2026-12-10")]
    assert P.recomendar(alumno(contactos=c), HOY)["estado"] == "bien"
    # Y si se vuelve a ir, empieza por el paso 1.
    r = P.recomendar(alumno(ultima_entrada="2026-12-16", contactos=c), HOY)
    assert (r["motivo"], r["paso"]) == ("sin-entrar", 1)


def test_dos_semanas_sin_entrar_se_empieza_por_la_llamada():
    assert P.recomendar(alumno(ultima_entrada="2026-12-08"), HOY)["canal"] == "llamada"


def test_una_sola_cosa_y_la_mas_importante():
    a = alumno(debe_pago=True, debe_desde="2026-12-20", hito=4, semana=4, dias_sin_avanzar=20)
    assert P.recomendar(a, HOY)["motivo"] == "pago"
    assert P.recomendar({**a, "debe_pago": False}, HOY)["motivo"] == "check-in"
    # Hablado hace poco: ese motivo no vuelve, y pasados tres días sale el siguiente.
    r = P.recomendar({**a, "debe_pago": False, "contactos": [toque("check-in", "2026-12-20", "hablado", "llamada")]}, HOY)
    assert r["motivo"] == "sin-avanzar"


def test_en_pausa_o_terminado_no_se_le_persigue():
    assert P.recomendar(alumno(pausa="activa", ultima_entrada="2026-11-20"), HOY)["estado"] == "pausa"
    assert P.recomendar(alumno(pausa="activa", debe_pago=True), HOY)["motivo"] == "pago"
    assert P.recomendar(alumno(camino="terminado", termina="2026-11-01", ultima_entrada="2026-11-20"), HOY)["estado"] == "bien"


def test_quedar_en_otro_dia():
    c = [toque("sin-entrar", "2026-12-18", "pospuesto", "", volver_el="2026-12-24")]
    a = alumno(ultima_entrada="2026-12-10", contactos=c)
    assert P.recomendar(a, HOY)["motivo"] == "volver"
    assert P.recomendar(a, date(2026, 12, 22)) == {"estado": "esperando", "motivo": "sin-entrar", "por_que": "Quedasteis en volver a hablar.", "hasta": "2026-12-24"}


def test_no_viene_a_clases_solo_si_hubo_y_lleva_tiempo():
    assert P.recomendar(alumno(directo_14d={"posibles": 3, "fue": 0}), HOY)["motivo"] == "sin-clases"
    assert P.recomendar(alumno(directo_14d={"posibles": 1, "fue": 0}), HOY)["estado"] == "bien"
    assert P.recomendar(alumno(directo_14d={"posibles": 3, "fue": 0}, alta="2026-12-15"), HOY)["estado"] == "bien"


def test_nuevo_y_quien_no_ha_podido_entrar():
    assert P.recomendar(alumno(alta="2026-12-23"), HOY)["motivo"] == "bienvenida"
    r = P.recomendar(alumno(alta="2026-12-22", ultima_entrada=""), HOY)
    assert (r["motivo"], r["para"]) == ("acceso", "direccion")


def test_mensajes_sin_huecos():
    for motivo, pasos in P.PASOS.items():
        assert motivo in P.MOTIVOS
        for canal, mensaje, que in pasos:
            assert que and canal in ("whatsapp", "llamada", "direccion")
            assert (canal == "direccion") == (not mensaje)
    assert set(P.PASOS) == set(P.MOTIVOS)
    for clave in P.MENSAJES:
        for s in (alumno(enlace="https://x", modulo_nuevo="el módulo 2"), {"nombre": ""}):
            for yo in ("Miguel Pérez", ""):
                t = P.rellenar(clave, s, yo, admin=False)
                assert t and "{" not in t and "—" not in t, (clave, t)
    assert "Soy Miguel, el monitor de la formación." in P.rellenar("sin-entrar-1", alumno(), "Miguel Pérez", False)
    assert "quedaste" not in P.rellenar("sin-entrar-1", {"nombre": "Ana"}, "Miguel", False)


def test_frases_y_resultados():
    assert P.frase_semana({"dias": 2, "hechas": 3, "directo": {"posibles": 2, "fue": 1}}) == "Entró 2 días, hizo 3 partes de la formación y vino a 1 de 2 en directo."
    assert P.frase_semana({}) == "No entró ni avanzó en la formación."
    assert P.frase_semana({"directo": {"posibles": 2}}) == "No entró ni vino a las clases en directo."
    assert P.frase_del_dia(["Ana G", "Luis P", "Eva R", "Pol S"]) == "Ana, Luis y 2 más"
    assert P.frase_del_dia(["Ana G", "Luis P"]) == "Ana y Luis"
    assert P.nombre_modulo("MODULE 2 - Familie & vrienden") == "el módulo 2 (Familie & vrienden)"
    c = [toque("sin-entrar", "2026-12-18"), {**toque("sin-entrar", "2026-12-19"), "user_id": 2}]
    assert P.volvieron(c, {1: ["2026-12-20"], 2: ["2026-12-01"]}, HOY) == {"escritos": 2, "volvieron": 1}


def test_la_llamada_de_la_semana_4_no_sale_meses_despues():
    toca = lambda semana: [m for m, _ in P.candidatos(alumno(hito=4, semana=semana), HOY)]  # noqa: E731
    assert "check-in" in toca(4) and "check-in" in toca(5)
    assert "check-in" not in toca(7)


def test_la_frase_no_dice_y_hizo():
    assert P.frase_semana({"dias": 3, "hechas": 5}) == "Entró 3 días e hizo 5 partes de la formación."
