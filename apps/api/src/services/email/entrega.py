"""
¿Llegó el correo? (03/12/2026)

Usuario: «nunca más enviar un ebook ni recurso a través de nuestro mail, hay
mucha gente que no lo recibió ni en spam… para pagos a plazos, ¿cómo sé lo que
le ha llegado a Andrés?». `email_log.ok` solo dice que Resend ACEPTÓ el correo,
no que llegara. Resend sí sabe qué pasó después: cada correo enviado tiene un
id (`email_log.proveedor_id`, desde el 03/12/2026) y `GET /emails/{id}` da su
último paso (`last_event`): entregado al servidor de correo de la persona,
rebotó, lo marcó como spam, sigue en cola…

Ojo: «entregado» es que su servidor (Gmail, Outlook…) lo aceptó. Puede estar
en la carpeta de spam: eso no lo sabe nadie más que esa persona.

Se pregunta solo por pocos correos (los de cobro de Pagos a plazos), en un
hilo, y se guarda en memoria: lo que ya no va a cambiar (entregado, rebotó,
spam) para siempre; lo demás, 10 minutos.
"""

from __future__ import annotations

import logging
import time
from typing import Iterable

logger = logging.getLogger(__name__)

FINALES = {"delivered", "bounced", "complained", "opened", "clicked", "failed", "canceled"}
TEXTOS = {
    "delivered": "Entregado",
    "opened": "Entregado (lo abrió)",
    "clicked": "Entregado (pulsó el botón)",
    "bounced": "Rebotó: no llegó",
    "complained": "Lo marcó como spam",
    "delivery_delayed": "Con retraso",
    "sent": "Enviado, sin confirmar",
    "queued": "En cola",
    "scheduled": "Programado",
    "failed": "No salió",
    "canceled": "Cancelado",
}
MALOS = {"bounced", "complained", "failed", "canceled"}

_CACHE: dict[str, tuple[float, str]] = {}
_TTL = 600.0


def texto_de(evento: str) -> str:
    """Pura: el último paso de Resend, en cristiano."""
    return TEXTOS.get((evento or "").strip().lower(), "No se sabe")


def _pedir(ids: list[str]) -> dict[str, str]:
    import resend

    from config.config import get_learnhouse_config

    mailing = get_learnhouse_config().mailing_config
    if getattr(mailing, "email_provider", "") == "smtp" or not getattr(mailing, "resend_api_key", ""):
        return {}
    resend.api_key = mailing.resend_api_key
    salida: dict[str, str] = {}
    for i in ids:
        try:
            r = resend.Emails.get(i)
            evento = str((r.get("last_event") if isinstance(r, dict) else getattr(r, "last_event", "")) or "")
            salida[i] = evento
        except Exception as exc:  # noqa: BLE001
            logger.info("Resend no dio el estado del correo %s: %s", i, exc)
    return salida


async def estados(ids: Iterable[str], tope: int = 60) -> dict[str, str]:
    """{id: último paso de Resend}. Nunca lanza: lo que no se sepa, no sale."""
    import asyncio

    ahora = time.time()
    salida: dict[str, str] = {}
    faltan: list[str] = []
    for i in dict.fromkeys(x for x in ids if x):
        guardado = _CACHE.get(i)
        if guardado and (guardado[1] in FINALES or ahora - guardado[0] < _TTL):
            salida[i] = guardado[1]
        else:
            faltan.append(i)
    if faltan:
        try:
            nuevos = await asyncio.to_thread(_pedir, faltan[:tope])
        except Exception:  # noqa: BLE001
            logger.exception("No se pudo preguntar a Resend")
            nuevos = {}
        for i, e in nuevos.items():
            _CACHE[i] = (ahora, e)
            salida[i] = e
    return salida
