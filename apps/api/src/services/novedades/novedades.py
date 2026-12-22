"""
Lo nuevo al estilo Circle (04/12/2026, EN PRUEBAS).

Usuario: «barra superior para ver conversaciones sin entrar a Mensajes, una
página de mi perfil con mi actividad, mis posts y mis puntos, la clasificación
en la barra de arriba, una sección de Novedades en el Inicio (que yo escribo
como un post, con imágenes y vídeo, y que salga en las notificaciones), las
notificaciones por pestañas y un Guardado general… implementa todo en mi
cuenta por ahora de admin y Rida Nawar».

Quién lo ve («estilo nuevo»)
- org_config `estilo_nuevo` = {"pruebas": [user_id…]}.
- Lo ven los administradores (roles 1 y 2, o superadmin) y las cuentas de esa
  lista (Panel → Comunicación → Novedades → «Lo prueban»). Nadie más: a los
  demás la escuela les sale exactamente igual que antes.

Novedades
- Tabla `novedad`. Las escribe un administrador con el editor de la escuela
  (Tiptap, con fotos y vídeos de YouTube, Bunny o Vimeo). Sin publicar = solo
  la ven los administradores.
- `para`: "pruebas" (solo quien ve lo nuevo) o "todos". Nace en "pruebas".
- Abrir una la da por leída (`novedad_leida`). En la campana sale «Novedad:
  título» los 21 días después de publicarla, hasta que se lee.

Guardado
- Tabla `guardado`: publicaciones de los tablones y novedades que cada uno
  guarda. Las notas de las lecciones NO se copian aquí: se leen de
  `lesson_highlight` (Mis notas), así no hay dos sitios que mantener.

Perfil
- `perfil`: nombre, foto, desde cuándo está, cuándo entró por última vez,
  cuántas publicaciones y comentarios, la lista de sus publicaciones de los
  tablones, sus comentarios y sus clases terminadas. Los puntos los pide la
  pantalla a /puntos (solo si los ve). De momento, solo el propio perfil.
"""

from __future__ import annotations

import html
import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Iterable, Optional

from fastapi import HTTPException, UploadFile
from sqlalchemy import func
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.novedades import Guardado, Novedad, NovedadLeida

logger = logging.getLogger(__name__)

CLAVE = "estilo_nuevo"
DIAS_EN_LA_CAMPANA = 21
TIPOS_GUARDADO = ("post", "novedad")


def ahora_iso(ahora: Optional[datetime] = None) -> str:
    return (ahora or datetime.now(timezone.utc)).isoformat()


# ── Quién ve lo nuevo ───────────────────────────────────────────────────────


def leer_ajuste(cfg: Any) -> dict:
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
    # `todos` (06/12/2026, usuario: "claro, sí, hazlo"): lo nuevo (la barra
    # nueva, Clasificación arriba, Mis puntos, Mensajes y Guardado arriba,
    # Mi perfil) para TODA la escuela. Las novedades «en pruebas» siguen
    # siendo solo de la lista: eso lo decide `en_pruebas`, no esto.
    return {"pruebas": pruebas, "todos": d.get("todos") is True}


async def _config(org_id: int, db: AsyncSession) -> tuple[Any, dict]:
    from src.db.organization_config import OrganizationConfig

    fila = (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))).scalars().first()
    cfg = getattr(fila, "config", None) if fila else None
    return fila, (cfg if isinstance(cfg, dict) else {})


# Mientras nadie haya guardado la lista (04/12/2026): entra sola la cuenta de
# pruebas del dueño, «Rida Nawar» (pedido: «ponle todo lo nuevo a Rida Nawar,
# que es mi cuenta de pruebas»). En cuanto se guarda la lista en Novedades →
# «Quién ve lo nuevo ahora», manda lo guardado.
NOMBRES_POR_DEFECTO = ("rida nawar",)


def _sin_acentos(t: str) -> str:
    import unicodedata

    return "".join(c for c in unicodedata.normalize("NFD", t or "") if unicodedata.category(c) != "Mn").lower().strip()


