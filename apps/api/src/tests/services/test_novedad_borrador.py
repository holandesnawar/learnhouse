"""La novedad de la app, los puntos y los avisos, en borrador (07/12/2026)."""

import json

from src.services.novedades import borrador_app as B
from src.services.novedades.novedades import cuerpo_a_html, texto_plano


def test_el_cuerpo_lleva_todas_las_fotos_en_orden():
    doc = B.cuerpo("/content/orgs/org_x/novedades/")
    fotos = [n["attrs"]["src"] for n in doc["content"] if n["type"] == "media"]
    assert len(fotos) == len(B.FOTOS)
    assert fotos[0].endswith("1-app-empieza-aqui.webp")
    assert set(f.rsplit("/", 1)[1][:-5] for f in fotos) == set(B.FOTOS)


def test_se_lee_como_texto_y_como_correo():
    cuerpo = json.dumps(B.cuerpo("/content/orgs/org_x/novedades/"), ensure_ascii=False)
    assert "Pon la escuela en tu móvil" in texto_plano(cuerpo, 2000)
    html = cuerpo_a_html(cuerpo, "https://app.holandesnawar.com", "https://app.holandesnawar.com/novedades/1")
    assert 'src="https://app.holandesnawar.com/content/orgs/org_x/novedades/2-app-iphone.webp"' in html
    assert "<h2>1. Pon la escuela en tu móvil</h2>" in html


def test_estan_las_capturas_en_el_repo():
    for n in B.FOTOS:
        assert (B.CARPETA / f"{n}.webp").exists(), n
