"""
Las reuniones del equipo, con propuestas de hora (28/12/2026).

Pedido del usuario: "que la plataforma sea mejor para trabajar en equipo: un
calendario estilo meetings internos, propuestas de reuniones, llegando por mail
la hora propuesta, estilo Nextcloud".

Cómo va:
1. Alguien del equipo propone una reunión, con una hora o con varias, y elige a
   quién invita (gente del equipo y, si hace falta, un correo de fuera).
   ⚠️ **SIEMPRE nace como propuesta, también con una sola hora** (el usuario, el
   mismo 28/12: "primera invitación propuesta, no confirmación").
2. A cada uno le llega «Rida te propone una reunión: jueves 7 de enero, 18:00» y
   contesta **sin entrar en la escuela** (el enlace va firmado y es suyo): con una
   hora, «Acepto», «No puedo» o «Propongo otra hora»; con varias, «Sí», «Si hace
   falta» o «No» a cada una. También desde Reuniones.
3. Si alguien propone otra hora, a quien la creó le llega al momento y la pasa a
   esa hora con un botón: vuelve a salir como propuesta.
4. **Se confirma cuando todos aceptan la única hora** (sola) o cuando quien la creó
   elige la hora o pulsa «Confirmar ya». Entonces sale la confirmación, con el
   evento para el calendario (.ics).

Reglas:
- ⚠️ Mirar el enlace no contesta nada: hay que pulsar. Los antivirus del correo
  abren los enlaces solos.
- Las horas son SIEMPRE de Países Bajos y se guardan sin zona («2027-01-05T18:00»):
  lo que se escribe es lo que se ve. Al .ics van en UTC.
- La ve quien está invitado, quien la creó y la dirección. La cambia, la confirma
  y la cancela quien la creó o la dirección. Crean todos los del equipo
  (profes, monitores y closers incluidos). Los alumnos, nada de esto.
- Los correos salen en segundo plano, de uno en uno (Resend corta si van
  seguidos), y en cada persona queda si el suyo salió (`avisados`).
- Contestar bloquea la fila: si dos personas contestan a la vez no se pierde nada.

Rutas en `routers/reuniones.py`; en pantalla, Panel → Equipo → Reuniones y
`/auth/reunion?r=…`.
"""

from __future__ import annotations

import asyncio
import json
import logging
import re
from datetime import datetime, timedelta, timezone
from typing import Any, Iterable, Optional
from urllib.parse import quote, urlencode
from zoneinfo import ZoneInfo

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.reuniones import Reunion
from src.services.equipo.equipo import EquipoError, nombre_de

logger = logging.getLogger(__name__)

ZONA = ZoneInfo("Europe/Amsterdam")
VOTOS = ("si", "quizas", "no")
MAX_OPCIONES = 10
MAX_PERSONAS = 30
#: Lo que la campana enseña de una reunión confirmada, cambiada o cancelada.
DIAS_AVISO = 7
RUTA = "/equipo?vista=reuniones"
RUTA_CLOSER = "/dash/estadisticas?tab=reuniones"

_DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"]
_MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]


# ── Lo puro (con test) ───────────────────────────────────────────────────────


def ahora_utc() -> datetime:
    return datetime.now(timezone.utc)


def _cargar(texto: str, tipo: type) -> Any:
    try:
        d = json.loads(texto or "")
    except (TypeError, ValueError):
        return tipo()
    return d if isinstance(d, tipo) else tipo()


def hora_ok(texto: Any) -> str:
    """«2027-01-05T18:00» (hora de Países Bajos) o "" si no es una hora."""
    t = str(texto or "").strip().replace(" ", "T")[:16]
    try:
        return datetime.strptime(t, "%Y-%m-%dT%H:%M").strftime("%Y-%m-%dT%H:%M")
    except ValueError:
        return ""


def momento(inicio: str) -> Optional[datetime]:
    """El instante de una hora de Países Bajos, en UTC."""
    t = hora_ok(inicio)
    return datetime.strptime(t, "%Y-%m-%dT%H:%M").replace(tzinfo=ZONA).astimezone(timezone.utc) if t else None


def dia_y_hora(inicio: str, duracion: int = 0) -> str:
    """«martes 5 de enero, de 18:00 a 18:30»."""
    t = hora_ok(inicio)
    if not t:
        return ""
    d = datetime.strptime(t, "%Y-%m-%dT%H:%M")
    texto = f"{_DIAS[d.weekday()]} {d.day} de {_MESES[d.month - 1]}"
    if not duracion:
        return f"{texto}, {d:%H:%M}"
    return f"{texto}, de {d:%H:%M} a {d + timedelta(minutes=duracion):%H:%M}"


def limpiar_opciones(lista: Iterable[Any], antes: list[dict] | None = None, ahora: Optional[datetime] = None) -> list[dict]:
    """Las horas propuestas, por orden y sin repetir. Las que ya estaban conservan
    su id (y con él, los votos). Las pasadas no valen, salvo que ya estuvieran."""
    ahora = ahora or ahora_utc()
    ids = {o["inicio"]: o["id"] for o in antes or []}
    horas = sorted({hora_ok(x.get("inicio") if isinstance(x, dict) else x) for x in lista or []} - {""})
    siguiente = max([int(i) for i in ids.values()] or [0]) + 1
    out = []
    for h in horas:
        if h not in ids:
            if momento(h) <= ahora:  # type: ignore[operator]
                raise EquipoError(f"El {dia_y_hora(h)} ya ha pasado")
            ids[h] = str(siguiente)
            siguiente += 1
        out.append({"id": str(ids[h]), "inicio": h})
    if len(out) > MAX_OPCIONES:
        raise EquipoError(f"Propón {MAX_OPCIONES} horas como mucho")
    return out


