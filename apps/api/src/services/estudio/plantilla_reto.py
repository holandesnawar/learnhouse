"""
La campaña del reto de 7 días, con sus textos (28/12/2026). La usa el
Planificador como plantilla «Reto de 7 días»: cada pieza cae en su día con el
guion ya escrito, para retocarlo y grabarlo.

- El primer día de la campaña es el día de salida del reto (lunes); el último, el
  del día 7. `{dia}` se cambia por la fecha de salida escrita («el lunes 11 de
  enero»), así la plantilla vale para la siguiente vez.
- ⚠️ Nada inventado: el antes y después se graba con una persona de verdad y con su
  permiso. Las frases en holandés son las del reto (`services/reto/`): si cambian
  allí, mirarlas aquí.
"""

ENLACE = "https://www.holandesnawar.com/reto"


def _enlace(fuente: str, medio: str, contenido: str) -> str:
    return f"{ENLACE}?utm_source={fuente}&utm_medium={medio}&utm_campaign=reto-ene27&utm_content={contenido}"


BIO = _enlace("instagram", "bio", "bio")
HISTORIA = _enlace("instagram", "stories", "historia")
CORREO = _enlace("systeme", "email", "invitacion")
CIERRE_REEL = "Final (a cámara): «Hago un reto gratis de siete días para que empieces a hablar. Comenta RETO y te mando el enlace».\n\nTexto del post: 7 días, 10 minutos al día, gratis. Empezamos {dia}. Comenta RETO."

