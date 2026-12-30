"""
El banco de retos (23/12/2026): 16 situaciones de la vida real, una por
semana, siguiendo los temas de los 10 módulos. Salen del documento «Banco de
tareas» que se hizo con la rúbrica. La 16, «formulario», es del 30/12/2026: el
estándar de rellenar un formulario casi no salía (ver `services/temas/rueda.py`).

Cada reto:
- `tipo`: «conversacion» (la otra persona habla y el alumno contesta turno a
  turno), «solo» (lo cuenta de un tirón, una grabación) o «escrito» (escribe el
  mensaje y luego lo lee en voz alta: la nota de voz nunca falta).
- `turnos` (conversación): lo que dice la otra persona (`nl`, `es`), lo que
  tiene que contestar (`pide`), un ejemplo (`ejemplo`) y si va también en la
  versión fácil. `nl_facil` cambia la frase cuando la fácil se salta un turno.
- `puntos` (solo y escrito): lo que tiene que decir, con su versión.
- `frases`: ayudas en neerlandés con su traducción.

⚠️ Los datos personales se pueden inventar: lo dice la pantalla
(`datos_inventados`). Nadie tiene que dar su dirección ni su salud de verdad.
⚠️ El neerlandés lo tiene que revisar un profe nativo: hasta que lo marca como
revisado, la pantalla del equipo lo dice.

Esto es solo la semilla: se copia a la tabla la primera vez y desde ahí se
cambia en la escuela. Cambiar algo aquí no toca lo ya copiado.
"""


def _t(nl, es, pide, ejemplo, facil=True, nl_facil="", es_facil=""):
    return {"nl": nl, "es": es, "pide": pide, "ejemplo": ejemplo, "facil": facil, "nl_facil": nl_facil, "es_facil": es_facil}


def _p(texto, facil=True):
    return {"texto": texto, "facil": facil}


def _f(nl, es):
    return {"nl": nl, "es": es}


