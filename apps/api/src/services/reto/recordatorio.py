"""
El recordatorio del reto (30/12/2026): a la hora que eligió, si ese día aún no lo
ha hecho. Por el móvil si tiene los avisos activados; si no, por correo.

Lo que la persona ha elegido y lo que ya se le ha mandado, en `reto_semana.avisos`:
{"hora": 20, "zona": "Europe/Amsterdam", "no": bool, "enviados": ["2027-01-12", …]}.
Sin hora elegida no se manda nada.

Las reglas (`toca`, pura):
- Uno al día, desde su hora y hasta tres horas después, en la hora de su casa.
- Nunca el día en que se apuntó, ni si hoy ya ha hecho uno, ni sin día abierto.
- Se calla tras tres seguidos sin volver. Vuelve a empezar si hace un día.
- Sin confirmar el correo, uno solo, y para pedírselo.

⚠️ Con «correos_systeme» encendido (`ajustes.py`), los correos del reto los manda
systeme.io: de aquí sale solo el aviso al móvil. Quien lo está probando
(`prueba`) no está en systeme.io y lo recibe igual.
"""

from __future__ import annotations

import asyncio
import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Optional
from zoneinfo import ZoneInfo

from sqlalchemy import update
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.reto import RetoSemana
from src.services.reto import reto as R
from src.services.reto.cuenta import PENDIENTE

logger = logging.getLogger(__name__)

ZONA = "Europe/Amsterdam"
VENTANA = 3
SEGUIDOS = 3
#: Por vuelta (cada 5 minutos). Quien no quepa entra en la siguiente, dentro de sus 3 horas.
POR_VUELTA = 200


def zona_valida(z: Any) -> str:
    try:
        ZoneInfo(str(z))
        return str(z)[:60] if str(z) else ZONA
    except Exception:  # noqa: BLE001
        return ZONA


def leer(texto: str, respuestas: dict) -> dict:
    """Lo elegido. La hora que dijo al empezar vale hasta que la cambie. Pura."""
    try:
        d = json.loads(texto or "{}")
    except (ValueError, TypeError):
        d = {}
    d = d if isinstance(d, dict) else {}
    hora = d.get("hora", respuestas.get("hora"))
    return {
        "hora": int(hora) if str(hora).isdigit() and 0 <= int(hora) <= 23 else None,
        "zona": zona_valida(d.get("zona") or ZONA),
        "no": d.get("no") is True,
        "enviados": [str(x)[:10] for x in d.get("enviados") or []][-14:],
    }


def toca(a: dict, inicio: str, hechos: dict[int, str], apuntado: str, sin_confirmar: bool, ahora: datetime) -> int:
    """El día que se le recuerda ahora, o 0. Pura."""
    if a["no"] or a["hora"] is None or len(hechos) >= R.DIAS:
        return 0
    aqui = ahora.astimezone(ZoneInfo(a["zona"]))
    if not a["hora"] <= aqui.hour < a["hora"] + VENTANA:
        return 0
    hoy = ahora.astimezone(ZoneInfo(ZONA)).date().isoformat()
    en_casa = aqui.date().isoformat()

    def dia_de(iso: str) -> str:
        try:
            return datetime.fromisoformat(iso).astimezone(ZoneInfo(a["zona"])).date().isoformat()
        except (ValueError, TypeError):
            return ""

    if en_casa in a["enviados"] or dia_de(apuntado) == en_casa or any(dia_de(x) == en_casa for x in hechos.values()):
        return 0
    n = R.siguiente(hechos, inicio, hoy)
    if n in hechos or not R.esta_abierto(inicio, n, hoy):
        return 0
    ultimo = max([dia_de(x) for x in hechos.values()] or [""])
    callados = [x for x in a["enviados"] if x > ultimo]
    if len(callados) >= (1 if sin_confirmar and n > 1 else SEGUIDOS):
        return 0
    return n


async def guardar(token: str, db: AsyncSession, hora: Optional[int], zona: str = "", todo: bool = False) -> dict:
    """Cambiar la hora, o quitarlo (`hora` None)."""
    email = R.email_de(token)
    fila = await R._la_fila(email, db) if email else None
    if fila is None:
        raise R.RetoError("Este enlace ya no vale.", 404)
    a = leer(fila.avisos, R.limpiar_respuestas(_respuestas(fila)))
    if hora is None:
        a["no"] = True
    elif 0 <= hora <= 23:
        a.update(hora=hora, no=False)
    else:
        raise R.RetoError("Esa hora no vale")
    if zona:
        a["zona"] = zona_valida(zona)
    fila.avisos = json.dumps(a)
    db.add(fila)
    await db.commit()
    await db.refresh(fila)
    return R.vista(fila, todo, videos=await R._videos(db))


def _respuestas(fila: RetoSemana) -> dict:
    try:
        d = json.loads(fila.respuestas or "{}")
    except (ValueError, TypeError):
        return {}
    return d if isinstance(d, dict) else {}


