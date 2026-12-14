"""
Ayuda y soporte (14/12/2026).

Para la certificación de calidad (ARP): «canales de comunicación», «tiempos de
respuesta» y «seguimiento del soporte». La escuela ya tenía Consultas (dudas
de neerlandés, públicas) y Mensajes (charla con el equipo), pero lo técnico
(no puedo entrar, no carga un vídeo, una factura) iba por WhatsApp o por
correo y no quedaba en ningún sitio: ni cuándo se pidió, ni cuándo se
contestó, ni si se resolvió.

Esto es una SOLICITUD con estado, como el soporte de cualquier software:

- El alumno la abre en /soporte (tipo, asunto, qué pasa) y ve las suyas.
  La escuela apunta la página de la que venía y su navegador (para lo técnico).
- El equipo (administradores) la ve en Panel → Comunicación → Soporte,
  contesta ahí mismo y la marca resuelta.
- Estados: `abierta` (le toca al equipo), `respondida` (le toca al alumno),
  `resuelta`. Si el alumno contesta a una resuelta, vuelve a abrirse.
- Al resolverse, el alumno dice si le sirvió (👍/👎) y, si quiere, por qué.

**Tiempos de respuesta**: el compromiso es en HORAS LABORABLES (de serie 8 h,
de lunes a viernes de 9:00 a 18:00, hora de Países Bajos): una solicitud del
viernes a las 17:00 vence el lunes a las 16:00, no el sábado. Se cambia en el
panel (org_config `soporte` = {horas, desde, hasta}). Las cuentas, puras y con
test: `horas_habiles`, `vence`. El panel enseña lo que falta para el plazo de
cada una abierta, la mediana de la primera respuesta, el % dentro del plazo y
las valoraciones de los últimos 90 días: lo que pide ver un auditor.

**Avisos**: solicitud nueva → correo y móvil a los administradores. Respuesta
del equipo → correo, móvil (tipo `ayuda`) y campana al alumno. Sin Testers ni
nada raro: es una conversación de uno con el equipo.
"""

from __future__ import annotations

import json
import logging
import statistics
from datetime import datetime, timedelta, timezone
from typing import Any, Optional
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.soporte import SoporteSolicitud

logger = logging.getLogger(__name__)

NL = ZoneInfo("Europe/Amsterdam")
CLAVE = "soporte"

TIPOS: dict[str, str] = {
    "acceso": "No puedo entrar o algo no carga",
    "clases": "Clases en directo o grabaciones",
    "formacion": "Lecciones y ejercicios",
    "pago": "Pagos y facturas",
    "otro": "Otra cosa",
    # Las categorías de las consultas (14/12/2026): una consulta privada es
    # una solicitud con su categoría (services/consultas/hilo.py).
    "gramatica": "Gramática",
    "comunidad": "Comunidad",
    "recursos": "Recursos",
    "tecnico": "Problemas técnicos",
    "metodo": "Método y estudio",
}
ESTADOS = ("abierta", "respondida", "resuelta")

DE_SERIE = {"horas": 8, "desde": 9, "hasta": 18}
TOPE_ASUNTO = 140
TOPE_TEXTO = 4000
MAX_AL_DIA = 6
VENTANA_METRICAS_DIAS = 90


# ── Lo puro (con test) ───────────────────────────────────────────────────────


def ahora_utc() -> datetime:
    return datetime.now(timezone.utc)


def a_fecha(valor: Any) -> Optional[datetime]:
    if not valor:
        return None
    try:
        d = datetime.fromisoformat(str(valor).replace("Z", "+00:00"))
    except ValueError:
        return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def horario_de(config: Any) -> dict:
    """El compromiso guardado (o el de serie), con valores sanos."""
    v = config.get(CLAVE) if isinstance(config, dict) else None
    v = v if isinstance(v, dict) else {}
    try:
        horas = int(v["horas"] if v.get("horas") is not None else DE_SERIE["horas"])
        desde = int(v["desde"] if v.get("desde") is not None else DE_SERIE["desde"])
        hasta = int(v["hasta"] if v.get("hasta") is not None else DE_SERIE["hasta"])
    except (TypeError, ValueError):
        return dict(DE_SERIE)
    horas = max(1, min(horas, 120))
    desde = max(0, min(desde, 23))
    hasta = max(desde + 1, min(hasta, 24))
    return {"horas": horas, "desde": desde, "hasta": hasta}