#: (día desde la salida, formato, título, objetivo, hora, texto)
PIEZAS: list[tuple[int, str, str, str, str, str]] = [
    (-13, "tarea", "Haz el reto entero en tu móvil", "", "", "Panel → Marketing → Reto de 7 días → Probarlo. Hazlo como si fueras un alumno, con la voz.\n\nMira tres cosas: que se te oye al grabarte, que la corrección contesta y que el día 7 suenan los dos audios. Apunta aquí lo que no te guste."),
    (-12, "tarea", "Un profe nativo lee las frases del reto", "", "", "Que haga el reto entero eligiendo una situación y que mire también las otras cinco. Busca frases que él no diría así."),
    (-10, "grabar", "Grabar tus 7 vídeos del reto", "", "", "Los guiones están en Panel → Marketing → Reto de 7 días. Unos 40 segundos cada uno, en vertical, mirando a cámara y con luz de frente.\n\nSi no llegas a los siete, graba el 1 y el 7: en los demás sale tu mensaje escrito.\n\nAl terminar, pega allí cada enlace."),
    (-9, "grabar", "Grabar los 3 anuncios y los 6 reels", "", "", "Los guiones están en las piezas de los días siguientes. Se graban todos en una mañana, cambiando de camiseta.\n\nPara el anuncio 1 hace falta alguien que haga el reto de verdad esta semana y te dé permiso por escrito para usar su voz."),
    (-8, "tarea", "Abrir el reto y encender los correos", "", "", "En este orden:\n\n1. Panel → Marketing → Reto de 7 días → «Abrir a todos».\n2. En systeme.io, activar el flujo «Reto 7 días» y los nueve correos.\n3. En el Panel, «Pasarlos a systeme.io».\n4. Apuntarte tú con otro correo en holandesnawar.com/reto y ver que te llega el primero.\n\nSi el paso 2 no está hecho, no hagas el 3: la gente se quedaría sin correo."),
    (-7, "anuncio", "Anuncio 1 · Mis dos audios", "ventas", "", "El más fuerte: es la prueba. Con una persona real y su permiso.\n\n0-2 s. Pantalla negra, solo se oye su audio del día 1, tropezando. Letras: «Día 1».\n2-5 s. Corte a su cara, riéndose.\n5-9 s. Su audio del día 7. Letras: «Día 7. Diez minutos al día».\n9-20 s. A cámara: «El primer día me daba vergüenza hasta grabarme. Al final lo dije entero, sin parar».\n20-28 s. Tú, a cámara: «Es un reto gratis de siete días. Te grabas hoy, te grabas el día 7 y oyes la diferencia. Empezamos {dia}».\n\n⚠️ Que diga lo que le haya pasado de verdad, con sus palabras.\n\nTexto: Te grabas hoy, como te salga. Te grabas el día 7. Y oyes la diferencia. 7 días, 10 minutos al día, en español y gratis.\nTítulo: 7 días para hablar holandés\nBotón: Registrarte"),
    (-7, "anuncio", "Anuncio 2 · Te cambian al inglés", "ventas", "", "Tú, a cámara, en la calle o en la puerta de una tienda.\n\n0-3 s. «¿Te ha pasado que empiezas en holandés y te contestan en inglés?».\n3-10 s. «No es que no sepas. Es que te hablan rápido, te quedas en blanco, y la otra persona cambia para ayudarte».\n10-18 s. «Hay una frase que lo para: Kunt u wat langzamer praten? ¿Puede hablar un poco más despacio?».\n18-27 s. «Esa es del día 2 de mi reto. Son siete días, diez minutos al día, hablando tú. Es gratis y empezamos {dia}. Te dejo el enlace aquí abajo».\n\nTexto: No es que no sepas. Es que te hablan rápido y te quedas en blanco. En siete días vas a tener las frases para que no te cambien al inglés.\nTítulo: Que no te cambien al inglés\nBotón: Registrarte"),
    (-7, "anuncio", "Anuncio 3 · Este año sí", "ventas", "", "Tú, a cámara, sentado. Tono tranquilo.\n\n0-4 s. «¿Cuántos eneros llevas diciendo que este año aprendes holandés?».\n4-12 s. «Yo no te voy a pedir que te apuntes a nada. Te pido diez minutos hoy y que te grabes diciendo quién eres. Aunque salga fatal».\n12-22 s. «Dentro de siete días te vuelves a grabar y lo comparas. Si notas la diferencia, ya sabes que puedes».\n22-28 s. «Es gratis, está en español y empezamos {dia}».\n\nTexto: Este año no hagas un propósito. Haz siete días. Diez minutos al día, hablando tú, gratis y en español.\nTítulo: Empieza por 7 días\nBotón: Registrarte"),
    (-7, "correo", "Correo a tu lista · el reto", "alcance", "10:00", "Se manda desde systeme.io como newsletter.\n\nAsunto: Diez minutos al día, siete días\nVista previa: Te grabas hoy, te grabas el día 7 y lo comparas.\n\nHola {first_name}:\n\nTe propongo una cosa para empezar el año. No es un curso ni un propósito.\n\nSon siete días, diez minutos al día, hablando holandés. El primer día te grabas como te salga. El último te grabas otra vez y oyes los dos audios seguidos.\n\nEntre medias aprendes a presentarte, a pedir que te hablen más despacio, a decir en qué trabajas y a resolver la situación que más te cuesta: el médico, el trabajo, el colegio, los trámites.\n\nEs gratis y empezamos {dia}.\n\n[Botón: Apuntarme al reto]\n\nRida\n\nEnlace del botón: " + CORREO),
    (-7, "historia", "Historias · ¿te pasa esto?", "alcance", "18:00", "1. Encuesta: «Cuando intentas hablar holandés, ¿qué te pasa?». Me quedo en blanco / Me cambian al inglés.\n2. «A mí también me pasaba. He montado algo para eso».\n3. «7 días, 10 minutos al día. Gratis. Empezamos {dia}». Con el enlace.\n\nEnlace: " + HISTORIA),
    (-7, "tarea", "Cambiar el enlace de la bio", "", "", "Que la bio lleve al reto hasta que termine la campaña:\n" + BIO + "\n\nY activar en Inrō «Reto de 7 días · comenta RETO», que ya está preparado."),
    (-6, "reel", "Reel 1 · «Half drie» no son las tres y media", "alcance", "18:00", "0-3 s. «Tienes cita a las half drie. ¿A qué hora vas?».\n3-6 s. «Si has dicho tres y media, llegas una hora tarde».\n6-15 s. «Half drie son las dos y media. En holandés se cuenta hacia la hora que viene: media hora para las tres».\n15-20 s. «Half negen, ocho y media. Half elf, diez y media. Al número que oyes, quítale uno».\n\n" + CIERRE_REEL),
    (-5, "reel", "Reel 2 · No digas «Ik ben van Colombia»", "alcance", "18:00", "0-3 s. «Si dices \"Ik ben van Colombia\", se nota que has traducido».\n3-10 s. «Es \"soy de\" palabra por palabra. En holandés se dice: Ik kom uit Colombia. Vengo de Colombia».\n10-16 s. «Di el tuyo ahora mismo, en voz alta: Ik kom uit…». (Pausa y mira a cámara).\n\n" + CIERRE_REEL),
    (-4, "reel", "Reel 3 · Lo que te preguntan en la caja", "alcance", "18:00", "Grábalo entrando o saliendo de un súper, sin grabar a nadie.\n\n0-4 s. «Wilt u het bonnetje? Te lo dicen todos los días y contestas que sí sin saber a qué».\n4-10 s. «El bonnetje es el recibo. Si no lo quieres: Nee, dank u».\n10-16 s. «Y al irte: Fijne dag! Ya has tenido una conversación entera en holandés».\n\n" + CIERRE_REEL),
    (-4, "historia", "Historias · por dentro", "comunidad", "18:00", "Graba tu pantalla haciendo el día 2 del reto.\n\n1. «Así es un día». Se ve la pregunta y tu respuesta con la voz.\n2. «Te dice qué has fallado y por qué».\n3. «Diez minutos. Gratis». Con el enlace.\n\nEnlace: " + HISTORIA),
    (-3, "reel", "Reel 4 · Dos palabras que te faltan", "alcance", "18:00", "0-3 s. «Te dicen Fijne dag! ¿Y tú qué contestas?».\n3-6 s. (Sonríes y te vas callado).\n6-13 s. «Dos palabras: U ook! Igualmente. Y si es alguien de tu edad: Jij ook!».\n13-17 s. «Úsalo hoy. Vas a ver la cara que ponen».\n\n" + CIERRE_REEL),
    (-3, "correo", "Correo a tu lista · quedan tres días", "alcance", "10:00", "Newsletter en systeme.io. A quien ya tiene la etiqueta «Reto 7 días», no: márcala en «excluir».\n\nAsunto: ¿Te guardo sitio?\nVista previa: Empezamos en tres días.\n\nHola {first_name}:\n\nEn tres días empezamos el reto y todavía no te he visto dentro.\n\nSi lo que te frena es que no sabes nada, mejor: empezamos por tu nombre. Si es el tiempo, son diez minutos y los haces cuando quieras.\n\nY si es la vergüenza, nadie más oye tus audios. Solo tú.\n\n[Botón: Apuntarme al reto]\n\nRida\n\nEnlace del botón: " + CORREO.replace("invitacion", "quedan-3")),
    (-2, "reel", "Reel 5 · La frase para no quedarte en blanco", "alcance", "18:00", "0-3 s. «Te hablan rápido en holandés y no entiendes nada. ¿Qué haces?».\n3-8 s. «No cambies al inglés. Di esto: Kunt u wat langzamer praten?».\n8-15 s. «Repítelo conmigo. Kunt u… wat langzamer… praten. ¿Puede hablar un poco más despacio?».\n15-19 s. «Con esa frase la conversación sigue en holandés».\n\n" + CIERRE_REEL),
    (-1, "historia", "Historias · mañana empezamos", "ventas", "18:00", "1. «Mañana empezamos». Si quieres decir cuántos son, mira el número de verdad en el Panel.\n2. Contesta tres dudas que te hayan llegado.\n3. «Último día para empezar con todos». Con el enlace.\n\nEnlace: " + HISTORIA),
    (0, "historia", "Historias · día 1", "comunidad", "09:00", "«Hoy empieza. Si ya estás apuntado, tienes el correo. Haz tu primer día y mándame un mensaje cuando lo termines».\n\nResponde a todos los que te escriban: son los que más cerca están."),
    (1, "reel", "Reel 6 · Preséntate en diez segundos", "alcance", "18:00", "0-3 s. «Cuatro frases y ya te has presentado en holandés».\n3-14 s. «Hoi, ik ben Rida. Ik kom uit… Ik woon in… En ik leer Nederlands». Con cada frase escrita en pantalla. Pon tu ciudad.\n14-18 s. «Ahora tú. Grábate y mándamelo».\n\nFinal: «El reto ya ha empezado y aún puedes entrar: comenta RETO».\n\nTexto del post: Quien se apunta hoy empieza hoy. 7 días, 10 minutos, gratis."),
    (3, "historia", "Historias · a mitad", "comunidad", "18:00", "«¿Quién va por el día 4?». Encuesta: Al día / Voy tarde.\n\nA quien va tarde: «No pasa nada, los días siguen abiertos. Haz hoy el que te toque»."),
    (4, "tarea", "Llamar a quien va en serio", "", "", "Panel → Marketing → Reto de 7 días → «Llamar primero». Con cinco días hechos, o si pide la llamada, la persona entra sola en Matrículas.\n\nEn la ficha está para qué lo quiere y qué le pasa al hablar: empieza la llamada por ahí."),
    (6, "historia", "Historias · día 7", "ventas", "18:00", "1. «Hoy se graban otra vez. Escuchad los dos audios seguidos».\n2. Pide que te manden cómo les ha ido. Solo se publica con permiso.\n3. «Si quieres seguir con nosotros, el botón está al final del reto»."),
    (8, "tarea", "Pedir permiso y guardar los mejores antes y después", "", "", "A quien te haya escrito contento: pídele permiso por escrito para usar sus dos audios. Es el mejor anuncio de la próxima vez."),
    (13, "tarea", "Cerrar la campaña: números y qué repetir", "", "", "Dinero → Campañas. Cuántos se apuntaron, cuántos acabaron, cuántas llamadas y cuántas ventas.\n\nDevuelve la bio a la formación y apaga los anuncios."),
]

PLANTILLA = {
    "nombre": "Reto de 7 días, con los textos escritos",
    "explica": "El primer día es el lunes en que empieza el reto. Trae los guiones de los anuncios, los reels, las historias y los correos.",
    "tipo": "lead-magnet",
    "piezas": [{"dia": d, "formato": f, "titulo": t, "objetivo": o, "hora": h, "desde": "inicio", "texto": x} for d, f, t, o, h, x in PIEZAS],
}
