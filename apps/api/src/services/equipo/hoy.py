"""
«Lo que tienes que hacer», en Trabajo → Hoy (23/12/2026).

Usuario: «creo que no está muy claro lo que tienen que hacer… ¿no se pueden
asignar tareas para que les salga en su inicio? Si les asigno procesos también
lo pueden ver… todos tienen asignado mínimo un módulo de la siguiente
formación, por lo que debería salir como tarea, obviamente».

Todo eso ya se podía asignar, pero cada cosa vivía en su página y Hoy solo
enseñaba las clases. Aquí se junta, sin tabla nueva:

- **Sus módulos**: los tableros compartidos con esa persona con «Puede editar»
  (`prod_tablero.compartido`). Con cuánto lleva hecho y la siguiente tarjeta.
  Un tablero «oculto» (la revisión de otro) o de solo ver no es suyo.
- **Sus tareas**: las tarjetas con su nombre. Las de uno de sus módulos ya
  cuentan en la barra del módulo: de esas solo salen las que le ha puesto otra
  persona (un encargo).
- **Procesos por leer**: los asignados que aún no ha leído o que han cambiado.
- **Reuniones** (28/12): las que esperan su respuesta, las que puede cerrar ya y las
  de los próximos 7 días.
- **Pasos con alumnos** (28/12): los que tiene puestos en Seguimiento (`pasos.py`).
- **Por corregir**: tareas semanales y retos que esperan a un profe.

Las clases las pone la pantalla (ya las tiene leídas). El administrador recibe
además `equipo`: lo mismo de cada persona, para ver quién tiene qué y asignar.
"""

from __future__ import annotations

import logging
from datetime import date
from typing import Any, Iterable

from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

PESO = {"en_marcha": 0, "por_hacer": 1}


def _por_orden(tarjetas: Iterable[dict], columnas: list[dict]) -> list[dict]:
    """Lo que toca antes: lo que tiene fecha (la más cercana), luego lo que ya
    está en marcha y luego el orden del tablero."""
    sitio = {c["id"]: i for i, c in enumerate(sorted(columnas, key=lambda c: (float(c.get("orden") or 0), int(c.get("id") or 0))))}
    return sorted(tarjetas, key=lambda t: (t.get("vence") or "9999", PESO.get(t["estado"], 2), sitio.get(t["columna_id"], 99), float(t.get("orden") or 0), t["id"]))


def modulo_de(tablero: dict, tarjetas: list[dict], columnas: list[dict], hoy: str) -> dict:
    """Pura, con test. Un tablero como módulo: cuánto lleva y qué sigue."""
    faltan = [t for t in tarjetas if t["estado"] != "hecho"]
    sigue = _por_orden(faltan, columnas)[:1]
    return {
        "id": tablero["id"],
        "titulo": tablero["titulo"],
        "curso": tablero.get("curso", ""),
        "color": tablero.get("color", ""),
        "total": len(tarjetas),
        "hechas": len(tarjetas) - len(faltan),
        "vencidas": sum(1 for t in faltan if t.get("vence") and t["vence"][:10] < hoy),
        "siguiente": {"id": sigue[0]["id"], "titulo": sigue[0]["titulo"], "vence": sigue[0].get("vence") or "", "estado": sigue[0]["estado"]} if sigue else None,
    }


def es_su_modulo(compartidos: list[dict], user_id: int) -> bool:
    """Pura: el tablero está a su cargo (compartido con ella para editar)."""
    return any(int(c["id"]) == user_id and c.get("editar", True) and not c.get("oculto") for c in compartidos)


def se_la_han_puesto(tarjeta: dict, user_id: int) -> bool:
    """Pura: tiene su nombre y se lo puso otra persona."""
    return any(int(a.get("id") or 0) == user_id and int(a.get("por_id") or 0) not in (0, user_id) for a in tarjeta.get("asignados") or [])


async def _trabajo(org_id: int, ids: list[int], db: AsyncSession) -> dict[int, dict]:
    """{user_id: {modulos, tareas}} de cada persona, con una sola lectura."""
    from src.db.produccion import ProdColumna, ProdCurso, ProdTablero, ProdTarjeta
    from src.services.produccion.compartir import acceso_de, compartidos
    from src.services.produccion.tableros import _todas, columna_dict, es_mia, estado_de, tarjeta_resumen

    hoy = date.today().isoformat()
    cursos = {c.id: c for c in await _todas(db, ProdCurso, ProdCurso.org_id == org_id) if not c.archivado}
    tableros = sorted(
        (t for t in await _todas(db, ProdTablero, ProdTablero.org_id == org_id) if not t.archivado and t.curso_id in cursos),
        key=lambda t: (cursos[t.curso_id].orden, t.curso_id, t.orden, t.id),
    )
    columnas: dict[int, list[dict]] = {}
    for c in await _todas(db, ProdColumna, ProdColumna.org_id == org_id):
        columnas.setdefault(c.tablero_id, []).append(columna_dict(c))
    tarjetas: dict[int, list[dict]] = {}
    for x in await _todas(db, ProdTarjeta, ProdTarjeta.org_id == org_id, ProdTarjeta.archivada == False):  # noqa: E712
        d = tarjeta_resumen(x)
        d["estado"] = estado_de(d, columnas.get(x.tablero_id, []))
        tarjetas.setdefault(x.tablero_id, []).append(d)
    salida: dict[int, dict] = {}
    for uid in ids:
        modulos, tareas = [], []
        for t in tableros:
            con = compartidos(t)
            suyas = tarjetas.get(t.id, [])
            suyo = es_su_modulo(con, uid)
            if suyo:
                modulos.append(modulo_de({"id": t.id, "titulo": t.titulo, "curso": cursos[t.curso_id].nombre, "color": t.color}, suyas, columnas.get(t.id, []), hoy))
            for d in suyas:
                if d["estado"] != "hecho" and (se_la_han_puesto(d, uid) if suyo else es_mia(d, uid)) and acceso_de(t, uid, True, False):
                    tareas.append(
                        {
                            "id": d["id"], "titulo": d["titulo"], "vence": d["vence"], "estado": d["estado"], "tablero": t.titulo,
                            "vencida": bool(d["vence"] and d["vence"][:10] < hoy),
                        }
                    )
        tareas.sort(key=lambda x: (x["vence"] or "9999", PESO.get(x["estado"], 2), x["id"]))
        salida[uid] = {"modulos": modulos, "tareas": tareas}
    return salida


