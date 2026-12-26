"""
El reto de la semana (23/12/2026, EN PRUEBAS).

Pedido del usuario: las clases de conversación desaparecen y, en su lugar, los
profes nativos corrigen la voz de cada alumno. «Una tarea muy buena a la
semana, para que la completen con ganas, usando notas de voz… que el profe
tenga claro lo que tiene que hacer, que el alumno la encuentre fácil en la app,
tenga notificaciones, se sienta cercano estilo chat cuando le corrija el profe
y sepa lo que se espera de él cada semana, valorando su progreso y corrigiendo
la pronunciación».

Cómo funciona:
- Un banco de 15 retos (`banco.py`), cada uno una situación real. Cada semana
  (su lunes) tiene UN reto para todos, así la Masterclass y el Spreek Club van
  del mismo tema. Como entra gente cada semana con otro nivel, cada reto tiene
  dos versiones, `facil` y `completa`, y la elige el alumno.
- El alumno graba (en una conversación, una respuesta por turno), entrega y le
  sale un chat con su profe. Mientras no esté corregido lo puede cambiar.
- El profe hace siempre lo mismo: escuchar, puntuar los 4 criterios (los de la
  rúbrica de las tareas, `services/tareas/rubrica.py`), marcar 2 o 3 palabras
  para repetir (puede grabarlas él) y dejar una nota de voz de un minuto.
- Las repeticiones de pronunciación NO se suben: el alumno se graba y se
  compara en su móvil.
- Corrige un PROFE. El monitor practica el tema en el Spreek Club y escribe a
  quien no ha entregado (pestaña «Quién falta»): no puntúa.

Quién lo ve (`acceso`): org_config `reto_semanal` = {"abierto": bool}. Sin
abrir (de serie), solo los administradores y la lista de pruebas de Novedades;
no hay botón para abrirlo todavía, a propósito. Abierto: los alumnos lo hacen y
el equipo de clases corrige.

Va aparte de la tarea semanal de siempre (`tarea_semana` / `tarea_entrega`):
no la toca ni la sustituye. Los puntos del sorteo tampoco lo cuentan aún.

Las grabaciones son privadas (`content/privado/tareas/<org>/`): solo las oyen
su dueño y el equipo. Al borrar una cuenta se borran (`archivos_de`).
"""

from __future__ import annotations

import json
import logging
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Iterable, Optional
from zoneinfo import ZoneInfo

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.opdracht import Opdracht, OpdrachtEntrega, OpdrachtMensaje, OpdrachtSemana
from src.services.opdracht.banco import BANCO
from src.services.tareas import rubrica as R
from src.services.tareas.tareas import MIME, TareaError, _borrar, _guardar_audio, ruta_segura

logger = logging.getLogger(__name__)

CLAVE = "reto_semanal"
NIVELES = ("facil", "completa")
TIPOS = ("conversacion", "solo", "escrito")
MAX_PALABRAS = 5
MAX_TEXTO = 4000
# Después de su domingo, aún se puede entregar esta cantidad de días.
DIAS_DE_MAS = 7
ZONA = ZoneInfo("Europe/Amsterdam")


class RetoError(TareaError):
    pass


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat()


# ── Lo puro (con test) ───────────────────────────────────────────────────────


def lunes_de(valor: Any) -> str:
    """El lunes de esa fecha (AAAA-MM-DD), o ""."""
    try:
        d = date.fromisoformat(str(valor or "")[:10])
    except ValueError:
        return ""
    return (d - timedelta(days=d.weekday())).isoformat()


def hoy_nl(ahora: Optional[datetime] = None) -> str:
    return (ahora or datetime.now(timezone.utc)).astimezone(ZONA).date().isoformat()


def domingo_de(lunes: str) -> str:
    return (date.fromisoformat(lunes) + timedelta(days=6)).isoformat()


def se_puede_entregar(lunes: str, hoy: str) -> bool:
    """Desde su lunes hasta una semana después de su domingo."""
    ultimo = (date.fromisoformat(lunes) + timedelta(days=6 + DIAS_DE_MAS)).isoformat()
    return lunes <= hoy <= ultimo


def _json(texto: Any, vacio: Any) -> Any:
    try:
        v = json.loads(texto or "")
    except (TypeError, ValueError):
        return vacio
    return v if isinstance(v, type(vacio)) else vacio


def _linea(v: Any, tope: int = 300) -> str:
    return str(v or "").strip()[:tope]


