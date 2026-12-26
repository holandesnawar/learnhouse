"""
Actualizaciones: lo que se va a subir y lo que ya se subió (22/12/2026).

Pedido del usuario: «una parte de developer en la escuela, con todos los mini
cambios y arreglos que te voy diciendo, para subir una vez a la semana todo
junto… con un título que yo conozca… y queda como update real de todo lo que
encontramos cada semana».

Cómo funciona
-------------
- **La lista vive en el código**, en `cambios.json` (al lado): la escribe quien
  programa, en el mismo commit que el cambio. Así nunca dice algo distinto de lo
  que hay hecho.
- **Lo que aún no se ha publicado no está en la escuela que corre**: ese archivo
  se lee de la rama de trabajo en GitHub (`rama`, dentro del propio archivo; la
  variable LEARNHOUSE_RAMA_SEMANA manda). Lo publicado sale del archivo que lleva
  dentro la escuela. Si GitHub no contesta, sale solo lo de dentro y se avisa.
- **Publicado es lo que dice el archivo DE DENTRO**, no el de la rama: mientras
  se despliega, un cambio marcado «publicado» en la rama aún no lo está.
- **Lo que decide el administrador** (dejar algo para la siguiente, no hacerlo,
  una nota, apuntar algo nuevo) va en org_config `actualizaciones`. Quien
  programa no llega a la base de datos: el botón «Copiar para Claude» monta el
  texto para pegarlo en el chat.
- Nada se sube desde aquí: publicar sigue siendo mezclar en `dev` (y `main`).

⚠️ El repositorio es PÚBLICO: en `cambios.json` van títulos que entienda
cualquiera. NUNCA un hueco de seguridad sin cerrar, un nombre de alumno ni nada
privado.

Al publicar: poner `estado: publicado` y `version` a cada cambio que entra,
añadir la versión en `versiones` y mezclar. Cambiar `rama` si la sesión usa otra.
"""

from __future__ import annotations

import json
import os
import re
import time
from datetime import datetime
from pathlib import Path
from typing import Any, Optional

from sqlmodel.ext.asyncio.session import AsyncSession

CLAVE = "actualizaciones"
ARCHIVO = Path(__file__).with_name("cambios.json")
REPO = "holandesnawar/learnhouse"
RUTA = "apps/api/src/services/actualizaciones/cambios.json"
ESTADOS = ("apuntado", "haciendo", "listo", "publicado")
DONDE = ("escuela", "web", "app")
TIPOS = ("nuevo", "mejora", "arreglo")
DECISIONES = ("", "siguiente", "no")
MAX_APUNTES = 100
TOPE_TEXTO = 600
_CACHE_SEG = 60

_cache: dict[str, Any] = {"at": 0.0, "datos": None, "rama": ""}


def _texto(v: Any, tope: int = TOPE_TEXTO) -> str:
    return str(v or "").strip()[:tope]


def limpiar(datos: Any) -> dict:
    """El archivo, con solo lo que se conoce. Uno roto da una lista vacía. Pura."""
    d = datos if isinstance(datos, dict) else {}
    cambios, vistos = [], set()
    for c in d.get("cambios") or []:
        if not isinstance(c, dict):
            continue
        cid, titulo = _texto(c.get("id"), 60), _texto(c.get("titulo"), 140)
        if not cid or not titulo or cid in vistos:
            continue
        vistos.add(cid)
        cambios.append(
            {
                "id": cid,
                "titulo": titulo,
                "que": _texto(c.get("que")),
                "donde": [x for x in (c.get("donde") or []) if x in DONDE],
                "tipo": c.get("tipo") if c.get("tipo") in TIPOS else "mejora",
                "estado": c.get("estado") if c.get("estado") in ESTADOS else "apuntado",
                "version": _texto(c.get("version"), 40),
                "dia": _texto(c.get("dia"), 10),
            }
        )
    versiones = [
        {"id": _texto(v.get("id"), 40), "titulo": _texto(v.get("titulo"), 140), "fecha": _texto(v.get("fecha"), 10)}
        for v in d.get("versiones") or []
        if isinstance(v, dict) and v.get("id")
    ]
    return {"rama": _texto(d.get("rama"), 120), "versiones": versiones, "cambios": cambios}


def leer_ajustes(config: Any) -> dict:
    v = config.get(CLAVE) if isinstance(config, dict) else None
    v = v if isinstance(v, dict) else {}
    dec = v.get("decisiones") if isinstance(v.get("decisiones"), dict) else {}
    return {
        "decisiones": {k: x for k, x in dec.items() if isinstance(x, dict)},
        "apuntes": [a for a in v.get("apuntes") or [] if isinstance(a, dict) and a.get("id")],
    }