def _tramo_del_dia(d: datetime, horario: dict) -> tuple[datetime, datetime] | None:
    """El horario de atención de ese día (hora NL), o None si es fin de semana."""
    local = d.astimezone(NL)
    if local.weekday() >= 5:
        return None
    base = local.replace(hour=0, minute=0, second=0, microsecond=0)
    return base + timedelta(hours=horario["desde"]), base + timedelta(hours=horario["hasta"])


def horas_habiles(inicio: datetime, fin: datetime, horario: dict = DE_SERIE) -> float:
    """Horas de atención (lunes a viernes, `desde`–`hasta` hora NL) entre dos
    momentos. Pura."""
    if not inicio or not fin or fin <= inicio:
        return 0.0
    total = 0.0
    dia = inicio.astimezone(NL).replace(hour=0, minute=0, second=0, microsecond=0)
    fin_nl = fin.astimezone(NL)
    vueltas = 0
    while dia <= fin_nl and vueltas < 800:
        vueltas += 1
        tramo = _tramo_del_dia(dia, horario)
        if tramo:
            a = max(tramo[0], inicio.astimezone(NL))
            b = min(tramo[1], fin_nl)
            if b > a:
                total += (b - a).total_seconds() / 3600
        dia = (dia + timedelta(days=1, hours=2)).replace(hour=0, minute=0, second=0, microsecond=0)
    return round(total, 2)


def vence(inicio: datetime, horario: dict = DE_SERIE) -> datetime:
    """El momento en que se acaban las horas laborables del compromiso. Pura."""
    falta = float(horario["horas"])
    momento = inicio.astimezone(NL)
    for _ in range(800):
        tramo = _tramo_del_dia(momento, horario)
        if tramo:
            a = max(tramo[0], momento)
            if a < tramo[1]:
                cabe = (tramo[1] - a).total_seconds() / 3600
                if cabe >= falta:
                    return (a + timedelta(hours=falta)).astimezone(timezone.utc)
                falta -= cabe
        momento = (momento + timedelta(days=1, hours=2)).replace(hour=0, minute=0, second=0, microsecond=0)
    return inicio + timedelta(hours=horario["horas"])


def mediana(valores: list[float]) -> Optional[float]:
    return round(statistics.median(valores), 1) if valores else None


def metricas(filas: list[dict], horario: dict, ahora: datetime) -> dict:
    """Las cifras del soporte de los últimos 90 días. Pura.

    - `primera`: horas laborables hasta la primera respuesta del equipo
      (mediana) y % dentro del compromiso (de las ya contestadas).
    - `resolucion`: horas laborables hasta resolverse (mediana).
    - `valoraciones`: cuántas 👍 de las valoradas.
    """
    desde = ahora - timedelta(days=VENTANA_METRICAS_DIAS)
    recientes = [f for f in filas if (a_fecha(f.get("created_at")) or ahora) >= desde]
    primeras: list[float] = []
    dentro = 0
    resoluciones: list[float] = []
    bien = mal = 0
    for f in recientes:
        creada = a_fecha(f.get("created_at"))
        primera = a_fecha(f.get("primera_respuesta_at"))
        if creada and primera:
            h = horas_habiles(creada, primera, horario)
            primeras.append(h)
            if h <= horario["horas"]:
                dentro += 1
        resuelta = a_fecha(f.get("resuelta_at"))
        if creada and resuelta and f.get("estado") == "resuelta":
            resoluciones.append(horas_habiles(creada, resuelta, horario))
        v = int(f.get("valoracion") or 0)
        bien += v > 0
        mal += v < 0
    abiertas = [f for f in filas if f.get("estado") == "abierta"]
    fuera = sum(1 for f in abiertas if (a_fecha(f.get("created_at")) and vence(a_fecha(f["created_at"]), horario) < ahora))
    return {
        "dias": VENTANA_METRICAS_DIAS,
        "total": len(recientes),
        "abiertas": len(abiertas),
        "abiertas_fuera_de_plazo": fuera,
        "primera_mediana_h": mediana(primeras),
        "contestadas": len(primeras),
        "dentro_del_plazo": dentro,
        "pct_dentro": round(100 * dentro / len(primeras)) if primeras else None,
        "resolucion_mediana_h": mediana(resoluciones),
        "resueltas": len(resoluciones),
        "valoradas": bien + mal,
        "bien": bien,
        "pct_bien": round(100 * bien / (bien + mal)) if (bien + mal) else None,
    }


