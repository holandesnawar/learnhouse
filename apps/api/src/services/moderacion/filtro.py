"""
Lo que no se deja publicar (24/12/2026). Apple (norma 1.2) pide, además de
reportar y bloquear, «un método para filtrar el contenido ofensivo antes de que
se publique».

Una lista CORTA de insultos graves, odio, amenazas y sexo explícito en español,
neerlandés e inglés, por palabras enteras (nunca trozos: «computadora» no lleva
nada dentro). Es una escuela de idiomas: fuera las que también son una palabra
normal que se puede preguntar en clase (zorra, kanker, flikker, Mongool, coño).
Lo que se escape se reporta (`moderacion.py`). Cada canal puede tener además sus
propias palabras (Comunidad → el canal → Moderación).

Pasan por aquí las publicaciones, los chats y los comentarios
(`communities/moderation.py`) y los mensajes privados (`messages/direct.py`).
"""

from __future__ import annotations

import re
import unicodedata

from fastapi import HTTPException

AVISO = "Ese texto lleva palabras que no se admiten en la escuela. Cámbialo y vuelve a enviarlo."

_PALABRAS = (
    # español
    "hij[oa]s? de (la gran )?puta", "hij[oa]putas?", "putas?", "putos?", "gilipollas", "subnormal(es)?",
    "maric(on|ones|as?)", "cabron(es|a|as)?", "mal ?parid[oa]s?", "sudacas?", "negratas?", "panchit[oa]s?", "moros? de mierda",
    "follar(te|me|la|lo)?", "polla(s|zo)?", "mamada(s)?", "porno", "matate", "suicidate",
    "te voy a (matar|violar|pegar|partir la cara)", "(ojala|muerete|que) te mueras", "muerete",
    # neerlandés
    "hoer(en|enjong|enzoon|tje)?", "kankerlijers?", "kankerhoer(en)?", "teringlijers?", "tyfuslijers?", "klootzak(ken)?",
    "kutwijf", "kuthoer", "nikkers?", "ik maak je (dood|af)", "pleeg zelfmoord",
    # inglés
    "fuck (you|u|off)", "motherfuckers?", "nigg(er|a)s?", "fag(got)?s?", "cunts?", "whores?", "bitch(es)?", "cocksuckers?",
    "kill (yourself|urself)", "kys", "porn", "i will (kill|rape) you",
)
_FILTRO = re.compile(r"(?<!\w)(?:" + "|".join(_PALABRAS) + r")(?!\w)")


def _normalizar(texto: str) -> str:
    """Minúsculas, sin tildes y con un solo espacio (la «ñ» queda en «n»)."""
    sin = unicodedata.normalize("NFKD", texto or "")
    sin = "".join(c for c in sin if not unicodedata.combining(c)).lower()
    return re.sub(r"\s+", " ", sin)


def no_se_admite(texto: str) -> bool:
    """Pura, con test."""
    return bool(_FILTRO.search(_normalizar(texto)))


def exigir_limpio(texto: str) -> None:
    if no_se_admite(texto):
        raise HTTPException(status_code=400, detail=AVISO)
