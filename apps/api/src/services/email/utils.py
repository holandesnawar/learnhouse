import logging
import os
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from contextvars import ContextVar
from typing import Optional
from urllib.parse import urlparse

from pydantic import EmailStr
from fastapi import Request
import resend
from config.config import get_learnhouse_config

logger = logging.getLogger(__name__)

# El bucle de la API, para quien manda un correo desde un hilo (`en_hilo`):
# así `_apuntar_correo` puede seguir guardando el envío en `email_log`.
_BUCLE_PRINCIPAL: ContextVar = ContextVar("bucle_principal_correo", default=None)


async def en_hilo(fn, /, *args, **kwargs):
    """Ejecuta `fn` (síncrona: mandar un correo, hablar con Stripe) en un hilo
    aparte y espera su resultado sin parar la escuela.

    La API es UN solo proceso con UN bucle: una llamada síncrona a Resend,
    SMTP o Stripe dentro de una ruta async congela TODAS las peticiones de
    todos mientras espera la respuesta (segundos si el servicio va lento).
    Con esto, solo espera quien la pidió.

    Es `asyncio.to_thread` más una cosa: deja apuntado el bucle principal, para
    que el registro del correo (`_apuntar_correo`) se pueda programar desde el
    hilo. El resto del contexto (los textos de `usar_textos`, por ejemplo)
    viaja igual que con `to_thread`: se copia el contexto entero. Las
    excepciones salen tal cual, como si se hubiera llamado directamente.
    """
    import asyncio
    import contextvars
    import functools

    bucle = asyncio.get_running_loop()
    ctx = contextvars.copy_context()
    ctx.run(_BUCLE_PRINCIPAL.set, bucle)
    return await bucle.run_in_executor(None, functools.partial(ctx.run, fn, *args, **kwargs))


def _is_allowed_base_url(url: str) -> bool:
    """Validate that a URL is an allowed origin for email links."""
    config = get_learnhouse_config()
    url_stripped = url.rstrip("/")

    # In single tenancy, the operator's host is authoritative — accept any
    # http(s) URL with a non-empty hostname. The VPS may be reachable on a
    # domain the operator hasn't enumerated in `allowed_origins`, and that's
    # the entire point of the single mode.
    if config.hosting_config.tenancy == "single":
        parsed = urlparse(url_stripped)
        if (
            parsed.scheme in ("http", "https")
            and parsed.hostname
            and not parsed.hostname.startswith(".")
        ):
            return True
        return False

    allowed_origins = config.hosting_config.allowed_origins

    # Check against configured allowed origins
    for allowed in allowed_origins:
        if url_stripped == allowed.rstrip("/"):
            return True

    # Check against allowed_regexp if configured
    import re
    allowed_regexp = config.hosting_config.allowed_regexp
    if allowed_regexp:
        try:
            if re.fullmatch(allowed_regexp, url_stripped):
                return True
        except re.error:
            pass

    # Check against LEARNHOUSE_PLATFORM_URL (the main platform, e.g. https://www.learnhouse.app)
    platform_url = os.environ.get("LEARNHOUSE_PLATFORM_URL", "").rstrip("/")
    if platform_url:
        parsed_url = urlparse(url_stripped)
        parsed_platform = urlparse(platform_url)
        # Normalize: strip www. from both hostnames for comparison
        url_host = (parsed_url.hostname or "").removeprefix("www.")
        platform_host = (parsed_platform.hostname or "").removeprefix("www.")
        if url_host and url_host == platform_host and parsed_url.scheme == "https":
            return True

    # In development mode, allow localhost
    if config.general_config.development_mode:
        parsed = urlparse(url_stripped)
        if parsed.hostname in ("localhost", "127.0.0.1"):
            return True

    return False