def _limpio(texto: Any, tope: int) -> str:
    return str(texto or "").strip()[:tope]


def _mensajes(fila: SoporteSolicitud) -> list[dict]:
    try:
        lista = json.loads(fila.mensajes or "[]")
    except (TypeError, ValueError):
        return []
    return [m for m in lista if isinstance(m, dict)] if isinstance(lista, list) else []


def a_dict(fila: SoporteSolicitud, horario: dict, ahora: datetime, para_equipo: bool) -> dict:
    creada = a_fecha(fila.created_at)
    limite = vence(creada, horario) if creada else None
    d = {
        "id": fila.id,
        "tipo": fila.tipo,
        "tipo_nombre": TIPOS.get(fila.tipo, "Otra cosa"),
        "asunto": fila.asunto,
        "estado": fila.estado,
        "mensajes": _mensajes(fila),
        "created_at": fila.created_at,
        "updated_at": fila.updated_at,
        "primera_respuesta_at": fila.primera_respuesta_at,
        "resuelta_at": fila.resuelta_at,
        "valoracion": fila.valoracion,
        "valoracion_nota": fila.valoracion_nota,
        "sin_ver": bool(fila.ultimo_equipo_at and fila.ultimo_equipo_at > (fila.visto_alumno_at or "")),
        "vence": limite.isoformat() if limite else "",
    }
    if para_equipo:
        d.update(
            {
                "user_id": fila.user_id,
                "nombre": fila.nombre,
                "email": fila.email,
                "pagina": fila.pagina,
                "navegador": fila.navegador,
                "fuera_de_plazo": bool(fila.estado == "abierta" and limite and limite < ahora),
                "horas_primera": (
                    horas_habiles(creada, a_fecha(fila.primera_respuesta_at), horario)
                    if creada and fila.primera_respuesta_at
                    else None
                ),
            }
        )
    return d


# ── Base de datos ────────────────────────────────────────────────────────────


async def _horario(org_id: int, db_session: AsyncSession) -> dict:
    try:
        from src.services.lecturas.lecturas import _fila

        return horario_de((await _fila(org_id, db_session)).config)
    except Exception:  # noqa: BLE001
        return dict(DE_SERIE)


async def guardar_horario(org_id: int, horas: Any, desde: Any, hasta: Any, db_session: AsyncSession) -> dict:
    from src.services.lecturas.lecturas import _fila

    fila = await _fila(org_id, db_session)
    config = json.loads(json.dumps(fila.config or {}))
    config[CLAVE] = horario_de({CLAVE: {"horas": horas, "desde": desde, "hasta": hasta}})
    fila.config = config
    fila.update_date = str(datetime.now())
    db_session.add(fila)
    await db_session.commit()
    return config[CLAVE]


async def _una(org_id: int, sid: int, db_session: AsyncSession) -> SoporteSolicitud:
    fila = await db_session.get(SoporteSolicitud, sid)
    if not fila or fila.org_id != org_id:
        raise HTTPException(status_code=404, detail="Esa solicitud no existe")
    return fila