def limpiar_datos(d: Any) -> dict:
    """Los datos de un reto, limpios. Lanza RetoError si no se puede hacer."""
    d = d if isinstance(d, dict) else {}
    tipo = d.get("tipo") if d.get("tipo") in TIPOS else "solo"
    turnos = [
        {
            "nl": _linea(t.get("nl")), "es": _linea(t.get("es")), "pide": _linea(t.get("pide")), "ejemplo": _linea(t.get("ejemplo")),
            "facil": t.get("facil") is not False, "nl_facil": _linea(t.get("nl_facil")), "es_facil": _linea(t.get("es_facil")),
        }
        for t in (d.get("turnos") or [])[:12]
        if isinstance(t, dict) and _linea(t.get("nl")) and _linea(t.get("pide"))
    ]
    puntos = [
        {"texto": _linea(p.get("texto"), 200), "facil": p.get("facil") is not False}
        for p in (d.get("puntos") or [])[:12]
        if isinstance(p, dict) and _linea(p.get("texto"))
    ]
    frases = [
        {"nl": _linea(f.get("nl"), 200), "es": _linea(f.get("es"), 200)}
        for f in (d.get("frases") or [])[:12]
        if isinstance(f, dict) and _linea(f.get("nl"))
    ]
    est = []
    for x in d.get("estandares") or []:
        if isinstance(x, int) and x in R.NUMEROS and x not in est:
            est.append(x)
    dur = d.get("duracion") if isinstance(d.get("duracion"), dict) else {}
    try:
        modulo = max(0, min(int(d.get("modulo") or 0), 20))
    except (TypeError, ValueError):
        modulo = 0
    limpio = {
        "titulo": _linea(d.get("titulo"), 120), "nl": _linea(d.get("nl"), 80), "modulo": modulo, "tipo": tipo,
        "quien": _linea(d.get("quien"), 60), "situacion": _linea(d.get("situacion"), 800),
        "turnos": turnos if tipo == "conversacion" else [], "puntos": [] if tipo == "conversacion" else puntos,
        "frases": frases, "ejemplo": _linea(d.get("ejemplo"), 1500),
        "duracion": {n: _linea(dur.get(n), 60) for n in NIVELES}, "estandares": sorted(est),
        "datos_inventados": d.get("datos_inventados") is True,
    }
    if not limpio["titulo"] or not limpio["situacion"]:
        raise RetoError("El reto necesita un título y una situación")
    pasos = limpio["turnos"] or limpio["puntos"]
    if not any(p["facil"] for p in pasos):
        raise RetoError("Tiene que haber al menos una cosa que decir en la versión fácil")
    return limpio


def turnos_de(datos: dict, nivel: str) -> list[int]:
    """Qué grabaciones pide un reto: los turnos de su versión, o una sola."""
    if datos.get("tipo") != "conversacion":
        return [0]
    return [i for i, t in enumerate(datos.get("turnos") or []) if nivel == "completa" or t.get("facil")]


def orden_para_rellenar(claves: list[int], ultimas: list[int], cuantas: int) -> list[int]:
    """Los siguientes `cuantas` retos: seguido del último programado, y al
    acabar el banco vuelve a empezar."""
    if not claves or cuantas <= 0:
        return []
    i = (claves.index(ultimas[-1]) + 1) if ultimas and ultimas[-1] in claves else 0
    return [claves[(i + k) % len(claves)] for k in range(cuantas)]


def progreso_de(filas: Iterable[dict]) -> list[dict]:
    """La nota de cada reto corregido, del más antiguo al más nuevo, con lo que
    ha cambiado cada criterio desde el anterior."""
    salida: list[dict] = []
    for f in sorted((x for x in filas if (x.get("puntos") or {}).get("total") is not None), key=lambda x: x["lunes"]):
        p = f["puntos"]
        antes = salida[-1]["puntos"] if salida else None
        cambios = {c: p.get(c, 0) - antes.get(c, 0) for c in R.IDS_CRITERIOS} if antes else {}
        salida.append(
            {"semana_id": f["semana_id"], "lunes": f["lunes"], "titulo": f["titulo"], "nivel": f["nivel"], "puntos": p, "cambios": cambios}
        )
    return salida


def leer_abierto(cfg: Any) -> bool:
    d = cfg.get(CLAVE) if isinstance(cfg, dict) else None
    return isinstance(d, dict) and d.get("abierto") is True


def avisa_del_reto(ahora: datetime) -> str:
    """Qué aviso toca ahora: «nuevo» (lunes de 9 a 12), «ultimo» (domingo de 11
    a 14) o nada."""
    d = ahora.astimezone(ZONA)
    if d.weekday() == 0 and 9 <= d.hour < 12:
        return "nuevo"
    if d.weekday() == 6 and 11 <= d.hour < 14:
        return "ultimo"
    return ""


# ── Quién puede ──────────────────────────────────────────────────────────────


async def abierto(org_id: int, db: AsyncSession) -> bool:
    from src.db.organization_config import OrganizationConfig

    fila = (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))).scalars().first()
    return leer_abierto(getattr(fila, "config", None) if fila else None)


async def acceso(user_id: int, org_id: int, db: AsyncSession) -> dict:
    """{alumno, equipo, corrige, admin}: qué puede hacer esta persona aquí."""
    nada = {"alumno": False, "equipo": False, "corrige": False, "admin": False, "abierto": False}
    if not user_id:
        return nada
    from src.db.user_organizations import UserOrganization
    from src.security.rbac.constants import STAFF_ROLE_IDS, STUDENT_ROLE_ID
    from src.services.novedades.novedades import en_pruebas, es_admin

    esta = await abierto(org_id, db)
    if await es_admin(user_id, org_id, db):
        return {"alumno": True, "equipo": True, "corrige": True, "admin": True, "abierto": esta}
    rol = (
        await db.execute(select(UserOrganization.role_id).where(UserOrganization.user_id == user_id, UserOrganization.org_id == org_id))
    ).scalars().first()
    if rol is None:
        return nada
    prueba = await en_pruebas(user_id, org_id, db)
    if not esta and not prueba:
        return nada
    from src.services.equipo.auditores import es_auditor
    from src.services.equipo.monitores import es_monitor

    if rol in STAFF_ROLE_IDS:
        monitor = await es_monitor(user_id, org_id, db)
        return {"alumno": prueba, "equipo": True, "corrige": not monitor, "admin": False, "abierto": esta}
    if rol != STUDENT_ROLE_ID or await es_auditor(user_id, org_id, db):
        return {**nada, "alumno": prueba, "abierto": esta}
    # Con el acceso cerrado o en pausa por impago no hay reto: lo corrige una
    # persona. (La pausa de la formación no lo quita: sigue con el autoestudio.)
    from src.db.users import User
    from src.services.payments.pausa import pausa_de

    u = (await db.execute(select(User).where(User.id == user_id))).scalars().first()
    if u is not None and await pausa_de(u, db):
        return {**nada, "abierto": esta}
    return {**nada, "alumno": True, "abierto": esta}