async def _por_defecto(org_id: int, db: AsyncSession) -> list[int]:
    from src.db.users import User
    from src.db.user_organizations import UserOrganization

    try:
        filas = (
            await db.execute(
                select(User.id, User.first_name, User.last_name)
                .join(UserOrganization, UserOrganization.user_id == User.id)
                .where(UserOrganization.org_id == org_id)
            )
        ).all()
    except Exception:
        return []
    ids: list[int] = []
    for uid, nombre, apellido in filas:
        if _sin_acentos(" ".join(x for x in (nombre, apellido) if x)) in NOMBRES_POR_DEFECTO:
            ids.append(int(uid))
    return ids


async def ajuste(org_id: int, db: AsyncSession) -> dict:
    _, cfg = await _config(org_id, db)
    leido = leer_ajuste(cfg)
    if not isinstance(cfg.get(CLAVE), dict):
        leido["pruebas"] = await _por_defecto(org_id, db)
    return leido


async def guardar_ajuste(org_id: int, pruebas: Optional[Iterable[Any]], db: AsyncSession, todos: Optional[bool] = None) -> dict:
    from sqlalchemy.orm.attributes import flag_modified

    fila, cfg = await _config(org_id, db)
    if fila is None:
        raise HTTPException(status_code=404, detail="La escuela no tiene configuración")
    antes = await ajuste(org_id, db)
    nuevo = leer_ajuste({CLAVE: {
        "pruebas": list(pruebas) if pruebas is not None else antes["pruebas"],
        "todos": antes["todos"] if todos is None else bool(todos),
    }})
    cfg = dict(cfg)
    cfg[CLAVE] = nuevo
    fila.config = cfg
    flag_modified(fila, "config")
    db.add(fila)
    await db.commit()
    return nuevo


async def es_admin(user_id: int, org_id: int, db: AsyncSession) -> bool:
    from src.services.avisos_movil.avisos_movil import es_admin as _es_admin

    return await _es_admin(user_id, org_id, db)


async def en_pruebas(user_id: int, org_id: int, db: AsyncSession) -> bool:
    """¿Está en la lista de pruebas (o es administrador)? Decide quién ve las
    novedades marcadas «en pruebas»: abrir lo nuevo a todos no las enseña."""
    if not user_id:
        return False
    if user_id in (await ajuste(org_id, db))["pruebas"]:
        return True
    return await es_admin(user_id, org_id, db)


async def ve_lo_nuevo(user_id: int, org_id: int, db: AsyncSession) -> bool:
    if not user_id:
        return False
    if (await ajuste(org_id, db))["todos"]:
        return True
    return await en_pruebas(user_id, org_id, db)


# ── Novedades ───────────────────────────────────────────────────────────────


def texto_plano(cuerpo: str, tope: int = 300) -> str:
    """El texto del editor (JSON de Tiptap o texto) en una línea, para la lista."""
    t = (cuerpo or "").strip()
    if not t:
        return ""
    trozos: list[str] = []
    if t.startswith("{"):
        try:
            doc = json.loads(t)
        except ValueError:
            doc = None

        def recorre(n: Any) -> None:
            if isinstance(n, dict):
                if n.get("type") == "text" and isinstance(n.get("text"), str):
                    trozos.append(n["text"])
                for h in n.get("content") or []:
                    recorre(h)
                if n.get("type") in ("paragraph", "heading", "listItem"):
                    trozos.append(" ")

        if doc is not None:
            recorre(doc)
            t = "".join(trozos)
    t = " ".join(t.split())
    return t[:tope].rstrip() + ("…" if len(t) > tope else "")


def la_ve(n: Novedad, admin: bool, nuevo: bool) -> bool:
    """¿Esta persona ve esta novedad? Pura, con test."""
    if admin:
        return True
    if not n.publicada_at:
        return False
    return n.para == "todos" or nuevo