async def crear(
    org_id: int,
    user: Any,
    tipo: Any,
    asunto: Any,
    texto: Any,
    pagina: Any,
    navegador: Any,
    db_session: AsyncSession,
) -> dict:
    asunto = " ".join(_limpio(asunto, TOPE_ASUNTO).split())
    texto = _limpio(texto, TOPE_TEXTO)
    if not asunto or not texto:
        raise HTTPException(status_code=400, detail="Escribe el asunto y qué te pasa")
    tipo = tipo if tipo in TIPOS else "otro"
    ahora = ahora_utc()
    hoy = (ahora - timedelta(hours=24)).isoformat()
    recientes = (
        await db_session.execute(
            select(SoporteSolicitud.id).where(
                SoporteSolicitud.org_id == org_id,
                SoporteSolicitud.user_id == user.id,
                SoporteSolicitud.created_at >= hoy,
            )
        )
    ).scalars().all()
    if len(recientes) >= MAX_AL_DIA:
        raise HTTPException(status_code=429, detail="Ya has abierto varias hoy: escríbenos en una de ellas")
    nombre = " ".join(x for x in [getattr(user, "first_name", ""), getattr(user, "last_name", "")] if x).strip()
    nombre = nombre or getattr(user, "username", "") or ""
    fila = SoporteSolicitud(
        org_id=org_id,
        user_id=user.id,
        nombre=nombre[:160],
        email=(getattr(user, "email", "") or "")[:200],
        tipo=tipo,
        asunto=asunto,
        estado="abierta",
        mensajes=json.dumps(
            [{"por_id": user.id, "por": nombre, "equipo": False, "texto": texto, "at": ahora.isoformat()}],
            ensure_ascii=False,
        ),
        created_at=ahora.isoformat(),
        updated_at=ahora.isoformat(),
        pagina=_limpio(pagina, 300),
        navegador=_limpio(navegador, 300),
    )
    db_session.add(fila)
    await db_session.commit()
    await db_session.refresh(fila)
    _avisar_al_equipo(fila, texto, nueva=True)
    horario = await _horario(org_id, db_session)
    return a_dict(fila, horario, ahora, para_equipo=False)


async def mias(org_id: int, user_id: int, db_session: AsyncSession) -> dict:
    filas = (
        await db_session.execute(
            select(SoporteSolicitud)
            .where(SoporteSolicitud.org_id == org_id, SoporteSolicitud.user_id == user_id)
            .order_by(SoporteSolicitud.updated_at.desc())  # type: ignore[union-attr]
            .limit(50)
        )
    ).scalars().all()
    horario = await _horario(org_id, db_session)
    ahora = ahora_utc()
    return {
        "solicitudes": [a_dict(f, horario, ahora, para_equipo=False) for f in filas],
        "horario": horario,
        "tipos": TIPOS,
    }


def _anadir(fila: SoporteSolicitud, por_id: int, por: str, equipo: bool, texto: str, ahora: datetime) -> None:
    lista = _mensajes(fila)
    lista.append({"por_id": por_id, "por": por, "equipo": equipo, "texto": texto, "at": ahora.isoformat()})
    fila.mensajes = json.dumps(lista[-200:], ensure_ascii=False)
    fila.updated_at = ahora.isoformat()


async def responder_alumno(org_id: int, sid: int, user: Any, texto: Any, db_session: AsyncSession) -> dict:
    fila = await _una(org_id, sid, db_session)
    if fila.user_id != user.id:
        raise HTTPException(status_code=404, detail="Esa solicitud no existe")
    texto = _limpio(texto, TOPE_TEXTO)
    if not texto:
        raise HTTPException(status_code=400, detail="Escribe tu respuesta")
    ahora = ahora_utc()
    _anadir(fila, user.id, fila.nombre, False, texto, ahora)
    fila.estado = "abierta"
    fila.resuelta_at = ""
    fila.visto_alumno_at = ahora.isoformat()
    db_session.add(fila)
    await db_session.commit()
    _avisar_al_equipo(fila, texto, nueva=False)
    return a_dict(fila, await _horario(org_id, db_session), ahora, para_equipo=False)


async def responder_equipo(
    org_id: int, sid: int, user: Any, texto: Any, resolver: bool, db_session: AsyncSession
) -> dict:
    fila = await _una(org_id, sid, db_session)
    texto = _limpio(texto, TOPE_TEXTO)
    if not texto and not resolver:
        raise HTTPException(status_code=400, detail="Escribe la respuesta")
    ahora = ahora_utc()
    por = " ".join(x for x in [getattr(user, "first_name", ""), getattr(user, "last_name", "")] if x).strip()
    por = (por.split(" ")[0] if por else "") or "El equipo"
    if texto:
        _anadir(fila, user.id, por, True, texto, ahora)
        fila.ultimo_equipo_at = ahora.isoformat()
        if not fila.primera_respuesta_at:
            fila.primera_respuesta_at = ahora.isoformat()
    if resolver:
        fila.estado = "resuelta"
        fila.resuelta_at = ahora.isoformat()
        if not fila.primera_respuesta_at:
            fila.primera_respuesta_at = ahora.isoformat()
    elif texto:
        fila.estado = "respondida"
    fila.updated_at = ahora.isoformat()
    db_session.add(fila)
    await db_session.commit()
    if texto:
        _avisar_al_alumno(fila, por, texto)
    return a_dict(fila, await _horario(org_id, db_session), ahora, para_equipo=True)


