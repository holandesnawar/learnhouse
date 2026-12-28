"""
Mensajes directos alumno ↔ equipo.

Reglas del sitio:
- Por defecto el alumno escribe "al equipo": ese hilo lo ve cualquier moderador.
  Es lo que sale sin tener que elegir nada.
- Si quiere, puede buscar a un moderador concreto y abrir una conversación con
  él. Esa la ven esa persona y los administradores (que mandan en la escuela).
- El equipo ve su bandeja y puede buscar a cualquier alumno para escribirle
  primero.
- Al crear el hilo se mete solo el mensaje de bienvenida de la escuela, así el
  alumno nunca se encuentra una pantalla vacía el primer día.
- Se puede mandar una nota de voz: en una escuela de idiomas es LA función
  (pronunciar, corregir), no un adorno.
"""

from src.services.email.utils import en_hilo
import json
import logging
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import HTTPException, UploadFile
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.direct_messages import (
    DirectAttachment,
    DirectReaction,
    DirectMessage,
    DirectMessageRead,
    DirectThread,
    DirectThreadDetail,
    DirectThreadRead,
    DirectoryEntry,
)
from src.db.organization_config import OrganizationConfig
from src.db.organizations import Organization
from src.db.user_organizations import UserOrganization
from src.db.users import AnonymousUser, PublicUser, User
from src.security.rbac.constants import ADMIN_ROLE_ID, STAFF_ROLE_IDS

logger = logging.getLogger(__name__)

# Audio corto: una nota de voz, no un podcast.
MAX_AUDIO_BYTES = 8 * 1024 * 1024
AUDIO_FORMATS = ("webm", "ogg", "mp3", "m4a", "mp4", "wav")

DEFAULT_WELCOME = (
    "¡Hola! Soy del equipo de Holandés Nawar. Este es tu canal directo con "
    "nosotros: escríbenos por aquí lo que necesites — dudas de la formación, "
    "de las clases o de tu cuenta. Te leemos todos los días. ¡Bienvenido/a!"
)


# Cuántas fotos/archivos caben en un mensaje. Suficiente para "mira estas tres
# frases" y poco para que nadie use el chat de almacén.
MAX_ATTACHMENTS = 4


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _parse_attachments(raw: str) -> List[DirectAttachment]:
    """
    Los adjuntos que manda el navegador, ya subidos y validados por
    `/messages/attachments`.

    Aquí solo se comprueba la forma: lo que no la tenga se tira en silencio, y
    un JSON roto no puede tumbar el envío de un mensaje.
    """
    if not raw or not raw.strip():
        return []
    try:
        data = json.loads(raw)
    except Exception:  # noqa: BLE001
        logger.warning("Adjuntos con JSON inválido: se ignoran")
        return []
    if not isinstance(data, list):
        return []

    out: List[DirectAttachment] = []
    for item in data[:MAX_ATTACHMENTS]:
        if not isinstance(item, dict):
            continue
        url = str(item.get("url") or "").strip()
        if not url:
            continue
        kind = str(item.get("kind") or "file").strip()
        out.append(
            DirectAttachment(
                url=url,
                name=str(item.get("name") or "")[:120],
                kind=kind if kind in ("image", "audio", "file") else "file",
                size=int(item.get("size") or 0),
            )
        )
    return out


def _attachments_of(message: DirectMessage) -> List[DirectAttachment]:
    """Lo guardado en la columna, listo para devolver."""
    return _parse_attachments(getattr(message, "attachments", "") or "")


def _uid(current_user) -> int:
    uid = getattr(current_user, "id", None)
    if not uid:
        raise HTTPException(status_code=401, detail="Authentication required")
    return int(uid)


async def _org(org_id: int, db_session: AsyncSession) -> Organization:
    org = (
        await db_session.execute(select(Organization).where(Organization.id == org_id))
    ).scalars().first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    return org


async def _default_org_id(user_id: int, db_session: AsyncSession) -> int:
    """La escuela del usuario. En single-tenancy solo hay una."""
    org_id = (
        await db_session.execute(
            select(UserOrganization.org_id).where(UserOrganization.user_id == user_id)
        )
    ).scalars().first()
    if not org_id:
        raise HTTPException(status_code=404, detail="No organization for this user")
    return int(org_id)


async def is_staff(user_id: int, org_id: int, db_session: AsyncSession) -> bool:
    uo = (
        await db_session.execute(
            select(UserOrganization).where(
                UserOrganization.user_id == user_id,
                UserOrganization.org_id == org_id,
            )
        )
    ).scalars().first()
    return bool(uo and uo.role_id in STAFF_ROLE_IDS)


async def is_admin_user(user_id: int, org_id: int, db_session: AsyncSession) -> bool:
    """Los administradores ven todas las conversaciones; los moderadores, las suyas."""
    uo = (
        await db_session.execute(
            select(UserOrganization).where(
                UserOrganization.user_id == user_id,
                UserOrganization.org_id == org_id,
            )
        )
    ).scalars().first()
    return bool(uo and uo.role_id == ADMIN_ROLE_ID)


async def welcome_text(org_id: int, db_session: AsyncSession) -> str:
    row = (
        await db_session.execute(
            select(OrganizationConfig).where(OrganizationConfig.org_id == org_id)
        )
    ).scalars().first()
    if row and isinstance(row.config, dict):
        text = (row.config.get("direct_welcome") or {}).get("message")
        if isinstance(text, str) and text.strip():
            return text.strip()
    return DEFAULT_WELCOME


async def _user(user_id: Optional[int], db_session: AsyncSession) -> Optional[User]:
    if not user_id:
        return None
    return (
        await db_session.execute(select(User).where(User.id == user_id))
    ).scalars().first()


def _avatar_path(user: Optional[User]) -> str:
    """
    La foto que el usuario tenga puesta en su cuenta de la plataforma.

    Puede ser un fichero subido (vive en content/users/…) o una dirección
    completa si entró con Google y compañía: en ese caso se devuelve tal cual.
    """
    if not user or not user.avatar_image:
        return ""
    avatar = user.avatar_image
    if avatar.startswith("http://") or avatar.startswith("https://"):
        return avatar
    if not user.user_uuid:
        return ""
    return f"/content/users/{user.user_uuid}/avatars/{avatar}"