def texto_de(n: int, dia: dict, nombre: str, sin_confirmar: bool) -> dict:
    """Lo que dice el aviso y el correo de ese día. Pura."""
    if sin_confirmar and n > 1:
        return {
            "titulo": "Confirma tu correo",
            "corto": "Y se abre el día 2.",
            "asunto": "El día 2 te está esperando",
            "texto": f"Hola {nombre}:\n\nEl día 1 ya lo tienes. Para abrir el 2 solo falta que confirmes tu correo.\n\n[boton]\n\nRida",
            "boton": "Confirmar mi correo",
        }
    aprendes = str(dia.get("aprendes") or "")
    return {
        "titulo": f"Día {n}: {dia['titulo'].lower()}",
        "corto": f"{aprendes} Diez minutos.".strip(),
        "asunto": f"Día {n}: {dia['titulo'].lower()}",
        "texto": f"Hola {nombre}:\n\n{'Hoy empieza tu reto. ' if n == 1 else ''}Hoy te toca el día {n}. {aprendes}\n\nSon diez minutos.\n\n[boton]\n\nRida",
        "boton": f"Encender el día {n}",
    }


def _mandar_correo(email: str, nombre: str, t: dict, sin_confirmar: bool) -> None:
    from src.services.reto.cuenta import firma_de
    from src.services.users.emails import _school_url, send_carta_ebook_email

    token = R.token_de(email)
    url = f"{_school_url()}/auth/reto?" + (f"ok={firma_de(email)}" if sin_confirmar else f"t={token}")
    send_carta_ebook_email(
        email,
        t["asunto"],
        t["texto"],
        botones=[("boton", t["boton"], url)],
        baja_url=f"{_school_url()}/api/v1/reto/baja/{token}",
        por_que="Te lo recordamos a la hora que elegiste en tu reto de 7 días.",
        baja_texto="No me lo recuerdes más",
    )


async def _por_el_movil(email: str, t: dict, hoy: str, db: AsyncSession, ahora: datetime) -> bool:
    """True si le ha llegado al menos a un móvil suyo."""
    from src.db.users import User
    from src.services.avisos_movil.avisos_movil import avisar_usuario

    uid = (await db.execute(select(User.id).where(User.email == email).limit(1))).scalars().first()
    if not uid:
        return False
    r = await avisar_usuario(int(uid), "reto7", t["titulo"], t["corto"], "/auth/reto", f"reto7:{hoy}", db, ahora=ahora)
    return bool(r.get("enviados"))


async def vuelta(db: AsyncSession, ahora: Optional[datetime] = None) -> dict:
    """Cada 5 minutos (`core/events/events.py`)."""
    from src.services.reto.ajustes import ajustes

    ahora = ahora or datetime.now(timezone.utc)
    # Pasada la semana y tres recordatorios sin volver, no hay nada que mirar.
    corte = (ahora.date() - timedelta(days=30)).isoformat()
    filas = (await db.execute(select(RetoSemana).where(RetoSemana.inicio >= corte, RetoSemana.inicio <= ahora.date().isoformat()))).scalars().all()
    tocan = []
    for f in filas:
        a = leer(f.avisos, R.limpiar_respuestas(_respuestas(f)))
        sin = f.confirmado == PENDIENTE
        n = toca(a, f.inicio, R.leer_hechos(f.hechos), f.created_at, sin, ahora)
        if n:
            tocan.append((f.id, f.email, f.nombre, f.avisos, a, sin and n > 1, n, f.prueba, _respuestas(f)))
    salida = {"movil": 0, "correo": 0}
    if not tocan:
        return salida
    en_systeme = (await ajustes(db))["correos_systeme"]
    for ident, email, nombre, crudo, a, sin, n, prueba, respuestas in tocan[:POR_VUELTA]:
        try:
            hoy = ahora.astimezone(ZoneInfo(a["zona"])).date().isoformat()
            # Primero la marca y luego el envío: si hay dos escuelas a la vez (un
            # despliegue), solo una cambia la fila.
            nuevo = json.dumps({**a, "enviados": (a["enviados"] + [hoy])[-14:]})
            r = await db.execute(update(RetoSemana).where(RetoSemana.id == ident, RetoSemana.avisos == crudo).values(avisos=nuevo))
            await db.commit()
            if not r.rowcount:
                continue
            pila = (nombre or "").split(" ")[0]
            t = texto_de(n, R.armar(nombre, respuestas)[n - 1], pila, sin)
            if not sin and await _por_el_movil(email, t, hoy, db, ahora):
                salida["movil"] += 1
            elif prueba or not en_systeme:
                await R.en_hilo(_mandar_correo, email, nombre, t, sin)
                salida["correo"] += 1
                await asyncio.sleep(0.6)  # Resend deja dos por segundo
        except Exception as exc:  # noqa: BLE001
            logger.warning("Reto: recordatorio sin mandar (%s)", type(exc).__name__)
            await db.rollback()
    return salida


async def baja(token: str, db: AsyncSession) -> bool:
    try:
        await guardar(token, db, None)
        return True
    except R.RetoError:
        return False