def correo_ok(texto: Any) -> str:
    t = str(texto or "").strip().lower()
    return t if re.fullmatch(r"[^@\s<>\"',;]+@[^@\s<>\"',;]+\.[a-z]{2,}", t) and len(t) <= 254 else ""


def resumen_votos(opciones: list[dict], respuestas: dict, claves: Iterable[str]) -> list[dict]:
    """Cuántos van a cada hora y cuál es la mejor. La mejor es la que menos «No»
    tiene; a igualdad, la de más «Sí»; a igualdad, la primera. Sin votos, ninguna."""
    claves = list(claves)
    out = []
    for o in opciones:
        v = [str(((respuestas.get(c) or {}).get("votos") or {}).get(o["id"]) or "") for c in claves]
        out.append({**o, "si": v.count("si"), "quizas": v.count("quizas"), "no": v.count("no")})
    con = [x for x in out if x["si"] + x["quizas"] + x["no"]]
    mejor = min(con, key=lambda x: (x["no"], -x["si"], x["inicio"]))["id"] if con else ""
    return [{**x, "mejor": x["id"] == mejor and x["si"] + x["quizas"] > 0} for x in out]


def ha_contestado(r: Reunion, clave: str) -> bool:
    mia = _cargar(r.respuestas, dict).get(clave) or {}
    if r.estado == "propuesta":
        votos = mia.get("votos") or {}
        return all(o["id"] in votos for o in _cargar(r.opciones, list))
    return mia.get("va") in ("si", "no")


def han_aceptado_todos(r: Reunion) -> bool:
    """Una sola hora y todos han dicho que sí: no hay nada que elegir."""
    opciones, personas, resp = _cargar(r.opciones, list), _cargar(r.personas, list), _cargar(r.respuestas, dict)
    return (
        r.estado == "propuesta" and len(opciones) == 1 and bool(personas)
        and all(((resp.get(p["clave"]) or {}).get("votos") or {}).get(opciones[0]["id"]) == "si" for p in personas)
    )


def faltan_por_contestar(r: Reunion) -> list[dict]:
    return [p for p in _cargar(r.personas, list) if not ha_contestado(r, p["clave"])]


def _ics(texto: str) -> str:
    return (texto or "").replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\r", "").replace("\n", "\\n")


def _doblar(linea: str) -> str:
    """El .ics no admite líneas de más de 75 bytes."""
    trozos, actual = [], ""
    for letra in linea:
        if len((actual + letra).encode()) > 73:
            trozos.append(actual)
            actual = letra
        else:
            actual += letra
    return "\r\n ".join([*trozos, actual])


def ics_de(r: Reunion, ahora: Optional[datetime] = None) -> str:
    """El evento para el calendario de cada uno. Mismo UID siempre: un cambio de
    hora o una cancelación actualizan el que ya tiene."""
    empieza = momento(r.inicio)
    if empieza is None:
        return ""
    f = "%Y%m%dT%H%M%SZ"
    cancelada = r.estado == "cancelada"
    lineas = [
        "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Holandes Nawar//Reuniones//ES", "CALSCALE:GREGORIAN",
        f"METHOD:{'CANCEL' if cancelada else 'PUBLISH'}",
        "BEGIN:VEVENT",
        f"UID:reunion-{r.org_id}-{r.id}@holandesnawar.com",
        f"SEQUENCE:{r.secuencia}",
        f"DTSTAMP:{(ahora or ahora_utc()).strftime(f)}",
        f"DTSTART:{empieza.strftime(f)}",
        f"DTEND:{(empieza + timedelta(minutes=r.duracion)).strftime(f)}",
        f"SUMMARY:{_ics(r.titulo)}",
        f"STATUS:{'CANCELLED' if cancelada else 'CONFIRMED'}",
    ]
    if r.notas:
        lineas.append(f"DESCRIPTION:{_ics(r.notas)}")
    if r.lugar:
        lineas.append(f"LOCATION:{_ics(r.lugar)}")
        if r.lugar.startswith("http"):
            lineas.append(f"URL:{r.lugar}")
    if not cancelada:
        lineas += ["BEGIN:VALARM", "ACTION:DISPLAY", f"DESCRIPTION:{_ics(r.titulo)}", "TRIGGER:-PT10M", "END:VALARM"]
    lineas += ["END:VEVENT", "END:VCALENDAR"]
    return "\r\n".join(_doblar(x) for x in lineas) + "\r\n"


def google_de(r: Reunion) -> str:
    empieza = momento(r.inicio)
    if empieza is None:
        return ""
    f = "%Y%m%dT%H%M%SZ"
    q = {
        "action": "TEMPLATE",
        "text": r.titulo,
        "dates": f"{empieza.strftime(f)}/{(empieza + timedelta(minutes=r.duracion)).strftime(f)}",
        "details": r.notas,
        "location": r.lugar,
    }
    return "https://calendar.google.com/calendar/render?" + urlencode(q, quote_via=quote)


