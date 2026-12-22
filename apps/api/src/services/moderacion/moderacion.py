"""
Reportar y bloquear (22/12/2026).

Apple (norma 1.2) y Google (contenido creado por usuarios) no dejan publicar
una app en la que la gente se escribe si no se puede, desde dentro: reportar lo
que alguien escribe, bloquear a esa persona, y que el equipo lo revise y lo
quite. La escuela no lo tenía. Vale igual en la web.

**Reportar** (cualquiera, lo de otro): una publicación o mensaje de un canal,
un comentario o un mensaje directo. Se guarda lo que ponía en ese momento. La
misma persona no reporta dos veces lo mismo mientras esté pendiente. Avisa a
los administradores (correo, móvil y campana); a quien lo escribió, no, ni se le
dice quién fue. En Panel → Comunidad → Reportes el administrador lo **quita**
(se borra de la escuela) o lo **descarta**. Solo administradores: puede ser de
una conversación privada con un profe.

**Bloquear**: dejo de ver lo que esa persona escribe en los canales, sus
comentarios, sus menciones, lo suyo no cuenta como «sin leer», y si es del
equipo, nuestra conversación privada desaparece y no puede escribirme en ella.
Se filtra EN EL SERVIDOR (`bloqueados_de`): cualquier lista nueva de cosas
escritas por personas tiene que pasar por ahí. La otra persona no se entera. Se
deshace en Mi cuenta. Las **consultas** del tablón viven en Supabase, y el
navegador las lee de allí directamente, sin saber de quién son: el autor se busca
por el correo que dejó en la consulta, y a quien ha bloqueado a alguien se le
dice qué consultas esconder (`consultas_ocultas`). No se puede bloquear a los administradores (la escuela
tiene que poder escribir) ni bloquea nadie del equipo (tiene que ver para
moderar; puede borrar).
"""

from __future__ import annotations

import html
import logging
import re
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

from fastapi import HTTPException
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.moderacion import ModeracionBloqueo, ModeracionReporte
from src.db.user_organizations import UserOrganization
from src.db.users import User

logger = logging.getLogger(__name__)

TIPOS = ("publicacion", "comentario", "mensaje", "consulta")
MOTIVOS: dict[str, str] = {
    "ofensivo": "Insulta, acosa o falta al respeto",
    "odio": "Odio o discriminación",
    "sexual": "Contenido sexual",
    "violencia": "Violencia o algo peligroso",
    "spam": "Publicidad o engaño",
    "privado": "Datos privados de alguien",
    "otro": "Otra cosa",
}
MAX_AL_DIA = 30
URL_PANEL = "/dash/estadisticas?tab=reportes"


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat()


def motivo_valido(motivo: Any) -> str:
    m = str(motivo or "").strip()
    return m if m in MOTIVOS else "otro"


def _nombre(u: Optional[User]) -> str:
    if not u:
        return "Una cuenta borrada"
    completo = " ".join(p for p in (u.first_name, u.last_name) if p).strip()
    return completo or u.username or "Alguien"


# ── Bloquear ─────────────────────────────────────────────────────────────────


async def bloqueados_de(user_id: int, db_session: AsyncSession) -> set[int]:
    """A quién ha bloqueado esta persona. En blando: si la tabla fallara, la
    comunidad se sigue viendo entera."""
    if not user_id:
        return set()
    try:
        filas = (
            await db_session.execute(
                select(ModeracionBloqueo.bloqueado_id).where(ModeracionBloqueo.user_id == user_id)
            )
        ).scalars().all()
        return {int(f) for f in filas}
    except Exception as e:  # noqa: BLE001
        logger.warning("Bloqueos: %s", e)
        await db_session.rollback()
        return set()


async def ha_bloqueado(user_id: int, otro_id: int, db_session: AsyncSession) -> bool:
    return bool(user_id and otro_id) and otro_id in await bloqueados_de(user_id, db_session)