def juntar(dentro: Any, rama: Any, ajustes: dict) -> dict:
    """Lo que se enseña. Pura.

    `dentro` = el archivo de la escuela que corre; `rama` = el de la rama de
    trabajo (None si no se ha podido leer).
    """
    a, b = limpiar(dentro), limpiar(rama) if rama is not None else None
    publicados = {c["id"] for c in a["cambios"] if c["estado"] == "publicado"}
    fuente = (b or a)["cambios"]
    dec = ajustes.get("decisiones") or {}
    semana, siguiente, fuera = [], [], []
    for c in fuente:
        if c["id"] in publicados:
            continue
        x = {**c, "version": "", "estado": "listo" if c["estado"] == "publicado" else c["estado"]}
        d = dec.get(c["id"]) or {}
        x["decision"], x["nota"] = d.get("decision") or "", d.get("nota") or ""
        {"siguiente": siguiente, "no": fuera}.get(x["decision"], semana).append(x)
    orden = {"listo": 0, "haciendo": 1, "apuntado": 2}
    for lista in (semana, siguiente, fuera):
        lista.sort(key=lambda x: orden[x["estado"]])
    versiones = []
    for v in sorted(a["versiones"], key=lambda v: v["fecha"], reverse=True):
        suyos = [c for c in a["cambios"] if c["estado"] == "publicado" and c["version"] == v["id"]]
        if suyos:
            versiones.append({**v, "cambios": suyos})
    return {
        "semana": semana,
        "siguiente": siguiente,
        "fuera": fuera,
        "versiones": versiones,
        "apuntes": ajustes.get("apuntes") or [],
        "al_dia": b is not None,
    }


def _rama(dentro: dict) -> str:
    r = (os.environ.get("LEARNHOUSE_RAMA_SEMANA") or dentro.get("rama") or "").strip()
    return r if re.fullmatch(r"[\w./-]{1,120}", r) and ".." not in r else ""


def de_dentro() -> dict:
    try:
        return json.loads(ARCHIVO.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


async def de_la_rama(rama: str) -> Optional[dict]:
    """El archivo en la rama de trabajo. None si no se puede leer."""
    if not rama:
        return None
    if _cache["datos"] is not None and _cache["rama"] == rama and time.monotonic() - _cache["at"] < _CACHE_SEG:
        return _cache["datos"]
    import httpx

    try:
        async with httpx.AsyncClient(timeout=httpx.Timeout(5.0, connect=3.0)) as cliente:
            r = await cliente.get(f"https://raw.githubusercontent.com/{REPO}/{rama}/{RUTA}")
        datos = r.json() if r.status_code == 200 else None
    except (httpx.HTTPError, ValueError):
        datos = None
    if not isinstance(datos, dict):
        return None
    _cache.update(at=time.monotonic(), datos=datos, rama=rama)
    return datos


async def _fila(org_id: int, db_session: AsyncSession):
    from src.services.lecturas.lecturas import _fila as fila

    return await fila(org_id, db_session)


async def listar(org_id: int, db_session: AsyncSession) -> dict:
    ajustes = leer_ajustes((await _fila(org_id, db_session)).config)
    dentro = de_dentro()
    # La conexión a la base de datos se devuelve antes de esperar a GitHub.
    await db_session.commit()
    return juntar(dentro, await de_la_rama(_rama(dentro)), ajustes)


async def _guardar(org_id: int, cambiar, db_session: AsyncSession) -> None:
    fila = await _fila(org_id, db_session)
    config = json.loads(json.dumps(fila.config or {}))
    ajustes = leer_ajustes(config)
    cambiar(ajustes)
    config[CLAVE] = ajustes
    fila.config = config
    fila.update_date = str(datetime.now())
    db_session.add(fila)
    await db_session.commit()


async def decidir(org_id: int, cambio_id: str, decision: str, nota: str, db_session: AsyncSession) -> dict:
    cid = _texto(cambio_id, 60)
    if decision not in DECISIONES or not re.fullmatch(r"[\w-]{1,60}", cid):
        raise ValueError("Eso no vale")
    nota = _texto(nota)

    def cambiar(a: dict) -> None:
        if decision or nota:
            a["decisiones"][cid] = {"decision": decision, "nota": nota}
        else:
            a["decisiones"].pop(cid, None)

    await _guardar(org_id, cambiar, db_session)
    return await listar(org_id, db_session)


async def apuntar(org_id: int, texto: str, por: str, db_session: AsyncSession) -> dict:
    texto = _texto(texto)
    if not texto:
        raise ValueError("Escribe qué quieres cambiar")

    def cambiar(a: dict) -> None:
        if len(a["apuntes"]) >= MAX_APUNTES:
            raise ValueError("Hay demasiadas cosas apuntadas: borra las que ya no hagan falta")
        a["apuntes"].insert(0, {"id": str(time.time_ns()), "texto": texto, "por": por, "at": datetime.now().isoformat()})

    await _guardar(org_id, cambiar, db_session)
    return await listar(org_id, db_session)


async def borrar_apunte(org_id: int, apunte_id: str, db_session: AsyncSession) -> dict:
    def cambiar(a: dict) -> None:
        a["apuntes"] = [x for x in a["apuntes"] if x["id"] != apunte_id]

    await _guardar(org_id, cambiar, db_session)
    return await listar(org_id, db_session)