# ── El enlace de cada uno ────────────────────────────────────────────────────


def _secreto() -> str:
    from src.services.contactos.correo_reserva import _secreto as s

    return s()


def token_de(r_id: int, clave: str, secreto: str) -> str:
    from src.services.payments.enlace import firmar

    return firmar({"t": "reunion", "r": r_id, "k": clave}, secreto, dias=180)


def del_token(token: str, secreto: str) -> tuple[int, str]:
    """(reunión, persona) si el enlace es bueno; (0, "") si no."""
    from src.services.payments.enlace import verificar

    d = verificar(str(token or ""), secreto) or {}
    if d.get("t") != "reunion":
        return 0, ""
    try:
        return int(d.get("r") or 0), str(d.get("k") or "")
    except (TypeError, ValueError):
        return 0, ""


def url_para(r_id: int, clave: str) -> str:
    from src.services.users.emails import _school_url

    return f"{_school_url().rstrip('/')}/auth/reunion?r={token_de(r_id, clave, _secreto())}"


# ── Leer ─────────────────────────────────────────────────────────────────────


def es_suya(r: Reunion, user_id: int) -> bool:
    return bool(user_id) and r.creado_por_id == user_id


def invitado(r: Reunion, user_id: int) -> Optional[dict]:
    return next((p for p in _cargar(r.personas, list) if user_id and int(p.get("user_id") or 0) == user_id), None)


def a_dict(r: Reunion, user_id: int = 0, admin: bool = False) -> dict:
    personas = _cargar(r.personas, list)
    respuestas = _cargar(r.respuestas, dict)
    avisados = _cargar(r.avisados, dict)
    yo = invitado(r, user_id)
    puede = admin or es_suya(r, user_id)
    fin = momento(r.inicio)
    return {
        "id": r.id,
        "titulo": r.titulo,
        "notas": r.notas or "",
        "lugar": r.lugar,
        "duracion": r.duracion,
        "estado": r.estado,
        "inicio": r.inicio,
        "opciones": resumen_votos(_cargar(r.opciones, list), respuestas, [p["clave"] for p in personas]),
        "personas": [
            {
                "clave": p["clave"],
                "user_id": p.get("user_id") or 0,
                "nombre": p["nombre"],
                # Los correos solo los ve quien la lleva.
                "email": p["email"] if puede else "",
                "votos": (respuestas.get(p["clave"]) or {}).get("votos") or {},
                "va": (respuestas.get(p["clave"]) or {}).get("va") or "",
                "propone": ((respuestas.get(p["clave"]) or {}).get("propone") or "") if r.estado == "propuesta" else "",
                "contestado": ha_contestado(r, p["clave"]),
                "correo": (avisados.get(p["clave"]) or None) if puede else None,
            }
            for p in personas
        ],
        "creado_por": r.creado_por,
        "creado_por_id": r.creado_por_id,
        "created_at": r.created_at,
        "puedo": puede,
        "mia": es_suya(r, user_id),
        "mi_clave": yo["clave"] if yo else "",
        "me_toca": bool(yo and r.estado != "cancelada" and not ha_contestado(r, yo["clave"]) and (fin is None or fin > ahora_utc())),
        "google": google_de(r) if r.estado == "confirmada" else "",
    }


async def _todas(org_id: int, db: AsyncSession) -> list[Reunion]:
    return list((await db.execute(select(Reunion).where(Reunion.org_id == org_id))).scalars().all())


async def listar(org_id: int, user_id: int, admin: bool, db: AsyncSession) -> dict:
    """Las que ve: donde está invitado, las que creó y, la dirección, todas. Las
    pasadas, de 90 días para acá. Las canceladas no salen."""
    corte = (ahora_utc() - timedelta(days=90)).strftime("%Y-%m-%dT%H:%M")
    filas = [
        r for r in await _todas(org_id, db)
        if r.estado != "cancelada" and (admin or es_suya(r, user_id) or invitado(r, user_id)) and (not r.inicio or r.inicio >= corte)
    ]
    filas.sort(key=lambda r: (r.inicio or "9999", r.id or 0))
    # El enlace de la última que creó, para no pegarlo cada vez.
    mias = [r for r in filas if es_suya(r, user_id) and r.lugar]
    return {
        "reuniones": [a_dict(r, user_id, admin) for r in filas],
        "lugar_habitual": max(mias, key=lambda r: r.id or 0).lugar if mias else "",
    }


async def _una(org_id: int, r_id: int, db: AsyncSession, bloquear: bool = False) -> Reunion:
    q = select(Reunion).where(Reunion.id == r_id, Reunion.org_id == org_id)
    if bloquear:
        q = q.with_for_update().execution_options(populate_existing=True)
    r = (await db.execute(q)).scalars().first()
    if r is None:
        raise EquipoError("Esa reunión ya no existe", 404)
    return r