async def staff_titles(org_id: int, db_session: AsyncSession) -> dict:
    """{id_de_usuario_en_texto: "Director Académico"} — lo pone el admin."""
    row = (
        await db_session.execute(
            select(OrganizationConfig).where(OrganizationConfig.org_id == org_id)
        )
    ).scalars().first()
    if row and isinstance(row.config, dict):
        titles = (row.config.get("staff_titles") or {}).get("titles")
        if isinstance(titles, dict):
            return titles
    return {}


def _title_of(user: Optional[User], titles: dict) -> str:
    if not user or not user.id:
        return ""
    return str(titles.get(str(user.id), "")).strip()


async def _org_admin(org_id: int, db_session: AsyncSession) -> Optional[User]:
    """
    La cuenta administradora de la escuela (la de "Nawar").

    Es quien figura como autor de los mensajes automáticos: así el nombre y la
    foto salen de una cuenta de verdad de la plataforma, y cambian solos cuando
    se cambia el perfil, en vez de estar escritos a mano en el código.
    """
    return (
        await db_session.execute(
            select(User)
            .join(UserOrganization, UserOrganization.user_id == User.id)  # type: ignore
            .where(
                UserOrganization.org_id == org_id,
                UserOrganization.role_id == ADMIN_ROLE_ID,
            )
            .order_by(User.id.asc())  # type: ignore
            .limit(1)
        )
    ).scalars().first()


#: ¿Manda el logo subido a mano en el panel? No desde el 22/12/2026: el subido
#: es el antiguo. Para volver, `True` aquí y `LOGO_SUBIDO_MANDA` a `true` en
#: apps/web/lib/brand.ts (la explicación está allí).
LOGO_SUBIDO_MANDA = False
#: La N nueva sobre su azul (apps/web/public; la sirve la web, no /content).
ICONO_ESCUELA = "/nawar-icono-192.png"


async def _org_logo(org_id: int, db_session: AsyncSession) -> str:
    """El logo de la escuela: es la cara de los mensajes automáticos."""
    if not LOGO_SUBIDO_MANDA:
        return ICONO_ESCUELA
    org = await _org(org_id, db_session)
    if not org.logo_image:
        return ""
    return f"/content/orgs/{org.org_uuid}/logos/{org.logo_image}"


def _nombre_equipo(user: Optional[User]) -> str:
    """El nombre con el que el alumno ve al equipo. La cuenta de la escuela es
    el usuario «admin», sin nombre puesto, y el alumno leía «admin»
    (19/12/2026): sin nombre de verdad, «Equipo Nawar»."""
    if not user:
        return "Equipo Nawar"
    name = " ".join([p for p in [user.first_name, user.last_name] if p]).strip()
    return name or "Equipo Nawar"


def _display_name(user: Optional[User]) -> str:
    if not user:
        return "Equipo Nawar"
    name = " ".join([p for p in [user.first_name, user.last_name] if p]).strip()
    return name or user.username or "Alumno/a"


async def _hilo_con_el_equipo(org_id: int, student_id: int, db_session: AsyncSession) -> Optional[DirectThread]:
    return (
        await db_session.execute(
            select(DirectThread).where(
                DirectThread.org_id == org_id,
                DirectThread.student_id == student_id,
                DirectThread.staff_id.is_(None),  # type: ignore[union-attr]
            )
        )
    ).scalars().first()


async def get_or_create_thread(
    org_id: int,
    student_id: int,
    db_session: AsyncSession,
    staff_id: Optional[int] = None,
) -> DirectThread:
    """El hilo del alumno con el equipo (staff_id vacío) o con una persona."""
    statement = select(DirectThread).where(
        DirectThread.org_id == org_id,
        DirectThread.student_id == student_id,
    )
    statement = (
        statement.where(DirectThread.staff_id == staff_id)
        if staff_id
        else statement.where(DirectThread.staff_id.is_(None))  # type: ignore
    )
    thread = (await db_session.execute(statement)).scalars().first()
    if thread:
        return thread

    now = _now()
    thread = DirectThread(
        org_id=org_id,
        student_id=student_id,
        staff_id=staff_id,
        created_at=now,
        last_message_at=now,
    )
    db_session.add(thread)
    await db_session.commit()
    await db_session.refresh(thread)

    # La bienvenida automática es cosa del hilo "con el equipo": en una
    # conversación con una persona concreta pintaría raro.
    if staff_id is None:
        admin = await _org_admin(org_id, db_session)
        db_session.add(
            DirectMessage(
                thread_id=thread.id or 0,
                # Firmado por la cuenta admin de la escuela: el alumno ve su
                # nombre y su foto, no un remitente fantasma.
                author_id=admin.id if admin else None,
                body=await welcome_text(org_id, db_session),
                created_at=now,
            )
        )
        await db_session.commit()
    return thread


async def _unread_for_student(thread: DirectThread, db_session: AsyncSession) -> int:
    """Mensajes del equipo que el alumno aún no ha visto."""
    rows = (
        await db_session.execute(
            select(DirectMessage).where(
                DirectMessage.thread_id == thread.id,
                # OJO: en SQL `author_id != X` deja fuera las filas con
                # author_id NULL, y la bienvenida automática no tiene autor.
                # Sin este OR, el mensaje de bienvenida no encendía el sobre.
                (DirectMessage.author_id.is_(None))  # type: ignore
                | (DirectMessage.author_id != thread.student_id),
            )
        )
    ).scalars().all()
    last = thread.student_read_at or ""
    return sum(1 for m in rows if (m.created_at or "") > last)


async def _unread_for_staff(thread: DirectThread, db_session: AsyncSession) -> int:
    """Mensajes del alumno que el equipo aún no ha visto."""
    rows = (
        await db_session.execute(
            select(DirectMessage).where(
                DirectMessage.thread_id == thread.id,
                DirectMessage.author_id == thread.student_id,
            )
        )
    ).scalars().all()
    last = thread.staff_read_at or ""
    return sum(1 for m in rows if (m.created_at or "") > last)


