"""
Puntos, niveles y el sorteo del mes (29/11/2026). EN PRUEBAS: solo lo ven los
administradores y las cuentas que se apunten en «Lo ven en pruebas».

Usuario: «me gusta lo del sorteo… premio sesión 1 a 1, mensual… solo para mi
cuenta admin y la de Rida Nawar, no para alumnos, mira bien eso y cuidado».

──────────────────────────────────────────────────────────────────────────────
CÓMO SE GANAN (y por qué así)
──────────────────────────────────────────────────────────────────────────────
Solo por lo que les acerca al resultado; NUNCA por mensajes, «me gusta» ni
comentarios (llenaría la comunidad de ruido para sumar). Todo sale de lo que la
escuela YA guarda, así que no hay tabla de puntos y salen también los de antes:

- 1 por cada clase de la formación terminada (`trail_step`), solo las que
  cuentan para abrir módulos (sin Werkboek ni PDF: abrirlos no es estudiar).
- 20 por módulo superado: la insignia (el 80 % que abre el siguiente).
- 5 por cada clase en directo a la que fue: 10 minutos o más en la sala ese
  día (`sala_presencia`, se cuenta desde el 19/11/2026).
- 5 por cada tarea entregada (`tarea_entrega`).
- 3 por cada lectura de la semana con los ejercicios hechos (la primera vez).

**El sorteo** es del MES (hora de Países Bajos): cada 10 puntos del mes, una
papeleta. **El nivel** cuenta TODO lo hecho, para que quien lleva meses no
empiece de cero.

──────────────────────────────────────────────────────────────────────────────
QUIÉN LO VE (lo importante: que no se escape a los alumnos)
──────────────────────────────────────────────────────────────────────────────
org_config `puntos` = {"para": "pruebas" | "alumnos", "pruebas": [user_id…]}.
- De serie "pruebas": lo ven SOLO los administradores y las cuentas de la
  lista. A cualquier otra, `GET /puntos/mios` le contesta `{"ve": false}` y la
  pantalla no pinta nada. Lo decide el servidor, no la pantalla.
- El sorteo en pruebas solo cuenta a las cuentas de la lista: un sorteo de
  prueba nunca puede tocarle a un alumno de verdad.
- El panel (Alumnos → Puntos) enseña SIEMPRE los puntos de todos los alumnos
  al administrador: eso no lo ve ningún alumno.
"""
from __future__ import annotations

import json
import secrets
from datetime import date, datetime, timedelta, timezone
from typing import Any, Iterable, Optional
from zoneinfo import ZoneInfo

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

ZONA = ZoneInfo("Europe/Amsterdam")
CLAVE = "puntos"
POR_PAPELETA = 10
PREMIO_DE_SERIE = "Una sesión privada de 1 hora con un profe"
#: Los premios de serie de antes: si están guardados tal cual, sale el nuevo.
PREMIOS_ANTERIORES = {
    "Una sesión 1 a 1 de 30 minutos con un profe",
    # 01/12/2026: «pon una sesión privada de una hora como premio, no 1 a 1».
    "Una sesión 1 a 1 de 1 hora con un profe",
}
#: El primer sorteo es el de diciembre de 2026 (29/11/2026, usuario: «sorteo
#: de diciembre mejor»): hasta entonces, el sorteo que se enseña es ese y sus
#: papeletas cuentan desde el 1 de diciembre.
PRIMER_SORTEO = "2026-12"
#: En la clasificación del mes solo salen los primeros: los demás ven SU puesto
#: y cuánto les falta para subir, no una lista larga en la que están abajo.
TOP_MES = 25  # 04/12/2026: la página de la Clasificación enseña hasta 25; «Mis puntos», 10.

PUNTOS = {"clase": 1, "modulo": 20, "directo": 5, "tarea": 5, "lectura": 3}
COMO_SE_GANAN = [
    {"tipo": "clase", "puntos": 1, "texto": "Cada clase de la formación que terminas"},
    {"tipo": "modulo", "puntos": 20, "texto": "Cada módulo que superas"},
    {"tipo": "directo", "puntos": 5, "texto": "Cada clase en directo a la que vienes"},
    {"tipo": "tarea", "puntos": 5, "texto": "Cada tarea que entregas"},
    {"tipo": "lectura", "puntos": 3, "texto": "Cada lectura de la semana con sus ejercicios"},
]

#: Niveles por puntos de siempre (en neerlandés, como el resto del currículo,
#: con lo que significa). 29/11/2026: siete, para que se suba a menudo al
#: principio (Circle sube de nivel con poco y luego cuesta más). La formación
#: entera, hecha y con sus clases en directo, da unos 500-600 puntos.
NIVELES = [
    (0, "Beginner", "empiezas"),
    (40, "Op weg", "en camino"),
    (100, "Doorzetter", "constante"),
    (180, "Kanjer", "crack"),
    (280, "Topper", "de los mejores"),
    (400, "Ster", "estrella"),
    (550, "Meester", "maestro"),
]

MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
         "septiembre", "octubre", "noviembre", "diciembre"]


# ── Lo puro (con test) ───────────────────────────────────────────────────────


