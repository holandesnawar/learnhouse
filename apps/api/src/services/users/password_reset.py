from src.services.email.utils import en_hilo
from datetime import datetime, timezone
import json
import secrets
import logging
import redis
import string
from fastapi import HTTPException, Request
from pydantic import EmailStr
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
from src.db.organization_config import OrganizationConfig
from src.db.organizations import Organization, OrganizationRead
from src.services.orgs.orgs import get_org_default_language
from src.security.security import security_hash_password
from config.config import get_learnhouse_config
from src.services.users.emails import (
    send_password_reset_email,
    send_password_reset_email_platform,
)
from src.services.email.utils import get_base_url_from_request
from src.db.users import (
    AnonymousUser,
    PublicUser,
    User,
    UserRead,
)
from src.services.security.password_validation import validate_password_complexity


def _get_redis_connection():
    """Get Redis connection from config."""
    LH_CONFIG = get_learnhouse_config()
    redis_conn_string = LH_CONFIG.redis_config.redis_connection_string

    if not redis_conn_string:
        raise HTTPException(
            status_code=500,
            detail="Redis connection string not found",
        )

    r = redis.Redis.from_url(redis_conn_string)
    if not r:
        raise HTTPException(
            status_code=500,
            detail="Could not connect to Redis",
        )
    return r


def generate_secure_reset_code(length: int = 8) -> str:
    """
    Generate a cryptographically secure reset code.

    SECURITY: Uses secrets module for cryptographically secure random generation.
    The code is 8 characters by default, providing ~47 bits of entropy.

    Args:
        length: Length of the reset code (default: 8)

    Returns:
        str: Secure random alphanumeric code
    """
    alphabet = string.ascii_letters + string.digits
    return ''.join(secrets.choice(alphabet) for _ in range(length))


async def send_reset_password_code(
    request: Request,
    db_session: AsyncSession,
    current_user: PublicUser | AnonymousUser,
    org_id: int,
    email: EmailStr,
):
    """
    Send a password reset code to the user's email.

    SECURITY NOTES:
    - Uses cryptographically secure code generation (secrets module)
    - Returns generic message to prevent user enumeration
    - Logs attempts for security audit
    """
    # Rate limit by IP before any email lookup (prevents enumeration timing attacks)
    _ip = request.client.host if request.client else "unknown"
    ip_rate_key = f"pwd_reset_ip:{_ip}"
    try:
        _r_ip = _get_redis_connection()
        _attempts = _r_ip.incr(ip_rate_key)
        if _attempts == 1:
            _r_ip.expire(ip_rate_key, 1800)  # 30-minute window
        if _attempts > 10:
            raise HTTPException(status_code=429, detail="Demasiados intentos. Espera unos minutos e inténtalo de nuevo.")
    except HTTPException:
        raise
    except Exception:
        logging.warning("Could not check IP rate limit for password reset")

    # Get org first (public info, safe to fail explicitly)
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=400,
            detail="No encontramos tu organización. Recarga la página e inténtalo de nuevo.",
        )

    # Get user - SECURITY: Don't reveal if user exists or not
    statement = select(User).where(User.email == email)
    user = (await db_session.execute(statement)).scalars().first()

    # SECURITY FIX: Always return success message to prevent user enumeration
    # Log the attempt for security monitoring
    if not user:
        logging.info(f"Password reset requested for non-existent email: {email[:3]}***")
        # Return same message as success to prevent enumeration
        return "Si existe una cuenta con ese correo, te hemos enviado un código. Por favor, revisa tu correo"

    # Redis init
    LH_CONFIG = get_learnhouse_config()
    redis_conn_string = LH_CONFIG.redis_config.redis_connection_string

    if not redis_conn_string:
        raise HTTPException(
            status_code=500,
            detail="Redis connection string not found",
        )

    # Connect to Redis
    r = redis.Redis.from_url(redis_conn_string)

    if not r:
        raise HTTPException(
            status_code=500,
            detail="Could not connect to Redis",
        )

    # SECURITY FIX: Use cryptographically secure code generation
    # Increased from 5 to 8 characters for better entropy
    generated_reset_code = generate_secure_reset_code(length=8)

    ttl = 60 * 60 * 1  # 1 hour in seconds

    resetCodeObject = {
        "reset_code": generated_reset_code,
        "reset_code_expires": int(datetime.now().timestamp()) + ttl,
        "reset_code_type": "password_reset",
        "created_at": datetime.now().isoformat(),
        "created_by": user.user_uuid,
        "org_uuid": org.org_uuid,
    }

    # Use a deterministic key so the lookup can be done with r.get() instead of scan_iter
    r.set(
        f"pwd_reset:user:{user.user_uuid}:org:{org.org_uuid}:code:{generated_reset_code}",
        json.dumps(resetCodeObject),
        ex=ttl,
    )

    user_read = UserRead.model_validate(user)
    org_read = OrganizationRead.model_validate(org)

    org_config_stmt = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(org_config_stmt)).scalars().first()

    # Send reset code via email
    base_url = get_base_url_from_request(request)
    isEmailSent = await en_hilo(
        send_password_reset_email,
        generated_reset_code=generated_reset_code,
        user=user_read,
        organization=org_read,
        email=user_read.email,
        base_url=base_url,
        lang=get_org_default_language(org_config),
    )

    if not isEmailSent:
        logging.error(f"Failed to send password reset email to user: {user.user_uuid}")
        raise HTTPException(
            status_code=500,
            detail="No pudimos enviar el correo en este momento. Inténtalo de nuevo en unos minutos.",
        )

    logging.info(f"Password reset code sent to user: {user.user_uuid}")
    return "Si existe una cuenta con ese correo, te hemos enviado un código. Por favor, revisa tu correo"


