"""
Compartir un tablero y las @menciones en los comentarios (11/12/2026).

Pedido: «para tablero me gustaría poder compartir el tablero completo con
quien yo quiera, como en Nextcloud, y que cuando etiquete a alguien en los
comentarios se le notifique, ya sea si tiene la app en el inicio y con la
campanita, así los profes saben cuando les escribo».

**Quién ve un tablero** (`acceso_de`, pura con test):

- Los administradores, todos, y pueden cambiarlo todo.
- Las personas con las que se ha compartido (`prod_tablero.compartido`):
  cualquier cuenta de la escuela, también fuera del equipo (un closer, un
  editor de vídeo). Con «Puede editar», trabajan en él; sin, solo lo ven y
  comentan (como en el Deck de Nextcloud).
- El resto del equipo de clases, solo si el tablero es «de todo el equipo»
  (`visible` = "", como eran todos hasta ahora). Con `visible` = "personas",
  solo los administradores y quienes estén en la lista.

Compartir lo hace un administrador (`compartir`). ⚠️ Desde el 14/12/2026 NO
se avisa a quien se le comparte (ni campana ni móvil): el usuario quiere
tocar sin llenar de avisos al equipo. Solo avisan las menciones. Se vuelve a
encender con `AVISAR_ASIGNACIONES = True` (también las tarjetas asignadas,
en tableros.py).

**Menciones**: la caja de comentarios propone, al escribir @, a las personas
que ven el tablero (`personas_del_tablero`), y manda sus ids con el
comentario. Aquí se quedan solo las que de verdad pueden verlo
(`menciones_validas`), se guardan en `prod_comentario.menciones` y a cada una
le llega:

- la campana: «Rida te ha mencionado en «Lección 3»» (14 días, `avisos`);
- el móvil, si tiene los avisos activados (tipo `tablero` de
  `avisos_movil.py`, personal: sale también de noche, como un mensaje).

Las rutas, en `routers/produccion.py`.
"""

from __future__ import annotations

import json
from datetime import date, datetime, timedelta, timezone
from typing import Any, Iterable, Optional


from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.produccion import ProdComentario, ProdTablero, ProdTarjeta
from src.db.user_organizations import UserOrganization
from src.db.users import User
from src.security.rbac.constants import ADMIN_OR_MAINTAINER_ROLE_IDS, STAFF_ROLE_IDS

DIAS_AVISO = 14
# 14/12/2026: compartir un tablero o asignar una tarjeta ya no avisa a nadie
# (ni campana ni móvil, tampoco lo de antes). Solo avisan las @menciones.
AVISAR_ASIGNACIONES = False


def _lista(texto: Any) -> list:
    if isinstance(texto, list):
        return texto
    try:
        v = json.loads(texto or "[]")
    except (ValueError, TypeError):
        return []
    return v if isinstance(v, list) else []


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def compartidos(t: Any) -> list[dict]:
    return [c for c in _lista(getattr(t, "compartido", "[]")) if isinstance(c, dict) and str(c.get("id") or "").isdigit()]


def a_la_vista(t: Any) -> list[dict]:
    """Las personas con las que se ve que está compartido (14/12/2026): sin las
    «ocultas», que el administrador añade como revisión extra sin que lo sepa
    el encargado del tablero. Las ocultas no salen en la lista de personas del
    tablero (ni al escribir @ ni al asignar), ni en el color del título, ni en
    la cuenta; solo en «Compartir», que es de administradores."""
    return [c for c in compartidos(t) if not c.get("oculto")]


# ── lo puro ────────────────────────────────────────────────────────────────


def acceso_de(t: Any, user_id: int, equipo: bool, admin: bool) -> str:
    """'' (no lo ve) · 'ver' · 'editar'. Pura, con test."""
    if admin:
        return "editar"
    yo = next((c for c in compartidos(t) if int(c["id"]) == int(user_id or 0)), None)
    if yo is not None:
        return "editar" if yo.get("editar", True) else "ver"
    if equipo and (getattr(t, "visible", "") or "") != "personas":
        return "editar"
    return ""