async def _alumnos(org_id: int, db: AsyncSession) -> list[dict]:
    """Quién tiene que hacer el reto: abierto, los alumnos de verdad; en
    pruebas, la lista de pruebas y quien lo haya hecho ya."""
    from src.db.user_organizations import UserOrganization
    from src.db.users import User

    q = select(User).join(UserOrganization, UserOrganization.user_id == User.id).where(UserOrganization.org_id == org_id)
    if await abierto(org_id, db):
        from src.security.rbac.constants import STUDENT_ROLE_ID
        from src.services.equipo.auditores import ids_auditores
        from src.services.tareas.tareas import _excluidos

        fuera = await _excluidos(org_id, db) | set(await ids_auditores(org_id, db))
        filas = [u for u in (await db.execute(q.where(UserOrganization.role_id == STUDENT_ROLE_ID))).scalars().all() if u.id not in fuera]
    else:
        from src.services.novedades.novedades import ajuste

        ids = set((await ajuste(org_id, db))["pruebas"])
        ids |= set((await db.execute(select(OpdrachtEntrega.user_id).where(OpdrachtEntrega.org_id == org_id).distinct())).scalars().all())
        filas = list((await db.execute(q.where(User.id.in_(ids)))).scalars().all()) if ids else []  # type: ignore
    return sorted(({"user_id": int(u.id), "nombre": _nombre(u)} for u in filas), key=lambda x: x["nombre"].lower())


def _nombre(u: Any) -> str:
    return " ".join(x for x in [getattr(u, "first_name", ""), getattr(u, "last_name", "")] if x).strip() or getattr(u, "username", "") or ""


# ── El banco y las semanas ───────────────────────────────────────────────────


async def sembrar(org_id: int, db: AsyncSession) -> None:
    """Copia el banco a la tabla (lo que falte). Lo ya copiado no se toca."""
    from sqlalchemy.exc import IntegrityError

    ya = set((await db.execute(select(Opdracht.clave).where(Opdracht.org_id == org_id))).scalars().all())
    nuevos = [
        Opdracht(org_id=org_id, clave=r["clave"], orden=i + 1, datos=json.dumps(limpiar_datos(r), ensure_ascii=False), updated_at=_ahora())
        for i, r in enumerate(BANCO)
        if r["clave"] not in ya
    ]
    if not nuevos:
        return
    db.add_all(nuevos)
    try:
        await db.commit()
    except IntegrityError:  # dos a la vez: ya lo ha hecho el otro
        await db.rollback()


def _reto_dict(o: Opdracht) -> dict:
    return {
        "id": o.id, "orden": o.orden, "clave": o.clave, **limpiar_datos(_json(o.datos, {})),
        "revisado_por": o.revisado_por or "", "revisado_at": o.revisado_at or "",
    }


async def _semana(semana_id: int, org_id: int, db: AsyncSession) -> tuple[OpdrachtSemana, Opdracht]:
    fila = (
        await db.execute(
            select(OpdrachtSemana, Opdracht)
            .join(Opdracht, Opdracht.id == OpdrachtSemana.opdracht_id)
            .where(OpdrachtSemana.id == semana_id, OpdrachtSemana.org_id == org_id)
        )
    ).first()
    if not fila:
        raise RetoError("Ese reto ya no está", 404)
    return fila[0], fila[1]


async def _de_la_semana(org_id: int, lunes: str, db: AsyncSession) -> Optional[tuple[OpdrachtSemana, Opdracht]]:
    fila = (
        await db.execute(
            select(OpdrachtSemana, Opdracht)
            .join(Opdracht, Opdracht.id == OpdrachtSemana.opdracht_id)
            .where(OpdrachtSemana.org_id == org_id, OpdrachtSemana.lunes == lunes)
        )
    ).first()
    return (fila[0], fila[1]) if fila else None


async def programar(org_id: int, lunes: str, opdracht_id: Optional[int], db: AsyncSession) -> dict:
    """Pone (o quita) el reto de una semana. Con entregas, ya no se cambia."""
    dia = lunes_de(lunes)
    if not dia:
        raise RetoError("Esa fecha no vale")
    s = (await db.execute(select(OpdrachtSemana).where(OpdrachtSemana.org_id == org_id, OpdrachtSemana.lunes == dia))).scalars().first()
    if s is not None and s.opdracht_id != (opdracht_id or 0):
        hay = (await db.execute(select(OpdrachtEntrega.id).where(OpdrachtEntrega.semana_id == s.id).limit(1))).first()
        if hay:
            raise RetoError("Ya hay alumnos que han entregado el reto de esa semana: no se puede cambiar.", 409)
    if not opdracht_id:
        if s is not None:
            await db.delete(s)
            await db.commit()
        return {"ok": True}
    o = (await db.execute(select(Opdracht).where(Opdracht.id == opdracht_id, Opdracht.org_id == org_id))).scalars().first()
    if o is None:
        raise RetoError("Ese reto no está en el banco", 404)
    if s is None:
        s = OpdrachtSemana(org_id=org_id, lunes=dia)
    s.opdracht_id = int(o.id or 0)
    db.add(s)
    await db.commit()
    return {"ok": True}