def nivel_de(total: int) -> dict:
    """El nivel por los puntos de siempre y cuánto falta para el siguiente."""
    i_actual = 0
    for i, (desde, _n, _s) in enumerate(NIVELES):
        if total >= desde:
            i_actual = i
    desde, nombre, significa = NIVELES[i_actual]
    siguiente = NIVELES[i_actual + 1] if i_actual + 1 < len(NIVELES) else None
    return {
        "nombre": nombre,
        "significa": significa,
        "numero": i_actual + 1,
        "siguiente": siguiente[1] if siguiente else None,
        "faltan": (siguiente[0] - total) if siguiente else 0,
        "desde": desde,
        "hasta": siguiente[0] if siguiente else None,
    }


def niveles() -> list[dict]:
    return [{"numero": i + 1, "desde": d, "nombre": n, "significa": sig} for i, (d, n, sig) in enumerate(NIVELES)]


def semana_de(cuando: str) -> str:
    """El lunes (hora de Países Bajos) de la semana de una fecha guardada."""
    d = _fecha(cuando)
    if not d:
        return ""
    dia = d.astimezone(ZONA).date()
    return (dia - timedelta(days=dia.weekday())).isoformat()


def semana_actual(ahora: Optional[datetime] = None) -> str:
    dia = (ahora or datetime.now(timezone.utc)).astimezone(ZONA).date()
    return (dia - timedelta(days=dia.weekday())).isoformat()


def nombre_corto_persona(nombre: str) -> str:
    """«María García López» → «María G.»: en el ranking, sin apellidos."""
    partes = [p for p in str(nombre or "").split() if p]
    if not partes:
        return "Alumno"
    return partes[0] if len(partes) == 1 else f"{partes[0]} {partes[1][0].upper()}."


def clasificar(puntos: dict[int, int]) -> list[tuple[int, int, int]]:
    """[(posición, user_id, puntos)] de mayor a menor, sin quien tiene 0.
    Empates con la misma posición (1, 2, 2, 4). Pura, con test."""
    filas = sorted(((uid, p) for uid, p in puntos.items() if p > 0), key=lambda x: (-x[1], x[0]))
    out: list[tuple[int, int, int]] = []
    for i, (uid, p) in enumerate(filas):
        pos = out[-1][0] if out and out[-1][2] == p else i + 1
        out.append((pos, uid, p))
    return out


# ── Los premios del mes, la racha y el salón de la fama (30/11/2026) ─────────
#
# Para que no gane siempre la misma persona, cada mes hay TRES reconocimientos
# y no solo «el que más puntos tiene»: más puntos, constancia (más días con
# algún punto) y en directo (más clases en directo). Además está el sorteo,
# que puede ganar cualquiera. Los ganadores de cada mes ya terminado quedan en
# el salón de la fama. Todo se calcula de lo que ya guarda la escuela.

CATEGORIAS = [
    {"clave": "puntos", "titulo": "Más puntos", "texto": "Quien más puntos suma en el mes", "unidad": ("punto", "puntos")},
    {"clave": "dias", "titulo": "Constancia", "texto": "Quien más días distintos estudia en el mes", "unidad": ("día", "días")},
    {"clave": "directos", "titulo": "En directo", "texto": "Quien más clases en directo hace en el mes", "unidad": ("clase", "clases")},
]


def stats_del_mes(eventos: list[dict], mes: str) -> dict:
    """Puntos, días distintos con puntos (hora NL) y clases en directo de un
    mes. Pura, con test."""
    puntos, dias, directos = 0, set(), 0
    for e in eventos:
        d = _fecha(e.get("cuando") or "")
        if not d:
            continue
        local = d.astimezone(ZONA)
        if local.strftime("%Y-%m") != mes:
            continue
        pts = int(e.get("puntos") or 0)
        puntos += pts
        if pts > 0:
            dias.add(local.date().isoformat())
        if e.get("tipo") == "directo":
            directos += 1
    return {"puntos": puntos, "dias": len(dias), "directos": directos}


def ganadores(stats: dict[int, dict]) -> dict[str, list[int]]:
    """Quién gana cada categoría (los empatados en el primer puesto, como
    mucho 3). Sin nadie con más de 0, nadie. Pura, con test."""
    out: dict[str, list[int]] = {}
    for c in CATEGORIAS:
        tabla = clasificar({uid: int(st.get(c["clave"]) or 0) for uid, st in stats.items()})
        out[c["clave"]] = [uid for pos, uid, _ in tabla if pos == 1][:3]
    return out


def racha_semanas(eventos: list[dict], semana: str) -> int:
    """Semanas seguidas con algún punto, hasta esta. Si esta semana aún no
    hay nada, cuenta desde la anterior (la racha sigue viva hasta el
    domingo). Pura, con test."""
    con = {semana_de(e.get("cuando") or "") for e in eventos if int(e.get("puntos") or 0) > 0}
    con.discard("")
    try:
        lunes = date.fromisoformat(semana)
    except ValueError:
        return 0
    if lunes.isoformat() not in con:
        lunes -= timedelta(days=7)
    n = 0
    while lunes.isoformat() in con:
        n += 1
        lunes -= timedelta(days=7)
    return n


def meses_entre(desde: str, hasta: str) -> list[str]:
    """Los meses desde `desde` hasta `hasta` (los dos incluidos), en orden."""
    out: list[str] = []
    m = desde
    while m <= hasta and len(out) < 120:
        out.append(m)
        m = _mes_siguiente(m)
    return out


