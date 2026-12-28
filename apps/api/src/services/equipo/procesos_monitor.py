"""
El proceso del monitor: el seguimiento de los alumnos (16/12/2026).

Pedido del usuario: "cómo hacemos el proceso de Miguel para los seguimientos
de los alumnos, hay que dejarlo bien escrito, con mensajes listos para copiar
y pegar… con botón hablar por WhatsApp y enviar el mensaje medio hecho".

Se crea UNA vez al arrancar (marca `monitor-v1` en org_config
`procesos_auditoria`), en borrador (solo lo ven los administradores) y en la
carpeta «Alumnos / Alta y acompañamiento». El usuario se lo asigna a Miguel.
Si ya hay un proceso con el mismo título, no se crea.

⚠️ Los mensajes son los MISMOS que el botón «WhatsApp» de Seguimiento
(apps/web/lib/nawar/mensajesMonitor.ts): si se cambia uno, cambiar el otro.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone

from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.services.equipo.procesos_auditoria import AUTOR, CLAVE

logger = logging.getLogger(__name__)

MARCA = "monitor-v1"
CARPETA = "Alumnos / Alta y acompañamiento"
TITULO = "Seguimiento de alumnos: el trabajo del monitor"
RESUMEN = "Cada semana: a quién escribir, qué mensaje mandar por WhatsApp, las tres tutorías y dónde apuntarlo."

#: La letra de lo publicado antes (`procesos_equipo.al_dia`). ⚠️ Al cambiar el texto, añadir la de ahora.
HUELLAS = {
    "035a0082ceb8a47a", "1d205ace9d7f379a", "63593d02811e49b0", "8205d260300f1f40",
    "1cf8a966afc57222", "0355c6d43c0fcec1",
}

TEXTO = """## En corto
- **Quién**: el monitor.
- **Cuándo**: cada lunes (unos 30-45 minutos) y después de cada Spreek Club.
- **Dónde**: Panel → **Alumnos** → **Seguimiento**. Ahí está cada alumno, sus notas de la semana y el botón **WhatsApp**.
- **Para qué**: que ningún alumno se quede solo ni atascado sin que nadie se entere.

## Paso a paso

### 1. Abre la lista
Panel → Alumnos → Seguimiento. Arriba eliges la semana: de serie, la de hoy.

### 2. Mira primero a los de «Necesita atención»
Usa el filtro **Necesitan atención**. Lee la nota de la dirección de cada uno: dice cómo lo vemos, qué necesita y qué le preocupa. Empieza por ellos.

### 3. Luego, a quién más escribir esta semana
En este orden:
1. Los de «Necesita atención».
2. Los que pone **aún no ha entrado** o llevan más de 7 días sin entrar (lo pone debajo de su nombre).
3. Los que **no vinieron a la clase** de esta semana.
4. Los **nuevos** a los que todavía no te has presentado: a ellos, el mensaje «Presentarme».
5. Si te queda tiempo, alguno que vaya bien, para felicitarle.

No hace falta escribir a todos cada semana: mejor pocos y bien.

### 4. Escríbele por WhatsApp desde la escuela
En su fila, pulsa **WhatsApp**:
1. Comprueba su número. Si empieza por 0, falta el prefijo del país (+31, +34…): añádelo. Si no hay número, pídeselo a la dirección.
2. Elige el mensaje que toca (abajo están todos).
3. **Tócalo a tu manera**: añade algo suyo que sepas por las notas (su trabajo, lo que le cuesta). Un mensaje con algo personal se contesta mucho más.
4. Pulsa **Abrir WhatsApp** y envíalo desde tu móvil. Si estás en el ordenador, **Copiar el mensaje** y pégalo en WhatsApp.

### 5. Apunta lo que pase
Cuando te conteste (o si no contesta), pulsa **Añadir mi nota** en su fila:
- **Estado**: Va bien, Regular o Necesita atención.
- **Cómo lo veo**: una o dos líneas. Por ejemplo: «Le escribí el lunes, dice que va liado con el trabajo, intentará el miércoles».
- Lo que necesita y lo que le preocupa, si te lo cuenta.

