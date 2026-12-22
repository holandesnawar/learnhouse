"""Mensajes directos entre el alumno y el equipo de la escuela."""

from typing import List, Optional

from fastapi import APIRouter, Body, Depends, File, Form, Request, UploadFile
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.direct_messages import (
    DirectMessageRead,
    DirectThreadDetail,
    DirectThreadRead,
    DirectoryEntry,
)
from src.db.users import PublicUser
from src.security.auth import get_current_user, solo_mira
from src.services.messages.direct import (
    delete_message,
    delete_thread,
    directory,
    edit_message,
    react_message,
    get_thread,
    list_threads,
    mark_read,
    open_thread_with,
    post_message,
    unread_total,
    upload_message_attachment,
)

router = APIRouter()


@router.get("/threads", summary="Conversaciones (el equipo las ve todas).")
async def api_threads(
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
) -> List[DirectThreadRead]:
    return await list_threads(current_user, db_session, crear=not solo_mira(request))


@router.get("/unread", summary="Mensajes sin leer (enciende el sobre del menú).")
async def api_unread(
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
) -> dict:
    return await unread_total(current_user, db_session, crear=not solo_mira(request))


@router.get("/thread", summary="Mi conversación con el equipo.")
async def api_my_thread(
    request: Request,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
) -> DirectThreadDetail:
    mira = solo_mira(request)
    return await get_thread(None, current_user, db_session, marcar=not mira, crear=not mira)


@router.get("/thread/{thread_id}", summary="Una conversación concreta.")
async def api_thread(
    request: Request,
    thread_id: int,
    marcar: bool = True,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
) -> DirectThreadDetail:
    """`marcar=false`: pedirla por adelantado sin darla por leída."""
    mira = solo_mira(request)
    return await get_thread(thread_id, current_user, db_session, marcar=marcar and not mira, crear=not mira)


@router.post("/thread/{thread_id}/read", summary="Marcar la conversación como leída.")
async def api_mark_read(
    thread_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
) -> dict:
    return await mark_read(thread_id, current_user, db_session)


@router.post(
    "/send",
    summary="Escribir un mensaje (texto y/o nota de voz).",
    description=(
        "Va como multipart para poder adjuntar el audio. Sin thread_id, el "
        "alumno escribe en su propia conversación."
    ),
)
async def api_send(
    thread_id: Optional[int] = Form(None),
    body: str = Form(""),
    audio_seconds: int = Form(0),
    audio: Optional[UploadFile] = File(None),
    # Fotos y archivos ya subidos por /messages/attachments, como JSON:
    # [{"url": …, "name": …, "kind": "image", "size": 1234}].
    attachments: str = Form(""),
    # Solo lo usa el equipo: manda además un correo avisando al alumno (sin
    # contar lo que dice el mensaje).
    notify: bool = Form(False),
    # A qué mensaje contesta, si contesta a alguno.
    reply_to_id: Optional[int] = Form(None),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
) -> DirectMessageRead:
    return await post_message(
        thread_id,
        body,
        audio,
        audio_seconds,
        current_user,
        db_session,
        notify,
        attachments=attachments,
        reply_to_id=reply_to_id,
    )


@router.patch(
    "/message/{message_id}",
    summary="Corregir un mensaje propio (12 h).",
)
async def api_edit_message(
    message_id: int,
    body: str = Body(..., embed=True),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
) -> dict:
    return await edit_message(message_id, body, current_user, db_session)


@router.post(
    "/message/{message_id}/reaccion",
    summary="Poner o quitar una reacción con emoji.",
)
async def api_react_message(
    message_id: int,
    emoji: str = Body(..., embed=True),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
) -> dict:
    return await react_message(message_id, emoji, current_user, db_session)


@router.delete(
    "/message/{message_id}",
    summary="Retirar un mensaje (el tuyo reciente, o cualquiera si atiendes alumnos).",
)
async def api_delete_message(
    message_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
) -> dict:
    return await delete_message(message_id, current_user, db_session)


@router.delete(
    "/thread/{thread_id}",
    summary="Borrar una conversación entera. Solo administradores.",
)
async def api_delete_thread(
    thread_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
) -> dict:
    return await delete_thread(thread_id, current_user, db_session)


@router.post(
    "/attachments",
    summary="Sube una foto o un archivo para un mensaje directo.",
    description=(
        "Guarda el archivo (en Cloudflare R2 si está configurado, si no en el "
        "volumen) y devuelve {url, name, kind, size} para mandarlo con el "
        "mensaje. Es el mismo almacén que usa el chat de la comunidad."
    ),
)
async def api_upload_attachment(
    file: UploadFile,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
) -> dict:
    return await upload_message_attachment(file, current_user, db_session)


@router.get(
    "/directory",
    summary="A quién puedo escribir (el alumno ve al equipo; el equipo, a los alumnos).",
)
async def api_directory(
    q: str = "",
    scope: str = "auto",
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
) -> List[DirectoryEntry]:
    return await directory(q, current_user, db_session, scope=scope)


@router.post("/open/{peer_id}", summary="Abrir la conversación con esa persona.")
async def api_open(
    peer_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
) -> DirectThreadDetail:
    return await open_thread_with(peer_id, current_user, db_session)