def texto_anuncio(mes_nombre: str, ganadores: dict, sorteo: Optional[dict] = None, siguiente: str = "") -> str:
    """El texto para pegar en Victorias con los ganadores de un mes ya
    terminado. `ganadores` = {clave de CATEGORIAS: [(nombre, valor), …]};
    `sorteo` = {ganador, premio} si ya se hizo. Pura, con test."""
    mes = mes_nombre.split(" ")[0] if mes_nombre else "este mes"
    lineas = [f"🏆 Los ganadores de {mes}", ""]
    hay = False
    for c in CATEGORIAS:
        lista = ganadores.get(c["clave"]) or []
        if not lista:
            continue
        hay = True
        nombres = " y ".join(n for n, _ in lista)
        valor = lista[0][1]
        u = c["unidad"][0] if valor == 1 else c["unidad"][1]
        lineas.append(f"{c['titulo']}: {nombres} ({valor} {u})")
    if not hay:
        lineas.append("Este mes nadie ha sumado puntos todavía.")
    if sorteo and sorteo.get("ganador"):
        lineas += ["", f"🎟️ Sorteo: {sorteo['ganador']} se lleva «{sorteo.get('premio') or 'el premio'}»."]
    sig = siguiente.split(" ")[0] if siguiente else ""
    lineas += [
        "",
        "¡Enhorabuena! " + (f"En {sig} empezamos todos de cero" if sig else "El mes que viene empezamos todos de cero")
        + ": cada clase que termines, cada día que estudies y cada clase en directo cuentan. Lo tienes en Logros.",
    ]
    return "\n".join(lineas)


def mes_de(cuando: str) -> str:
    """«2026-11» del mes (hora de Países Bajos) de una fecha guardada."""
    d = _fecha(cuando)
    return d.astimezone(ZONA).strftime("%Y-%m") if d else ""


def _fecha(valor: Any) -> Optional[datetime]:
    if not valor:
        return None
    try:
        d = datetime.fromisoformat(str(valor).strip().replace("Z", "+00:00").replace(" ", "T"))
    except ValueError:
        try:
            d = datetime.fromisoformat(str(valor).strip()[:10])
        except ValueError:
            return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def resumen(eventos: list[dict], mes: str, ultimo_dia: str = "", semana: str = "") -> dict:
    """Los puntos de una persona: del mes, de siempre, papeletas, nivel y su
    historial (lo más nuevo arriba)."""
    total = sum(int(e.get("puntos") or 0) for e in eventos)
    del_mes = [e for e in eventos if mes_de(e.get("cuando") or "") == mes]
    pts_mes = sum(int(e.get("puntos") or 0) for e in del_mes)
    pts_semana = sum(int(e.get("puntos") or 0) for e in eventos if semana and semana_de(e.get("cuando") or "") == semana)
    return {
        "mes": mes,
        "puntos_semana": pts_semana,
        "puntos_mes": pts_mes,
        "puntos_total": total,
        "papeletas": pts_mes // POR_PAPELETA,
        "para_la_siguiente": POR_PAPELETA - (pts_mes % POR_PAPELETA),
        "nivel": nivel_de(total),
        "historial": sorted(del_mes, key=lambda e: e.get("cuando") or "", reverse=True)[:60],
        "sorteo_el": ultimo_dia,
    }


def ultimo_dia_del_mes(mes: str) -> str:
    a, m = (int(x) for x in mes.split("-"))
    siguiente = date(a + (m // 12), m % 12 + 1, 1)
    return (siguiente - timedelta(days=1)).isoformat()


def nombre_del_mes(mes: str) -> str:
    try:
        a, m = (int(x) for x in mes.split("-"))
        return f"{MESES[m - 1]} {a}"
    except (ValueError, IndexError):
        return mes


def elegir_ganador(papeletas: dict[int, int], azar: Optional[Any] = None) -> Optional[int]:
    """Uno al azar, con tantas papeletas como tenga cada uno. Pura (con test:
    se le pasa el azar). Sin papeletas, nadie."""
    bolsa = [(uid, n) for uid, n in papeletas.items() if n > 0]
    total = sum(n for _, n in bolsa)
    if not total:
        return None
    azar = azar or secrets.SystemRandom()
    tirada = azar.randrange(total)
    for uid, n in sorted(bolsa):
        if tirada < n:
            return uid
        tirada -= n
    return None


def _premio(valor: Any) -> str:
    texto = str(valor or "").strip()[:160]
    return PREMIO_DE_SERIE if not texto or texto in PREMIOS_ANTERIORES else texto


def mes_del_sorteo(ahora: Optional[datetime] = None) -> str:
    """El mes cuyo sorteo se enseña: el actual, pero nunca antes del primero."""
    return max(mes_actual(ahora), PRIMER_SORTEO)


def primer_dia(mes: str) -> str:
    return f"{mes}-01"


def para_subir(tabla: list[tuple[int, int, int]], user_id: int) -> Optional[dict]:
    """Cuánto le falta para pasar al de arriba. Pura, con test.

    `tabla` = `clasificar(...)`. None si no está o ya va primero."""
    mia = next((t for t in tabla if t[1] == user_id), None)
    if mia is None or mia[0] == 1:
        return None
    arriba = [t for t in tabla if t[2] > mia[2]]
    if not arriba:
        return None
    pos, _uid, pts = arriba[-1]
    return {"puesto": pos, "faltan": pts - mia[2] + 1}


def nivel_alcanzado(eventos: list[dict]) -> list[dict]:
    """Cuándo llegó a cada nivel (del 2 en adelante), por orden. Pura, con test."""
    total = 0
    out: list[dict] = []
    siguiente = 1
    for e in sorted(eventos, key=lambda e: e.get("cuando") or ""):
        total += int(e.get("puntos") or 0)
        while siguiente < len(NIVELES) and total >= NIVELES[siguiente][0]:
            _d, nombre, sig = NIVELES[siguiente]
            out.append({"numero": siguiente + 1, "nombre": nombre, "significa": sig, "cuando": e.get("cuando") or ""})
            siguiente += 1
    return out


def _ids(lista: Any) -> list[int]:
    out: list[int] = []
    for x in lista or []:
        try:
            n = int(x)
        except (TypeError, ValueError):
            continue
        if n > 0 and n not in out:
            out.append(n)
    return out


def leer_ajuste(cfg: Any) -> dict:
    """`fuera` (06/12/2026, usuario: "sácame de los puntos a Rida Nawar, que es
    mi cuenta tester"): cuentas que no entran en la clasificación, ni en el
    sorteo ni en el anuncio de ganadores, aunque sean alumnas o estén en la
    lista de pruebas. Siguen viendo sus puntos; solo no compiten."""
    d = cfg.get(CLAVE) if isinstance(cfg, dict) else None
    d = d if isinstance(d, dict) else {}
    return {
        "para": "alumnos" if d.get("para") == "alumnos" else "pruebas",
        "pruebas": _ids(d.get("pruebas")),
        "fuera": _ids(d.get("fuera")),
        "premio": _premio(d.get("premio")),
    }


# ── Lo que lee de la escuela ────────────────────────────────────────────────


def mes_actual(ahora: Optional[datetime] = None) -> str:
    return (ahora or datetime.now(timezone.utc)).astimezone(ZONA).strftime("%Y-%m")


async def _config(org_id: int, db: AsyncSession) -> tuple[Any, dict]:
    from src.db.organization_config import OrganizationConfig

    fila = (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))).scalars().first()
    cfg = getattr(fila, "config", None) if fila else None
    return fila, (cfg if isinstance(cfg, dict) else {})


