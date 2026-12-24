"""
El proceso del Spreek Club: una hora con profe nativo y dos con el monitor
(24/12/2026).

Decidido con el usuario: las Conversatieles desaparecen y sus profes pasan al
Spreek Club. Lunes y viernes, tres horas: de 18:00 a 19:00 el profe y el
monitor juntos abren el tema y explican lo básico para hablar; después sigue
el monitor. Se crea UNA vez al arrancar, en borrador, como los demás
(`procesos_equipo.crear_si_toca`).

⚠️ Nombra botones de la escuela: si se cambia uno, cambiar el texto aquí y en
el proceso ya creado.
"""

from __future__ import annotations

from sqlmodel.ext.asyncio.session import AsyncSession

from src.services.equipo import procesos_equipo

MARCA = "spreekclub-v1"

TITULO = "Spreek Club: una hora con el profe y dos con el monitor"

TEXTO = """## En corto
- **Cuándo**: lunes y viernes, de 18:00 a 21:00.
- **Quién**: de 18:00 a 19:00, el profe nativo y el monitor juntos. De 19:00 a 21:00, el monitor.
- **Para qué**: que cada alumno hable. El profe da la base y corrige; el monitor consigue que se practique.
- **Dónde**: en la sala del Spreek Club, dentro de la escuela.

## Quién hace qué
- **Dirección**: pone el tema de la semana y qué profe va cada día.
- **Profe**: explica lo básico para hablar del tema, hace hablar a todos y corrige.
- **Monitor**: recibe a la gente, reparte las salas, anima a los callados y apunta las dudas. No tiene que explicar gramática.

## Paso a paso

### 1. Antes de la semana (dirección, el viernes)
- Panel → Clases → Calendario → «Poner el tema de la semana». Es el mismo para el lunes y el viernes.
- Calendario → la sesión de cada día → en «Quién la da», el profe que va. Así le sale en su Inicio y se cuenta para pagarle.
- Si hay algo que tiene que saber, en «Mensaje para quien la da».

### 2. El profe lo prepara (como tarde el día antes)
- Una sola hoja o presentación corta (PDF), en la ficha de la sesión: 8 o 10 frases útiles, 5 palabras clave y 2 preguntas para hablar.
- Nada de una clase larga: es la base para que luego puedan practicar dos horas.
- Mira las dudas que dejó apuntadas el monitor la última vez.

### 3. A las 17:50 (monitor)
- Entra en la sala, enciéndela si está apagada y comprueba el sonido con el profe.
- Saluda por su nombre a cada uno que entra.

### 4. De 18:00 a 19:00: profe y monitor juntos
- **18:00 · Bienvenida (5 minutos)**: el monitor presenta al profe y el tema. Una ronda rápida con una frase cada uno.
- **18:05 · Dudas de la última vez (5 minutos)**: el profe contesta las que apuntó el monitor.
- **18:10 · Lo básico para hablar (15 minutos)**: el profe explica las frases con la pizarra y todos las repiten.
- **18:25 · Un ejemplo (5 minutos)**: el profe y el monitor hacen la conversación en directo, delante de todos.
- **18:30 · Todos hablan (25 minutos)**: en parejas o tríos, en salas pequeñas. El profe pasa por todas y corrige. Dos correcciones por persona, no más.
- **18:55 · Cierre del profe (5 minutos)**: los dos errores que más se han repetido y qué practicar ahora. Le pasa el turno al monitor.

### 5. De 19:00 a 21:00: sigue el monitor
- Se practica lo mismo que explicó el profe, con otras situaciones y otras parejas. No se abre un tema nuevo.
- Cambia las parejas cada 15 o 20 minutos, y a las 20:00 haz 5 minutos de descanso.
- **Si sale una duda que no sabes seguro**: «Buena pregunta, se la paso al profe». Apúntala. Nunca se inventa una respuesta.
- Se puede entrar o salir a cualquier hora. A quien llega tarde, dale la hoja del profe y mételo con una pareja.

### 6. Al terminar (monitor, 5 minutos)
- En la pizarra, «Guardar para los alumnos», y después «Apagar la sala».
- En la ficha de la sesión, «Cómo fue la clase»: quién ha hablado poco, qué ha costado y las dudas para el profe.
- La asistencia la cuenta la sala sola.

## Si pasa esto
- **El profe no puede venir**: avisa a dirección en cuanto lo sepa, para poner a otro. Si no hay nadie, esa hora no se anuncia como hora con profe.
- **Hay más de 12 personas en la primera hora**: que sean grupos de tres, y dilo a dirección: si pasa dos semanas seguidas, entra un segundo profe.
- **Vienen dos o tres**: se hace igual. Es cuando más hablan.
- **Alguien no quiere hablar**: ponlo con una pareja tranquila y pídele solo una frase. Que escuche también vale los primeros días.
- **Alguien va muy por delante o muy por detrás**: júntalo con otro de su nivel y apúntalo en «Cómo fue la clase».

## Lo que mira dirección cada dos semanas
- Cuántos vienen a la primera hora y cuántos se quedan después.
- Quién lleva dos semanas sin venir: el monitor le escribe por WhatsApp.
- Si las dudas apuntadas se contestan en la sesión siguiente.

## Está bien hecho cuando
Todos los que han venido han hablado, el profe ha corregido a cada uno al menos una vez y las dudas han quedado apuntadas.
"""

PROCESOS = [
    (
        "Clases y evaluación / Clases en directo",
        TITULO,
        "Lunes y viernes: qué hace el profe de 18:00 a 19:00, qué hace el monitor después y qué se apunta.",
        TEXTO,
    ),
]


async def crear_si_toca(db: AsyncSession) -> list[int]:
    return await procesos_equipo.crear_si_toca(db, MARCA, PROCESOS)