def _a_dict(n: Novedad, leida: bool = False, con_cuerpo: bool = False) -> dict:
    d = {
        "id": n.id,
        "titulo": n.titulo,
        "resumen": n.resumen or texto_plano(n.cuerpo or "", 160),
        "portada": n.portada,
        "publicada_at": n.publicada_at,
        "para": n.para,
        "autor_id": n.autor_id,
        "autor_nombre": n.autor_nombre,
        "creada_at": n.creada_at,
        "cambiada_at": n.cambiada_at,
        "leida": leida,
        "correo_at": getattr(n, "correo_at", "") or "",
        "correo_n": getattr(n, "correo_n", 0) or 0,
        "correo_por": getattr(n, "correo_por", "") or "",
    }
    if con_cuerpo:
        d["cuerpo"] = n.cuerpo or ""
    return d


async def _caras(org_id: int, autores: Iterable[int], db: AsyncSession) -> dict[int, str]:
    """
    La foto de quien escribe cada novedad (07/12/2026, usuario: «¿por qué no
    sale el logo de mi perfil?»). Su foto de la cuenta si la tiene; si no, el
    logo de la escuela, como en los mensajes del equipo. Nunca falla: sin foto,
    la pantalla pinta las iniciales.
    """
    caras: dict[int, str] = {}
    try:
        from src.db.users import User
        from src.services.messages.direct import _avatar_path, _org_logo

        ids = sorted({a for a in autores if a})
        if ids:
            for u in (await db.execute(select(User).where(User.id.in_(ids)))).scalars().all():  # type: ignore
                caras[u.id] = _avatar_path(u)
        if any(not caras.get(a) for a in ids):
            logo = await _org_logo(org_id, db)
            for a in ids:
                if not caras.get(a):
                    caras[a] = logo
    except Exception:  # noqa: BLE001
        logger.exception("Novedades: no se pudo leer la foto de quien escribe")
    return caras


async def _leidas(user_id: int, ids: list[int], db: AsyncSession) -> set[int]:
    if not ids:
        return set()
    return set(
        (
            await db.execute(select(NovedadLeida.novedad_id).where(NovedadLeida.user_id == user_id, NovedadLeida.novedad_id.in_(ids)))  # type: ignore
        ).scalars().all()
    )


async def listar(user_id: int, org_id: int, db: AsyncSession, limite: int = 50) -> dict:
    admin = await es_admin(user_id, org_id, db)
    nuevo = admin or await en_pruebas(user_id, org_id, db)
    filas = (await db.execute(select(Novedad).where(Novedad.org_id == org_id))).scalars().all()
    vis = [n for n in filas if la_ve(n, admin, nuevo)]
    # Borradores primero (solo los ve el administrador) y luego lo más nuevo.
    vis.sort(key=lambda n: (0 if not n.publicada_at else 1, -_orden(n.publicada_at or n.creada_at)))
    vis = vis[:limite]
    leidas = await _leidas(user_id, [n.id for n in vis if n.id], db)
    caras = await _caras(org_id, [n.autor_id for n in vis], db)
    return {
        "ve": nuevo,
        "admin": admin,
        "novedades": [{**_a_dict(n, n.id in leidas), "autor_avatar": caras.get(n.autor_id, "")} for n in vis],
        "sin_leer": sum(1 for n in vis if n.publicada_at and n.id not in leidas),
    }


def _orden(iso: str) -> float:
    try:
        return datetime.fromisoformat((iso or "").replace("Z", "+00:00")).timestamp()
    except ValueError:
        return 0.0


async def _una(org_id: int, novedad_id: int, db: AsyncSession) -> Novedad:
    n = (await db.execute(select(Novedad).where(Novedad.id == novedad_id, Novedad.org_id == org_id))).scalars().first()
    if n is None:
        raise HTTPException(status_code=404, detail="Esa novedad no existe")
    return n