async def rellenar(org_id: int, db: AsyncSession, semanas: int = 15, desde: str = "") -> dict:
    """Programa las semanas que vienen y no tienen reto, siguiendo el orden del
    banco desde el último que haya."""
    await sembrar(org_id, db)
    primero = lunes_de(desde) or lunes_de(hoy_nl())
    lunes = [(date.fromisoformat(primero) + timedelta(days=7 * i)).isoformat() for i in range(max(1, min(semanas, 52)))]
    puestas = {
        s.lunes: s.opdracht_id
        for s in (await db.execute(select(OpdrachtSemana).where(OpdrachtSemana.org_id == org_id))).scalars().all()
    }
    banco = [int(x) for x in (await db.execute(select(Opdracht.id).where(Opdracht.org_id == org_id).order_by(Opdracht.orden))).scalars().all()]
    ultima = [puestas[k] for k in sorted(puestas) if k < primero][-1:]
    n = 0
    for dia in lunes:
        if dia in puestas:
            ultima = [puestas[dia]]
            continue
        siguiente = orden_para_rellenar(banco, ultima, 1)
        if not siguiente:
            break
        db.add(OpdrachtSemana(org_id=org_id, lunes=dia, opdracht_id=siguiente[0]))
        ultima = siguiente
        n += 1
    await db.commit()
    return {"ok": True, "puestas": n}


async def guardar_reto(org_id: int, opdracht_id: int, db: AsyncSession, datos: Optional[dict] = None, revisado: Optional[bool] = None, autor: str = "") -> dict:
    o = (await db.execute(select(Opdracht).where(Opdracht.id == opdracht_id, Opdracht.org_id == org_id))).scalars().first()
    if o is None:
        raise RetoError("Ese reto no está en el banco", 404)
    if datos is not None:
        nuevo = json.dumps(limpiar_datos({**_json(o.datos, {}), **datos}), ensure_ascii=False)
        if nuevo != o.datos:
            o.datos = nuevo
            # Lo que se ha cambiado hay que volver a leerlo.
            o.revisado_por, o.revisado_at = "", ""
            o.updated_at = _ahora()
    if revisado is not None:
        o.revisado_por = (autor or "")[:120] if revisado else ""
        o.revisado_at = _ahora() if revisado else ""
    db.add(o)
    await db.commit()
    await db.refresh(o)
    return _reto_dict(o)


# ── Las entregas ─────────────────────────────────────────────────────────────


async def _la_entrega(semana_id: int, user_id: int, db: AsyncSession) -> Optional[OpdrachtEntrega]:
    return (
        await db.execute(select(OpdrachtEntrega).where(OpdrachtEntrega.semana_id == semana_id, OpdrachtEntrega.user_id == user_id))
    ).scalars().first()


async def entrega(entrega_id: int, db: AsyncSession) -> OpdrachtEntrega:
    e = (await db.execute(select(OpdrachtEntrega).where(OpdrachtEntrega.id == entrega_id))).scalars().first()
    if e is None:
        raise RetoError("Esa entrega ya no está", 404)
    return e


def clips_de(e: OpdrachtEntrega) -> list[dict]:
    return [c for c in _json(e.clips, []) if isinstance(c, dict) and c.get("audio")]


def palabras_de(e: OpdrachtEntrega) -> list[dict]:
    return [p for p in _json(e.palabras, []) if isinstance(p, dict) and p.get("nl")]


async def _mensajes(entrega_id: int, db: AsyncSession) -> list[OpdrachtMensaje]:
    return list(
        (await db.execute(select(OpdrachtMensaje).where(OpdrachtMensaje.entrega_id == entrega_id).order_by(OpdrachtMensaje.id))).scalars().all()
    )


async def entrega_dict(e: OpdrachtEntrega, org_id: int, db: AsyncSession, con_chat: bool = True) -> dict:
    d = {
        "id": e.id, "semana_id": e.semana_id, "user_id": e.user_id, "nivel": e.nivel, "texto": e.texto or "",
        "clips": [{"turno": int(c.get("turno") or 0), "seg": int(c.get("seg") or 0)} for c in clips_de(e)],
        "estado": e.estado, "entregada_at": e.entregada_at, "actualizada_at": e.actualizada_at,
        "corregida_at": e.corregida_at, "corregida_por": e.corregida_por or "",
        "puntos": R.leer_puntos(e.rubrica) if e.rubrica else {},
        "palabras": [{"nl": p["nl"], "tiene_audio": bool(p.get("audio")), "seg": int(p.get("seg") or 0), "hecha": bool(p.get("hecha"))} for p in palabras_de(e)],
    }
    if con_chat:
        from src.services.novedades.novedades import _caras

        ms = await _mensajes(int(e.id or 0), db)
        caras = await _caras(org_id, {m.autor_id for m in ms if m.lado == "equipo"} | ({e.corregida_por_id} if e.corregida_por_id else set()), db)
        d["profe_avatar"] = caras.get(e.corregida_por_id, "")
        d["chat"] = [
            {
                "id": m.id, "lado": m.lado, "tipo": m.tipo, "autor": m.autor or "", "avatar": caras.get(m.autor_id, "") if m.lado == "equipo" else "",
                "texto": m.texto or "", "tiene_audio": bool(m.audio), "seg": m.seg, "at": m.at,
            }
            for m in ms
        ]
    return d


