"""
El reto de 7 días, por dentro (26/12/2026). Usuario: «más humanidad, mejores
respuestas y preguntas… que al grabarse al entrar y al salir note la
diferencia… con ejercicios buenos, que sea algo bien hecho».

`reto.armar` pone las frases de cada día con los datos de la persona. Aquí se le
añade a cada día, también fijo y sin IA:

- `rida`: el mensaje de Rida para ESE día, según lo que la persona contó (para
  qué lo necesita, qué le pasa al hablar, qué haría si ya hablara).
- Las situaciones de la casa y el segundo día de todas, en `situaciones.py`.
- `ejercicios`: escritos a mano, seis por día. Tipos:
  `oido` (suena y se elige qué significa: la frase no se ve hasta contestar),
  `hueco` (falta una palabra), `responde` (te dicen algo, o te pasa algo, y
  eliges qué contestas) y `ordenar`. Todos llevan `porque`: una explicación
  corta que sale al contestar, se acierte o no.
- `decir`: dos frases para decir en voz alta y que se las corrijan.
- `charla`: una conversación hablada. La otra persona habla (audio) y la
  persona contesta con su voz a partir de una pista en español.
- `guion`: lo que Rida puede decir en el vídeo de ese día. Solo sale en el Panel.

⚠️ Reglas al tocar esto:
- La opción buena va la PRIMERA y la pantalla baraja. Las falsas tienen que ser
  imposibles de defender: si alguien las puede dar por buenas, es un fallo.
- En `ordenar`, una sola frase posible con esas fichas (cuidado con el orden
  libre del neerlandés: «Morgen kan ik niet» / «Ik kan morgen niet»).
- Todo cambio de neerlandés, por la skill `dutch-content-checker` o un nativo.
- El español, sin género para la persona («listo/lista» no).
"""

from __future__ import annotations

from typing import Any

# ── Lo que se pregunta de más, y lo que contesta Rida ─────────────────────

TIEMPOS = [
    {"id": "nuevo", "nombre": "Acabo de llegar"},
    {"id": "ano", "nombre": "Menos de un año"},
    {"id": "tres", "nombre": "Entre uno y tres años"},
    {"id": "mas", "nombre": "Más de tres años"},
]

BLOQUEOS = [
    {"id": "blanco", "nombre": "Me quedo en blanco", "detalle": "Sé alguna frase, pero no me sale"},
    {"id": "rapido", "nombre": "Hablan muy rápido", "detalle": "No pillo ni una palabra"},
    {"id": "ingles", "nombre": "Acabo en inglés", "detalle": "Empiezo yo o me cambian ellos"},
    {"id": "verguenza", "nombre": "Me da vergüenza", "detalle": "Mi acento, equivocarme, que me miren"},
]

#: Ideas para «¿qué es lo primero que harías si ya hablaras?». Se puede escribir otra.
METAS = [
    "Ir al médico sin que nadie me acompañe",
    "Hablar con mis compañeros en la pausa",
    "Entender a la familia de mi pareja",
    "Encontrar un trabajo mejor",
    "Ayudar a mis hijos con el colegio",
]

#: Lo que contesta Rida a cada respuesta del principio. Corto, como en un chat.
REACCIONES: dict[str, dict[str, str]] = {
    "vive": {
        "nl": "Perfecto. Entonces lo que aprendas hoy lo puedes usar hoy mismo.",
        "be": "Muy bien. En Flandes el acento cambia, pero estas frases te sirven igual.",
        "fuera": "Qué buena idea empezar antes de mudarte. Vas a llegar con frases ya hechas.",
    },
    "tiempo": {
        "nuevo": "Buen momento: vas a coger el idioma desde el principio.",
        "ano": "Todavía estás a tiempo de que el inglés no se te quede pegado.",
        "tres": "Ya has oído mucho holandés, aunque no lo parezca. Esta semana lo sacamos.",
        "mas": "Nunca es tarde. Llevas años oyéndolo: ahora toca hablarlo.",
    },
    "motivo": {
        "trabajo": "Te entiendo. Estar en la pausa del café sin entender nada cansa mucho.",
        "medico": "Te entiendo. Ir al médico y que otro hable por ti no gusta a nadie.",
        "tramites": "Las cartas del gemeente… Vamos a quitarles el miedo.",
        "colegio": "Eso toca por dentro. Vas a poder hablar tú con la profe.",
        "pareja": "Sé cómo es sonreír en la mesa sin enterarte. Vamos a cambiarlo.",
        "dia": "Es lo que más vas a usar: cada día, en cada tienda.",
        "familia": "La familia se cuela en todas las conversaciones. Vas a poder hablar de la tuya.",
        "amigos": "Empezar una conversación es lo más difícil. Vas a llevar las frases puestas.",
    },
    "bloqueo": {
        "blanco": "Pasa muchísimo. Se quita diciendo las mismas frases en voz alta, y eso haremos.",
        "rapido": "El día 2 es para ti: frases para que te hablen más despacio.",
        "ingles": "Pasa siempre. Te voy a dar la frase para que no te cambien al inglés.",
        "verguenza": "Aquí no te mira nadie. Equivócate todo lo que quieras.",
    },
    "nivel": {
        "nada": "Genial, empezamos de cero y juntos.",
        "palabras": "Con palabras sueltas ya se hacen frases. Vas a verlo hoy.",
        "algo": "Entonces vamos a que te salga más rápido y con menos dudas.",
    },
}


