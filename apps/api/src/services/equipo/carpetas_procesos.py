"""
Las carpetas de Procesos, a gusto de quien dirige (16/12/2026).

Pedido: "no puedo crear carpetas por mí mismo y ordenar mejor como quiera yo,
más libertad". Hasta ahora una carpeta solo existía mientras tuviera un proceso
dentro (es la `seccion` del proceso, escrita como ruta con «/»: «Alumnos /
Atención al alumno»).

Ahora además:
- **Carpetas vacías**: se guardan en org_config `procesos_carpetas` (lista de
  rutas). Una carpeta sale si está ahí O si algún proceso vive dentro.
- **Cambiar el nombre** de una carpeta (o moverla dentro de otra: es lo mismo,
  cambiar su ruta) cambia la `seccion` de todos los procesos de dentro y de sus
  subcarpetas, y las rutas guardadas.
- **Borrar** una carpeta: solo si no tiene procesos dentro (se mueven o se
  borran antes). Se van también sus subcarpetas vacías.
- **Mover un proceso** a otra carpeta es cambiar su `seccion` (la ruta de
  siempre, `PUT /manual/{id}`).

Sin tabla nueva. Lo hacen los administradores (lo mira el router).
"""

from __future__ import annotations

import re

from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.equipo import EquipoDocumento
from src.db.organization_config import OrganizationConfig
from src.services.equipo.equipo import EquipoError

CLAVE = "procesos_carpetas"
SEPARADOR = " / "
MAX = 80


def partes(ruta: str | None) -> list[str]:
    return [re.sub(r"\s+", " ", p).strip() for p in (ruta or "").split("/") if p.strip()]


def limpiar(ruta: str | None) -> str:
    """«alumnos/  Consultas » → «alumnos / Consultas»."""
    return SEPARADOR.join(partes(ruta))


def _clave(ruta: str) -> str:
    return limpiar(ruta).lower()


def dentro_de(seccion: str | None, ruta: str) -> bool:
    """¿La carpeta `seccion` es `ruta` o está dentro de ella? (sin mayúsculas)"""
    a, b = partes(seccion), partes(ruta)
    if not b or len(a) < len(b):
        return False
    return [x.lower() for x in a[: len(b)]] == [x.lower() for x in b]


def cambiar_prefijo(seccion: str | None, de: str, a: str) -> str:
    """La ruta de `seccion` con la parte de `de` cambiada por `a`."""
    resto = partes(seccion)[len(partes(de)) :]
    return SEPARADOR.join(partes(a) + resto)


async def _config(org_id: int, db_session: AsyncSession) -> OrganizationConfig | None:
    return (
        await db_session.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))
    ).scalars().first()


def _guardadas(fila: OrganizationConfig | None) -> list[str]:
    config = fila.config if fila and isinstance(fila.config, dict) else {}
    vistas: dict[str, str] = {}
    for r in config.get(CLAVE) or []:
        if isinstance(r, str) and limpiar(r):
            vistas.setdefault(_clave(r), limpiar(r))
    return list(vistas.values())


async def _escribir(fila: OrganizationConfig | None, org_id: int, rutas: list[str], db_session: AsyncSession) -> None:
    if fila is None:
        fila = OrganizationConfig(org_id=org_id, config={}, creation_date="", update_date="")
    config = fila.config if isinstance(fila.config, dict) else {}
    unicas: dict[str, str] = {}
    for r in rutas:
        if limpiar(r):
            unicas.setdefault(_clave(r), limpiar(r))
    fila.config = {**config, CLAVE: sorted(unicas.values(), key=str.lower)}
    flag_modified(fila, "config")
    db_session.add(fila)


async def _docs(org_id: int, db_session: AsyncSession) -> list[EquipoDocumento]:
    return list(
        (await db_session.execute(select(EquipoDocumento).where(EquipoDocumento.org_id == org_id))).scalars().all()
    )


async def listar(org_id: int, db_session: AsyncSession) -> list[str]:
    """Las carpetas guardadas a mano (vacías o no). Las de los procesos las
    saca la pantalla de los propios procesos."""
    return _guardadas(await _config(org_id, db_session))


async def crear(org_id: int, ruta: str, db_session: AsyncSession) -> list[str]:
    r = limpiar(ruta)
    if not r:
        raise EquipoError("Ponle un nombre a la carpeta")
    if len(r) > MAX:
        raise EquipoError(f"Como mucho {MAX} letras contando las carpetas de encima")
    fila = await _config(org_id, db_session)
    rutas = _guardadas(fila)
    if _clave(r) in {_clave(x) for x in rutas}:
        raise EquipoError("Ya hay una carpeta con ese nombre ahí", 409)
    rutas.append(r)
    await _escribir(fila, org_id, rutas, db_session)
    await db_session.commit()
    return await listar(org_id, db_session)


