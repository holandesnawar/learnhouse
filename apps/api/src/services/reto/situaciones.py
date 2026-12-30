"""
Las situaciones nuevas del reto de 7 días (30/12/2026). Usuario: «si quiere
familia, pues vocabulario y hablar sobre eso».

Cada situación tiene DOS días: el 4 (la primera vez) y el 6 (la misma, un paso
más difícil). Aquí están `familia` y `amigos` enteras y el segundo día de todas.
Las otras del día 4 siguen en `reto._SITUACIONES` (frases) y
`contenido.SITUACIONES` (ejercicios y conversación).

También: `DECIR` (lo que cada uno querría decir y no puede: se elige en las
preguntas, se ve al momento en neerlandés y entra en su día 4) y `OFICIOS` (dos
frases de su trabajo para el día 3).

⚠️ Las mismas reglas que `contenido.py`: la opción buena va PRIMERA, las falsas
no se pueden defender, un solo orden posible en `ordenar`, y todo cambio de
neerlandés pasa por la skill `dutch-content-checker` o por un nativo.
"""

from __future__ import annotations

from src.services.reto.contenido import _d, _hueco, _oido, _ordenar, _responde, _turno


def _f(nl: str, es: str, practica: bool = True, oyes: bool = False) -> dict:
    return {"nl": nl, "es": es, "practica": practica, "oyes": oyes}