# ── Atajos para escribir ejercicios ───────────────────────────────────────


def _oido(nl: str, es: str, otras: list[str], porque: str) -> dict:
    return {"tipo": "oido", "nl": nl, "opciones": [es, *otras], "porque": porque}


def _hueco(frase: str, es: str, buena: str, otras: list[str], porque: str) -> dict:
    return {"tipo": "hueco", "frase": frase, "es": es, "opciones": [buena, *otras], "porque": porque, "nl": frase.replace("___", buena)}


def _responde(buena: str, otras: list[str], porque: str, oyes: str = "", oyes_es: str = "", pasa: str = "") -> dict:
    """`oyes`: lo que te dicen (con audio). `pasa`: la situación, en español."""
    return {"tipo": "responde", "oyes": oyes, "oyes_es": oyes_es, "pasa": pasa, "opciones": [buena, *otras], "nl": buena, "porque": porque}


def _ordenar(nl: str, es: str, porque: str, fichas: list[str] | None = None) -> dict:
    """`fichas`: para juntar dos palabras en una ficha si sueltas admiten otro orden."""
    return {"tipo": "ordenar", "nl": nl, "es": es, "fichas": fichas or nl.rstrip(".!?").split(" "), "porque": porque}


def _turno(oyes: str, oyes_es: str, di: str, nl: str) -> dict:
    """`di`: lo que tiene que contestar, en español. `nl`: una buena respuesta."""
    return {"oyes": oyes, "oyes_es": oyes_es, "di": di, "nl": nl}


def _d(nl: str, es: str) -> dict:
    return {"nl": nl, "es": es}


# ── Las seis situaciones (días 4 y 6) ─────────────────────────────────────