BANCO: list[dict] = [
    {
        "clave": "presentate", "titulo": "Preséntate al grupo", "nl": "Over jou", "modulo": 1, "tipo": "solo",
        "situacion": "Es tu primer día en un grupo nuevo y todos se presentan. Ahora te toca a ti.",
        "puntos": [_p("Cómo te llamas"), _p("De dónde eres"), _p("Dónde vives"), _p("Qué idiomas hablas", False), _p("A qué te dedicas", False)],
        "frases": [
            _f("Hoi, ik ben …", "Hola, soy …"), _f("Ik kom uit Spanje.", "Soy de España."), _f("Ik woon in Rotterdam.", "Vivo en Róterdam."),
            _f("Ik spreek Spaans en een beetje Nederlands.", "Hablo español y un poco de neerlandés."), _f("Ik werk als kapster.", "Trabajo de peluquera."),
            _f("Leuk om jullie te ontmoeten!", "¡Encantada de conoceros!"),
        ],
        "ejemplo": "Hoi, ik ben Laura. Ik kom uit Spanje en ik woon in Utrecht. Ik spreek Spaans, Engels en een beetje Nederlands. Ik werk als kapster. Leuk om jullie te ontmoeten!",
        "duracion": {"facil": "20-30 segundos", "completa": "30-45 segundos"}, "estandares": [7, 11, 12], "datos_inventados": False,
    },
    {
        "clave": "hijo-enfermo", "titulo": "Tu hijo está enfermo", "nl": "Familie & vrienden", "modulo": 2, "tipo": "escrito",
        "situacion": "Tu hijo Leo está enfermo y hoy no puede ir al colegio. Escribe a su profesora, la «juf» Anna. Después lee tu mensaje en voz alta.",
        "puntos": [_p("Saluda a la profesora"), _p("Di quién eres", False), _p("Di quién está enfermo"), _p("Di qué tiene", False), _p("Di que hoy no va al colegio"), _p("Despídete")],
        "frases": [
            _f("Beste juf Anna,", "Querida profe Anna:"), _f("Ik ben de moeder van Leo.", "Soy la madre de Leo."), _f("Leo is vandaag ziek.", "Leo está enfermo hoy."),
            _f("Hij heeft koorts.", "Tiene fiebre."), _f("Hij komt vandaag niet naar school.", "Hoy no va al colegio."), _f("Met vriendelijke groet,", "Un saludo cordial,"),
        ],
        "ejemplo": "Beste juf Anna,\nIk ben de moeder van Leo. Leo is vandaag ziek. Hij heeft koorts en hij hoest. Hij komt vandaag niet naar school.\nMet vriendelijke groet,\nLaura",
        "duracion": {"facil": "15-25 palabras", "completa": "25-40 palabras"}, "estandares": [5, 11, 12], "datos_inventados": True,
    },
    {
        "clave": "panaderia", "titulo": "Compra en la panadería", "nl": "Eten en drinken", "modulo": 3, "tipo": "conversacion", "quien": "La panadera",
        "situacion": "Estás en la panadería y te toca. La panadera te habla: escúchala y contéstale.",
        "turnos": [
            _t("Goedemorgen! Zegt u het maar.", "¡Buenos días! Dígame.", "Saluda y pide dos cosas", "Goedemorgen. Ik wil graag twee broodjes en een croissant."),
            _t("Anders nog iets?", "¿Algo más?", "Di que no, que eso es todo", "Nee, dank u wel. Dat is alles.", False),
            _t("Dat is dan vijf euro vijftig.", "Son cinco euros con cincuenta.", "Pregunta si puedes pagar con tarjeta", "Kan ik pinnen?"),
            _t("Ja hoor, natuurlijk. Wilt u de bon?", "Sí, claro. ¿Quiere el tique?", "Di que no y da las gracias", "Nee, dank u wel.", False),
            _t("Alstublieft. Een fijne dag!", "Aquí tiene. ¡Que tenga un buen día!", "Da las gracias y despídete", "Dank u wel. U ook een fijne dag!", True, "Ja hoor. Alstublieft, en een fijne dag!", "Sí, claro. Aquí tiene, ¡y que tenga un buen día!"),
        ],
        "frases": [
            _f("Ik wil graag twee broodjes.", "Quiero dos panecillos."), _f("Mag ik ook een croissant?", "¿Me pone también un cruasán?"), _f("Dat is alles.", "Eso es todo."),
            _f("Kan ik pinnen?", "¿Puedo pagar con tarjeta?"), _f("U ook een fijne dag!", "¡Que tenga usted también un buen día!"),
        ],
        "duracion": {"facil": "3 respuestas", "completa": "5 respuestas"}, "estandares": [9, 11, 12], "datos_inventados": False,
    },
    {
        "clave": "ficha-trabajo", "titulo": "Tu ficha del trabajo nuevo", "nl": "Het werk", "modulo": 4, "tipo": "escrito",
        "situacion": "Empiezas en un trabajo nuevo y te piden que te presentes por escrito para tu ficha. Después lee tu ficha en voz alta.",
        "puntos": [_p("Tu nombre y apellido"), _p("Tu dirección", False), _p("Tu fecha de nacimiento", False), _p("De qué trabajas"), _p("Qué días trabajas"), _p("A qué hora empiezas")],
        "frases": [
            _f("Mijn naam is …", "Mi nombre es …"), _f("Mijn adres is Kerkstraat 12 in Utrecht.", "Mi dirección es Kerkstraat 12, en Utrecht."), _f("Ik ben geboren op 12 mei 1990.", "Nací el 12 de mayo de 1990."),
            _f("Ik werk als kok.", "Trabajo de cocinera."), _f("Ik werk van maandag tot en met donderdag.", "Trabajo de lunes a jueves."), _f("Ik begin om acht uur.", "Empiezo a las ocho."),
        ],
        "ejemplo": "Mijn naam is Laura Gómez. Mijn adres is Kerkstraat 12 in Utrecht. Ik ben geboren op 12 mei 1990. Ik werk als kok. Ik werk van maandag tot en met donderdag. Ik begin om acht uur.",
        "duracion": {"facil": "15-25 palabras", "completa": "25-40 palabras"}, "estandares": [5, 6, 11, 12], "datos_inventados": True,
    },
    {
        "clave": "tiempo-libre", "titulo": "Cuenta qué haces en tu tiempo libre", "nl": "Hobby's & vrije tijd", "modulo": 5, "tipo": "solo",
        "situacion": "Una compañera te pregunta en la pausa: «Wat doe jij in je vrije tijd?». Cuéntaselo.",
        "puntos": [_p("Qué te gusta hacer"), _p("Qué día o cuántas veces a la semana"), _p("Con quién lo haces", False), _p("Otra cosa que te gusta", False)],
        "frases": [
            _f("In mijn vrije tijd zwem ik graag.", "En mi tiempo libre me gusta nadar."), _f("Ik sport twee keer per week.", "Hago deporte dos veces por semana."), _f("Op zaterdag ga ik wandelen.", "Los sábados salgo a caminar."),
            _f("samen met mijn vrienden", "con mis amigos"), _f("Ik vind koken ook leuk.", "Cocinar también me gusta."),
        ],
        "ejemplo": "In mijn vrije tijd zwem ik graag. Ik zwem twee keer per week, op dinsdag en donderdag. In het weekend ga ik vaak wandelen, samen met mijn vrienden. Ik vind koken ook leuk.",
        "duracion": {"facil": "20-30 segundos", "completa": "30-45 segundos"}, "estandares": [8, 11, 12], "datos_inventados": False,
    },
    {
        "clave": "quedar", "titulo": "Queda con un amigo", "nl": "Hobby's & vrije tijd", "modulo": 5, "tipo": "conversacion", "quien": "Tu amigo Sem",
        "situacion": "Sem, un amigo, te manda una nota de voz por WhatsApp. Contéstale y quedad para el fin de semana.",
        "turnos": [
            _t("Hoi! Wat ga je dit weekend doen?", "¡Hola! ¿Qué vas a hacer este fin de semana?", "Di qué te apetece hacer e invítale", "Ik wil gaan zwemmen. Heb je zin om mee te gaan?"),
            _t("Ja, leuk! Welke dag kun je?", "¡Sí, qué bien! ¿Qué día puedes?", "Propón un día", "Kun jij op zaterdag?"),
            _t("Dat is goed. Hoe laat?", "Vale. ¿A qué hora?", "Propón una hora", "Zullen we om drie uur afspreken?"),
            _t("Prima. En waar zullen we afspreken?", "Perfecto. ¿Y dónde quedamos?", "Di un sitio", "Bij het zwembad.", False),
            _t("Oké! Moet ik iets meenemen?", "¡Vale! ¿Tengo que llevar algo?", "Pídele que lleve una cosa", "Ja, neem een handdoek mee.", False),
            _t("Top, tot dan!", "¡Genial, hasta entonces!", "Despídete", "Leuk! Tot dan!"),
        ],
        "frases": [
            _f("Heb je zin om mee te gaan?", "¿Te apetece venir?"), _f("Kun jij op zaterdag?", "¿Puedes el sábado?"), _f("Zullen we om drie uur afspreken?", "¿Quedamos a las tres?"),
            _f("Bij het station.", "En la estación."), _f("Tot dan!", "¡Hasta entonces!"),
        ],
        "duracion": {"facil": "4 respuestas", "completa": "6 respuestas"}, "estandares": [9, 10, 11, 12], "datos_inventados": False,
    },
    {
        "clave": "calefaccion", "titulo": "La calefacción no funciona", "nl": "Thuis & wonen", "modulo": 6, "tipo": "escrito",
        "situacion": "La calefacción de tu casa no funciona desde el lunes. Escribe a tu casero, el señor De Vries. Después lee tu mensaje en voz alta.",
        "puntos": [_p("Saluda y di quién eres"), _p("Di qué no funciona"), _p("Di desde cuándo"), _p("Pídele que venga"), _p("Propón un día y una hora", False), _p("Despídete", False)],
        "frases": [
            _f("Beste meneer De Vries,", "Estimado señor De Vries:"), _f("De verwarming doet het niet.", "La calefacción no funciona."), _f("sinds maandag", "desde el lunes"), _f("Het is koud in huis.", "Hace frío en casa."),
            _f("Kunt u langskomen?", "¿Puede pasarse?"), _f("Ik ben dinsdag na vijf uur thuis.", "El martes estoy en casa después de las cinco."),
        ],
        "ejemplo": "Beste meneer De Vries,\nIk ben Laura Gómez van de Kerkstraat 12. De verwarming doet het sinds maandag niet. Het is koud in huis. Kunt u langskomen? Ik ben dinsdag na vijf uur thuis.\nMet vriendelijke groet,\nLaura Gómez",
        "duracion": {"facil": "25-40 palabras", "completa": "40-60 palabras"}, "estandares": [5, 10, 11, 12], "datos_inventados": True,
    },
    {
        "clave": "medico", "titulo": "Llama al médico", "nl": "Gezondheid", "modulo": 7, "tipo": "conversacion", "quien": "La recepcionista",
        "situacion": "No te encuentras bien y llamas a tu médico de cabecera para pedir cita. Contesta la recepcionista: escúchala y respóndele.",
        "turnos": [
            _t("Goedemorgen, huisartsenpraktijk De Linde. Waarmee kan ik u helpen?", "Buenos días, consulta De Linde. ¿En qué puedo ayudarle?", "Saluda, di tu nombre y pide una cita", "Goedemorgen, met Laura Gómez. Ik wil graag een afspraak maken."),
            _t("Dat kan. Wat is uw geboortedatum?", "De acuerdo. ¿Cuál es su fecha de nacimiento?", "Di una fecha de nacimiento", "Twaalf mei negentiennegentig.", False),
            _t("Dank u wel. Wat zijn uw klachten?", "Gracias. ¿Qué le pasa?", "Di qué te pasa", "Ik heb keelpijn en ik heb koorts.", True, "Dat kan. Wat zijn uw klachten?", "De acuerdo. ¿Qué le pasa?"),
            _t("Wat vervelend. Hoelang heeft u daar al last van?", "Vaya. ¿Desde cuándo lo tiene?", "Di desde cuándo", "Al drie dagen."),
            _t("Kunt u morgen om tien uur komen?", "¿Puede venir mañana a las diez?", "Di que sí y repite la hora", "Ja, dat kan. Morgen om tien uur."),
            _t("Heeft u nog een vraag?", "¿Tiene alguna pregunta más?", "Di que no", "Nee, dank u wel.", False),
            _t("Dan zien we u morgen. Beterschap!", "Entonces nos vemos mañana. ¡Que se mejore!", "Da las gracias y despídete", "Dank u wel. Tot morgen!"),
        ],
        "frases": [
            _f("Ik wil graag een afspraak maken.", "Quiero pedir una cita."), _f("Ik heb keelpijn.", "Me duele la garganta."), _f("Ik heb last van mijn rug.", "Tengo molestias en la espalda."),
            _f("Al drie dagen.", "Desde hace tres días."), _f("Sinds gisteren.", "Desde ayer."), _f("Ja, dat kan.", "Sí, puedo."),
        ],
        "duracion": {"facil": "5 respuestas", "completa": "7 respuestas"}, "estandares": [9, 10, 11, 12], "datos_inventados": True,
    },
    {
        "clave": "paciente-nuevo", "titulo": "Preséntate como paciente nuevo", "nl": "Gezondheid", "modulo": 7, "tipo": "escrito",
        "situacion": "Te has mudado y te apuntas a un médico nuevo. Escribe la nota que te piden con tus datos y lo que te pasa. Después léela en voz alta.",
        "puntos": [_p("Un nombre"), _p("Una fecha de nacimiento"), _p("Si eres alérgico a algo", False), _p("Si tomas medicinas", False), _p("Qué te pasa"), _p("Desde cuándo")],
        "frases": [
            _f("Ik ben geboren op 12 mei 1990.", "Nací el 12 de mayo de 1990."), _f("Ik ben allergisch voor noten.", "Soy alérgica a los frutos secos."), _f("Ik gebruik geen medicijnen.", "No tomo medicinas."),
            _f("Ik heb al drie dagen hoofdpijn.", "Me duele la cabeza desde hace tres días."), _f("Ik slaap slecht.", "Duermo mal."),
        ],
        "ejemplo": "Ik ben Laura Gómez. Ik ben geboren op 12 mei 1990. Ik ben allergisch voor noten en ik gebruik geen medicijnen. Ik heb al drie dagen hoofdpijn en ik slaap slecht.",
        "duracion": {"facil": "20-35 palabras", "completa": "35-55 palabras"}, "estandares": [5, 6, 11, 12], "datos_inventados": True,
    },
    {
        "clave": "camino-al-trabajo", "titulo": "Cuenta cómo vas al trabajo", "nl": "Vervoer & reizen", "modulo": 8, "tipo": "solo",
        "situacion": "En la pausa, un compañero te pregunta: «Hoe kom jij naar je werk?». Cuéntale cómo vas al trabajo o a clase.",
        "puntos": [_p("En qué vas"), _p("A qué hora sales de casa"), _p("Cuánto tardas"), _p("Qué haces si llueve", False), _p("A qué hora vuelves a casa", False)],
        "frases": [
            _f("Ik ga met de fiets naar mijn werk.", "Voy al trabajo en bici."), _f("Ik vertrek om half acht.", "Salgo a las siete y media."), _f("Het duurt twintig minuten.", "Tardo veinte minutos."),
            _f("Als het regent, neem ik de bus.", "Si llueve, cojo el autobús."), _f("Om zes uur ben ik weer thuis.", "A las seis estoy otra vez en casa."),
        ],
        "ejemplo": "Ik ga met de fiets naar mijn werk. Ik vertrek om half acht en het duurt twintig minuten. Als het regent, neem ik de bus. Om zes uur ben ik weer thuis.",
        "duracion": {"facil": "20-30 segundos", "completa": "45-60 segundos"}, "estandares": [8, 11, 12], "datos_inventados": False,
    },
    {
        "clave": "cambiar-cita", "titulo": "Cambia tu cita en el ayuntamiento", "nl": "De stad & afspraken", "modulo": 9, "tipo": "conversacion", "quien": "El ayuntamiento",
        "situacion": "Tienes cita en el ayuntamiento el martes a las diez y no puedes ir. Llama para cambiarla.",
        "turnos": [
            _t("Goedemiddag, gemeente Utrecht. Waarmee kan ik u helpen?", "Buenas tardes, ayuntamiento de Utrecht. ¿En qué puedo ayudarle?", "Saluda, di tu nombre y di que quieres cambiar tu cita", "Goedemiddag, met Laura Gómez. Ik wil graag mijn afspraak verzetten."),
            _t("Wanneer is uw afspraak?", "¿Cuándo es su cita?", "Di el día y la hora", "Dinsdag om tien uur."),
            _t("En dan kunt u niet?", "¿Y entonces no puede?", "Di que no y por qué", "Nee, helaas niet. Ik moet dan werken.", False),
            _t("Geen probleem. Welke dag komt u beter uit?", "No pasa nada. ¿Qué día le viene mejor?", "Propón otro día", "Kan het op donderdag?"),
            _t("Ja hoor. 's Ochtends of 's middags?", "Claro. ¿Por la mañana o por la tarde?", "Elige", "Liever 's ochtends.", False),
            _t("Prima, uw afspraak is verzet. U krijgt een e-mail.", "Perfecto, su cita está cambiada. Recibirá un correo.", "Da las gracias y despídete", "Dank u wel. Fijne dag nog!"),
        ],
        "frases": [
            _f("Ik wil graag mijn afspraak verzetten.", "Quiero cambiar mi cita."), _f("Helaas kan ik dan niet.", "Por desgracia, ese día no puedo."), _f("Ik moet dan werken.", "Tengo que trabajar."),
            _f("Kan het op donderdag?", "¿Puede ser el jueves?"), _f("Liever 's ochtends.", "Mejor por la mañana."),
        ],
        "duracion": {"facil": "4 respuestas", "completa": "6 respuestas"}, "estandares": [9, 10, 11, 12], "datos_inventados": True,
    },
    {
        "clave": "un-dia-normal", "titulo": "Cuenta un día normal", "nl": "Dagelijks leven", "modulo": 10, "tipo": "solo",
        "situacion": "Tu profe quiere conocerte mejor. Cuéntale cómo es un día normal, de la mañana a la noche.",
        "puntos": [_p("A qué hora te levantas"), _p("Qué haces por la mañana"), _p("Qué haces por la tarde", False), _p("Qué haces por la noche"), _p("A qué hora te vas a la cama", False)],
        "frases": [
            _f("Ik sta om zeven uur op.", "Me levanto a las siete."), _f("Daarna ga ik naar mijn werk.", "Después voy al trabajo."), _f("'s Middags haal ik mijn kinderen op.", "Por la tarde recojo a mis hijos."),
            _f("'s Avonds kook ik.", "Por la noche cocino."), _f("Om elf uur ga ik naar bed.", "A las once me voy a la cama."),
        ],
        "ejemplo": "Ik sta om zeven uur op. Ik ontbijt en daarna ga ik naar mijn werk. 's Middags haal ik mijn kinderen van school. 's Avonds kook ik en kijken we samen tv. Om elf uur ga ik naar bed.",
        "duracion": {"facil": "30-45 segundos", "completa": "60-90 segundos"}, "estandares": [7, 8, 11, 12], "datos_inventados": False,
    },
    {
        "clave": "drogueria", "titulo": "Pregunta en la droguería", "nl": "Herhaling", "modulo": 10, "tipo": "conversacion", "quien": "El dependiente",
        "situacion": "Buscas pasta de dientes en la droguería y no la encuentras. El dependiente se acerca: contéstale.",
        "turnos": [
            _t("Hallo, kan ik u helpen?", "Hola, ¿le puedo ayudar?", "Pregunta dónde está la pasta de dientes", "Ja, waar vind ik de tandpasta?"),
            _t("In het derde pad, links.", "En el tercer pasillo, a la izquierda.", "Da las gracias y pregunta cuánto cuesta", "Dank u wel. Hoeveel kost die?"),
            _t("Deze kleine kost twee euro.", "Esta pequeña cuesta dos euros.", "Pregunta si la tienen más grande", "Heeft u ook een grotere?", False),
            _t("Ja, deze hier. Die kost vier euro.", "Sí, esta de aquí. Cuesta cuatro euros.", "Di que te llevas esa", "Dan neem ik die.", False),
            _t("Zoekt u nog iets anders?", "¿Busca algo más?", "Di que no y pregunta si puedes pagar con tarjeta", "Nee, dat is alles. Kan ik pinnen?", True, "Twee euro. Zoekt u nog iets anders?", "Dos euros. ¿Busca algo más?"),
            _t("Ja hoor, bij de kassa. Fijne dag!", "Claro, en la caja. ¡Buen día!", "Despídete", "Dank u wel. Fijne dag!"),
        ],
        "frases": [
            _f("Waar vind ik de tandpasta?", "¿Dónde encuentro la pasta de dientes?"), _f("Hoeveel kost die?", "¿Cuánto cuesta?"), _f("Heeft u ook een grotere?", "¿Tiene una más grande?"),
            _f("Dan neem ik die.", "Entonces me llevo esa."), _f("Dat is alles, dank u wel.", "Eso es todo, gracias."),
        ],
        "duracion": {"facil": "4 respuestas", "completa": "6 respuestas"}, "estandares": [9, 11, 12], "datos_inventados": False,
    },
    {
        "clave": "familia-nueva", "titulo": "Sois nuevos en el colegio", "nl": "Herhaling", "modulo": 10, "tipo": "escrito",
        "situacion": "Tu hija empieza en un colegio nuevo. Escribe a su profesora, la «juf» Els: presentad a la familia y haz una pregunta. Después lee tu mensaje en voz alta.",
        "puntos": [_p("Saluda"), _p("Di quiénes sois"), _p("De dónde sois y qué idiomas habláis"), _p("En qué trabajáis", False), _p("En qué curso está tu hija", False), _p("Haz una pregunta práctica"), _p("Despídete")],
        "frases": [
            _f("Wij zijn nieuw op school.", "Somos nuevos en el colegio."), _f("Onze dochter zit in groep 3.", "Nuestra hija está en el «groep 3»."), _f("Wij komen uit Spanje.", "Somos de España."),
            _f("Thuis spreken we Spaans.", "En casa hablamos español."), _f("Hoe laat begint de school?", "¿A qué hora empieza el colegio?"), _f("Met vriendelijke groet,", "Un saludo cordial,"),
        ],
        "ejemplo": "Beste juf Els,\nWij zijn nieuw op school. Ik ben Laura en mijn man heet Pablo. Wij komen uit Spanje en thuis spreken we Spaans. Ik werk als kok en Pablo is timmerman. Onze dochter Sara zit in groep 3. Hoe laat begint de school?\nMet vriendelijke groet,\nLaura Gómez",
        "duracion": {"facil": "30-45 palabras", "completa": "60-80 palabras"}, "estandares": [5, 11, 12], "datos_inventados": True,
    },
    {
        "clave": "presentacion-completa", "titulo": "Tu presentación completa", "nl": "Herhaling", "modulo": 10, "tipo": "solo",
        "situacion": "¿Te acuerdas de tu primer reto? Preséntate otra vez, ahora con todo lo que sabes. Luego escucha los dos.",
        "puntos": [_p("Quién eres y de dónde vienes"), _p("Cuánto tiempo llevas aquí", False), _p("Tu familia"), _p("Tu trabajo"), _p("Tu día normal", False), _p("Tu plan para el fin de semana")],
        "frases": [
            _f("Ik woon nu twee jaar in Nederland.", "Llevo dos años viviendo en Países Bajos."), _f("Ik ben getrouwd en ik heb twee kinderen.", "Estoy casada y tengo dos hijos."), _f("Ik werk in een restaurant.", "Trabajo en un restaurante."),
            _f("Overdag werk ik en 's avonds kook ik.", "De día trabajo y por la noche cocino."), _f("Dit weekend ga ik naar de markt.", "Este fin de semana voy al mercado."),
        ],
        "ejemplo": "Hoi, ik ben Laura en ik kom uit Spanje. Ik woon nu twee jaar in Nederland. Ik ben getrouwd en ik heb twee kinderen. Ik werk als kok bij een restaurant in Utrecht. Overdag werk ik en 's avonds eet ik met mijn gezin. Dit weekend gaan we samen naar de markt.",
        "duracion": {"facil": "30-45 segundos", "completa": "60-90 segundos"}, "estandares": [7, 8, 11, 12], "datos_inventados": False,
    },
    {
        "clave": "formulario", "titulo": "Apúntate al gimnasio", "nl": "Inschrijven", "modulo": 10, "tipo": "escrito",
        "situacion": "Quieres apuntarte al gimnasio de tu barrio y te mandan su formulario. Escribe cada dato con su palabra en neerlandés y, al final, por qué te apuntas. Después léelo en voz alta.",
        "puntos": [_p("Nombre y apellido (voornaam, achternaam)"), _p("Fecha de nacimiento (geboortedatum)"), _p("Dirección y código postal (adres, postcode)"), _p("Teléfono (telefoonnummer)", False), _p("Qué días puedes ir"), _p("Por qué te apuntas", False)],
        "frases": [
            _f("Voornaam: … Achternaam: …", "Nombre: … Apellido: …"), _f("Geboortedatum: 12 mei 1990", "Fecha de nacimiento: 12 de mayo de 1990"), _f("Ik kan op maandag en donderdag.", "Puedo los lunes y los jueves."),
            _f("Ik wil me graag inschrijven.", "Me quiero apuntar."), _f("Ik wil graag meer bewegen.", "Quiero moverme más."),
        ],
        "ejemplo": "Voornaam: Laura\nAchternaam: Gómez\nGeboortedatum: 12 mei 1990\nAdres: Kerkstraat 12, Utrecht\nPostcode: 3511 AB\nTelefoonnummer: 06 12 34 56 78\nIk wil me graag inschrijven, want ik wil meer bewegen. Ik kan op maandag en donderdag na zes uur.",
        "duracion": {"facil": "4 datos y una frase", "completa": "6 datos y 15-25 palabras"}, "estandares": [6, 11, 12], "datos_inventados": True,
    },
]
