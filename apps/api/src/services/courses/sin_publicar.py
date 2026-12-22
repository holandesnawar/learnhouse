"""
Quién ve lo que aún no está publicado de un curso (22/12/2026): solo quien puede
cambiar ese curso. O sea, los administradores en todos y el equipo de clases en
las clases en directo (`_equipo_en_curso`). Los demás, como si no existiera.
"""

from __future__ import annotations

from src.db.users import AnonymousUser
from src.security.rbac import AccessAction, check_resource_access


async def ve_sin_publicar(request, db_session, current_user, course_uuid: str) -> bool:
    if isinstance(current_user, AnonymousUser):
        return False
    decision = await check_resource_access(
        request, db_session, current_user, course_uuid, AccessAction.UPDATE, raise_on_deny=False
    )
    return decision.allowed