SITUACIONES: dict[str, dict] = {
    "trabajo": {
        "ejercicios": [
            _oido("Ik ben klaar.", "Ya he terminado.", ["Lo tengo claro.", "Me voy a casa."], "Klaar no es «claro»: es «terminado»."),
            _hueco("Ik ___ een vraag.", "Tengo una pregunta.", "heb", ["ben", "doe"], "Tener es hebben: ik heb een vraag."),
            _responde("Kun je me even helpen?", ["Ik ben klaar.", "Fijn weekend!"], "«Even» quita peso: «un momentito».", pasa="No sabes cómo se hace algo y tienes a un compañero al lado."),
            _hueco("Wat ___ ik nu doen?", "¿Qué tengo que hacer ahora?", "moet", ["ben", "heb"], "Moeten es «tener que». El verbo «doen» se va al final."),
            _responde("Nee, nog niet.", ["Ja, goedemorgen.", "Ik heb een vraag."], "«Nog niet» es «todavía no».", oyes="Ben je al klaar?", oyes_es="¿Ya has terminado?"),
            _ordenar("Kun je me even helpen?", "¿Me puedes ayudar un momento?", "En una pregunta el verbo va primero y «helpen» cierra la frase."),
        ],
        "decir": [_d("Goedemorgen allemaal! Ik heb een vraag.", "¡Buenos días a todos! Tengo una pregunta."), _d("Wat moet ik nu doen?", "¿Qué tengo que hacer ahora?")],
        "charla": {
            "quien": "Mark, un compañero",
            "donde": "Acabas de llegar al trabajo.",
            "voz": "a",
            "turnos": [
                _turno("Goedemorgen! Alles goed?", "¡Buenos días! ¿Todo bien?", "Buenos días. Sí, todo bien.", "Goedemorgen! Ja, alles goed."),
                _turno("Mooi. Het is druk vandaag.", "Bien. Hoy hay mucho lío.", "¿Qué tengo que hacer ahora?", "Wat moet ik nu doen?"),
                _turno("Je werkt vandaag samen met Lisa.", "Hoy trabajas con Lisa.", "Vale, está bien.", "Oké, dat is goed."),
                _turno("Heb je nog vragen?", "¿Tienes alguna pregunta más?", "Sí. ¿Me puedes ayudar un momento?", "Ja, kun je me even helpen?"),
            ],
        },
    },
    "medico": {
        "ejercicios": [
            _oido("Sinds gisteren.", "Desde ayer.", ["Hasta mañana.", "Hace un año."], "Sinds es «desde»; gisteren, «ayer»."),
            _hueco("Ik ___ hoofdpijn.", "Me duele la cabeza.", "heb", ["ben", "doe"], "El dolor «se tiene»: ik heb hoofdpijn."),
            _responde("Ik heb koorts en keelpijn.", ["Ik heb een afspraak om tien uur.", "Nee, dank u."], "«Klachten» son tus síntomas, no una queja.", oyes="Wat zijn uw klachten?", oyes_es="¿Qué síntomas tiene?"),
            _hueco("Ik wil graag een ___ maken.", "Quería pedir una cita.", "afspraak", ["vraag", "pijn"], "Een afspraak maken: pedir cita. Sirve para el médico, el banco y la peluquería."),
            _responde("Sinds gisteren.", ["Om tien uur.", "Tot morgen."], "Te preguntan desde cuándo, así que empieza por «sinds».", oyes="Hoelang heeft u dat al?", oyes_es="¿Desde cuándo lo tiene?"),
            _ordenar("Kan ik vandaag nog komen?", "¿Puedo ir hoy mismo?", "«Vandaag nog» es «hoy mismo». El segundo verbo, al final.", ["Kan", "ik", "vandaag nog", "komen"]),
        ],
        "decir": [_d("Goedemorgen, ik wil graag een afspraak maken.", "Buenos días, quería pedir una cita."), _d("Ik heb hoofdpijn en koorts.", "Me duele la cabeza y tengo fiebre.")],
        "charla": {
            "quien": "La recepcionista del médico",
            "donde": "Llamas tú. Nadie te acompaña.",
            "voz": "b",
            "turnos": [
                _turno("Huisartsenpraktijk De Linde, goedemorgen.", "Consulta De Linde, buenos días.", "Buenos días, quería pedir una cita.", "Goedemorgen, ik wil graag een afspraak maken."),
                _turno("Wat zijn uw klachten?", "¿Qué síntomas tiene?", "Me duele la cabeza y tengo fiebre.", "Ik heb hoofdpijn en koorts."),
                _turno("Hoelang heeft u dat al?", "¿Desde cuándo lo tiene?", "Desde ayer.", "Sinds gisteren."),
                _turno("Kunt u vandaag om drie uur komen?", "¿Puede venir hoy a las tres?", "Sí, está bien. ¡Gracias!", "Ja, dat is goed. Dank u wel!"),
            ],
        },
    },
    "tramites": {
        "ejercicios": [
            _oido("Ik heb een brief gekregen.", "He recibido una carta.", ["He escrito una carta.", "Necesito una carta."], "Gekregen viene de krijgen: recibir."),
            _hueco("Welke documenten heb ik ___?", "¿Qué documentos necesito?", "nodig", ["graag", "klaar"], "Necesitar es «nodig hebben»: ik heb het nodig."),
            _responde("Ja, om elf uur.", ["Ja, een brief.", "Tot morgen!"], "Con la hora de tu cita ya te encuentran.", oyes="Heeft u een afspraak?", oyes_es="¿Tiene cita?"),
            _hueco("Kunt u dit ___?", "¿Me puede explicar esto?", "uitleggen", ["inschrijven", "krijgen"], "Uitleggen: explicar. Con señalar la carta y decir esto, te ayudan."),
            _responde("Ja, alstublieft.", ["Ja, om elf uur.", "Fijn weekend!"], "«Alstublieft» también es «aquí tiene», al dar algo.", oyes="Heeft u uw paspoort bij u?", oyes_es="¿Lleva su pasaporte?"),
            _ordenar("Welke documenten heb ik nodig?", "¿Qué documentos necesito?", "«Nodig» se va al final de la frase."),
        ],
        "decir": [_d("Goedemorgen, ik heb een afspraak.", "Buenos días, tengo una cita."), _d("Ik heb een brief gekregen. Kunt u dit uitleggen?", "He recibido una carta. ¿Me lo puede explicar?")],
        "charla": {
            "quien": "Alguien en la ventanilla",
            "donde": "En el gemeente. Es tu turno.",
            "voz": "b",
            "turnos": [
                _turno("Goedemorgen, waarmee kan ik u helpen?", "Buenos días, ¿en qué le puedo ayudar?", "Buenos días, tengo una cita.", "Goedemorgen, ik heb een afspraak."),
                _turno("Prima. Waar komt u voor?", "Perfecto. ¿Para qué viene?", "Quiero empadronarme.", "Ik wil me inschrijven."),
                _turno("Heeft u alle documenten bij u?", "¿Trae todos los documentos?", "¿Qué documentos necesito?", "Welke documenten heb ik nodig?"),
                _turno("Uw paspoort en uw huurcontract.", "Su pasaporte y su contrato de alquiler.", "Aquí tiene.", "Alstublieft."),
            ],
        },
    },
    "colegio": {
        "ejercicios": [
            _oido("Mijn kind is vandaag ziek.", "Mi hijo está enfermo hoy.", ["Mi hijo llega tarde hoy.", "Mi hijo tiene deberes hoy."], "Ziek: enfermo. Es la frase para avisar al colegio."),
            _hueco("Hoe ___ is de school uit?", "¿A qué hora termina el colegio?", "laat", ["lang", "veel"], "La hora se pregunta con «hoe laat»."),
            _responde("Hij heeft koorts.", ["Hij is acht jaar.", "Hij heeft huiswerk."], "«Wat heeft hij?» es «¿qué le pasa?».", oyes="Wat heeft hij?", oyes_es="¿Qué le pasa?"),
            _hueco("Ik heb een vraag ___ het huiswerk.", "Tengo una pregunta sobre los deberes.", "over", ["van", "op"], "Una pregunta es siempre «over» algo."),
            _responde("Ik weet het nog niet.", ["Tot gisteren.", "Het huiswerk."], "Para cuando no lo sabes: «todavía no lo sé».", oyes="Komt hij morgen weer naar school?", oyes_es="¿Vuelve mañana al colegio?"),
            _ordenar("Hoe laat is de school uit?", "¿A qué hora termina el colegio?", "«Uit» va al final: is … uit, «se acaba»."),
        ],
        "decir": [_d("Goedemorgen, mijn kind is vandaag ziek.", "Buenos días, mi hijo está enfermo hoy."), _d("Ik heb een vraag over het huiswerk.", "Tengo una pregunta sobre los deberes.")],
        "charla": {
            "quien": "La secretaría del colegio",
            "donde": "Tu hijo está enfermo y llamas para avisar.",
            "voz": "b",
            "turnos": [
                _turno("Basisschool De Regenboog, goedemorgen.", "Colegio De Regenboog, buenos días.", "Buenos días, mi hijo está enfermo hoy.", "Goedemorgen, mijn kind is vandaag ziek."),
                _turno("Ach, wat vervelend. Wat heeft hij?", "Vaya, qué pena. ¿Qué le pasa?", "Tiene fiebre.", "Hij heeft koorts."),
                _turno("Komt hij morgen weer naar school?", "¿Vuelve mañana al colegio?", "Todavía no lo sé.", "Ik weet het nog niet."),
                _turno("Geen probleem. Beterschap voor hem!", "No pasa nada. ¡Que se mejore!", "¡Muchas gracias!", "Dank u wel!"),
            ],
        },
    },
    "pareja": {
        "ejercicios": [
            _oido("Mag ik nog een beetje?", "¿Puedo repetir un poco?", ["¿Me ayudas un poco?", "¿Nos vamos ya?"], "Nog een beetje: un poco más."),
            _hueco("Het eten is heel ___.", "La comida está muy rica.", "lekker", ["klaar", "druk"], "Lekker es para lo que se come. Y para el buen tiempo, y para dormir bien."),
            _responde("Ja, graag!", ["Ja, tot morgen!", "Sinds gisteren."], "«Graag» es la forma amable de decir que sí.", oyes="Wil je nog wat drinken?", oyes_es="¿Quieres beber algo más?"),
            _hueco("Leuk om ___ te zien!", "¡Qué bien veros!", "jullie", ["wij", "mijn"], "Jullie: vosotros, o ustedes de confianza."),
            _responde("Ja, het was heel lekker!", ["Nee, om acht uur.", "Ja, ik kom uit de keuken."], "En pasado, «is» cambia a «was».", oyes="Heb je lekker gegeten?", oyes_es="¿Has comido bien?"),
            _ordenar("Bedankt voor de uitnodiging!", "¡Gracias por la invitación!", "Dar las gracias por algo: bedankt voor…"),
        ],
        "decir": [_d("Leuk om jullie te zien!", "¡Qué bien veros!"), _d("Het eten is heel lekker. Mag ik nog een beetje?", "La comida está muy rica. ¿Puedo repetir un poco?")],
        "charla": {
            "quien": "Ingrid, la madre de tu pareja",
            "donde": "Llegas a comer a su casa.",
            "voz": "b",
            "turnos": [
                _turno("Hoi! Kom binnen! Hoe gaat het?", "¡Hola! ¡Pasa! ¿Qué tal?", "¡Bien! ¡Qué bien veros!", "Goed! Leuk om jullie te zien!"),
                _turno("Vind je het lekker?", "¿Te gusta la comida?", "Sí, la comida está muy rica.", "Ja, het eten is heel lekker."),
                _turno("Wil je nog iets?", "¿Quieres algo más?", "Sí, ¿puedo repetir un poco?", "Ja, mag ik nog een beetje?"),
                _turno("Natuurlijk! Fijn dat je er bent.", "¡Claro! Qué bien que hayas venido.", "¡Gracias por la invitación!", "Bedankt voor de uitnodiging!"),
            ],
        },
    },
    "dia": {
        "ejercicios": [
            _oido("Wilt u het bonnetje?", "¿Quiere el recibo?", ["¿Quiere una bolsa?", "¿Paga con tarjeta?"], "Het bonnetje es el tique. Te lo preguntan en cada compra."),
            _hueco("Waar ___ de melk?", "¿Dónde está la leche?", "staat", ["gaat", "heeft"], "Lo que está de pie, como un cartón de leche, «staat»."),
            _responde("Nee, die heb ik niet.", ["Nee, om tien uur.", "Ja, de melk."], "Para no liarte: no la tengo, y ya.", oyes="Heeft u een klantenkaart?", oyes_es="¿Tiene tarjeta de cliente?"),
            _hueco("Mag ik ___?", "¿Puedo pagar con tarjeta?", "pinnen", ["praten", "staan"], "Pinnen: pagar con tarjeta."),
            _responde("Dank u, u ook!", ["Nee, dank u.", "Goedemorgen."], "«U ook» es «igualmente», de usted.", oyes="Fijne dag nog!", oyes_es="¡Que tenga un buen día!"),
            _ordenar("Mag ik een tasje?", "¿Me da una bolsa?", "Con «mag ik…?» pides casi cualquier cosa sin sonar brusco."),
        ],
        "decir": [_d("Goedemiddag! Waar staat de melk?", "¡Buenas tardes! ¿Dónde está la leche?"), _d("Nee, dank u. Fijne dag!", "No, gracias. ¡Que tenga un buen día!")],
        "charla": {
            "quien": "La cajera",
            "donde": "En la caja, con gente detrás.",
            "voz": "b",
            "turnos": [
                _turno("Goedemiddag! Heeft u alles gevonden?", "¡Buenas tardes! ¿Lo ha encontrado todo?", "Sí, gracias.", "Ja, dank u."),
                _turno("Wilt u een tasje?", "¿Quiere una bolsa?", "Sí, una bolsa, por favor.", "Ja, een tasje, alstublieft."),
                _turno("Dat is dan twaalf euro vijftig.", "Son doce cincuenta.", "¿Puedo pagar con tarjeta?", "Mag ik pinnen?"),
                _turno("Natuurlijk. Wilt u het bonnetje?", "Claro. ¿Quiere el recibo?", "No, gracias. ¡Que tenga un buen día!", "Nee, dank u. Fijne dag!"),
            ],
        },
    },
}