async def renombrar(org_id: int, de: str, a: str, db_session: AsyncSession) -> list[str]:
    """Cambia la ruta de una carpeta: su nombre o dónde está. Arrastra todo lo
    de dentro."""
    vieja, nueva = limpiar(de), limpiar(a)
    if not vieja or not nueva:
        raise EquipoError("Falta el nombre de la carpeta")
    if len(nueva) > MAX:
        raise EquipoError(f"Como mucho {MAX} letras contando las carpetas de encima")
    if _clave(vieja) == _clave(nueva) and vieja == nueva:
        return await listar(org_id, db_session)
    if dentro_de(nueva, vieja) and _clave(vieja) != _clave(nueva):
        raise EquipoError("Una carpeta no puede ir dentro de sí misma")
    docs = await _docs(org_id, db_session)
    fila = await _config(org_id, db_session)
    rutas = _guardadas(fila)
    # No pisar otra carpeta que ya exista con ese nombre (salvo cambiar mayúsculas).
    ocupadas = {_clave(x) for x in rutas} | {_clave(d.seccion or "") for d in docs if d.seccion}
    ocupadas |= {_clave(SEPARADOR.join(partes(d.seccion)[: i + 1])) for d in docs for i in range(len(partes(d.seccion)))}
    if _clave(nueva) != _clave(vieja) and _clave(nueva) in ocupadas:
        raise EquipoError("Ya hay una carpeta con ese nombre ahí", 409)
    for d in docs:
        if dentro_de(d.seccion, vieja):
            nueva_seccion = cambiar_prefijo(d.seccion, vieja, nueva)
            if len(nueva_seccion) > MAX:
                raise EquipoError(f"«{d.titulo}» se quedaría con una ruta de más de {MAX} letras")
            d.seccion = nueva_seccion
            db_session.add(d)
    nuevas = [cambiar_prefijo(r, vieja, nueva) if dentro_de(r, vieja) else r for r in rutas]
    if not any(_clave(r) == _clave(nueva) for r in nuevas):
        nuevas.append(nueva)
    await _escribir(fila, org_id, nuevas, db_session)
    await db_session.commit()
    return await listar(org_id, db_session)


async def borrar(org_id: int, ruta: str, db_session: AsyncSession) -> list[str]:
    r = limpiar(ruta)
    if not r:
        raise EquipoError("Falta la carpeta")
    dentro = [d for d in await _docs(org_id, db_session) if dentro_de(d.seccion, r)]
    if dentro:
        n = len(dentro)
        raise EquipoError(
            f"Esa carpeta tiene {n} proceso{'s' if n != 1 else ''} dentro. Muévelos o bórralos antes.", 409
        )
    fila = await _config(org_id, db_session)
    await _escribir(fila, org_id, [x for x in _guardadas(fila) if not dentro_de(x, r)], db_session)
    await db_session.commit()
    return await listar(org_id, db_session)


# ── juntar dos cuadernos, una vez (28/12/2026) ─────────────────────────────

MARCA_CLASES = "clases-juntas-v1"
#: El usuario: "prefiero que esté como todo junto: clases, preparación de clases y
#: evaluación, y que ahí esté el Spreek Club". Eran dos cuadernos con el mismo icono.
JUNTAR = {
    "Cada semana de clase": "Clases y evaluación / Clases en directo",
    "Cada semana en clase": "Clases y evaluación / Clases en directo",
    "Clases": "Clases y evaluación / Clases en directo",
    "Spreek Club": "Clases y evaluación / Spreek Club",
    "Spreekclub": "Clases y evaluación / Spreek Club",
    "Spreken Club": "Clases y evaluación / Spreek Club",
}


async def juntar_clases(db: AsyncSession) -> list[int]:
    from src.services.equipo.procesos_auditoria import CLAVE as MARCAS

    tocadas: list[int] = []
    for fila in (await db.execute(select(OrganizationConfig))).scalars().all():
        config = fila.config if isinstance(fila.config, dict) else {}
        marcas = config.get(MARCAS) or []
        if not isinstance(marcas, list) or MARCA_CLASES in marcas:
            continue
        rutas = _guardadas(fila)
        for vieja, nueva in JUNTAR.items():
            for d in await _docs(fila.org_id, db):
                if dentro_de(d.seccion, vieja):
                    d.seccion = cambiar_prefijo(d.seccion, vieja, nueva)[:MAX]
                    db.add(d)
            rutas = [cambiar_prefijo(r, vieja, nueva) if dentro_de(r, vieja) else r for r in rutas]
        await _escribir(fila, fila.org_id, rutas, db)
        fila.config = {**fila.config, MARCAS: marcas + [MARCA_CLASES]}
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        tocadas.append(fila.org_id)
    return tocadas