async def get_org_signup_base_url(
    org_slug: str,
    request: Request,
    db_session=None,
    org_id: Optional[int] = None,
) -> str:
    """
    Return the org-scoped frontend base URL for invitation / signup links.

    Branches on tenancy:

    - tenancy == "single": always use the URL the request came in on. Same
      code path serves localhost dev and self-hosted VPS deployments — there
      is no subdomain concept and no custom-domain table to consult.
    - tenancy == "multi":
        1. If ``db_session`` and ``org_id`` are supplied, prefer the org's
           verified custom domain (primary first). Using the generic
           subdomain for orgs that have a custom domain would be cross-origin
           to the user's existing session on the custom domain.
        2. Else fall back to ``{slug}.{hosting_config.domain}``.
        3. Misconfigured (no domain or localhost) → request-derived URL.
    """
    config = get_learnhouse_config()

    if config.hosting_config.tenancy == "single":
        return get_base_url_from_request(request)

    scheme = "https" if config.hosting_config.ssl else "http"

    if db_session is not None and org_id is not None:
        custom_domain = await _get_primary_verified_custom_domain(db_session, org_id)
        if custom_domain:
            return f"{scheme}://{custom_domain}"

    base_domain = (config.hosting_config.domain or "").strip().rstrip("/")
    if not base_domain or "localhost" in base_domain:
        return get_base_url_from_request(request)

    return f"{scheme}://{org_slug}.{base_domain}"


async def _get_primary_verified_custom_domain(db_session, org_id: int) -> Optional[str]:
    """Return the org's primary verified custom domain, or any verified one."""
    try:
        from sqlmodel import select
        from src.db.custom_domains import CustomDomain

        primary = (await db_session.execute(
            select(CustomDomain).where(
                CustomDomain.org_id == org_id,
                CustomDomain.status == "verified",
                CustomDomain.primary == True,  # noqa: E712
            )
        )).scalars().first()
        if primary:
            return primary.domain

        any_verified = (await db_session.execute(
            select(CustomDomain).where(
                CustomDomain.org_id == org_id,
                CustomDomain.status == "verified",
            )
        )).scalars().first()
        return any_verified.domain if any_verified else None
    except Exception:
        logger.exception("Failed to look up custom domain for org %s", org_id)
        return None


def get_base_url_from_request(request: Request) -> str:
    """
    Extract the base URL from a FastAPI request.

    Uses the Origin or Referer header to determine the frontend URL,
    but validates against allowed origins to prevent open redirect.

    Args:
        request: FastAPI Request object

    Returns:
        Base URL string (e.g., "https://myorg.example.com")
    """
    # Try Origin header first
    origin = request.headers.get("origin")
    if origin:
        candidate = origin.rstrip("/")
        if _is_allowed_base_url(candidate):
            return candidate
        logger.warning("Rejected untrusted Origin header for email URL: %s", candidate)

    # Try Referer header as fallback
    referer = request.headers.get("referer")
    if referer:
        parsed = urlparse(referer)
        candidate = f"{parsed.scheme}://{parsed.netloc}"
        if _is_allowed_base_url(candidate):
            return candidate
        logger.warning("Rejected untrusted Referer header for email URL: %s", candidate)

    # Fall back to configured frontend_domain (preferred over raw request URL
    # which would point to the API server, not the frontend)
    config = get_learnhouse_config()
    frontend_domain = config.hosting_config.frontend_domain
    if frontend_domain:
        scheme = "https" if config.hosting_config.ssl else "http"
        return f"{scheme}://{frontend_domain}"

    # Last resort: construct from request URL
    return f"{request.url.scheme}://{request.url.netloc}"