async def cambiar_estado(org_id: int, sid: int, estado: str, db_session: AsyncSession) -> dict:
    if estado not in ESTADOS:
        raise HTTPException(status_code=400, detail="Ese estado no existe")
    fila = await _una(org_id, sid, db_session)
    ahora = ahora_utc()
    fila.estado = estado
    fila.resuelta_at = ahora.isoformat() if estado == "resuelta" else ""
    fila.updated_at = ahora.isoformat()
    db_session.add(fila)
    await db_session.commit()
    return a_dict(fila, await _horario(org_id, db_session), ahora, para_equipo=True)


async def resolver_alumno(org_id: int, sid: int, user: Any, db_session: AsyncSession) -> dict:
    """El alumno da su solicitud por resuelta («Ya está, gracias»)."""
    fila = await _una(org_id, sid, db_session)
    if fila.user_id != user.id:
        raise HTTPException(status_code=404, detail="Esa solicitud no existe")
    ahora = ahora_utc()
    fila.estado = "resuelta"
    fila.resuelta_at = ahora.isoformat()
    fila.updated_at = ahora.isoformat()
    db_session.add(fila)
    await db_session.commit()
    return a_dict(fila, await _horario(org_id, db_session), ahora, para_equipo=False)


async def valorar(org_id: int, sid: int, user: Any, valor: int, nota: Any, db_session: AsyncSession) -> dict:
    fila = await _una(org_id, sid, db_session)
    if fila.user_id != user.id:
        raise HTTPException(status_code=404, detail="Esa solicitud no existe")
    if not fila.primera_respuesta_at:
        raise HTTPException(status_code=409, detail="Aún no te hemos respondido")
    fila.valoracion = 1 if valor > 0 else (-1 if valor < 0 else 0)
    fila.valoracion_nota = _limpio(nota, 600)
    db_session.add(fila)
    await db_session.commit()
    return a_dict(fila, await _horario(org_id, db_session), ahora_utc(), para_equipo=False)


async def visto(org_id: int, sid: int, user: Any, db_session: AsyncSession) -> dict:
    fila = await _una(org_id, sid, db_session)
    if fila.user_id != user.id:
        raise HTTPException(status_code=404, detail="Esa solicitud no existe")
    fila.visto_alumno_at = ahora_utc().isoformat()
    db_session.add(fila)
    await db_session.commit()
    return {"ok": True}


def planas_de_publicas(publicas: list[dict], hilos: dict[str, dict]) -> list[dict]:
    """Las consultas del tablón, para contar los tiempos junto a las privadas
    (14/12/2026). La primera respuesta es la de Supabase (`resolved_at`); si
    después el alumno ha vuelto a escribir y espera, cuenta como abierta. Pura."""
    out = []
    for c in publicas or []:
        resuelta = bool(c.get("resolved"))
        espera = bool((hilos.get(str(c.get("id"))) or {}).get("espera_equipo"))
        out.append(
            {
                "estado": "abierta" if (not resuelta or espera) else "resuelta",
                "created_at": c.get("created_at") or "",
                "primera_respuesta_at": (c.get("resolved_at") or "") if resuelta else "",
                "resuelta_at": (c.get("resolved_at") or "") if resuelta and not espera else "",
                "valoracion": 0,
            }
        )
    return out