#: Cuánto tiempo después de poner la contraseña se acepta repetir el envío.
_VENTANA_REPETIR = 24 * 60 * 60


def _misma_contrasena_reciente(user: User, new_password: str, ahora: datetime | None = None) -> bool:
    """¿La contraseña de la cuenta YA es esa y se puso hace menos de un día?
    Sirve para no dar "caducado" a quien repite el envío de crear cuenta."""
    from src.security.security import security_verify_password

    cuando = getattr(user, "password_changed_at", None)
    if not cuando or not user.password:
        return False
    if cuando.tzinfo is None:
        cuando = cuando.replace(tzinfo=timezone.utc)
    ahora = ahora or datetime.now(timezone.utc)
    if (ahora - cuando).total_seconds() > _VENTANA_REPETIR:
        return False
    try:
        return security_verify_password(new_password, user.password)
    except Exception:  # noqa: BLE001
        return False


# ── El enlace de alta (23/11/2026) ─────────────────────────────────────────
# El enlace de «crea tu contraseña» que llega tras pagar (o que se da desde
# el panel) lleva `reset_code_type = "alta"` (payments._store_reset_code) y
# vale 15 días. A diferencia del de «¿olvidaste tu contraseña?», NO se gasta
# al usarlo: se apunta cuándo se usó y sigue valiendo hasta que caduca.
#
# Por qué (usuario, 23/11): "aunque no inicie sesión la contraseña ya está
# creada; ahora, si no inician sesión, dice que no es válido y obliga a crear
# contraseña nueva". El alumno creaba su contraseña, no entraba (o se le
# cerraba la pestaña), volvía a pulsar el botón del correo y le salía
# «caducado». Ahora la pantalla pregunta antes por el enlace (`estado_enlace`)
# y, si ya se usó, le dice «ya tienes contraseña: entra», con la opción de
# poner otra con el mismo enlace si no la recuerda.


def es_de_alta(obj: dict) -> bool:
    return isinstance(obj, dict) and obj.get("reset_code_type") == "alta"


def _tras_usar(r, reset_key: str, obj: dict) -> None:
    """Un código de alta se marca como usado y sigue vivo hasta caducar; los
    demás se borran (un solo uso)."""
    if es_de_alta(obj):
        obj = dict(obj)
        obj["usado_at"] = datetime.now(timezone.utc).isoformat()
        try:
            r.set(reset_key, json.dumps(obj), keepttl=True)
            return
        except Exception:  # noqa: BLE001
            logging.exception("No se pudo marcar el enlace de alta como usado")
    r.delete(reset_key)