def _vista_previa(last: Optional[DirectMessage]) -> str:
    """Lo que se lee en la bandeja: el último mensaje, en una línea."""
    if not last:
        return ""
    preview = (last.body or "").strip()
    if not preview and last.audio_file:
        preview = "🎤 Nota de voz"
    if not preview:
        # Una foto sin texto tiene que decir algo en la bandeja; si no, la
        # conversación parece vacía desde fuera.
        files = _attachments_of(last)
        if files:
            kinds = {f.kind for f in files}
            if kinds == {"image"}:
                preview = "📷 Foto" if len(files) == 1 else f"📷 {len(files)} fotos"
            elif kinds == {"audio"}:
                preview = "🎤 Nota de voz"
            else:
                preview = "📎 Archivo" if len(files) == 1 else f"📎 {len(files)} archivos"
    # Los asteriscos de la negrita (*así*) no se ven en la bandeja.
    preview = _sin_asteriscos(preview)
    if len(preview) > 90:
        preview = preview[:87].rstrip() + "…"
    return preview


def _sin_asteriscos(texto: str) -> str:
    """«*hola* qué tal» → «hola qué tal», como hace WhatsApp en su lista."""
    import re

    return re.sub(r"(^|[^\w*])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?=$|[^\w*])", r"\1\2", texto)


async def _thread_rows(
    threads: List[DirectThread], for_staff: bool, db_session: AsyncSession
) -> List[DirectThreadRead]:
    """Las filas de la bandeja, todas de una vez (06/12/2026).

    Antes cada conversación hacía unas siete consultas (sus personas, su último
    mensaje, la cuenta de la escuela, los sin leer cargando TODOS sus
    mensajes…), así que una bandeja de 60 alumnos eran más de 400 viajes a la
    base de datos y Mensajes tardaba en abrir. Ahora son seis consultas, haya
    las conversaciones que haya."""
    from sqlalchemy import func

    if not threads:
        return []
    org_id = threads[0].org_id
    ids = [t.id for t in threads if t.id is not None]
    titles = await staff_titles(org_id, db_session)

    gente_ids = {t.student_id for t in threads} | {t.staff_id for t in threads if t.staff_id}
    gente = {
        u.id: u
        for u in (
            await db_session.execute(select(User).where(User.id.in_(gente_ids)))  # type: ignore[union-attr]
        ).scalars().all()
    }

    # El último mensaje de cada conversación, en una consulta.
    ultimos_ids = (
        await db_session.execute(
            select(func.max(DirectMessage.id))
            .where(DirectMessage.thread_id.in_(ids))  # type: ignore[union-attr]
            .group_by(DirectMessage.thread_id)
        )
    ).scalars().all()
    ultimos: dict = {}
    if ultimos_ids:
        for m in (
            await db_session.execute(
                select(DirectMessage).where(DirectMessage.id.in_([i for i in ultimos_ids if i]))  # type: ignore[union-attr]
            )
        ).scalars().all():
            ultimos[m.thread_id] = m

    # Sin leer por conversación, contados en la base de datos.
    if for_staff:
        cond = [
            DirectMessage.author_id == DirectThread.student_id,
            func.coalesce(DirectMessage.created_at, "") > func.coalesce(DirectThread.staff_read_at, ""),
        ]
    else:
        cond = [
            # OJO: `author_id != X` deja fuera los NULL, y la bienvenida
            # automática no tiene autor (ver `_unread_for_student`).
            (DirectMessage.author_id.is_(None))  # type: ignore[union-attr]
            | (DirectMessage.author_id != DirectThread.student_id),
            func.coalesce(DirectMessage.created_at, "") > func.coalesce(DirectThread.student_read_at, ""),
        ]
    sin_leer = {
        tid: int(n)
        for tid, n in (
            await db_session.execute(
                select(DirectMessage.thread_id, func.count())
                .join(DirectThread, DirectThread.id == DirectMessage.thread_id)  # type: ignore[arg-type]
                .where(DirectMessage.thread_id.in_(ids), *cond)  # type: ignore[union-attr]
                .group_by(DirectMessage.thread_id)
            )
        ).all()
    }

    # La cara del equipo (la cuenta de la escuela), solo si hace falta.
    team = None
    team_avatar = ""
    if any(not t.staff_id for t in threads):
        team = await _org_admin(org_id, db_session)
        team_avatar = _avatar_path(team) if team else ""
        if not team_avatar and not for_staff:
            team_avatar = await _org_logo(org_id, db_session)

    filas: List[DirectThreadRead] = []
    for thread in threads:
        student = gente.get(thread.student_id)
        staff = gente.get(thread.staff_id) if thread.staff_id else None
        # El título es "con quién hablo yo": el equipo ve el nombre del
        # alumno; el alumno ve el equipo (la cuenta de la escuela, con su
        # nombre y su foto) o el moderador que eligió.
        quien = staff or (None if thread.staff_id else team)
        staff_name = _display_name(staff) if staff else _nombre_equipo(team)
        title = _display_name(student) if for_staff else staff_name
        if for_staff:
            title_avatar = _avatar_path(student)
        elif staff:
            title_avatar = _avatar_path(staff)
        else:
            title_avatar = team_avatar
        filas.append(
            DirectThreadRead(
                id=thread.id or 0,
                student_id=thread.student_id,
                student_name=_display_name(student),
                student_avatar=_avatar_path(student),
                last_message_at=thread.last_message_at or "",
                last_message_preview=_vista_previa(ultimos.get(thread.id)),
                unread=sin_leer.get(thread.id, 0),
                title=title,
                title_avatar=title_avatar,
                # El alumno ve el cargo de quien le atiende; el equipo no
                # necesita cargo del alumno.
                title_role="" if for_staff else _title_of(quien, titles),
                staff_id=thread.staff_id,
                staff_name=staff_name,
            )
        )
    return filas


async def _thread_row(
    thread: DirectThread, for_staff: bool, db_session: AsyncSession
) -> DirectThreadRead:
    return (await _thread_rows([thread], for_staff, db_session))[0]