#: Los que se eligen en la casa y no estaban: familia y amigos, el día 4.
PRIMERAS: dict[str, dict] = {
    "familia": {
        "nl": "Mijn familie",
        "titulo": "Hablar de la familia",
        "aprendes": "Presentas a los tuyos y preguntas por los suyos.",
        "intro": "De lo primero que se habla en cualquier mesa es de la familia. Hoy la presentas y preguntas por la de los demás.",
        "frases": [
            _f("Dit is mijn zus.", "Esta es mi hermana."),
            _f("Mijn familie woont ver weg.", "Mi familia vive lejos."),
            _f("Ik mis mijn moeder.", "Echo de menos a mi madre."),
            _f("Heb je broers of zussen?", "¿Tienes hermanos o hermanas?"),
            _f("Hoe gaat het met je ouders?", "¿Cómo están tus padres?"),
        ],
        "extra": {
            "titulo": "La familia",
            "palabras": ["de moeder", "de vader", "de zus", "de broer", "de zoon", "de dochter", "de oma", "de opa", "de schoonmoeder", "de schoonvader"],
        },
        "ojo": "«Mijn ouders» son tus padres, los dos. «Mijn vader» es solo tu padre. Y «broers» son solo hermanos varones: para todos, «broers en zussen».",
        "reto": "Enseña hoy una foto de alguien de tu familia y di quién es: «Dit is mijn…».",
        "ejercicios": [
            _oido("Mijn familie woont ver weg.", "Mi familia vive lejos.", ["Mi familia viene mañana.", "Mi familia es muy grande."], "Ver weg: lejos."),
            _hueco("Dit is mijn ___.", "Esta es mi suegra.", "schoonmoeder", ["moeder", "oma"], "Schoon- delante es la familia política: schoonmoeder, schoonvader, schoonzus."),
            _responde("Ja, een broer en een zus.", ["Ja, om acht uur.", "Nee, dank u."], "Te preguntan por hermanos y hermanas, los dos por separado.", oyes="Heb je broers of zussen?", oyes_es="¿Tienes hermanos o hermanas?"),
            _hueco("Hoe gaat het ___ je ouders?", "¿Cómo están tus padres?", "met", ["van", "op"], "«Hoe gaat het met…?» sirve para preguntar por cualquiera."),
            _responde("Goed, dank je. En met jouw moeder?", ["Ja, dat is mijn zus.", "Nee, ver weg."], "Contestas y devuelves la pregunta: así sigue la conversación.", oyes="Hoe gaat het met je familie?", oyes_es="¿Cómo está tu familia?"),
            _ordenar("Mijn familie woont ver weg.", "Mi familia vive lejos.", "Primero quién, luego el verbo y al final dónde.", ["Mijn", "familie", "woont", "ver weg"]),
        ],
        "decir": [_d("Dit is mijn zus. Zij woont ver weg.", "Esta es mi hermana. Vive lejos."), _d("Hoe gaat het met je ouders?", "¿Cómo están tus padres?")],
        "charla": {
            "quien": "Ingrid, tu suegra",
            "donde": "En el sofá, con el álbum de fotos en la mano.",
            "voz": "b",
            "turnos": [
                _turno("Wie is dat op de foto?", "¿Quién es esa de la foto?", "Esta es mi hermana.", "Dit is mijn zus."),
                _turno("Wat leuk! Woont zij ook hier?", "¡Qué bien! ¿Vive también aquí?", "No, mi familia vive lejos.", "Nee, mijn familie woont ver weg."),
                _turno("Dat is niet makkelijk. Mis je ze?", "Eso no es fácil. ¿Los echas de menos?", "Sí, echo de menos a mi madre.", "Ja, ik mis mijn moeder."),
                _turno("Dat begrijp ik heel goed.", "Lo entiendo muy bien.", "¿Y tú? ¿Tienes hermanos o hermanas?", "En jij? Heb je broers of zussen?"),
            ],
        },
    },
    "amigos": {
        "nl": "Nieuwe mensen",
        "titulo": "Conocer gente",
        "aprendes": "Empiezas tú una conversación, y sigue.",
        "intro": "Hablar del tiempo no es una tontería: aquí es la puerta. Con estas frases empiezas tú la conversación.",
        "frases": [
            _f("Lekker weer, hè?", "Qué buen tiempo, ¿eh?"),
            _f("Kom je hier vaak?", "¿Vienes mucho por aquí?"),
            _f("Ik vind het hier gezellig.", "Se está muy a gusto aquí."),
            _f("Wat doe je graag?", "¿Qué te gusta hacer?"),
            _f("Ik hou van muziek.", "Me encanta la música."),
            _f("Leuk om je te ontmoeten!", "¡Un placer conocerte!"),
        ],
        "ojo": "«Gezellig» no tiene traducción exacta: es estar a gusto con gente. Dilo de un bar, de una cena o de una tarde y te mirarán distinto.",
        "reto": "Dile a alguien «Lekker weer, hè?». Si llueve, «Wat een weer, hè?».",
        "ejercicios": [
            _oido("Kom je hier vaak?", "¿Vienes mucho por aquí?", ["¿Vives por aquí?", "¿Vienes mañana?"], "Vaak: a menudo."),
            _hueco("Ik ___ van muziek.", "Me encanta la música.", "hou", ["ben", "doe"], "Houden van: que algo te encante. También es «querer» a una persona."),
            _responde("Ja, heerlijk!", ["Ja, een broer.", "Om half drie."], "«Hè?» al final busca que le des la razón. Dásela.", oyes="Lekker weer, hè?", oyes_es="Qué buen tiempo, ¿eh?"),
            _hueco("Wat doe je ___?", "¿Qué te gusta hacer?", "graag", ["klaar", "nodig"], "Verbo + graag: hacer algo con gusto."),
            _responde("Ik hou van koken.", ["Ik ben moe.", "Ik heb een afspraak."], "Koken es cocinar. Cambia la palabra y ya es la tuya.", oyes="Wat doe je graag?", oyes_es="¿Qué te gusta hacer?"),
            _ordenar("Leuk om je te ontmoeten!", "¡Un placer conocerte!", "«Om… te» y el verbo al final.", ["Leuk", "om je", "te", "ontmoeten"]),
        ],
        "decir": [_d("Lekker weer, hè? Kom je hier vaak?", "Qué buen tiempo, ¿eh? ¿Vienes mucho por aquí?"), _d("Ik hou van muziek. En jij?", "Me encanta la música. ¿Y a ti?")],
        "charla": {
            "quien": "Tim, el amigo de un amigo",
            "donde": "En una terraza. Os acaban de presentar.",
            "voz": "a",
            "turnos": [
                _turno("Hoi, ik ben Tim. Lekker weer, hè?", "Hola, soy Tim. Qué buen tiempo, ¿eh?", "Sí, ¡muy bueno! ¿Vienes mucho por aquí?", "Ja, heerlijk! Kom je hier vaak?"),
                _turno("Ja, bijna elke week. Wat doe je graag?", "Sí, casi cada semana. ¿Qué te gusta hacer?", "Me encanta la música.", "Ik hou van muziek."),
                _turno("O, ik ook! Speel je een instrument?", "¡Ah, a mí también! ¿Tocas algún instrumento?", "No, pero me gusta escuchar música.", "Nee, maar ik luister graag naar muziek."),
                _turno("Leuk! Ik moet nu gaan. Tot de volgende keer!", "¡Qué bien! Me tengo que ir. ¡Hasta la próxima!", "¡Un placer conocerte! ¡Hasta la próxima!", "Leuk om je te ontmoeten! Tot de volgende keer!"),
            ],
        },
    },
}

