"""Los correos llevan el logo nuevo, y sus imágenes existen de verdad en la web."""

from pathlib import Path

from src.services.messages import direct
from src.services.users import emails as E

PUBLICO = Path(__file__).resolve().parents[4] / "web" / "public"


def test_las_imagenes_de_los_correos_son_png_que_existen():
    for url in (E.BANNER_URL, E.LOGO_URL):
        assert url.startswith(E.ACADEMY_URL + "/nawar-")
        archivo = PUBLICO / url.rsplit("/", 1)[1]
        assert archivo.read_bytes()[:4] == b"\x89PNG", archivo


def test_ningun_correo_lleva_ya_el_logo_antiguo():
    for html in (E._email_layout("t", "<p>x</p>"), E._carta_layout("t", "<p>x</p>")):
        assert "cloudfront" not in html
        # El mismo banner en todos, también en las cartas (27/12/2026).
        assert html.count(E.BANNER_URL) == 1


def test_la_cara_del_equipo_existe():
    assert (PUBLICO / direct.ICONO_ESCUELA.lstrip("/")).exists()


def test_los_botones_aguantan_el_modo_oscuro():
    boton = f'<a href="https://x.nl" class="brand-btn" style="{E.STYLES["button"]}">\n  Entrar\n</a>'
    for html in (E._email_layout("t", boton), E._carta_layout("t", boton)):
        assert f"linear-gradient({E.MARINO}, {E.MARINO})" in html
        assert html.count('class="gm-a"') == 1 and ">Entrar</span></span></a>" in html
        assert 'class="cuerpo"' in html and "u + .cuerpo .gm-b" in html
