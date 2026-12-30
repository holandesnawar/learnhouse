"""
Los textos de los procesos del equipo (segunda versión, 16/12/2026).

Pedido del usuario al ver la primera: "están bien pero hay texto extra…
debería ser más profundo y llevarlo a la práctica: ver bien lo que tenemos,
cómo se hace hasta ahora, y con el orden correcto… que se vea más de empresa
nuestra local y no meter corporate por meter".

Así que cada proceso es una receta:
- «En corto»: quién, cuándo y cuánto tarda.
- «Paso a paso»: los pasos en el orden en que se hacen, con los botones de
  la escuela por su nombre (si cambia un botón, cambiar aquí).
- «Si pasa esto»: los casos que salen de verdad.
- «Está bien hecho cuando»: cómo se sabe que se ha hecho.

Lo que es una propuesta (no una regla que ya exista) lo dice: «Propuesta».
"""

from __future__ import annotations

# (área, título, resumen, texto). Los títulos NO se cambian: con ellos se
# reconocen al pasar de una versión a otra.
PROCESOS: list[tuple[str, str, str, str]] = [
    # ── Alumnos ──────────────────────────────────────────────────────────
    (
        "Alumnos",
        "Alta de un alumno nuevo",
        "Del pago a su primera semana: qué hace la escuela sola y qué miramos nosotros.",
        """## En corto
- **Quién**: dirección. El closer que cerró la venta avisa a Miguel, el monitor, el mismo día que la persona paga.
- **Cuándo**: el mismo día que paga y otra vez a los 3 o 4 días.
- **Cuánto tarda**: 5 minutos por alumno.

## Paso a paso

### 1. La escuela hace el alta sola (no hay que tocar nada)
- Paga por la caja de la web, por el enlace de pago del closer o con el primer pago a plazos.
- La escuela le crea la cuenta, le pone el rol de alumno y le mete en el grupo «Programa nuevo»: con eso ve la formación, la Masterclass y el Spreek Club.
- Le llega el correo «Crea tu contraseña». El enlace vale 15 días y se puede abrir más de una vez.
- Stripe le manda el recibo y la factura.
- En Matrículas su tarjeta pasa sola a «Ganada».

### 2. Comprueba que está dentro (ese día o al siguiente)
- Panel → Alumnos → Progreso → busca su nombre.
- Si sale: listo, sigue con el paso 4.
- Si no sale: Panel → Alumnos → Usuarios → «Quién ve qué». Si está en «Han pagado: elige su grupo», pulsa «Programa nuevo».

### 3. Si a las 24-48 horas no ha entrado
- Escríbele por WhatsApp: «Hola Ana, soy Rida de Holandés Nawar. ¿Te ha llegado el correo para crear tu contraseña? Mira también en spam o en promociones.»
- Si no lo encuentra: Progreso → abre su fila → «No puede entrar: darle un enlace para crear su contraseña» → «Solo copiar el enlace» → pégaselo en WhatsApp.
- Si pagó con un correo equivocado: Progreso → abre su fila → «Cambiar el correo con el que entra». Su pago, su ficha y sus notas se pasan solos al correo nuevo.

### 4. La reunión de bienvenida con Miguel
- La planea **Miguel**, el monitor de la formación, y es el primer contacto del alumno con nosotros: le enseña la escuela y le explica cómo funciona todo.
- **El closer** avisa a Miguel el día del pago y le dice a la persona que esté pendiente del WhatsApp para planearla (está en «Cómo cobrar», paso 6).
- Mira a los 3 o 4 días que ya tienen fecha. Si no, pregúntale a Miguel.

### 5. Su primera semana (a los 3 o 4 días)
- Abre su ficha (Progreso → su nombre) y mira dos cosas: «Vídeo de bienvenida» (si lo ha visto) y «Su objetivo» (si rellenó «Tu plan»).
- Si falta alguna, un WhatsApp corto: «¿Qué tal los primeros días? Empieza por el vídeo de bienvenida del Inicio y luego la lección 1, te lleva 20 minutos.»
- Escribe su primera nota en Panel → Alumnos → Seguimiento: qué te contó en la llamada (para qué lo quiere, cuánto tiempo tiene) y cómo lo ves. La nota de la llamada del closer está en su ficha.

## Si pasa esto
- **Pagó por transferencia o por un enlace que no es de la escuela**: Panel → Dinero → Facturas → «Dar de alta a mano» (correo, nombre e importe). Hace lo mismo que un pago normal y te enseña su enlace para mandárselo.
- **Ha pagado solo la señal**: todavía no entra. En su ficha → Matrícula → «Enlace por lo que falta».
- **Es una cuenta del equipo o de prueba con rol de alumno**: en su ficha, «Sacar de los números».

## Está bien hecho cuando
Ha entrado, está en «Programa nuevo», ha tenido su reunión de bienvenida con Miguel y tiene su primera nota en Seguimiento.
""",
    ),
    (
        "Alumnos",
        "Responder consultas y mensajes",
        "Dónde llegan las dudas, en qué orden se contestan y en cuánto tiempo.",
        """## En corto
- **Quién**: los profes, las dudas de neerlandés. Dirección, lo de pagos, acceso y fallos técnicos.
- **Cuándo**: cada día de lunes a viernes, una vez por la mañana y otra por la tarde.
- **Plazo**: la primera respuesta, en 8 horas laborables como mucho (de lunes a viernes, de 9:00 a 18:00, hora de Países Bajos). Lo que llega el viernes por la tarde o el fin de semana se contesta el lunes por la mañana.

## Por dónde llegan
- **Consultas del tablón**: las ve toda la escuela. A dirección le llega un correo y un aviso al móvil con cada una.
- **Consultas privadas**: el alumno marcó «No quiero que mi duda se comparta». Solo las ve él y el equipo.
- **Mensajes**: la conversación directa con el equipo (el icono de burbuja de arriba).
- **Comunidad**: preguntas en los canales.
- **Correo**: info@holandesnawar.com.

## Paso a paso

### 1. Abre la bandeja
- Dirección: Panel → Alumnos → Consultas. Pestaña «Del tablón» (las pendientes salen primero) y pestaña «Privadas» (arriba, lo que espera al equipo, con «vence en…»).
- Profes: en la escuela, «Responder consultas».
- Después, Mensajes.

### 2. Elige por orden
- Primero las que vencen antes (las privadas lo dicen). Después, la más antigua.
- Si no es de tu parte (por ejemplo, un profe con una duda de pagos), no la dejes esperando: contesta «Se lo paso a Rida, hoy te responde» y pásasela a dirección por Mensajes.

### 3. Contesta
- En español, corto y claro, con el ejemplo en neerlandés y su traducción.
- Si con un audio se entiende mejor (pronunciación), en Mensajes se puede mandar una nota de voz.
- Si la duda es por un ejercicio que está mal: dale las gracias, explícale cuál es la buena y apúntalo como fallo (proceso «Incidencias técnicas y fallos avisados»).
- Si no puedes resolverla dentro del plazo, contesta igual: «Lo estoy mirando, te respondo el jueves».

### 4. Ciérrala
- Privadas: «Responder y dar por resuelta» si ya está; solo «Responder» si esperas algo del alumno. Si el alumno vuelve a escribir, se abre sola.
- Tablón: si el alumno contesta en el hilo, vuelve a salir en Pendientes con «Ha contestado».

## Si pasa esto
- **Una duda privada que serviría a todos**: pregúntale si se puede compartir sin su nombre.
- **Pregunta lo mismo que en la lección**: contesta igual y dile en qué lección y parte está, con el enlace.
- **Se queja**: ya no es una consulta, es una queja (proceso «Quejas y reclamaciones»).

## Está bien hecho cuando
En Panel → Alumnos → Consultas → Privadas, las cifras de arriba (90 días) dicen que la primera respuesta llega dentro del plazo. Dirección las mira una vez al mes.
""",
    ),
    (
        "Alumnos",
        "Seguimiento del progreso y alumnos que se atascan",
        "La rutina de cada semana: quién se ha atascado, qué le decimos y dónde lo apuntamos.",
        """## En corto
- **Quién**: dirección hace la rutina del lunes. El monitor lee las notas antes del Spreek Club y añade la suya después. Los profes avisan si ven a alguien perdido en clase.
- **Cuándo**: cada lunes por la mañana. El jueves, un repaso rápido.
- **Cuánto tarda**: de 30 a 45 minutos con 30-40 alumnos.
- **Lo más importante**: el primer mes. Quien se descuelga en las 4 primeras semanas casi nunca vuelve solo.

## Qué mira cada pantalla
- **Panel → Alumnos → Progreso**: una línea por alumno con dónde se quedó, cuándo entró por última vez y su %. El punto de color: verde = activo (entró en los últimos 3 días), amarillo = se enfría (4 a 7), rojo = descolgado (más de 7), gris = sin empezar.
- **«Sin avanzar en la formación»** (arriba de Progreso): quien lleva 14 días o más sin terminar ninguna clase, entre o no a la escuela.
- **Panel → Alumnos → Progreso → Semana a semana**: por clase, quién fue a la clase en directo, quién entregó la tarea y quién vio la grabación. En rojo, «N semanas sin hacer nada».
- **Panel → Alumnos → Progreso → Camino**: en qué semana de las 16 va cada uno y cuántas clases en directo lleva.
- **Panel → Alumnos → Seguimiento**: nuestras notas de cada alumno, una por semana. Aquí se apunta todo lo que hablamos con él.

## Paso a paso (cada lunes)

### 1. Los que no avanzan
- Abre Progreso → «Sin avanzar en la formación».
- Para cada uno, mira si entra o no entra:
- **No entra**: pulsa el botón de WhatsApp (el mensaje ya va escrito con su nombre y lo que le toca), mándalo y, al volver, contesta «Sí, enviado».
- **Entra pero no termina clases**: algo le cuesta. Mira en su ficha «Para repasar» y dónde se quedó. Escríbele: «He visto que estás en la lección 2.3, ¿se te atasca algo? Si quieres, mándanos una consulta y lo vemos.»
- Los que ya tienen mensaje esta semana salen aparte, en «Ya se les escribió esta semana»: no les escribas otra vez.

### 2. Los que se están enfriando
- En Progreso, toca la cifra roja «Descolgado».
- Los que no estaban en la lista del paso 1: abre su fila → «Mandar recordatorio» → el texto «Esta semana» → «Enviar». Es un correo con botones para seguir donde lo dejó.

### 3. Las clases en directo
- Semana a semana → elige cada clase → filtro «No fueron a la clase».
- Si alguien falta 2 semanas seguidas: un mensaje del profe o del monitor (no de dirección): «Te echamos de menos el lunes, ¿todo bien?». Lo de la clase lo lleva mejor quien la da.
- Filtro «Sin entregar la tarea»: no hace falta escribir a todos. Solo a quien además sale en rojo («2 semanas sin hacer nada»).

### 4. Los check-in (semanas 4, 8 y 12)
- Abajo de Semana a semana, abre «Check-in».
- Salen los que están en la semana 4, 8 o 12 de su camino. Pulsa WhatsApp (va escrito), habla con él y al terminar «Hecho» con una línea de lo que te ha dicho.

### 5. Apúntalo en Seguimiento
- Panel → Alumnos → Seguimiento. Para cada alumno con el que has hablado:
- **Estado**: Va bien, Regular o Necesita atención. Los de «Necesita atención» salen arriba para todos.
- **Cómo lo veo**: «Muy motivado pero va lento, trabaja de noche».
- **Qué necesita**: «Repasar el orden de la frase. Le propuse el Spreek Club del viernes».
- **Qué le preocupa**: «La entrevista del inburgering en marzo».
- Basta con una línea en cada uno. Lo que no se apunta se olvida.

### 6. El jueves, un repaso rápido
- Seguimiento → filtro «Necesitan atención»: ¿ha contestado? ¿ha vuelto a entrar? Si no, una llamada o una nota de voz.

## Qué hacemos según el caso
- **3 a 7 días sin entrar**: nada, salvo que esté en su primera semana (entonces un mensaje).
- **Más de 7 días sin entrar**: recordatorio por correo (paso 2).
- **14 días sin terminar ninguna clase**: WhatsApp personal (paso 1).
- **2 semanas seguidas sin clase ni tarea**: mensaje del profe o del monitor (paso 3).
- **3 semanas sin nada, o nos dice que no le da la vida**: proponerle la pausa (proceso «Pausa de la formación») antes de que lo deje.
- **Va muy rápido y quiere más**: Progreso → su fila → en el módulo siguiente, «Abrir ya».
- **Algo de su vida que afecta** (salud, trabajo, mudanza): se apunta en «Qué le preocupa» y el profe lo sabe antes de la clase.

## Lo que hace el monitor
- Antes del Spreek Club: Panel → Alumnos, mira quién está en «Necesita atención».
- Después: «Añadir mi nota» en los alumnos que le han llamado la atención (sale con su nombre y la fecha).

## Está bien hecho cuando
Cada lunes «Sin avanzar en la formación» está contestado, los check-in de la semana están en «Hecho» y cada alumno con el que hemos hablado tiene su nota de esa semana.
""",
    ),
    (
        "Alumnos",
        "Pausa de la formación",
        "Cuándo se ofrece una pausa, cómo se pone y qué pasa con sus clases y sus pagos.",
        """## En corto
- **Quién**: dirección.
- **Cuándo**: cuando el alumno lo pide, o cuando se lo proponemos porque lleva 3 semanas sin poder seguir.
- **Las reglas**: una pausa por alumno, de 2 meses como mucho.

## Qué pasa durante la pausa
- No puede entrar a las clases en directo (Masterclass, Spreek Club y clase semanal). Si lo intenta, ve «Tu formación está en pausa» con un botón para escribirnos.
- Sigue teniendo la formación grabada, la comunidad, las consultas y los mensajes.
- Su camino de 16 semanas se para: la semana no avanza y el día en que termina se corre lo que dure la pausa. Su acceso de 6 meses también se alarga.
- Si paga a plazos, **los cobros siguen**. Hay que decírselo antes.
- No le llegan recordatorios ni avisos de clases.

## Paso a paso

### 1. Antes de ponerla, habla con él
- Pregúntale qué le pasa y si le valdría bajar el ritmo en vez de parar (por ejemplo: solo la formación grabada, sin clases en directo, unas semanas).
- Si quiere la pausa: acordad el día en que empieza y el día en que vuelve.

### 2. Ponla
- Panel → Alumnos → Progreso → su nombre → en el lateral, «Pausa de la formación».
- Pon desde cuándo y hasta cuándo (2 meses como mucho) → Guardar.

### 3. Confírmaselo por escrito
- Por WhatsApp o Mensajes: «Listo, tu formación queda en pausa del 10 de enero al 10 de marzo. Mientras tanto puedes seguir con las lecciones grabadas si te apetece. Tus pagos a plazos siguen igual. El 10 de marzo te escribimos para volver.»
- Apúntalo en Seguimiento: por qué la pide y cuándo vuelve.

### 4. Su vuelta
- El día antes de volver, un mensaje: cuál es su próxima clase y por dónde va en la formación.
- La primera semana después, míralo en la rutina del lunes (proceso de seguimiento).

## Si pasa esto
- **Quiere volver antes**: en el mismo sitio, «Terminar ya». Si la pausa aún no había empezado, se quita y puede usarla más adelante.
- **Ya usó su pausa y pide otra**: lo decide dirección. Lo normal es ofrecerle seguir solo con la parte grabada.
- **Pide que se paren también los pagos**: hoy no se hace. Lo decide dirección caso por caso.

## Está bien hecho cuando
La pausa está puesta en su ficha, el alumno lo tiene por escrito y hay una nota en su Seguimiento con la fecha de vuelta.
""",
    ),
    (
        "Alumnos",
        "Opinión de los alumnos y encuesta de satisfacción",
        "Cuándo les preguntamos qué tal, dónde se guarda y qué hacemos con lo que dicen.",
        """## En corto
- **Quién**: dirección y el monitor.
- **Cuándo**: en los check-in de las semanas 4, 8 y 12, al terminar las 16 semanas y cada vez que alguien nos dice algo.
- **Dónde queda**: en su Seguimiento (Panel → Alumnos → Seguimiento) y, lo que hay que mejorar, en el tablero «Calidad».

## Paso a paso

### 1. Los check-in de las semanas 4, 8 y 12
- Panel → Alumnos → Progreso → Semana a semana → abajo, «Check-in».
- Pulsa WhatsApp (va escrito) y pregúntale tres cosas: qué tal va, qué le cuesta más y qué cambiaría.
- Al terminar, «Hecho» con una línea, y en su Seguimiento lo que te ha dicho.

### 2. Al terminar las 16 semanas
- Propuesta: el último check-in con estas 5 preguntas, por WhatsApp o en una llamada corta:
1. Del 1 al 10, ¿cómo valoras la formación?
2. ¿Qué es lo que más te ha servido?
3. ¿Qué mejorarías?
4. ¿Ya usas el neerlandés en tu día a día? ¿Dónde?
5. ¿Recomendarías la escuela? ¿Por qué?
- Las respuestas, tal cual, en su nota de Seguimiento de esa semana.

### 3. A quien está contento, su testimonio
- Si en el check-in de la semana 8 o 12 te dice que está contento: Panel → Alumnos → Comunidad → Reseñas → invitarle.
- Le sale en la escuela para grabar un vídeo o escribirlo, con su permiso. Tú lo ves, lo apruebas y lo bajas desde ahí.

### 4. Lo que llega sin preguntar
- «¿Te ha servido?» de las consultas privadas, los «Avísanos» de los ejercicios, los mensajes y las encuestas de la comunidad.
- Si es una idea o una queja que se repite, apúntala en el tablero «Calidad».

### 5. Cada 3 meses, leerlo junto
- Dirección lee las notas de los check-in y el tablero «Calidad» del trimestre y decide qué se cambia (proceso «Revisar y actualizar el contenido del curso»).

## Está bien hecho cuando
Cada check-in está en «Hecho» con su nota, y cada trimestre hay en «Calidad» una tarjeta con lo que se ha decidido cambiar.
""",
    ),
    # ── Clases y evaluación ──────────────────────────────────────────────
    (
        "Clases y evaluación",
        "Preparar, dar y grabar una clase en directo",
        "Cada clase de principio a fin: crearla, prepararla, darla y dejar la grabación publicada.",
        """## En corto
- **Quién**: dirección crea las clases en el calendario. El profe (o el monitor, en el Spreek Club) prepara, da y publica la suya.
- **Cuándo**: la clase se crea con una semana de margen. La presentación, como tarde el día antes. La grabación, el mismo día o el siguiente.
- **Dónde**: en el Panel → Clases, todo está en la ficha de cada clase.

## Paso a paso

### 1. Dirección crea la clase (una semana antes)
- Panel → Clases → Calendario → «Nueva clase»: qué clase, qué día y quién la da.
- «Repetir» la crea varias semanas seguidas. Si la clase tiene otro grupo (rood y blauw), marca «Crearla también en…».
- Pon el tema de la semana (Panel → Clases → Calendario, arriba): es el tema de la conversación en todas las clases de esa semana.
- Si hay algo que el profe tiene que saber, escríbelo en la ficha, en «Mensaje para el profe».

### 2. El profe la prepara (como tarde el día antes)
- Panel → Inicio → «Tus próximas clases» → toca la clase.
- En «Preparar»: pon el tema y pulsa «Añadir la presentación de la clase» (PDF). Los alumnos la ven antes y es la que se abre en la pizarra.
- Lo que es solo para ti (otro PDF, audios, enlaces): «Añadir un archivo extra, solo para el equipo».
- Lee el mensaje de dirección y pulsa «Leído».
- Mira «¿Quién viene?» para saber cuántos dijeron que sí.

### 3. El día de la clase
- 10 minutos antes: «Entrar a la sala» (en la ficha o en la página de la clase). Si la sala está apagada, «Encender la sala y entrar».
- La sala graba sola desde que entra la primera persona, y apunta sola quién asiste (10 minutos o más dentro).
- Para enseñar la presentación: botón «Pizarra» → «Enseñar a la clase». Puedes escribir encima.
- En el Spreek Club: las salas pequeñas se reparten desde la propia llamada, y «A todas las salas» enseña la pizarra en todas.
- Si alguien levanta la mano, te sale arriba de la llamada.

### 4. Al terminar
- En la pizarra, «Guardar para los alumnos»: les queda la presentación con lo que escribiste y también sin notas.
- «Apagar la sala» (botón rojo).
- No hace falta hacer nada con la grabación: en unos 15-30 minutos se copia sola para poder recortarla.

### 5. Después (el mismo día o el siguiente)
- En la ficha, pestaña «Después de la clase»:
- **Asistencia**: mírala. Si alguien vino por otro camino, «Corregir asistencia».
- **Grabación**: «Recortar» (quitar la espera del principio y el final) → «Publicar». Si no hay nada que quitar, «Publicar tal cual». A los alumnos que no vinieron les llega el aviso.
- **Cómo fue la clase**: dos líneas. Qué se vio y si alguien se perdió (lo lee dirección para el seguimiento).

## Si pasa esto
- **La sala no grabó**: si la grabaste por otro lado, en la ficha → Grabación → «Pegar enlace».
- **Un alumno va esa semana a la clase del otro grupo**: Panel → Clases → «Grupos» → Alumnos → «Cambiar» → «Mandar una semana al otro grupo».
- **Se cancela la clase**: en la página de la clase, «Avisar a la clase» (campana y correo) lo antes posible.
- **Vacaciones**: Calendario → «Añadir vacaciones», y esos días no se crean clases.

## Lo que mira dirección cada lunes
- Panel → Clases → Presentaciones → «Para revisar»: clases sin presentación o con notas sin guardar para los alumnos.
- Panel → Clases → Clases dadas → «Quién ha dado qué»: las clases de cada profe en el mes, para pagarle.

## Está bien hecho cuando
La clase tiene presentación antes, grabación publicada después y sus dos líneas en «Cómo fue la clase».
""",
    ),
    (
        "Clases y evaluación",
        "Corregir tareas: plazo y criterios",
        "Dónde salen las tareas, en cuánto tiempo se corrigen y cómo se corrige.",
        """## En corto
- **Quién corrige**: el monitor (o un profe). La tarea la pone dirección.
- **Plazo**: 3 días laborables desde que la entrega (propuesta: cámbialo si trabajáis con otro).
- **Dónde**: Panel → Alumnos → Tareas. Te avisa la campana.

## Paso a paso

### 1. Dirección pone la tarea de la semana
- Tareas → «La tarea de la semana» → elige una del banco, mírala y «Poner esta tarea». O «Escribir una nueva».
- Toda tarea lleva lo mismo: la situación, lo que tiene que incluir, el formato, frases útiles y los estándares A1 que trabaja.
- El alumno la ve en su Inicio desde el día de la Masterclass y la entrega hasta el domingo.

### 2. Abre lo que hay por corregir
- Tareas → «Por corregir». La más antigua va arriba.
- Lee lo que se le pedía y luego la entrega entera. Si es una nota de voz, escúchala hasta el final antes de puntuar.

### 3. Puntúa los 4 criterios, de 0 a 3
- **Tarea**: ¿hace lo que se le pide? 0 no responde, 1 una parte, 2 todo, 3 todo y con detalles propios.
- **Vocabulario**: 0 casi todo en español, 1 palabras sueltas, 2 usa bien el del módulo, 3 va más allá.
- **Gramática**: 0 no se entiende la frase, 1 errores que dificultan entender, 2 frases simples correctas, 3 casi sin errores y une frases.
- **Comunicación**: 0 no se entiende, 1 con esfuerzo, 2 sin esfuerzo, 3 natural para su nivel. Si es oral, mira la pronunciación; si es escrita, la ortografía y el orden.
- La escuela suma sola: nota sobre 12. Con 7 o más, logrado. Un 0 en «Tarea» deja la nota como mucho en «En camino».

### 4. Escribe el comentario (o déjalo en una nota de voz)
- Una cosa que está bien.
- Una o dos que mejorar, no más. Si corriges todo, no se queda con nada.
- La frase corregida, como ejemplo.

### 5. «Marcar corregida»
- Al alumno le llega el aviso con su nota y tu comentario. Pasas a la siguiente.

### 6. Mira el progreso (una vez a la semana)
- Tareas → «Progreso»: las notas de cada alumno semana a semana y los 12 estándares A1. Verde es logrado (2 pruebas buenas), ámbar en camino y gris sin pruebas.
- Arriba dice qué estándares tienen logrados menos alumnos: la próxima tarea, para esos.

## Ejemplo de corrección
«¡Muy bien, Ana! Se entiende todo y usas bien las palabras de la casa. Dos cosas: se dice "Ik woon in Rotterdam" (no "Ik woon Rotterdam": falta el in) y "het huis", no "de huis".»

## Si pasa esto
- **Dudas entre dos puntos**: pon el más bajo y dilo en el comentario. Si te pasa mucho, háblalo con dirección.
- **No puedes corregirla a tiempo**: avisa a dirección para que la coja otra persona.
- **La entrega está vacía o es de otra tarea**: un 0 en «Tarea» y dile con amabilidad qué faltaba.
- **Sospechas que no la ha hecho él**: proceso «Autoría y antifraude».

## Está bien hecho cuando
«Por corregir» está vacío o sin nada de más de 3 días laborables, y cada corrección lleva sus 4 criterios y su comentario.
""",
    ),
    (
        "Clases y evaluación",
        "Evaluación y certificado",
        "Cómo sabemos que cada alumno aprende y cuándo recibe su certificado.",
        """## En corto
- **Quién**: la escuela calcula el avance sola. Dirección lo revisa una vez al mes.
- **Qué se mide**: los ejercicios, los módulos superados, las tareas corregidas y la asistencia a las clases en directo.

## Qué se evalúa y dónde se ve
- **Nivel de entrada**: lo dice en el proceso de admisión y se confirma en la llamada. Queda en su ficha.
- **Los ejercicios de cada lección** (Oefening, Lezen, Luisteren, Spreken): se corrigen solos y se guarda la nota de cada intento. El alumno ve sus fallos y lo que le conviene repasar en Mi progreso.
- **Módulo superado**: cuando termina el 80 % de las clases de un módulo. Recibe su insignia y se le abre el siguiente (como mucho, un módulo por semana).
- **La tarea de cada semana**: la corrige el monitor (o un profe) con la rúbrica de 4 criterios, nota sobre 12 (proceso «Corregir tareas»).
- **Los 12 estándares del A1**: cada tarea corregida y cada Lezen y Luisteren cuentan como prueba. Con 2 pruebas buenas, el estándar está logrado. Se ve en Panel → Alumnos → Tareas → Progreso.
- **Las clases en directo**: la sala apunta sola quién vino.

## Paso a paso (una vez al mes, dirección)

### 1. Quién está cerca de terminar
- Panel → Alumnos → Progreso → Camino: los que van por la semana 14 o más.
- Panel → Alumnos → Progreso: los que tienen el 90 % o más de la formación.

### 2. A cada uno, un empujón
- Un mensaje con lo que le falta: «Te quedan 6 clases del módulo 10 y tienes tu certificado».

### 3. El certificado
- Sale solo al superar los 10 módulos: el 80 % de las clases de cada uno. Le llega un correo.
- Tiene su página, se descarga en PDF y lleva impreso su código. Con él, cualquiera comprueba que es nuestro, sin cuenta, en **app.holandesnawar.com/verificar**.
- Dice que ha terminado, no que ha aprobado. Quien no completa la formación no lo recibe.
- Es un certificado propio de Holandés Nawar, no un título oficial (así lo dicen las condiciones de contratación).

### 4. Los que se han quedado lejos
- Si en la semana 16 le queda mucho, no hace falta esperar: se habla con él en el último check-in (proceso de seguimiento) para ver cómo termina.

## Está bien hecho cuando
Cada mes se ha escrito a los que están cerca de terminar y quien completa la formación tiene su certificado.
""",
    ),
    (
        "Clases y evaluación",
        "Autoría y antifraude",
        "Cómo sabemos que el trabajo es del alumno y qué hacemos si algo no cuadra.",
        """## En corto
- **Quién**: los profes avisan, dirección mira y decide.
- **Idea**: no vigilamos a nadie. Lo normal es que todo esté bien; esto es para el caso raro.

## Lo que ya lo hace difícil
- **Cada alumno entra con su correo y su contraseña**. Compartir la cuenta está prohibido en las condiciones de contratación.
- **Las tareas orales van con nota de voz**: el profe oye la misma voz que en clase.
- **En las clases en directo hay cámara y micro**: el profe conoce a sus alumnos.
- **Los ejercicios barajan las opciones** cada vez: no se pueden copiar las respuestas de otro.
- **La escuela guarda** cuándo entra cada alumno y qué clases hace.

## Paso a paso si algo no cuadra

### 1. El profe lo cuenta a dirección
- Por Mensajes, con qué ha visto (otra voz, una tarea igual que la de otro, un texto que no puede haber escrito en A1). Nunca se acusa al alumno.

### 2. Dirección mira
- Su ficha (Progreso → su nombre): a qué horas y qué días entra, si hace clases a un ritmo imposible.
- Si hace falta, «Ver como» para ver lo mismo que él.

### 3. Se habla con él
- Con tranquilidad: «He visto esto, ¿me lo explicas?». Muchas veces hay una razón normal (le ayudó su pareja con una tarea).
- Si se confirma que comparte la cuenta o que no hace él su trabajo, se le recuerdan las condiciones y, si sigue, se aplican.

### 4. Se apunta
- En su Seguimiento: qué pasó, qué se habló y qué se decidió.

## Está bien hecho cuando
Cualquier sospecha queda hablada con el alumno y apuntada, sin que nadie la cuente fuera del equipo.
""",
    ),
    # ── Contenido y calidad ──────────────────────────────────────────────
    (
        "Contenido y calidad",
        "Revisar y actualizar el contenido del curso",
        "Cómo se arreglan los fallos cada semana y cómo se revisa el curso a fondo cada trimestre.",
        """## En corto
- **Quién**: los profes revisan el neerlandés. Dirección decide qué se cambia y lo publica.
- **Cuándo**: los fallos, cada semana. La revisión a fondo, cada 3 meses (propuesta).
- **Dónde**: Panel → Clases → «Fallos avisados», y los Tableros de la formación.

## Cómo está hecho el curso
- Las lecciones (vocabulario, frases, Lezen, Luisteren, ejercicios) están escritas en la propia escuela y se cambian desde ahí: cada cambio queda guardado con su fecha.
- Los vídeos están en Bunny. Los cuadernos (Werkboek) son PDF que se suben como una clase más.
- Antes de publicar un cambio, la escuela pasa un control automático del curso entero (ejercicios con una sola respuesta buena, frases que se pueden formar, sin repetidos).

## Paso a paso

### 1. Cada semana: los fallos avisados
- Panel → Clases → «Fallos avisados». Salen los que han mandado los alumnos desde «¿Ves un fallo? Avísanos».
- Mira cada uno: ¿es un fallo de verdad?
- Si no: «No era un fallo».
- Si sí: «Copiar» y pásalo para arreglarlo. Cuando esté publicado, «Arreglado». Si el alumno dejó comentario, dale las gracias.

### 2. Cada 3 meses: la revisión a fondo (propuesta)
- Cada profe revisa un módulo entero. En los Tableros, una tarjeta por lección con lo que ha visto.
- Lo que se revisa:
- El neerlandés suena natural (lo mira un profe nativo).
- Cada ejercicio tiene una sola respuesta buena y las pistas no dan la respuesta.
- El audio suena bien y los vídeos se ven.
- Lo que han pedido los alumnos en los check-in y en el tablero «Calidad».

### 3. Se decide y se publica
- Dirección lee las tarjetas y decide qué se cambia.
- Lo que cambia mucho (una lección rehecha, un módulo nuevo) se apunta en el tablero «Calidad»: fecha, qué y por qué.
- Si afecta a los alumnos, se les avisa (proceso «Avisar a los alumnos de los cambios»).

## Está bien hecho cuando
«Fallos avisados» no tiene nada sin mirar de más de una semana, y cada trimestre hay una revisión apuntada en «Calidad».
""",
    ),
    (
        "Contenido y calidad",
        "Avisar a los alumnos de los cambios",
        "Qué herramienta usar para cada aviso: Novedad, aviso a la clase o correo.",
        """## En corto
- **Quién**: dirección. El profe puede avisar a su clase.
- **Cuándo**: en cuanto el cambio está listo, no antes.
- **La regla**: un cambio para todos va en una Novedad; uno de una clase, en «Avisar a la clase».

## Qué usar en cada caso
- **Algo nuevo en la escuela o en la formación** (un módulo, una función, un cambio de cómo funcionan las clases): una Novedad.
- **Algo de una sola clase** (cambia el día, se cancela, falta la tarea): «Avisar a la clase».
- **Algo urgente para todos** (la escuela estará parada una hora): Correos y avisos → «Escribir un aviso».
- **Vacaciones**: Calendario → «Añadir vacaciones», y una Novedad.

## Paso a paso: una Novedad

### 1. Escríbela
- Gestión → Novedades → «Nueva novedad»: título, una línea de resumen y el texto. Una foto o un vídeo si ayuda a entenderlo.
- Corto y en positivo: qué cambia, desde cuándo y qué tiene que hacer el alumno (si tiene que hacer algo).

### 2. Mírala antes
- «Mandármela a mí» para verla como llega.

### 3. Publícala
- «Publicar» y «Para toda la escuela». Sale en el Inicio de todos y en la campana.
- Si es importante: «Enviar a todos los alumnos» (por correo). Solo se puede una vez, así que revisa antes.

## Paso a paso: avisar a una clase
- En la página de la clase, en la semana que toca → «Avisar a la clase».
- Elige a quién (toda la clase, o los que no han entregado la tarea, no vieron la grabación…) y por dónde (campana, correo o las dos). Viene un texto escrito que se puede cambiar.
- «Mandármelo a mí» para verlo, y luego «Enviar».

## Está bien hecho cuando
Ningún alumno se entera de un cambio en la clase o por otro alumno: lo ha leído antes en la escuela.
""",
    ),
    (
        "Contenido y calidad",
        "Incidencias técnicas y fallos avisados",
        "Qué hacer cuando algo no funciona: los casos que nos llegan y cómo se arregla cada uno.",
        """## En corto
- **Quién**: dirección. Cualquiera del equipo puede resolver los casos fáciles de abajo.
- **Plazo**: contestar al alumno en 8 horas laborables. Si no puede entrar o no puede dar clase, en el momento.
- **Dónde se ve**: Consultas privadas de tipo técnico, Mensajes, «Fallos avisados» y Panel → Ajustes → Estado.

## Paso a paso

### 1. Entiende qué le pasa
- Pide una captura de pantalla y desde dónde entra (móvil u ordenador, la app o el navegador).
- Si hace falta, «Ver como» desde su ficha: ves la escuela como él (solo mirar).

### 2. Contéstale ya
- Aunque no esté arreglado: «Lo hemos visto, te digo algo hoy».

### 3. Arréglalo (los casos de siempre)
- **No le llega el correo o «el enlace ha caducado»**: Progreso → su nombre → «No puede entrar: darle un enlace para crear su contraseña» → por WhatsApp.
- **Le sale «Algo salió mal» con el texto traducido**: tiene el traductor de Chrome puesto. Que lo quite para esta página.
- **No puede entrar a una clase en directo**: mira en su ficha si tiene la formación en pausa o un pago a plazos sin pagar; si no, Panel → Alumnos → Usuarios → «Quién ve qué» (puede faltarle el grupo).
- **No le va la cámara o el micro en la sala**: que dé permiso al navegador (el candado de al lado de la dirección). En el iPhone, mejor con Safari.
- **Un vídeo sale en negro**: que recargue. Si les pasa a todos con el mismo vídeo, es de Bunny: avisa a dirección.
- **Un ejercicio está mal**: que pulse «¿Ves un fallo? Avísanos» en el ejercicio (o apúntalo tú). Sigue el proceso «Revisar y actualizar el contenido del curso».
- **No le salen los avisos en el móvil**: Mi cuenta → «Avisos en el móvil». En el iPhone, solo con la app o con la escuela puesta en la pantalla de inicio.

### 4. Cierra
- Dile que está arreglado y pídele que lo pruebe.
- Si era una consulta privada, «Responder y dar por resuelta».

## Si no funciona para nadie
- Dirección: Panel → Ajustes → Estado (qué está fallando). Si la escuela no carga para nadie después de un cambio, se vuelve a la versión anterior en Railway (Deployments → la última buena → Redeploy).
- Un mensaje en la comunidad para que sepan que lo estamos mirando.

## Está bien hecho cuando
El alumno tiene respuesta dentro del plazo y confirma que ya le funciona.
""",
    ),
    # ── Administración ───────────────────────────────────────────────────
    (
        "Administración",
        "Devoluciones, desistimiento y garantía",
        "Cómo se devuelve el dinero cuando toca, según las condiciones de contratación.",
        """## En corto
- **Quién**: dirección.
- **Plazos de las condiciones**: 14 días naturales de desistimiento y 15 días de garantía desde la compra. Se devuelve en 14 días como mucho desde que lo pide.
- **La idea**: si tiene derecho, se devuelve rápido y sin discutir.

## Paso a paso

### 1. Lo pide
- Por correo, mensaje o consulta. Necesitas su nombre y el correo con el que pagó.

### 2. Mira la fecha
- Panel → Dinero → Clientes → su nombre: cuándo pagó y cómo (pago único, Klarna o plazos).
- Dentro de los 15 días: se devuelve. Fuera: no, salvo que dirección decida lo contrario por un motivo de peso.

### 3. Pregúntale por qué (sin presionar)
- «Claro, lo hacemos. ¿Nos cuentas qué no te ha encajado? Nos ayuda a mejorar.» Si no quiere contarlo, no pasa nada.

### 4. Devuelve el dinero
- En Stripe: Pagos → busca su pago → «Reembolsar». También vale si pagó con Klarna (Klarna se lo devuelve a él).
- Si pagaba a plazos: además, en Stripe → Suscripciones → su suscripción → «Cancelar», para que no se cobre el siguiente pago.

### 5. Quítale el acceso
- Panel → Alumnos → Usuarios → su cuenta → quitarlo de la escuela.

### 6. Confírmaselo y apúntalo
- Por escrito: «Te hemos devuelto 435 € hoy. Te llegará en unos días según tu banco.»
- En el tablero «Calidad»: fecha, importe y motivo (si lo dio).
- Si la venta era de un closer y aún no se le ha pagado la comisión, no se le paga. Si ya se le pagó, se descuenta de la siguiente.

## Está bien hecho cuando
El dinero está devuelto en Stripe, ya no tiene acceso, lo tiene por escrito y está apuntado en «Calidad».
""",
    ),
    (
        "Administración",
        "Quejas y reclamaciones",
        "Qué hacer cuando alguien no está contento: contestar rápido, escuchar y apuntarlo.",
        """## En corto
- **Quién**: quien la recibe se la pasa a dirección el mismo día. Dirección la lleva.
- **Plazos**: contestar que la hemos recibido en 2 días hábiles (propuesta) y dar una solución en 5 días hábiles como mucho (lo dicen las condiciones de contratación).

## Paso a paso

### 1. Quien la recibe, la pasa
- Aunque parezca pequeña. Por Mensajes a dirección, con lo que ha dicho tal cual.
- Al alumno: «Gracias por decírnoslo. Se lo paso a Rida y te escribe él.»

### 2. Dirección contesta que la ha recibido
- «He leído lo que nos cuentas. Lo miro con el equipo y el jueves te digo qué hacemos.»

### 3. Escuchar al equipo
- Hablar con quien esté implicado (el profe, el closer). Sin buscar culpables: entender qué ha pasado.

### 4. Contestar con una solución
- Por escrito, qué se va a hacer y cuándo. Si tiene razón, decírselo.

### 5. Apuntarlo
- En el tablero «Calidad», una tarjeta: fecha, quién, qué pasó, qué se hizo y cuándo se cerró.
- En su Seguimiento, una línea.
- Si de la queja sale algo que hay que cambiar, se mira en la revisión del trimestre.

## Si no está de acuerdo
Puede escribir otra vez a dirección, que lo vuelve a mirar. Si aun así no hay acuerdo, puede acudir a los organismos de consumo de su país, como dicen las condiciones de contratación.

## Está bien hecho cuando
Tiene respuesta en plazo, por escrito, y la queja está cerrada en «Calidad».
""",
    ),
    (
        "Administración",
        "Protección de datos: quién ve qué",
        "Qué datos guardamos, quién del equipo ve cada cosa y qué hacer si alguien pide los suyos.",
        """## En corto
- **Quién**: dirección.
- **La regla**: cada uno ve solo lo que necesita para su trabajo, y nada de datos de alumnos fuera de la escuela.

## Qué guardamos
Nombre, correo, teléfono, lo que contestó en la admisión, su avance, sus tareas y notas de voz, sus mensajes y sus pagos. Los datos de la tarjeta no los vemos nunca: los guarda Stripe.

## Quién ve qué
- **Alumno**: solo lo suyo.
- **Profes y monitor**: lo que necesitan para dar clase (asistencia, tareas, avance y las notas de seguimiento de sus alumnos). No ven pagos.
- **Closers**: los datos de quien quiere matricularse. No ven el avance de los alumnos.
- **Dirección**: todo.
- **Auditores**: la formación y la comunidad, solo para mirar. Sin datos de alumnos ni dinero.

## En el día a día
- Cada persona del equipo entra con su propia cuenta. Nunca se comparte.
- Las contraseñas y claves no se mandan por WhatsApp ni por correo.
- No se mandan datos de alumnos (listas, capturas con nombres) fuera de la escuela.
- Cuando alguien deja el equipo: ese mismo día, Panel → Alumnos → Usuarios → quitarle el acceso.
- La escuela hace una copia de seguridad cada día y la guarda fuera del servidor 30 días.
- Los archivos privados (facturas, notas de voz, tareas) no se abren con un enlace suelto: piden la sesión.

## Si alguien pide sus datos o que los borremos

### 1. Contestar que lo hemos recibido
- Se resuelve en un mes como mucho.

### 2. Hacerlo
- **Sus datos**: se le manda lo que tenemos de él (su ficha).
- **Borrar la cuenta**: él mismo desde la app (Mi cuenta → Borrar mi cuenta), o dirección desde Panel → Alumnos → Usuarios.
- Los pagos y las facturas se guardan los años que pide la ley de Países Bajos (7 años).

### 3. Confirmarlo por escrito.

## Está bien hecho cuando
Nadie del equipo usa la cuenta de otro, y cada petición de datos está contestada en menos de un mes.
""",
    ),
    (
        "Administración",
        "Acceso para auditores",
        "Cómo se da y se quita el acceso a quien audita la escuela.",
        """## En corto
- **Quién**: dirección.
- **Qué ve el auditor**: la escuela como un alumno que entra hoy, sin datos de alumnos ni dinero.

## Paso a paso

### 1. Crea la cuenta
- Panel → Ajustes → Auditoría: su correo y su nombre → «Crear la cuenta y darme la contraseña».
- La contraseña sale una sola vez. «Copiar las tres líneas para el formulario» y mándalas por el canal que pida el auditor (su formulario, no WhatsApp).

### 2. Compruébala
- «Ver como» en la misma pantalla: tienes que ver la formación entera, la Masterclass, el Spreek Club y la comunidad.

### 3. Lo que ve y lo que no
- Ve: la formación sin candados, la Masterclass y el Spreek Club con sus grabaciones, y la comunidad solo para leer.
- No ve: el panel, los datos de los alumnos, los pagos. No cuenta en las estadísticas ni le llegan correos de alumno.

### 4. Al terminar la auditoría
- Panel → Ajustes → Auditoría → «Quitar el acceso».
- Si la vuelven a pedir: «Otra contraseña».

## Está bien hecho cuando
El auditor entra a la primera y, al terminar, ya no tiene acceso.
""",
    ),
]