async def obtener(user_id: int, org_id: int, novedad_id: int, db: AsyncSession, marcar: bool = True) -> dict:
    """Abrirla la da por leída, salvo con `marcar=False` («Ver como»)."""
    admin = await es_admin(user_id, org_id, db)
    nuevo = admin or await en_pruebas(user_id, org_id, db)
    n = await _una(org_id, novedad_id, db)
    if not la_ve(n, admin, nuevo):
        raise HTTPException(status_code=404, detail="Esa novedad no existe")
    leida = bool(await _leidas(user_id, [novedad_id], db))
    if marcar and n.publicada_at and not leida:
        db.add(NovedadLeida(user_id=user_id, novedad_id=novedad_id, at=ahora_iso()))
        await db.commit()
    guardada = (
        await db.execute(
            select(Guardado.id).where(Guardado.user_id == user_id, Guardado.tipo == "novedad", Guardado.ref == str(novedad_id))
        )
    ).first() is not None
    caras = await _caras(org_id, [n.autor_id], db)
    return {
        **_a_dict(n, True, con_cuerpo=True),
        "autor_avatar": caras.get(n.autor_id, ""),
        "guardada": guardada,
        "admin": admin,
    }


def _limpiar(datos: dict) -> dict:
    out: dict = {}
    if "titulo" in datos:
        out["titulo"] = " ".join(str(datos.get("titulo") or "").split())[:160]
    if "resumen" in datos:
        out["resumen"] = " ".join(str(datos.get("resumen") or "").split())[:300]
    if "cuerpo" in datos:
        out["cuerpo"] = str(datos.get("cuerpo") or "")[:400_000]
    if "portada" in datos:
        p = str(datos.get("portada") or "").strip()
        out["portada"] = p[:400] if (p.startswith("/content/") or p.startswith("https://")) else ""
    if "para" in datos:
        out["para"] = "todos" if datos.get("para") == "todos" else "pruebas"
    return out


async def crear(org_id: int, datos: dict, autor_id: int, autor_nombre: str, db: AsyncSession) -> dict:
    d = _limpiar(datos)
    if not d.get("titulo"):
        raise HTTPException(status_code=400, detail="Ponle un título")
    ahora = ahora_iso()
    n = Novedad(
        org_id=org_id,
        titulo=d["titulo"],
        resumen=d.get("resumen", ""),
        cuerpo=d.get("cuerpo", ""),
        portada=d.get("portada", ""),
        para=d.get("para", "pruebas"),
        autor_id=autor_id,
        autor_nombre=(autor_nombre or "")[:160],
        creada_at=ahora,
        cambiada_at=ahora,
        publicada_at=ahora if datos.get("publicar") else "",
    )
    db.add(n)
    await db.commit()
    await db.refresh(n)
    return _a_dict(n, con_cuerpo=True)


async def cambiar(org_id: int, novedad_id: int, datos: dict, db: AsyncSession) -> dict:
    n = await _una(org_id, novedad_id, db)
    d = _limpiar(datos)
    if "titulo" in d and not d["titulo"]:
        raise HTTPException(status_code=400, detail="Ponle un título")
    for k, v in d.items():
        setattr(n, k, v)
    if "publicar" in datos:
        if datos.get("publicar") and not n.publicada_at:
            n.publicada_at = ahora_iso()
        elif not datos.get("publicar"):
            n.publicada_at = ""
    n.cambiada_at = ahora_iso()
    db.add(n)
    await db.commit()
    await db.refresh(n)
    return _a_dict(n, con_cuerpo=True)


async def borrar(org_id: int, novedad_id: int, db: AsyncSession) -> dict:
    from sqlalchemy import delete

    n = await _una(org_id, novedad_id, db)
    await db.execute(delete(NovedadLeida).where(NovedadLeida.novedad_id == novedad_id))  # type: ignore
    await db.execute(delete(Guardado).where(Guardado.tipo == "novedad", Guardado.ref == str(novedad_id), Guardado.org_id == org_id))  # type: ignore
    await db.delete(n)
    await db.commit()
    return {"ok": True}