async def list_threads(
    current_user: PublicUser | AnonymousUser, db_session: AsyncSession, crear: bool = True
) -> List[DirectThreadRead]:
    """`crear=False` («Ver como»): solo lo que ya hay, sin abrirle el hilo."""
    user_id = _uid(current_user)
    org_id = await _default_org_id(user_id, db_session)
    staff = await is_staff(user_id, org_id, db_session)

    if not staff:
        # El de "con el equipo" siempre existe; detrás van los que haya abierto
        # con moderadores concretos.
        if crear:
            await get_or_create_thread(org_id, user_id, db_session)
        mine = (
            await db_session.execute(
                select(DirectThread)
                .where(
                    DirectThread.org_id == org_id,
                    DirectThread.student_id == user_id,
                )
                .order_by(DirectThread.last_message_at.desc())  # type: ignore
            )
        ).scalars().all()
        # La conversación con alguien del equipo a quien has bloqueado no sale.
        from src.services.moderacion.moderacion import bloqueados_de

        bloqueados = await bloqueados_de(user_id, db_session)
        mine = [t for t in mine if not t.staff_id or t.staff_id not in bloqueados]
        return await _thread_rows(mine, False, db_session)

    admin = await is_admin_user(user_id, org_id, db_session)
    statement = select(DirectThread).where(DirectThread.org_id == org_id)
    if not admin:
        # Un moderador ve lo del equipo y lo suyo, no las conversaciones
        # privadas de otro moderador.
        statement = statement.where(
            (DirectThread.staff_id.is_(None)) | (DirectThread.staff_id == user_id)  # type: ignore
        )
    threads = (
        await db_session.execute(
            statement.order_by(DirectThread.last_message_at.desc())  # type: ignore
        )
    ).scalars().all()
    return await _thread_rows(list(threads), True, db_session)


async def _thread_for_user(
    thread_id: Optional[int], user_id: int, org_id: int, staff: bool, db_session: AsyncSession
) -> DirectThread:
    """El hilo pedido, comprobando que quien pregunta puede verlo."""
    if thread_id is None:
        return await get_or_create_thread(org_id, user_id, db_session)

    thread = (
        await db_session.execute(select(DirectThread).where(DirectThread.id == thread_id))
    ).scalars().first()
    if not thread or thread.org_id != org_id:
        raise HTTPException(status_code=404, detail="Thread not found")

    if not staff:
        if thread.student_id != user_id:
            raise HTTPException(status_code=403, detail="Not your conversation")
        return thread

    # Del equipo: los hilos con el equipo son de todos; los privados, de su
    # dueño (y de los administradores).
    if thread.staff_id and thread.staff_id != user_id:
        if not await is_admin_user(user_id, org_id, db_session):
            raise HTTPException(status_code=403, detail="Not your conversation")
    return thread


async def get_thread(
    thread_id: Optional[int],
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
    marcar: bool = True,
    crear: bool = True,
) -> DirectThreadDetail:
    """`marcar=False` no la da por leída; `crear=False` («Ver como») tampoco
    abre la conversación con el equipo si el alumno aún no la tiene."""
    user_id = _uid(current_user)
    org_id = await _default_org_id(user_id, db_session)
    staff = await is_staff(user_id, org_id, db_session)

    # El equipo no tiene conversación propia: si pide "la mía", se le devuelve
    # la bandeja vacía. (Si no, se crearía un hilo del admin consigo mismo y
    # aparecería en su propia lista de alumnos.)
    if staff and thread_id is None:
        return DirectThreadDetail(
            thread=DirectThreadRead(id=0, student_id=0, student_name=""),
            messages=[],
            is_staff=True,
        )

    if thread_id is None and not crear and await _hilo_con_el_equipo(org_id, user_id, db_session) is None:
        return DirectThreadDetail(
            thread=DirectThreadRead(id=0, student_id=user_id, student_name=""), messages=[], is_staff=False
        )

    thread = await _thread_for_user(thread_id, user_id, org_id, staff, db_session)

    org = await _org(org_id, db_session)
    rows = (
        await db_session.execute(
            select(DirectMessage)
            .where(DirectMessage.thread_id == thread.id)
            # Los 300 ÚLTIMOS (antes eran los 300 primeros: en una
            # conversación larga no se veía lo nuevo).
            .order_by(DirectMessage.created_at.desc())  # type: ignore
            .limit(300)
        )
    ).scalars().all()
    rows = list(reversed(rows))
    # Quién escribió cada mensaje, en UNA consulta (antes una por mensaje).
    autores_ids = {m.author_id for m in rows if m.author_id}
    autores = (
        {
            u.id: u
            for u in (
                await db_session.execute(select(User).where(User.id.in_(autores_ids)))  # type: ignore[union-attr]
            ).scalars().all()
        }
        if autores_ids
        else {}
    )

    # Identidad de respaldo para los mensajes automáticos antiguos (los que se
    # guardaron sin autor): la cuenta admin de la escuela. Se pide una sola vez.
    fallback = await _org_admin(org_id, db_session)
    fallback_name = _nombre_equipo(fallback)
    fallback_avatar = _avatar_path(fallback) or await _org_logo(org_id, db_session)
    titles = await staff_titles(org_id, db_session)
    fallback_title = _title_of(fallback, titles)

    # En el hilo "con el equipo" el alumno ve UNA sola voz.
    #
    # Da igual quién conteste: la bienvenida automática, tú o un asistente, todo
    # sale firmado igual, con el nombre y la foto de la escuela. Si cada persona
    # firmara con su nombre, una misma conversación tendría tres remitentes
    # distintos y el alumno no sabría con quién está hablando.
    #
    # Por debajo NO se pierde nada: cada mensaje sigue guardando su autor real,
    # y al equipo se le manda en `real_author_name`. Así se sabe siempre quién
    # respondió qué sin que el alumno vea el cambio de cara.
    #
    # En un hilo con UNA persona concreta (staff_id puesto) no aplica: ahí el
    # alumno eligió hablar con alguien en particular y tiene que verlo.
    voz_de_equipo = thread.staff_id is None

    # Para resolver las citas sin más viajes a la base de datos, y los dos
    # nombres que puede llevar una cita.
    por_id = {m.id: m for m in rows if m.id is not None}
    alumno = await _user(thread.student_id, db_session)
    nombre_alumno = _display_name(alumno) if alumno else "El alumno"
    nombre_equipo = fallback_name

    messages: List[DirectMessageRead] = []
    for m in rows:
        author = autores.get(m.author_id) if m.author_id else None
        from_staff = m.author_id != thread.student_id
        audio_url = ""
        if m.audio_file:
            audio_url = f"/content/orgs/{org.org_uuid}/voice/{m.audio_file}"

        if from_staff and voz_de_equipo:
            nombre = fallback_name
            foto = fallback_avatar
            cargo = fallback_title
            # Solo el equipo ve quién hay detrás.
            autor_real = _display_name(author) if (staff and author) else ""
        else:
            nombre = _display_name(author) if author else fallback_name
            foto = _avatar_path(author) if author else (fallback_avatar if from_staff else "")
            cargo = (_title_of(author, titles) if author else fallback_title) if from_staff else ""
            autor_real = ""

        # La cita se resuelve aquí, contra los mensajes de este mismo hilo:
        # así el front no tiene que pedir nada más para pintarla, y un mensaje
        # citado que ya se borró simplemente no se cita (en vez de dejar un
        # hueco raro).
        citado = por_id.get(m.reply_to_id) if m.reply_to_id else None
        cita_autor = ""
        cita_texto = ""
        if citado is not None:
            cita_de_equipo = citado.author_id != thread.student_id
            cita_autor = nombre_equipo if cita_de_equipo else nombre_alumno
            cita_texto = (citado.body or "").strip()[:140]
            if not cita_texto:
                cita_texto = "Nota de voz" if citado.audio_file else "Archivo"

        messages.append(
            DirectMessageRead(
                id=m.id or 0,
                body=m.body or "",
                audio_url=audio_url,
                audio_seconds=m.audio_seconds or 0,
                attachments=_attachments_of(m),
                created_at=m.created_at or "",
                author_id=m.author_id,
                author_name=nombre,
                author_avatar=foto,
                # El cargo solo tiene sentido en quien atiende, no en el alumno.
                author_title=cargo,
                real_author_name=autor_real,
                from_staff=from_staff,
                reply_to_id=m.reply_to_id,
                reply_to_author=cita_autor,
                reply_to_text=cita_texto,
                edited_at=m.edited_at or "",
                reactions=reacciones_para(m.reacciones, user_id),
            )
        )

    # Abrir el hilo cuenta como leerlo. Pedirlo por adelantado (al pasar el
    # ratón por la conversación, `marcar=False`) no.
    if marcar:
        if staff:
            thread.staff_read_at = _now()
        else:
            thread.student_read_at = _now()
        db_session.add(thread)
        await db_session.commit()

    return DirectThreadDetail(
        thread=await _thread_row(thread, staff, db_session),
        messages=messages,
        is_staff=staff,
    )


