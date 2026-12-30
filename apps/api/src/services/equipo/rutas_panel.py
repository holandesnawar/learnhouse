"""
Los caminos que nombran los Procesos, al día con el Panel único (24/12/2026).

Con «Trabajo» y el panel juntos cambiaron de sitio varias páginas (en pantalla,
`apps/web/lib/nawar/panel.ts`), y los procesos dicen dónde está cada cosa
(«Sala de profesores → Calendario», «Panel → Alumnos → Grupos»). `poner` cambia
SOLO esos caminos, tal cual escritos: vale también para un proceso retocado a
mano. `al_dia` lo pasa una vez por escuela por los que ya están guardados
(marca `MARCA`: si se añade un cambio, subirla), sin que a nadie le vuelva a tocar leerlos.
"""

from __future__ import annotations

import logging

from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.services.equipo.procesos_auditoria import CLAVE

logger = logging.getLogger(__name__)

MARCA = "rutas-panel-v7"

#: En orden: lo más largo, antes. Ninguno deja nada que otro vuelva a cambiar.
CAMBIOS = [
    ("Panel → Alumnos → Semana a semana", "Panel → Alumnos → Progreso → Semana a semana"),
    ("Panel → Alumnos → Camino", "Panel → Alumnos → Progreso → Camino"),
    ("Panel → Alumnos → Grupos → «Quién ve qué»", "Panel → Alumnos → Usuarios → «Quién ve qué»"),
    ("Panel → Alumnos → Grupos", "Panel → Alumnos → Usuarios → «Quién ve qué»"),
    ("Panel → Alumnos → Reseñas", "Panel → Alumnos → Comunidad → Reseñas"),
    ("Panel → Comunicación → Consultas", "Panel → Alumnos → Consultas"),
    ("Panel → Consultas", "Panel → Alumnos → Consultas"),
    ("Panel → Clases y ejercicios → ", "Panel → Clases → "),
    ("Panel → Escuela → Estado", "Panel → Ajustes → Estado"),
    ("Panel → Usuarios", "Panel → Alumnos → Usuarios"),
    ("(Panel → Ventas, sus pestañas)", "(Panel → Ventas → Material)"),
    ("«Tareas de los alumnos» en la barra de la sala de profesores. Dirección, en Panel → Alumnos → Tareas.", "Panel → Alumnos → Tareas."),
    ("Sala de profesores → **Alumnos** → **Para hoy**. La dirección, en Panel → Alumnos → Para hoy.", "Panel → **Alumnos** → **Para hoy**."),
    ("en la Sala de profesores, todo está", "en el Panel → Clases, todo está"),
    ("(arriba de la Sala de profesores)", "(Panel → Clases → Calendario, arriba)"),
    ("Sala de profesores → «Poner el tema de la semana»", "Panel → Clases → Calendario → «Poner el tema de la semana»"),
    ("Sala de profesores → abajo, «Clases y grupos»", "Panel → Clases → «Grupos»"),
    ("Sala de profesores → Calendario", "Panel → Clases → Calendario"),
    ("Sala de profesores → Presentaciones", "Panel → Clases → Presentaciones"),
    ("Sala de profesores → Clases dadas", "Panel → Clases → Clases dadas"),
    ("Sala de profesores → ", "Panel → "),
    # El bloque «Cobrar» de la ficha y la cita (28/12): una cifra y cómo paga. Los
    # trozos van sueltos porque un proceso retocado parte el texto en la negrita.
    ("«Crear enlace de pago»", "«Cobrar»"),
    ("«Pago único, Klarna o Scalapay · 597 €» o «A plazos · 3 meses»", "pon cuánto paga y crea el enlace de «Pago único, Klarna o Scalapay» o el de «in3 o Riverty»"),
    ("prueba Klarna o los plazos.", "prueba Klarna, Scalapay o in3 y, si no se lo aprueban, «Pago adelantado y el resto a plazos»."),
    ("«Otro importe»", "«Cuánto paga»"),
    (" (en 1 pago o a plazos)", ": cambia ahí la cifra antes de crear el enlace"),
    # Cobrar se cuenta entero en un solo proceso, «Cómo cobrar» (28/12).
    ("**597 €** en un pago (o con Klarna) o **3 pagos de 230 €**.", "**797 €, IVA incluido**. Lo dices y te callas."),
    ("Al pagar, la escuela le da de alta sola: cuenta, correo para crear la contraseña y factura.", "Al pagar, la escuela le da de alta sola (cuenta, correo para crear la contraseña y factura). Todo lo de cobrar, paso a paso y con capturas, está en el proceso «Cómo cobrar»."),
    # El precio de ahora (797 €) y, para cobrar, el otro proceso (28/12).
    ("**597 €**, en un pago o repartido con in3, Scalapay o Klarna. Nuestros plazos (3 pagos de 230 €), solo si no se lo aprueban.", "**797 €, IVA incluido**. Lo dices y te callas."),
    (", en un pago o repartido con in3, Scalapay o Klarna. Nuestros plazos (3 pagos de 230 €), solo si no se lo aprueban.", ", IVA incluido. Cómo lo paga está en «Cómo cobrar»."),
    ("597 €", "797 €"),
    # Los plazos propios son un pago adelantado, y una señal no lo es (30/12).
    ("«¿No se lo aprueban? Plazos con nosotros»", "«¿No se lo aprueban? Pago adelantado y el resto a plazos»"),
    ("«Plazos con nosotros»", "«Pago adelantado y el resto a plazos»"),
    ("«Cobrar una señal»", "«Cobrar una señal (sin acceso)»"),
    # El pago adelantado es siempre de 400 € (30/12).
    ("Hoy lo máximo que pueda, de 300 a 400 €, y el resto", "Hoy 400 €, siempre, y el resto"),
    ("entre 300 y 400 €", "400 €, siempre"),
    ("hoy de 300 a 400 €", "hoy 400 €"),
    # La página «Grupos», rehecha (30/12).
    ("«Clases y grupos» → Alumnos → «Cambiar una semana»", "«Grupos» → Alumnos → «Cambiar» → «Mandar una semana al otro grupo»"),
    ("«Clases y grupos»", "«Grupos»"),
]


def poner(texto: str) -> str:
    """El texto con los caminos de ahora. Pura; repetirla no cambia nada más."""
    for viejo, nuevo in CAMBIOS:
        texto = (texto or "").replace(viejo, nuevo)
    return texto or ""


async def al_dia(db: AsyncSession) -> list[int]:
    from src.db.equipo import EquipoDocumento
    from src.db.organization_config import OrganizationConfig

    tocadas: list[int] = []
    for fila in (await db.execute(select(OrganizationConfig))).scalars().all():
        config = fila.config if isinstance(fila.config, dict) else {}
        marcas = config.get(CLAVE) or []
        if not isinstance(marcas, list) or MARCA in marcas:
            continue
        n = 0
        for d in (await db.execute(select(EquipoDocumento).where(EquipoDocumento.org_id == fila.org_id))).scalars().all():
            texto, resumen = poner(d.texto), poner(d.resumen)[:300]
            if texto == (d.texto or "") and resumen == (d.resumen or ""):
                continue
            d.texto, d.resumen = texto, resumen
            db.add(d)
            n += 1
        fila.config = {**config, CLAVE: marcas + [MARCA]}
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        logger.warning("Procesos: %s con los caminos del Panel al día (escuela %s)", n, fila.org_id)
        tocadas.append(fila.org_id)
    return tocadas