Tu nota sale con tu nombre y la fecha. La dirección la lee.

### 6. Las tres tutorías
Cada alumno nuevo tiene **tres tutorías privadas** contigo en sus 16 semanas. Van por WhatsApp o Google Meet.

| Cuándo | Cuánto | Para qué |
| **La primera semana: la reunión de bienvenida** | 30 minutos | Conocerle, ver su nivel y enseñarle la escuela |
| **En la semana 8** | 15 o 20 minutos | Ver cómo va y ajustar su ritmo |
| **Al final, en la semana 16** | 30 minutos | Repasar lo aprendido y ver qué hace después |

**Para hoy** te avisa: el alumno sale como «Alumno nuevo», después con la llamada de la semana 8 y al final de su camino.

**La primera: la reunión de bienvenida**
Eres su primer contacto con nosotros después de pagar.
1. **El closer te avisa** el día que paga, con su nombre, su teléfono, para qué quiere el neerlandés y qué días le van bien. Escríbele **ese día o al siguiente** y quedad esa misma semana. Ya sabe que le vas a escribir y está esperando tu mensaje. En **Para hoy** tienes el mensaje ya escrito.
2. Si ves un alumno nuevo en **Para hoy** y nadie te ha avisado, escríbele igual y díselo al closer.
3. Empieza por él: para qué quiere el neerlandés y qué días va a estudiar.
4. Enséñale la escuela. Que comparta pantalla y lo haga él: la primera lección, sus clases en directo, Consultas y los avisos del móvil.
5. Explícale cómo es una semana normal y dónde preguntar si se atasca.
6. Que se presente en neerlandés, como le salga: es lo que después vas a comparar.
7. Mándale la prueba escrita de nivel. [POR COMPLETAR: enlace de la prueba]

**La de mitad de camino**
1. Qué ha conseguido ya y qué le cuesta.
2. Si va atrasado, un plan corto: qué días y qué lecciones, dos semanas como mucho.
3. No tiene que ser justo en la semana 8. Si ves que se descuelga antes, adelántala.

**La del final**
1. Que se presente otra vez, para que oiga la diferencia con el primer día.
2. La prueba final escrita, corregida con la rúbrica. [POR COMPLETAR: enlace de la prueba]
3. Explícale qué recibe: el **certificado** es por completar la formación y el **diploma**, por aprobar la evaluación final.
4. Pregúntale qué quiere hacer después y si nos dejaría un testimonio.

Además de las tres, si alguien se queda atrás, propónle otra de 15 minutos. Después de cada una, apunta en tu nota qué se dijo y en qué habéis quedado.

### 7. Lo que pasas a la dirección
Escribe a la dirección por **Mensajes** el mismo día si el alumno habla de:
- pagos, cuotas o devoluciones;
- que no puede entrar a la escuela;
- pausar la formación o dejarla;
- una queja.

Tú no prometes nada de eso: dile «Se lo paso a la dirección y te escriben hoy o mañana».

## Los mensajes, listos para copiar
Cambia el nombre y lo que quieras. Son los mismos que salen en el botón WhatsApp.

### Presentarme (el primer mensaje a cada alumno)
¡Holaa [nombre]! 👋 Soy [tu nombre], el monitor de la Formación Nawar. Me encargo de acompañar a los alumnos durante la formación para que nadie se quede atascado.

¿Qué tal te está yendo? Si quieres, agendamos una llamada de tutoría de 15 minutos y te resuelvo las dudas que tengas.

Aquí estamos para lo que haga falta 😊

### ¿Cómo vas?
¡Hola [nombre]! Soy [tu nombre], el monitor de la formación 😊 Te escribo para saber cómo vas. ¿Qué tal las lecciones y las clases? ¿Hay algo que se te esté haciendo cuesta arriba?