async def para_el_equipo(org_id: int, db_session: AsyncSession, estado: str = "", publicas: list[dict] | None = None) -> dict:
    filas = (
        await db_session.execute(
            select(SoporteSolicitud)
            .where(SoporteSolicitud.org_id == org_id)
            .order_by(SoporteSolicitud.updated_at.desc())  # type: ignore[union-attr]
            .limit(500)
        )
    ).scalars().all()
    horario = await _horario(org_id, db_session)
    ahora = ahora_utc()
    planas = [
        {
            "estado": f.estado,
            "created_at": f.created_at,
            "primera_respuesta_at": f.primera_respuesta_at,
            "resuelta_at": f.resuelta_at,
            "valoracion": f.valoracion,
        }
        for f in filas
    ]
    lista = [a_dict(f, horario, ahora, para_equipo=True) for f in filas if not estado or f.estado == estado]
    # Lo que espera al equipo primero, lo más viejo arriba (lo que vence antes).
    orden = {"abierta": 0, "respondida": 1, "resuelta": 2}
    lista.sort(key=lambda d: (orden.get(d["estado"], 3), d["created_at"] if d["estado"] == "abierta" else ""))
    return {
        "solicitudes": lista,
        "metricas": metricas(planas, horario, ahora),
        # Las de privadas y del tablón juntas, para la auditoría (14/12/2026).
        "metricas_todas": metricas(planas + (publicas or []), horario, ahora) if publicas is not None else None,
        "horario": horario,
        "tipos": TIPOS,
    }


# ── La campana ───────────────────────────────────────────────────────────────


async def avisos_campana(user_id: int, org_id: int, admin: bool, db_session: AsyncSession) -> list[dict]:
    out: list[dict] = []
    filas = (
        await db_session.execute(
            select(SoporteSolicitud).where(
                SoporteSolicitud.org_id == org_id,
                SoporteSolicitud.user_id == user_id,
                SoporteSolicitud.ultimo_equipo_at != "",
            )
        )
    ).scalars().all()
    for f in filas:
        if f.ultimo_equipo_at > (f.visto_alumno_at or ""):
            out.append(
                {
                    "id": f"soporte:{f.id}:{f.ultimo_equipo_at}",
                    "kind": "soporte",
                    "title": f"Te hemos respondido: «{f.asunto}»",
                    "excerpt": "Tu consulta privada tiene respuesta.",
                    "url": f"/consultas?privada={f.id}",
                    "date": f.ultimo_equipo_at,
                }
            )
    if admin:
        abiertas = (
            await db_session.execute(
                select(SoporteSolicitud).where(SoporteSolicitud.org_id == org_id, SoporteSolicitud.estado == "abierta")
            )
        ).scalars().all()
        if abiertas:
            ultima = max(abiertas, key=lambda f: f.updated_at or "")
            n = len(abiertas)
            out.append(
                {
                    "id": f"soporte-equipo:{org_id}:{ultima.updated_at}",
                    "kind": "soporte",
                    "title": "1 consulta privada sin responder" if n == 1 else f"{n} consultas privadas sin responder",
                    "excerpt": f"La última: «{ultima.asunto}», de {ultima.nombre or 'un alumno'}.",
                    "url": "/dash/consultas?vista=privadas",
                    "date": ultima.updated_at,
                }
            )
    return out


# ── Avisos (correo y móvil), en segundo plano y en blando ────────────────────


def _avisar_al_equipo(fila: SoporteSolicitud, texto: str, nueva: bool) -> None:
    titulo = f"🔒 {'Consulta privada' if nueva else 'Respuesta en una consulta privada'}: {fila.asunto}"
    try:
        from src.services.avisos_movil.avisos_movil import avisar_admins_sin_esperar

        avisar_admins_sin_esperar(
            titulo[:120],
            f"{fila.nombre or 'Un alumno'} · {texto[:120]}",
            "/dash/consultas?vista=privadas",
            clave=f"soporte:{fila.id}:{fila.updated_at}",
        )
    except Exception:  # noqa: BLE001
        pass
    _en_segundo_plano(_correo_al_equipo(fila.id or 0, nueva))


def _avisar_al_alumno(fila: SoporteSolicitud, por: str, texto: str) -> None:
    try:
        from src.services.avisos_movil.avisos_movil import avisar_usuario_sin_esperar

        avisar_usuario_sin_esperar(
            fila.user_id,
            "ayuda",
            "Te hemos respondido",
            f"«{fila.asunto}»: {texto[:120]}",
            f"/consultas?privada={fila.id}",
            clave=f"ayuda:{fila.id}:{fila.ultimo_equipo_at}",
        )
    except Exception:  # noqa: BLE001
        pass
    _en_segundo_plano(_correo_al_alumno(fila.id or 0, por, texto))


