import os
import json
import logging
from datetime import datetime
from typing import Literal, Optional
from uuid import uuid4
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession
from src.db.organization_config import (
    OrganizationConfig,
    OrganizationConfigBase,
)
from src.security.rbac.rbac import (
    authorization_verify_based_on_org_admin_status,
    authorization_verify_if_user_is_anon,
)
from src.security.rbac.constants import ADMIN_OR_MAINTAINER_ROLE_IDS, ADMIN_ROLE_ID, STAFF_ROLE_IDS
from src.db.users import AnonymousUser, APITokenUser, InternalUser, PublicUser
from src.db.user_organizations import UserOrganization
from src.db.organizations import (
    Organization,
    OrganizationCreate,
    OrganizationRead,
    OrganizationUpdate,
)
from fastapi import HTTPException, UploadFile, status, Request

from src.services.orgs.uploads import upload_org_logo, upload_org_preview, upload_org_thumbnail, upload_org_landing_content, upload_org_auth_background, upload_org_og_image, upload_org_favicon
from src.db.organization_config import AuthBrandingConfig, SeoOrgConfig
from src.core.ee_hooks import is_multi_org_allowed
from src.services.orgs.config_publica import DENTRO, TODO, con_alcance, para_quien_pide
from src.services.webhooks.dispatch import dispatch_webhooks


async def _get_org_config_cached(org_id: int, db_session: AsyncSession) -> Optional[OrganizationConfig]:
    """Fetch OrganizationConfig with a Redis read-aside cache."""
    from src.services.orgs.cache import get_cached_org_config, set_cached_org_config

    raw = get_cached_org_config(org_id)
    if raw is not None:
        try:
            return OrganizationConfig(**raw)
        except Exception:
            pass

    stmt = select(OrganizationConfig).where(OrganizationConfig.org_id == org_id)
    org_config = (await db_session.execute(stmt)).scalar_one_or_none()

    if org_config is not None:
        try:
            set_cached_org_config(org_id, org_config.model_dump(mode="json"))
        except Exception:
            pass

    return org_config


def _build_org_read_with_resolved(org, org_config) -> OrganizationRead:
    """Build OrganizationRead with resolved_features attached."""
    from src.security.features_utils.resolve import resolve_all_features

    config = OrganizationConfig.model_validate(org_config) if org_config else {}
    org_read = OrganizationRead(**org.model_dump(), config=config)

    # Attach resolved_features as extra data on the config
    if org_config and org_config.config:
        resolved = resolve_all_features(org_config.config, org.id or 0)
        # Inject into the config dict so it's returned in the response
        config_dict = org_config.config.copy() if org_config.config else {}
        config_dict["resolved_features"] = resolved
        org_read.config = OrganizationConfig(
            id=org_config.id,
            org_id=org_config.org_id,
            config=config_dict,
            creation_date=org_config.creation_date,
            update_date=org_config.update_date,
        )

    return org_read


async def get_organization_by_uuid(
    request: Request,
    org_uuid: str,
    db_session: AsyncSession,
    current_user: PublicUser | AnonymousUser,
) -> OrganizationRead:
    statement = select(Organization).where(Organization.org_uuid == org_uuid)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "read", db_session)

    # Get org config
    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        logging.error(f"Organization {org_uuid} has no config")

    return await para_quien_pide(_build_org_read_with_resolved(org, org_config), current_user, db_session)


async def get_organization_by_slug(
    request: Request,
    org_slug: str,
    db_session: AsyncSession,
    current_user: PublicUser | AnonymousUser,
) -> OrganizationRead:
    from src.services.orgs.cache import get_cached_org_by_slug, set_cached_org_by_slug

    # Check Redis cache first (org read is public, no RBAC needed). En la copia
    # va la configuración entera; se recorta según quién pregunta al contestar
    # (`config_publica.py`).
    cached = get_cached_org_by_slug(org_slug)
    if cached is not None:
        return await para_quien_pide(OrganizationRead(**cached), current_user, db_session)

    statement = select(Organization).where(Organization.slug == org_slug).order_by(Organization.id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    await rbac_check(request, org.org_uuid, current_user, "read", db_session)

    org_config = await _get_org_config_cached(org.id, db_session)

    if org_config is None:
        logging.error(f"Organization {org_slug} has no config")

    org_read = _build_org_read_with_resolved(org, org_config)

    try:
        set_cached_org_by_slug(org_slug, org_read.model_dump(mode="json"))
    except Exception:
        pass

    return await para_quien_pide(org_read, current_user, db_session)


async def create_org(
    request: Request,
    org_object: OrganizationCreate,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    # EE gating: only allow multiple orgs with Enterprise Edition
    if not is_multi_org_allowed():
        existing_org = (await db_session.execute(select(Organization).limit(1))).scalars().first()
        if existing_org is not None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Multi-organization mode requires Enterprise Edition",
            )

    statement = select(Organization).where(Organization.slug == org_object.slug)
    org = (await db_session.execute(statement)).scalars().first()

    if org:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"The slug '{org_object.slug}' is already taken. Please choose a different slug.",
        )

    org = Organization.model_validate(org_object)

    if isinstance(current_user, AnonymousUser):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You should be logged in to be able to achieve this action",
        )

    # Complete the org object
    org.org_uuid = f"org_{uuid4()}"
    org.creation_date = str(datetime.now())
    org.update_date = str(datetime.now())

    db_session.add(org)
    await db_session.commit()
    await db_session.refresh(org)

    # Link user to org
    user_org = UserOrganization(
        user_id=int(current_user.id),
        org_id=int(org.id if org.id else 0),
        role_id=1,
        creation_date=str(datetime.now()),
        update_date=str(datetime.now()),
    )

    db_session.add(user_org)
    await db_session.commit()
    await db_session.refresh(user_org)

    # Invalidate session cache so the new org role is picked up immediately
    from src.routers.users import _invalidate_session_cache
    _invalidate_session_cache(int(current_user.id))

    from src.db.organization_config import OrganizationConfigV2Base
    org_config = OrganizationConfigV2Base(
        config_version="2.0",
        plan="free",
    )

    org_config = json.loads(org_config.model_dump_json())

    # OrgSettings
    org_settings = OrganizationConfig(
        org_id=int(org.id if org.id else 0),
        config=org_config,
        creation_date=str(datetime.now()),
        update_date=str(datetime.now()),
    )

    db_session.add(org_settings)
    await db_session.commit()
    await db_session.refresh(org_settings)

    # Get org config
    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        logging.error(f"Organization {org.id} has no config")

    config = OrganizationConfig.model_validate(org_config)

    org = OrganizationRead(**org.model_dump(), config=config)

    return org