### Lleva días sin avanzar
¡Hola [nombre]! Soy [tu nombre], el monitor de la formación. He visto que llevas unos días sin avanzar y quería saber qué tal estás. Pasa mucho, no te preocupes 🙂

¿Te has atascado con algo o es cuestión de tiempo? Si quieres, buscamos juntos un ratito a la semana que te vaya bien.

### No vino a la clase
¡Hola [nombre]! Soy [tu nombre], el monitor de la formación. Te echamos de menos en la clase de esta semana 😊 La grabación ya está en la escuela, por si quieres verla.

¿Todo bien? Si hay algo que te impide venir, cuéntamelo y lo vemos.

### Proponer tutoría
¡Hola [nombre]! Soy [tu nombre], el monitor de la formación. ¿Te apetece que hagamos una llamada de tutoría de 15 minutos? Repasamos cómo vas, te resuelvo dudas y vemos cómo seguir.

Dime qué día y hora te vienen bien esta semana 🙂

### Felicitar un avance
¡[nombre]! 🎉 Soy [tu nombre], el monitor de la formación. He visto que vas muy bien, ¡enhorabuena! Se nota el esfuerzo.

Si te apetece, compártelo en el canal de Victorias de la comunidad, que anima mucho a los demás. ¡Sigue así!

## Si pasa esto
- **No contesta**: a los 3 días, un segundo mensaje corto («¡Hola [nombre]! Solo quería saber si te llegó mi mensaje 🙂»). Si tampoco contesta, no insistas más: apunta «no contesta» en tu nota y la dirección decide.
- **Contesta que va mal o quiere dejarlo**: no discutas. Escúchale, apúntalo y pásaselo a la dirección por Mensajes ese mismo día.
- **Te pregunta algo de neerlandés**: si es corto, contéstale. Si es largo, dile que lo deje en Consultas, que ahí le responde un profe.
- **Te pide algo que no sabes**: «Lo pregunto y te digo». Y pregúntalo por Mensajes.

## Está bien hecho cuando
- Cada lunes has mirado la lista y escrito a los que necesitaban atención y a los nuevos.
- Cada alumno al que has escrito tiene tu nota de esa semana.
- Cada alumno nuevo ha tenido su reunión de bienvenida en los siete primeros días.
- Nadie lleva dos semanas en «Necesita atención» sin que tú o la dirección le hayáis escrito.
- Lo de pagos, pausas, quejas o dejarlo ha llegado a la dirección el mismo día.
"""


async def crear_si_toca(db: AsyncSession) -> list[int]:
    """Crea el proceso del monitor en borrador, una vez por escuela."""
    from src.db.equipo import EquipoDocumento
    from src.db.organization_config import OrganizationConfig

    tocadas: list[int] = []
    for fila in (await db.execute(select(OrganizationConfig))).scalars().all():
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
        ya = any((d.titulo or "").strip().lower() == TITULO.lower() for d in existentes)
        if not ya:
            ahora = datetime.now(timezone.utc).isoformat()
            orden = max([float(d.orden or 0) for d in existentes] + [0.0]) + 1
            db.add(
                EquipoDocumento(
                    org_id=org_id,
                    titulo=TITULO,
                    seccion=CARPETA,
                    resumen=RESUMEN,
                    texto=TEXTO.strip() + "\n",
                    orden=orden,
                    creado_por=AUTOR,
                    actualizado_por=AUTOR,
                    created_at=ahora,
                    updated_at=ahora,
                    cambiado_at=ahora,
                    asignados="{}",
                    lecturas="{}",
                    visible="asignados",
                )
            )
        fila.config = {**config, CLAVE: marcas + [MARCA]}
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        logger.warning("Proceso del monitor: %s (escuela %s)", "ya estaba" if ya else "creado en borrador", org_id)
        tocadas.append(org_id)
    from src.services.equipo.procesos_equipo import al_dia

    return sorted({*tocadas, *await al_dia(db, TITULO, RESUMEN, TEXTO, HUELLAS)})