def send_email(to: EmailStr, subject: str, body: str, dry_run: bool = False, reply_to: str = "", adjuntos: Optional[list[dict]] = None):
    """Con dry_run=True no envía nada: devuelve el HTML ya montado.

    Es lo que permite previsualizar en el panel cualquier correo automático
    exactamente como le llega al alumno, sin mandárselo a nadie.

    `reply_to`: a dónde va la respuesta si la persona contesta (sin él, al
    noreply del remitente, que nadie lee). Lo usa el correo de Rida al
    reservar una llamada (`services/contactos/correo_reserva.py`).

    `adjuntos`: [{"nombre", "tipo", "texto"}], archivos de texto (el evento de
    calendario de una reunión del equipo).
    """
    from fastapi import HTTPException

    if dry_run:
        return {"subject": subject, "html": body}

    lh_config = get_learnhouse_config()
    mailing = lh_config.mailing_config
    sender = remitente(mailing.system_email_address)

    # Resend (and most providers) require a plain `email@example.com` string.
    # Pydantic's EmailStr is a str subclass, but third-party JSON serializers
    # can mis-handle it — coerce to a stripped plain str and validate shape
    # so a malformed stored email surfaces here rather than as an opaque
    # provider 4xx.
    to_addr = str(to).strip()
    # Quien solo dejó su teléfono tiene un correo provisional: nunca se le escribe.
    from src.services.contactos.asesor import es_provisional

    if es_provisional(to_addr):
        logger.info("Correo sin mandar: esa persona solo dejó su teléfono")
        return {"id": ""}
    if not to_addr or "@" not in to_addr:
        logger.error("Refusing to send email: invalid recipient %r", to)
        raise HTTPException(status_code=400, detail="Invalid recipient email address")

    try:
        if mailing.email_provider == "smtp":
            resultado = _send_email_smtp(sender, to_addr, subject, body, mailing, reply_to, adjuntos)
        else:
            resultado = _send_email_resend(sender, to_addr, subject, body, mailing, reply_to, adjuntos)
    except Exception:
        _apuntar_correo(to_addr, subject, ok=False)
        raise
    proveedor_id = ""
    try:
        proveedor_id = str((resultado or {}).get("id") or "")[:80] if isinstance(resultado, dict) else str(getattr(resultado, "id", "") or "")[:80]
    except Exception:  # noqa: BLE001
        proveedor_id = ""
    _apuntar_correo(to_addr, subject, ok=True, proveedor_id=proveedor_id)
    return resultado


NOMBRE_REMITENTE = "Holandés Nawar"


def remitente(direccion: str, nombre: str = "") -> str:
    """El «De:» de todos los correos de la escuela: «Holandés Nawar» y la
    dirección de envío (06/11/2026: el correo de Rida llegaba solo con
    noreply@… y sin nombre). Pura.

    - El nombre va ENTRE COMILLAS (`"Holandés Nawar" <noreply@…>`): es la forma
      que no deja dudas a Resend ni a los programas de correo con la tilde.
    - Si la variable de la dirección trae ya un nombre («Algo <noreply@…>»),
      se queda solo con la dirección: si no, saldría «Holandés Nawar <Algo
      <noreply@…>>», que no es una dirección válida y el nombre se pierde.
    - `LEARNHOUSE_SYSTEM_EMAIL_NAME` cambia el nombre sin tocar código."""
    import os
    from email.utils import parseaddr

    direccion = parseaddr(str(direccion or "").strip())[1] or str(direccion or "").strip()
    nombre = (nombre or os.environ.get("LEARNHOUSE_SYSTEM_EMAIL_NAME") or NOMBRE_REMITENTE).strip()
    nombre = nombre.replace('"', "").replace("\\", "").replace("\n", " ").replace("\r", " ").strip()
    return f'"{nombre}" <{direccion}>' if nombre else direccion