async def _la_llevo(org_id: int, r_id: int, user_id: int, admin: bool, db: AsyncSession) -> Reunion:
    r = await _una(org_id, r_id, db, bloquear=True)
    if not (admin or es_suya(r, user_id)):
        raise EquipoError("Solo la cambia quien la creó o la dirección", 403)
    if r.estado == "cancelada":
        raise EquipoError("Esta reunión se canceló")
    return r


# ── Crear y cambiar ──────────────────────────────────────────────────────────


async def _gente(org_id: int, ids: Iterable[Any], correos: Iterable[Any], autor_id: int, antes: list[dict], db: AsyncSession) -> list[dict]:
    """Las personas invitadas. Del equipo, por su cuenta; de fuera, por su correo."""
    from src.db.users import User
    from src.services.equipo.procesos import miembros

    pedidos = {int(x) for x in ids or [] if str(x).lstrip("-").isdigit()} - {autor_id}
    del_equipo = {m["id"]: m["nombre"] for m in await miembros(org_id, db)}
    out, vistos = [], set()
    if pedidos:
        for u in (await db.execute(select(User).where(User.id.in_(pedidos)))).scalars().all():  # type: ignore[union-attr]
            ya = next((p for p in antes if int(p.get("user_id") or 0) == u.id), None)
            if u.id not in del_equipo and not ya:
                continue
            out.append({"clave": f"u{u.id}", "user_id": u.id, "nombre": del_equipo.get(u.id) or nombre_de(u), "email": str(u.email or "").lower()})
            vistos.add(str(u.email or "").lower())
    for c in correos or []:
        if not str(c or "").strip():
            continue
        correo = correo_ok(c)
        if not correo:
            raise EquipoError(f"«{str(c).strip()[:60]}» no parece un correo")
        if correo in vistos:
            continue
        vistos.add(correo)
        out.append({"clave": f"e{correo}", "user_id": 0, "nombre": correo, "email": correo})
    if not out:
        raise EquipoError("Elige al menos a una persona")
    if len(out) > MAX_PERSONAS:
        raise EquipoError(f"Como mucho {MAX_PERSONAS} personas")
    return sorted(out, key=lambda p: (not p["user_id"], p["nombre"].lower()))


def _duracion(x: Any) -> int:
    try:
        return min(max(int(x), 5), 480)
    except (TypeError, ValueError):
        return 30


async def crear(org_id: int, datos: dict, autor: Any, db: AsyncSession) -> Reunion:
    titulo = str(datos.get("titulo") or "").strip()[:160]
    if not titulo:
        raise EquipoError("Ponle un nombre a la reunión")
    opciones = limpiar_opciones(datos.get("opciones") or [])
    if not opciones:
        raise EquipoError("Pon al menos un día y una hora")
    personas = await _gente(org_id, datos.get("personas") or [], datos.get("invitados") or [], autor.id, [], db)
    ahora = ahora_utc().isoformat()
    r = Reunion(
        org_id=org_id, titulo=titulo, notas=str(datos.get("notas") or "").strip()[:4000], lugar=str(datos.get("lugar") or "").strip()[:400],
        duracion=_duracion(datos.get("duracion") or 30), estado="propuesta",
        inicio="", opciones=json.dumps(opciones), personas=json.dumps(personas, ensure_ascii=False),
        respuestas="{}", avisados="{}", creado_por_id=autor.id, creado_por=nombre_de(autor)[:120], created_at=ahora, updated_at=ahora, cambiado_at=ahora,
    )
    db.add(r)
    await db.commit()
    await db.refresh(r)
    avisar(r, "propuesta")
    return r