#: El día 6: la misma situación, un paso más.
SEGUNDAS: dict[str, dict] = {
    "familia": {
        "nl": "Aan tafel",
        "titulo": "La cena, sin perderte",
        "aprendes": "Te sientas a la mesa y participas: repites, alabas y preguntas.",
        "intro": "Todos a la mesa, hablando a la vez. Hoy no sonríes sin enterarte: pides, dices que está rico y preguntas de qué se ríen.",
        "frases": [
            _f("Eet smakelijk!", "¡Que aproveche!"),
            _f("Het eten is heel lekker.", "La comida está muy rica."),
            _f("Mag ik nog een beetje?", "¿Puedo repetir un poco?"),
            _f("Waar gaat het over?", "¿De qué va? ¿De qué habláis?"),
            _f("Ik kon het niet volgen.", "No he podido seguiros."),
            _f("Bedankt voor de uitnodiging!", "¡Gracias por la invitación!"),
        ],
        "ojo": "«Waar gaat het over?» es tu billete de vuelta a la conversación. Nadie se molesta: se acuerdan de que estás y van más despacio.",
        "reto": "En la próxima comida, di «Eet smakelijk!» antes que nadie. Y cuando te pierdas: «Waar gaat het over?».",
        "ejercicios": [
            _oido("Waar gaat het over?", "¿De qué va la conversación?", ["¿A dónde vamos?", "¿Se ha acabado?"], "Gaan over: ir de, tratar de."),
            _hueco("Het eten is heel ___.", "La comida está muy rica.", "lekker", ["druk", "klaar"], "Lekker es para lo que se come. Y para el buen tiempo, y para dormir bien."),
            _responde("Ja, graag! Een klein beetje.", ["Ja, tot morgen!", "Sinds gisteren."], "«Graag» es la forma amable de decir que sí.", oyes="Wil je nog wat?", oyes_es="¿Quieres un poco más?"),
            _responde("Waar gaat het over?", ["Eet smakelijk!", "Ik kom uit Spanje."], "Pregunta de qué va y ya estás dentro otra vez.", pasa="Todos se ríen y no has pillado el chiste."),
            _hueco("Ik kon het niet ___.", "No he podido seguiros.", "volgen", ["eten", "zien"], "Volgen es seguir: una conversación, una clase, una ruta."),
            _ordenar("Mag ik nog een beetje?", "¿Puedo repetir un poco?", "En la pregunta, «mag» va primero.", ["Mag", "ik", "nog", "een beetje"]),
        ],
        "decir": [_d("Eet smakelijk! Het ruikt heerlijk.", "¡Que aproveche! Huele de maravilla."), _d("Sorry, ik kon het niet volgen. Waar gaat het over?", "Perdón, no he podido seguiros. ¿De qué va?")],
        "charla": {
            "quien": "Ingrid, tu suegra",
            "donde": "Cena de familia. Hablan todos a la vez.",
            "voz": "b",
            "turnos": [
                _turno("Zo, eet smakelijk allemaal!", "Venga, ¡que aproveche a todos!", "¡Que aproveche! Huele de maravilla.", "Eet smakelijk! Het ruikt heerlijk."),
                _turno("Wat is er? Je zegt niet zoveel.", "¿Qué pasa? No dices mucho.", "Perdón, no he podido seguiros. ¿De qué va?", "Sorry, ik kon het niet volgen. Waar gaat het over?"),
                _turno("We praten over de vakantie. Ga jij ook op vakantie?", "Hablamos de las vacaciones. ¿Tú también te vas?", "Sí, voy a ver a mi familia.", "Ja, ik ga naar mijn familie."),
                _turno("Wat fijn! Wil je nog een beetje?", "¡Qué bien! ¿Quieres un poco más?", "Sí, por favor. ¡Está muy rico!", "Ja, graag. Het is heel lekker!"),
            ],
        },
    },
    "amigos": {
        "nl": "In een groep",
        "titulo": "Hablar en grupo",
        "aprendes": "Dices lo que piensas aunque hablen cuatro a la vez.",
        "intro": "En grupo se pierde cualquiera. Hoy aprendes a entrar en la conversación y a dar tu opinión.",
        "frases": [
            _f("Dat vind ik ook.", "Yo también lo pienso."),
            _f("Ik weet het niet zeker.", "No lo sé seguro."),
            _f("Mag ik iets vragen?", "¿Puedo preguntar una cosa?"),
            _f("Wat bedoel je?", "¿Qué quieres decir?"),
            _f("Zullen we Nederlands praten?", "¿Hablamos en neerlandés?"),
        ],
        "ojo": "«Dat vind ik ook» (yo también lo pienso) te mete en cualquier conversación con cuatro palabras. No hace falta más para empezar.",
        "reto": "Cuando alguien te cambie al inglés, di: «Zullen we Nederlands praten?».",
        "ejercicios": [
            _oido("Wat bedoel je?", "¿Qué quieres decir?", ["¿Qué quieres beber?", "¿Qué te ha pasado?"], "Bedoelen: querer decir."),
            _hueco("Dat vind ik ___.", "Yo también lo pienso.", "ook", ["niet", "vaak"], "Ook: también."),
            _responde("Zullen we Nederlands praten?", ["Fijn weekend!", "Dank u wel."], "Amable y claro. Casi todo el mundo se alegra.", pasa="Tu amigo ve que te atascas y se pasa al inglés."),
            _responde("Ja, dat vind ik ook.", ["Ja, om tien uur.", "Nee, een beetje."], "Le das la razón y ya estás hablando.", oyes="Het is hier echt gezellig, hè?", oyes_es="Aquí se está muy a gusto, ¿verdad?"),
            _hueco("Mag ik iets ___?", "¿Puedo preguntar una cosa?", "vragen", ["pinnen", "volgen"], "Con esta frase el grupo se calla y te escucha."),
            _ordenar("Zullen we Nederlands praten?", "¿Hablamos en neerlandés?", "Zullen we… abre cualquier propuesta y el otro verbo se va al final."),
        ],
        "decir": [_d("Mag ik iets vragen? Wat bedoel je?", "¿Puedo preguntar una cosa? ¿Qué quieres decir?"), _d("Zullen we Nederlands praten? Ik wil het leren.", "¿Hablamos en neerlandés? Quiero aprenderlo.")],
        "charla": {
            "quien": "Tim, con sus amigos",
            "donde": "Una mesa con seis holandeses.",
            "voz": "a",
            "turnos": [
                _turno("Hey! Shall we speak English for you?", "¿Hablamos en inglés por ti?", "No, ¿hablamos en neerlandés?", "Nee, zullen we Nederlands praten?"),
                _turno("Natuurlijk! We praten over het weekend. Heb jij plannen?", "¡Claro! Hablamos del fin de semana. ¿Tienes planes?", "Todavía no lo sé. ¿Y vosotros?", "Ik weet het nog niet. En jullie?"),
                _turno("Wij gaan een rondje fietsen. Dat is altijd leuk.", "Vamos a dar una vuelta en bici. Siempre está bien.", "Yo también lo pienso.", "Dat vind ik ook."),
                _turno("Ga je mee?", "¿Te vienes?", "¡Sí, qué bien! ¿A qué hora?", "Ja, leuk! Hoe laat?"),
            ],
        },
    },
    "trabajo": {
        "nl": "Met je baas",
        "titulo": "Hablar con tu jefe",
        "aprendes": "Avisas de que llegas tarde, pides un día libre y dices que no.",
        "intro": "Con los compañeros ya puedes. Hoy, lo que cuesta de verdad: hablar con quien manda.",
        "frases": [
            _f("Heb je even tijd?", "¿Tienes un momento?"),
            _f("Ik ben ziek vandaag.", "Hoy me encuentro mal."),
            _f("Ik kom iets later.", "Llego un poco más tarde."),
            _f("Mag ik vrijdag vrij?", "¿Puedo tener el viernes libre?"),
            _f("Dat lukt vandaag niet.", "Hoy no me da tiempo."),
            _f("Ik wil graag meer Nederlands spreken op het werk.", "Me gustaría hablar más neerlandés en el trabajo."),
        ],
        "ojo": "«Dat lukt niet» es la forma holandesa de decir que no sin sonar mal: «no va a ser posible». Mucho mejor que un «nee» a secas.",
        "reto": "Di mañana a alguien del trabajo: «Ik wil graag meer Nederlands spreken». Se lo tomarán en serio.",
        "ejercicios": [
            _oido("Ik kom iets later.", "Llego un poco más tarde.", ["No voy a venir.", "Me voy más pronto."], "Iets later: un poco más tarde."),
            _hueco("Heb je even ___?", "¿Tienes un momento?", "tijd", ["vrij", "werk"], "Con esto empiezas cualquier conversación con tu jefe."),
            _responde("Sorry, dat lukt vandaag niet.", ["Ja, goedemorgen.", "Dank je, jij ook!"], "Dices que no, sin decir «no».", oyes="Kun je vandaag langer blijven?", oyes_es="¿Puedes quedarte más rato hoy?"),
            _hueco("Mag ik vrijdag ___?", "¿Puedo tener el viernes libre?", "vrij", ["ziek", "klaar"], "Vrij: libre. Y vrijdag es viernes: no los mezcles."),
            _responde("Ik ben ziek vandaag.", ["Eet smakelijk!", "Tot vrijdag!"], "Corto y claro. No hace falta explicar más.", pasa="Te has levantado con fiebre y llamas al trabajo."),
            _ordenar("Ik kom vandaag iets later.", "Hoy llego un poco más tarde.", "Detrás del verbo, primero cuándo: vandaag.", ["Ik", "kom", "vandaag", "iets later"]),
        ],
        "decir": [_d("Heb je even tijd? Ik heb een vraag.", "¿Tienes un momento? Tengo una pregunta."), _d("Sorry, dat lukt vandaag niet.", "Lo siento, hoy no me da tiempo.")],
        "charla": {
            "quien": "Karin, tu jefa",
            "donde": "Llamas a la puerta de su despacho.",
            "voz": "b",
            "turnos": [
                _turno("Kom binnen!", "¡Pasa!", "Hola, ¿tienes un momento?", "Hoi, heb je even tijd?"),
                _turno("Ja hoor, wat is er?", "Claro, ¿qué pasa?", "¿Puedo tener el viernes libre?", "Mag ik vrijdag vrij?"),
                _turno("Vrijdag is goed. Kun je dan zaterdag werken?", "El viernes está bien. ¿Puedes trabajar el sábado entonces?", "Lo siento, el sábado no puedo.", "Sorry, zaterdag kan ik niet."),
                _turno("Geen probleem. Je Nederlands gaat trouwens goed!", "No pasa nada. Por cierto, ¡tu neerlandés va muy bien!", "¡Gracias! Me gustaría hablar más neerlandés en el trabajo.", "Dank je! Ik wil graag meer Nederlands spreken op het werk."),
            ],
        },
    },
    "medico": {
        "nl": "In de spreekkamer",
        "titulo": "Dentro de la consulta",
        "aprendes": "Dices dónde te duele y entiendes qué tienes que hacer.",
        "intro": "La cita ya la tienes. Hoy entras, señalas dónde te duele y sales sabiendo qué tomar.",
        "frases": [
            _f("Het doet hier pijn.", "Me duele aquí."),
            _f("Ik heb last van mijn rug.", "Tengo molestias en la espalda."),
            _f("Wat moet ik doen?", "¿Qué tengo que hacer?"),
            _f("Hoe vaak per dag?", "¿Cuántas veces al día?"),
            _f("Kunt u het opschrijven?", "¿Me lo puede escribir?"),
        ],
        "ojo": "«Pijn» es dolor. «Last van» es una molestia, algo que arrastras. Si dudas, señala y di «hier»: el médico hace el resto.",
        "reto": "Apréndete una para siempre: «Kunt u het opschrijven?». Escrito, lo entiendes en casa con calma.",
        "ejercicios": [
            _oido("Hoe vaak per dag?", "¿Cuántas veces al día?", ["¿Desde qué día?", "¿A qué hora del día?"], "Hoe vaak: con qué frecuencia."),
            _hueco("Het doet hier ___.", "Me duele aquí.", "pijn", ["last", "ziek"], "Pijn doen: doler."),
            _responde("Hier, in mijn rug.", ["Om drie uur.", "Twee keer per dag."], "Señala y di «hier». Rug es la espalda.", oyes="Waar doet het pijn?", oyes_es="¿Dónde le duele?"),
            _hueco("Kunt u het ___?", "¿Me lo puede escribir?", "opschrijven", ["uitnodigen", "inschrijven"], "Opschrijven: apuntar. Te salva cuando el médico va deprisa."),
            _responde("Hoe vaak per dag?", ["Fijne dag nog!", "Waar woont u?"], "Lo primero que hay que saber de una pastilla.", oyes="U krijgt tabletten van mij.", oyes_es="Le doy unas pastillas."),
            _ordenar("Ik heb last van mijn rug.", "Tengo molestias en la espalda.", "Last hebben van algo: tener molestias de algo.", ["Ik", "heb last", "van", "mijn rug"]),
        ],
        "decir": [_d("Het doet hier pijn, sinds maandag.", "Me duele aquí, desde el lunes."), _d("Wat moet ik doen? Kunt u het opschrijven?", "¿Qué tengo que hacer? ¿Me lo puede escribir?")],
        "charla": {
            "quien": "El médico",
            "donde": "Entras y te sientas. No va nadie contigo.",
            "voz": "a",
            "turnos": [
                _turno("Goedemorgen. Wat kan ik voor u doen?", "Buenos días. ¿Qué puedo hacer por usted?", "Buenos días. Tengo molestias en la espalda.", "Goedemorgen. Ik heb last van mijn rug."),
                _turno("Waar doet het precies pijn?", "¿Dónde le duele exactamente?", "Me duele aquí.", "Het doet hier pijn."),
                _turno("Oké. U krijgt tabletten van mij.", "Vale. Le doy unas pastillas.", "¿Cuántas veces al día?", "Hoe vaak per dag?"),
                _turno("Twee keer per dag, na het eten.", "Dos veces al día, después de comer.", "¿Me lo puede escribir, por favor?", "Kunt u het opschrijven, alstublieft?"),
            ],
        },
    },
    "colegio": {
        "nl": "Het tienminutengesprek",
        "titulo": "La reunión con la profe",
        "aprendes": "Diez minutos con la profe, y hablas tú.",
        "intro": "Diez minutos, tú y la profe. Se llama así, «tienminutengesprek». Hoy llevas tus preguntas preparadas.",
        "frases": [
            _f("Hoe gaat het met rekenen?", "¿Cómo va en matemáticas?"),
            _f("Speelt mijn kind met andere kinderen?", "¿Juega con otros niños?"),
            _f("Hoe kan ik thuis helpen?", "¿Cómo puedo ayudar en casa?"),
            _f("Thuis spreken we Spaans.", "En casa hablamos español."),
            _f("Kunt u mij een mail sturen?", "¿Me puede mandar un correo?"),
        ],
        "ojo": "En clase no hay «matemáticas» sino «rekenen» (hacer cuentas), «lezen» (leer) y «taal» (lengua). Las tres palabras del boletín.",
        "reto": "Escribe una pregunta para la profe y guárdala en el móvil. «Hoe kan ik thuis helpen?» es de las mejores.",
        "ejercicios": [
            _oido("Hoe kan ik thuis helpen?", "¿Cómo puedo ayudar en casa?", ["¿Cuándo llega a casa?", "¿Tiene deberes en casa?"], "Thuis: en casa. Helpen, al final."),
            _hueco("Thuis ___ we Spaans.", "En casa hablamos español.", "spreken", ["helpen", "sturen"], "Dilo sin apuro: a los profes les ayuda saberlo."),
            _responde("Fijn! En hoe gaat het met rekenen?", ["Nee, om half negen.", "Dank u, u ook!"], "Te alegras y preguntas por lo siguiente.", oyes="Lezen gaat heel goed.", oyes_es="Leer se le da muy bien."),
            _hueco("Kunt u mij een mail ___?", "¿Me puede mandar un correo?", "sturen", ["lezen", "spelen"], "Sturen: mandar. Escrito, lo traduces en casa."),
            _responde("Hoe kan ik thuis helpen?", ["Tot gisteren!", "Eet smakelijk!"], "La pregunta que todo profe quiere oír.", oyes="Rekenen is nog een beetje moeilijk.", oyes_es="Las cuentas aún le cuestan un poco."),
            _ordenar("Hoe gaat het met rekenen?", "¿Cómo va en matemáticas?", "La misma fórmula que con las personas: hoe gaat het met…", ["Hoe", "gaat", "het", "met rekenen"]),
        ],
        "decir": [_d("Hoe gaat het met lezen en rekenen?", "¿Cómo va en lectura y matemáticas?"), _d("Thuis spreken we Spaans. Hoe kan ik helpen?", "En casa hablamos español. ¿Cómo puedo ayudar?")],
        "charla": {
            "quien": "Juf Marieke, la profe",
            "donde": "Una silla pequeña y diez minutos.",
            "voz": "b",
            "turnos": [
                _turno("Welkom! Fijn dat u er bent.", "¡Hola! Qué bien que haya venido.", "Gracias. ¿Cómo va en el colegio?", "Dank u. Hoe gaat het op school?"),
                _turno("Heel goed! Lezen gaat prima.", "¡Muy bien! La lectura va genial.", "¡Qué bien! ¿Y cómo va en matemáticas?", "Fijn! En hoe gaat het met rekenen?"),
                _turno("Dat is nog een beetje moeilijk.", "Eso todavía le cuesta un poco.", "¿Cómo puedo ayudar en casa?", "Hoe kan ik thuis helpen?"),
                _turno("Tien minuten per dag oefenen is genoeg.", "Con practicar diez minutos al día basta.", "Gracias. ¿Me puede mandar un correo?", "Dank u. Kunt u mij een mail sturen?"),
            ],
        },
    },
    "tramites": {
        "nl": "Bellen over een brief",
        "titulo": "Llamar por una carta",
        "aprendes": "Coges el teléfono tú y preguntas qué pone en la carta.",
        "intro": "La carta azul en la mesa. Hoy no se la enseñas a nadie: llamas tú y preguntas.",
        "frases": [
            _f("Ik bel over een brief.", "Llamo por una carta."),
            _f("Ik begrijp de brief niet.", "No entiendo la carta."),
            _f("Moet ik iets betalen?", "¿Tengo que pagar algo?"),
            _f("Voor welke datum?", "¿Antes de qué fecha?"),
            _f("Een momentje, ik pak een pen.", "Un momento, cojo un bolígrafo."),
        ],
        "ojo": "En una carta busca primero dos cosas: «betalen» (pagar) y una fecha detrás de «vóór» (antes de). Si no están, casi nunca corre prisa.",
        "reto": "Abre la carta que tienes por ahí sin abrir. Busca una fecha y la palabra «betalen».",
        "ejercicios": [
            _oido("Moet ik iets betalen?", "¿Tengo que pagar algo?", ["¿Tengo que firmar algo?", "¿Me van a pagar algo?"], "Betalen: pagar. La palabra más importante de una carta."),
            _hueco("Ik ___ over een brief.", "Llamo por una carta.", "bel", ["ben", "heb"], "Bellen: llamar por teléfono."),
            _responde("Een momentje, ik pak de brief.", ["Nee, lekker weer.", "Ja, een tasje."], "Een momentje te da tiempo sin colgar.", oyes="Wat is het nummer op de brief?", oyes_es="¿Qué número pone en la carta?"),
            _hueco("Voor welke ___?", "¿Antes de qué fecha?", "datum", ["brief", "pen"], "Datum: fecha."),
            _responde("Voor welke datum?", ["Hoe oud bent u?", "Waar staat de melk?"], "Ya sabes que hay que pagar: falta saber cuándo.", oyes="U moet nog vijftig euro betalen.", oyes_es="Le quedan cincuenta euros por pagar."),
            _ordenar("Ik begrijp de brief niet.", "No entiendo la carta.", "«Niet» se va al final.", ["Ik", "begrijp", "de brief", "niet"]),
        ],
        "decir": [_d("Goedemorgen, ik bel over een brief.", "Buenos días, llamo por una carta."), _d("Moet ik iets betalen? Voor welke datum?", "¿Tengo que pagar algo? ¿Antes de qué fecha?")],
        "charla": {
            "quien": "Alguien del ayuntamiento",
            "donde": "Al teléfono, con la carta en la mano.",
            "voz": "b",
            "turnos": [
                _turno("Gemeente, goedemorgen. Waarmee kan ik u helpen?", "Ayuntamiento, buenos días. ¿En qué le puedo ayudar?", "Buenos días, llamo por una carta. No la entiendo.", "Goedemorgen, ik bel over een brief. Ik begrijp de brief niet."),
                _turno("Geen probleem. Wat is het nummer op de brief?", "No pasa nada. ¿Qué número pone en la carta?", "Un momento, cojo la carta.", "Een momentje, ik pak de brief."),
                _turno("Ik zie het al. Het gaat over de belasting.", "Ya lo veo. Es por los impuestos.", "¿Tengo que pagar algo?", "Moet ik iets betalen?"),
                _turno("Ja, vijftig euro.", "Sí, cincuenta euros.", "¿Antes de qué fecha?", "Voor welke datum?"),
            ],
        },
    },
    "dia": {
        "nl": "De buren",
        "titulo": "El vecino llama a la puerta",
        "aprendes": "Abres la puerta y resuelves lo que venga.",
        "intro": "Un paquete, el ruido, la bici en medio. Todo pasa en la puerta de casa y hay que contestar en el momento.",
        "frases": [
            _f("Ik woon hiernaast.", "Vivo al lado."),
            _f("Heeft u een pakketje voor mij?", "¿Tiene un paquete para mí?"),
            _f("Sorry voor het lawaai!", "¡Perdón por el ruido!"),
            _f("Kan de muziek iets zachter?", "¿Puede bajar un poco la música?"),
            _f("Geen probleem!", "¡No pasa nada!"),
        ],
        "ojo": "Los paquetes acaban en casa del vecino. «Heeft u een pakketje voor mij?» la vas a usar más que ninguna.",
        "reto": "Saluda hoy a un vecino por algo más que «hoi»: «Hoi, ik woon hiernaast».",
        "ejercicios": [
            _oido("Ik woon hiernaast.", "Vivo al lado.", ["Vivo lejos.", "Vivo arriba."], "Hiernaast: aquí al lado."),
            _hueco("Heeft u een ___ voor mij?", "¿Tiene un paquete para mí?", "pakketje", ["tasje", "bonnetje"], "El -je lo hace pequeño y también más amable."),
            _responde("O, sorry voor het lawaai!", ["Ja, met de fiets.", "Nee, dank u."], "Lawaai: ruido. Pide perdón y se acabó el problema.", oyes="Kan de muziek iets zachter?", oyes_es="¿Puede bajar un poco la música?"),
            _hueco("___ probleem!", "¡No pasa nada!", "Geen", ["Niet", "Nee"], "Geen: ningún. Geen probleem, ningún problema."),
            _responde("O, fijn! Dank u wel!", ["Nee, ik kom uit Spanje.", "Goedenacht, meneer."], "Te guardan el paquete: das las gracias y ya.", oyes="Ik heb een pakketje voor u.", oyes_es="Tengo un paquete para usted."),
            _ordenar("Kan de muziek iets zachter?", "¿Puede bajar un poco la música?", "Se pide así, sin otro verbo: «¿puede la música más suave?».", ["Kan", "de muziek", "iets", "zachter"]),
        ],
        "decir": [_d("Hoi, ik woon hiernaast. Heeft u een pakketje voor mij?", "Hola, vivo al lado. ¿Tiene un paquete para mí?"), _d("Sorry voor het lawaai!", "¡Perdón por el ruido!")],
        "charla": {
            "quien": "El vecino de al lado",
            "donde": "Llamas a su puerta.",
            "voz": "a",
            "turnos": [
                _turno("Goedenavond! Kan ik u helpen?", "¡Buenas noches! ¿Le puedo ayudar?", "Hola, vivo al lado. ¿Tiene un paquete para mí?", "Hoi, ik woon hiernaast. Heeft u een pakketje voor mij?"),
                _turno("Ja, dat klopt! Alstublieft.", "¡Sí, así es! Aquí tiene.", "¡Ah, qué bien! ¡Muchas gracias!", "O, fijn! Dank u wel!"),
                _turno("Graag gedaan. Was er gisteren een feestje bij u?", "De nada. ¿Hubo ayer una fiesta en su casa?", "Sí, ¡perdón por el ruido!", "Ja, sorry voor het lawaai!"),
                _turno("Ach, geen probleem. Fijne avond!", "Bah, no pasa nada. ¡Buenas noches!", "¡Gracias, igualmente!", "Dank u, u ook!"),
            ],
        },
    },
}
SEGUNDAS["pareja"] = {**SEGUNDAS["familia"]}