# ── Los días que no dependen de la situación ──────────────────────────────


def _dia_1(nombre: str, origen: str, origen_es: str, vive: str, sitio: str, sitio_es: str) -> dict:
    fuera = vive == "fuera"
    de = origen or "Spanje"
    de_es = origen_es if origen else "España"
    en, en_es = (sitio, sitio_es) if not fuera else ("Utrecht", "Utrecht")
    turnos = [_turno("Hoi! Ik ben Sanne. En jij?", "¡Hola! Soy Sanne. ¿Y tú?", f"Hola, soy {nombre}.", f"Hoi, ik ben {nombre}.")]
    if origen:
        turnos.append(_turno("Leuk! Waar kom je vandaan?", "¡Qué bien! ¿De dónde eres?", f"Soy de {origen_es}.", f"Ik kom uit {origen}."))
    else:
        turnos.append(_turno("Leuk! Welke taal spreek je?", "¡Qué bien! ¿Qué idioma hablas?", "Hablo español.", "Ik spreek Spaans."))
    if fuera:
        turnos.append(_turno("En woon je in Nederland?", "¿Y vives en Países Bajos?", "No, todavía no vivo en Países Bajos.", "Nee, ik woon nog niet in Nederland."))
    else:
        turnos.append(_turno("En waar woon je?", "¿Y dónde vives?", f"Vivo en {sitio_es}.", f"Ik woon in {sitio}."))
    turnos.append(_turno("Je spreekt al goed Nederlands!", "¡Ya hablas bien neerlandés!", "¡Gracias! Estoy aprendiendo neerlandés.", "Dank je! Ik leer Nederlands."))
    casa = _d(f"Ik woon in {sitio} en ik leer Nederlands.", f"Vivo en {sitio_es} y estoy aprendiendo neerlandés.") if not fuera else _d("Ik ga binnenkort verhuizen en ik leer Nederlands.", "Me mudo pronto y estoy aprendiendo neerlandés.")
    return {
        "ejercicios": [
            _oido("Ik leer Nederlands.", "Estoy aprendiendo neerlandés.", ["Hablo neerlandés.", "Vivo en Países Bajos."], "Leren es aprender. Ya puedes decirlo siempre que te atasques."),
            _hueco(f"Ik ___ uit {de}.", f"Soy de {de_es}.", "kom", ["ben", "woon"], "De dónde eres va con komen: «vengo de»."),
            _responde(f"Ik kom uit {de}.", [f"Ik woon in {en}.", "Het gaat goed."], "Vandaan pregunta de dónde vienes, no dónde vives.", oyes="Waar kom je vandaan?", oyes_es="¿De dónde eres?"),
            _hueco(f"Ik ___ in {en}.", f"Vivo en {en_es}.", "woon", ["kom", "spreek"], "Wonen es vivir en un sitio."),
            _responde(f"Ik ben {nombre}.", ["Het gaat goed.", "En jij?"], "También vale «ik heet…». «Ik ben…» es lo que más se oye.", oyes="Hoe heet je?", oyes_es="¿Cómo te llamas?"),
            _ordenar("Waar kom je vandaan?", "¿De dónde eres?", "«Waar» y «vandaan» van separados, uno en cada punta."),
        ],
        "decir": [_d(f"Hoi, ik ben {nombre}. Ik kom uit {origen}." if origen else f"Hoi, ik ben {nombre}. Ik spreek Spaans.", f"Hola, soy {nombre}. Soy de {origen_es}." if origen else f"Hola, soy {nombre}. Hablo español."), casa],
        "charla": {"quien": "Sanne, a quien acabas de conocer", "donde": "En un cumpleaños. Se te acerca y te saluda.", "voz": "b", "turnos": turnos},
    }