async def cambiar(org_id: int, r_id: int, datos: dict, user_id: int, admin: bool, db: AsyncSession) -> Reunion:
    """Lo que venga: título, notas, dónde, duración, gente y horas (las propuestas,
    o la hora de una confirmada). Avisa por correo de lo que le importa a cada uno."""
    r = await _la_llevo(org_id, r_id, user_id, admin, db)
    antes = _cargar(r.personas, list)
    movida = False
    if "titulo" in datos:
        titulo = str(datos.get("titulo") or "").strip()[:160]
        if not titulo:
            raise EquipoError("Ponle un nombre a la reunión")
        r.titulo = titulo
    if "notas" in datos:
        r.notas = str(datos.get("notas") or "").strip()[:4000]
    if "lugar" in datos:
        lugar = str(datos.get("lugar") or "").strip()[:400]
        movida = movida or lugar != r.lugar
        r.lugar = lugar
    if "duracion" in datos:
        movida = movida or _duracion(datos["duracion"]) != r.duracion
        r.duracion = _duracion(datos["duracion"])
    if "personas" in datos or "invitados" in datos:
        ids = datos["personas"] if "personas" in datos else [p["user_id"] for p in antes if p.get("user_id")]
        correos = datos["invitados"] if "invitados" in datos else [p["email"] for p in antes if not p.get("user_id")]
        r.personas = json.dumps(await _gente(org_id, ids, correos, r.creado_por_id, antes, db), ensure_ascii=False)
    nuevas_horas = False
    if "opciones" in datos:
        viejas = _cargar(r.opciones, list)
        opciones = limpiar_opciones(datos["opciones"], viejas)
        if not opciones:
            raise EquipoError("Pon al menos un día y una hora")
        if r.estado == "confirmada":
            if len(opciones) != 1:
                raise EquipoError("Una reunión confirmada tiene una sola hora")
            if opciones[0]["inicio"] != r.inicio:
                # Otra hora: lo que contestaron ya no vale.
                r.inicio, movida = opciones[0]["inicio"], True
                resp = _cargar(r.respuestas, dict)
                r.respuestas = json.dumps({k: {**v, "va": ""} for k, v in resp.items()})
        nuevas_horas = {o["id"] for o in opciones} - {o["id"] for o in viejas} != set()
        if nuevas_horas and r.estado == "propuesta":
            # Quien propuso una de estas horas ya ha dicho que le va; las demás
            # horas que propusieron eran para la de antes.
            resp = _cargar(r.respuestas, dict)
            por_hora = {o["inicio"]: o["id"] for o in opciones}
            for v in resp.values():
                suya = por_hora.get(v.pop("propone", ""))
                if suya:
                    v["votos"] = {**{o["id"]: "no" for o in opciones}, suya: "si"}
            r.respuestas = json.dumps(resp)
        r.opciones = json.dumps(opciones)
    ahora = ahora_utc().isoformat()
    r.updated_at = ahora
    if r.estado == "confirmada" and movida:
        r.secuencia += 1
        r.cambiado_at = ahora
    db.add(r)
    await db.commit()
    await db.refresh(r)
    de_antes = {p["clave"] for p in antes}
    nuevos = [p["clave"] for p in _cargar(r.personas, list) if p["clave"] not in de_antes]
    resto = [p["clave"] for p in _cargar(r.personas, list) if p["clave"] in de_antes]
    if nuevos:
        avisar(r, r.estado, nuevos)
    # Pasarla a la hora que propuso la única persona invitada: ya está hablado.
    if nuevas_horas and han_aceptado_todos(r):
        return await _cerrar(r, _cargar(r.opciones, list)[0], db)
    if resto and r.estado == "confirmada" and movida:
        avisar(r, "cambio", resto)
    elif resto and r.estado == "propuesta" and nuevas_horas:
        avisar(r, "mas-horas", resto)
    return r


async def confirmar(org_id: int, r_id: int, opcion: str, user_id: int, admin: bool, db: AsyncSession) -> Reunion:
    """Elegir la hora. Quien dijo «Sí» a esa hora ya cuenta como que viene."""
    r = await _la_llevo(org_id, r_id, user_id, admin, db)
    if r.estado != "propuesta":
        raise EquipoError("Esta reunión ya está confirmada")
    elegida = next((o for o in _cargar(r.opciones, list) if o["id"] == str(opcion)), None)
    if not elegida:
        raise EquipoError("Esa hora ya no está entre las propuestas")
    return await _cerrar(r, elegida, db)


async def _cerrar(r: Reunion, elegida: dict, db: AsyncSession) -> Reunion:
    """Queda confirmada a esa hora y sale la confirmación con su evento."""
    resp = _cargar(r.respuestas, dict)
    for v in resp.values():
        v["va"] = {"si": "si", "no": "no"}.get((v.get("votos") or {}).get(elegida["id"]), "")
    ahora = ahora_utc().isoformat()
    r.respuestas = json.dumps(resp)
    r.estado, r.inicio, r.updated_at, r.cambiado_at = "confirmada", elegida["inicio"], ahora, ahora
    db.add(r)
    await db.commit()
    await db.refresh(r)
    avisar(r, "confirmada")
    return r


async def cancelar(org_id: int, r_id: int, user_id: int, admin: bool, db: AsyncSession) -> None:
    r = await _la_llevo(org_id, r_id, user_id, admin, db)
    empieza = momento(r.inicio)
    r.estado, r.updated_at, r.cambiado_at = "cancelada", ahora_utc().isoformat(), ahora_utc().isoformat()
    r.secuencia += 1
    db.add(r)
    await db.commit()
    await db.refresh(r)
    # Una que ya pasó solo se quita del calendario: nadie tiene que enterarse.
    if empieza is None or empieza > ahora_utc():
        avisar(r, "cancelada")


async def recordar(org_id: int, r_id: int, user_id: int, admin: bool, db: AsyncSession) -> int:
    """Otro correo a quien no ha contestado. Como mucho uno cada dos horas."""
    r = await _la_llevo(org_id, r_id, user_id, admin, db)
    hace = (ahora_utc() - timedelta(hours=2)).isoformat()
    avisados = _cargar(r.avisados, dict)
    faltan = [p["clave"] for p in faltan_por_contestar(r)]
    if not faltan:
        raise EquipoError("Ya han contestado todos")
    toca = [c for c in faltan if ((avisados.get(c) or {}).get("at") or "") < hace or not (avisados.get(c) or {}).get("ok")]
    if not toca:
        raise EquipoError("Les ha llegado un correo hace menos de dos horas. Espera un poco.")
    avisar(r, "recordatorio", toca)
    return len(toca)


# ── Contestar ────────────────────────────────────────────────────────────────