async def entregar(
    s: OpdrachtSemana, o: Opdracht, user_id: int, nivel: str, texto: str, audios: dict[int, tuple[str, bytes, int]], quedan: list[int], db: AsyncSession,
) -> OpdrachtEntrega:
    """Entrega (o cambia) el reto. `audios` = {turno: (nombre, datos, seg)} lo
    grabado ahora; `quedan` = turnos de la entrega anterior que no se tocan."""
    datos = limpiar_datos(_json(o.datos, {}))
    if nivel not in NIVELES:
        nivel = "facil"
    if not se_puede_entregar(s.lunes, hoy_nl()):
        raise RetoError("El reto de esa semana ya está cerrado", 409)
    e = await _la_entrega(int(s.id or 0), user_id, db)
    if e is not None and e.estado == "corregida":
        raise RetoError("Tu profe ya lo ha corregido. Si quieres añadir algo, escríbeselo en el chat.", 409)
    pide = turnos_de(datos, nivel)
    antes = {int(c["turno"]): c for c in clips_de(e)} if e else {}
    texto = (texto or "").strip()[:MAX_TEXTO]
    if datos["tipo"] == "escrito" and not texto:
        raise RetoError("Escribe tu mensaje antes de entregarlo")
    faltan = [t for t in pide if t not in audios and not (t in quedan and t in antes)]
    if faltan:
        raise RetoError("Te falta grabar una respuesta" if len(faltan) == 1 else f"Te faltan {len(faltan)} respuestas por grabar")
    guardados: list[str] = []
    clips: list[dict] = []
    try:
        for t in pide:
            if t in audios:
                nombre, crudo, seg = audios[t]
                ruta = _guardar_audio(s.org_id, nombre, crudo)
                guardados.append(ruta)
                clips.append({"turno": t, "audio": ruta, "seg": max(0, min(int(seg or 0), 600))})
            else:
                clips.append(antes[t])
    except TareaError:
        for r in guardados:
            _borrar(r)
        raise
    ahora = _ahora()
    if e is None:
        e = OpdrachtEntrega(org_id=s.org_id, semana_id=int(s.id or 0), user_id=user_id, entregada_at=ahora)
    e.nivel, e.texto, e.estado, e.actualizada_at = nivel, texto, "entregada", ahora
    e.clips = json.dumps(clips, ensure_ascii=False)
    db.add(e)
    try:
        await db.commit()
    except Exception:
        await db.rollback()
        for r in guardados:
            _borrar(r)
        raise
    await db.refresh(e)
    usados = {c["audio"] for c in clips}
    for c in antes.values():
        if c["audio"] not in usados:
            _borrar(c["audio"])
    return e


async def corregir(
    e: OpdrachtEntrega, puntos: dict, palabras: list[dict], texto: str, audio: Optional[tuple[str, bytes]], seg: int, autor_id: int, autor: str, db: AsyncSession,
) -> OpdrachtEntrega:
    """`palabras` = [{nl, audio: (nombre, datos)|None, seg}]. Una sola
    corrección por entrega: lo de después va en el chat."""
    if e.estado == "corregida":
        raise RetoError("Ya está corregida. Lo que quieras añadir va en el chat.", 409)
    limpios = R.limpiar_puntos(puntos)
    if len(limpios) != len(R.IDS_CRITERIOS):
        raise RetoError("Falta puntuar algún criterio")
    texto = (texto or "").strip()[:MAX_TEXTO]
    if not audio and not texto:
        raise RetoError("Déjale una nota de voz o un comentario")
    s, o = await _semana(e.semana_id, e.org_id, db)
    datos = limpiar_datos(_json(o.datos, {}))
    guardados: list[str] = []
    try:
        ruta = _guardar_audio(e.org_id, audio[0], audio[1]) if audio else ""
        if ruta:
            guardados.append(ruta)
        lista = []
        for p in palabras[:MAX_PALABRAS]:
            nl = _linea(p.get("nl"), 120)
            if not nl:
                continue
            suya = _guardar_audio(e.org_id, *p["audio"]) if p.get("audio") else ""
            if suya:
                guardados.append(suya)
            lista.append({"nl": nl, "audio": suya, "seg": max(0, min(int(p.get("seg") or 0), 60)), "hecha": False})
        ahora = _ahora()
        e.rubrica = R.guardar_puntos(limpios, datos["estandares"], autor)
        e.palabras = json.dumps(lista, ensure_ascii=False)
        e.estado, e.corregida_at, e.corregida_por_id, e.corregida_por = "corregida", ahora, autor_id, (autor or "")[:120]
        e.vista_equipo = ahora
        db.add(e)
        db.add(
            OpdrachtMensaje(
                entrega_id=int(e.id or 0), autor_id=autor_id, autor=(autor or "")[:120], lado="equipo", tipo="correccion", texto=texto,
                audio=ruta, seg=max(0, min(int(seg or 0), 600)), at=ahora,
            )
        )
        await db.commit()
    except Exception:
        await db.rollback()
        for r in guardados:
            _borrar(r)
        raise
    await db.refresh(e)
    _avisar_al_alumno(e, autor, datos["titulo"], bool(ruta), f"reto-corregido:{e.id}", True)
    return e


def _avisar_al_alumno(e: OpdrachtEntrega, autor: str, titulo: str, voz: bool, clave: str, corregido: bool) -> None:
    """Al móvil, en blando. La campana se calcula (`avisos_alumno`)."""
    try:
        from src.services.avisos_movil.avisos_movil import avisar_usuario_sin_esperar

        quien = ((autor or "").strip().split(" ") or [""])[0] or "Tu profe"
        cab = f"{quien} te ha corregido el reto" if corregido else f"{quien} te ha escrito"
        cuerpo = f"«{titulo}»." + (" Tiene una nota de voz para ti." if voz else "")
        avisar_usuario_sin_esperar(e.user_id, "correccion", cab, cuerpo, f"/reto/{e.semana_id}", clave)
    except Exception:  # noqa: BLE001
        pass