def estado_de_codigo(obj: dict | None, ahora: datetime | None = None) -> dict:
    """Puro: qué decir de un enlace. `obj` = lo guardado en Redis (o None)."""
    ahora_ts = int((ahora or datetime.now()).timestamp())
    if not obj:
        return {"estado": "no_valido"}
    try:
        caduca = int(obj.get("reset_code_expires") or 0)
    except (TypeError, ValueError):
        caduca = 0
    if caduca and caduca < ahora_ts:
        return {"estado": "caducado"}
    fuera = {"caduca": datetime.fromtimestamp(caduca, timezone.utc).isoformat()} if caduca else {}
    if obj.get("usado_at"):
        return {"estado": "usado", "usado_at": obj.get("usado_at"), **fuera}
    return {"estado": "valido", **fuera}


async def estado_enlace(db_session: AsyncSession, email: str, org_id: int, reset_code: str) -> dict:
    """`GET /users/reset_password/estado`: si el enlace de crear contraseña
    sirve, ya se usó o no vale. Mismo mensaje para «no existe esa cuenta» y
    «ese código no existe»: no deja averiguar quién tiene cuenta."""
    if not reset_code or not reset_code.isalnum() or len(reset_code) > 64:
        return {"estado": "no_valido"}
    org = (await db_session.execute(select(Organization).where(Organization.id == org_id))).scalars().first()
    user = (await db_session.execute(select(User).where(User.email == email))).scalars().first()
    if not org or not user:
        return {"estado": "no_valido"}
    try:
        r = _get_redis_connection()
        valor = r.get(f"pwd_reset:user:{user.user_uuid}:org:{org.org_uuid}:code:{reset_code}")
        if valor is None:
            valor = r.get(f"pwd_reset:user:{user.user_uuid}:platform:code:{reset_code}")
    except HTTPException:
        raise
    except Exception:  # noqa: BLE001
        logging.exception("No se pudo leer el estado del enlace")
        # Sin Redis no se sabe: que la pantalla deje intentarlo.
        return {"estado": "desconocido"}
    if valor is None:
        return {"estado": "no_valido"}
    try:
        obj = json.loads(valor)
    except Exception:  # noqa: BLE001
        return {"estado": "no_valido"}
    return estado_de_codigo(obj)


