"""
Pausar la formación de un alumno (03/12/2026).

Pedido del usuario: «la opción de pausar formación para los que lo necesiten,
con un máximo de 2 meses una vez… se le frena el acceso a clases pero sigue
con acceso al autoestudio… una me dijo que se la pause pero sigue accediendo a
las clases». Decidido con él: sí a alargarle los 6 meses de acceso lo que dure
la pausa, y las cuotas de un plan a plazos se siguen cobrando (se pausa la
formación, no el pago: Stripe no se toca). Y al ir a una clase, un aviso «tu
formación está en pausa» con un botón para escribir por WhatsApp.

Reglas
------
- **Una vez por alumno** y **como mucho 61 días** (`MAX_DIAS`, «2 meses»).
  Una fila en `pausa_formacion` = la pausa ya está usada. Solo alumnos (rol 4).
- La pone, la cambia y la termina un ADMINISTRADOR, desde la ficha del alumno
  (Panel). Se elige el primer y el último día (los dos incluidos, hora NL).
- **Terminar antes**: si ya empezó, el último día pasa a ser ayer (y cuenta
  como usada). Si aún no ha empezado, o empezó hoy, se quita la fila entera y
  se puede volver a poner (no ha llegado a usarla).
- Acaba sola: el día después de `hasta` todo vuelve.

Qué hace mientras dura (`desde <= hoy <= hasta`)
------------------------------------------------
- **Cierra las clases en directo** (la clase semanal, la Masterclass, el
  Spreekclub…: lo que `salas.es_clase_en_directo` da por clase en directo):
  la puerta está en `check_resource_access` (todo lo de un curso pasa por
  ahí: la página, las semanas, la sala, las grabaciones, las tareas), así que
  aunque tenga el enlace de la sala no entra. La pantalla le enseña «Tu
  formación está en pausa» con el botón de WhatsApp (`/student/acceso` le da
  `formacion_pausa`).
- **La formación (autoestudio) sigue abierta**, y la comunidad, los mensajes,
  las consultas y Recursos también.
- Su **camino de 16 semanas se para**: la semana no avanza durante la pausa y
  el día en que termina se corre los días de la pausa (`camino.py`). Igual con
  los **6 meses de acceso** (`acceso_hasta`). Ojo: la escuela no corta el
  acceso a los 6 meses (no hay nada que lo haga): esa fecha es para que el
  equipo sepa hasta cuándo le toca.
- No sale en «Sin avanzar» (atascados), no le llega el recordatorio
  automático de «1 semana sin entrar», ni avisos de clase en el móvil, ni las
  clases en el resumen semanal.

La puerta nunca rompe una petición: lee en un SAVEPOINT y ante cualquier fallo
deja entrar. Quién está en pausa se guarda un minuto en memoria (la API es un
solo proceso).
"""

from __future__ import annotations

import json
import logging
import os
import time
from datetime import date, datetime, timedelta, timezone
from typing import Any, Optional

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.pausa_formacion import PausaFormacion

logger = logging.getLogger(__name__)

MAX_DIAS = 61
#: Cuántos días hacia atrás se puede poner el primer día (una pausa que ya
#: empezó y no se había apuntado).
DIAS_ATRAS = 14
MESES_ACCESO = 6
CLAVE = "pausa_formacion"
STUDENT_ROLE_ID = 4

#: Lo que contesta la puerta al intentar abrir una clase en directo.
MOTIVO = "Tu formación está en pausa: las clases en directo vuelven cuando termine la pausa."


class PausaError(Exception):
    def __init__(self, mensaje: str, status: int = 400):
        super().__init__(mensaje)
        self.mensaje, self.status = mensaje, status


# ── lógica pura (con test) ─────────────────────────────────────────────────


def _d(texto: Any) -> Optional[date]:
    try:
        return date.fromisoformat(str(texto or "")[:10])
    except ValueError:
        return None


def dias_de(desde: str, hasta: str) -> int:
    """Cuántos días dura (los dos incluidos). 0 si no vale."""
    a, b = _d(desde), _d(hasta)
    if not a or not b or b < a:
        return 0
    return (b - a).days + 1


