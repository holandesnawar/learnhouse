"""Las páginas sueltas con la marca (`services/utils/pagina_aviso.py`)."""

from src.services.utils.pagina_aviso import pagina_aviso


def test_escapa_y_lleva_el_boton():
    r = pagina_aviso("Hola <b>", 'Texto "raro"', "Entrar", "https://x.nl/?a=1&b=2", status_code=410)
    cuerpo = r.body.decode()
    assert r.status_code == 410
    assert "Hola &lt;b&gt;" in cuerpo and "<b>" not in cuerpo
    assert 'href="https://x.nl/?a=1&amp;b=2" class="b">Entrar</a>' in cuerpo and "<form" not in cuerpo


def test_la_baja_va_por_post():
    cuerpo = pagina_aviso("¿Seguro?", "x", "Darme de baja", accion="/api/v1/x").body.decode()
    assert '<form method="post" action="/api/v1/x">' in cuerpo
    assert "class=\"b\"" not in pagina_aviso("Sin botón", "x").body.decode()


def test_el_titulo_en_dos_tonos():
    cuerpo = pagina_aviso("Este enlace|ya no vale.", "x").body.decode()
    assert "<h1>Este enlace <span>ya no vale.</span></h1>" in cuerpo
    assert "<title>Este enlace ya no vale. · Holandés Nawar</title>" in cuerpo