async def _notify_student_by_email(thread: DirectThread, db_session: AsyncSession) -> None:
    """Avisa al alumno de que tiene un mensaje. Best-effort: si el correo
    falla, el mensaje ya está guardado y no se pierde nada."""
    try:
        from src.services.email.textos import usar_textos
        from src.services.orgs.orgs import get_org_email_texts
        from src.services.users.emails import send_new_direct_message_email

        student = await _user(thread.student_id, db_session)
        if not student or not student.email:
            logger.warning("Aviso no enviado: el alumno %s no tiene correo", thread.student_id)
            return
        name = (student.first_name or student.username or "").strip() or "alumno/a"
        textos = await get_org_email_texts(thread.org_id, db_session)
        with usar_textos(textos):
            await en_hilo(send_new_direct_message_email, email=student.email, name=name)
        logger.info("Aviso de mensaje enviado a %s", student.email)
    except Exception:
        logger.exception("No se pudo avisar por correo del mensaje directo")


async def post_message(
    thread_id: Optional[int],
    body: str,
    audio: Optional[UploadFile],
    audio_seconds: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
    notify: bool = False,
    attachments: str = "",
    reply_to_id: Optional[int] = None,
) -> DirectMessageRead:
    user_id = _uid(current_user)
    org_id = await _default_org_id(user_id, db_session)
    staff = await is_staff(user_id, org_id, db_session)
    thread = await _thread_for_user(thread_id, user_id, org_id, staff, db_session)

    # Quien te ha bloqueado no recibe tus mensajes en vuestra conversación
    # (la de «el equipo» no es de nadie en concreto y sigue abierta).
    if thread.staff_id:
        from src.services.moderacion.moderacion import ha_bloqueado

        otro = thread.student_id if staff else thread.staff_id
        if await ha_bloqueado(otro, user_id, db_session) or await ha_bloqueado(user_id, otro, db_session):
            raise HTTPException(status_code=403, detail="No se pueden mandar mensajes en esta conversación")

    text = (body or "").strip()
    from src.services.moderacion.filtro import exigir_limpio

    exigir_limpio(text)
    audio_file = ""
    files = _parse_attachments(attachments)

    if audio is not None:
        audio_file = await _save_audio(audio, org_id, db_session)

    # Una foto o un archivo se pueden mandar sin escribir nada, igual que una
    # nota de voz.
    if not text and not audio_file and not files:
        raise HTTPException(status_code=400, detail="Empty message")

    now = _now()
    message = DirectMessage(
        thread_id=thread.id or 0,
        author_id=user_id,
        body=text,
        audio_file=audio_file,
        audio_seconds=max(0, min(int(audio_seconds or 0), 60 * 10)),
        attachments=json.dumps([f.model_dump() for f in files]) if files else "",
        created_at=now,
        # Solo se cita algo de ESTE hilo. Sin comprobarlo, un identificador
        # cualquiera dejaría citar un mensaje de otra conversación.
        reply_to_id=await _cita_valida(reply_to_id, thread.id or 0, db_session),
    )
    db_session.add(message)

    thread.last_message_at = now
    # Quien escribe ya ha leído su propio mensaje.
    if staff:
        thread.staff_read_at = now
    else:
        thread.student_read_at = now
    db_session.add(thread)
    await db_session.commit()
    await db_session.refresh(message)

    # Aviso por correo, solo si quien escribe lo pide expresamente. Nunca
    # automático: la campana y el sobre ya avisan dentro de la escuela, y un
    # correo por cada mensaje sería spam. Solo del equipo hacia el alumno.
    if notify and staff:
        await _notify_student_by_email(thread, db_session)

    # Aviso en el móvil al alumno (29/11/2026; solo si lo tiene activado).
    # Varios mensajes seguidos del mismo hilo, uno cada media hora.
    if staff and thread.student_id and thread.student_id != user_id:
        try:
            from src.services.avisos_movil.avisos_movil import avisar_usuario_sin_esperar

            quien = _display_name(await _user(user_id, db_session)).split(" ")[0] or "El equipo"
            if text:
                vista = text if len(text) <= 120 else text[:117].rstrip() + "…"
            elif audio_file:
                vista = "Te ha mandado una nota de voz."
            else:
                vista = "Te ha mandado un archivo."
            tramo = int(datetime.now(timezone.utc).timestamp() // 1800)
            avisar_usuario_sin_esperar(
                # Como WhatsApp: arriba quién escribe y debajo lo que dice.
                thread.student_id, "mensaje", quien, vista, "/mensajes",
                f"mensaje:{thread.id}:{tramo}",
            )
        except Exception:  # noqa: BLE001
            pass

    # Y al revés: lo que escribe un alumno, al móvil del equipo (28/12/2026).
    if not staff:
        _avisar_al_equipo(thread, message, _display_name(await _user(user_id, db_session)), bool(files))

    org = await _org(org_id, db_session)
    author = await _user(user_id, db_session)
    return DirectMessageRead(
        id=message.id or 0,
        body=message.body,
        audio_url=(
            f"/content/orgs/{org.org_uuid}/voice/{message.audio_file}"
            if message.audio_file
            else ""
        ),
        audio_seconds=message.audio_seconds,
        attachments=files,
        created_at=message.created_at,
        author_id=user_id,
        author_name=_display_name(author),
        author_avatar=_avatar_path(author),
        author_title=(
            _title_of(author, await staff_titles(org_id, db_session)) if staff else ""
        ),
        from_staff=staff,
    )


def _avisar_al_equipo(thread: DirectThread, m: DirectMessage, quien: str, con_archivos: bool) -> None:
    """El hilo con «el equipo Nawar», a los administradores; el de una persona
    concreta, a esa persona. Uno por mensaje, como WhatsApp."""
    try:
        from src.services.avisos_movil import avisos_movil as AM

        texto = " ".join(_sin_asteriscos(m.body or "").split())
        vista = texto[:160] if texto else ("Ha mandado una nota de voz." if m.audio_file else "Ha mandado un archivo." if con_archivos else "Mensaje nuevo")
        url, clave = f"/mensajes?hilo={thread.id}", f"mensaje-alumno:{m.id}"
        if thread.staff_id:
            AM.avisar_usuario_sin_esperar(thread.staff_id, "mensaje-alumno", quien or "Un alumno", vista, url, clave)
        else:
            AM.avisar_admins_sin_esperar(quien or "Un alumno", vista, url, clave=clave)
    except Exception:  # noqa: BLE001 - un aviso nunca impide mandar el mensaje
        pass


async def _save_audio(audio: UploadFile, org_id: int, db_session: AsyncSession) -> str:
    """Guarda la nota de voz en el volumen de contenidos y devuelve el nombre."""
    from uuid import uuid4

    from src.services.utils.upload_content import upload_content

    raw = await audio.read(MAX_AUDIO_BYTES + 1)
    if not raw:
        raise HTTPException(status_code=400, detail="Empty audio file")
    if len(raw) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="La nota de voz es demasiado larga")

    ext = (audio.filename or "nota.webm").rsplit(".", 1)[-1].lower()
    if ext not in AUDIO_FORMATS:
        ext = "webm"

    org = await _org(org_id, db_session)
    filename = f"{uuid4()}.{ext}"
    await upload_content(
        directory="voice",
        type_of_dir="orgs",
        uuid=org.org_uuid,
        file_binary=raw,
        file_and_format=filename,
        allowed_formats=list(AUDIO_FORMATS),
    )
    return filename