def estado_de(desde: str, hasta: str, hoy: str) -> str:
    """'programada' (aún no empieza) · 'activa' · 'terminada' · '' (no vale)."""
    a, b, h = _d(desde), _d(hasta), _d(hoy)
    if not a or not b or not h or b < a:
        return ""
    if h < a:
        return "programada"
    if h > b:
        return "terminada"
    return "activa"


def validar(desde: str, hasta: str, hoy: str) -> tuple[str, str]:
    """Comprueba las fechas de una pausa nueva o cambiada. Devuelve (desde,
    hasta) limpias o lanza `PausaError` con el motivo en español."""
    a, b, h = _d(desde), _d(hasta), _d(hoy)
    if not a or not b:
        raise PausaError("Elige el primer y el último día de la pausa")
    if not h:
        raise PausaError("Fecha de hoy no válida")
    if b < a:
        raise PausaError("El último día no puede ser antes del primero")
    if a < h - timedelta(days=DIAS_ATRAS):
        raise PausaError(f"El primer día puede ser como mucho de hace {DIAS_ATRAS} días")
    if b < h:
        raise PausaError("La pausa ya habría terminado: el último día tiene que ser hoy o más adelante")
    if (b - a).days + 1 > MAX_DIAS:
        raise PausaError(f"Como mucho {MAX_DIAS} días (2 meses)")
    return a.isoformat(), b.isoformat()


def dias_pasados(desde: str, hasta: str, hoy: str) -> int:
    """Días de pausa que ya han pasado ANTES de hoy (para la semana del camino)."""
    a, b, h = _d(desde), _d(hasta), _d(hoy)
    if not a or not b or not h or b < a or h <= a:
        return 0
    fin = min(b, h - timedelta(days=1))
    return max(0, (fin - a).days + 1)


def sumar_meses(d: date, meses: int) -> date:
    """`d` + `meses` meses de calendario (el 31 de enero + 1 = 28/29 feb)."""
    m = d.month - 1 + meses
    anio, mes = d.year + m // 12, m % 12 + 1
    import calendar

    return date(anio, mes, min(d.day, calendar.monthrange(anio, mes)[1]))


def acceso_hasta(entro: str, pausa_dias: int = 0, meses: int = MESES_ACCESO) -> str:
    """Hasta cuándo le tocan los 6 meses de acceso, con la pausa sumada."""
    d = _d(entro)
    if not d:
        return ""
    return (sumar_meses(d, meses) + timedelta(days=max(0, pausa_dias))).isoformat()


def limpiar_whatsapp(texto: Any) -> str:
    """El número de WhatsApp de la escuela, solo cifras (con prefijo, sin +).
    `00` delante se quita. Vacío si no parece un número."""
    t = str(texto or "").strip()
    if t.startswith("00"):
        t = t[2:]
    cifras = "".join(c for c in t if c.isdigit())
    return cifras if 8 <= len(cifras) <= 15 else ""


def como_dict(p: PausaFormacion, hoy: str) -> dict:
    return {
        "id": p.id,
        "user_id": p.user_id,
        "desde": p.desde,
        "hasta": p.hasta,
        "dias": dias_de(p.desde, p.hasta),
        "estado": estado_de(p.desde, p.hasta, hoy),
        "motivo": p.motivo,
        "por": p.por,
        "creada_at": p.creada_at,
        "terminada_at": p.terminada_at,
        "terminada_por": p.terminada_por,
    }


# ── lo guardado ────────────────────────────────────────────────────────────

_TTL = 60.0
_cache: dict[str, Any] = {"hasta": 0.0, "mapa": None}


def olvidar() -> None:
    _cache["hasta"] = 0.0
    _cache["mapa"] = None


def _vigente() -> bool:
    return not os.environ.get("PYTEST_CURRENT_TEST") and time.monotonic() < float(_cache["hasta"])


def _hoy() -> str:
    from src.services.panel.tandas import hoy_nl

    return hoy_nl()


async def de_todos(db_session: AsyncSession) -> dict[int, dict]:
    """{user_id: pausa} de todas las pausas guardadas (pasadas, activas y
    programadas). Para el camino, Progreso y las fichas."""
    hoy = _hoy()
    return {
        int(p.user_id): como_dict(p, hoy)
        for p in (await db_session.execute(select(PausaFormacion))).scalars().all()
    }