_DIA_2 = {
    "ejercicios": [
        _oido("Wat betekent dat?", "¿Qué significa eso?", ["¿Dónde está eso?", "¿Cuánto cuesta eso?"], "Betekenen: significar. Con esto aprendes una palabra nueva cada día."),
        _responde("Kunt u wat langzamer praten?", ["Tot morgen!", "Ik kom uit Spanje."], "No cambies al inglés: pide que vayan más despacio.", pasa="Te hablan tan rápido que no has pillado nada."),
        _hueco("Ik begrijp het ___.", "No lo entiendo.", "niet", ["nee", "geen"], "«Nee» contesta. «Niet» niega el verbo."),
        _responde("Hoe zeg je dat in het Nederlands?", ["Wat betekent dat?", "Fijne dag!"], "«Wat betekent dat?» es al revés: cuando ya has oído la palabra.", pasa="Señalas un enchufe y no sabes su nombre."),
        _hueco("Kunt u dat ___, alstublieft?", "¿Puede repetirlo, por favor?", "herhalen", ["praten", "begrijpen"], "Herhalen: repetir."),
        _ordenar("Kunt u wat langzamer praten?", "¿Puede hablar un poco más despacio?", "«Praten» cierra la frase. «Wat» aquí es «un poco»."),
    ],
    "decir": [_d("Sorry, ik begrijp het niet.", "Perdona, no lo entiendo."), _d("Kunt u wat langzamer praten?", "¿Puede hablar un poco más despacio?")],
    "charla": {
        "quien": "Una persona en una tienda",
        "donde": "Te habla deprisa. Tú no te vas al inglés.",
        "voz": "b",
        "turnos": [
            _turno("Goedemiddag! Kan ik u ergens mee helpen of kijkt u even rond?", "¡Buenas tardes! ¿Le ayudo en algo o está mirando?", "Perdone, no lo entiendo.", "Sorry, ik begrijp het niet."),
            _turno("O, sorry! Zoekt u iets?", "¡Ay, perdón! ¿Busca algo?", "¿Puede hablar un poco más despacio?", "Kunt u wat langzamer praten?"),
            _turno("Natuurlijk. Zoekt u een rugzak?", "Claro. ¿Busca una mochila?", "¿Qué significa «rugzak»?", "Wat betekent rugzak?"),
            _turno("Kijk, dit is een rugzak!", "Mire, esto es una mochila.", "¡Ah, muchas gracias!", "Ah, dank u wel!"),
        ],
    },
}