async def _es_admin(user_id: int, org_id: int, db_session: AsyncSession) -> bool:
    from src.security.superadmin import is_user_superadmin
    from src.services.courses.locks import is_org_admin

    return await is_user_superadmin(user_id, db_session) or await is_org_admin(user_id, org_id, db_session)


async def _en_la_escuela(user_id: int, org_id: int, db_session: AsyncSession) -> bool:
    return bool(
        (
            await db_session.execute(
                select(UserOrganization.id).where(
                    UserOrganization.user_id == user_id, UserOrganization.org_id == org_id
                )
            )
        ).first()
    )


async def bloquear(org_id: int, user_id: int, otro_id: int, db_session: AsyncSession) -> dict:
    from src.services.courses.locks import is_org_staff

    if otro_id == user_id:
        raise HTTPException(status_code=400, detail="No puedes bloquearte a ti")
    if not await _en_la_escuela(otro_id, org_id, db_session):
        raise HTTPException(status_code=404, detail="Esa persona no está en la escuela")
    if await _es_admin(user_id, org_id, db_session) or await is_org_staff(user_id, org_id, db_session):
        raise HTTPException(status_code=400, detail="El equipo no bloquea: puede borrar lo que no esté bien")
    if await _es_admin(otro_id, org_id, db_session):
        raise HTTPException(
            status_code=400, detail="A la escuela no se la puede bloquear. Si algo no está bien, repórtalo."
        )
    if not await ha_bloqueado(user_id, otro_id, db_session):
        db_session.add(ModeracionBloqueo(user_id=user_id, bloqueado_id=otro_id, created_at=_ahora()))
        await db_session.commit()
    return {"ok": True}


async def desbloquear(user_id: int, otro_id: int, db_session: AsyncSession) -> dict:
    for fila in (
        await db_session.execute(
            select(ModeracionBloqueo).where(
                ModeracionBloqueo.user_id == user_id, ModeracionBloqueo.bloqueado_id == otro_id
            )
        )
    ).scalars().all():
        await db_session.delete(fila)
    await db_session.commit()
    return {"ok": True}


async def mis_bloqueos(user_id: int, db_session: AsyncSession) -> list[dict]:
    filas = (
        await db_session.execute(
            select(ModeracionBloqueo, User)
            .join(User, User.id == ModeracionBloqueo.bloqueado_id)  # type: ignore
            .where(ModeracionBloqueo.user_id == user_id)
            .order_by(ModeracionBloqueo.created_at.desc())  # type: ignore
        )
    ).all()
    return [{"user_id": u.id, "nombre": _nombre(u), "at": b.created_at} for b, u in filas]


# ── Las consultas del tablón (viven en Supabase) ─────────────────────────────


async def correos_bloqueados(user_id: int, db_session: AsyncSession) -> set[str]:
    ids = await bloqueados_de(user_id, db_session)
    if not ids:
        return set()
    filas = (await db_session.execute(select(User.email).where(User.id.in_(list(ids))))).scalars().all()  # type: ignore
    return {(e or "").strip().lower() for e in filas} - {""}


async def consultas_ocultas(user_id: int, db_session: AsyncSession) -> list[str]:
    """Las consultas de las personas que ha bloqueado. Sin bloqueos no se le
    pregunta nada a Supabase; si no contesta, el tablón se ve entero."""
    correos = await correos_bloqueados(user_id, db_session)
    if not correos:
        return []
    from src.services.consultas.admin import list_consultas

    try:
        return [str(c["id"]) for c in await list_consultas() if (c.get("author_email") or "").strip().lower() in correos]
    except HTTPException as e:
        logger.warning("Bloqueos en consultas: %s", e.detail)
        return []


def texto_de_consulta(consulta: dict, mensajes: list[dict]) -> str:
    """Lo que ha escrito quien pregunta: la consulta (las viejas traen HTML) y
    lo suyo de la conversación. Pura, con test."""
    cuerpo = re.sub(r"<br\s*/?>|</(p|div|li|h[1-6])>", "\n", consulta.get("content") or "", flags=re.I)
    cuerpo = html.unescape(re.sub(r"<[^>]+>", "", cuerpo))
    partes = [consulta.get("title") or "", cuerpo] + [m.get("texto") or "" for m in mensajes if not m.get("equipo")]
    return "\n".join(p.strip() for p in partes if p.strip())