def _en_segundo_plano(corrutina) -> None:
    import asyncio

    try:
        tarea = asyncio.get_running_loop().create_task(corrutina)
        _TAREAS.add(tarea)
        tarea.add_done_callback(_TAREAS.discard)
    except RuntimeError:
        corrutina.close()


_TAREAS: set = set()


def correo_nuevo_al_equipo(fila: dict, nueva: bool) -> tuple[str, str]:
    """Asunto y cuerpo del correo a los administradores. Pura."""
    import html as _html

    mensajes = fila.get("mensajes") or []
    ultimo = mensajes[-1]["texto"] if mensajes else ""
    asunto = f"{'Consulta privada' if nueva else 'Respuesta en una consulta privada'}: {fila.get('asunto') or ''}"[:140]
    cuerpo = (
        f"<p><b>{_html.escape(fila.get('nombre') or 'Un alumno')}</b> ({_html.escape(fila.get('email') or '')}) "
        + ("ha dejado una consulta privada" if nueva else "ha contestado en su consulta privada")
        + f" · <b>{_html.escape(TIPOS.get(fila.get('tipo') or '', 'Otra cosa'))}</b></p>"
        + f"<p><b>{_html.escape(fila.get('asunto') or '')}</b></p>"
        + "".join(f"<p>{_html.escape(l)}</p>" for l in str(ultimo).split("\n") if l.strip())
    )
    return asunto, cuerpo


async def _correo_al_equipo(sid: int, nueva: bool) -> None:
    try:
        from src.core.events.database import _async_session_factory
        from src.services.contactos.llamadas import emails_de_administradores
        from src.services.email.utils import en_hilo
        from src.services.users.emails import ACADEMY_URL, send_news_email

        async with _async_session_factory() as db_session:
            fila = await db_session.get(SoporteSolicitud, sid)
            if not fila:
                return
            datos = {
                "nombre": fila.nombre,
                "email": fila.email,
                "tipo": fila.tipo,
                "asunto": fila.asunto,
                "mensajes": _mensajes(fila),
            }
            destinos = await emails_de_administradores(db_session)
        asunto, cuerpo = correo_nuevo_al_equipo(datos, nueva)
        for destino in destinos:
            try:
                await en_hilo(
                    send_news_email,
                    destino,
                    name="equipo",
                    title=asunto,
                    body_html=cuerpo,
                    cta_label="Responder en el panel",
                    cta_url=f"{ACADEMY_URL}/dash/consultas?vista=privadas",
                )
            except Exception:  # noqa: BLE001
                logger.warning("Soporte: no se pudo avisar por correo a un administrador")
    except Exception as e:  # noqa: BLE001
        logger.warning("Soporte: aviso al equipo: %s", e)


async def _correo_al_alumno(sid: int, por: str, texto: str) -> None:
    import html as _html

    try:
        from src.core.events.database import _async_session_factory
        from src.services.email.utils import en_hilo
        from src.services.users.emails import ACADEMY_URL, send_news_email

        async with _async_session_factory() as db_session:
            fila = await db_session.get(SoporteSolicitud, sid)
            if not fila or not fila.email:
                return
            email, nombre, asunto = fila.email, (fila.nombre or "").split(" ")[0] or "alumno/a", fila.asunto
        cuerpo = (
            f"<p>{_html.escape(por)} ha respondido tu consulta privada <b>«{_html.escape(asunto)}»</b>:</p>"
            + "".join(f"<p>{_html.escape(l)}</p>" for l in texto.split("\n") if l.strip())
            + "<p>Si aún no está resuelto, contesta desde la escuela y seguimos.</p>"
        )
        await en_hilo(
            send_news_email,
            email,
            name=nombre,
            title="Te hemos respondido",
            body_html=cuerpo,
            cta_label="Ver la respuesta",
            cta_url=f"{ACADEMY_URL}/consultas?privada={sid}",
        )
    except Exception as e:  # noqa: BLE001
        logger.warning("Soporte: aviso al alumno: %s", e)