async def upload_message_attachment(
    file: UploadFile,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> dict:
    """
    Guarda una foto o un archivo para un mensaje directo.

    Reutiliza el almacén del chat de la comunidad (Cloudflare R2 si está
    configurado, si no el volumen): un solo sitio para los adjuntos de la
    escuela, y las mismas comprobaciones de formato y tamaño. Basta con estar
    dentro de la escuela — quien puede escribirse con el equipo puede mandarle
    una foto.
    """
    from src.services.communities.attachments import upload_attachment

    user_id = _uid(current_user)
    org_id = await _default_org_id(user_id, db_session)
    org = await _org(org_id, db_session)
    return await upload_attachment(file, org.org_uuid)


async def mark_read(
    thread_id: int, current_user: PublicUser | AnonymousUser, db_session: AsyncSession
) -> dict:
    user_id = _uid(current_user)
    org_id = await _default_org_id(user_id, db_session)
    staff = await is_staff(user_id, org_id, db_session)
    thread = await _thread_for_user(thread_id, user_id, org_id, staff, db_session)

    now = _now()
    if staff:
        thread.staff_read_at = now
    else:
        thread.student_read_at = now
    db_session.add(thread)
    await db_session.commit()
    return {"read_at": now}


async def _sin_leer_equipo(org_id: int, db_session: AsyncSession) -> tuple[int, int]:
    """(mensajes sin leer por el equipo, hilos) de toda la escuela.

    Una sola consulta (23/11/2026): antes era una por hilo de toda la
    escuela, cada minuto y por cada pestaña del equipo. Misma cuenta que
    `_unread_for_staff`: mensajes del alumno posteriores a lo que leyó el
    equipo."""
    from sqlalchemy import func

    n_hilos = (
        await db_session.execute(select(func.count()).select_from(DirectThread).where(DirectThread.org_id == org_id))
    ).scalar() or 0
    total = (
        await db_session.execute(
            select(func.count())
            .select_from(DirectMessage)
            .join(DirectThread, DirectThread.id == DirectMessage.thread_id)  # type: ignore[arg-type]
            .where(
                DirectThread.org_id == org_id,
                DirectMessage.author_id == DirectThread.student_id,
                func.coalesce(DirectMessage.created_at, "") > func.coalesce(DirectThread.staff_read_at, ""),
            )
        )
    ).scalar() or 0
    return int(total), int(n_hilos)


async def unread_total(
    current_user: PublicUser | AnonymousUser, db_session: AsyncSession, crear: bool = True
) -> dict:
    """Lo que enciende el sobre del menú. También crea el hilo del alumno la
    primera vez, así la bienvenida le está esperando sin tener que entrar."""
    user_id = _uid(current_user)
    org_id = await _default_org_id(user_id, db_session)
    staff = await is_staff(user_id, org_id, db_session)

    if not staff:
        if crear:
            thread = await get_or_create_thread(org_id, user_id, db_session)
        else:
            thread = await _hilo_con_el_equipo(org_id, user_id, db_session)
        return {"unread": await _unread_for_student(thread, db_session) if thread else 0}

    total, n_hilos = await _sin_leer_equipo(org_id, db_session)
    return {"unread": total, "threads": n_hilos}


####################################################
# Buscador de personas y apertura de conversaciones
####################################################


async def directory(
    q: str,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
    limit: int = 30,
    scope: str = "auto",
) -> List[DirectoryEntry]:
    """
    A quién le puedo escribir.

    - Alumno → los moderadores y administradores de la escuela.
    - Equipo → los alumnos.

    Con ``scope="team"`` se pide el equipo explícitamente: lo usa el admin para
    repartir los cargos ("Director Académico") desde su pantalla de mensajes.

    El texto de búsqueda casa con el nombre, el usuario o el correo.
    """
    user_id = _uid(current_user)
    org_id = await _default_org_id(user_id, db_session)
    staff = await is_staff(user_id, org_id, db_session)
    titles = await staff_titles(org_id, db_session)
    # Quiero ver al equipo (en vez de "lo contrario a lo que soy").
    want_team = scope == "team" or not staff

    rows = (
        await db_session.execute(
            select(User, UserOrganization.role_id)
            .join(UserOrganization, UserOrganization.user_id == User.id)  # type: ignore
            .where(UserOrganization.org_id == org_id)
        )
    ).all()

    needle = (q or "").strip().lower()
    out: List[DirectoryEntry] = []

    for user, role_id in rows:
        if user.id == user_id:
            continue
        is_team = role_id in STAFF_ROLE_IDS
        if want_team != is_team:
            continue

        name = _display_name(user)
        haystack = " ".join(
            [name, user.username or "", user.email or ""]
        ).lower()
        if needle and needle not in haystack:
            continue

        # ¿Ya hay conversación abierta con esta persona?
        thread = None
        if staff and want_team:
            # El equipo mirando al equipo (repartir cargos): aquí no hay
            # conversación que buscar.
            pass
        elif staff:
            thread = (
                await db_session.execute(
                    select(DirectThread).where(
                        DirectThread.org_id == org_id,
                        DirectThread.student_id == user.id,
                        DirectThread.staff_id.is_(None),  # type: ignore
                    )
                )
            ).scalars().first()
        else:
            thread = (
                await db_session.execute(
                    select(DirectThread).where(
                        DirectThread.org_id == org_id,
                        DirectThread.student_id == user_id,
                        DirectThread.staff_id == user.id,
                    )
                )
            ).scalars().first()

        out.append(
            DirectoryEntry(
                user_id=user.id or 0,
                name=name,
                # El correo solo lo ve el equipo: un alumno no tiene por qué ver
                # el de nadie.
                email=(user.email or "") if staff else "",
                avatar=_avatar_path(user),
                role=_title_of(user, titles) or ("Equipo" if is_team else "Alumno/a"),
                thread_id=thread.id if thread else None,
            )
        )

    out.sort(key=lambda e: e.name.lower())
    return out[:limit]


async def open_thread_with(
    peer_id: int, current_user: PublicUser | AnonymousUser, db_session: AsyncSession
) -> DirectThreadDetail:
    """Abre (o recupera) la conversación con esa persona y la devuelve entera."""
    user_id = _uid(current_user)
    org_id = await _default_org_id(user_id, db_session)
    staff = await is_staff(user_id, org_id, db_session)

    peer_role = (
        await db_session.execute(
            select(UserOrganization.role_id).where(
                UserOrganization.user_id == peer_id,
                UserOrganization.org_id == org_id,
            )
        )
    ).scalars().first()
    if peer_role is None:
        raise HTTPException(status_code=404, detail="Esa persona no está en la escuela")

    peer_is_team = peer_role in STAFF_ROLE_IDS

    if staff:
        if peer_is_team:
            raise HTTPException(
                status_code=400, detail="Los mensajes directos son con alumnos"
            )
        # El equipo escribe al alumno por su hilo de siempre, el compartido: así
        # el alumno no acumula conversaciones sueltas por cada moderador.
        thread = await get_or_create_thread(org_id, peer_id, db_session)
    else:
        if not peer_is_team:
            raise HTTPException(
                status_code=400, detail="Solo puedes escribir al equipo de la escuela"
            )
        thread = await get_or_create_thread(org_id, user_id, db_session, staff_id=peer_id)

    return await get_thread(thread.id, current_user, db_session)


# ── Editar, borrar y cerrar conversaciones ──────────────────────────────────
#
# Hasta septiembre de 2026 esto NO existía: ni el alumno podía retirar un
# mensaje suyo ni el equipo podía limpiar nada. Un mensaje mandado por error se
# quedaba ahí para siempre, y las conversaciones de prueba solo se podían
# borrar entrando a la base de datos a mano.

#: Cuánto tiempo se puede corregir lo que escribiste. Las mismas 12 h que en la
#: comunidad: lo justo para arreglar una errata o un audio mandado sin querer,
#: no para reescribir una conversación de la semana pasada.
VENTANA_EDICION_SEG = 12 * 60 * 60


async def _cita_valida(
    reply_to_id: Optional[int], thread_id: int, db_session: AsyncSession
) -> Optional[int]:
    """Devuelve el id solo si ese mensaje existe y es de ESTE hilo."""
    if not reply_to_id:
        return None
    citado = (
        await db_session.execute(
            select(DirectMessage).where(
                DirectMessage.id == reply_to_id,
                DirectMessage.thread_id == thread_id,
            )
        )
    ).scalars().first()
    return citado.id if citado else None


async def _mensaje_y_permisos(
    message_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> tuple[DirectMessage, DirectThread, bool, bool]:
    """El mensaje, su hilo, y si quien pide es del equipo y si es suyo."""
    user_id = _uid(current_user)
    message = (
        await db_session.execute(select(DirectMessage).where(DirectMessage.id == message_id))
    ).scalars().first()
    if not message:
        raise HTTPException(status_code=404, detail="Ese mensaje ya no está")

    thread = (
        await db_session.execute(select(DirectThread).where(DirectThread.id == message.thread_id))
    ).scalars().first()
    if not thread:
        raise HTTPException(status_code=404, detail="Esa conversación ya no está")

    staff = await is_staff(user_id, thread.org_id, db_session)
    # El alumno solo entra en SU conversación. Sin esto, cualquiera con el
    # número de un mensaje podría borrar el de otro.
    if not staff and thread.student_id != user_id:
        raise HTTPException(status_code=403, detail="No es tu conversación")

    return message, thread, staff, message.author_id == user_id


def _dentro_de_plazo(message: DirectMessage) -> bool:
    from datetime import datetime

    try:
        creado = datetime.fromisoformat((message.created_at or "").replace("Z", "+00:00"))
    except ValueError:
        # Sin fecha legible no se bloquea: es peor dejar a alguien sin poder
        # corregir por un formato raro que permitir una edición tardía.
        return True
    ahora = datetime.now(creado.tzinfo) if creado.tzinfo else datetime.now()
    return (ahora - creado).total_seconds() < VENTANA_EDICION_SEG


async def edit_message(
    message_id: int,
    body: str,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> dict:
    """Corregir lo que escribiste, dentro de las primeras 12 h.

    **Solo lo tuyo, y el equipo tampoco edita lo ajeno.** Cambiar las palabras
    de otra persona en una conversación privada es ponerle en la boca algo que
    no dijo; para lo que estorba está borrar.
    """
    message, thread, _staff, es_mio = await _mensaje_y_permisos(message_id, current_user, db_session)
    if not es_mio:
        raise HTTPException(status_code=403, detail="Solo puedes editar tus mensajes")
    if not _dentro_de_plazo(message):
        raise HTTPException(status_code=403, detail="Ya no se puede editar este mensaje")

    texto = (body or "").strip()
    if not texto:
        raise HTTPException(status_code=400, detail="El mensaje no puede quedar vacío")
    from src.services.moderacion.filtro import exigir_limpio

    exigir_limpio(texto)

    message.body = texto
    message.edited_at = _now()
    db_session.add(message)
    await db_session.commit()
    return {"detail": "ok", "id": message_id, "edited_at": message.edited_at}


EMOJIS_REACCION = ("👍", "❤️", "😂", "😮", "🙏", "🎉", "👏", "🔥")


def leer_reacciones(raw: str | None) -> dict:
    """{emoji: [user_id, …]} desde la columna; vacío o roto = {}."""
    if not raw:
        return {}
    try:
        d = json.loads(raw)
    except (ValueError, TypeError):
        return {}
    if not isinstance(d, dict):
        return {}
    return {str(e): [int(u) for u in us if isinstance(u, int)] for e, us in d.items() if isinstance(us, list)}


def alternar_reaccion(raw: str | None, emoji: str, user_id: int) -> str:
    """Pone o quita la reacción de esa persona. Devuelve el JSON nuevo."""
    d = leer_reacciones(raw)
    gente = d.get(emoji, [])
    if user_id in gente:
        gente = [u for u in gente if u != user_id]
    else:
        gente = gente + [user_id]
    if gente:
        d[emoji] = gente
    else:
        d.pop(emoji, None)
    return json.dumps(d, ensure_ascii=False) if d else ""


def reacciones_para(raw: str | None, user_id: int) -> List[DirectReaction]:
    """Para pintar: cada emoji con cuántos y si quien mira ya reaccionó."""
    return [
        DirectReaction(emoji=e, count=len(us), has_reacted=user_id in us)
        for e, us in leer_reacciones(raw).items()
        if us
    ]


async def react_message(
    message_id: int,
    emoji: str,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> dict:
    """Reaccionar a un mensaje de tu conversación (o quitar la reacción)."""
    emoji = (emoji or "").strip()
    if emoji not in EMOJIS_REACCION:
        raise HTTPException(status_code=400, detail="Esa reacción no está disponible")
    message, _thread, _staff, _mio = await _mensaje_y_permisos(message_id, current_user, db_session)
    user_id = _uid(current_user)
    message.reacciones = alternar_reaccion(message.reacciones, emoji, user_id)
    db_session.add(message)
    await db_session.commit()
    return {
        "detail": "ok",
        "id": message_id,
        "reactions": [r.model_dump() for r in reacciones_para(message.reacciones, user_id)],
    }


async def delete_message(
    message_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> dict:
    """Retirar un mensaje: el tuyo reciente, o cualquiera si atiendes alumnos."""
    message, thread, staff, es_mio = await _mensaje_y_permisos(message_id, current_user, db_session)
    if not staff and not (es_mio and _dentro_de_plazo(message)):
        raise HTTPException(status_code=403, detail="Ya no se puede borrar este mensaje")

    # Las citas que apuntaban a él se quedan huérfanas a propósito: el mensaje
    # citado desaparece y la cita deja de pintarse (ver `get_thread`). Poner
    # "mensaje eliminado" sería dejar el rastro de lo que se quiso retirar.
    await db_session.delete(message)
    await db_session.commit()
    return {"detail": "ok", "id": message_id}


async def delete_thread(
    thread_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> dict:
    """Borrar una conversación entera. **Solo administradores.**

    No es moderar, es tirar la conversación de otra persona: por eso aquí no
    entra el profe ni el moderador, aunque sí puedan borrar un mensaje suelto.
    """
    user_id = _uid(current_user)
    thread = (
        await db_session.execute(select(DirectThread).where(DirectThread.id == thread_id))
    ).scalars().first()
    if not thread:
        raise HTTPException(status_code=404, detail="Esa conversación ya no está")

    if not await is_admin_user(user_id, thread.org_id, db_session):
        raise HTTPException(status_code=403, detail="Solo un administrador puede borrar una conversación")

    mensajes = (
        await db_session.execute(select(DirectMessage).where(DirectMessage.thread_id == thread_id))
    ).scalars().all()
    for m in mensajes:
        await db_session.delete(m)
    await db_session.delete(thread)
    await db_session.commit()
    return {"detail": "ok", "id": thread_id, "mensajes": len(mensajes)}