async def _la_consulta(org_id: int, objeto: str, current_user: Any, db_session: AsyncSession) -> dict:
    from sqlalchemy import func

    from src.services.consultas.admin import una_consulta
    from src.services.consultas.hilo import es_autor, hilo

    c = await una_consulta(objeto)
    if not c:
        raise HTTPException(status_code=404, detail="Eso ya no está en la escuela")
    if es_autor(c, getattr(current_user, "email", "")):
        autor = current_user.id
    else:
        correo = (c.get("author_email") or "").strip().lower()
        autor = (
            await db_session.execute(
                select(User.id)
                .join(UserOrganization, UserOrganization.user_id == User.id)  # type: ignore
                .where(func.lower(User.email) == correo, UserOrganization.org_id == org_id)
            )
        ).scalars().first() if correo else 0
    # Sin cuenta (otro correo, o se borró): que el administrador sepa quién firmó.
    firma = "" if autor else f" · firmada por {(c.get('author_name') or '').strip() or 'alguien sin nombre'}"
    return {
        "autor_id": autor or 0,
        "texto": texto_de_consulta(c, await hilo(org_id, objeto, db_session)) or "Una consulta vacía",
        "donde": f"Consultas{firma}",
        "url": f"/consultas?id={objeto}",
    }


# ── Reportar ─────────────────────────────────────────────────────────────────


async def _lo_reportado(
    org_id: int, tipo: str, objeto: str, current_user: Any, db_session: AsyncSession
) -> dict:
    """Qué es, de quién, qué pone y dónde. Comprueba que quien reporta puede
    verlo: si no, serviría para leer canales o conversaciones ajenas."""
    from src.db.communities.communities import Community
    from src.db.communities.discussion_comments import DiscussionComment
    from src.db.communities.discussions import Discussion
    from src.services.communities.engagement import _canales_que_ve, message_text, ruta_canal

    no_esta = HTTPException(status_code=404, detail="Eso ya no está en la escuela")
    if tipo == "consulta":
        return await _la_consulta(org_id, objeto, current_user, db_session)
    if tipo == "mensaje":
        from src.db.direct_messages import DirectMessage
        from src.services.messages.direct import _default_org_id, _thread_for_user, is_staff

        if not objeto.isdigit():
            raise no_esta
        m = await db_session.get(DirectMessage, int(objeto))
        if not m:
            raise no_esta
        propia = await _default_org_id(current_user.id, db_session)
        staff = await is_staff(current_user.id, propia, db_session)
        hilo = await _thread_for_user(m.thread_id, current_user.id, propia, staff, db_session)
        if hilo.org_id != org_id:
            raise no_esta
        texto = (m.body or "").strip() or ("Una nota de voz" if m.audio_file else "Un archivo")
        return {"autor_id": m.author_id or hilo.staff_id or 0, "texto": texto, "donde": "Mensajes", "url": "/mensajes"}

    if tipo == "comentario":
        c = (
            await db_session.execute(select(DiscussionComment).where(DiscussionComment.comment_uuid == objeto))
        ).scalars().first()
        if not c:
            raise no_esta
        d = await db_session.get(Discussion, c.discussion_id)
        autor, texto = c.author_id, message_text(c.content) or (c.content or "")
    else:
        d = (
            await db_session.execute(select(Discussion).where(Discussion.discussion_uuid == objeto))
        ).scalars().first()
        if not d:
            raise no_esta
        cuerpo = message_text(d.content)
        titulo = (d.title or "").strip()
        texto = cuerpo if not titulo or cuerpo.startswith(titulo) else f"{titulo}\n{cuerpo}".strip()
        autor = d.author_id
    canal = await db_session.get(Community, d.community_id) if d else None
    if not d or not canal or canal.org_id != org_id:
        raise no_esta
    vistos = await _canales_que_ve(current_user.id, [org_id], db_session)
    if vistos is not None and canal.id not in vistos:
        raise no_esta
    es_tablon = getattr(canal, "kind", "chat") == "posts"
    return {
        "autor_id": autor,
        "texto": texto or "Una foto o un archivo",
        "donde": canal.name or "Comunidad",
        "url": ruta_canal(canal.community_uuid, d.discussion_uuid if es_tablon else ""),
    }