#: Qué aprende el día 4 en las que ya estaban (para enseñar la semana).
APRENDES_4 = {
    "trabajo": "Saludas, preguntas y pides ayuda sin pasarte al inglés.",
    "medico": "Pides cita por teléfono y cuentas qué te pasa.",
    "tramites": "Te plantas en la ventanilla y sabes qué decir.",
    "colegio": "Avisas al colegio y preguntas, sin llevar a nadie.",
    "pareja": "Saludas, dices que está rico y das las gracias.",
    "dia": "Pagas en la caja y contestas a todo lo que te preguntan.",
}

#: «¿Qué querrías decir ahí?»: lo que elige, y cómo se dice.
DECIR: dict[str, list[dict]] = {
    "trabajo": [
        {"id": "ayuda", "es": "¿Me echas una mano?", "nl": "Kun je me even helpen?"},
        {"id": "despacio", "es": "¿Me lo explicas otra vez?", "nl": "Kun je het nog een keer uitleggen?"},
        {"id": "hablar", "es": "Quiero hablar más en neerlandés", "nl": "Ik wil graag meer Nederlands spreken."},
        {"id": "nopuedo", "es": "Hoy no me da tiempo", "nl": "Dat lukt vandaag niet."},
    ],
    "medico": [
        {"id": "duele", "es": "Me duele aquí", "nl": "Het doet hier pijn."},
        {"id": "hoy", "es": "Necesito ir hoy", "nl": "Kan ik vandaag nog komen?"},
        {"id": "escribir", "es": "¿Me lo puede escribir?", "nl": "Kunt u het opschrijven?"},
        {"id": "yo", "es": "Prefiero hablar yo", "nl": "Ik wil graag zelf praten."},
    ],
    "colegio": [
        {"id": "como", "es": "¿Cómo le va en clase?", "nl": "Hoe gaat het op school?"},
        {"id": "ayudar", "es": "¿Cómo le ayudo en casa?", "nl": "Hoe kan ik thuis helpen?"},
        {"id": "jugar", "es": "¿Quedan un día para jugar?", "nl": "Zullen ze een keer samen spelen?"},
        {"id": "carta", "es": "No he entendido el mensaje", "nl": "Ik begrijp het bericht niet."},
    ],
    "familia": [
        {"id": "va", "es": "¿De qué os reís?", "nl": "Waarom lachen jullie?"},
        {"id": "rico", "es": "Está buenísimo", "nl": "Het is heel lekker."},
        {"id": "seguir", "es": "No puedo seguiros, id más despacio", "nl": "Kunnen jullie iets langzamer praten?"},
        {"id": "feliz", "es": "Me alegro de estar aquí", "nl": "Ik ben blij dat ik hier ben."},
    ],
    "dia": [
        {"id": "donde", "es": "¿Dónde está la leche?", "nl": "Waar staat de melk?"},
        {"id": "espera", "es": "Un momento, por favor", "nl": "Een momentje, alstublieft."},
        {"id": "repite", "es": "¿Qué ha dicho?", "nl": "Wat zegt u?"},
        {"id": "igual", "es": "Gracias, igualmente", "nl": "Dank u, u ook!"},
    ],
    "amigos": [
        {"id": "quedar", "es": "¿Tomamos algo un día?", "nl": "Zullen we een keer iets drinken?"},
        {"id": "nl", "es": "Háblame en neerlandés", "nl": "Zullen we Nederlands praten?"},
        {"id": "pienso", "es": "Yo también lo pienso", "nl": "Dat vind ik ook."},
        {"id": "quedecir", "es": "¿Qué quieres decir?", "nl": "Wat bedoel je?"},
    ],
    "tramites": [
        {"id": "entiendo", "es": "No entiendo esta carta", "nl": "Ik begrijp deze brief niet."},
        {"id": "pagar", "es": "¿Tengo que pagar algo?", "nl": "Moet ik iets betalen?"},
        {"id": "docs", "es": "¿Qué documentos necesito?", "nl": "Welke documenten heb ik nodig?"},
        {"id": "correo", "es": "¿Me lo manda por correo?", "nl": "Kunt u mij een mail sturen?"},
    ],
}