async def subir_imagen(org_id: int, file: UploadFile, db: AsyncSession) -> dict:
    """Una foto para el texto o la portada. Con el almacén de adjuntos, que la
    comprueba por su contenido. Se sirve por /content (público, como el logo)."""
    from src.db.organizations import Organization
    from src.services.communities.attachments import upload_attachment

    org = (await db.execute(select(Organization).where(Organization.id == org_id))).scalars().first()
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found")
    guardado = await upload_attachment(file, org.org_uuid)
    if guardado.get("kind") != "image":
        raise HTTPException(status_code=400, detail="Tiene que ser una foto (JPG, PNG o WEBP)")
    return {"url": guardado["url"], "name": guardado.get("name", "")}


async def avisos(user_id: int, org_ids: list[int], db: AsyncSession, ahora: Optional[datetime] = None) -> list[dict]:
    """Para la campana: «Novedad: título», 21 días, hasta que se lee."""
    out: list[dict] = []
    limite = ((ahora or datetime.now(timezone.utc)) - timedelta(days=DIAS_EN_LA_CAMPANA)).isoformat()
    for org_id in org_ids:
        admin = await es_admin(user_id, org_id, db)
        nuevo = admin or await en_pruebas(user_id, org_id, db)
        filas = (
            await db.execute(select(Novedad).where(Novedad.org_id == org_id, Novedad.publicada_at != "", Novedad.publicada_at >= limite))  # type: ignore
        ).scalars().all()
        vis = [n for n in filas if la_ve(n, False, nuevo)]
        leidas = await _leidas(user_id, [n.id for n in vis if n.id], db)
        for n in vis:
            if n.id in leidas:
                continue
            out.append(
                {
                    "id": f"novedad:{n.id}",
                    "kind": "novedad",
                    "title": f"Novedad: {n.titulo}",
                    "excerpt": n.resumen or texto_plano(n.cuerpo or "", 120),
                    "url": f"/novedades/{n.id}",
                    "date": n.publicada_at,
                }
            )
    return out


# ── Guardado ────────────────────────────────────────────────────────────────


def _guardado_dict(g: Guardado) -> dict:
    return {"id": g.id, "tipo": g.tipo, "ref": g.ref, "titulo": g.titulo, "extracto": g.extracto, "url": g.url, "at": g.at}


async def guardados(user_id: int, org_id: int, db: AsyncSession) -> list[dict]:
    filas = (
        await db.execute(select(Guardado).where(Guardado.user_id == user_id, Guardado.org_id == org_id))
    ).scalars().all()
    filas = sorted(filas, key=lambda g: g.at or "", reverse=True)
    return [_guardado_dict(g) for g in filas]


async def alternar(user_id: int, org_id: int, datos: dict, db: AsyncSession) -> dict:
    """Guardar o quitar de Guardado. Devuelve {"guardado": bool}."""
    tipo = str(datos.get("tipo") or "")
    ref = str(datos.get("ref") or "").strip()[:120]
    if tipo not in TIPOS_GUARDADO or not ref:
        raise HTTPException(status_code=400, detail="No se puede guardar eso")
    fila = (
        await db.execute(select(Guardado).where(Guardado.user_id == user_id, Guardado.tipo == tipo, Guardado.ref == ref))
    ).scalars().first()
    if fila is not None:
        await db.delete(fila)
        await db.commit()
        return {"guardado": False}
    url = str(datos.get("url") or "").strip()
    if not url.startswith("/"):
        url = ""
    db.add(
        Guardado(
            user_id=user_id,
            org_id=org_id,
            tipo=tipo,
            ref=ref,
            titulo=" ".join(str(datos.get("titulo") or "").split())[:200],
            extracto=" ".join(str(datos.get("extracto") or "").split())[:300],
            url=url[:400],
            at=ahora_iso(),
        )
    )
    await db.commit()
    return {"guardado": True}


async def estado_guardados(user_id: int, tipo: str, refs: list[str], db: AsyncSession) -> list[str]:
    if not refs:
        return []
    return list(
        (
            await db.execute(select(Guardado.ref).where(Guardado.user_id == user_id, Guardado.tipo == tipo, Guardado.ref.in_(refs[:200])))  # type: ignore
        ).scalars().all()
    )