def limpiar_compartido(pedido: Iterable[Any], validos: dict[int, str], antes: list[dict], por: dict, ahora: str) -> list[dict]:
    """La lista nueva de personas, solo con cuentas de la escuela (`validos` =
    {id: nombre}). Quien ya estaba conserva cuándo y quién se lo compartió.
    Pura, con test."""
    previos = {int(c["id"]): c for c in antes if str(c.get("id") or "").isdigit()}
    out: list[dict] = []
    vistos: set[int] = set()
    for p in pedido or []:
        try:
            uid = int(p.get("id") if isinstance(p, dict) else p)
        except (TypeError, ValueError):
            continue
        if uid in vistos or uid not in validos:
            continue
        vistos.add(uid)
        editar = bool(p.get("editar", True)) if isinstance(p, dict) else True
        oculto = bool(p.get("oculto")) if isinstance(p, dict) else False
        v = previos.get(uid)
        out.append(
            {
                "id": uid,
                "nombre": validos[uid],
                "editar": editar,
                "oculto": oculto,
                "at": (v or {}).get("at") or ahora,
                "por": (v or {}).get("por") or por.get("nombre", ""),
                "por_id": (v or {}).get("por_id") or int(por.get("id") or 0),
            }
        )
    return out


def avisos_de(comentarios: list[dict], compartidos_por_tablero: dict[int, tuple[str, list[dict]]], user_id: int, hoy: date, dias: int = DIAS_AVISO) -> list[dict]:
    """Pura, con test. `comentarios`: [{id, tablero_id, tablero, tarjeta_id,
    tarjeta, autor, user_id, texto, menciones, created_at}] de tableros que
    ve. `compartidos_por_tablero`: {tablero_id: (título, compartido)}."""
    out: list[dict] = []
    corte = hoy - timedelta(days=dias)
    for c in comentarios:
        if int(c.get("user_id") or 0) == user_id or user_id not in [int(x) for x in c.get("menciones") or []]:
            continue
        try:
            cuando = date.fromisoformat(str(c.get("created_at") or "")[:10])
        except ValueError:
            continue
        if cuando < corte:
            continue
        texto = " ".join(str(c.get("texto") or "").split())
        out.append(
            {
                "id": f"tablero-mencion:{c['id']}",
                "kind": "tablero-mencion",
                "title": f"{c.get('autor') or 'Alguien'} te ha mencionado en «{c.get('tarjeta') or 'una tarjeta'}»",
                "excerpt": (texto[:140] + "…") if len(texto) > 140 else texto,
                "url": f"/tableros?t={c['tablero_id']}&tarjeta={c['tarjeta_id']}",
                "date": c.get("created_at") or "",
            }
        )
    for tid, (titulo, lista) in compartidos_por_tablero.items():
        yo = next((x for x in lista if int(x["id"]) == user_id), None)
        if not yo or not yo.get("at") or int(yo.get("por_id") or 0) == user_id:
            continue
        try:
            cuando = date.fromisoformat(str(yo["at"])[:10])
        except ValueError:
            continue
        if cuando < corte:
            continue
        out.append(
            {
                "id": f"tablero-compartido:{tid}:{yo['at']}",
                "kind": "tablero-compartido",
                "title": f"Te han compartido el tablero «{titulo}»",
                "excerpt": (f"{yo.get('por')} · " if yo.get("por") else "") + ("puedes editarlo" if yo.get("editar", True) else "solo para ver y comentar"),
                "url": f"/tableros?t={tid}",
                "date": yo["at"],
            }
        )
    return out


# ── con la base de datos ───────────────────────────────────────────────────


async def roles(user_id: int, org_id: int, db: AsyncSession) -> tuple[bool, bool]:
    """(equipo de clases, administrador)."""
    from src.security.superadmin import is_user_superadmin

    if await is_user_superadmin(user_id, db):
        return True, True
    rol = (
        await db.execute(select(UserOrganization.role_id).where(UserOrganization.user_id == user_id, UserOrganization.org_id == org_id))
    ).scalars().first()
    admin = rol in ADMIN_OR_MAINTAINER_ROLE_IDS
    return (admin or rol in STAFF_ROLE_IDS), admin


async def tableros_visibles(org_id: int, user_id: int, equipo: bool, admin: bool, db: AsyncSession) -> Optional[set[int]]:
    """Los ids de los tableros que ve (None = todos: administrador)."""
    if admin:
        return None
    filas = (await db.execute(select(ProdTablero).where(ProdTablero.org_id == org_id))).scalars().all()
    return {t.id for t in filas if acceso_de(t, user_id, equipo, admin)}