async def ajuste(org_id: int, db: AsyncSession) -> dict:
    _, cfg = await _config(org_id, db)
    return leer_ajuste(cfg)


async def guardar_ajuste(org_id: int, datos: dict, db: AsyncSession) -> dict:
    from sqlalchemy.orm.attributes import flag_modified

    fila, cfg = await _config(org_id, db)
    if fila is None:
        raise ValueError("La escuela no tiene configuración")
    actual = leer_ajuste(cfg)
    nuevo = {**actual}
    if "pruebas" in datos:
        nuevo["pruebas"] = _ids(datos.get("pruebas"))
    if "fuera" in datos:
        nuevo["fuera"] = _ids(datos.get("fuera"))
    if "premio" in datos:
        nuevo["premio"] = str(datos.get("premio") or "").strip()[:160] or PREMIO_DE_SERIE
    # Abrirlo a los alumnos solo si se pide explícitamente con "alumnos".
    if datos.get("para") in ("pruebas", "alumnos"):
        nuevo["para"] = datos["para"]
    cfg = dict(cfg)
    cfg[CLAVE] = nuevo
    fila.config = cfg
    flag_modified(fila, "config")
    db.add(fila)
    await db.commit()
    _CACHE_RANKING.pop(org_id, None)
    return nuevo


async def es_admin(user_id: int, org_id: int, db: AsyncSession) -> bool:
    from src.services.avisos_movil.avisos_movil import es_admin as _es_admin

    return await _es_admin(user_id, org_id, db)


async def lo_ve(user_id: int, org_id: int, db: AsyncSession) -> bool:
    """¿Esta persona ve sus puntos? En pruebas, solo administradores y la lista."""
    a = await ajuste(org_id, db)
    if user_id in a["pruebas"] or await es_admin(user_id, org_id, db):
        return True
    if a["para"] != "alumnos":
        return False
    from src.security.rbac.constants import STUDENT_ROLE_ID
    from src.services.orgs.acceso import rol_en_la_escuela

    return (await rol_en_la_escuela(user_id, org_id, db)) == STUDENT_ROLE_ID


