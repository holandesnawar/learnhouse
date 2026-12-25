"""Shared search-term normalization helpers.

Kept in its own module so any service that builds a LIKE/ILIKE pattern can
reuse it without pulling in `services/search/search.py` (which itself depends
on `services/courses/courses.py`, creating a cycle if imported the other way).
"""

import unicodedata
from typing import Optional


# Escape character used by `build_like_pattern` when emitting `\%` / `\_` / `\\`.
# Pass this to `column.ilike(pattern, escape=LIKE_ESCAPE_CHAR)` so the database
# treats the escaped sequence as a literal — without it, `\%` is read as
# (literal `\`) + (wildcard `%`) and our escape function is purely cosmetic.
LIKE_ESCAPE_CHAR = "\\"


def normalize_search_term(query: Optional[str]) -> str:
    """Normalize a user-supplied search term for consistent matching.

    Stored text and the query can otherwise differ in unicode form (NFC vs
    NFD), making emoji with modifiers (skin tones, ZWJ family sequences) and
    accented characters silently fail to match under LIKE/ILIKE. NFC on both
    sides — plus a strip — keeps the comparison consistent.
    """
    if not query:
        return ""
    return unicodedata.normalize("NFC", query).strip()


def escape_like_wildcards(query: str) -> str:
    """Escape SQL LIKE wildcards so user input can't be interpreted as a pattern.

    Order matters: backslash must be escaped first, otherwise `%` -> `\\%`
    would itself be re-escaped to `\\\\%` on the next pass.
    """
    return query.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def build_like_pattern(query: Optional[str]) -> str:
    """Normalize, escape, and wrap a term as a substring LIKE/ILIKE pattern."""
    return f"%{escape_like_wildcards(normalize_search_term(query))}%"


# Letras con tilde → sin ella, también en mayúscula (el `lower` de algunas bases
# de datos solo baja las letras inglesas).
_TILDES = [(c, unicodedata.normalize("NFD", c)[0].lower()) for c in "áéíóúàèìòùäëïöüâêîôûñçÁÉÍÓÚÀÈÌÒÙÄËÏÖÜÂÊÎÔÛÑÇ"]


def _plano(columna):
    from sqlalchemy import func

    for con, sin in _TILDES:
        columna = func.replace(columna, con, sin)
    return func.lower(columna)


def busca_persona(query: Optional[str]):
    """Condiciones para encontrar a una persona de `User` como se escribe de
    verdad: «marta ruiz», «ruiz marta» o «lucia» para «Lucía». Cada palabra
    tiene que estar en su nombre, apellidos, usuario o correo. Lista para
    `statement.where(*busca_persona(q))`; vacía si no se ha escrito nada.

    Hasta el 25/12/2026 se buscaba el texto entero en cada campo suelto, y
    «nombre apellido» no encontraba a nadie."""
    from sqlalchemy import func

    from src.db.users import User

    vacio = lambda c: func.coalesce(c, "")  # noqa: E731
    todo = _plano(
        vacio(User.first_name) + " " + vacio(User.last_name) + " " + vacio(User.username) + " " + vacio(User.email)  # type: ignore[operator]
    )
    limpio = "".join(c for c in unicodedata.normalize("NFD", normalize_search_term(query)) if unicodedata.category(c) != "Mn").lower()
    return [todo.like(f"%{escape_like_wildcards(p)}%", escape=LIKE_ESCAPE_CHAR) for p in limpio.split()]