async def pausados_hoy(db_session: AsyncSession) -> dict[int, dict]:
    """{user_id: pausa} de quien está EN PAUSA hoy. Un minuto en memoria."""
    if _vigente() and _cache["mapa"] is not None:
        return _cache["mapa"]
    try:
        async with db_session.begin_nested():
            hoy = _hoy()
            filas = (
                await db_session.execute(select(PausaFormacion).where(PausaFormacion.hasta >= hoy))
            ).scalars().all()
            mapa = {int(p.user_id): como_dict(p, hoy) for p in filas if estado_de(p.desde, p.hasta, hoy) == "activa"}
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo leer quién tiene la formación en pausa: se deja entrar a todos")
        mapa = {}
    _cache["mapa"] = mapa
    _cache["hasta"] = time.monotonic() + _TTL
    return mapa


async def ids_en_pausa(db_session: AsyncSession) -> set[int]:
    return set((await pausados_hoy(db_session)).keys())


async def _solo_alumno(user_id: int, db_session: AsyncSession) -> bool:
    from src.db.user_organizations import UserOrganization

    roles = (
        await db_session.execute(select(UserOrganization.role_id).where(UserOrganization.user_id == user_id))
    ).scalars().all()
    return bool(roles) and all(r == STUDENT_ROLE_ID for r in roles)


async def _config(db_session: AsyncSession) -> dict:
    from src.db.organization_config import OrganizationConfig

    fila = (
        await db_session.execute(select(OrganizationConfig).order_by(OrganizationConfig.org_id))  # type: ignore[arg-type]
    ).scalars().first()
    return fila.config if fila is not None and isinstance(fila.config, dict) else {}


async def cierra(user: Any, course_uuid: str, db_session: AsyncSession) -> bool:
    """La puerta: ¿esta persona tiene la formación en pausa y este curso es una
    clase en directo? Nunca lanza: ante cualquier fallo, deja entrar."""
    try:
        if getattr(user, "is_superadmin", False):
            return False
        uid = int(getattr(user, "id", 0) or 0)
        if not uid:
            return False
        if uid not in await pausados_hoy(db_session):
            return False
        from src.services.salas.salas import es_clase_en_directo, uuid_curso

        async with db_session.begin_nested():
            config = await _config(db_session)
            if not es_clase_en_directo(config, uuid_curso(course_uuid)):
                return False
            return await _solo_alumno(uid, db_session)
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo comprobar la pausa de la formación")
        return False


async def whatsapp(db_session: AsyncSession) -> str:
    return limpiar_whatsapp(((await _config(db_session)).get(CLAVE) or {}).get("whatsapp"))


async def guardar_whatsapp(org_id: int, numero: Any, db_session: AsyncSession) -> str:
    from src.db.organization_config import OrganizationConfig

    limpio = limpiar_whatsapp(numero)
    if str(numero or "").strip() and not limpio:
        raise PausaError("Ese número no parece válido: escríbelo con el prefijo del país, por ejemplo +31 6 12345678")
    fila = (
        await db_session.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))
    ).scalars().first()
    if fila is None:
        raise PausaError("La escuela no tiene configuración", 500)
    config = json.loads(json.dumps(fila.config or {}))
    actual = config.get(CLAVE) if isinstance(config.get(CLAVE), dict) else {}
    config[CLAVE] = {**actual, "whatsapp": limpio}
    fila.config = config
    fila.update_date = str(datetime.now())
    db_session.add(fila)
    await db_session.commit()
    return limpio


async def mi_pausa(user: Any, db_session: AsyncSession) -> Optional[dict]:
    """Para `/student/acceso`: la pausa de quien pregunta si está activa o
    programada, con el WhatsApp de la escuela. None si no tiene."""
    try:
        uid = int(getattr(user, "id", 0) or 0)
        if not uid:
            return None
        async with db_session.begin_nested():
            fila = (
                await db_session.execute(select(PausaFormacion).where(PausaFormacion.user_id == uid))
            ).scalars().first()
            if fila is None:
                return None
            hoy = _hoy()
            d = como_dict(fila, hoy)
            if d["estado"] not in ("activa", "programada"):
                return None
            return {
                "estado": d["estado"],
                "desde": d["desde"],
                "hasta": d["hasta"],
                "dias": d["dias"],
                "whatsapp": await whatsapp(db_session),
            }
    except Exception:  # noqa: BLE001
        logger.exception("No se pudo leer la pausa de la formación del alumno")
        return None