async def eventos_de(user_ids: list[int], org_id: int, db: AsyncSession) -> dict[int, list[dict]]:
    """Todo lo que da puntos a cada persona, con su fecha."""
    from src.db.tareas import TareaEntrega, TareaSemana
    from src.services.courses import avance_modulos as AM
    from src.services.insignias.insignias import insignias_de

    out: dict[int, list[dict]] = {u: [] for u in user_ids}
    if not user_ids:
        return out

    # 1) La formación: clases que cuentan y módulos superados.
    try:
        curso = await AM.curso_formacion(db)
        if curso and curso.id:
            modulos = await AM.modulos_en_orden(curso.id, db)
            cuentan = {c for m in modulos for c in (m.get("clases") or [])}
            for uid in user_ids:
                hechas = await AM.clases_hechas(uid, curso.id, db)
                for aid, cuando in hechas.items():
                    if aid in cuentan:
                        out[uid].append({"tipo": "clase", "puntos": PUNTOS["clase"], "cuando": AM.para_el_navegador(cuando),
                                         "texto": "Clase de la formación terminada"})
                for ins in insignias_de(modulos, hechas):
                    if ins.get("conseguida") and ins.get("cuando"):
                        out[uid].append({"tipo": "modulo", "puntos": PUNTOS["modulo"], "cuando": ins["cuando"],
                                         "texto": f"Módulo {ins['numero']} superado"})
    except Exception:  # noqa: BLE001 — sin la formación, sale lo demás
        pass

    # 2) Clases en directo: 10 minutos o más en la sala ese día.
    try:
        from src.db.sala_presencia import SalaPresencia
        from src.services.salas.presencia import MINIMO_SEG

        filas = (
            await db.execute(
                select(SalaPresencia).where(
                    SalaPresencia.org_id == org_id,
                    SalaPresencia.user_id.in_(user_ids),  # type: ignore[attr-defined]
                    SalaPresencia.equipo == False,  # noqa: E712
                    SalaPresencia.segundos >= MINIMO_SEG,
                )
            )
        ).scalars().all()
        vistos: set[tuple[int, str, str]] = set()
        for f in filas:
            clave = (int(f.user_id), f.course_uuid, f.dia)
            if clave in vistos:
                continue
            vistos.add(clave)
            out[int(f.user_id)].append({"tipo": "directo", "puntos": PUNTOS["directo"], "cuando": f"{f.dia}T12:00:00Z",
                                         "texto": "Clase en directo"})
    except Exception:  # noqa: BLE001
        await _soltar(db)

    # 3) Tareas entregadas.
    try:
        filas = (
            await db.execute(
                select(TareaEntrega, TareaSemana.tema)
                .join(TareaSemana, TareaSemana.id == TareaEntrega.tarea_id)
                .where(TareaEntrega.user_id.in_(user_ids))  # type: ignore[attr-defined]
            )
        ).all()
        for e, tema in filas:
            if not (e.entregada_at or "").strip():
                continue
            out[int(e.user_id)].append({"tipo": "tarea", "puntos": PUNTOS["tarea"], "cuando": e.entregada_at,
                                         "texto": f"Tarea entregada: {tema}" if (tema or "").strip() else "Tarea entregada"})
    except Exception:  # noqa: BLE001
        await _soltar(db)

    # 4) Lecturas de la semana con los ejercicios hechos.
    try:
        from src.services.lecturas.resultados import de_alumnos

        por = await de_alumnos(user_ids, db)
        for uid, lecturas in (por or {}).items():
            for _lid, r in (lecturas or {}).items():
                if isinstance(r, dict) and r.get("primera"):
                    out.setdefault(int(uid), []).append({"tipo": "lectura", "puntos": PUNTOS["lectura"], "cuando": r["primera"],
                                                          "texto": "Ejercicios de la lectura de la semana"})
    except Exception:  # noqa: BLE001
        await _soltar(db)
    return out


async def _soltar(db: AsyncSession) -> None:
    try:
        await db.rollback()
    except Exception:  # noqa: BLE001
        pass


async def mios(user_id: int, org_id: int, db: AsyncSession, ahora: Optional[datetime] = None) -> dict:
    if not await lo_ve(user_id, org_id, db):
        return {"ve": False}
    mes = mes_actual(ahora)
    msort = mes_del_sorteo(ahora)
    a = await ajuste(org_id, db)
    ev = (await eventos_de([user_id], org_id, db)).get(user_id, [])
    r_sorteo = resumen(ev, msort)
    hoy = (ahora or datetime.now(timezone.utc)).astimezone(ZONA).date().isoformat()
    niveles_ok = nivel_alcanzado(ev)
    return {
        "ve": True,
        "pruebas": a["para"] != "alumnos",
        "premio": a["premio"],
        "como": COMO_SE_GANAN,
        "por_papeleta": POR_PAPELETA,
        "niveles": niveles(),
        "mes_nombre": nombre_del_mes(mes),
        **resumen(ev, mes, ultimo_dia_del_mes(mes), semana_actual(ahora)),
        # El sorteo que se enseña (desde diciembre de 2026) y sus papeletas.
        "sorteo": {
            "mes": msort,
            "mes_nombre": nombre_del_mes(msort),
            "el": ultimo_dia_del_mes(msort),
            "empieza": primer_dia(msort) if primer_dia(msort) > hoy else "",
            "puntos": r_sorteo["puntos_mes"],
            "papeletas": r_sorteo["papeletas"],
            "para_la_siguiente": r_sorteo["para_la_siguiente"],
        },
        "ultimo_nivel": niveles_ok[-1] if niveles_ok else None,
        # Semanas seguidas con algún punto (sigue viva hasta el domingo).
        "racha": racha_semanas(ev, semana_actual(ahora)),
    }


async def avisos_de_nivel(user_id: int, org_ids: list[int], db: AsyncSession, ahora: Optional[datetime] = None) -> list[dict]:
    """Para la campana: «Has llegado al nivel 2 · Op weg», 14 días. Solo a
    quien ve los puntos."""
    hora = ahora or datetime.now(timezone.utc)
    out: list[dict] = []
    for org_id in org_ids:
        if not await lo_ve(user_id, org_id, db):
            continue
        ev = (await eventos_de([user_id], org_id, db)).get(user_id, [])
        for n in nivel_alcanzado(ev):
            d = _fecha(n["cuando"])
            if d is None or (hora - d).days > 14:
                continue
            out.append({
                "id": f"nivel:{n['numero']}",
                "kind": "nivel",
                "title": f"Has llegado al nivel {n['numero']}: {n['nombre']}",
                "excerpt": f"{n['nombre']} significa «{n['significa']}». Mira tus logros.",
                "url": "/logros",
                "date": d.isoformat(),
            })
        break
    return out