async def _personas_escuela(org_id: int, db: AsyncSession, ids: Optional[Iterable[int]] = None) -> dict[int, dict]:
    from src.services.equipo.equipo import _avatar, nombre_de, nombre_rol

    q = select(User, UserOrganization.role_id).join(UserOrganization, UserOrganization.user_id == User.id).where(UserOrganization.org_id == org_id)
    if ids is not None:
        lista = [int(i) for i in ids]
        if not lista:
            return {}
        q = q.where(User.id.in_(lista))  # type: ignore[attr-defined]
    out: dict[int, dict] = {}
    for u, rol in (await db.execute(q)).all():
        out[u.id] = {
            "id": u.id,
            "nombre": nombre_de(u),
            "rol": nombre_rol(rol) or ("Alumno" if rol == 4 else "Equipo"),
            "avatar": _avatar(u),
            "equipo": rol in STAFF_ROLE_IDS,
            "admin": rol in ADMIN_OR_MAINTAINER_ROLE_IDS,
        }
    return out


async def buscar_personas(org_id: int, q: str, db: AsyncSession) -> list[dict]:
    """Cuentas de la escuela por nombre o correo, para compartir."""
    from src.services.equipo.equipo import _avatar, nombre_de, nombre_rol

    q = (q or "").strip().lower()
    if len(q) < 2:
        return []
    filas = (
        await db.execute(
            select(User, UserOrganization.role_id).join(UserOrganization, UserOrganization.user_id == User.id).where(UserOrganization.org_id == org_id)
        )
    ).all()
    out = []
    for u, rol in filas:
        texto = f"{u.first_name or ''} {u.last_name or ''} {u.username or ''} {u.email or ''}".lower()
        if q in texto:
            out.append({"id": u.id, "nombre": nombre_de(u), "rol": nombre_rol(rol) or ("Alumno" if rol == 4 else "Equipo"), "avatar": _avatar(u), "email": u.email})
    out.sort(key=lambda p: p["nombre"].lower())
    return out[:20]


async def personas_del_tablero(org_id: int, t: ProdTablero, db: AsyncSession, ver_ocultos: bool = False, yo: int = 0) -> list[dict]:
    """Quién ve el tablero: para proponer al escribir @ y para asignar. Las
    personas ocultas solo las ve un administrador (`ver_ocultos`) y ella misma."""
    compartida = [c for c in compartidos(t) if ver_ocultos or not c.get("oculto") or int(c["id"]) == int(yo or 0)]
    por_id = {int(c["id"]): c for c in compartida}
    if (t.visible or "") == "personas":
        todos = await _personas_escuela(org_id, db)
        elegidos = {k: v for k, v in todos.items() if v["admin"] or k in por_id}
    else:
        todos = await _personas_escuela(org_id, db)
        elegidos = {k: v for k, v in todos.items() if v["equipo"] or k in por_id}
    out = []
    for k, v in elegidos.items():
        c = por_id.get(k)
        out.append({**v, "compartido": c is not None, "editar": (c or {}).get("editar", True) if c else True})
    out.sort(key=lambda p: (not p["admin"], p["nombre"].lower()))
    return out


async def ver_compartido(org_id: int, tablero_id: int, db: AsyncSession) -> dict:
    t = await db.get(ProdTablero, tablero_id)
    if t is None or t.org_id != org_id:
        from src.services.produccion.tableros import ProduccionError

        raise ProduccionError("Ese tablero no existe", 404)
    info = await _personas_escuela(org_id, db, [int(c["id"]) for c in compartidos(t)])
    personas = []
    for c in compartidos(t):
        p = info.get(int(c["id"]))
        if p is None:
            continue
        personas.append({**p, "editar": bool(c.get("editar", True)), "oculto": bool(c.get("oculto")), "at": c.get("at", ""), "por": c.get("por", "")})
    return {"visible": t.visible or "", "personas": personas}