# ── Perfil ──────────────────────────────────────────────────────────────────


def _corto(texto: str, tope: int = 180) -> str:
    t = " ".join((texto or "").split())
    return t[:tope].rstrip() + ("…" if len(t) > tope else "")


def _sin_formato(texto: str) -> str:
    """Las publicaciones guardan el JSON del editor, HTML o texto: lo deja en
    texto llano."""
    import re

    t = (texto or "").strip()
    if t.startswith("{"):
        return texto_plano(t, 2000)
    return re.sub(r"<[^>]+>", " ", t)


async def perfil(user_id: int, org_id: int, db: AsyncSession) -> dict:
    from src.db.communities.communities import Community
    from src.db.communities.discussion_comments import DiscussionComment
    from src.db.communities.discussions import Discussion
    from src.db.student_progress import StudentProgress
    from src.db.user_organizations import UserOrganization
    from src.db.users import User
    from src.services.communities.communities import SIN_EQUIPO
    from src.services.communities.engagement import _canales_que_ve, ruta_canal
    from src.services.messages.direct import _avatar_path

    u = (await db.execute(select(User).where(User.id == user_id))).scalars().first()
    if u is None:
        raise HTTPException(status_code=404, detail="Esa cuenta no existe")
    uo = (
        await db.execute(select(UserOrganization).where(UserOrganization.user_id == user_id, UserOrganization.org_id == org_id))
    ).scalars().first()
    prog = (await db.execute(select(StudentProgress).where(StudentProgress.user_id == user_id))).scalars().first()

    canales = {
        c.id: c
        for c in (await db.execute(select(Community).where(Community.org_id == org_id, SIN_EQUIPO))).scalars().all()
    }
    ve = await _canales_que_ve(user_id, [org_id], db)
    tablones = {cid for cid, c in canales.items() if (c.kind or "chat") == "posts" and (ve is None or cid in ve)}

    mias = (
        await db.execute(select(Discussion).where(Discussion.author_id == user_id, Discussion.org_id == org_id))
    ).scalars().all()
    publicaciones = []
    mensajes_chat = 0
    for d in mias:
        c = canales.get(d.community_id)
        if c is None:
            continue
        if (c.kind or "chat") != "posts":
            mensajes_chat += 1
            continue
        if d.community_id not in tablones:
            continue
        publicaciones.append(
            {
                "uuid": d.discussion_uuid,
                "titulo": d.title or "",
                "extracto": _corto(_sin_formato(d.content or "")),
                "canal": c.name,
                "fecha": d.creation_date,
                "me_gusta": int(d.upvote_count or 0),
                "url": ruta_canal(c.community_uuid, d.discussion_uuid),
            }
        )
    publicaciones.sort(key=lambda p: p["fecha"] or "", reverse=True)

    filas_com = (
        await db.execute(
            select(DiscussionComment, Discussion)
            .join(Discussion, Discussion.id == DiscussionComment.discussion_id)  # type: ignore
            .where(DiscussionComment.author_id == user_id, Discussion.org_id == org_id)
        )
    ).all()
    comentarios = []
    for com, d in filas_com:
        c = canales.get(d.community_id)
        if c is None or d.community_id not in tablones:
            continue
        comentarios.append(
            {
                "uuid": com.comment_uuid,
                "texto": _corto(_sin_formato(com.content or "")),
                "en": d.title or "",
                "canal": c.name,
                "fecha": com.creation_date,
                "url": ruta_canal(c.community_uuid, d.discussion_uuid),
            }
        )
    comentarios.sort(key=lambda p: p["fecha"] or "", reverse=True)

    # Clases de la formación terminadas (el recorrido).
    clases = 0
    try:
        from src.db.trail_steps import TrailStep

        clases = int(
            (await db.execute(select(func.count()).select_from(TrailStep).where(TrailStep.user_id == user_id, TrailStep.complete == True)))  # noqa: E712
            .scalar()
            or 0
        )
    except Exception:  # noqa: BLE001
        logger.info("Perfil: no se pudieron contar las clases")

    nombre = " ".join(x for x in [u.first_name, u.last_name] if x).strip() or u.username or ""
    return {
        "user_id": u.id,
        "nombre": nombre,
        "usuario": u.username or "",
        "email": (u.email or "").lower(),
        "bio": getattr(u, "bio", "") or "",
        "avatar": _avatar_path(u),
        "desde": getattr(uo, "creation_date", "") or getattr(u, "creation_date", "") or "",
        "ultima_visita": getattr(prog, "last_visit_date", "") if prog else "",
        "racha": int(getattr(prog, "current_streak", 0) or 0) if prog else 0,
        "publicaciones": publicaciones[:50],
        "comentarios": comentarios[:50],
        "cuantos": {
            "publicaciones": len(publicaciones),
            "comentarios": len(comentarios),
            "mensajes_chat": mensajes_chat,
            "clases": clases,
        },
    }


