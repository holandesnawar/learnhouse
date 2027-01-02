"""
El Panel y la Escuela: quién tiene los dos (22/12/2026, EN PRUEBAS).

⚠️ Desde el 24/12/2026 «Trabajo» es **el Panel**, uno solo con el de /dash
(usuario: "puede quedar como dos paneles… no abrir «trabajo» y no entender
nada"). Qué ve cada uno en él: apps/web/lib/nawar/panel.ts. En el código el
espacio se sigue llamando `trabajo`. Cómo nació:

Pedido del usuario: "separar lo que es la escuela para profesores de lo que es
la escuela para alumnos… que los profesores inicien sesión desde el mismo
portal pero que vean otras cosas: su espacio de trabajo, los tableros, chat…
más profesional, junto con una parte también de lo que ven los alumnos".
Aprobado: mismo inicio de sesión, un botón arriba de la barra para cambiar, y
primero SOLO para él.

- **Trabajo**: hoy, clases, alumnos, chat del equipo, tareas, tableros y
  procesos. **Escuela**: lo que ve un alumno, sin nada de trabajo.
- Los alumnos y los closers no notan nada: esto es solo del equipo de clases
  (`STAFF_ROLE_IDS`: administradores, moderadores, profes y monitores).

Quién lo ve (`ve`): los administradores siempre; el resto del equipo, si está
en la lista de pruebas o si se ha abierto a todo el equipo. Sin tabla:
org_config `espacio_trabajo` = {"todos": bool, "pruebas": [user_id…],
"canales": true (los canales del chat ya se crearon)}. Se cambia en Panel →
Equipo → Quién tiene qué → «Quién entra al Panel».
"""

from __future__ import annotations

from typing import Any, Iterable, Optional

from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.organization_config import OrganizationConfig
from src.db.user_organizations import UserOrganization
from src.security.rbac.constants import ADMIN_OR_MAINTAINER_ROLE_IDS, STAFF_ROLE_IDS

CLAVE = "espacio_trabajo"


def leer(cfg: Any) -> dict:
    """El ajuste, limpio. Pura."""
    d = cfg.get(CLAVE) if isinstance(cfg, dict) else None
    d = d if isinstance(d, dict) else {}
    pruebas: list[int] = []
    for x in d.get("pruebas") or []:
        try:
            n = int(x)
        except (TypeError, ValueError):
            continue
        if n > 0 and n not in pruebas:
            pruebas.append(n)
    return {"todos": d.get("todos") is True, "pruebas": pruebas, "canales": d.get("canales") is True}


def lo_ve(rol: Optional[int], user_id: int, aj: dict, superadmin: bool = False) -> bool:
    """¿Esta persona tiene los dos espacios? Pura."""
    if superadmin or rol in ADMIN_OR_MAINTAINER_ROLE_IDS:
        return True
    if rol not in STAFF_ROLE_IDS:
        return False
    return bool(aj["todos"]) or user_id in aj["pruebas"]


async def _fila(org_id: int, db: AsyncSession, bloquear: bool = False) -> Optional[OrganizationConfig]:
    q = select(OrganizationConfig).where(OrganizationConfig.org_id == org_id)
    if bloquear:
        q = q.with_for_update().execution_options(populate_existing=True)
    return (await db.execute(q)).scalars().first()


async def ajuste(org_id: int, db: AsyncSession) -> dict:
    fila = await _fila(org_id, db)
    return leer(fila.config if fila else {})


async def ve(user_id: int, org_id: int, db: AsyncSession) -> bool:
    if not user_id:
        return False
    from src.security.superadmin import is_user_superadmin

    rol = (
        await db.execute(
            select(UserOrganization.role_id).where(UserOrganization.user_id == user_id, UserOrganization.org_id == org_id)
        )
    ).scalars().first()
    if rol is not None and rol not in STAFF_ROLE_IDS and not await is_user_superadmin(user_id, db):
        return False
    if rol in ADMIN_OR_MAINTAINER_ROLE_IDS:
        return True
    return lo_ve(rol, user_id, await ajuste(org_id, db), await is_user_superadmin(user_id, db))


async def con_espacio(org_id: int, db: AsyncSession) -> list[int]:
    """Las cuentas del equipo que tienen los dos espacios (y el chat)."""
    aj = await ajuste(org_id, db)
    filas = (
        await db.execute(
            select(UserOrganization.user_id, UserOrganization.role_id).where(
                UserOrganization.org_id == org_id, UserOrganization.role_id.in_(STAFF_ROLE_IDS)  # type: ignore
            )
        )
    ).all()
    return sorted({int(uid) for uid, rol in filas if lo_ve(rol, int(uid), aj)})


async def guardar(
    org_id: int, db: AsyncSession, pruebas: Optional[Iterable[Any]] = None, todos: Optional[bool] = None, canales: Optional[bool] = None
) -> dict:
    fila = await _fila(org_id, db, bloquear=True)
    if fila is None:
        raise ValueError("La escuela no tiene configuración")
    antes = leer(fila.config)
    nuevo = leer(
        {
            CLAVE: {
                "todos": antes["todos"] if todos is None else bool(todos),
                "pruebas": antes["pruebas"] if pruebas is None else list(pruebas),
                "canales": antes["canales"] if canales is None else bool(canales),
            }
        }
    )
    cfg = dict(fila.config or {})
    cfg[CLAVE] = nuevo
    fila.config = cfg
    flag_modified(fila, "config")
    db.add(fila)
    await db.commit()
    return nuevo


#: Las direcciones de la escuela que son trabajo del equipo.
_RUTAS_TRABAJO = ("/equipo", "/tableros", "/seguimiento", "/responder-consultas", "/grabaciones", "/organizar", "/pizarra", "/dash")
_TIPOS_TRABAJO = ("corregir", "checkin", "para-hoy", "decidir", "venta", "fallos", "reporte", "proceso", "reunion", "tarea-equipo", "tablero-mencion", "tablero-compartido", "llamada-nota", "resenas")


def es_de_trabajo(tipo: str, url: str) -> bool:
    """¿Este aviso de la campana es de trabajo (o de la vida de la escuela)?
    Así la campana de cada espacio enseña lo suyo. Pura."""
    if tipo in _TIPOS_TRABAJO:
        return True
    ruta = (url or "").split("?")[0].split("#")[0]
    return any(ruta == r or ruta.startswith(r + "/") for r in _RUTAS_TRABAJO)