async def _es_alumno(org_id: int, user_id: int, db_session: AsyncSession) -> bool:
    from src.db.user_organizations import UserOrganization

    return bool(
        (
            await db_session.execute(
                select(UserOrganization.id).where(
                    UserOrganization.org_id == org_id,
                    UserOrganization.user_id == int(user_id),
                    UserOrganization.role_id == STUDENT_ROLE_ID,
                )
            )
        ).first()
    )


async def _fila(user_id: int, db_session: AsyncSession) -> Optional[PausaFormacion]:
    return (
        await db_session.execute(select(PausaFormacion).where(PausaFormacion.user_id == int(user_id)))
    ).scalars().first()


async def ver(org_id: int, user_id: int, db_session: AsyncSession) -> dict:
    """Para la ficha: su pausa (si la hay), si la puede usar y el WhatsApp."""
    fila = await _fila(user_id, db_session)
    hoy = _hoy()
    return {
        "pausa": como_dict(fila, hoy) if fila is not None else None,
        "puede": fila is None or estado_de(fila.desde, fila.hasta, hoy) in ("activa", "programada"),
        "max_dias": MAX_DIAS,
        "hoy": hoy,
        "whatsapp": await whatsapp(db_session),
    }


async def poner(
    org_id: int, user_id: int, datos: dict, por: str, por_id: int, db_session: AsyncSession
) -> dict:
    """Pone la pausa o cambia sus fechas (mientras no haya terminado)."""
    if not await _es_alumno(org_id, user_id, db_session):
        raise PausaError("Solo se puede pausar a un alumno de la escuela", 404)
    hoy = _hoy()
    fila = await _fila(user_id, db_session)
    if fila is not None and estado_de(fila.desde, fila.hasta, hoy) == "terminada":
        raise PausaError("Ya tuvo su pausa (solo se puede pausar una vez)", 409)
    desde, hasta = str(datos.get("desde") or ""), str(datos.get("hasta") or "")
    if fila is not None and estado_de(fila.desde, fila.hasta, hoy) == "activa":
        # Ya empezó: el primer día no se mueve, solo el último.
        desde = fila.desde
    desde, hasta = validar(desde, hasta, hoy)
    ahora = datetime.now(timezone.utc).isoformat()
    if fila is None:
        fila = PausaFormacion(org_id=org_id, user_id=int(user_id), creada_at=ahora)
    fila.desde, fila.hasta = desde, hasta
    fila.motivo = str(datos.get("motivo") or "").strip()[:500]
    fila.por, fila.por_id = por, int(por_id or 0)
    db_session.add(fila)
    await db_session.commit()
    await db_session.refresh(fila)
    olvidar()
    return como_dict(fila, hoy)


async def terminar(org_id: int, user_id: int, por: str, db_session: AsyncSession) -> Optional[dict]:
    """Termina la pausa ya, o la quita si aún no ha empezado."""
    fila = await _fila(user_id, db_session)
    if fila is None or int(fila.org_id or org_id) != org_id:
        raise PausaError("No tiene ninguna pausa", 404)
    hoy = _hoy()
    estado = estado_de(fila.desde, fila.hasta, hoy)
    if estado == "terminada":
        raise PausaError("Esa pausa ya terminó", 409)
    ayer = (date.fromisoformat(hoy) - timedelta(days=1)).isoformat()
    if estado == "programada" or ayer < fila.desde:
        # No ha llegado a usarla (o empezó hoy): se quita del todo.
        await db_session.delete(fila)
        await db_session.commit()
        olvidar()
        return None
    fila.hasta = ayer
    fila.terminada_at = datetime.now(timezone.utc).isoformat()
    fila.terminada_por = por
    db_session.add(fila)
    await db_session.commit()
    await db_session.refresh(fila)
    olvidar()
    return como_dict(fila, hoy)