async def change_password_with_reset_code(
    request: Request,
    db_session: AsyncSession,
    current_user: PublicUser | AnonymousUser,
    new_password: str,
    org_id: int,
    email: EmailStr,
    reset_code: str,
):
    """
    Change password using a reset code.

    SECURITY NOTES:
    - Validates password complexity before changing
    - Uses generic error messages to prevent user/code enumeration
    - Deletes reset code after successful use (one-time use)
    """
    # Validate new password complexity first (before any DB lookups)
    validation_result = validate_password_complexity(new_password)
    if not validation_result.is_valid:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "WEAK_PASSWORD",
                "message": "La contraseña no cumple los requisitos: mínimo 8 caracteres, con mayúscula, minúscula, número y un símbolo.",
                "errors": validation_result.errors,
                "requirements": validation_result.requirements,
            },
        )

    # Get org first (public info)
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=400,
            detail="No encontramos tu organización. Recarga la página e inténtalo de nuevo.",
        )

    # Get user - SECURITY: Use generic error message
    statement = select(User).where(User.email == email)
    user = (await db_session.execute(statement)).scalars().first()

    # SECURITY FIX: Generic error message to prevent enumeration
    if not user:
        logging.warning(f"Password change attempted for non-existent email: {email[:3]}***")
        raise HTTPException(
            status_code=400,
            detail="El enlace ya no es válido o ha caducado. Pide uno nuevo en «¿Olvidaste tu contraseña?».",
        )

    # Redis init
    LH_CONFIG = get_learnhouse_config()
    redis_conn_string = LH_CONFIG.redis_config.redis_connection_string

    if not redis_conn_string:
        raise HTTPException(
            status_code=500,
            detail="Redis connection string not found",
        )

    # Connect to Redis
    r = redis.Redis.from_url(redis_conn_string)

    if not r:
        raise HTTPException(
            status_code=500,
            detail="Could not connect to Redis",
        )

    # SECURITY: Validate reset_code is strictly alphanumeric to prevent
    # Redis key injection
    if not reset_code.isalnum():
        logging.warning(f"Invalid reset code format for user: {user.user_uuid}")
        raise HTTPException(
            status_code=400,
            detail="El enlace ya no es válido o ha caducado. Pide uno nuevo en «¿Olvidaste tu contraseña?».",
        )

    # Direct deterministic key lookup — no wildcards or scan_iter needed
    reset_key = f"pwd_reset:user:{user.user_uuid}:org:{org.org_uuid}:code:{reset_code}"
    reset_code_value = r.get(reset_key)

    if reset_code_value is None:
        # El enlace ya se usó y es la MISMA contraseña de hace un rato (14/10/2026,
        # alumnos nuevos "les sale caducado y luego pueden entrar"): la pantalla
        # de crear cuenta dejaba el botón activo tras el éxito y quien lo volvía
        # a pulsar —o lo pulsaba dos veces— gastaba un código ya usado. No es un
        # error: su contraseña ya es esa. Se contesta lo mismo que la primera vez.
        # No filtra nada: para llegar aquí hay que saber ya la contraseña.
        if _misma_contrasena_reciente(user, new_password):
            logging.info(f"Reset code reused with the password just set for user: {user.user_uuid}")
            return "Tu contraseña se ha cambiado correctamente"
        logging.warning(f"Invalid reset code attempt for user: {user.user_uuid}")
        raise HTTPException(
            status_code=400,
            detail=(
                "Este enlace ya se usó o ha caducado. Si ya creaste tu contraseña, entra con ella; "
                "si no, pide uno nuevo en «¿Olvidaste tu contraseña?»."
            ),
        )

    reset_code_object = json.loads(reset_code_value)

    # Check if reset code is expired
    if reset_code_object["reset_code_expires"] < int(datetime.now().timestamp()):
        # Delete expired code
        r.delete(reset_key)
        logging.info(f"Expired reset code used for user: {user.user_uuid}")
        raise HTTPException(
            status_code=400,
            detail="El enlace ya no es válido o ha caducado. Pide uno nuevo en «¿Olvidaste tu contraseña?».",
        )

    # Change password
    user.password = security_hash_password(new_password)
    # Store as a naive UTC timestamp: the DB column is TIMESTAMP WITHOUT TIME
    # ZONE, and asyncpg rejects tz-aware datetimes for it (→ 500). The reader in
    # security/auth.py re-applies UTC when tzinfo is missing.
    user.password_changed_at = datetime.now(timezone.utc).replace(tzinfo=None, microsecond=0)
    db_session.add(user)

    await db_session.commit()
    await db_session.refresh(user)

    # Un solo uso, salvo el enlace de alta (vale 15 días: ver arriba).
    _tras_usar(r, reset_key, reset_code_object)

    logging.info(f"Password successfully changed for user: {user.user_uuid}")
    return "Tu contraseña se ha cambiado correctamente"


async def send_reset_password_code_platform(
    request: Request,
    db_session: AsyncSession,
    current_user: PublicUser | AnonymousUser,
    email: EmailStr,
):
    """
    Send a password reset code to the user's email (platform-level, no org required).

    SECURITY NOTES:
    - Uses cryptographically secure code generation (secrets module)
    - Returns generic message to prevent user enumeration
    - Logs attempts for security audit
    """
    statement = select(User).where(User.email == email)
    user = (await db_session.execute(statement)).scalars().first()

    if not user:
        logging.info(f"Password reset requested for non-existent email: {email[:3]}***")
        return "Si existe una cuenta con ese correo, te hemos enviado un código. Por favor, revisa tu correo"

    r = _get_redis_connection()

    generated_reset_code = generate_secure_reset_code(length=8)

    ttl = 60 * 60 * 1  # 1 hour in seconds

    resetCodeObject = {
        "reset_code": generated_reset_code,
        "reset_code_expires": int(datetime.now().timestamp()) + ttl,
        "reset_code_type": "password_reset",
        "created_at": datetime.now().isoformat(),
        "created_by": user.user_uuid,
    }

    # Use a deterministic key so the lookup can be done with r.get() instead of scan_iter
    r.set(
        f"pwd_reset:user:{user.user_uuid}:platform:code:{generated_reset_code}",
        json.dumps(resetCodeObject),
        ex=ttl,
    )

    user_read = UserRead.model_validate(user)

    base_url = get_base_url_from_request(request)
    isEmailSent = await en_hilo(
        send_password_reset_email_platform,
        generated_reset_code=generated_reset_code,
        user=user_read,
        email=user_read.email,
        base_url=base_url,
    )

    if not isEmailSent:
        logging.error(f"Failed to send password reset email to user: {user.user_uuid}")
        raise HTTPException(
            status_code=500,
            detail="No pudimos enviar el correo en este momento. Inténtalo de nuevo en unos minutos.",
        )

    logging.info(f"Password reset code sent to user: {user.user_uuid}")
    return "Si existe una cuenta con ese correo, te hemos enviado un código. Por favor, revisa tu correo"