async def reportar(
    org_id: int,
    current_user: Any,
    tipo: str,
    objeto: str,
    motivo: str,
    detalle: str,
    tambien_bloquear: bool,
    db_session: AsyncSession,
) -> dict:
    tipo = (tipo or "").strip()
    objeto = str(objeto or "").strip()
    if tipo not in TIPOS or not objeto:
        raise HTTPException(status_code=400, detail="No se sabe qué quieres reportar")
    cosa = await _lo_reportado(org_id, tipo, objeto, current_user, db_session)
    if cosa["autor_id"] == current_user.id:
        raise HTTPException(status_code=400, detail="Eso lo has escrito tú: puedes borrarlo")

    ya = (
        await db_session.execute(
            select(ModeracionReporte.id).where(
                ModeracionReporte.user_id == current_user.id,
                ModeracionReporte.tipo == tipo,
                ModeracionReporte.objeto == objeto,
                ModeracionReporte.estado == "pendiente",
            )
        )
    ).first()
    if not ya:
        desde = (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()
        hoy = (
            await db_session.execute(
                select(ModeracionReporte.id).where(
                    ModeracionReporte.user_id == current_user.id, ModeracionReporte.created_at > desde
                )
            )
        ).all()
        if len(hoy) >= MAX_AL_DIA:
            raise HTTPException(status_code=429, detail="Ya has mandado muchos reportes hoy. Escríbenos en Mensajes.")
        fila = ModeracionReporte(
            org_id=org_id,
            user_id=current_user.id,
            autor_id=cosa["autor_id"],
            tipo=tipo,
            objeto=objeto,
            texto=cosa["texto"][:4000],
            donde=cosa["donde"][:160],
            url=cosa["url"][:300],
            motivo=motivo_valido(motivo),
            detalle=str(detalle or "").strip()[:600],
            created_at=_ahora(),
        )
        db_session.add(fila)
        await db_session.commit()
        await db_session.refresh(fila)
        _avisar(fila)

    bloqueada, aviso = False, ""
    if tambien_bloquear and not cosa["autor_id"]:
        aviso = "No se ha podido bloquear: esa persona ya no tiene cuenta en la escuela."
    elif tambien_bloquear:
        try:
            await bloquear(org_id, current_user.id, cosa["autor_id"], db_session)
            bloqueada = True
        except HTTPException as e:  # reportado queda; el bloqueo dice por qué no
            aviso = str(e.detail)
    return {"ok": True, "bloqueada": bloqueada, "aviso": aviso}


# ── El administrador ─────────────────────────────────────────────────────────


async def _sigue(tipo: str, objeto: str, db_session: AsyncSession):
    from src.db.communities.discussion_comments import DiscussionComment
    from src.db.communities.discussions import Discussion
    from src.db.direct_messages import DirectMessage

    if tipo == "consulta":
        from src.services.consultas.admin import una_consulta

        return await una_consulta(objeto)
    if tipo == "mensaje":
        return await db_session.get(DirectMessage, int(objeto)) if objeto.isdigit() else None
    modelo, campo = (
        (DiscussionComment, DiscussionComment.comment_uuid)
        if tipo == "comentario"
        else (Discussion, Discussion.discussion_uuid)
    )
    return (await db_session.execute(select(modelo).where(campo == objeto))).scalars().first()


async def _sigue_en_la_lista(f: ModeracionReporte, db_session: AsyncSession) -> bool:
    """Si Supabase no contesta, se da por que sigue: la lista no se cae."""
    try:
        return bool(await _sigue(f.tipo, f.objeto, db_session))
    except HTTPException:
        return True


async def lista(org_id: int, db_session: AsyncSession) -> dict:
    filas = (
        await db_session.execute(
            select(ModeracionReporte)
            .where(ModeracionReporte.org_id == org_id)
            .order_by(ModeracionReporte.created_at.desc())  # type: ignore
            .limit(200)
        )
    ).scalars().all()
    ids = {f.user_id for f in filas} | {f.autor_id for f in filas} | {f.resuelto_por for f in filas if f.resuelto_por}
    gente = {}
    if ids:
        gente = {
            u.id: u for u in (await db_session.execute(select(User).where(User.id.in_(list(ids))))).scalars().all()  # type: ignore
        }
    out = []
    for f in filas:
        pendiente = f.estado == "pendiente"
        out.append(
            {
                "id": f.id,
                "tipo": f.tipo,
                "texto": f.texto,
                "donde": f.donde,
                "url": f.url,
                "autor": _nombre(gente.get(f.autor_id)),
                "por": _nombre(gente.get(f.user_id)),
                "motivo": MOTIVOS.get(f.motivo, MOTIVOS["otro"]),
                "detalle": f.detalle,
                "estado": f.estado,
                "created_at": f.created_at,
                "resuelto_at": f.resuelto_at,
                "resuelto_por": _nombre(gente.get(f.resuelto_por)) if f.resuelto_por else "",
                "sigue": await _sigue_en_la_lista(f, db_session) if pendiente else False,
            }
        )
    return {"reportes": out, "pendientes": sum(1 for r in out if r["estado"] == "pendiente")}


async def _quitar_consulta(objeto: str, db_session: AsyncSession) -> None:
    """La consulta en Supabase y su conversación en la escuela. Si Supabase no
    la deja borrar, sale el error y el reporte sigue pendiente."""
    from sqlalchemy import delete as sql_delete

    from src.db.consulta_mensaje import ConsultaMensaje
    from src.services.consultas.admin import delete_consulta

    try:
        await delete_consulta(objeto)
    except HTTPException as e:
        if e.status_code != 404:
            raise
    await db_session.execute(sql_delete(ConsultaMensaje).where(ConsultaMensaje.consulta_id == objeto))


async def _quitar(tipo: str, objeto: str, db_session: AsyncSession) -> None:
    if tipo == "consulta":
        return await _quitar_consulta(objeto, db_session)
    cosa = await _sigue(tipo, objeto, db_session)
    if cosa is None:
        return
    if tipo == "publicacion":
        from src.services.communities.discussions import _delete_discussion_children

        await _delete_discussion_children(cosa.id or 0, db_session)
    elif tipo == "comentario":
        from sqlalchemy import delete as sql_delete

        from src.db.communities.discussion_comment_votes import DiscussionCommentVote

        await db_session.execute(sql_delete(DiscussionCommentVote).where(DiscussionCommentVote.comment_id == cosa.id))
    await db_session.delete(cosa)


async def resolver(org_id: int, rid: int, accion: str, admin_id: int, db_session: AsyncSession) -> dict:
    """«quitar» lo borra de la escuela; «descartar» lo deja. Cierra a la vez
    todos los reportes pendientes de lo mismo."""
    if accion not in ("quitar", "descartar"):
        raise HTTPException(status_code=400, detail="Acción desconocida")
    fila = await db_session.get(ModeracionReporte, rid)
    if not fila or fila.org_id != org_id:
        raise HTTPException(status_code=404, detail="Ese reporte no existe")
    if accion == "quitar":
        await _quitar(fila.tipo, fila.objeto, db_session)
    for f in (
        await db_session.execute(
            select(ModeracionReporte).where(
                ModeracionReporte.org_id == org_id,
                ModeracionReporte.tipo == fila.tipo,
                ModeracionReporte.objeto == fila.objeto,
                ModeracionReporte.estado == "pendiente",
            )
        )
    ).scalars().all():
        f.estado = "quitado" if accion == "quitar" else "descartado"
        f.resuelto_at = _ahora()
        f.resuelto_por = admin_id
        db_session.add(f)
    await db_session.commit()
    return await lista(org_id, db_session)


async def avisos_campana(org_id: int, db_session: AsyncSession) -> list[dict]:
    """A los administradores, los reportes sin revisar."""
    filas = (
        await db_session.execute(
            select(ModeracionReporte)
            .where(ModeracionReporte.org_id == org_id, ModeracionReporte.estado == "pendiente")
            .order_by(ModeracionReporte.created_at.desc())  # type: ignore
        )
    ).scalars().all()
    if not filas:
        return []
    f, n = filas[0], len(filas)
    return [
        {
            "id": f"reporte:{org_id}:{f.created_at}",
            "kind": "reporte",
            "title": "1 reporte de la comunidad sin revisar" if n == 1 else f"{n} reportes de la comunidad sin revisar",
            "excerpt": f"{MOTIVOS.get(f.motivo, '')} · {f.donde}",
            "url": URL_PANEL,
            "date": f.created_at,
        }
    ]


# ── Avisos, en segundo plano y en blando ─────────────────────────────────────


def correo_del_reporte(motivo: str, donde: str, autor: str, por: str, texto: str, detalle: str) -> tuple[str, str]:
    """Asunto y cuerpo. Pura, con test: lo que escribe la gente va escapado."""
    e = html.escape
    lineas = "".join(f"<p>{e(l)}</p>" for l in texto[:1200].split("\n") if l.strip())
    return (
        f"Reporte en {donde}: {MOTIVOS.get(motivo, MOTIVOS['otro'])}"[:140],
        f"<p><b>{e(por)}</b> ha reportado algo de <b>{e(autor)}</b> en <b>{e(donde)}</b>.</p>"
        f"<p>Motivo: {e(MOTIVOS.get(motivo, MOTIVOS['otro']))}</p>"
        + (f"<p>Dice: {e(detalle)}</p>" if detalle else "")
        + f"<blockquote>{lineas}</blockquote>"
        + "<p>Míralo en cuanto puedas: quítalo de la escuela o descártalo.</p>",
    )


def _avisar(fila: ModeracionReporte) -> None:
    try:
        from src.services.avisos_movil.avisos_movil import avisar_admins_sin_esperar

        avisar_admins_sin_esperar(
            f"🚩 Reporte en {fila.donde}"[:120],
            f"{MOTIVOS.get(fila.motivo, '')} · {fila.texto[:100]}",
            URL_PANEL,
            clave=f"reporte:{fila.id}",
        )
    except Exception:  # noqa: BLE001
        pass
    from src.services.soporte.soporte import _en_segundo_plano

    _en_segundo_plano(_correo(fila.id or 0))


async def _correo(rid: int) -> None:
    try:
        from src.core.events.database import _async_session_factory
        from src.services.contactos.llamadas import emails_de_administradores
        from src.services.email.utils import en_hilo
        from src.services.users.emails import ACADEMY_URL, send_news_email

        async with _async_session_factory() as db_session:
            f = await db_session.get(ModeracionReporte, rid)
            if not f:
                return
            autor = _nombre(await db_session.get(User, f.autor_id))
            por = _nombre(await db_session.get(User, f.user_id))
            asunto, cuerpo = correo_del_reporte(f.motivo, f.donde, autor, por, f.texto, f.detalle)
            destinos = await emails_de_administradores(db_session)
        for destino in destinos:
            try:
                await en_hilo(
                    send_news_email,
                    destino,
                    name="equipo",
                    title=asunto,
                    body_html=cuerpo,
                    cta_label="Revisarlo en el panel",
                    cta_url=f"{ACADEMY_URL}{URL_PANEL}",
                )
            except Exception:  # noqa: BLE001
                logger.warning("Reportes: no se pudo avisar por correo a un administrador")
    except Exception as e:  # noqa: BLE001
        logger.warning("Reportes: aviso al equipo: %s", e)