async def compartir(org_id: int, tablero_id: int, visible: Optional[str], personas: Optional[list], autor: Any, db: AsyncSession) -> dict:
    from src.services.equipo.equipo import nombre_de
    from src.services.produccion.tableros import ProduccionError

    t = await db.get(ProdTablero, tablero_id)
    if t is None or t.org_id != org_id:
        raise ProduccionError("Ese tablero no existe", 404)
    antes = compartidos(t)
    if visible is not None:
        t.visible = "personas" if visible == "personas" else ""
    nuevos: list[dict] = []
    if personas is not None:
        ids = []
        for p in personas:
            try:
                ids.append(int(p.get("id") if isinstance(p, dict) else p))
            except (TypeError, ValueError):
                continue
        validos = {k: v["nombre"] for k, v in (await _personas_escuela(org_id, db, ids)).items()}
        lista = limpiar_compartido(personas, validos, antes, {"id": getattr(autor, "id", 0), "nombre": nombre_de(autor)}, _ahora())
        previos = {int(c["id"]) for c in antes}
        nuevos = [c for c in lista if c["id"] not in previos and c["id"] != getattr(autor, "id", 0)]
        t.compartido = json.dumps(lista, ensure_ascii=False)
    t.updated_at = _ahora()
    db.add(t)
    await db.commit()
    for c in nuevos if AVISAR_ASIGNACIONES else []:
        _avisar_movil(
            c["id"],
            f"Te han compartido el tablero «{t.titulo}»",
            f"{nombre_de(autor)} · " + ("puedes editarlo" if c.get("editar", True) else "para ver y comentar"),
            f"/tableros?t={t.id}",
            f"tablero-compartido:{t.id}:{c['id']}:{c['at']}",
        )
    return await ver_compartido(org_id, tablero_id, db)


async def menciones_validas(org_id: int, t: ProdTablero, pedidas: Optional[Iterable[Any]], autor_id: int, db: AsyncSession) -> list[int]:
    """Solo las personas que de verdad ven el tablero (y nunca uno mismo)."""
    ids: list[int] = []
    for x in pedidas or []:
        try:
            i = int(x)
        except (TypeError, ValueError):
            continue
        if i != autor_id and i not in ids:
            ids.append(i)
    if not ids:
        return []
    info = await _personas_escuela(org_id, db, ids[:30])
    return [i for i in ids if i in info and acceso_de(t, i, info[i]["equipo"], info[i]["admin"])]


def avisar_mencion(ids: list[int], comentario: dict, tarjeta: ProdTarjeta, tablero: ProdTablero) -> None:
    texto = " ".join(str(comentario.get("texto") or "").split())
    for uid in ids:
        _avisar_movil(
            uid,
            f"{comentario.get('autor') or 'Alguien'} te ha mencionado",
            f"«{tarjeta.titulo}»: " + ((texto[:110] + "…") if len(texto) > 110 else texto),
            f"/tableros?t={tablero.id}&tarjeta={tarjeta.id}",
            f"tablero-mencion:{comentario['id']}:{uid}",
        )


def _avisar_movil(user_id: int, titulo: str, texto: str, url: str, clave: str) -> None:
    try:
        from src.services.avisos_movil.avisos_movil import avisar_usuario_sin_esperar

        avisar_usuario_sin_esperar(int(user_id), "tablero", titulo, texto, url, clave)
    except Exception:  # noqa: BLE001 — el aviso al móvil nunca rompe el comentario
        pass


async def avisos(org_id: int, user_id: int, tableros: dict[int, ProdTablero], db: AsyncSession, hoy: date) -> list[dict]:
    """Para la campana: menciones y tableros compartidos de los tableros que ve."""
    if not tableros:
        return []
    corte = (hoy - timedelta(days=DIAS_AVISO)).isoformat()
    filas = (
        await db.execute(
            select(ProdComentario).where(ProdComentario.org_id == org_id, ProdComentario.created_at >= corte)
        )
    ).scalars().all()
    con_mencion = [c for c in filas if str(user_id) in (c.menciones or "")]
    tarjetas = {}
    if con_mencion:
        ids = list({c.tarjeta_id for c in con_mencion})
        tarjetas = {x.id: x for x in (await db.execute(select(ProdTarjeta).where(ProdTarjeta.id.in_(ids)))).scalars().all()}  # type: ignore[attr-defined]
    lista = []
    for c in con_mencion:
        x = tarjetas.get(c.tarjeta_id)
        if x is None or x.tablero_id not in tableros:
            continue
        lista.append(
            {
                "id": c.id, "tablero_id": x.tablero_id, "tarjeta_id": x.id, "tarjeta": x.titulo, "autor": c.autor,
                "user_id": c.user_id, "texto": c.texto, "menciones": _lista(c.menciones), "created_at": c.created_at,
            }
        )
    comp = {tid: (t.titulo, compartidos(t)) for tid, t in tableros.items() if compartidos(t)} if AVISAR_ASIGNACIONES else {}
    return avisos_de(lista, comp, user_id, hoy)
