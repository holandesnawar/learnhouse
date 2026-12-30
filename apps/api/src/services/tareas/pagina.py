"""
La página «Tareas» (24/12/2026): la tarea de la semana, lo que hay por corregir
y el progreso de cada alumno en los 12 estándares A1, en un solo sitio.

Usuario: «la rúbrica, ¿dónde la encuentro en la escuela?, es como que todo está
perdido… cómo pongo la tarea semanal y que el monitor corrija según la rúbrica
junto con el progreso de cada alumno». Panel → Alumnos → Tareas y
`/equipo/tareas` en la sala de profesores.

- **Las tareas siguen siendo las de siempre** (`tarea_semana` y
  `tarea_entrega`, con su rúbrica de `rubrica.py`): aquí no hay tabla nueva.
  Cuelgan de una clase en directo; de serie la **Masterclass** (la eligen los
  administradores, org_config `rubrica.clase`), que es la que tienen todos los
  alumnos nuevos. Una semana del calendario = la sesión de esa clase de lunes a
  domingo.
- **El banco**: los 16 retos escritos en `services/opdracht/banco.py` (con lo
  que se haya cambiado y revisado en Retos), pasados a las cinco partes de una
  tarea (`tarea_de_reto`). No se toca el reto de la semana, que sigue en pruebas.
- **Quién**: pone la tarea un administrador, o un profe con la rúbrica
  encendida. **El monitor corrige** (también en la Masterclass) y mira el
  progreso; no pone tareas ahí, ni ve dinero, teléfonos ni fichas.
- **Los estándares** (`estado_de`, regla del documento «Estándares A1, rúbrica
  y diploma»): Logrado = 2 pruebas distintas de nivel 2 o 3; En camino = alguna
  prueba; Sin pruebas = ninguna. Las pruebas del 5 al 12 son las tareas
  corregidas con la rúbrica; las del 1 al 4, el último intento terminado de
  cada Luisteren (1 y 2) y Lezen (3 y 4): 80 % = logrado, 60 % = en camino.
- **El alumno** la ve en su Inicio y en la campana (`para_el_alumno`,
  `avisos_de_tarea`) desde el día de la clase. Con la rúbrica apagada, solo los
  administradores y la lista de pruebas (`rubrica.la_ve_como_alumno`).
- **Se entrega hasta el lunes siguiente** (30/12/2026, el usuario): lo pone
  `T.guardar_rubrica_tarea` si la semana no tenía plazo. Se puede cambiar.

Todo se calcula al preguntar: no se guarda ningún estado.
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Any, Iterable, Optional

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.courses.courses import Course
from src.db.tareas import TareaEntrega, TareaSemana
from src.services.tareas import rubrica as R
from src.services.tareas import tareas as T

#: Las secciones de cada lección que prueban los estándares de entender.
EJERCICIOS = {"luisteren": [1, 2], "lezen": [3, 4]}
#: La marca de «a medias» que pone el navegador (lib/exercises-app/lastAttempts.ts).
A_MEDIAS = "__parcial__"
#: Cuántas semanas con tarea se enseñan en Progreso.
SEMANAS_A_LA_VISTA = 8


# ── Lo puro (con test) ──────────────────────────────────────────────────────


def lunes_de(dia: str) -> str:
    try:
        d = date.fromisoformat(str(dia or "")[:10])
    except ValueError:
        return ""
    return (d - timedelta(days=d.weekday())).isoformat()


def tarea_de_reto(reto: dict) -> dict:
    """Un reto del banco, con las cinco partes de una tarea semanal (la versión
    completa; el formato dice también lo que basta si acaba de empezar)."""
    escrito, hablado = reto.get("tipo") == "escrito", reto.get("tipo") == "conversacion"
    dur = reto.get("duracion") or {}
    larga, corta = str(dur.get("completa") or "").strip(), str(dur.get("facil") or "").strip()
    if hablado:
        incluir = [f"Te dicen «{t.get('nl')}» ({t.get('es')}) → {t.get('pide')}" for t in reto.get("turnos") or []]
        formato = f"Nota de voz: {larga}"
    else:
        incluir = [str(p.get("texto") or "") for p in reto.get("puntos") or []]
        formato = f"Mensaje de {larga} y una nota de voz leyéndolo" if escrito else f"Nota de voz de {larga}"
    # Más puntos de los que caben: el último junta los que sobran.
    if len(incluir) > R.MAX_INCLUIR:
        fijos, resto = incluir[: R.MAX_INCLUIR - 1], incluir[R.MAX_INCLUIR - 1 :]
        incluir = fijos + [" · ".join(resto)]
    if corta and corta != larga:
        formato += f" (si acabas de empezar, {corta})"
    return {
        **R.limpiar_tarea(
            {
                "tipo": "escrita" if escrito else "interaccion" if hablado else "oral",
                "estandares": reto.get("estandares") or [],
                "situacion": reto.get("situacion") or "",
                "incluir": incluir,
                "formato": formato,
                "frases": [f"{f.get('nl')} ({f.get('es')})" if f.get("es") else str(f.get("nl") or "") for f in reto.get("frases") or []],
                "clave": reto.get("clave") or "",
            }
        )
    }


def nivel_de_ejercicios(score: Any, total: Any) -> Optional[int]:
    """80 % o más = 2 (logrado); 60-79 % = 1 (en camino); menos, 0."""
    try:
        s, t = int(score), int(total)
    except (TypeError, ValueError):
        return None
    if t <= 0:
        return None
    pct = 100 * s / t
    return 2 if pct >= 80 else 1 if pct >= 60 else 0


def prueba_de_ejercicio(clave: str, score: Any, total: Any, fallos: Any, fecha: str) -> Optional[dict]:
    """Un intento de Luisteren o Lezen, como prueba. None si no lo es (otra
    sección, a medias o sin preguntas)."""
    leccion, _, seccion = str(clave or "").rpartition("-")
    if seccion not in EJERCICIOS or not leccion or A_MEDIAS in (fallos or []):
        return None
    nivel = nivel_de_ejercicios(score, total)
    if nivel is None:
        return None
    return {
        "de": seccion,
        "leccion": leccion,
        "estandares": EJERCICIOS[seccion],
        "nivel": nivel,
        "nota": f"{int(score)}/{int(total)}",
        "fecha": str(fecha or "")[:10],
    }


def estado_de(niveles: Iterable[int]) -> str:
    """De las pruebas de un estándar a su estado."""
    lista = list(niveles)
    if sum(1 for n in lista if n >= 2) >= 2:
        return "logrado"
    return "en-camino" if lista else "sin-pruebas"


def estandares_de(pruebas: Iterable[dict]) -> dict[str, str]:
    """{«1»: estado, … «12»: estado}."""
    niveles: dict[int, list[int]] = {n: [] for n in R.NUMEROS}
    for p in pruebas:
        for n in p.get("estandares") or []:
            if n in niveles:
                niveles[n].append(int(p.get("nivel") or 0))
    return {str(n): estado_de(niveles[n]) for n in sorted(niveles)}


def elegir_clase(clases: list[dict], guardada: str) -> Optional[dict]:
    """La clase de la que cuelgan las tareas: la elegida; si no, la
    Masterclass; si no, la primera."""
    from src.services.equipo.monitores import es_masterclass

    limpia = T.uuid_curso(guardada or "")
    return (
        next((c for c in clases if limpia and c["uuid"] == limpia), None)
        or next((c for c in clases if es_masterclass(c["nombre"])), None)
        or (clases[0] if clases else None)
    )


def tarjeta_del_alumno(filas: Iterable[dict], hoy: str) -> Optional[dict]:
    """De sus tareas (ya abiertas), la que toca enseñar en el Inicio: una
    corrección sin ver, si no la que falta por entregar (la que antes acaba) y
    si no la que ya entregó y sigue en plazo."""
    lista = list(filas)
    sin_ver = [f for f in lista if f["estado"] == "corregida" and not f["vista"]]
    if sin_ver:
        return max(sin_ver, key=lambda f: f["corregida_at"])
    en_plazo = [f for f in lista if f["limite"] >= hoy]
    pendientes = [f for f in en_plazo if f["estado"] == "pendiente"]
    if pendientes:
        return min(pendientes, key=lambda f: f["limite"])
    entregadas = [f for f in en_plazo if f["estado"] == "entregada"]
    return entregadas[0] if entregadas else None


# ── La clase de las tareas ──────────────────────────────────────────────────


async def clase_de_las_tareas(org_id: int, db: AsyncSession) -> tuple[Optional[dict], list[dict]]:
    clases = await T.clases_en_directo(org_id, db)
    cfg = await R.config(org_id, db)
    return elegir_clase(clases, cfg.get("clase") or ""), clases


async def _banco(org_id: int, db: AsyncSession) -> list[dict]:
    """Los retos escritos, como tareas, con si un nativo los ha revisado. Lee lo
    que se haya cambiado en Retos; lo que aún no se ha copiado, del código."""
    from src.db.opdracht import Opdracht
    from src.services.opdracht import opdracht as O
    from src.services.opdracht.banco import BANCO

    filas = (await db.execute(select(Opdracht).where(Opdracht.org_id == org_id))).scalars().all()
    copiados = {f.clave: O._reto_dict(f) for f in filas}
    salida = []
    for r in BANCO:
        reto = copiados.get(r["clave"]) or {**r, "revisado_por": ""}
        salida.append(
            {
                "clave": r["clave"],
                "titulo": reto.get("titulo") or r["titulo"],
                "tema": reto.get("nl") or r.get("nl") or "",
                "modulo": reto.get("modulo") or r.get("modulo") or 0,
                "revisado_por": reto.get("revisado_por") or "",
                "tarea": tarea_de_reto({**r, **reto}),
            }
        )
    return salida


async def _cuentas(ids: list[int], db: AsyncSession) -> dict[int, dict[str, int]]:
    """Entregadas y corregidas de cada semana."""
    salida: dict[int, dict[str, int]] = {}
    for e in await T._entregas(ids, db):
        c = salida.setdefault(e.tarea_id, {"entregadas": 0, "corregidas": 0})
        c["entregadas"] += 1
        c["corregidas"] += int(e.estado == "corregida")
    return salida


async def semana(org_id: int, lunes: str, poner: bool, db: AsyncSession) -> dict:
    """«Esta semana»: la sesión de esa semana con su tarea y, a quien la puede
    poner, el banco."""
    from src.services.panel.tandas import hoy_nl

    hoy = hoy_nl()
    lunes = lunes_de(lunes) or lunes_de(hoy)
    domingo = (date.fromisoformat(lunes) + timedelta(days=6)).isoformat()
    clase, clases = await clase_de_las_tareas(org_id, db)
    if clase is None:
        return {"hoy": hoy, "lunes": lunes, "clase": None, "clases": [], "sesiones": [], "banco": [], "alumnos": 0, "dia": ""}
    course = await T.curso_de(clase["uuid"], db)
    todas = await T.semanas_de(org_id, clase["uuid"], db)
    de_la_semana = sorted((s for s in todas if lunes <= (s.fecha or "") <= domingo), key=lambda s: s.fecha)
    cuentas = await _cuentas([s.id for s in de_la_semana if s.id], db)
    sesiones = [
        {
            **{k: v for k, v in T._semana_dict(s).items() if k in ("id", "tema", "fecha", "limite", "fecha_limite", "enunciado", "tiene_tarea")},
            "abierta": T.abierta(s.fecha, hoy),
            "rubrica": R.leer_tarea(s.rubrica),
            **(cuentas.get(s.id or 0) or {"entregadas": 0, "corregidas": 0}),
        }
        for s in de_la_semana
    ]
    # Cuándo se puso cada tarea del banco (para no repetirla sin querer).
    usadas: dict[str, str] = {}
    for s in todas:
        clave = R.leer_tarea(s.rubrica).get("clave")
        if clave and s.fecha > usadas.get(clave, ""):
            usadas[clave] = s.fecha
    return {
        "hoy": hoy,
        "lunes": lunes,
        "clase": clase,
        "clases": clases,
        "sesiones": sesiones,
        "alumnos": len(await T.alumnos_del_curso(org_id, course, db)) if course else 0,
        # El día en que se suele dar, para crear la sesión si falta.
        "dia": T.dia_habitual(s.fecha for s in todas),
        "banco": [{**b, "usada": usadas.get(b["clave"], "")} for b in await _banco(org_id, db)] if poner else [],
    }


async def elegir(org_id: int, course_uuid: str, db: AsyncSession) -> dict:
    clases = await T.clases_en_directo(org_id, db)
    limpia = T.uuid_curso(course_uuid)
    if not any(c["uuid"] == limpia for c in clases):
        raise T.TareaError("Esa clase no existe", 404)
    await R.poner_clase(org_id, limpia, db)
    return {"ok": True, "clase": limpia}


# ── El progreso ─────────────────────────────────────────────────────────────


async def progreso(org_id: int, db: AsyncSession) -> dict:
    """Una fila por alumno de la clase: sus notas semana a semana y los 12
    estándares, con las pruebas que hay detrás. Sin correo ni teléfono."""
    from src.db.exercise_attempts import ExerciseAttempt
    from src.services.panel.tandas import hoy_nl

    hoy = hoy_nl()
    clase, _ = await clase_de_las_tareas(org_id, db)
    course = await T.curso_de(clase["uuid"], db) if clase else None
    if course is None:
        return {"hoy": hoy, "clase": None, "semanas": [], "alumnos": []}
    con_tarea = sorted(
        (s for s in await T.semanas_de(org_id, clase["uuid"], db) if R.leer_tarea(s.rubrica) and T.abierta(s.fecha, hoy)),
        key=lambda s: s.fecha,
    )
    a_la_vista = con_tarea[-SEMANAS_A_LA_VISTA:]
    alumnos = await T.alumnos_del_curso(org_id, course, db)
    ids = [a["user_id"] for a in alumnos]
    pruebas: dict[int, list[dict]] = {i: [] for i in ids}
    notas: dict[int, dict[int, dict]] = {i: {} for i in ids}
    if ids:
        # Todas sus tareas corregidas con la rúbrica, de cualquier clase.
        filas = (
            await db.execute(
                select(TareaEntrega, TareaSemana)
                .join(TareaSemana, TareaSemana.id == TareaEntrega.tarea_id)
                .where(TareaSemana.org_id == org_id, TareaEntrega.user_id.in_(ids))  # type: ignore[attr-defined]
            )
        ).all()
        for e, s in filas:
            p = R.leer_puntos(e.rubrica) if e.estado == "corregida" else {}
            notas[e.user_id][s.id or 0] = {"estado": e.estado, "entrega_id": e.id, "total": p.get("total"), "nivel": p.get("nivel")}
            if p.get("nivel") is not None:
                pruebas[e.user_id].append(
                    {
                        "de": "tarea",
                        "titulo": s.tema or "Tarea de la semana",
                        "entrega_id": e.id,
                        "estandares": p["estandares"],
                        "nivel": p["nivel"],
                        "nota": f"{p['total']}/12",
                        "fecha": s.fecha,
                        "por": p["por"],
                    }
                )
        intentos = (
            await db.execute(select(ExerciseAttempt).where(ExerciseAttempt.user_id.in_(ids)))  # type: ignore[attr-defined]
        ).scalars().all()
        for i in intentos:
            p = prueba_de_ejercicio(i.section_key, i.score, i.total, i.failed_labels, i.date)
            if p:
                pruebas[i.user_id].append(p)
    salida = []
    for a in alumnos:
        uid, entro = a["user_id"], str(a["entro"] or "")[:10]
        suyas = sorted(pruebas[uid], key=lambda p: p["fecha"], reverse=True)
        est = estandares_de(suyas)
        # Las de antes de entrar no le tocaban.
        le_tocan = [s for s in con_tarea if T.limite_de(s.fecha, s.fecha_limite) >= entro]
        salida.append(
            {
                "user_id": uid,
                "nombre": a["nombre"],
                "grupos": a["grupos"],
                "entro": entro,
                "notas": {
                    str(s.id): notas[uid].get(s.id or 0)
                    or {"estado": "pendiente" if s in le_tocan and T.limite_de(s.fecha, s.fecha_limite) >= hoy else "sin-entregar" if s in le_tocan else "no-tocaba"}
                    for s in a_la_vista
                },
                "entregadas": sum(1 for s in le_tocan if (s.id or 0) in notas[uid]),
                "de": len(le_tocan),
                "estandares": est,
                "logrados": sum(1 for v in est.values() if v == "logrado"),
                "pruebas": suyas,
            }
        )
    return {
        "hoy": hoy,
        "clase": clase,
        "semanas": [{"id": s.id, "fecha": s.fecha, "tema": s.tema, "estandares": R.leer_tarea(s.rubrica).get("estandares") or []} for s in a_la_vista],
        "alumnos": salida,
    }


# ── El alumno ───────────────────────────────────────────────────────────────


async def _suyas(org_id: int, user_id: int, db: AsyncSession) -> list[dict]:
    """Sus tareas con rúbrica ya abiertas de las últimas 3 semanas, de las
    clases que ve. Con la rúbrica apagada, solo para quien la está probando."""
    from src.services.panel.tandas import hoy_nl

    if not await R.la_ve_como_alumno(user_id, org_id, db):
        return []
    hoy = hoy_nl()
    desde = (date.fromisoformat(hoy) - timedelta(days=T.DIAS_AVISO)).isoformat()
    semanas = [
        s
        for s in (
            await db.execute(
                select(TareaSemana).where(
                    TareaSemana.org_id == org_id, TareaSemana.rubrica != "", TareaSemana.fecha >= desde, TareaSemana.fecha <= hoy
                )
            )
        ).scalars().all()
        if R.leer_tarea(s.rubrica)
    ]
    ve: dict[str, Optional[Course]] = {}
    for u in {s.course_uuid for s in semanas}:
        course = await T.curso_de(u, db)
        ve[u] = course if course is not None and await T._ve_el_curso(user_id, course, db) else None
    semanas = [s for s in semanas if ve[s.course_uuid] is not None]
    entregas = {e.tarea_id: e for e in await T._entregas([s.id for s in semanas if s.id], db, [user_id])}
    entro = await T._dia_de_entrada(user_id, org_id, db) if semanas else ""
    salida = []
    for s in semanas:
        e, limite = entregas.get(s.id or 0), T.limite_de(s.fecha, s.fecha_limite)
        if e is None and entro and limite < entro:
            continue
        t = R.leer_tarea(s.rubrica)
        salida.append(
            {
                "tarea_id": s.id,
                "tema": s.tema,
                "situacion": t["situacion"],
                "formato": t["formato"],
                "fecha": s.fecha,
                "limite": limite,
                "estado": e.estado if e else "pendiente",
                "vista": bool(e and e.vista_at),
                "corregida_at": (e.corregida_at if e else "") or "",
                "corregida_por": (e.corregida_por if e else "") or "",
            }
        )
    return salida


async def para_el_alumno(org_id: int, user_id: int, db: AsyncSession) -> dict:
    from src.services.panel.tandas import hoy_nl

    hoy = hoy_nl()
    return {"hoy": hoy, "tarea": tarjeta_del_alumno(await _suyas(org_id, user_id, db), hoy)}


async def avisos_de_tarea(org_id: int, user_id: int, db: AsyncSession) -> list[dict]:
    """La campana: la tarea de la semana, desde el día de la clase hasta que la
    entrega o se acaba el plazo. La corrección ya avisa aparte."""
    from src.services.panel.tandas import hoy_nl

    hoy = hoy_nl()
    return [
        {
            "id": f"tarea-semana:{t['tarea_id']}",
            "kind": "tarea",
            "title": "Ya tienes la tarea de la semana" + (f": {t['tema']}" if t["tema"] else ""),
            "excerpt": f"Entrégala hasta el {T.dia_largo(t['limite'])}. Te la devolvemos corregida.",
            "url": f"/tarea/{t['tarea_id']}",
            "date": f"{t['fecha']}T07:00:00+00:00",
        }
        for t in await _suyas(org_id, user_id, db)
        if t["estado"] == "pendiente" and t["limite"] >= hoy
    ]
