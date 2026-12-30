"""
Los ajustes del reto de 7 días (26/12/2026). Sin tabla: org_config `reto` =
{"abierto": bool, "salida": "AAAA-MM-DD", "videos": {"1": enlace…}, "correos_systeme": bool}.

⚠️ **Nace cerrado**: solo se apuntan los administradores, la lista de pruebas
(Novedades → «Quién ve lo nuevo ahora») y el grupo «Testers». Quien ya tenía su
enlace personal sigue entrando. Abrirlo a todos es un botón del Panel (Ventas →
Reto de 7 días).

`correos_systeme`: True = los correos del reto los manda systeme.io (su flujo «Reto
7 días») y la escuela deja de mandar el suyo. Encenderlo A LA VEZ que ese flujo.

`casa`: la entrada nueva (`/auth/reto`, 30/12/2026) para todo el mundo. **Nace
cerrada y va aparte de `abierto`**: abrir el reto con el formulario de siempre no
la abre. Todavía sin botón en el Panel: solo la ve quien está en pruebas.

`salida`: el día en que empieza para todos los que se apunten antes. Pasado ese
día, cada uno empieza cuando se apunta. A quien está en pruebas no le afecta.
"""

from __future__ import annotations

import re
from datetime import date
from typing import Any, Optional

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

CLAVE = "reto"
SALIDA = "2027-01-11"
_BUNNY = re.compile(r"(?:iframe|player|video)\.(?:mediadelivery|bunnycdn)\.(?:net|com)/(?:embed|play)/(\d+)/([0-9a-fA-F-]{30,40})")
_YOUTUBE = re.compile(r"(?:youtu\.be/|youtube(?:-nocookie)?\.com/(?:watch\?(?:[^\s]*&)?v=|embed/|shorts/))([\w-]{11})")
_VIMEO = re.compile(r"vimeo\.com/(?:video/)?(\d{6,})")


def reproductor(enlace: Any) -> str:
    """El enlace de Bunny, YouTube o Vimeo → la dirección de su reproductor.
    Vacío si no es de ninguno. Pura."""
    t = str(enlace or "").strip()
    if m := _BUNNY.search(t):
        return f"https://iframe.mediadelivery.net/embed/{m.group(1)}/{m.group(2)}?responsive=true&preload=true"
    if m := _YOUTUBE.search(t):
        return f"https://www.youtube-nocookie.com/embed/{m.group(1)}"
    if m := _VIMEO.search(t):
        return f"https://player.vimeo.com/video/{m.group(1)}"
    return ""


def leer(cfg: Any) -> dict:
    d = cfg.get(CLAVE) if isinstance(cfg, dict) else None
    d = d if isinstance(d, dict) else {}
    salida = str(d.get("salida") if d.get("salida") is not None else SALIDA)[:10]
    try:
        salida = date.fromisoformat(salida).isoformat()
    except ValueError:
        salida = ""
    v = d.get("videos") if isinstance(d.get("videos"), dict) else {}
    videos = {str(n): str(v[str(n)]).strip()[:400] for n in range(1, 8) if reproductor(v.get(str(n)))}
    return {"abierto": d.get("abierto") is True, "salida": salida, "videos": videos, "correos_systeme": d.get("correos_systeme") is True, "casa": d.get("casa") is True}


async def _fila(db: AsyncSession, org_id: int = 0):
    from src.db.organization_config import OrganizationConfig

    q = select(OrganizationConfig).order_by(OrganizationConfig.id)  # type: ignore[arg-type]
    if org_id:
        q = q.where(OrganizationConfig.org_id == org_id)
    return (await db.execute(q)).scalars().first()


async def ajustes(db: AsyncSession) -> dict:
    """Los de la escuela (es una sola). Si algo falla, cerrado."""
    try:
        return leer(getattr(await _fila(db), "config", None))
    except Exception:  # noqa: BLE001
        return leer(None)


async def guardar(org_id: int, db: AsyncSession, abierto: Optional[bool] = None, salida: Optional[str] = None, videos: Optional[dict] = None, correos_systeme: Optional[bool] = None) -> dict:
    from sqlalchemy.orm.attributes import flag_modified

    fila = await _fila(db, org_id)
    if fila is None:
        raise ValueError("La escuela no tiene configuración")
    cfg = dict(fila.config or {})
    nuevo = leer(cfg)
    if abierto is not None:
        nuevo["abierto"] = bool(abierto)
    if correos_systeme is not None:
        nuevo["correos_systeme"] = bool(correos_systeme)
    if salida is not None:
        nuevo["salida"] = salida
    for n, enlace in (videos or {}).items():
        if str(enlace or "").strip():
            if not reproductor(enlace):
                raise ValueError("Ese enlace no es de Bunny, YouTube ni Vimeo")
            nuevo["videos"][str(n)] = str(enlace).strip()
        else:
            nuevo["videos"].pop(str(n), None)
    cfg[CLAVE] = nuevo
    cfg[CLAVE] = leer(cfg)
    fila.config = cfg
    flag_modified(fila, "config")
    db.add(fila)
    await db.commit()
    return cfg[CLAVE]


async def en_pruebas(user_id: int, db: AsyncSession) -> bool:
    """¿Puede probarlo con el reto cerrado? Administradores, la lista de
    pruebas y el grupo «Testers»."""
    if not user_id:
        return False
    try:
        from src.db.user_organizations import UserOrganization
        from src.services.novedades.novedades import en_pruebas as _en_pruebas
        from src.services.panel.testers import _ids_testers_del_grupo

        for org_id in (await db.execute(select(UserOrganization.org_id).where(UserOrganization.user_id == user_id))).scalars().all():
            if await _en_pruebas(user_id, int(org_id), db) or user_id in await _ids_testers_del_grupo(int(org_id), db):
                return True
    except Exception:  # noqa: BLE001
        return False
    return False