async def contestar(r_id: int, clave: str, votos: Optional[dict], va: str, db: AsyncSession, org_id: int = 0, propone: str = "") -> Reunion:
    """Sus votos (o si va), por el enlace del correo o desde la escuela. `propone`:
    ninguna le va y dice otra hora."""
    q = select(Reunion).where(Reunion.id == r_id).with_for_update().execution_options(populate_existing=True)
    r = (await db.execute(q)).scalars().first()
    if r is None or (org_id and r.org_id != org_id):
        raise EquipoError("Esa reunión ya no existe", 404)
    if clave not in {p["clave"] for p in _cargar(r.personas, list)}:
        raise EquipoError("No estás en esta reunión", 403)
    if r.estado == "cancelada":
        raise EquipoError("Esta reunión se ha cancelado")
    faltaban = bool(faltan_por_contestar(r))
    resp = _cargar(r.respuestas, dict)
    mia = dict(resp.get(clave) or {})
    if r.estado == "propuesta":
        validas = {o["id"] for o in _cargar(r.opciones, list)}
        nuevos = {str(k): v for k, v in (votos or {}).items() if str(k) in validas and v in VOTOS}
        mia.pop("propone", None)
        if propone:
            otra = hora_ok(propone)
            if not otra:
                raise EquipoError("Pon el día y la hora que te van")
            if momento(otra) <= ahora_utc():  # type: ignore[operator]
                raise EquipoError(f"El {dia_y_hora(otra)} ya ha pasado")
            if otra in {o["inicio"] for o in _cargar(r.opciones, list)}:
                raise EquipoError("Esa hora ya está propuesta: acéptala")
            mia["propone"], nuevos = otra, {i: "no" for i in validas}
        if not nuevos:
            raise EquipoError("Marca al menos una hora")
        # Lo que no ha marcado cuenta como «No»: así se sabe que ya ha contestado.
        mia["votos"] = {i: nuevos.get(i, "no") for i in validas}
    else:
        if va not in ("si", "no"):
            raise EquipoError("Dinos si vienes o no")
        mia["va"] = va
    mia["at"] = ahora_utc().isoformat()
    resp[clave] = mia
    r.respuestas = json.dumps(resp)
    db.add(r)
    await db.commit()
    await db.refresh(r)
    if r.estado == "propuesta":
        if han_aceptado_todos(r):
            r = await _cerrar(r, _cargar(r.opciones, list)[0], db)
            avisar(r, "aceptada")
            return r
        if mia.get("propone"):
            avisar(r, "otra-hora", [clave])
        elif faltaban and not faltan_por_contestar(r):
            avisar(r, "listos")
    return r


async def ver_por_enlace(token: str, db: AsyncSession) -> dict:
    """Lo que enseña `/auth/reunion`. De los demás, solo cuántos pueden: el enlace
    puede acabar reenviado."""
    r_id, clave = del_token(token, _secreto())
    r = await db.get(Reunion, r_id) if r_id else None
    persona = next((p for p in _cargar(r.personas, list) if p["clave"] == clave), None) if r else None
    if r is None or persona is None:
        return {"estado": "no-vale"}
    mia = _cargar(r.respuestas, dict).get(clave) or {}
    empieza = momento(r.inicio)
    pasada = bool(empieza and empieza + timedelta(minutes=r.duracion) <= ahora_utc())
    return {
        "estado": "pasada" if r.estado == "confirmada" and pasada else r.estado,
        "titulo": r.titulo,
        "notas": r.notas or "",
        "lugar": r.lugar,
        "duracion": r.duracion,
        "inicio": r.inicio,
        "de": r.creado_por,
        "nombre": "" if not persona.get("user_id") else persona["nombre"].split(" ")[0],
        "opciones": [{"id": o["id"], "inicio": o["inicio"], "si": o["si"]} for o in resumen_votos(_cargar(r.opciones, list), _cargar(r.respuestas, dict), [p["clave"] for p in _cargar(r.personas, list) if p["clave"] != clave])],
        "votos": mia.get("votos") or {},
        "va": mia.get("va") or "",
        "propone": mia.get("propone") or "",
        "contestado": ha_contestado(r, clave),
        "google": google_de(r) if r.estado == "confirmada" else "",
    }


async def contestar_por_enlace(token: str, votos: Optional[dict], va: str, db: AsyncSession, propone: str = "") -> dict:
    r_id, clave = del_token(token, _secreto())
    if not r_id:
        return {"estado": "no-vale"}
    await contestar(r_id, clave, votos, va, db, propone=propone)
    return await ver_por_enlace(token, db)


async def ics_por_enlace(token: str, db: AsyncSession) -> str:
    r_id, clave = del_token(token, _secreto())
    r = await db.get(Reunion, r_id) if r_id else None
    if r is None or clave not in {p["clave"] for p in _cargar(r.personas, list)}:
        return ""
    return ics_de(r)


# ── Avisar: correo y móvil ───────────────────────────────────────────────────

_EN_CURSO: set = set()
#: Resend corta a partir de dos correos por segundo.
_ENTRE_CORREOS = 0.6