# ── El ranking ───────────────────────────────────────────────────────────────

#: Leer los puntos de todos pide varias consultas por alumno: se guarda un
#: rato por escuela (el ranking no tiene que ser al segundo).
_CACHE_RANKING: dict[int, tuple[datetime, dict]] = {}
SEGUNDOS_CACHE = 180
TOP = 20


async def _participantes(org_id: int, a: dict, db: AsyncSession) -> dict[int, dict]:
    """Quién entra en el ranking: los alumnos de verdad y, en pruebas, también
    las cuentas de la lista (para que se vean en él)."""
    from src.services.resenas.resenas import alumnos_de

    ids = [x["user_id"] for x in await alumnos_de(org_id, db)]
    ids += [u for u in a["pruebas"] if u not in ids]
    fuera = set(a.get("fuera") or [])
    return await _fichas([u for u in ids if u not in fuera], db)


async def _fichas(ids: list[int], db: AsyncSession) -> dict[int, dict]:
    from src.db.users import User

    if not ids:
        return {}
    filas = (await db.execute(select(User).where(User.id.in_(ids)))).scalars().all()  # type: ignore[attr-defined]
    return {
        int(u.id): {
            "nombre": nombre_corto_persona(" ".join(x for x in [u.first_name, u.last_name] if x).strip() or u.username or ""),
            "user_uuid": u.user_uuid or "",
            "avatar": u.avatar_image or "",
        }
        for u in filas
    }


async def _tablas(org_id: int, db: AsyncSession, ahora: Optional[datetime] = None) -> dict:
    hora = ahora or datetime.now(timezone.utc)
    guardado = _CACHE_RANKING.get(org_id)
    if ahora is None and guardado and (hora - guardado[0]).total_seconds() < SEGUNDOS_CACHE:
        return guardado[1]
    a = await ajuste(org_id, db)
    gente = await _participantes(org_id, a, db)
    eventos = await eventos_de(list(gente), org_id, db)
    # La clasificación es la del mes del sorteo (desde diciembre de 2026):
    # antes del 1 de diciembre sale vacía y «empieza el 1 de diciembre».
    mes, semana = mes_del_sorteo(hora), semana_actual(hora)
    por = {"semana": {}, "mes": {}, "siempre": {}}
    totales: dict[int, int] = {}
    stats: dict[int, dict] = {}
    rachas: dict[int, int] = {}
    for uid in gente:
        ev = eventos.get(uid, [])
        r = resumen(ev, mes, semana=semana)
        por["semana"][uid] = r["puntos_semana"]
        por["mes"][uid] = r["puntos_mes"]
        por["siempre"][uid] = r["puntos_total"]
        totales[uid] = r["puntos_total"]
        stats[uid] = stats_del_mes(ev, mes)
        rachas[uid] = racha_semanas(ev, semana)
    # El salón de la fama: los ganadores de cada mes ya terminado.
    fama: list[dict] = []
    anterior = mes_actual(hora)
    for m in reversed(meses_entre(PRIMER_SORTEO, anterior)):
        if m >= anterior:
            continue
        st_m = {uid: stats_del_mes(eventos.get(uid, []), m) for uid in gente}
        g = ganadores(st_m)
        if any(g.values()):
            fama.append({"mes": m, "ganadores": {k: [(uid, int(st_m[uid][k])) for uid in uids] for k, uids in g.items()}})
    datos = {
        "gente": gente,
        "totales": totales,
        "tablas": {k: clasificar(v) for k, v in por.items()},
        "stats": stats,
        "rachas": rachas,
        "fama": fama,
        "hecho": hora.isoformat(),
    }
    if ahora is None:
        _CACHE_RANKING[org_id] = (hora, datos)
    return datos


def _fila(pos: int, uid: int, pts: int, datos: dict, yo: int) -> dict:
    p = datos["gente"].get(uid) or {}
    n = nivel_de(datos["totales"].get(uid, 0))
    return {
        "posicion": pos,
        "user_id": uid,
        "nombre": p.get("nombre") or "Alumno",
        "user_uuid": p.get("user_uuid") or "",
        "avatar": p.get("avatar") or "",
        "puntos": pts,
        "nivel": n["numero"],
        "nivel_nombre": n["nombre"],
        "yo": uid == yo,
    }