_DIA_5 = {
    "ejercicios": [
        _oido("Om half drie.", "A las dos y media.", ["A las tres y media.", "A las tres."], "Half drie: media hora ANTES de las tres."),
        _hueco("Kan het ___ dinsdag?", "¿Puede ser el martes?", "op", ["om", "in"], "Los días van con «op»."),
        _hueco("De afspraak is ___ tien uur.", "La cita es a las diez.", "om", ["op", "in"], "Las horas van con «om»."),
        _responde("Ja, dat is goed.", ["Ja, tot gisteren.", "Ja, ik woon daar."], "«Dat is goed» cierra casi cualquier plan.", oyes="Kan het op donderdag?", oyes_es="¿Puede ser el jueves?"),
        _responde("Om half negen.", ["Op maandag.", "In Nederland."], "Hoe laat pregunta la hora. Half negen son las ocho y media.", oyes="Hoe laat?", oyes_es="¿A qué hora?"),
        _ordenar("Hoe laat kun je komen?", "¿A qué hora puedes venir?", "El segundo verbo, «komen», al final."),
    ],
    "decir": [_d("Kan het op donderdag, om tien uur?", "¿Puede ser el jueves, a las diez?"), _d("Nee, morgen kan ik niet.", "No, mañana no puedo.")],
    "charla": {
        "quien": "Sanne, la del cumpleaños",
        "donde": "Quiere quedar contigo a tomar un café.",
        "voz": "b",
        "turnos": [
            _turno("Hoi! Zullen we een keer koffie drinken?", "¡Hola! ¿Tomamos un café un día?", "¡Sí, qué bien!", "Ja, leuk!"),
            _turno("Kun je morgen?", "¿Puedes mañana?", "No, mañana no puedo.", "Nee, morgen kan ik niet."),
            _turno("Oké. Wanneer kun je wel?", "Vale. ¿Cuándo puedes?", "¿Puede ser el jueves?", "Kan het op donderdag?"),
            _turno("Ja hoor! Hoe laat?", "¡Claro! ¿A qué hora?", "A las diez.", "Om tien uur."),
            _turno("Top, tot dan!", "¡Genial, hasta entonces!", "¡Hasta el jueves!", "Tot donderdag!"),
        ],
    },
}