async def change_password_with_reset_code_platform(
    request: Request,
    db_session: AsyncSession,
    current_user: PublicUser | AnonymousUser,
    new_password: str,
    email: EmailStr,
    reset_code: str,
):
    """
    Change password using a reset code (platform-level, no org required).

    SECURITY NOTES:
    - Validates password complexity before changing
    - Uses generic error messages to prevent user/code enumeration
    - Deletes reset code after successful use (one-time use)
    """
    validation_result = validate_password_complexity(new_password)
    if not validation_result.is_valid:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "WEAK_PASSWORD",
                "message": "La contraseña no cumple los requisitos: mínimo 8 caracteres, con mayúscula, minúscula, número y un símbolo.",
                "errors": validation_result.errors,
                "requirements": validation_result.requirements,
            },
        )

    statement = select(User).where(User.email == email)
    user = (await db_session.execute(statement)).scalars().first()

    if not user:
        logging.warning(f"Password change attempted for non-existent email: {email[:3]}***")
        raise HTTPException(
            status_code=400,
            detail="El enlace ya no es válido o ha caducado. Pide uno nuevo en «¿Olvidaste tu contraseña?».",
        )

    r = _get_redis_connection()

    if not reset_code.isalnum():
        logging.warning(f"Invalid reset code format for user: {user.user_uuid}")
        raise HTTPException(
            status_code=400,
            detail="El enlace ya no es válido o ha caducado. Pide uno nuevo en «¿Olvidaste tu contraseña?».",
        )

    # Direct deterministic key lookup — no wildcards or scan_iter needed
    reset_key = f"pwd_reset:user:{user.user_uuid}:platform:code:{reset_code}"
    reset_code_value = r.get(reset_key)

    if reset_code_value is None:
        # El enlace ya se usó y es la MISMA contraseña de hace un rato (14/10/2026,
        # alumnos nuevos "les sale caducado y luego pueden entrar"): la pantalla
        # de crear cuenta dejaba el botón activo tras el éxito y quien lo volvía
        # a pulsar —o lo pulsaba dos veces— gastaba un código ya usado. No es un
        # error: su contraseña ya es esa. Se contesta lo mismo que la primera vez.
        # No filtra nada: para llegar aquí hay que saber ya la contraseña.
        if _misma_contrasena_reciente(user, new_password):
            logging.info(f"Reset code reused with the password just set for user: {user.user_uuid}")
            return "Tu contraseña se ha cambiado correctamente"
        logging.warning(f"Invalid reset code attempt for user: {user.user_uuid}")
        raise HTTPException(
            status_code=400,
            detail=(
                "Este enlace ya se usó o ha caducado. Si ya creaste tu contraseña, entra con ella; "
                "si no, pide uno nuevo en «¿Olvidaste tu contraseña?»."
            ),
        )

    reset_code_object = json.loads(reset_code_value)

    if reset_code_object["reset_code_expires"] < int(datetime.now().timestamp()):
        r.delete(reset_key)
        logging.info(f"Expired reset code used for user: {user.user_uuid}")
        raise HTTPException(
            status_code=400,
            detail="El enlace ya no es válido o ha caducado. Pide uno nuevo en «¿Olvidaste tu contraseña?».",
        )

    user.password = security_hash_password(new_password)
    # Store as a naive UTC timestamp: the DB column is TIMESTAMP WITHOUT TIME
    # ZONE, and asyncpg rejects tz-aware datetimes for it (→ 500). The reader in
    # security/auth.py re-applies UTC when tzinfo is missing.
    user.password_changed_at = datetime.now(timezone.utc).replace(tzinfo=None, microsecond=0)
    db_session.add(user)

    await db_session.commit()
    await db_session.refresh(user)

    _tras_usar(r, reset_key, reset_code_object)

    logging.info(f"Password successfully changed for user: {user.user_uuid}")
    return "Tu contraseña se ha cambiado correctamente"