async def ranking(user_id: int, org_id: int, db: AsyncSession, ahora: Optional[datetime] = None) -> dict:
    """La clasificación del MES (se empieza de cero cada mes, también la de
    la semana) y dónde va quien pregunta, con cuánto le falta para subir un
    puesto. Solo a quien ve los puntos; a los demás, `{"ve": False}`."""
    if not await lo_ve(user_id, org_id, db):
        return {"ve": False}
    datos = await _tablas(org_id, db, ahora)
    hora = ahora or datetime.now(timezone.utc)
    out: dict[str, Any] = {
        "ve": True,
        "participantes": len(datos["gente"]),
        "mes_nombre": nombre_del_mes(mes_del_sorteo(hora)),
        "reinicia": primer_dia(_mes_siguiente(mes_del_sorteo(hora))),
        # Si la clasificación aún no ha empezado (antes del 1 de diciembre).
        "empieza": primer_dia(mes_del_sorteo(hora)) if mes_del_sorteo(hora) > mes_actual(hora) else "",
    }
    # Los tres premios del mes, con quién va primero y dónde vas tú.
    premios = []
    for c in CATEGORIAS:
        tabla = clasificar({uid: int(st.get(c["clave"]) or 0) for uid, st in datos["stats"].items()})
        lideres = [_fila(pos, uid, val, datos, user_id) for pos, uid, val in tabla if pos == 1][:3]
        mia = next((t for t in tabla if t[1] == user_id), None)
        premios.append({
            "clave": c["clave"], "titulo": c["titulo"], "texto": c["texto"],
            "unidad": list(c["unidad"]),
            "lideres": lideres,
            "yo": {"posicion": mia[0], "valor": mia[2]} if mia else None,
            "subir": para_subir(tabla, user_id),
            # La clasificación entera de este premio (los 10 primeros), con el
            # valor en `puntos` (días o clases, según `unidad`).
            "tabla": {
                "top": [_fila(pos, uid, val, datos, user_id) for pos, uid, val in tabla[:TOP_MES]],
                "con_puntos": len(tabla),
                "yo": _fila(*mia, datos, user_id) if mia else None,
                "subir": para_subir(tabla, user_id),
            },
        })
    out["premios"] = premios
    out["fama"] = [
        {
            "mes": f["mes"],
            "mes_nombre": nombre_del_mes(f["mes"]),
            "ganadores": {
                k: [_fila(1, uid, val, datos, user_id) for uid, val in lista]
                for k, lista in f["ganadores"].items()
            },
        }
        for f in datos["fama"][:12]
    ]
    for k, tabla in datos["tablas"].items():
        limite = TOP_MES if k == "mes" else TOP
        top = [_fila(pos, uid, pts, datos, user_id) for pos, uid, pts in tabla[:limite]]
        mia = next((t for t in tabla if t[1] == user_id), None)
        out[k] = {
            "top": top,
            "con_puntos": len(tabla),
            "yo": _fila(*mia, datos, user_id) if mia else None,
            "subir": para_subir(tabla, user_id),
        }
    return out


async def niveles_de(user_id: int, org_id: int, db: AsyncSession) -> dict:
    """El nivel de cada participante (para el número sobre la foto en la
    comunidad). Solo a quien ve los puntos."""
    if not await lo_ve(user_id, org_id, db):
        return {"ve": False, "niveles": {}}
    datos = await _tablas(org_id, db)
    return {
        "ve": True,
        "niveles": {str(uid): nivel_de(t)["numero"] for uid, t in datos["totales"].items()},
        # 02/12/2026: los puntos de cada uno y el nombre de cada nivel, para
        # que el equipo vea el nivel junto al nombre (Usuarios, la ficha).
        "puntos": {str(uid): int(t) for uid, t in datos["totales"].items()},
        "nombres": {str(n["numero"]): n["nombre"] for n in niveles()},
    }


def _mes_anterior(mes: str) -> str:
    a, m = (int(x) for x in mes.split("-"))
    return f"{a - 1}-12" if m == 1 else f"{a}-{m - 1:02d}"


def _mes_siguiente(mes: str) -> str:
    a, m = (int(x) for x in mes.split("-"))
    return f"{a + (m // 12)}-{m % 12 + 1:02d}"


# ── El panel ─────────────────────────────────────────────────────────────────


async def _personas(org_id: int, ids: Iterable[int], db: AsyncSession) -> dict[int, dict]:
    from src.db.users import User

    ids = [int(i) for i in ids]
    if not ids:
        return {}
    filas = (await db.execute(select(User).where(User.id.in_(ids)))).scalars().all()  # type: ignore[attr-defined]
    return {
        int(u.id): {
            "user_id": int(u.id),
            "nombre": " ".join(x for x in [u.first_name, u.last_name] if x).strip() or u.username or u.email,
            "email": (u.email or "").lower(),
        }
        for u in filas
    }