async def create_org_with_config(
    request: Request,
    org_object: OrganizationCreate,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
    submitted_config: dict | OrganizationConfigBase,
):
    # EE gating: only allow multiple orgs with Enterprise Edition
    if not is_multi_org_allowed():
        existing_org = (await db_session.execute(select(Organization).limit(1))).scalars().first()
        if existing_org is not None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Multi-organization mode requires Enterprise Edition",
            )

    statement = select(Organization).where(Organization.slug == org_object.slug)
    org = (await db_session.execute(statement)).scalars().first()

    if org:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"The slug '{org_object.slug}' is already taken. Please choose a different slug.",
        )

    org = Organization.model_validate(org_object)

    if isinstance(current_user, AnonymousUser):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You should be logged in to be able to achieve this action",
        )

    # Complete the org object
    org.org_uuid = f"org_{uuid4()}"
    org.creation_date = str(datetime.now())
    org.update_date = str(datetime.now())

    db_session.add(org)
    await db_session.commit()
    await db_session.refresh(org)

    # Link user to org
    user_org = UserOrganization(
        user_id=int(current_user.id),
        org_id=int(org.id if org.id else 0),
        role_id=1,
        creation_date=str(datetime.now()),
        update_date=str(datetime.now()),
    )

    db_session.add(user_org)
    await db_session.commit()
    await db_session.refresh(user_org)

    # Invalidate session cache so the new org role is picked up immediately
    from src.routers.users import _invalidate_session_cache
    _invalidate_session_cache(int(current_user.id))

    # Support both dict (v2) and Pydantic model (v1) inputs
    if isinstance(submitted_config, dict):
        org_config = submitted_config
    else:
        org_config = json.loads(submitted_config.model_dump_json())

    # OrgSettings
    org_settings = OrganizationConfig(
        org_id=int(org.id if org.id else 0),
        config=org_config,
        creation_date=str(datetime.now()),
        update_date=str(datetime.now()),
    )

    db_session.add(org_settings)
    await db_session.commit()
    await db_session.refresh(org_settings)

    # Get org config
    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        logging.error(f"Organization {org.id} has no config")

    config = OrganizationConfig.model_validate(org_config)

    org = OrganizationRead(**org.model_dump(), config=config)

    return org


async def update_org(
    request: Request,
    org_object: OrganizationUpdate,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization slug not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Verify if the new slug is already in use
    statement = select(Organization).where(Organization.slug == org_object.slug)
    slug_available = (await db_session.execute(statement)).scalars().first()

    if slug_available and slug_available.id != org_id:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Organization slug already exists",
        )

    # Update only the fields that were passed in
    for var, value in vars(org_object).items():
        if value is not None:
            setattr(org, var, value)

    # Complete the org object
    org.update_date = str(datetime.now())

    db_session.add(org)
    await db_session.commit()
    await db_session.refresh(org)

    org = OrganizationRead.model_validate(org)

    return org


async def update_org_with_config_no_auth(
    request: Request,
    orgconfig: dict | OrganizationConfigBase,
    org_id: int,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization slug not found",
        )

    # Get org config
    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        logging.error(f"Organization {org_id} has no config")
        raise HTTPException(
            status_code=404,
            detail="Organization config not found",
        )

    # Support both dict (v2) and Pydantic model (v1) inputs
    if isinstance(orgconfig, dict):
        config_dict = orgconfig
    else:
        config_dict = json.loads(orgconfig.model_dump_json())

    # Update the database
    org_config.config = config_dict
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Organization updated"}