async def escribir(e: OpdrachtEntrega, lado: str, autor_id: int, autor: str, texto: str, audio: Optional[tuple[str, bytes]], seg: int, db: AsyncSession) -> None:
    texto = (texto or "").strip()[:MAX_TEXTO]
    if not texto and not audio:
        raise RetoError("Escribe algo o graba una nota de voz")
    ruta = _guardar_audio(e.org_id, audio[0], audio[1]) if audio else ""
    ahora = _ahora()
    m = OpdrachtMensaje(
        entrega_id=int(e.id or 0), autor_id=autor_id, autor=(autor or "")[:120], lado=lado, texto=texto, audio=ruta,
        seg=max(0, min(int(seg or 0), 600)), at=ahora,
    )
    db.add(m)
    if lado == "equipo":
        e.vista_equipo = ahora
    else:
        e.vista_alumno = ahora
    db.add(e)
    await db.commit()
    await db.refresh(e)
    if lado == "equipo":
        _s, o = await _semana(e.semana_id, e.org_id, db)
        await db.refresh(m)
        _avisar_al_alumno(e, autor, _json(o.datos, {}).get("titulo") or "Tu reto", bool(ruta), f"reto-mensaje:{m.id}", False)


async def marcar_vista(e: OpdrachtEntrega, lado: str, db: AsyncSession) -> None:
    if lado == "equipo":
        e.vista_equipo = _ahora()
    else:
        e.vista_alumno = _ahora()
    db.add(e)
    await db.commit()


async def palabra_hecha(e: OpdrachtEntrega, n: int, db: AsyncSession) -> None:
    lista = palabras_de(e)
    if not 0 <= n < len(lista):
        raise RetoError("Esa palabra ya no está", 404)
    lista[n]["hecha"] = True
    e.palabras = json.dumps(lista, ensure_ascii=False)
    db.add(e)
    await db.commit()


async def audio_de(e: OpdrachtEntrega, donde: str, n: int, db: AsyncSession) -> Optional[tuple[Path, str]]:
    """clip (por su turno) · palabra (por su posición) · mensaje (por su id)."""
    relativa = ""
    if donde == "clip":
        relativa = next((c["audio"] for c in clips_de(e) if int(c.get("turno") or 0) == n), "")
    elif donde == "palabra":
        lista = palabras_de(e)
        relativa = lista[n].get("audio", "") if 0 <= n < len(lista) else ""
    elif donde == "mensaje":
        m = (await db.execute(select(OpdrachtMensaje).where(OpdrachtMensaje.id == n, OpdrachtMensaje.entrega_id == e.id))).scalars().first()
        relativa = m.audio if m else ""
    ruta = ruta_segura(relativa)
    if ruta is None or not ruta.is_file():
        return None
    return ruta, MIME.get(ruta.suffix.lower(), "application/octet-stream")


# ── Lo que ve el alumno ──────────────────────────────────────────────────────


def _sin_ver(e: OpdrachtEntrega, ms: Iterable[OpdrachtMensaje], lado: str) -> bool:
    """¿Hay algo del otro lado que este lado no ha visto?"""
    otro = "alumno" if lado == "equipo" else "equipo"
    visto = e.vista_equipo if lado == "equipo" else e.vista_alumno
    return any(m.lado == otro and m.at > (visto or "") for m in ms)


async def _chats(ids: list[int], db: AsyncSession) -> dict[int, list[OpdrachtMensaje]]:
    salida: dict[int, list[OpdrachtMensaje]] = {}
    if ids:
        for m in (await db.execute(select(OpdrachtMensaje).where(OpdrachtMensaje.entrega_id.in_(ids)).order_by(OpdrachtMensaje.id))).scalars().all():  # type: ignore
            salida.setdefault(m.entrega_id, []).append(m)
    return salida


async def mio(org_id: int, user_id: int, db: AsyncSession, ahora: Optional[datetime] = None) -> dict:
    """El reto de esta semana, los de antes y mi progreso."""
    hoy = hoy_nl(ahora)
    lunes = lunes_de(hoy)
    filas = (
        await db.execute(
            select(OpdrachtEntrega, OpdrachtSemana, Opdracht)
            .join(OpdrachtSemana, OpdrachtSemana.id == OpdrachtEntrega.semana_id)
            .join(Opdracht, Opdracht.id == OpdrachtSemana.opdracht_id)
            .where(OpdrachtEntrega.user_id == user_id, OpdrachtEntrega.org_id == org_id)
        )
    ).all()
    chats = await _chats([int(e.id) for e, _s, _o in filas], db)
    suyas = [
        {
            "semana_id": s.id, "lunes": s.lunes, "titulo": _json(o.datos, {}).get("titulo") or "", "nivel": e.nivel, "estado": e.estado,
            "corregida_por": e.corregida_por or "", "puntos": R.leer_puntos(e.rubrica) if e.rubrica else {}, "sin_ver": _sin_ver(e, chats.get(int(e.id), []), "alumno"),
        }
        for e, s, o in filas
    ]
    suyas.sort(key=lambda x: x["lunes"], reverse=True)
    actual = None
    toca = await _de_la_semana(org_id, lunes, db)
    if toca:
        s, o = toca
        d = limpiar_datos(_json(o.datos, {}))
        ya = next((x for x in suyas if x["semana_id"] == s.id), None)
        actual = {
            "semana_id": s.id, "lunes": lunes, "hasta": domingo_de(lunes), "titulo": d["titulo"], "situacion": d["situacion"], "tipo": d["tipo"],
            "duracion": d["duracion"], "estado": ya["estado"] if ya else "sin-empezar", "sin_ver": bool(ya and ya["sin_ver"]),
            "corregida_por": ya["corregida_por"] if ya else "", "puntos": ya["puntos"] if ya else {},
        }
    return {
        "hoy": hoy, "actual": actual, "anteriores": [x for x in suyas if not actual or x["semana_id"] != actual["semana_id"]],
        "progreso": progreso_de(suyas), "criterios": [{"id": c["id"], "nombre": c["nombre"]} for c in R.CRITERIOS], "niveles": R.NIVELES,
        "seguidas": seguidas([x["lunes"] for x in suyas], lunes),
    }


