"""
Los procesos para la auditoría de calidad (ARP), en borrador (16/12/2026).

Pedido del usuario: "dale con esos borradores de procesos… y la versión PDF
de marca, para tener 2 en 1: si lo piden, aquí está su proceso y su PDF".

Al arrancar, UNA vez por escuela (marca `procesos_auditoria` en org_config),
se crean en Procesos (`equipo_documento`) los procesos de abajo:

- Nacen como **borrador**: `visible = "asignados"` sin nadie asignado, así que
  solo los ven los administradores. Cuando el administrador los revise, en
  «Editar» los pasa a «Todo el equipo» y los asigna a quien toque.
- Si ya hay un proceso con el mismo título, ese no se crea (no se pisa nada).
- El texto va en el formato sencillo (`## `, `- `, `1. `, `**negrita**`):
  Procesos lo lee tal cual y lo pasa al editor al abrirlo.
- El PDF de marca no se guarda: lo saca el botón «Descargar PDF» de cada
  proceso con el texto de ese momento (así nunca se queda viejo).

Las cifras que son una PROPUESTA (plazo de corrección, revisión trimestral…)
van escritas como si ya valieran: el administrador las cambia al revisarlo.
Lo que sale de la escuela (8 h laborables de las consultas, 80 % para superar
un módulo, el certificado al 100 %, la pausa, la garantía de 15 días y los 14
de desistimiento, 5 días hábiles para reclamaciones) es lo que hay de verdad.
"""

from __future__ import annotations

import hashlib
import logging
from datetime import datetime, timezone

from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

MARCA = "v1"
# 16/12/2026: los mismos procesos, repartidos en subcarpetas.
MARCA_CARPETAS = "carpetas-v1"
# 16/12/2026 (tarde): los textos rehechos, prácticos y paso a paso
# (`procesos_auditoria_textos.py`). Los de antes, en `procesos_auditoria_v1.py`.
# 24/12/2026: «textos-v3», los dos de corregir y evaluar con la rúbrica de 4
# criterios. Un texto retocado a mano no se toca: se compara con el de antes.
# 28/12/2026: «textos-v4», el certificado sale con los 10 módulos superados.
MARCA_TEXTOS = "textos-v4"
HUELLAS = {
    "Corregir tareas: plazo y criterios": {"5f341259d67507db55c75b17ab444a5b9687d468ac6aa571195e2d4204bc4b1d"},
    "Evaluación y certificado": {
        "9bf67c5771e076650c2778c184202325b0e94379c1456644d08b4cfd907c0aa8",
        "c459a5f07322ed854049ef10d4964ba5880cd1a6c1f245d58fa0f6feb0c1eb3a",
    },
}
CLAVE = "procesos_auditoria"
AUTOR = "Holandés Nawar"

from src.services.equipo.procesos_auditoria_textos import PROCESOS  # noqa: E402

# Dónde va cada proceso dentro de su área (la carpeta se guarda como ruta con
# «/»). Lo que no está aquí se queda en su área de primer nivel.
CARPETAS: dict[str, str] = {
    "Alta de un alumno nuevo": "Alumnos / Alta y acompañamiento",
    "Seguimiento del progreso y alumnos que se atascan": "Alumnos / Alta y acompañamiento",
    "Pausa de la formación": "Alumnos / Alta y acompañamiento",
    "Responder consultas y mensajes": "Alumnos / Atención al alumno",
    "Opinión de los alumnos y encuesta de satisfacción": "Alumnos / Atención al alumno",
    "Preparar, dar y grabar una clase en directo": "Clases y evaluación / Clases en directo",
    "Corregir tareas: plazo y criterios": "Clases y evaluación / Evaluación",
    "Evaluación y certificado": "Clases y evaluación / Evaluación",
    "Autoría y antifraude": "Clases y evaluación / Evaluación",
    "Revisar y actualizar el contenido del curso": "Contenido y calidad / Cambios en el curso",
    "Avisar a los alumnos de los cambios": "Contenido y calidad / Cambios en el curso",
    "Incidencias técnicas y fallos avisados": "Contenido y calidad / Incidencias",
    "Devoluciones, desistimiento y garantía": "Administración / Dinero y reclamaciones",
    "Quejas y reclamaciones": "Administración / Dinero y reclamaciones",
    "Protección de datos: quién ve qué": "Administración / Datos y auditoría",
    "Acceso para auditores": "Administración / Datos y auditoría",
}


def carpeta_de(seccion: str, titulo: str) -> str:
    return CARPETAS.get(titulo, seccion)


async def crear_si_toca(db: AsyncSession) -> list[int]:
    """Crea los procesos en borrador en cada escuela que aún no los tenga.
    Devuelve los ids de las escuelas tocadas. Nunca rompe el arranque."""
    from src.db.equipo import EquipoDocumento
    from src.db.organization_config import OrganizationConfig

    tocadas: list[int] = []
    filas = (await db.execute(select(OrganizationConfig))).scalars().all()
    for fila in filas:
        config = fila.config if isinstance(fila.config, dict) else {}
        marcas = config.get(CLAVE) or []
        if not isinstance(marcas, list):
            marcas = []
        if MARCA in marcas:
            continue
        org_id = fila.org_id
        existentes = (
            await db.execute(select(EquipoDocumento).where(EquipoDocumento.org_id == org_id))
        ).scalars().all()
        titulos = {(d.titulo or "").strip().lower() for d in existentes}
        orden = max([float(d.orden or 0) for d in existentes] + [0.0])
        ahora = datetime.now(timezone.utc).isoformat()
        nuevos = 0
        for seccion, titulo, resumen, texto in PROCESOS:
            if titulo.strip().lower() in titulos:
                continue
            orden += 1
            db.add(
                EquipoDocumento(
                    org_id=org_id,
                    titulo=titulo,
                    seccion=carpeta_de(seccion, titulo),
                    resumen=resumen,
                    texto=texto.strip() + "\n",
                    orden=orden,
                    creado_por=AUTOR,
                    actualizado_por=AUTOR,
                    created_at=ahora,
                    updated_at=ahora,
                    cambiado_at=ahora,
                    asignados="{}",
                    lecturas="{}",
                    # Borrador: solo lo ven los administradores.
                    visible="asignados",
                )
            )
            nuevos += 1
        fila.config = {**config, CLAVE: marcas + [MARCA, MARCA_CARPETAS, MARCA_TEXTOS]}
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        logger.warning("Procesos de auditoría: %s creados en borrador (escuela %s)", nuevos, org_id)
        tocadas.append(org_id)
    return tocadas


