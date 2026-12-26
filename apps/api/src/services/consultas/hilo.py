"""
Las consultas como un ticket (14/12/2026).

El usuario: «nosotros ya contamos con las consultas… una casilla de "no quiero
que mi duda se comparta" para que se quede privado, y que cada consulta sea
como un ticket y podamos seguir escribiendo nosotros y el cliente». Así no
hay un canal de soporte aparte (el de «Ayuda y soporte» se quitó de la barra).

Dos caminos, según la casilla:

· **Pública** (la de siempre): la consulta y su primera respuesta siguen en
  Supabase. Lo que se escriben después vive aquí, en `consulta_mensaje`, una
  fila por mensaje. Escribe el equipo (cualquiera de `STAFF_ROLE_IDS`) y el
  alumno que la hizo: se comprueba por su correo, el mismo que dejó en la
  consulta (`author_email`). Todos los que ven el tablón ven la conversación.

· **Privada**: no va a Supabase. Es una solicitud de `soporte_solicitud`
  (services/soporte/soporte.py) con la categoría de la consulta como tipo:
  solo la ven el alumno y el equipo, con estados, tiempos de respuesta y
  valoración. Eso es lo que se enseña en la auditoría (ARP).

Avisos: el alumno que contesta → correo y móvil a los administradores; el
equipo que contesta → correo y móvil al alumno (como la primera respuesta). En
segundo plano y en blando: un fallo al avisar no deshace el mensaje.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any

from fastapi import HTTPException
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.consulta_mensaje import ConsultaMensaje

logger = logging.getLogger(__name__)

TOPE_TEXTO = 8000


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat()


def a_dict(m: ConsultaMensaje) -> dict:
    return {
        "id": m.id,
        "por": m.nombre,
        "equipo": bool(m.equipo),
        "texto": m.texto,
        "at": m.created_at,
    }


def resumen(mensajes: list[dict]) -> dict:
    """Cuántos hay y si el último es del alumno (entonces le toca al equipo). Pura."""
    if not mensajes:
        return {"n": 0, "espera_equipo": False, "ultimo_at": ""}
    ultimo = mensajes[-1]
    return {"n": len(mensajes), "espera_equipo": not ultimo.get("equipo"), "ultimo_at": ultimo.get("at") or ""}


def es_autor(consulta: dict | None, email: str) -> bool:
    """Si ese correo es el de quien hizo la consulta. Pura."""
    a = ((consulta or {}).get("author_email") or "").strip().lower()
    return bool(a) and a == (email or "").strip().lower()


async def hilo(org_id: int, consulta_id: str, db_session: AsyncSession) -> list[dict]:
    filas = (
        await db_session.execute(
            select(ConsultaMensaje)
            .where(ConsultaMensaje.org_id == org_id, ConsultaMensaje.consulta_id == str(consulta_id))
            .order_by(ConsultaMensaje.created_at, ConsultaMensaje.id)  # type: ignore[arg-type]
        )
    ).scalars().all()
    return [a_dict(m) for m in filas]


async def resumenes(org_id: int, db_session: AsyncSession) -> dict[str, dict]:
    """{consulta_id: resumen} de todas las que tienen conversación."""
    filas = (
        await db_session.execute(
            select(ConsultaMensaje)
            .where(ConsultaMensaje.org_id == org_id)
            .order_by(ConsultaMensaje.created_at, ConsultaMensaje.id)  # type: ignore[arg-type]
        )
    ).scalars().all()
    por: dict[str, list[dict]] = {}
    for m in filas:
        por.setdefault(m.consulta_id, []).append(a_dict(m))
    return {k: resumen(v) for k, v in por.items()}


def _nombre(user: Any) -> str:
    n = " ".join(x for x in [getattr(user, "first_name", ""), getattr(user, "last_name", "")] if x).strip()
    return (n or getattr(user, "username", "") or "")[:160]


async def escribir(
    org_id: int,
    consulta_id: str,
    user: Any,
    equipo: bool,
    texto: Any,
    db_session: AsyncSession,
    consulta: dict | None = None,
) -> dict:
    texto = str(texto or "").strip()[:TOPE_TEXTO]
    if not texto:
        raise HTTPException(status_code=400, detail="Escribe algo")
    if consulta is None:
        from src.services.consultas.admin import una_consulta

        consulta = await una_consulta(str(consulta_id))
    if not consulta:
        raise HTTPException(status_code=404, detail="Esa consulta no existe")
    if not equipo and not es_autor(consulta, getattr(user, "email", "")):
        raise HTTPException(status_code=403, detail="Solo puede contestar quien hizo la consulta")
    if not equipo:
        from src.services.moderacion.filtro import exigir_limpio

        exigir_limpio(texto)
    m = ConsultaMensaje(
        org_id=org_id,
        consulta_id=str(consulta_id),
        user_id=int(getattr(user, "id", 0) or 0),
        nombre=_nombre(user),
        equipo=bool(equipo),
        texto=texto,
        created_at=_ahora(),
    )
    db_session.add(m)
    await db_session.commit()
    await db_session.refresh(m)
    if equipo:
        _avisar_al_alumno(consulta, m)
    else:
        _avisar_al_equipo(consulta, m)
    return a_dict(m)


def _avisar_al_equipo(consulta: dict, m: ConsultaMensaje) -> None:
    from src.services.soporte.soporte import _en_segundo_plano

    titulo = f"💬 Respuesta en una consulta: {(consulta.get('title') or '')[:80]}"
    try:
        from src.services.avisos_movil.avisos_movil import avisar_admins_sin_esperar

        avisar_admins_sin_esperar(
            titulo[:120],
            f"{m.nombre or 'Un alumno'} · {m.texto[:120]}",
            f"/dash/consultas?id={consulta.get('id')}",
            clave=f"soporte:consulta:{m.id}",
        )
    except Exception:  # noqa: BLE001
        pass
    _en_segundo_plano(_correo_al_equipo(consulta, m.nombre, m.texto))


async def _correo_al_equipo(consulta: dict, nombre: str, texto: str) -> None:
    import html as _html

    try:
        from src.core.events.database import _async_session_factory
        from src.services.contactos.llamadas import emails_de_administradores
        from src.services.email.utils import en_hilo
        from src.services.users.emails import ACADEMY_URL, send_news_email

        async with _async_session_factory() as db_session:
            destinos = await emails_de_administradores(db_session)
        titulo = (consulta.get("title") or "").strip()
        cuerpo = (
            f"<p><b>{_html.escape(nombre or 'Un alumno')}</b> ha contestado en su consulta <b>«{_html.escape(titulo)}»</b>:</p>"
            + "".join(f"<p>{_html.escape(l)}</p>" for l in texto.split("\n") if l.strip())
        )
        for destino in destinos:
            try:
                await en_hilo(
                    send_news_email,
                    destino,
                    name="equipo",
                    title=f"Respuesta en una consulta: {titulo[:90]}",
                    body_html=cuerpo,
                    cta_label="Responder la consulta",
                    cta_url=f"{ACADEMY_URL}/responder-consultas?id={consulta.get('id')}",
                )
            except Exception:  # noqa: BLE001
                logger.warning("Consultas: no se pudo avisar por correo a un administrador")
    except Exception as e:  # noqa: BLE001
        logger.warning("Consultas: aviso al equipo: %s", e)


def _avisar_al_alumno(consulta: dict, m: ConsultaMensaje) -> None:
    from src.services.soporte.soporte import _en_segundo_plano

    try:
        from src.services.avisos_movil.avisos_movil import avisar_por_correo_sin_esperar

        avisar_por_correo_sin_esperar(
            (consulta.get("author_email") or "").strip(),
            "consulta",
            f"{(m.nombre or 'El equipo').split(' ')[0]} te ha contestado",
            m.texto[:120],
            f"/consultas?id={consulta.get('id')}",
            f"consulta-hilo:{m.id}",
        )
    except Exception:  # noqa: BLE001
        pass
    _en_segundo_plano(_correo_al_alumno(consulta, m.nombre, m.texto))


async def _correo_al_alumno(consulta: dict, por: str, texto: str) -> None:
    import html as _html

    email = (consulta.get("author_email") or "").strip()
    if not email:
        return
    try:
        from src.services.email.utils import en_hilo
        from src.services.users.emails import ACADEMY_URL, send_news_email

        titulo = (consulta.get("title") or "").strip()
        cuerpo = (
            f"<p>{_html.escape((por or 'El equipo').split(' ')[0])} te ha contestado en tu consulta <b>«{_html.escape(titulo)}»</b>:</p>"
            + "".join(f"<p>{_html.escape(l)}</p>" for l in texto.split("\n") if l.strip())
            + "<p>Si te queda alguna duda, contesta desde la escuela y seguimos.</p>"
        )
        await en_hilo(
            send_news_email,
            email,
            name=(consulta.get("author_name") or "alumno/a").split(" ")[0],
            title="Te hemos contestado",
            body_html=cuerpo,
            cta_label="Ver la respuesta",
            cta_url=f"{ACADEMY_URL}/consultas?id={consulta.get('id')}",
        )
    except Exception as e:  # noqa: BLE001
        logger.warning("Consultas: aviso al alumno: %s", e)
