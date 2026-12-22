"""
Qué parte de la configuración de la escuela se manda a cada persona (22/12/2026).

`org_config` es el cajón de todo: los colores y el nombre de la escuela, pero
también cosas de trabajo del equipo (textos, ajustes del panel, listas de
cuentas…). El navegador solo necesita una parte, así que se manda recortada:

- **sin sesión** (o con una cuenta que no es de la escuela): lo que hace falta
  para pintar la entrada, el registro, el icono de la pestaña y el SEO;
- **de la escuela** (alumno, profe, monitor, closer): además, lo que leen las
  pantallas de dentro (salas, calendario, portadas, preguntas…);
- **administrador**: todo, que es quien lo edita.

⚠️ ES UNA LISTA BLANCA. Una clave nueva NO llega a nadie que no sea
administrador hasta que se apunta aquí. Si una pantalla que ve un alumno o un
profe lee `org.config.config.<clave>`:
  1. añadir la clave a `DE_LA_ESCUELA` (o a `SIN_SESION` si hace falta antes de
     entrar), solo si no lleva nada interno;
  2. si solo la lee el panel, no hay que hacer nada;
  3. mejor aún: una ruta propia que mande solo lo que toca (como hacen
     puntos, lecturas o procesos).
`src/tests/services/test_config_publica.py` mira qué claves lee la web y avisa
si alguna no está en ninguna lista.

La copia de Redis (`services/orgs/cache.py`) guarda la configuración ENTERA, una
para todos: se recorta siempre al contestar, nunca antes de guardar.
"""

from __future__ import annotations

from typing import Any, Optional

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.organization_config import OrganizationConfig
from src.db.organizations import OrganizationRead
from src.db.user_organizations import UserOrganization
from src.security.rbac.constants import ADMIN_OR_MAINTAINER_ROLE_IDS

SIN_SESION = frozenset(
    {
        "config_version",
        "active",
        "plan",
        "cloud",
        "general",
        "features",
        "admin_toggles",
        "resolved_features",
        "customization",
        "landing",
        "seo",
    }
)
#: Dentro de `customization`, lo que se ve sin haber entrado.
CUSTOMIZATION_SIN_SESION = frozenset({"general", "auth_branding", "landing", "seo"})

DE_LA_ESCUELA = SIN_SESION | {
    "community_panel",
    "events",
    "faq",
    "portadas",
    "roadmap",
    "salas",
    "weekly_class_banner",
}
CUSTOMIZATION_DE_LA_ESCUELA = CUSTOMIZATION_SIN_SESION | {"events", "faq", "roadmap"}

#: Las que lee la web pero solo en pantallas de administrador.
SOLO_ADMINISTRADORES = frozenset({"direct_welcome", "drip_content", "staff_titles", "utm_links"})

SIN, DENTRO, TODO = "sin-sesion", "dentro", "todo"


def recortar(config: Any, alcance: str) -> dict:
    """La configuración que le toca a ese alcance. Pura; no toca la original."""
    if not isinstance(config, dict):
        return {}
    if alcance == TODO:
        return dict(config)
    claves, sub = (
        (DE_LA_ESCUELA, CUSTOMIZATION_DE_LA_ESCUELA) if alcance == DENTRO else (SIN_SESION, CUSTOMIZATION_SIN_SESION)
    )
    salida = {k: v for k, v in config.items() if k in claves}
    if isinstance(salida.get("customization"), dict):
        salida["customization"] = {k: v for k, v in salida["customization"].items() if k in sub}
    return salida


async def alcance_de(current_user: Any, org_id: Optional[int], db_session: AsyncSession) -> str:
    from src.db.users import APITokenUser, InternalUser, SuperadminAPITokenUser

    if isinstance(current_user, (InternalUser, SuperadminAPITokenUser)) or getattr(current_user, "is_superadmin", False) is True:
        return TODO
    if isinstance(current_user, APITokenUser):
        return DENTRO if current_user.org_id == org_id else SIN
    user_id = getattr(current_user, "id", None)
    if not user_id or not org_id:
        return SIN
    rol = (
        await db_session.execute(
            select(UserOrganization.role_id).where(
                UserOrganization.user_id == user_id, UserOrganization.org_id == org_id
            )
        )
    ).scalars().first()
    if rol is None:
        return SIN
    return TODO if rol in ADMIN_OR_MAINTAINER_ROLE_IDS else DENTRO


def con_alcance(org_read: OrganizationRead, alcance: str) -> OrganizationRead:
    """La escuela con la configuración recortada (una copia: la de antes puede
    ser la que se guarda en la caché)."""
    cfg = org_read.config
    if isinstance(cfg, OrganizationConfig):
        nueva: Any = OrganizationConfig(
            id=cfg.id,
            org_id=cfg.org_id,
            config=recortar(cfg.config, alcance),
            creation_date=cfg.creation_date,
            update_date=cfg.update_date,
        )
    elif isinstance(cfg, dict) and isinstance(cfg.get("config"), dict):
        # Lo que sale de la copia de Redis: la fila entera como diccionario.
        nueva = {**cfg, "config": recortar(cfg["config"], alcance)}
    else:
        nueva = cfg
    datos = {k: getattr(org_read, k) for k in type(org_read).model_fields if k != "config"}
    return OrganizationRead(**datos, config=nueva)


async def para_quien_pide(org_read: OrganizationRead, current_user: Any, db_session: AsyncSession) -> OrganizationRead:
    return con_alcance(org_read, await alcance_de(current_user, org_read.id, db_session))
