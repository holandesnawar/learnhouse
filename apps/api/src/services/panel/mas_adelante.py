"""
«Más adelante»: la columna de quien quiere empezar dentro de unos meses
(24/12/2026, propuesta de una closer: "los leads que desean comenzar más
adelante terminan en la columna de descartados").

- Al mover a alguien ahí se pide **cuándo volver a llamarle** (obligatorio), y
  si se sabe, el **mes** en que quiere empezar, el **nivel** que le interesa
  (para tener la lista hecha cuando se abra el A1-A2) y una nota.
- Va en las dos mesas: en Ventas si ya tuvo una llamada, en Leads si no
  (`pipeline.mesa_de`, como Descartado).
- **Vuelve sola**: el día que se puso (`vuelve_el`), la tarjeta sale en Por
  llamar, arriba del todo (temperatura «caliente») y diciendo por qué. No la
  mueve ninguna tarea: lo calcula `pipeline.colocar` al abrir el tablero, así
  que no puede fallar. Cuando alguien la mueve desde ahí, manda ese movimiento.
- El día es el MISMO «volver a llamar» de siempre (`contact_recordatorio`), así
  que ese día sale también en «Llamar hoy». Se guarda aparte en `vuelve_el`
  porque «Hecho» borra el recordatorio, y la tarjeta no puede volver a
  esconderse por haberle llamado.
- El mes y el nivel se quedan guardados aunque luego cambie de columna.

Las columnas `empieza_mes`, `nivel_interes` y `vuelve_el` son de
`lead_pipeline` (en `_ADDED_COLUMNS`). Test: `test_mas_adelante.py`.
"""

import re
from datetime import date, datetime
from typing import Optional
from zoneinfo import ZoneInfo

from sqlmodel.ext.asyncio.session import AsyncSession

ETAPA = "mas-adelante"
ZONA = ZoneInfo("Europe/Amsterdam")
#: El nivel que le interesa cursar. Los mismos en `lib/nawar/masAdelante.ts`.
NIVELES = {"": "", "a0-a1": "A0-A1", "a1-a2": "A1-A2", "a2-b1": "A2-B1 o más"}
_MESES = [
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
]
#: Lo que contesta `pipeline.mover` si llega sin decir cuándo.
FALTA = "Falta cuándo volver a llamarle: sin ese día se quedaría olvidada en «Más adelante»"


def hoy_nl(ahora: Optional[datetime] = None) -> str:
    return (ahora or datetime.now(ZONA)).astimezone(ZONA).date().isoformat()


def nombre_mes(mes: str) -> str:
    """«2027-03» → «marzo de 2027»."""
    if not re.fullmatch(r"\d{4}-(0[1-9]|1[0-2])", mes or ""):
        return ""
    return f"{_MESES[int(mes[5:]) - 1]} de {mes[:4]}"


def validar(mes: str, nivel: str, fecha: str, hoy: str) -> str:
    """Por qué no vale lo que llega, o "" si vale. Función pura."""
    if not fecha:
        return FALTA
    try:
        dia = date.fromisoformat(fecha)
    except ValueError:
        return "Ese día no es una fecha válida"
    if dia.isoformat() <= hoy:
        return "El día de volver a llamarle tiene que ser a partir de mañana"
    if (dia - date.fromisoformat(hoy)).days > 730:
        return "Ese día queda a más de dos años"
    if mes and not nombre_mes(mes):
        return "Ese mes no vale"
    if nivel not in NIVELES:
        return "Ese nivel no vale"
    return ""


def texto_nota(mes: str, nivel: str, nota: str) -> str:
    """La nota que queda en su ficha. Lo que escribió el closer va PRIMERO: la
    tarjeta solo enseña dos líneas y el mes y el nivel ya los dice aparte.
    Función pura."""
    que = f"Quiere empezar en {nombre_mes(mes)}" if nombre_mes(mes) else "Quiere empezar más adelante, aún no sabe cuándo"
    if NIVELES.get(nivel):
        que += f" (nivel {NIVELES[nivel]})"
    nota = (nota or "").strip()
    if not nota:
        return f"{que}."
    return f"{nota}{'' if nota[-1] in '.!?…' else '.'} {que}."


def ha_vuelto(guardada: dict, hoy: str) -> bool:
    """¿Le ha llegado el día a una tarjeta de «Más adelante»? Función pura."""
    vuelve = str((guardada or {}).get("vuelve_el") or "")
    return bool(vuelve) and vuelve <= hoy


async def poner(
    email: str, mes: str, nivel: str, fecha: str, nota: str, autor: str, autor_id: int,
    db_session: AsyncSession, canal: Optional[str] = None, con_nota: bool = True,
) -> dict:
    """La pasa a «Más adelante» con todo: columna, mes, nivel, el día de volver
    a llamar y la nota. `con_nota=False` si quien llama ya deja la suya (el
    «¿Qué pasó?» de una llamada)."""
    from src.services.contactos.seguimiento import anadir_nota, poner_recordatorio
    from src.services.panel.pipeline import mover

    mes, nivel, fecha = (mes or "").strip(), (nivel or "").strip(), (fecha or "").strip()
    motivo = validar(mes, nivel, fecha, hoy_nl())
    if motivo:
        return {"ok": False, "motivo": motivo}
    r = await mover(
        email, ETAPA, canal, None, autor, db_session,
        adelante={"empieza_mes": mes, "nivel_interes": nivel, "vuelve_el": fecha},
    )
    if not r.get("ok"):
        return r
    porque = f"Quería empezar en {nombre_mes(mes)}" if mes else "Quería empezar más adelante"
    await poner_recordatorio(email, fecha, porque, autor, db_session)
    if con_nota:
        await anadir_nota(email, texto_nota(mes, nivel, nota), autor_id, autor, db_session)
    return r


async def cambiar_dia(email: str, fecha: str, db_session: AsyncSession) -> None:
    """Han cambiado el «volver a llamar» de alguien que está en «Más
    adelante»: la tarjeta vuelve ese día. Quitar la fecha no toca nada."""
    from src.services.panel.pipeline import filas_de

    if not fecha:
        return
    filas = await filas_de(email, db_session)
    if filas and filas[0].etapa == ETAPA and filas[0].vuelve_el != fecha:
        filas[0].vuelve_el = fecha
        db_session.add(filas[0])
        await db_session.commit()