def datos_del_correo(r: Reunion, que: str, clave: str, ruta: str = RUTA, quien: str = "") -> dict:
    """Lo que necesita `send_reunion_email`. Pura salvo el enlace."""
    from src.services.users.emails import _school_url

    personas, resp = _cargar(r.personas, list), _cargar(r.respuestas, dict)
    el = next((p for p in personas if p["clave"] == quien), None)
    return {
        "que": que,
        # Quien propone otra hora, y cuál; y a cuántos no les va la única que hay.
        "quien": el["nombre"] if el else "",
        "otra": dia_y_hora((resp.get(quien) or {}).get("propone") or "", r.duracion) if el else "",
        "no_pueden": [p["nombre"] for p in personas if "no" in ((resp.get(p["clave"]) or {}).get("votos") or {}).values()] if len(_cargar(r.opciones, list)) == 1 else [],
        "titulo": r.titulo,
        "de": r.creado_por,
        "notas": r.notas or "",
        "lugar": r.lugar,
        "cuando": dia_y_hora(r.inicio, r.duracion),
        "opciones": [dia_y_hora(o["inicio"], r.duracion) for o in _cargar(r.opciones, list)] if r.estado == "propuesta" else [],
        "url": url_para(r.id or 0, clave) if clave else f"{_school_url().rstrip('/')}{ruta}&r={r.id}",
        "google": google_de(r) if r.estado == "confirmada" else "",
        "mejor": next((dia_y_hora(o["inicio"], r.duracion) for o in resumen_votos(_cargar(r.opciones, list), _cargar(r.respuestas, dict), [p["clave"] for p in _cargar(r.personas, list)]) if o["mejor"]), ""),
    }


_MOVIL = {
    "propuesta": "{de} te propone una reunión",
    "otra-hora": "{de} propone otra hora",
    "mas-horas": "{de} ha cambiado las horas propuestas",
    "recordatorio": "Falta que digas qué horas te van",
    "confirmada": "Reunión confirmada",
    "aceptada": "Han aceptado todos",
    "cambio": "Ha cambiado una reunión",
    "cancelada": "Reunión cancelada",
}


def avisar(r: Reunion, que: str, claves: Optional[list[str]] = None) -> None:
    """Manda los correos y los avisos al móvil en segundo plano. `listos`,
    `aceptada` y `otra-hora` (con quién la propone en `claves`) van a quien la creó; los demás, a
    los invitados (o solo a `claves`)."""
    try:
        tarea = asyncio.get_running_loop().create_task(_mandar(r.id or 0, que, claves))
    except RuntimeError:
        return
    _EN_CURSO.add(tarea)
    tarea.add_done_callback(_EN_CURSO.discard)


async def _mandar(r_id: int, que: str, claves: Optional[list[str]]) -> None:
    from src.core.events.database import _async_session_factory
    from src.db.users import User
    from src.services.email.utils import en_hilo
    from src.services.users.emails import send_reunion_email

    try:
        async with _async_session_factory() as db:
            r = await db.get(Reunion, r_id)
            if r is None:
                return
            quien = claves[0] if que == "otra-hora" and claves else ""
            if que in ("listos", "otra-hora", "aceptada"):
                autor = await db.get(User, r.creado_por_id)
                para = [{"clave": "", "user_id": r.creado_por_id, "email": str(autor.email or "")}] if autor else []
            else:
                para = [p for p in _cargar(r.personas, list) if claves is None or p["clave"] in claves]
            closers = await _closers(r.org_id, db)
            para = [{**p, "ruta": RUTA_CLOSER if p.get("user_id") in closers else RUTA} for p in para]
            db.expunge(r)
        adjunto = ics_de(r) if que in ("confirmada", "aceptada", "cambio") or (que == "cancelada" and r.inicio) else ""
        salio: dict[str, dict] = {}
        for i, p in enumerate(para):
            if i:
                await asyncio.sleep(_ENTRE_CORREOS)
            _al_movil(r, que, p, quien)
            try:
                await en_hilo(send_reunion_email, p["email"], datos_del_correo(r, que, p["clave"], p["ruta"], quien), adjunto)
                ok = True
            except Exception as e:  # noqa: BLE001
                logger.warning("Reuniones: un correo no ha salido (%s)", type(e).__name__)
                ok = False
            if p["clave"]:
                salio[p["clave"]] = {"at": ahora_utc().isoformat(), "que": que, "ok": ok}
        if salio:
            async with _async_session_factory() as db:
                fila = (await db.execute(select(Reunion).where(Reunion.id == r_id).with_for_update())).scalars().first()
                if fila:
                    fila.avisados = json.dumps({**_cargar(fila.avisados, dict), **salio}, ensure_ascii=False)
                    db.add(fila)
                    await db.commit()
    except Exception:  # noqa: BLE001
        logger.exception("Reuniones: no se han podido mandar los avisos")


async def _closers(org_id: int, db: AsyncSession) -> set[int]:
    """Los closers abren sus reuniones en su panel: en `/equipo` no entran."""
    from src.db.user_organizations import UserOrganization
    from src.security.rbac.constants import CLOSER_ROLE_ID

    q = select(UserOrganization.user_id).where(UserOrganization.org_id == org_id, UserOrganization.role_id == CLOSER_ROLE_ID)
    return {int(x) for x in (await db.execute(q)).scalars().all()}


