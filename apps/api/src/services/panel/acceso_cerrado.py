"""
«Parar acceso» desde la ficha del alumno (17/12/2026).

Pedido del usuario: «necesito un botón en ficha para parar acceso, que pueda
elegir con o sin confirmación yo». Un administrador cierra a mano el acceso de
un alumno (devolución, baja, impago que no espera a la regla de los plazos) y
elige si se le manda o no un correo avisándole.

Qué cierra: lo mismo que la pausa por plazos (`payments/pausa.py`): la
formación y las clases en directo (todo lo que pasa por un curso, y la lista
de cursos). La comunidad, los mensajes y las consultas siguen abiertos, para
que pueda escribir al equipo. Para echar a alguien del todo: Panel → Usuarios
→ quitarlo de la escuela.

Dónde se guarda: org_config `acceso_cerrado` = {user_id: {at, por, motivo,
avisado}}. Se lee una vez por minuto (la API es un solo proceso) y se olvida al
cambiarlo. Solo a cuentas que en la escuela son alumno y nada más: al equipo
no se le cierra así.
"""

from __future__ import annotations

import logging
import time
from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import HTTPException
from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

CLAVE = "acceso_cerrado"
_cache: dict[str, Any] = {"t": 0.0, "datos": {}}
DURA_SEG = 60


def olvidar() -> None:
    _cache["t"] = 0.0


def limpiar(datos: Any) -> dict[str, dict]:
    """Lo guardado, sano. Pura."""
    if not isinstance(datos, dict):
        return {}
    salida: dict[str, dict] = {}
    for k, v in datos.items():
        if str(k).isdigit() and isinstance(v, dict) and v.get("at"):
            salida[str(k)] = {
                "at": str(v.get("at")),
                "por": str(v.get("por") or ""),
                "motivo": str(v.get("motivo") or "")[:300],
                "avisado": bool(v.get("avisado")),
            }
    return salida


async def _fila(db_session: AsyncSession, org_id: Optional[int] = None):
    from src.db.organization_config import OrganizationConfig

    q = select(OrganizationConfig)
    if org_id is not None:
        q = q.where(OrganizationConfig.org_id == org_id)
    return (await db_session.execute(q)).scalars().first()


async def todos(db_session: AsyncSession) -> dict[str, dict]:
    if time.time() - float(_cache["t"]) < DURA_SEG:
        return _cache["datos"]
    datos: dict[str, dict] = {}
    try:
        async with db_session.begin_nested():
            fila = await _fila(db_session)
            if fila is not None and isinstance(fila.config, dict):
                datos = limpiar(fila.config.get(CLAVE))
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo leer quién tiene el acceso cerrado")
    _cache.update(t=time.time(), datos=datos)
    return datos


async def cerrado_de(user_id: int, db_session: AsyncSession) -> Optional[dict]:
    """El cierre de esta persona o None. Nunca lanza."""
    try:
        return (await todos(db_session)).get(str(int(user_id)))
    except Exception:  # noqa: BLE001
        return None


async def _es_alumno_de(org_id: int, user_id: int, db_session: AsyncSession):
    from src.db.user_organizations import UserOrganization
    from src.db.users import User
    from src.security.rbac.constants import STUDENT_ROLE_ID

    roles = (
        await db_session.execute(select(UserOrganization.role_id).where(UserOrganization.user_id == user_id, UserOrganization.org_id == org_id))
    ).scalars().all()
    if not roles:
        raise HTTPException(status_code=404, detail="Esa cuenta no es de la escuela.")
    if not all(r == STUDENT_ROLE_ID for r in roles):
        raise HTTPException(status_code=409, detail="Solo se puede parar el acceso de un alumno, no de alguien del equipo.")
    return (await db_session.execute(select(User).where(User.id == user_id))).scalars().first()


async def estado(org_id: int, user_id: int, db_session: AsyncSession) -> dict:
    fila = await _fila(db_session, org_id)
    datos = limpiar((fila.config or {}).get(CLAVE)) if fila is not None and isinstance(fila.config, dict) else {}
    c = datos.get(str(int(user_id)))
    return {"cerrado": bool(c), **(c or {})}


async def cerrar(org_id: int, user_id: int, motivo: str, avisar: bool, por: str, db_session: AsyncSession) -> dict:
    user = await _es_alumno_de(org_id, user_id, db_session)
    fila = await _fila(db_session, org_id)
    if fila is None:
        raise HTTPException(status_code=404, detail="La escuela no tiene configuración.")
    config = dict(fila.config or {}) if isinstance(fila.config, dict) else {}
    datos = limpiar(config.get(CLAVE))
    avisado = False
    aviso_error = ""
    if avisar and user is not None and getattr(user, "email", ""):
        try:
            from src.services.email.utils import en_hilo
            from src.services.users.emails import send_acceso_cerrado_email

            r = await en_hilo(
                send_acceso_cerrado_email,
                user.email,
                {"nombre": f"{user.first_name or ''} {user.last_name or ''}".strip(), "motivo": motivo},
            )
            avisado = r is not False
        except Exception as exc:  # noqa: BLE001
            logger.exception("No se pudo mandar el correo de acceso cerrado")
            aviso_error = str(exc)[:200]
    datos[str(int(user_id))] = {
        "at": datetime.now(timezone.utc).isoformat(),
        "por": por,
        "motivo": (motivo or "").strip()[:300],
        "avisado": avisado,
    }
    config[CLAVE] = datos
    fila.config = config
    flag_modified(fila, "config")
    db_session.add(fila)
    await db_session.commit()
    olvidar()
    return {"cerrado": True, **datos[str(int(user_id))], "aviso_error": aviso_error}


async def abrir(org_id: int, user_id: int, db_session: AsyncSession) -> dict:
    fila = await _fila(db_session, org_id)
    if fila is not None and isinstance(fila.config, dict):
        config = dict(fila.config)
        datos = limpiar(config.get(CLAVE))
        if datos.pop(str(int(user_id)), None) is not None:
            config[CLAVE] = datos
            fila.config = config
            flag_modified(fila, "config")
            db_session.add(fila)
            await db_session.commit()
    olvidar()
    return {"cerrado": False}