async def update_org_logo(
    request: Request,
    logo_file: UploadFile,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Upload logo
    name_in_disk = await upload_org_logo(logo_file, org.org_uuid)

    # Update org
    org.logo_image = name_in_disk

    # Complete the org object
    org.update_date = str(datetime.now())

    db_session.add(org)
    await db_session.commit()
    await db_session.refresh(org)

    return {"detail": "Logo updated"}


async def update_org_favicon(
    request: Request,
    favicon_file: UploadFile,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Upload favicon
    name_in_disk = await upload_org_favicon(favicon_file, org.org_uuid)

    # Get org config
    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        logging.error(f"Organization {org_id} has no config")
        raise HTTPException(
            status_code=404,
            detail="Organization config not found",
        )

    updated_config = _deep_copy_config(org_config)

    if _is_v2_config(updated_config):
        updated_config.setdefault("customization", {}).setdefault("general", {})
        updated_config["customization"]["general"]["favicon_image"] = name_in_disk
    else:
        if "general" not in updated_config:
            updated_config["general"] = {"enabled": True, "color": "", "footer_text": "", "watermark": True, "favicon_image": "", "auth_branding": {}}
        updated_config["general"]["favicon_image"] = name_in_disk

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Favicon updated"}


async def update_org_thumbnail(
    request: Request,
    thumbnail_file: UploadFile,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Upload logo
    name_in_disk = await upload_org_thumbnail(thumbnail_file, org.org_uuid)

    # Update org
    org.thumbnail_image = name_in_disk

    # Complete the org object
    org.update_date = str(datetime.now())

    db_session.add(org)
    await db_session.commit()
    await db_session.refresh(org)

    return {"detail": "Thumbnail updated"}

async def update_org_preview(
    request: Request,
    preview_file: UploadFile,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Upload logo
    name_in_disk = await upload_org_preview(preview_file, org.org_uuid)

    return {"name_in_disk": name_in_disk}

async def delete_org(
    request: Request,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    """
    Delete an organization and all related data.

    SECURITY: Only organization admins can delete their own organization.
    The RBAC check ensures the user has admin role (role_id=1) specifically
    in the organization being deleted.

    CASCADE DELETE: Related data is automatically deleted via database
    CASCADE constraints on foreign keys.
    """
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # Store org info for logging before deletion
    org_uuid = org.org_uuid
    org_name = org.name

    # RBAC check - verifies user is admin of THIS specific organization
    await rbac_check(request, org.org_uuid, current_user, "delete", db_session)

    # AUDIT LOG: Record the deletion for security audit trail
    user_id = current_user.id if hasattr(current_user, 'id') else 'unknown'
    logging.warning(
        f"AUDIT: Organization deletion - org_id={org_id}, org_uuid={org_uuid}, "
        f"org_name={org_name}, deleted_by_user_id={user_id}"
    )

    # Invalidate session cache for all users in this org before deletion
    from src.routers.users import _invalidate_session_cache
    affected_users = (await db_session.execute(
        select(UserOrganization.user_id).where(UserOrganization.org_id == org_id)
    )).scalars().all()
    for uid in affected_users:
        _invalidate_session_cache(uid)

    # Delete the organization
    # Related data (UserOrganization, Courses, Collections, etc.) will be
    # automatically deleted via CASCADE constraints in the database
    await db_session.delete(org)
    await db_session.commit()

    return {"detail": "Organization deleted", "org_id": org_id, "org_name": org_name}


async def get_orgs_by_user_admin(
    request: Request,
    db_session: AsyncSession,
    user_id: int,
    page: int = 1,
    limit: int = 10,
) -> list[OrganizationRead]:
    # Join Organization, UserOrganization and OrganizationConfig in a single query
    statement = (
        select(Organization, OrganizationConfig)
        .join(UserOrganization)
        .outerjoin(OrganizationConfig)
        .where(
            UserOrganization.user_id == user_id,
            UserOrganization.role_id == ADMIN_ROLE_ID,  # Only where the user is admin
            UserOrganization.org_id == Organization.id,
            OrganizationConfig.org_id == Organization.id
        )
        .offset((page - 1) * limit)
        .limit(limit)
    )

    # Execute single query to get all data
    org_data = (await db_session.execute(statement)).all()

    # Process results in memory
    orgsWithConfig = []
    for org, org_config in org_data:
        config = OrganizationConfig.model_validate(org_config) if org_config else {}
        org_read = OrganizationRead(**org.model_dump(), config=config)
        orgsWithConfig.append(org_read)

    return orgsWithConfig


async def get_orgs_by_user(
    request: Request,
    db_session: AsyncSession,
    user_id: int,
    page: int = 1,
    limit: int = 10,
) -> list[OrganizationRead]:
    # Join Organization, UserOrganization and OrganizationConfig in a single query
    statement = (
        select(Organization, OrganizationConfig, UserOrganization.role_id)
        .join(UserOrganization)
        .outerjoin(OrganizationConfig)
        .where(
            UserOrganization.user_id == user_id,
            UserOrganization.org_id == Organization.id,
            OrganizationConfig.org_id == Organization.id
        )
        .offset((page - 1) * limit)
        .limit(limit)
    )

    # Execute single query to get all data
    org_data = (await db_session.execute(statement)).all()

    # Process results in memory
    orgsWithConfig = []
    for org, org_config, role_id in org_data:
        config = OrganizationConfig.model_validate(org_config) if org_config else {}
        org_read = OrganizationRead(**org.model_dump(), config=config)
        orgsWithConfig.append(con_alcance(org_read, TODO if role_id in ADMIN_OR_MAINTAINER_ROLE_IDS else DENTRO))

    return orgsWithConfig


# Config related
def _deep_copy_config(org_config: OrganizationConfig) -> dict:
    """Deep copy config dict so SQLAlchemy detects changes."""
    return json.loads(json.dumps(org_config.config or {}))


def _is_v2_config(config: dict) -> bool:
    """Check if config is v2 format."""
    return config.get("config_version", "1.0").startswith("2")


async def update_org_signup_mechanism(
    request: Request,
    signup_mechanism: Literal["open", "inviteOnly"],
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Get org config
    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        logging.error(f"Organization {org_id} has no config")
        raise HTTPException(
            status_code=404,
            detail="Organization config not found",
        )

    updated_config = _deep_copy_config(org_config)

    if _is_v2_config(updated_config):
        updated_config.setdefault("admin_toggles", {}).setdefault("members", {})
        updated_config["admin_toggles"]["members"]["signup_mode"] = signup_mechanism
    else:
        updated_config.setdefault("features", {}).setdefault("members", {
            "enabled": True, "signup_mode": "open", "admin_limit": 1, "limit": 10
        })
        updated_config["features"]["members"]["signup_mode"] = signup_mechanism

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    # Explicit Redis invalidation — the SA after_update hook does this too,
    # but signup method changes must take effect instantly on the public
    # /signup page, so we don't want to rely on the hook's success.
    from src.services.orgs.cache import invalidate_org_cache
    invalidate_org_cache(org.slug)

    await dispatch_webhooks(
        event_name="org_signup_method_changed",
        org_id=org_id,
        data={"signup_mechanism": signup_mechanism},
    )

    return {"detail": "Signup mechanism updated"}


async def update_org_ai_config(
    request: Request,
    ai_enabled: Optional[bool],
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
    copilot_enabled: Optional[bool] = None,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Get org config
    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        logging.error(f"Organization {org_id} has no config")
        raise HTTPException(
            status_code=404,
            detail="Organization config not found",
        )

    updated_config = _deep_copy_config(org_config)

    if _is_v2_config(updated_config):
        updated_config.setdefault("admin_toggles", {}).setdefault("ai", {})
        if ai_enabled is not None:
            updated_config["admin_toggles"]["ai"]["disabled"] = not ai_enabled
        if copilot_enabled is not None:
            updated_config["admin_toggles"]["ai"]["copilot_enabled"] = copilot_enabled
    else:
        updated_config.setdefault("features", {}).setdefault("ai", {"enabled": True, "limit": 10})
        if ai_enabled is not None:
            updated_config["features"]["ai"]["enabled"] = ai_enabled
        if copilot_enabled is not None:
            updated_config["features"]["ai"]["copilot_enabled"] = copilot_enabled
        if "model" in updated_config["features"]["ai"]:
            del updated_config["features"]["ai"]["model"]

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    await dispatch_webhooks(
        event_name="org_ai_config_changed",
        org_id=org_id,
        data={"ai_enabled": ai_enabled, "copilot_enabled": copilot_enabled},
    )

    return {"detail": "AI configuration updated"}


async def _update_feature_toggle(
    request: Request,
    feature: str,
    enabled: bool,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
    v1_default: dict | None = None,
) -> dict:
    """Generic helper for updating a feature's enabled/disabled state."""
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    updated_config = _deep_copy_config(org_config)

    if _is_v2_config(updated_config):
        updated_config.setdefault("admin_toggles", {}).setdefault(feature, {})
        updated_config["admin_toggles"][feature]["disabled"] = not enabled
    else:
        updated_config.setdefault("features", {})
        if feature not in updated_config["features"]:
            updated_config["features"][feature] = v1_default or {"enabled": True}
        updated_config["features"][feature]["enabled"] = enabled

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": f"{feature.capitalize()} configuration updated"}


async def update_org_communities_config(
    request: Request,
    communities_enabled: bool,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    return await _update_feature_toggle(
        request, "communities", communities_enabled, org_id, current_user, db_session,
        v1_default={"enabled": True},
    )


async def update_org_payments_config(
    request: Request,
    payments_enabled: bool,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    result = await _update_feature_toggle(
        request, "payments", payments_enabled, org_id, current_user, db_session,
        v1_default={"enabled": False},
    )

    await dispatch_webhooks(
        event_name="org_payments_config_changed",
        org_id=org_id,
        data={"payments_enabled": payments_enabled},
    )

    return result


async def update_org_collections_config(
    request: Request,
    collections_enabled: bool,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    return await _update_feature_toggle(
        request, "collections", collections_enabled, org_id, current_user, db_session,
        v1_default={"enabled": True},
    )


async def update_org_courses_config(
    request: Request,
    courses_enabled: bool,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    return await _update_feature_toggle(
        request, "courses", courses_enabled, org_id, current_user, db_session,
        v1_default={"enabled": True, "limit": 100},
    )


async def update_org_podcasts_config(
    request: Request,
    podcasts_enabled: bool,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    return await _update_feature_toggle(
        request, "podcasts", podcasts_enabled, org_id, current_user, db_session,
        v1_default={"enabled": False, "limit": 10},
    )


async def update_org_boards_config(
    request: Request,
    boards_enabled: bool,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    return await _update_feature_toggle(
        request, "boards", boards_enabled, org_id, current_user, db_session,
        v1_default={"enabled": False, "limit": 10},
    )


async def update_org_playgrounds_config(
    request: Request,
    playgrounds_enabled: bool,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    return await _update_feature_toggle(
        request, "playgrounds", playgrounds_enabled, org_id, current_user, db_session,
        v1_default={"enabled": False, "limit": 10},
    )


async def update_org_color_config(
    request: Request,
    color: str,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    updated_config = _deep_copy_config(org_config)

    if _is_v2_config(updated_config):
        updated_config.setdefault("customization", {}).setdefault("general", {})
        updated_config["customization"]["general"]["color"] = color
    else:
        updated_config.setdefault("general", {"enabled": True, "color": "", "watermark": True})
        updated_config["general"]["color"] = color

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Color configuration updated"}


async def update_org_footer_text_config(
    request: Request,
    footer_text: str,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    updated_config = _deep_copy_config(org_config)

    if _is_v2_config(updated_config):
        updated_config.setdefault("customization", {}).setdefault("general", {})
        updated_config["customization"]["general"]["footer_text"] = footer_text
    else:
        updated_config.setdefault("general", {"enabled": True, "color": "", "footer_text": "", "watermark": True})
        updated_config["general"]["footer_text"] = footer_text

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Footer text configuration updated"}


async def update_org_community_panel_config(
    request: Request,
    panel: dict,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    updated_config = _deep_copy_config(org_config)
    # Stored as a top-level key so it round-trips for both v1 and v2 configs.
    updated_config["community_panel"] = {
        "welcome": panel.get("welcome", ""),
        "rules": panel.get("rules", ""),
        "tips": panel.get("tips", ""),
    }

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Community panel configuration updated"}


def limpiar_portada(datos: dict) -> dict:
    """La portada de un espacio (Recursos, un canal): título, frase e imagen
    (subida en «Editar portada» o una dirección https). Sin imagen se pinta el
    degradado de la escuela. `solo_imagen`: el diseño ya trae el título, se
    enseña entero y sin texto encima."""
    datos = datos if isinstance(datos, dict) else {}
    imagen = str(datos.get("imagen") or "").strip()[:500]
    if imagen and not imagen.startswith(("https://", "/")):
        imagen = ""
    return {
        "titulo": str(datos.get("titulo") or "").strip()[:80],
        "subtitulo": str(datos.get("subtitulo") or "").strip()[:200],
        "imagen": imagen,
        "solo_imagen": bool(imagen) and datos.get("solo_imagen") is True,
    }


async def update_org_portada_config(
    request: Request,
    clave: str,
    datos: dict,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    """Guarda la portada de un espacio en org_config `portadas[clave]`
    (rediseño, rama diseno). Solo administradores."""
    clave = str(clave or "").strip()[:80]
    if not clave:
        raise HTTPException(status_code=400, detail="Falta el espacio")
    org = (await db_session.execute(select(Organization).where(Organization.id == org_id))).scalars().first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)
    org_config = (await db_session.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org.id))).scalars().first()
    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")
    updated_config = _deep_copy_config(org_config)
    portadas = updated_config.get("portadas") if isinstance(updated_config.get("portadas"), dict) else {}
    portadas[clave] = limpiar_portada(datos)
    updated_config["portadas"] = portadas
    org_config.config = updated_config
    org_config.update_date = str(datetime.now())
    db_session.add(org_config)
    await db_session.commit()
    try:
        from src.services.orgs.cache import invalidate_org_cache, invalidate_org_config_cache

        invalidate_org_config_cache(org.id)
        invalidate_org_cache(org.slug)
    except Exception:  # noqa: BLE001
        pass
    return portadas[clave]


async def update_org_staff_titles_config(
    request: Request,
    payload: dict,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    """Cargos del equipo ("Director Académico", "Profe de conversación"…)."""
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    titles = payload.get("titles") or {}
    clean = {
        str(k): str(v).strip()[:60]
        for k, v in titles.items()
        if str(v).strip()
    }

    updated_config = _deep_copy_config(org_config)
    updated_config["staff_titles"] = {"titles": clean}

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Staff titles updated"}


async def update_org_utm_links_config(
    request: Request,
    payload: dict,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    """Bloc de notas de enlaces con UTM (solo para copiar y pegar)."""
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    raw = payload.get("links") or []
    clean = []
    for item in raw[:100]:
        if not isinstance(item, dict):
            continue
        url = str(item.get("url") or "").strip()[:600]
        if not url:
            continue
        clean.append(
            {
                "name": str(item.get("name") or "").strip()[:80],
                "url": url,
                "source": str(item.get("source") or "").strip()[:60],
                "medium": str(item.get("medium") or "").strip()[:60],
                "campaign": str(item.get("campaign") or "").strip()[:80],
                "content": str(item.get("content") or "").strip()[:80],
            }
        )

    updated_config = _deep_copy_config(org_config)
    updated_config["utm_links"] = {"links": clean}

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "UTM links updated", "count": len(clean)}


async def update_org_direct_welcome_config(
    request: Request,
    payload: dict,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    """Texto de bienvenida que recibe el alumno por mensaje directo."""
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    updated_config = _deep_copy_config(org_config)
    updated_config["direct_welcome"] = {"message": payload.get("message", "")}

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Direct welcome message updated"}


async def update_org_acceso_profes_config(
    request: Request,
    payload: dict,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    """Qué ven los profes de la formación: todo, o lo mismo que un alumno.

    Lo decide el administrador para TODA la escuela. No es una preferencia de
    cada profe: si cada uno se lo abriera por su cuenta, el administrador no
    podría saber qué está viendo su equipo en la clase del sábado, que es justo
    lo que quiere controlar.

    `rbac_check ... "update"` deja fuera al profe a propósito (solo pasan roles
    1 y 2), que es exactamente lo que hace falta aquí: el profe no puede
    cambiar lo que él mismo ve.
    """
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    updated_config = _deep_copy_config(org_config)
    updated_config["acceso_profes"] = {"ven_todo": bool(payload.get("ven_todo"))}

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"ven_todo": bool(payload.get("ven_todo"))}


async def get_org_acceso_profes_config(org_id: int, db_session: AsyncSession) -> dict:
    """Lo guardado hoy. Nunca lanza: si no se puede leer, "como un alumno"."""
    try:
        fila = (
            await db_session.execute(
                select(OrganizationConfig).where(OrganizationConfig.org_id == org_id)
            )
        ).scalars().first()
        if not fila or not isinstance(fila.config, dict):
            return {"ven_todo": False}
        return {"ven_todo": bool((fila.config.get("acceso_profes") or {}).get("ven_todo"))}
    except Exception:  # noqa: BLE001
        return {"ven_todo": False}


async def update_org_acceso_closer_config(
    request: Request,
    payload: dict,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    """Qué ve el closer además de Contactos. Solo administradores: el closer
    no puede abrirse a sí mismo los números."""
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    org_config = (
        await db_session.execute(
            select(OrganizationConfig).where(OrganizationConfig.org_id == org_id)
        )
    ).scalars().first()
    if not org_config:
        raise HTTPException(status_code=404, detail="Organization config not found")

    updated_config = _deep_copy_config(org_config)
    # Se mezcla con lo que había: cada interruptor de la pantalla manda solo
    # lo suyo (`numeros`, o `alcance` desde el 05/11).
    from src.services.panel.alcance import alcance_valido

    antes = updated_config.get("acceso_closer") or {}
    nuevo = {
        "numeros": bool(payload.get("numeros")) if payload.get("numeros") is not None else bool(antes.get("numeros")),
        "alcance": alcance_valido(payload.get("alcance") if payload.get("alcance") is not None else antes.get("alcance")),
    }
    updated_config["acceso_closer"] = nuevo

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return nuevo


async def get_org_acceso_closer_config(org_id: int, db_session: AsyncSession) -> dict:
    """Lo guardado hoy. Nunca lanza: si no se puede leer, solo Contactos."""
    try:
        fila = (
            await db_session.execute(
                select(OrganizationConfig).where(OrganizationConfig.org_id == org_id)
            )
        ).scalars().first()
        from src.services.panel.alcance import alcance_valido

        if not fila or not isinstance(fila.config, dict):
            return {"numeros": False, "alcance": alcance_valido(None)}
        guardado = fila.config.get("acceso_closer") or {}
        return {"numeros": bool(guardado.get("numeros")), "alcance": alcance_valido(guardado.get("alcance"))}
    except Exception:  # noqa: BLE001
        return {"numeros": False, "alcance": "todo"}


async def get_org_email_texts(org_id: int, db_session: AsyncSession) -> dict:
    """Los textos de los correos que esta escuela tiene cambiados. Nunca lanza."""
    from src.services.email.textos import limpiar

    org_config = (
        await db_session.execute(
            select(OrganizationConfig).where(OrganizationConfig.org_id == org_id)
        )
    ).scalars().first()
    if org_config is None or not isinstance(org_config.config, dict):
        return {}
    return limpiar(org_config.config.get("email_texts") or {})


async def update_org_email_texts(
    request: Request,
    payload: dict,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    """
    Guarda los textos cambiados de los correos automáticos.

    `limpiar` tira todo lo que no esté declarado como editable, así que por aquí
    NO se puede tocar el correo del pago ni el de la contraseña por mucho que se
    manden esas claves en el cuerpo de la petición. La puerta está en el
    servidor, no en la pantalla.
    """
    from src.services.email.textos import limpiar

    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    org_config = (
        await db_session.execute(
            select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
        )
    ).scalars().first()
    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    updated_config = _deep_copy_config(org_config)
    updated_config["email_texts"] = limpiar(payload.get("textos") or {})

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())
    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Email texts updated", "textos": updated_config["email_texts"]}


async def update_org_weekly_class_banner_config(
    request: Request,
    banner: dict,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    updated_config = _deep_copy_config(org_config)
    # Stored as a top-level key so it round-trips for both v1 and v2 configs.
    updated_config["weekly_class_banner"] = {
        "title": banner.get("title", ""),
        "subtitle": banner.get("subtitle", ""),
        "live_url": banner.get("live_url", ""),
        "next_day": banner.get("next_day", ""),
        "next_weekday": banner.get("next_weekday", ""),
        "next_date": banner.get("next_date", ""),
        "schedule": banner.get("schedule", ""),
        "teacher": banner.get("teacher", ""),
        "duration": banner.get("duration", ""),
    }

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Weekly class banner configuration updated"}


async def update_org_drip_config(
    request: Request,
    drip: dict,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    """Save drip-content settings (time-based chapter unlocking) to org config.

    Shape stored at top-level ``config["drip_content"]``:
        {"enabled": bool,
         "chapters": {"<chapter_uuid>": <day_offset:int>},
         "fechas":   {"<chapter_uuid>": "2026-09-21"}}

    La fecha manda sobre los días: ver `DripContentConfig` y
    `services/courses/locks.py::drip_locked_chapters`.
    """
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    # Normalize the per-chapter offsets to clean non-negative ints.
    raw_chapters = drip.get("chapters") or {}
    chapters: dict[str, int] = {}
    if isinstance(raw_chapters, dict):
        for key, value in raw_chapters.items():
            try:
                days = int(value)
            except (ValueError, TypeError):
                continue
            chapters[str(key)] = max(0, days)

    # ⚠️ Las fechas fijas también se guardan. Se quedaron fuera al añadirlas:
    # el esquema las aceptaba y el lector las usaba, pero AQUÍ se construía el
    # objeto solo con `enabled` y `chapters`, así que se tiraban en silencio.
    # Síntoma: pones las fechas, guardas, sales y vuelves, y no hay ninguna.
    raw_fechas = drip.get("fechas") or {}
    fechas: dict[str, str] = {}
    if isinstance(raw_fechas, dict):
        for key, value in raw_fechas.items():
            texto = str(value or "").strip()
            if not texto:
                continue
            try:
                datetime.fromisoformat(texto)
            except (ValueError, TypeError):
                continue  # nada de basura: una fecha ilegible no abre ni cierra
            fechas[str(key)] = texto

    drip_content = {
        "enabled": bool(drip.get("enabled")),
        "chapters": chapters,
        "fechas": fechas,
    }

    updated_config = _deep_copy_config(org_config)

    # La apertura por avance: si llega, se limpia; si no llega (una pantalla
    # vieja que no la conoce), se conserva la guardada. Así guardar el
    # calendario nunca la borra sin querer.
    from src.services.courses.avance_modulos import ajustes_avance

    if isinstance(drip.get("avance"), dict):
        drip_content["avance"] = ajustes_avance({"avance": drip["avance"]})
    else:
        anterior = (updated_config.get("drip_content") or {}) if isinstance(updated_config, dict) else {}
        if isinstance(anterior, dict) and isinstance(anterior.get("avance"), dict):
            drip_content["avance"] = anterior["avance"]
    # Top-level key so it round-trips for both v1 and v2 configs.
    updated_config["drip_content"] = drip_content

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Drip content configuration updated", "drip_content": drip_content}


async def update_org_font_config(
    request: Request,
    font: str,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    updated_config = _deep_copy_config(org_config)

    if _is_v2_config(updated_config):
        updated_config.setdefault("customization", {}).setdefault("general", {})
        updated_config["customization"]["general"]["font"] = font
    else:
        updated_config.setdefault("general", {"enabled": True, "color": "", "watermark": True})
        updated_config["general"]["font"] = font

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Font configuration updated"}


async def update_org_default_language_config(
    request: Request,
    default_language: str,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    from src.services.email.translations import SUPPORTED_LANGUAGES

    if default_language not in SUPPORTED_LANGUAGES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported language code. Supported: {', '.join(SUPPORTED_LANGUAGES)}",
        )

    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    updated_config = _deep_copy_config(org_config)

    if _is_v2_config(updated_config):
        updated_config.setdefault("customization", {}).setdefault("general", {})
        updated_config["customization"]["general"]["default_language"] = default_language
    else:
        updated_config.setdefault("general", {"enabled": True, "color": "", "watermark": True})
        updated_config["general"]["default_language"] = default_language

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Default language updated"}


def get_org_default_language(org_config: OrganizationConfig | None) -> str:
    """Read the org's default language from its config, falling back to 'en'."""
    if org_config is None or not org_config.config:
        return "en"
    cfg = org_config.config
    v2 = cfg.get("customization", {}).get("general", {}).get("default_language")
    if v2:
        return v2
    v1 = cfg.get("general", {}).get("default_language")
    return v1 or "en"


async def update_org_watermark_config(
    request: Request,
    watermark_enabled: bool,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    updated_config = _deep_copy_config(org_config)

    # Free plan in SaaS always shows watermark; OSS/EE self-hosters can disable it
    from src.core.deployment_mode import get_deployment_mode
    plan = updated_config.get("plan", updated_config.get("cloud", {}).get("plan", "free"))
    if get_deployment_mode() == "saas" and plan == "free" and not watermark_enabled:
        raise HTTPException(status_code=403, detail="Watermark cannot be disabled on the free plan")

    if _is_v2_config(updated_config):
        updated_config.setdefault("customization", {}).setdefault("general", {})
        updated_config["customization"]["general"]["watermark"] = watermark_enabled
    else:
        updated_config.setdefault("general", {})
        updated_config["general"]["watermark"] = watermark_enabled

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Watermark configuration updated"}


async def update_org_auth_branding_config(
    request: Request,
    auth_branding: AuthBrandingConfig,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")

    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        raise HTTPException(status_code=404, detail="Organization config not found")

    updated_config = _deep_copy_config(org_config)
    branding_data = json.loads(auth_branding.model_dump_json())

    if _is_v2_config(updated_config):
        updated_config.setdefault("customization", {})
        updated_config["customization"]["auth_branding"] = branding_data
    else:
        updated_config.setdefault("general", {"enabled": True, "color": "", "footer_text": "", "watermark": True, "auth_branding": {}})
        updated_config["general"]["auth_branding"] = branding_data

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Auth branding configuration updated"}


async def upload_org_auth_background_service(
    request: Request,
    background_file: UploadFile,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> dict:
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Upload background
    name_in_disk = await upload_org_auth_background(background_file, org.org_uuid)

    return {
        "detail": "Auth background uploaded successfully",
        "filename": name_in_disk
    }


async def get_org_join_mechanism(
    request: Request,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "read", db_session)

    # Get org config
    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        logging.error(f"Organization {org_id} has no config")
        raise HTTPException(
            status_code=404,
            detail="Organization config not found",
        )

    config = org_config.config or {}
    version = config.get("config_version", "1.0")

    if version.startswith("2"):
        signup_mechanism = config.get("admin_toggles", {}).get("members", {}).get("signup_mode", "open")
    else:
        signup_mechanism = config.get("features", {}).get("members", {}).get("signup_mode", "open")

    # Nawar (22/12/2026): esta escuela es siempre por invitación, diga lo que
    # diga el ajuste de fábrica («open»). LEARNHOUSE_REGISTRO_ABIERTO=si lo abre.
    if signup_mechanism == "open" and (os.environ.get("LEARNHOUSE_REGISTRO_ABIERTO") or "").strip().lower() not in ("si", "sí", "true", "1"):
        return "inviteOnly"
    return signup_mechanism

async def upload_org_preview_service(
    preview_file: UploadFile,
    org_uuid: str,
) -> dict:
    # No need for request or current_user since we're not doing RBAC checks for previews

    # Upload preview
    name_in_disk = await upload_org_preview(preview_file, org_uuid)

    return {
        "detail": "Preview uploaded successfully",
        "filename": name_in_disk
    }

async def update_org_landing(
    request: Request,
    landing_object: dict,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Get org config
    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        logging.error(f"Organization {org_id} has no config")
        raise HTTPException(
            status_code=404,
            detail="Organization config not found",
        )

    updated_config = _deep_copy_config(org_config)

    if _is_v2_config(updated_config):
        updated_config.setdefault("customization", {})
        updated_config["customization"]["landing"] = landing_object
    else:
        updated_config["landing"] = landing_object

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Landing object updated"}

async def update_org_roadmap(
    request: Request,
    roadmap_object: dict,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Get org config
    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        logging.error(f"Organization {org_id} has no config")
        raise HTTPException(
            status_code=404,
            detail="Organization config not found",
        )

    updated_config = _deep_copy_config(org_config)

    if _is_v2_config(updated_config):
        updated_config.setdefault("customization", {})
        updated_config["customization"]["roadmap"] = roadmap_object
    else:
        updated_config["roadmap"] = roadmap_object

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Roadmap object updated"}

async def _es_del_equipo(
    current_user: PublicUser | AnonymousUser,
    org_id: int,
    db_session: AsyncSession,
) -> bool:
    """
    ¿Esta persona atiende alumnos? Administrador, moderador o profe.

    Es un permiso MÁS AMPLIO que `rbac_check … "update"`, que solo deja pasar a
    los administradores. Se usa donde la tarea es dar clase y no dirigir la
    escuela. Espejo de `isStaff` en `components/Hooks/useAdminStatus.tsx`.
    """
    if getattr(current_user, "is_superadmin", False):
        return True
    user_id = getattr(current_user, "id", None)
    if not user_id:
        return False
    user_org = (
        await db_session.execute(
            select(UserOrganization).where(
                UserOrganization.user_id == user_id,
                UserOrganization.org_id == org_id,
            )
        )
    ).scalars().first()
    return bool(user_org and user_org.role_id in STAFF_ROLE_IDS)


async def update_org_events(
    request: Request,
    events_object: dict,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # El calendario lo lleva quien DA CLASE, no solo quien dirige la escuela:
    # el profe tiene que poder poner la clase semanal. Es la excepción; todo lo
    # demás de la organización sigue pidiendo permiso de administrador.
    if not await _es_del_equipo(current_user, org.id, db_session):
        await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Get org config
    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        logging.error(f"Organization {org_id} has no config")
        raise HTTPException(
            status_code=404,
            detail="Organization config not found",
        )

    updated_config = _deep_copy_config(org_config)

    if _is_v2_config(updated_config):
        updated_config.setdefault("customization", {})
        updated_config["customization"]["events"] = events_object
    else:
        updated_config["events"] = events_object

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "Events object updated"}

async def update_org_faq(
    request: Request,
    faq_object: dict,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Get org config
    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        logging.error(f"Organization {org_id} has no config")
        raise HTTPException(
            status_code=404,
            detail="Organization config not found",
        )

    updated_config = _deep_copy_config(org_config)

    if _is_v2_config(updated_config):
        updated_config.setdefault("customization", {})
        updated_config["customization"]["faq"] = faq_object
    else:
        updated_config["faq"] = faq_object

    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "FAQ object updated"}

async def upload_org_landing_content_service(
    request: Request,
    content_file: UploadFile,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> dict:
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Upload content
    name_in_disk = await upload_org_landing_content(content_file, org.org_uuid)

    return {
        "detail": "Landing content uploaded successfully",
        "filename": name_in_disk
    }

async def update_org_seo_config(
    request: Request,
    seo_config: SeoOrgConfig,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
):
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Get org config
    statement = select(OrganizationConfig).where(OrganizationConfig.org_id == org.id)
    org_config = (await db_session.execute(statement)).scalars().first()

    if org_config is None:
        logging.error(f"Organization {org_id} has no config")
        raise HTTPException(
            status_code=404,
            detail="Organization config not found",
        )

    updated_config = _deep_copy_config(org_config)
    seo_data = json.loads(seo_config.model_dump_json())

    if _is_v2_config(updated_config):
        updated_config.setdefault("customization", {})
        updated_config["customization"]["seo"] = seo_data
    else:
        updated_config["seo"] = seo_data

    # Update the database with the new dictionary
    org_config.config = updated_config
    org_config.update_date = str(datetime.now())

    db_session.add(org_config)
    await db_session.commit()
    await db_session.refresh(org_config)

    return {"detail": "SEO configuration updated"}


async def upload_org_og_image_service(
    request: Request,
    og_image_file: UploadFile,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> dict:
    statement = select(Organization).where(Organization.id == org_id)
    org = (await db_session.execute(statement)).scalars().first()

    if not org:
        raise HTTPException(
            status_code=404,
            detail="Organization not found",
        )

    # RBAC check
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)

    # Upload OG image
    name_in_disk = await upload_org_og_image(og_image_file, org.org_uuid)

    return {
        "detail": "OG image uploaded successfully",
        "filename": name_in_disk
    }


## 🔒 RBAC Utils ##


async def rbac_check(
    request: Request,
    org_uuid: str,
    current_user: PublicUser | AnonymousUser | InternalUser | APITokenUser,
    action: Literal["create", "read", "update", "delete"],
    db_session: AsyncSession,
):
    # Organizations are readable by anyone
    if action == "read":
        return True

    # Internal users can do anything
    if isinstance(current_user, InternalUser):
        return True

    # API Token path: verify token has permissions for this action on organizations
    if isinstance(current_user, APITokenUser):
        # SECURITY: API tokens should NOT be allowed to delete organizations
        # Organization deletion is a critical operation that should only be
        # performed by authenticated admin users, not programmatic API tokens
        if action == "delete":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="API tokens are not allowed to delete organizations",
            )

        # Verify token belongs to this organization
        org = (await db_session.execute(
            select(Organization).where(Organization.org_uuid == org_uuid)
        )).scalars().first()

        if not org or org.id != current_user.org_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="API token cannot access resources outside its organization",
            )

        # Check token's rights for organizations (not payments!)
        if not current_user.rights:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="API token has no permissions configured",
            )

        rights = current_user.rights
        if isinstance(rights, dict):
            org_rights = rights.get("organizations", {})
            has_permission = org_rights.get(f"action_{action}", False)
        else:
            org_rights = getattr(rights, "organizations", None)
            has_permission = getattr(org_rights, f"action_{action}", False) if org_rights else False

        if not has_permission:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"API token does not have '{action}' permission for organizations",
            )
        return True

    # Regular user path
    else:
        isUserAnon = await authorization_verify_if_user_is_anon(current_user.id)

        isAllowedOnOrgAdminStatus = (
            await authorization_verify_based_on_org_admin_status(
                request, current_user.id, action, org_uuid, db_session
            )
        )

        if isUserAnon:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="You should be logged in to be able to achieve this action",
            )

        if not isAllowedOnOrgAdminStatus:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User rights (admin status) : You don't have the right to perform this action",
            )


## 🔒 RBAC Utils ##