def _apuntar_correo(to: str, subject: str, ok: bool, proveedor_id: str = "") -> None:
    """Deja constancia del correo en `email_log`, para el historial del
    cliente en el panel. En blando y sin bloquear: `send_email` es síncrona y
    la llaman desde rutas async, así que se apunta en una tarea aparte del
    bucle que ya está corriendo. Si no hay bucle (un script suelto), no se
    apunta y ya: el correo importa más que su registro."""
    import asyncio

    try:
        bucle = asyncio.get_running_loop()
        en_otro_hilo = False
    except RuntimeError:
        # Desde un hilo (`en_hilo`): se programa en el bucle de la API.
        bucle = _BUCLE_PRINCIPAL.get()
        en_otro_hilo = True
        if bucle is None or bucle.is_closed():
            return

    async def _guardar():
        try:
            from datetime import datetime, timezone

            from src.core.events.database import _async_session_factory
            from src.db.panel_negocio import EmailLog

            async with _async_session_factory() as db:
                db.add(
                    EmailLog(
                        email=to.strip().lower()[:255],
                        asunto=(subject or "")[:300],
                        ok=ok,
                        created_at=datetime.now(timezone.utc).isoformat(),
                        proveedor_id=proveedor_id,
                    )
                )
                await db.commit()
        except Exception:  # noqa: BLE001
            logger.warning("No se pudo apuntar el correo a %s", to, exc_info=True)

    if en_otro_hilo:
        try:
            bucle.call_soon_threadsafe(lambda: bucle.create_task(_guardar()))
        except RuntimeError:  # el bucle se cerró entretanto
            pass
    else:
        bucle.create_task(_guardar())


def _send_email_resend(sender: str, to: str, subject: str, body: str, mailing, reply_to: str = "", adjuntos: Optional[list[dict]] = None):
    from fastapi import HTTPException
    resend.api_key = mailing.resend_api_key
    datos = {
        "from": sender,
        "to": [to],
        "subject": subject,
        "html": body,
    }
    if reply_to:
        datos["reply_to"] = [reply_to]
    if adjuntos:
        import base64

        datos["attachments"] = [
            {"filename": a["nombre"], "content": base64.b64encode(a["texto"].encode()).decode(), "content_type": a["tipo"]} for a in adjuntos
        ]
    try:
        return resend.Emails.send(datos)
    except Exception as e:
        logger.error("Resend email failed to %s: %s", to, e, exc_info=True)
        raise HTTPException(status_code=503, detail="Email service temporarily unavailable")


_SMTP_TIMEOUT = 15


def _send_email_smtp(sender: str, to: str, subject: str, body: str, mailing, reply_to: str = "", adjuntos: Optional[list[dict]] = None):
    from fastapi import HTTPException
    msg = MIMEMultipart("mixed" if adjuntos else "alternative")
    from email.utils import formataddr, parseaddr

    nombre, direccion = parseaddr(sender)
    msg["From"] = formataddr((nombre, direccion)) if nombre else direccion
    msg["To"] = to
    msg["Subject"] = subject
    if reply_to:
        msg["Reply-To"] = reply_to
    msg.attach(MIMEText(body, "html"))
    for a in adjuntos or []:
        parte = MIMEText(a["texto"], a["tipo"].split(";")[0].split("/")[-1], "utf-8")
        parte.add_header("Content-Disposition", "attachment", filename=a["nombre"])
        msg.attach(parte)

    server = None
    try:
        if mailing.smtp_use_tls:
            server = smtplib.SMTP(mailing.smtp_host, mailing.smtp_port, timeout=_SMTP_TIMEOUT)
            server.starttls()
        else:
            server = smtplib.SMTP(mailing.smtp_host, mailing.smtp_port, timeout=_SMTP_TIMEOUT)

        if mailing.smtp_username and mailing.smtp_password:
            server.login(mailing.smtp_username, mailing.smtp_password)

        server.sendmail(mailing.system_email_address, to, msg.as_string())
        return {"id": None, "to": to}
    except smtplib.SMTPException as e:
        logger.error("SMTP error sending to %s: %s", to, e, exc_info=True)
        raise HTTPException(status_code=503, detail="Email service error")
    except OSError as e:
        logger.error("SMTP connection error to %s:%s: %s", mailing.smtp_host, mailing.smtp_port, e, exc_info=True)
        raise HTTPException(status_code=503, detail="Email service unavailable")
    finally:
        if server is not None:
            try:
                server.quit()
            except Exception:
                pass