def seguidas(lunes_hechos: Iterable[str], este: str) -> int:
    """Semanas seguidas entregando. La de esta semana no rompe la racha si aún
    no la ha entregado."""
    hechos = set(lunes_hechos)
    d = date.fromisoformat(este)
    if este not in hechos:
        d -= timedelta(days=7)
    n = 0
    while d.isoformat() in hechos:
        n += 1
        d -= timedelta(days=7)
    return n


async def detalle(org_id: int, semana_id: int, user_id: int, equipo: bool, db: AsyncSession) -> dict:
    s, o = await _semana(semana_id, org_id, db)
    hoy = hoy_nl()
    if s.lunes > hoy and not equipo:
        raise RetoError("Este reto aún no se ha abierto", 403)
    e = await _la_entrega(semana_id, user_id, db)
    return {
        "semana_id": s.id, "lunes": s.lunes, "hasta": domingo_de(s.lunes), "se_puede": se_puede_entregar(s.lunes, hoy),
        "reto": _reto_dict(o), "entrega": await entrega_dict(e, org_id, db) if e else None,
        "criterios": R.CRITERIOS, "niveles": R.NIVELES, "estandares": R.ESTANDARES,
    }


# ── Lo que ve el equipo ──────────────────────────────────────────────────────


async def pendientes(org_id: int, db: AsyncSession) -> list[dict]:
    """Lo que espera al profe: sin corregir (lo más antiguo primero) y las
    corregidas en las que el alumno ha contestado."""
    from src.db.users import User

    filas = (
        await db.execute(
            select(OpdrachtEntrega, OpdrachtSemana, Opdracht, User)
            .join(OpdrachtSemana, OpdrachtSemana.id == OpdrachtEntrega.semana_id)
            .join(Opdracht, Opdracht.id == OpdrachtSemana.opdracht_id)
            .join(User, User.id == OpdrachtEntrega.user_id)
            .where(OpdrachtEntrega.org_id == org_id)
        )
    ).all()
    chats = await _chats([int(e.id) for e, *_ in filas], db)
    salida = []
    for e, s, o, u in filas:
        contesto = e.estado == "corregida" and _sin_ver(e, chats.get(int(e.id), []), "equipo")
        if e.estado != "entregada" and not contesto:
            continue
        ultimo = max([m.at for m in chats.get(int(e.id), []) if m.lado == "alumno"] or [e.actualizada_at])
        salida.append(
            {
                "entrega_id": e.id, "semana_id": s.id, "lunes": s.lunes, "titulo": _json(o.datos, {}).get("titulo") or "", "user_id": u.id, "nombre": _nombre(u),
                "nivel": e.nivel, "que": "contesta" if contesto else "corregir", "at": ultimo if contesto else e.actualizada_at,
                "segundos": sum(int(c.get("seg") or 0) for c in clips_de(e)),
            }
        )
    return sorted(salida, key=lambda x: (0 if x["que"] == "corregir" else 1, x["at"]))


async def para_corregir(e: OpdrachtEntrega, db: AsyncSession) -> dict:
    """Una entrega entera, con su reto y las notas de sus retos anteriores."""
    from src.db.users import User

    s, o = await _semana(e.semana_id, e.org_id, db)
    u = (await db.execute(select(User).where(User.id == e.user_id))).scalars().first()
    m = await mio(e.org_id, e.user_id, db)
    return {
        "semana_id": s.id, "lunes": s.lunes, "reto": _reto_dict(o), "entrega": await entrega_dict(e, e.org_id, db), "nombre": _nombre(u) if u else "",
        "antes": [p for p in m["progreso"] if p["lunes"] < s.lunes][-3:], "criterios": R.CRITERIOS, "niveles": R.NIVELES,
    }


async def panel_equipo(org_id: int, db: AsyncSession, puede: dict) -> dict:
    await sembrar(org_id, db)
    lunes = lunes_de(hoy_nl())
    desde = (date.fromisoformat(lunes) - timedelta(days=7 * 4)).isoformat()
    semanas = (
        await db.execute(
            select(OpdrachtSemana, Opdracht)
            .join(Opdracht, Opdracht.id == OpdrachtSemana.opdracht_id)
            .where(OpdrachtSemana.org_id == org_id, OpdrachtSemana.lunes >= desde)
            .order_by(OpdrachtSemana.lunes)
        )
    ).all()
    alumnos = await _alumnos(org_id, db)
    ids = {a["user_id"] for a in alumnos}
    entregas: dict[int, dict[int, str]] = {}
    pasadas = [int(s.id) for s, _o in semanas if s.lunes <= lunes]
    if pasadas:
        for sid, uid, estado in (
            await db.execute(select(OpdrachtEntrega.semana_id, OpdrachtEntrega.user_id, OpdrachtEntrega.estado).where(OpdrachtEntrega.semana_id.in_(pasadas)))  # type: ignore
        ).all():
            if uid in ids:
                entregas.setdefault(int(sid), {})[int(uid)] = estado
    banco = (await db.execute(select(Opdracht).where(Opdracht.org_id == org_id).order_by(Opdracht.orden))).scalars().all()
    return {
        "puede": puede, "lunes": lunes, "pendientes": await pendientes(org_id, db) if puede["corrige"] else [],
        "semanas": [
            {"id": s.id, "lunes": s.lunes, "opdracht_id": o.id, "titulo": _json(o.datos, {}).get("titulo") or "", "entregadas": len(entregas.get(int(s.id), {}))}
            for s, o in semanas
        ],
        "alumnos": [
            {**a, "semanas": {str(sid): entregas.get(sid, {}).get(a["user_id"], "") for sid in pasadas}} for a in alumnos
        ],
        "banco": [_reto_dict(o) for o in banco],
    }


