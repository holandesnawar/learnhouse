"""
El proceso de «Para hoy»: el rato de cada mañana del monitor (24/12/2026).

Usuario: «delegar el trabajo al monitor con el contexto del alumno y ayudarle
a qué hacer en cada caso». La lista la hace `para_hoy.py`. Se crea UNA vez al
arrancar, en borrador (`procesos_equipo.crear_si_toca`).

⚠️ Nombra botones de la escuela: si se cambia uno, cambiar el texto aquí y en
el proceso ya creado.
"""

from __future__ import annotations

from sqlmodel.ext.asyncio.session import AsyncSession

from src.services.equipo import procesos_equipo

MARCA = "para-hoy-v1"

TITULO = "Para hoy: escribir a los alumnos cada mañana"

TEXTO = """## En corto
- **Quién**: el monitor. La dirección lleva los pagos y los casos que él no puede resolver.
- **Cuándo**: de lunes a viernes, por la mañana. Con la lista vacía, no hay nada que hacer.
- **Dónde**: Sala de profesores → **Alumnos** → **Para hoy**. La dirección, en Panel → Alumnos → Para hoy.
- **Para qué**: que nadie se quede atrás sin que lo sepamos en unos días.

## Paso a paso

### 1. Abre la lista
Ya viene en orden: **Primero**, **Después** y **Dar una alegría**. Empieza por arriba. Debajo de cada nombre pone por qué sale.

### 2. Lee antes de escribir
A la derecha está todo: qué ha hecho estas cuatro semanas, a qué clases vino y a cuáles no, para qué estudia, las notas de Seguimiento y lo que ya se ha hablado. Medio minuto basta.

### 3. Haz lo que pone en el recuadro
- El mensaje ya está escrito con su nombre. Cámbialo si sabes algo de esa persona: se nota.
- **Abrir WhatsApp** lo abre en tu móvil. No se manda nada hasta que le das tú.
- Si toca llamada, **Llamar**. Si no lo coge, el mensaje de debajo.

### 4. Di qué ha pasado
- **Sí, enviado**: pasa a «Esperando» y vuelve a salir solo si no hay novedades.
- **Hemos hablado**: escribe en una frase qué te ha contado y en qué habéis quedado. Si hay que volver a escribirle, elige el día.
- **No contesta**: a los pocos días sale el paso siguiente.
- **Otro día** o **No hace falta**: para lo que no toca ahora.

Sin este paso la escuela no sabe que ya le escribiste, y te lo volverá a pedir.

### 5. Una vez por semana, tu nota
Con quien hayas hablado de verdad, deja tu nota en **Seguimiento**: cómo lo ves y qué necesita.

## Si pasa esto
- **Te pregunta por dinero, una pausa o una devolución**: no lo resuelvas tú. «Lo hablo con la dirección y te dicen algo mañana», y avisa a la dirección por el Chat del equipo.
- **No puede entrar en la escuela**: avisa a la dirección el mismo día.
- **Pone que ya lo lleva la dirección**: no le escribas.
- **Está enfadado o quiere dejarlo**: escucha, no discutas y avisa a la dirección ese mismo día.

## Está bien hecho cuando
- La lista de hoy está vacía o en «Esperando».
- De cada persona con la que se ha hablado hay una frase que entiende cualquiera del equipo."""

PROCESOS = [
    (
        "Alumnos / Alta y acompañamiento",
        TITULO,
        "La lista de cada mañana: a quién escribir, qué decirle y qué apuntar después.",
        TEXTO,
    )
]


async def crear_si_toca(db: AsyncSession) -> list[int]:
    return await procesos_equipo.crear_si_toca(db, MARCA, PROCESOS)
