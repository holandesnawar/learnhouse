"""
La cuenta de quien hace el reto (30/12/2026). Usuario: «un pequeño optin para
verificar correo y crear contraseña, y ya entran para su reto cada día».

Es una cuenta normal de la escuela SIN ser de la escuela: no se le pone en
`user_organization`, así que no es alumna, no cuenta en ningún número, no ve
cursos ni comunidad y no recibe correos de alumno. Al entrar, va a su reto
(`/auth/reto`). Si un día paga, `payments._create_paid_user` la reconoce por el
correo y la pasa a alumna con lo que ya tenía.

⚠️ El correo se confirma con el enlace que le llega (`confirmar`): hasta entonces
no se abre el día 2, y si alguien paga con un correo sin confirmar, la contraseña
de aquí se tira (la pudo poner otra persona).
⚠️ A quien ya tiene cuenta no se le toca la contraseña ni se le dice en pantalla
(se sabría quién está en la escuela): se lo cuenta el correo.
"""

from __future__ import annotations

import secrets
from datetime import datetime, timezone

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

METODO = "reto"
#: Lo que guarda `reto_semana.confirmado`: "" = no hace falta, "no" = pendiente,
#: o cuándo lo confirmó.
PENDIENTE = "no"


def fallo_clave(clave: str) -> str:
    from src.services.security.password_validation import validate_password_complexity

    r = validate_password_complexity(clave or "")
    return "" if r.is_valid else "A la contraseña le falta algo: ocho caracteres, con una mayúscula, una minúscula, un número y un símbolo."


async def crear(email: str, nombre: str, clave: str, db: AsyncSession) -> bool:
    """Crea la cuenta. False si ese correo ya tenía una (y no se toca)."""
    from src.db.users import User
    from src.security.security import security_hash_password
    from src.services.payments.payments import _derive_username

    if (await db.execute(select(User.id).where(User.email == email).limit(1))).first():
        return False
    pila, _, resto = (nombre or "").strip().partition(" ")
    ahora = str(datetime.now())
    db.add(
        User(
            user_uuid=f"user_{secrets.token_hex(16)}",
            username=_derive_username(email),
            email=email,
            first_name=pila[:80],
            last_name=resto[:80],
            password=security_hash_password(clave),
            email_verified=False,
            signup_method=METODO,
            creation_date=ahora,
            update_date=ahora,
        )
    )
    await db.commit()
    return True


def firma_de(email: str) -> str:
    from src.services.payments.enlace import firmar
    from src.services.reto.reto import DIAS_ENLACE, _secreto

    return firmar({"e": email, "t": "reto-ok"}, _secreto(), dias=DIAS_ENLACE)


async def confirmar(firma: str, db: AsyncSession) -> str:
    """Abrió el enlace de su correo: es suyo. Devuelve su enlace personal."""
    from src.db.users import User
    from src.services.payments.enlace import verificar
    from src.services.reto.reto import RetoError, _la_fila, _secreto, token_de

    datos = verificar(firma or "", _secreto()) or {}
    email = str(datos.get("e") or "") if datos.get("t") == "reto-ok" else ""
    fila = await _la_fila(email, db) if email else None
    if fila is None:
        raise RetoError("Este enlace ya no vale. Entra con tu correo y tu contraseña y te mandamos otro.", 404)
    ahora = datetime.now(timezone.utc).isoformat()
    if fila.confirmado == PENDIENTE:
        fila.confirmado = ahora
        db.add(fila)
    u = (await db.execute(select(User).where(User.email == email, User.signup_method == METODO).limit(1))).scalars().first()
    if u is not None and not u.email_verified:
        u.email_verified, u.email_verified_at = True, ahora
        db.add(u)
    await db.commit()
    return token_de(email)


def al_pagar(user) -> bool:
    """Alguien paga con un correo que venía del reto. Si no lo había confirmado,
    su contraseña deja de valer. True si ha cambiado algo."""
    from src.security.security import security_hash_password

    if user.signup_method != METODO or user.email_verified:
        return False
    user.password = security_hash_password(secrets.token_urlsafe(32))
    user.email_verified, user.email_verified_at = True, datetime.now(timezone.utc).isoformat()
    return True