# ── Avisos ───────────────────────────────────────────────────────────────────


async def avisos_alumno(user_id: int, org_id: int, db: AsyncSession) -> list[dict]:
    """La campana: el reto de esta semana sin entregar, y lo del profe sin ver."""
    if not (await acceso(user_id, org_id, db))["alumno"]:
        return []
    m = await mio(org_id, user_id, db)
    out = []
    a = m["actual"]
    if a and a["estado"] == "sin-empezar":
        out.append(
            {
                "id": f"reto:{a['semana_id']}", "kind": "reto", "title": f"Tu reto de la semana: {a['titulo']}", "excerpt": "Grábalo cuando te venga bien, hasta el domingo.",
                "url": f"/reto/{a['semana_id']}", "date": a["lunes"] + "T07:00:00+00:00",
            }
        )
    filas = (await db.execute(select(OpdrachtEntrega).where(OpdrachtEntrega.user_id == user_id, OpdrachtEntrega.org_id == org_id))).scalars().all()
    chats = await _chats([int(e.id) for e in filas], db)
    titulos = {x["semana_id"]: x["titulo"] for x in [*m["anteriores"], *([a] if a else [])]}
    for e in filas:
        nuevos = [x for x in chats.get(int(e.id), []) if x.lado == "equipo" and x.at > (e.vista_alumno or "")]
        if not nuevos:
            continue
        ult = nuevos[-1]
        quien = (ult.autor or "Tu profe").split(" ")[0]
        corr = any(x.tipo == "correccion" for x in nuevos)
        out.append(
            {
                "id": f"reto-chat:{e.id}:{ult.id}", "kind": "reto-chat", "title": f"{quien} te ha corregido el reto" if corr else f"{quien} te ha escrito",
                "excerpt": f"«{titulos.get(e.semana_id, 'Tu reto')}»" + (" · tiene una nota de voz para ti" if any(x.audio for x in nuevos) else ""),
                "url": f"/reto/{e.semana_id}", "date": ult.at,
            }
        )
    return out


async def avisos_equipo(user_id: int, org_id: int, db: AsyncSession) -> list[dict]:
    p = await acceso(user_id, org_id, db)
    if not p["corrige"]:
        return []
    lista = await pendientes(org_id, db)
    if not lista:
        return []
    n = len(lista)
    ultima = max(x["at"] for x in lista)
    return [
        {
            "id": f"retos-corregir:{org_id}:{ultima}", "kind": "corregir", "title": "1 reto te espera" if n == 1 else f"{n} retos te esperan",
            "excerpt": ", ".join(x["nombre"].split(" ")[0] for x in lista[:4]) + ("…" if n > 4 else ""), "url": "/equipo/retos", "date": ultima,
        }
    ]


async def recordar(org_id: int, db: AsyncSession, ahora: Optional[datetime] = None) -> int:
    """Al móvil: el lunes por la mañana, el reto nuevo; el domingo, solo a
    quien no lo ha entregado. Una vez cada uno (lo asegura la clave)."""
    from src.services.avisos_movil.avisos_movil import avisar_usuario

    ahora = ahora or datetime.now(timezone.utc)
    que = avisa_del_reto(ahora)
    if not que:
        return 0
    toca = await _de_la_semana(org_id, lunes_de(hoy_nl(ahora)), db)
    if not toca:
        return 0
    s, o = toca
    sid, titulo = int(s.id or 0), _json(o.datos, {}).get("titulo") or "Tu reto"
    hechas = set((await db.execute(select(OpdrachtEntrega.user_id).where(OpdrachtEntrega.semana_id == sid))).scalars().all())
    n = 0
    for a in await _alumnos(org_id, db):
        if a["user_id"] in hechas:
            continue
        if que == "nuevo":
            cab, cuerpo = "Tu reto de la semana", f"{titulo}. Grábalo cuando te venga bien."
        else:
            cab, cuerpo = "Hoy acaba tu reto", f"{titulo}. En unos minutos lo tienes, y tu profe te contesta con una nota de voz."
        r = await avisar_usuario(a["user_id"], "reto", cab, cuerpo, f"/reto/{sid}", f"reto-{que}:{sid}", db, ahora)
        n += 1 if r.get("enviados") else 0
    return n


# ── Al borrar una cuenta ─────────────────────────────────────────────────────


async def archivos_de(user_id: int, db: AsyncSession) -> list[str]:
    """Las grabaciones de una persona y de sus chats, para borrarlas con su
    cuenta (las filas las quita `borrar_datos`)."""
    rutas: list[str] = []
    es = (await db.execute(select(OpdrachtEntrega).where(OpdrachtEntrega.user_id == user_id))).scalars().all()
    for e in es:
        rutas += [c["audio"] for c in clips_de(e)] + [p["audio"] for p in palabras_de(e) if p.get("audio")]
    for ms in (await _chats([int(e.id) for e in es], db)).values():
        rutas += [m.audio for m in ms if m.audio]
    return rutas