# ── Enviar una novedad por correo (06/12/2026) ─────────────────────────────
# Usuario: «al crear una novedad quiero el botón de enviar por mail, para todos
# y para mí como prueba». La prueba sale solo a quien la pulsa, las veces que
# quiera. «A todos» = los alumnos (rol 4, sin Testers: la misma lista que los
# avisos del panel), una sola vez por novedad, y solo si está publicada para
# toda la escuela (si no, el enlace llevaría a algo que no pueden ver). El
# correo es la plantilla de los avisos: título, «Hola X,», la portada, el texto
# y el botón «Leer en la escuela».


def url_absoluta(src: str, base: str) -> str:
    """/content/… → dirección completa de la escuela. Pura."""
    s = (src or "").strip()
    if s.startswith("https://"):
        return s
    if s.startswith("/content/") or s.startswith("content/"):
        return base.rstrip("/") + "/" + s.lstrip("/")
    return ""


def cuerpo_a_html(cuerpo: str, base: str, enlace: str) -> str:
    """El texto del editor (JSON de Tiptap) en HTML sencillo para un correo:
    párrafos, títulos, listas, citas, negrita, cursiva, enlaces y fotos. Un
    vídeo pasa a ser un enlace a la novedad (los correos no reproducen vídeo).
    Lo que no se entiende se salta. Pura, con test."""
    t = (cuerpo or "").strip()
    if not t:
        return ""
    if not t.startswith("{"):
        return "".join(f"<p>{html.escape(p)}</p>" for p in t.split("\n\n") if p.strip())
    try:
        doc = json.loads(t)
    except ValueError:
        return ""

    def marcas(texto: str, ms: list) -> str:
        out = html.escape(texto)
        for m in ms or []:
            tipo = (m or {}).get("type")
            if tipo == "bold":
                out = f"<strong>{out}</strong>"
            elif tipo == "italic":
                out = f"<em>{out}</em>"
            elif tipo == "underline":
                out = f"<u>{out}</u>"
            elif tipo == "link":
                href = str(((m or {}).get("attrs") or {}).get("href") or "")
                if href.startswith("http"):
                    out = f'<a href="{html.escape(href, quote=True)}">{out}</a>'
        return out

    def dentro(n: dict) -> str:
        return "".join(nodo(h) for h in (n.get("content") or []))

    def nodo(n: Any) -> str:
        if not isinstance(n, dict):
            return ""
        tipo = n.get("type")
        attrs = n.get("attrs") or {}
        if tipo == "text":
            return marcas(str(n.get("text") or ""), n.get("marks") or [])
        if tipo == "hardBreak":
            return "<br>"
        if tipo == "paragraph":
            c = dentro(n)
            return f"<p>{c}</p>" if c.strip() else ""
        if tipo == "heading":
            nivel = 2 if int(attrs.get("level") or 2) <= 2 else 3
            return f"<h{nivel}>{dentro(n)}</h{nivel}>"
        if tipo in ("bulletList", "orderedList"):
            tag = "ul" if tipo == "bulletList" else "ol"
            return f"<{tag}>{dentro(n)}</{tag}>"
        if tipo == "listItem":
            # Sin <p> dentro del <li>: en los correos sale con aire de más.
            c = dentro(n).replace("<p>", "").replace("</p>", " ").strip()
            return f"<li>{c}</li>"
        if tipo == "blockquote":
            return f"<blockquote>{dentro(n)}</blockquote>"
        if tipo == "horizontalRule":
            return "<hr>"
        if tipo in ("media", "image"):
            if tipo == "media" and attrs.get("tipo") == "video":
                return f'<p><a href="{html.escape(enlace, quote=True)}">▶ Ver el vídeo en la escuela</a></p>'
            src = url_absoluta(str(attrs.get("src") or ""), base)
            return f'<img src="{html.escape(src, quote=True)}" alt="">' if src else ""
        return dentro(n)

    return nodo(doc)


