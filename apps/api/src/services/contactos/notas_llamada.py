"""
Las notas del equipo de ventas en cada llamada grabada (13/12/2026).

Usuario: "que entre ellos, en cada grabación, puedan dejar notas, pero no
notas sueltas, sino con preguntas ya estándar: ¿por qué no se cerró?, alguna
objeción… que sea responder preguntas más que dejar notas abiertas, con la
fecha, cada uno donde quiera, en su llamada o en la del otro… que se puedan
aportar valor".

- Cada nota es de UNA persona y de UNA llamada (`cita_id`, el de
  `llamada_archivo`). Varias por llamada, de quien sea (closers y
  administradores: la misma puerta de Grabaciones).
- Las preguntas viven aquí (`PREGUNTAS`) y la pantalla las pinta: una de
  elegir (las objeciones) y las demás de escribir. Todas opcionales; una nota
  sin nada no se guarda.
- La cambia o la borra quien la escribió o un administrador.
- Campana: a quien lleva la llamada y a quien ya había escrito en ella,
  cuando OTRO deja una nota (14 días). `avisos`.
- Arriba de la página, las objeciones que más se repiten (`resumen`).
"""

from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.archivo_llamadas import LlamadaArchivo, LlamadaNota

OBJECIONES = [
    {"id": "precio", "nombre": "El precio"},
    {"id": "tiempo", "nombre": "No tiene tiempo"},
    {"id": "consultar", "nombre": "Lo tiene que hablar con alguien"},
    {"id": "pensar", "nombre": "Lo quiere pensar"},
    {"id": "confianza", "nombre": "Dudas del método o de nosotros"},
    {"id": "nivel", "nombre": "Miedo o cree que no puede"},
    {"id": "horario", "nombre": "Los horarios de las clases"},
    {"id": "momento", "nombre": "No es buen momento"},
    {"id": "otra", "nombre": "Otra"},
    {"id": "ninguna", "nombre": "Ninguna"},
]

PREGUNTAS = [
    {"id": "objeciones", "tipo": "elegir", "titulo": "¿Qué objeciones salieron?"},
    {"id": "por_que", "tipo": "texto", "titulo": "¿Por qué no se cerró? (o qué hizo que cerrara)"},
    {"id": "respuesta", "tipo": "texto", "titulo": "¿Cómo se respondió a la objeción? ¿Funcionó?"},
    {"id": "bien", "tipo": "texto", "titulo": "Lo que salió bien"},
    {"id": "mejorar", "tipo": "texto", "titulo": "Lo que harías distinto la próxima vez"},
    {"id": "minuto", "tipo": "corto", "titulo": "Un momento para escuchar (minuto)"},
]

_IDS_OBJ = {o["id"] for o in OBJECIONES}
_TOPE = {"texto": 2000, "corto": 60}
DIAS_AVISO = 14


class NotaError(Exception):
    def __init__(self, mensaje: str, status: int = 400):
        super().__init__(mensaje)
        self.mensaje = mensaje
        self.status = status


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat()


def limpiar(respuestas: object, texto: object) -> tuple[dict, str]:
    """Pura: solo las preguntas conocidas, con su tope; las objeciones, ids
    válidos sin repetir («ninguna» sola)."""
    r = respuestas if isinstance(respuestas, dict) else {}
    out: dict = {}
    for p in PREGUNTAS:
        v = r.get(p["id"])
        if p["tipo"] == "elegir":
            lista = v if isinstance(v, list) else []
            ids = []
            for x in lista:
                x = str(x)
                if x in _IDS_OBJ and x not in ids:
                    ids.append(x)
            if "ninguna" in ids and len(ids) > 1:
                ids = [i for i in ids if i != "ninguna"]
            if ids:
                out[p["id"]] = ids
        else:
            s = str(v or "").strip()[: _TOPE[p["tipo"]]]
            if s:
                out[p["id"]] = s
    return out, str(texto or "").strip()[:4000]


def leer_respuestas(n: LlamadaNota) -> dict:
    try:
        d = json.loads(n.respuestas or "{}")
        return d if isinstance(d, dict) else {}
    except Exception:  # noqa: BLE001
        return {}


def salida(n: LlamadaNota) -> dict:
    return {
        "id": n.id,
        "cita_id": n.cita_id,
        "autor_id": n.autor_id,
        "autor": n.autor,
        "respuestas": leer_respuestas(n),
        "texto": n.texto,
        "created_at": n.created_at,
        "updated_at": n.updated_at,
    }


def resumen(notas: list[dict]) -> list[dict]:
    """Pura: cuántas LLAMADAS tienen cada objeción (aunque la apunten dos
    personas, cuenta una), de más a menos, sin «ninguna»."""
    por_llamada: dict[str, set[str]] = {}
    for n in notas:
        for o in (n.get("respuestas") or {}).get("objeciones") or []:
            if o != "ninguna":
                por_llamada.setdefault(o, set()).add(n.get("cita_id") or "")
    nombres = {o["id"]: o["nombre"] for o in OBJECIONES}
    out = [{"id": k, "nombre": nombres.get(k, k), "llamadas": len(v)} for k, v in por_llamada.items()]
    out.sort(key=lambda x: (-x["llamadas"], x["nombre"]))
    return out