def procesos_por_leer(filas: Iterable[Any], user_id: int) -> list[dict]:
    from src.services.equipo.procesos import asignados_de, estado_lectura

    out = []
    for d in filas:
        if user_id not in asignados_de(d):
            continue
        como = estado_lectura(d, user_id)
        if como != "leido":
            out.append({"id": d.id, "titulo": d.titulo, "cambiado": como == "cambiado"})
    return out


async def _por_corregir(org_id: int, user_id: int, monitor: bool, db: AsyncSession) -> list[dict]:
    """Lo que espera a un profe. El monitor no corrige. En blando."""
    if monitor:
        return []
    out: list[dict] = []
    try:
        from src.services.tareas.tareas import por_corregir

        n = len(await por_corregir(org_id, db, admin=False))
        if n:
            out.append({"que": "tareas", "n": n, "url": "/seguimiento"})
    except Exception as exc:  # noqa: BLE001
        logger.warning("Hoy: no se han podido contar las tareas por corregir. %s", exc)
    try:
        from src.services.opdracht import opdracht as O

        if (await O.acceso(user_id, org_id, db))["corrige"]:
            n = len(await O.pendientes(org_id, db))
            if n:
                out.append({"que": "retos", "n": n, "url": "/equipo/retos"})
    except Exception as exc:  # noqa: BLE001
        logger.warning("Hoy: no se han podido contar los retos por corregir. %s", exc)
    return out


async def _reuniones(org_id: int, user_id: int, db: AsyncSession) -> list[dict]:
    from src.services.equipo import reuniones as R

    try:
        from datetime import timedelta

        ahora = R.ahora_utc()
        out = []
        for r in (await R.listar(org_id, user_id, False, db))["reuniones"]:
            empieza = R.momento(r["inicio"])
            if empieza and not ahora - timedelta(minutes=r["duracion"]) < empieza < ahora + timedelta(days=7):
                if not r["me_toca"]:
                    continue
            listos = r["estado"] == "propuesta" and r["mia"] and all(p["contestado"] for p in r["personas"])
            if r["estado"] == "propuesta" and not r["me_toca"] and not listos:
                continue
            out.append({"id": r["id"], "titulo": r["titulo"], "de": r["creado_por"], "me_toca": r["me_toca"], "elegir": listos, "cuando": R.dia_y_hora(r["inicio"])})
        return out
    except Exception as exc:  # noqa: BLE001
        logger.warning("Hoy: no se han podido leer las reuniones. %s", exc)
        return []


async def _pasos(org_id: int, user_id: int, db: AsyncSession) -> list[dict]:
    from src.services.equipo import pasos

    try:
        return await pasos.de_una_persona(org_id, user_id, db)
    except Exception as exc:  # noqa: BLE001
        logger.warning("Hoy: no se han podido leer los pasos con alumnos. %s", exc)
        return []


async def resumen(org_id: int, user_id: int, admin: bool, monitor: bool, db: AsyncSession) -> dict:
    from src.services.equipo import procesos as P
    from src.services.equipo.equipo import miembros

    gente = await miembros(org_id, db) if admin else []
    trabajo = await _trabajo(org_id, [user_id, *[m["id"] for m in gente if m["id"] != user_id]], db)
    filas = await P._filas(org_id, db)
    salida: dict = {
        "yo": {**trabajo[user_id], "procesos": procesos_por_leer(filas, user_id), "corregir": await _por_corregir(org_id, user_id, monitor, db), "reuniones": await _reuniones(org_id, user_id, db), "pasos": await _pasos(org_id, user_id, db)}
    }
    if admin:
        salida["equipo"] = [{**m, **trabajo[m["id"]], "procesos": procesos_por_leer(filas, m["id"])} for m in gente if m["id"] != user_id]
    return salida


async def asignar_modulo(org_id: int, tablero_id: int, persona_id: int, si: bool, autor: Any, db: AsyncSession) -> None:
    """Poner (o quitar) un módulo a una persona sin tocar al resto de la lista."""
    from src.services.equipo.equipo import EquipoError, miembros
    from src.services.produccion import compartir as CO
    from src.services.produccion.tableros import ProduccionError, _tablero

    try:
        t = await _tablero(org_id, tablero_id, db)
        if si and persona_id not in {m["id"] for m in await miembros(org_id, db)}:
            raise EquipoError("Esa persona no está en el equipo")
        lista = [c for c in CO.compartidos(t) if int(c["id"]) != persona_id]
        if si:
            lista.append({"id": persona_id, "editar": True, "oculto": False})
        await CO.compartir(org_id, tablero_id, None, lista, autor, db)
    except ProduccionError as exc:
        raise EquipoError(exc.mensaje, exc.status) from exc