async def ordenar_en_carpetas(db: AsyncSession) -> list[int]:
    """Una vez por escuela: pasa los procesos de auditoría ya creados a sus
    subcarpetas. Solo los que creó la escuela (autor «Holandés Nawar») y que
    siguen en su área de origen: si alguien ya movió uno, no se toca."""
    from src.db.equipo import EquipoDocumento
    from src.db.organization_config import OrganizationConfig

    origen = {titulo: seccion for seccion, titulo, _, _ in PROCESOS}
    tocadas: list[int] = []
    filas = (await db.execute(select(OrganizationConfig))).scalars().all()
    for fila in filas:
        config = fila.config if isinstance(fila.config, dict) else {}
        marcas = config.get(CLAVE) or []
        if not isinstance(marcas, list) or MARCA not in marcas or MARCA_CARPETAS in marcas:
            continue
        docs = (
            await db.execute(
                select(EquipoDocumento).where(
                    EquipoDocumento.org_id == fila.org_id,
                    EquipoDocumento.creado_por == AUTOR,
                )
            )
        ).scalars().all()
        movidos = 0
        for d in docs:
            titulo = (d.titulo or "").strip()
            nueva = CARPETAS.get(titulo)
            if not nueva or (d.seccion or "").strip() != origen.get(titulo):
                continue
            d.seccion = nueva
            db.add(d)
            movidos += 1
        fila.config = {**config, CLAVE: marcas + [MARCA_CARPETAS]}
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        logger.warning("Procesos de auditoría: %s pasados a subcarpetas (escuela %s)", movidos, fila.org_id)
        tocadas.append(fila.org_id)
    return tocadas


def _solo_palabras(texto: str) -> str:
    """Las letras y números de un proceso, sin formato: vale para el formato
    sencillo y para el JSON del editor. Así se reconoce un texto que nadie ha
    cambiado aunque se haya abierto y guardado tal cual en el editor."""
    import json
    import re

    t = texto or ""
    if t.lstrip().startswith("{"):
        partes: list[str] = []

        def recorrer(n):
            if isinstance(n, dict):
                if isinstance(n.get("text"), str):
                    partes.append(n["text"])
                for x in n.get("content") or []:
                    recorrer(x)
                partes.append(" ")

        try:
            recorrer(json.loads(t))
            t = " ".join(partes)
        except Exception:
            pass
    return re.sub(r"[\W_]+", "", t.lower())


async def actualizar_textos(db: AsyncSession) -> list[int]:
    """Una vez por escuela: pone los textos nuevos en los procesos de auditoría
    que nadie ha cambiado (mismo texto que la primera versión). Uno retocado a
    mano no se toca. La carpeta, quién lo ve y a quién está asignado se quedan
    como estén."""
    from src.db.equipo import EquipoDocumento
    from src.db.organization_config import OrganizationConfig
    from src.services.equipo.procesos_auditoria_v1 import PROCESOS_V1

    viejos = {titulo: (resumen, _solo_palabras(texto)) for _, titulo, resumen, texto in PROCESOS_V1}
    nuevos = {titulo: (resumen, texto) for _, titulo, resumen, texto in PROCESOS}
    tocadas: list[int] = []
    filas = (await db.execute(select(OrganizationConfig))).scalars().all()
    for fila in filas:
        config = fila.config if isinstance(fila.config, dict) else {}
        marcas = config.get(CLAVE) or []
        if not isinstance(marcas, list) or MARCA not in marcas or MARCA_TEXTOS in marcas:
            continue
        docs = (
            await db.execute(
                select(EquipoDocumento).where(
                    EquipoDocumento.org_id == fila.org_id,
                    EquipoDocumento.creado_por == AUTOR,
                )
            )
        ).scalars().all()
        ahora = datetime.now(timezone.utc).isoformat()
        cambiados = 0
        for d in docs:
            titulo = (d.titulo or "").strip()
            if titulo not in viejos or titulo not in nuevos:
                continue
            resumen_v1, palabras_v1 = viejos[titulo]
            palabras = _solo_palabras(d.texto or "")
            if palabras != palabras_v1 and hashlib.sha256(palabras.encode()).hexdigest() not in HUELLAS.get(titulo, set()):
                continue
            resumen, texto = nuevos[titulo]
            d.texto = texto.strip() + "\n"
            if (d.resumen or "").strip() in ("", resumen_v1):
                d.resumen = resumen
            d.actualizado_por = AUTOR
            d.updated_at = ahora
            d.cambiado_at = ahora
            db.add(d)
            cambiados += 1
        fila.config = {**config, CLAVE: marcas + [MARCA_TEXTOS]}
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        logger.warning("Procesos de auditoría: %s con el texto nuevo (escuela %s)", cambiados, fila.org_id)
        tocadas.append(fila.org_id)
    return tocadas