def _al_movil(r: Reunion, que: str, persona: dict, quien: str = "") -> None:
    if not persona.get("user_id") or que not in _MOVIL:
        return
    try:
        from src.services.avisos_movil.avisos_movil import avisar_usuario_sin_esperar

        d = datos_del_correo(r, que, "", quien=quien)
        cuando = d["otra"] or dia_y_hora(r.inicio) or (d["opciones"][0] if len(d["opciones"]) == 1 else "")
        avisar_usuario_sin_esperar(
            int(persona["user_id"]), "reunion", _MOVIL[que].format(de=(d["quien"] or r.creado_por or "Alguien").split(" ")[0]),
            f"{r.titulo}{f', {cuando}' if cuando else ''}", f"{persona['ruta']}&r={r.id}",
            f"reunion:{r.id}:{que}:{persona['clave']}{quien}:{ahora_utc().isoformat()[:16]}",
        )
    except Exception:  # noqa: BLE001
        pass


async def avisar_las_que_empiezan(org_id: int, db: AsyncSession, ahora: Optional[datetime] = None) -> int:
    """La vuelta de cada 5 minutos: «Tu reunión empieza en 15 minutos», al móvil
    de quien va (y de quien la creó). A quien dijo que no, nada."""
    from src.services.avisos_movil.avisos_movil import avisar_usuario

    ahora = ahora or ahora_utc()
    n, closers = 0, None
    for r in await _todas(org_id, db):
        empieza = momento(r.inicio) if r.estado == "confirmada" else None
        if empieza is None or not timedelta(0) < empieza - ahora <= timedelta(minutes=17):
            continue
        resp = _cargar(r.respuestas, dict)
        ids = {int(p["user_id"]) for p in _cargar(r.personas, list) if p.get("user_id") and (resp.get(p["clave"]) or {}).get("va") != "no"} | {r.creado_por_id}
        closers = await _closers(org_id, db) if closers is None else closers
        for uid in ids - {0}:
            faltan = max(1, round((empieza - ahora).total_seconds() / 60))
            await avisar_usuario(
                uid, "reunion", f"Tu reunión empieza en {faltan} minutos", r.titulo, f"{RUTA_CLOSER if uid in closers else RUTA}&r={r.id}", f"reunion-empieza:{r.id}:{r.inicio}:{uid}", db
            )
            n += 1
    return n


# ── La campana ───────────────────────────────────────────────────────────────


def avisos_de(filas: Iterable[Reunion], user_id: int, url: str, ahora: Optional[datetime] = None) -> list[dict]:
    """Pura, con test. A quien la creó, solo «ya han contestado todos»."""
    ahora = ahora or ahora_utc()
    corte = (ahora - timedelta(days=DIAS_AVISO)).isoformat()
    out = []
    for r in filas:
        empieza = momento(r.inicio)
        if empieza and empieza <= ahora:
            continue
        yo = invitado(r, user_id)
        titulo = texto = fecha = ""
        if es_suya(r, user_id):
            resp = _cargar(r.respuestas, dict)
            otras = [(p["nombre"], resp[p["clave"]]) for p in _cargar(r.personas, list) if (resp.get(p["clave"]) or {}).get("propone")]
            if r.estado == "propuesta" and otras:
                nombre, suya = max(otras, key=lambda x: str(x[1].get("at") or ""))
                titulo, texto, fecha = f"{nombre} propone otra hora", f"{r.titulo}: {dia_y_hora(suya['propone'])}", str(suya.get("at") or "")
            elif r.estado == "propuesta" and _cargar(r.personas, list) and not faltan_por_contestar(r):
                titulo, texto = "Ya han contestado todos", f"{r.titulo}: elige la hora"
                fecha = max(str(v.get("at") or "") for v in _cargar(r.respuestas, dict).values())
        elif yo:
            if r.estado == "propuesta":
                if not ha_contestado(r, yo["clave"]):
                    horas = _cargar(r.opciones, list)
                    texto = f"{r.titulo}, {dia_y_hora(horas[0]['inicio'])}" if len(horas) == 1 else f"{r.titulo}: di qué horas te van"
                    titulo, fecha = f"{r.creado_por} te propone una reunión", r.created_at
            elif (r.cambiado_at or "") >= corte:
                nombre = "Reunión cancelada" if r.estado == "cancelada" else "Ha cambiado una reunión" if r.secuencia else "Reunión confirmada"
                cuando = dia_y_hora(r.inicio)
                titulo, texto, fecha = nombre, f"{r.titulo}{f', {cuando}' if cuando else ''}", r.cambiado_at
        if titulo:
            out.append({"id": f"reunion:{r.id}:{r.estado}:{fecha}", "kind": "reunion", "title": titulo, "excerpt": texto, "url": f"{url}&r={r.id}", "date": fecha})
    return out


async def avisos(user_id: int, org_ids: list[int], db: AsyncSession) -> list[dict]:
    from src.db.user_organizations import UserOrganization
    from src.security.rbac.constants import CLOSER_ROLE_ID
    from src.services.equipo.procesos import ROLES_DEL_EQUIPO

    out: list[dict] = []
    for org_id in org_ids:
        rol = (
            await db.execute(select(UserOrganization.role_id).where(UserOrganization.user_id == user_id, UserOrganization.org_id == org_id))
        ).scalars().first()
        if rol not in ROLES_DEL_EQUIPO:
            continue
        out.extend(avisos_de(await _todas(org_id, db), user_id, RUTA_CLOSER if rol == CLOSER_ROLE_ID else RUTA))
    return out