#: Dos frases de su oficio para el día 3.
OFICIOS: dict[str, list[tuple[str, str]]] = {
    "zorg": [("Hoe voelt u zich vandaag?", "¿Cómo se encuentra hoy?"), ("Ik kom zo bij u.", "Ahora mismo estoy con usted.")],
    "horeca": [("Wat wilt u drinken?", "¿Qué quiere beber?"), ("Eet smakelijk!", "¡Que aproveche!")],
    "magazijn": [("Waar moet dit staan?", "¿Dónde va esto?"), ("De bestelling is klaar.", "El pedido está listo.")],
    "schoonmaak": [("Mag ik hier even schoonmaken?", "¿Puedo limpiar aquí un momento?"), ("De vloer is nog nat.", "El suelo está mojado todavía.")],
    "bouw": [("Pas op!", "¡Cuidado!"), ("Waar ligt de boormachine?", "¿Dónde está el taladro?")],
    "kantoor": [("Ik stuur je een mail.", "Te mando un correo."), ("Ik zit in een vergadering.", "Estoy en una reunión.")],
    "it": [("Het werkt niet.", "No funciona."), ("Ik kijk er even naar.", "Le echo un vistazo.")],
    "winkel": [("Kan ik u helpen?", "¿Le puedo ayudar?"), ("Anders nog iets?", "¿Algo más?")],
    "studie": [("Ik moet vandaag leren.", "Hoy tengo que estudiar."), ("Ik heb morgen een examen.", "Mañana tengo un examen.")],
    "zoek": [("Heeft u een vacature?", "¿Tiene alguna vacante?"), ("Ik kan meteen beginnen.", "Puedo empezar ya.")],
    "thuis": [("Ik breng de kinderen naar school.", "Llevo a los niños al colegio."), ("Ik moet nog koken.", "Todavía tengo que cocinar.")],
    "anders": [("Ik werk graag met mensen.", "Me gusta trabajar con gente."), ("Ik begin om acht uur.", "Empiezo a las ocho.")],
}

#: La frase que le quita SU freno, la primera del día 2.
SALVAVIDAS: dict[str, tuple[str, str]] = {
    "blanco": ("Even denken…", "Déjame pensar…"),
    "rapido": ("Kunt u wat langzamer praten?", "¿Puede hablar un poco más despacio?"),
    "ingles": ("Zullen we Nederlands praten?", "¿Hablamos en neerlandés?"),
    "verguenza": ("Ik ben nog aan het leren.", "Todavía estoy aprendiendo."),
}