async def panel(org_id: int, db: AsyncSession, ahora: Optional[datetime] = None) -> dict:
    """Los puntos de todos los alumnos (y de las cuentas de pruebas), el
    ajuste y los sorteos hechos. Solo administradores."""
    from src.services.resenas.resenas import alumnos_de

    mes = mes_actual(ahora)
    msort = mes_del_sorteo(ahora)
    a = await ajuste(org_id, db)
    alumnos = {x["user_id"]: x for x in await alumnos_de(org_id, db)}
    extra = await _personas(org_id, [u for u in a["pruebas"] if u not in alumnos], db)
    todos = {**alumnos, **extra}
    eventos = await eventos_de(list(todos), org_id, db)
    filas = []
    for uid, p in todos.items():
        r = resumen(eventos.get(uid, []), mes)
        rs = resumen(eventos.get(uid, []), msort)
        filas.append({
            "user_id": uid,
            "nombre": p.get("nombre") or "",
            "email": p.get("email") or "",
            "pruebas": uid in a["pruebas"],
            "fuera": uid in (a.get("fuera") or []),
            "alumno": uid in alumnos,
            "puntos_mes": r["puntos_mes"],
            "puntos_total": r["puntos_total"],
            "papeletas": rs["papeletas"],
            "nivel": r["nivel"]["nombre"],
        })
    filas.sort(key=lambda f: (-f["puntos_mes"], -f["puntos_total"], f["nombre"].lower()))
    hechos = await sorteos(org_id, db)
    # El anuncio para Victorias: el último mes ya terminado (desde el primer
    # sorteo), solo con alumnos de verdad (no las cuentas de pruebas).
    anuncio = None
    anterior = _mes_anterior(mes_actual(ahora))
    if anterior >= PRIMER_SORTEO:
        st = {uid: stats_del_mes(eventos.get(uid, []), anterior) for uid in alumnos if uid not in (a.get("fuera") or [])}
        g = ganadores(st)
        sort_mes = next((x for x in hechos if x["mes"] == anterior and not x.get("pruebas")), None)
        anuncio = {
            "mes": anterior,
            "mes_nombre": nombre_del_mes(anterior),
            "texto": texto_anuncio(
                nombre_del_mes(anterior),
                {k: [(nombre_corto_persona(todos[u].get("nombre") or ""), int(st[u][k])) for u in uids] for k, uids in g.items()},
                {"ganador": nombre_corto_persona(sort_mes["ganador"]), "premio": sort_mes["premio"]} if sort_mes else None,
                nombre_del_mes(mes_actual(ahora)),
            ),
        }
    return {
        "anuncio": anuncio,
        "mes": msort,
        "mes_nombre": nombre_del_mes(msort),
        "puntos_mes_nombre": nombre_del_mes(mes),
        "sorteo_el": ultimo_dia_del_mes(msort),
        "ajuste": {**a, "pruebas_personas": [_corto(todos[u]) for u in a["pruebas"] if u in todos]},
        "personas": filas,
        "sorteos": hechos,
        "como": COMO_SE_GANAN,
    }


def _corto(p: dict) -> dict:
    return {"user_id": p.get("user_id"), "nombre": p.get("nombre") or "", "email": p.get("email") or ""}


async def buscar_cuentas(org_id: int, q: str, db: AsyncSession) -> list[dict]:
    """Cualquier cuenta de la escuela por nombre o correo (para «Lo ven en
    pruebas»)."""
    from src.db.user_organizations import UserOrganization
    from src.db.users import User

    q = (q or "").strip().lower()
    if len(q) < 2:
        return []
    filas = (
        await db.execute(
            select(User).join(UserOrganization, UserOrganization.user_id == User.id).where(UserOrganization.org_id == org_id)
        )
    ).scalars().all()
    out = []
    for u in filas:
        nombre = " ".join(x for x in [u.first_name, u.last_name] if x).strip() or u.username or ""
        if q in f"{nombre} {u.email or ''} {u.username or ''}".lower():
            out.append({"user_id": int(u.id), "nombre": nombre, "email": (u.email or "").lower()})
    return out[:15]


async def sorteos(org_id: int, db: AsyncSession) -> list[dict]:
    from src.db.puntos import Sorteo

    filas = (await db.execute(select(Sorteo).where(Sorteo.org_id == org_id))).scalars().all()
    filas = sorted(filas, key=lambda s: s.hecho_at or "", reverse=True)
    return [
        {
            "id": s.id, "mes": s.mes, "mes_nombre": nombre_del_mes(s.mes), "ganador": s.ganador_nombre,
            "ganador_id": s.ganador_id, "papeletas": s.papeletas, "participantes": s.participantes,
            "premio": s.premio, "hecho_at": s.hecho_at, "por": s.por, "pruebas": bool(s.pruebas),
        }
        for s in filas
    ]


async def hacer_sorteo(org_id: int, mes: str, autor: str, db: AsyncSession, azar: Optional[Any] = None) -> dict:
    """El sorteo de un mes. En pruebas, SOLO entre las cuentas de la lista.
    Un mes se sortea una vez de verdad; los de prueba se pueden repetir."""
    from src.db.puntos import Sorteo
    from src.services.resenas.resenas import alumnos_de

    a = await ajuste(org_id, db)
    pruebas = a["para"] != "alumnos"
    if not pruebas:
        ya = (
            await db.execute(select(Sorteo).where(Sorteo.org_id == org_id, Sorteo.mes == mes, Sorteo.pruebas == False))  # noqa: E712
        ).scalars().first()
        if ya is not None:
            raise ValueError(f"El sorteo de {nombre_del_mes(mes)} ya se hizo: le tocó a {ya.ganador_nombre}.")
        ids = [x["user_id"] for x in await alumnos_de(org_id, db)]
    else:
        ids = list(a["pruebas"])
    ids = [u for u in ids if u not in (a.get("fuera") or [])]
    eventos = await eventos_de(ids, org_id, db)
    papeletas = {u: resumen(eventos.get(u, []), mes)["papeletas"] for u in ids}
    ganador = elegir_ganador(papeletas, azar)
    if ganador is None:
        raise ValueError("Nadie tiene papeletas este mes todavía.")
    persona = (await _personas(org_id, [ganador], db)).get(ganador) or {}
    fila = Sorteo(
        org_id=org_id, mes=mes, ganador_id=ganador, ganador_nombre=(persona.get("nombre") or "")[:160],
        papeletas=sum(papeletas.values()), participantes=sum(1 for n in papeletas.values() if n > 0),
        premio=a["premio"], hecho_at=datetime.now(timezone.utc).isoformat(), por=(autor or "")[:120], pruebas=pruebas,
        detalle=json.dumps({str(k): v for k, v in papeletas.items() if v}),
    )
    db.add(fila)
    await db.commit()
    return (await sorteos(org_id, db))[0]