def _dia_3(trabajo_nl: str, trabajo_es: str, con_companeros: bool) -> dict:
    if con_companeros:
        manana = _turno("O, oké! Werk je morgen ook?", "¡Ah, vale! ¿Trabajas también mañana?", "No, mañana tengo el día libre.", "Nee, morgen heb ik vrij.")
        horario = _hueco("Ik werk ___ maandag tot en met vrijdag.", "Trabajo de lunes a viernes.", "van", ["op", "om"], "Van… tot en met…: de… a…, con el último día incluido.")
        oido = _oido("Ik heb vandaag vrij.", "Hoy tengo el día libre.", ["Hoy trabajo hasta tarde.", "Hoy es viernes."], "Vrij hebben: tener libre. No confundas vrij con vrijdag.")
    else:
        manana = _turno("O, oké! Ben je morgen thuis?", "¡Ah, vale! ¿Estás mañana en casa?", "Sí, estoy en casa durante el día.", "Ja, ik ben overdag thuis.")
        horario = _hueco("Ik ben overdag ___.", "Durante el día estoy en casa.", "thuis", ["huis", "naar"], "Thuis: en casa. Huis es la casa, el edificio.")
        oido = _oido("Ik heb het druk.", "Tengo mucho que hacer.", ["Tengo mucho frío.", "Tengo mucho sueño."], "Het druk hebben: ir a tope.")
    return {
        "ejercicios": [
            oido,
            _responde(trabajo_nl, ["Ik begrijp het niet.", "Tot morgen!"], "Es tu frase. Dila entera, sin pensar.", oyes="Wat voor werk doe je?", oyes_es="¿A qué te dedicas?"),
            horario,
            _responde("Dank je, jij ook!", ["Goedemorgen!", "Nee, dank je."], "«Jij ook» es «igualmente».", oyes="Fijn weekend!", oyes_es="¡Buen fin de semana!"),
            _hueco("Tot ___!", "¡Hasta mañana!", "morgen", ["gisteren", "vandaag"], "Gisteren, ayer; vandaag, hoy; morgen, mañana."),
            _ordenar("Wat voor werk doe jij?", "¿A qué te dedicas tú?", "«Wat voor» es «qué tipo de». Van juntos."),
        ],
        "decir": [_d(f"{trabajo_nl} Wat voor werk doe jij?", f"{trabajo_es} ¿A qué te dedicas tú?"), _d("Dank je, jij ook! Tot maandag!", "¡Gracias, igualmente! ¡Hasta el lunes!")],
        "charla": {
            "quien": "Peter, un vecino",
            "donde": "Un viernes, en el portal.",
            "voz": "a",
            "turnos": [
                _turno("Hé, hallo! Wat voor werk doe je?", "¡Eh, hola! ¿A qué te dedicas?", trabajo_es, trabajo_nl),
                manana,
                _turno("Oké! Ik moet gaan. Fijn weekend!", "¡Vale! Me tengo que ir. ¡Buen fin de semana!", "¡Gracias, igualmente!", "Dank je, jij ook!"),
            ],
        },
    }


# ── Los mensajes de Rida ──────────────────────────────────────────────────


def _mensajes(nombre: str, r: dict) -> dict[int, str]:
    por_bloqueo = {
        "blanco": "Me dijiste que te quedas en blanco. Hoy te llevas frases cortas para ese momento justo.",
        "rapido": "Me dijiste que hablan muy rápido. Hoy aprendes a frenarles, y en holandés.",
        "ingles": "Me dijiste que acabas en inglés. Con las frases de hoy la conversación sigue en holandés, aunque te atasques.",
        "verguenza": "Me dijiste que te da vergüenza. Hoy te llevas una frase que quita mucha presión: «todavía no hablo muy bien».",
    }.get(r.get("bloqueo", ""), "Hoy te llevas las frases que te salvan cuando no entiendes nada.")
    meta = (r.get("meta") or "").strip().rstrip(".")
    dia7 = f"{nombre}, ha pasado una semana. " + (
        f"El primer día me dijiste lo que harías si ya hablaras holandés: «{meta}». Ya has empezado. " if meta else ""
    ) + "Hoy lo juntas todo, te grabas otra vez y te escuchas."
    return {
        1: f"Hola, {nombre}. Soy Rida. Yo pasé por lo mismo que tú, así que sin prisa. Hoy solo quiero una cosa: que sepas presentarte.",
        2: por_bloqueo,
        3: "Después del nombre, siempre llega la misma pregunta: ¿a qué te dedicas? Hoy la contestas tú, sin traducir en la cabeza.",
        4: f"Este día lo he puesto por ti, {nombre}. Es lo que me dijiste que más te pesa. Hazlo despacio y repite la conversación las veces que quieras.",
        5: "Hoy quedas con alguien. Días, horas y un café. Cuidado con «half drie», que nos engaña a todos los que hablamos español.",
        6: "Hoy volvemos al sitio que más te pesa, pero un paso más. Ya no llegas de cero: mira cuántas palabras reconoces.",
        7: dia7,
    }


