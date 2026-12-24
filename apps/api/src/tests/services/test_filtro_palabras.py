"""Lo que no se deja publicar (Apple, norma 1.2)."""

import json
import re
from pathlib import Path

import pytest
from fastapi import HTTPException

from src.services.moderacion.filtro import exigir_limpio, no_se_admite


@pytest.mark.parametrize("t", ["eres un GILIPOLLAS", "¡Hijo de puta!", "Suicídate", "te voy a matar", "klootzak", "Fuck   you", "maricón."])
def test_no_pasa(t):
    assert no_se_admite(t)
    with pytest.raises(HTTPException) as e:
        exigir_limpio(t)
    assert e.value.status_code == 400 and "no se admiten" in e.value.detail


@pytest.mark.parametrize(
    "t",
    [
        "Trabajo con la computadora", "de disputa a disputar", "Mi abuelo tuvo cáncer: kanker", "¿Qué es een flikker?", "De Mongool",
        "la zorra y el lobo", "een pollepel", "Hoe gaat het?", "de hoed", "de hoek", "reputación", "matar el tiempo", "", "Hij heeft een hoofd",
    ],
)
def test_lo_normal_pasa(t):
    assert not no_se_admite(t)


def test_nada_del_curso_se_queda_fuera():
    """Un alumno puede copiar cualquier frase de las lecciones en el chat."""
    curso = (Path(__file__).parents[4] / "web/lib/exercises-app/courseData.ts").read_text(encoding="utf-8")
    malas = [x for x in re.findall(r"'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\"", curso) if no_se_admite(x[0] or x[1])]
    assert malas == []


@pytest.mark.asyncio
async def test_en_la_comunidad_se_para(db):
    from src.db.communities.communities import Community
    from src.services.communities.moderation import validate_comment_content, validate_discussion_content

    db.add(Community(id=5, org_id=1, name="General", community_uuid="community_g", public=True, creation_date="", update_date=""))
    await db.commit()
    await validate_comment_content("Hola a todos", 5, db)
    with pytest.raises(HTTPException):
        await validate_comment_content("gilipollas", 5, db)
    doc = json.dumps({"type": "doc", "content": [{"type": "paragraph", "content": [{"type": "text", "text": "eres un gilipollas"}]}]})
    with pytest.raises(HTTPException):
        await validate_discussion_content("Hola", doc, 5, db)
