"""El extracto del último mensaje de cada canal (lista de Comunidad de la app)."""
import json

from src.services.communities.engagement import extracto_ultimo


def _doc(texto="", adjuntos=None):
    d = {"type": "doc", "content": []}
    if texto:
        d["content"].append({"type": "paragraph", "content": [{"type": "text", "text": texto}]})
    if adjuntos:
        d["attachments"] = adjuntos
    return json.dumps(d)


def test_extracto_ultimo():
    assert extracto_ultimo("Mi victoria", _doc("hoy")) == "Mi victoria"
    assert extracto_ultimo("", _doc("Hoy  fui\nal médico")) == "Hoy fui al médico"
    assert extracto_ultimo("", _doc(adjuntos=[{"kind": "image"}])) == "📷 Foto"
    assert extracto_ultimo("", _doc(adjuntos=[{"kind": "audio"}])) == "🎤 Nota de voz"
    assert extracto_ultimo("", _doc(adjuntos=[{"kind": "file"}])) == "📎 Archivo"
    assert extracto_ultimo("", "") == ""
    assert len(extracto_ultimo("", _doc("a" * 400))) <= 120
    assert extracto_ultimo("", _doc("Una *negrita* aquí")) == "Una negrita aquí"


def test_sin_asteriscos_tambien_en_el_titulo():
    from src.services.communities.engagement import extracto_ultimo

    assert extracto_ultimo("Prueba de *negrita* aquí", "") == "Prueba de negrita aquí"