#: Lo que Rida puede decir en el vídeo de cada día (sale en el Panel). Unos 40 segundos.
GUIONES: dict[int, dict[str, str]] = {
    1: {
        "titulo": "Bienvenida",
        "texto": "Hola, soy Rida, de Holandés Nawar. Gracias por apuntarte. Son siete días, unos diez minutos al día. Antes de enseñarte nada, te has grabado hablando. No te preocupes por cómo ha salido: guarda ese audio, porque el día siete lo vamos a escuchar juntos. Hoy aprendes a presentarte. Dilo en voz alta aunque te dé vergüenza, que aquí no te mira nadie. Mañana te espero.",
    },
    2: {
        "titulo": "Cuando no entiendes",
        "texto": "Lo que hace que nos vayamos al inglés no es no saber. Es quedarse en blanco. Hoy te llevas las frases que te salvan cuando no entiendes algo. Apréndete una sola si quieres: «Kunt u wat langzamer praten?». Y hoy, úsala con alguien de verdad.",
    },
    3: {
        "titulo": "¿A qué te dedicas?",
        "texto": "En Países Bajos, en cuanto dices tu nombre, te preguntan a qué te dedicas. Hoy vas a tener tu respuesta lista. Y un truco: la profesión va sin «een». Se dice «ik ben kok», no «ik ben een kok».",
    },
    4: {
        "titulo": "Tu situación",
        "texto": "Hoy toca lo tuyo, lo que me contaste el primer día. Vas a tener una conversación entera, hablando tú. Si te equivocas, repite. Cuando te pase de verdad, tu boca ya lo habrá dicho antes.",
    },
    5: {
        "titulo": "Quedar",
        "texto": "Todo acaba en un día y una hora: el médico, una entrega, un café. Y aquí hay una trampa: «half drie» no son las tres y media, son las dos y media. Hoy lo dejamos claro para siempre.",
    },
    6: {
        "titulo": "Un día más",
        "texto": "Ya casi estás. Hoy volvemos a tu situación, un poco más difícil. Fíjate en una cosa: ya reconoces palabras sin pensar. Eso es aprender un idioma. Mañana te grabas otra vez.",
    },
    7: {
        "titulo": "Cierre",
        "texto": "Has llegado. Acabar cuesta más que empezar, así que enhorabuena. Escucha tu audio del primer día y luego el de hoy. Eso lo has hecho en una semana, por tu cuenta. Ahora imagínate con un profe que te corrige y gente con la que hablar cada semana. Si quieres saber cómo sería para ti, reserva una llamada con nosotros. Es gratis y sin compromiso.",
    },
}


def enriquecer(dias: list[dict], nombre: str, r: dict, datos: dict[str, Any]) -> list[dict]:
    """A cada día que arma `reto.armar`, su mensaje, sus ejercicios, lo que se
    dice en voz alta y su conversación. Pura."""
    from src.services.reto.situaciones import PRIMERAS, SEGUNDAS

    principal = PRIMERAS.get(r["motivo"]) or SITUACIONES[r["motivo"]]
    segunda = SEGUNDAS[r["motivo"]]
    partes = {
        1: _dia_1(nombre, datos["origen"], datos["origen_es"], r["vive"], datos["sitio"], datos["sitio_es"]),
        2: _DIA_2,
        3: _dia_3(datos["trabajo_nl"], datos["trabajo_es"], datos["con_companeros"]),
        4: principal,
        5: _DIA_5,
        6: segunda,
    }
    # El 7 repasa la semana: un ejercicio de cada día, de los que más se olvidan.
    partes[7] = {
        "ejercicios": [partes[1]["ejercicios"][2], partes[2]["ejercicios"][2], partes[3]["ejercicios"][3], principal["ejercicios"][1], _DIA_5["ejercicios"][0], segunda["ejercicios"][4]],
        "decir": [],
        "charla": None,
    }
    mensajes = _mensajes(nombre, r)
    return [{**d, "rida": mensajes[d["n"]], **{k: partes[d["n"]][k] for k in ("ejercicios", "decir", "charla")}} for d in dias]
