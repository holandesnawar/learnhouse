"""
Puerta para las rutas de LearnHouse que en esta escuela solo usa (si acaso) la
dirección: el planificador de cursos, los bloques y el chat con IA y la
importación de cursos de otras plataformas (22/12/2026). Se pone al montarlas,
en `src/router.py`: administradores (roles 1 y 2) y superadministrador.
"""

from fastapi import Depends, HTTPException
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.user_organizations import UserOrganization
from src.db.users import AnonymousUser, APITokenUser
from src.security.auth import get_current_user
from src.security.rbac.constants import ADMIN_OR_MAINTAINER_ROLE_IDS
from src.security.superadmin import is_user_superadmin


async def es_direccion(user_id: int, db_session: AsyncSession) -> bool:
    if not user_id:
        return False
    if await is_user_superadmin(user_id, db_session):
        return True
    rol = (
        await db_session.execute(
            select(UserOrganization.id).where(
                UserOrganization.user_id == user_id,
                UserOrganization.role_id.in_(list(ADMIN_OR_MAINTAINER_ROLE_IDS)),  # type: ignore[union-attr]
            )
        )
    ).first()
    return rol is not None


async def solo_direccion(
    user=Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    if isinstance(user, AnonymousUser) or not getattr(user, "id", 0):
        raise HTTPException(status_code=401, detail="Hay que entrar en la escuela")
    if isinstance(user, APITokenUser) or not await es_direccion(int(user.id), db_session):
        raise HTTPException(status_code=403, detail="Solo la dirección de la escuela")
    return user