async def todas(db_session: AsyncSession) -> dict[str, list[dict]]:
    filas = (await db_session.execute(select(LlamadaNota).order_by(LlamadaNota.created_at))).scalars().all()
    out: dict[str, list[dict]] = {}
    for n in filas:
        out.setdefault(n.cita_id, []).append(salida(n))
    return out


async def crear(cita_id: str, respuestas: object, texto: object, autor: str, autor_id: int, db_session: AsyncSession) -> dict:
    existe = (await db_session.execute(select(LlamadaArchivo.id).where(LlamadaArchivo.cita_id == cita_id))).first()
    if not existe:
        raise NotaError("Esa llamada no está en el archivo", 404)
    r, t = limpiar(respuestas, texto)
    if not r and not t:
        raise NotaError("Contesta alguna pregunta o escribe algo")
    ahora = _ahora()
    n = LlamadaNota(
        cita_id=cita_id,
        autor_id=int(autor_id or 0),
        autor=(autor or "")[:120],
        respuestas=json.dumps(r, ensure_ascii=False),
        texto=t,
        created_at=ahora,
        updated_at=ahora,
    )
    db_session.add(n)
    await db_session.commit()
    await db_session.refresh(n)
    return salida(n)


async def _la_nota(cita_id: str, nota_id: int, quien_id: int, admin: bool, db_session: AsyncSession) -> LlamadaNota:
    n = await db_session.get(LlamadaNota, nota_id)
    if n is None or n.cita_id != cita_id:
        raise NotaError("Esa nota ya no existe", 404)
    if not admin and n.autor_id != quien_id:
        raise NotaError("Solo quien la escribió (o un administrador) la puede cambiar", 403)
    return n


async def cambiar(cita_id: str, nota_id: int, respuestas: object, texto: object, quien_id: int, admin: bool, db_session: AsyncSession) -> dict:
    n = await _la_nota(cita_id, nota_id, quien_id, admin, db_session)
    r, t = limpiar(respuestas, texto)
    if not r and not t:
        raise NotaError("Contesta alguna pregunta o escribe algo")
    n.respuestas = json.dumps(r, ensure_ascii=False)
    n.texto = t
    n.updated_at = _ahora()
    db_session.add(n)
    await db_session.commit()
    return salida(n)


async def borrar(cita_id: str, nota_id: int, quien_id: int, admin: bool, db_session: AsyncSession) -> dict:
    n = await _la_nota(cita_id, nota_id, quien_id, admin, db_session)
    await db_session.delete(n)
    await db_session.commit()
    return {"ok": True}


def avisos_de(notas: list[LlamadaNota], llamadas: dict[str, LlamadaArchivo], user_id: int, desde: str) -> list[dict]:
    """Pura: las notas de OTROS en llamadas que lleva esta persona o en las
    que ya escribió, desde `desde`."""
    mias: set[str] = {c for c, f in llamadas.items() if f.closer_id == user_id}
    for n in notas:
        if n.autor_id == user_id:
            mias.add(n.cita_id)
    out = []
    for n in notas:
        if n.autor_id == user_id or n.cita_id not in mias or (n.created_at or "") < desde:
            continue
        f = llamadas.get(n.cita_id)
        persona = (f.nombre if f else "") or "una llamada"
        suya = bool(f and f.closer_id == user_id)
        r = leer_respuestas(n)
        extracto = n.texto or r.get("por_que") or r.get("mejorar") or r.get("bien") or r.get("respuesta") or ""
        out.append(
            {
                "id": f"llamada-nota:{n.id}",
                "kind": "llamada-nota",
                "title": f"{n.autor or 'Alguien'} ha dejado una nota en {'tu llamada con' if suya else 'la llamada con'} {persona}",
                "excerpt": str(extracto)[:140],
                "url": f"/dash/estadisticas?tab=grabaciones&cita={n.cita_id}",
                "date": n.created_at,
            }
        )
    return out


async def avisos(user_id: int, db_session: AsyncSession) -> list[dict]:
    desde = (datetime.now(timezone.utc) - timedelta(days=DIAS_AVISO)).isoformat()
    notas = (await db_session.execute(select(LlamadaNota).where(LlamadaNota.created_at >= desde))).scalars().all()
    if not notas:
        return []
    citas = {n.cita_id for n in notas}
    filas = (await db_session.execute(select(LlamadaArchivo).where(LlamadaArchivo.cita_id.in_(list(citas))))).scalars().all()
    llamadas = {f.cita_id: f for f in filas}
    # Las notas antiguas de esta persona también la apuntan al hilo.
    propias = (
        await db_session.execute(select(LlamadaNota.cita_id).where(LlamadaNota.autor_id == user_id, LlamadaNota.cita_id.in_(list(citas))))
    ).scalars().all()
    extra = [LlamadaNota(cita_id=c, autor_id=user_id, created_at="") for c in set(propias)]
    return avisos_de(list(notas) + extra, llamadas, user_id, desde)