def correo_de(n: Novedad, base: str) -> dict:
    """Lo que lleva el correo de una novedad. Pura."""
    enlace = f"{base.rstrip('/')}/novedades/{n.id}"
    partes = []
    portada = url_absoluta(n.portada or "", base)
    if portada:
        partes.append(f'<img src="{html.escape(portada, quote=True)}" alt="">')
    cuerpo = cuerpo_a_html(n.cuerpo or "", base, enlace)
    if cuerpo:
        partes.append(cuerpo)
    elif n.resumen:
        partes.append(f"<p>{html.escape(n.resumen)}</p>")
    return {
        "title": n.titulo,
        "body_html": "".join(partes),
        "cta_label": "Leer en la escuela",
        "cta_url": enlace,
    }


async def enviar_correo(org_id: int, novedad_id: int, prueba: bool, user: Any, db: AsyncSession) -> dict:
    """La prueba la manda ya (en un hilo) a quien la pide. «A todos» devuelve
    la lista y lo que lleva el correo; el router lo manda en segundo plano."""
    from src.services.notifications.broadcast import list_org_recipients
    from src.services.users.emails import ACADEMY_URL

    n = await _una(org_id, novedad_id, db)
    datos = correo_de(n, ACADEMY_URL)
    if prueba:
        from src.services.email.utils import en_hilo
        from src.services.orgs.orgs import get_org_email_texts
        from src.services.email.textos import usar_textos
        from src.services.users.emails import send_news_email

        correo = getattr(user, "email", "") or ""
        if not correo:
            raise HTTPException(status_code=400, detail="Tu cuenta no tiene correo")
        textos = await get_org_email_texts(org_id, db)

        def mandar():
            with usar_textos(textos):
                return send_news_email(
                    email=correo,
                    name=getattr(user, "first_name", "") or "prueba",
                    title=datos["title"],
                    body_html=datos["body_html"],
                    cta_label=datos["cta_label"],
                    cta_url=datos["cta_url"],
                )

        try:
            await en_hilo(mandar)
        except Exception as e:  # noqa: BLE001
            raise HTTPException(status_code=502, detail=f"No se ha podido mandar: {e}")
        return {"ok": True, "prueba": True, "a": correo}

    if not n.publicada_at or n.para != "todos":
        raise HTTPException(
            status_code=409,
            detail="Antes de mandarla a todos, publícala para toda la escuela: si no, el enlace del correo llevaría a algo que los alumnos no pueden ver.",
        )
    if n.correo_at:
        raise HTTPException(status_code=409, detail=f"Esta novedad ya se envió por correo a {n.correo_n} alumnos.")
    destinatarios = await list_org_recipients(org_id, db)
    n.correo_at = ahora_iso()
    n.correo_n = len(destinatarios)
    n.correo_por = " ".join(
        x for x in [getattr(user, "first_name", ""), getattr(user, "last_name", "")] if x
    ).strip()[:160]
    db.add(n)
    await db.commit()
    return {"ok": True, "prueba": False, "destinatarios": destinatarios, "datos": datos, "n": len(destinatarios)}
