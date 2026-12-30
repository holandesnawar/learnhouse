"""
La rueda de temas (30/12/2026, EN PRUEBAS): 16 semanas que se repiten, un tema
por semana y, con él, la tarea que lo comprueba.

De dónde sale: las lecciones grabadas son un camino (cada alumno a su ritmo);
las clases en directo no pueden serlo, porque cada semana entra gente nueva. Así
que giran: da igual en qué semana entres, en 16 semanas has pasado por los 16
temas y por las 16 tareas. Ninguna semana necesita la anterior.

Las reglas:
- **La tarea manda.** Lo que se explica en la Masterclass es lo que hace falta
  para hacer la tarea de esa semana, y nada más.
- Lunes, Spreek Club: las primeras frases. Miércoles, Masterclass: la regla que
  hay detrás. Conversatieles, en su día: la situación, representada. Viernes,
  Spreek Club: hablar del tema sin guion.
- La tarea se abre el día de la Masterclass y se entrega hasta el LUNES
  siguiente (`limite_de_la_tarea`). La rúbrica es solo para la tarea.
- Cada uno en su nivel: `niveles` (módulos 1-3, 4-6 y 7-10).
- Con las 16, cada estándar del 5 al 12 sale al menos dos veces, que es lo que
  pide «logrado» (`cobertura`; el test lo exige). Del 1 al 4 salen de los
  ejercicios de Luisteren y Lezen.

⚠️ Es una propuesta para mirarla: NO escribe en el plan (`tema_semana`, que ven
los profes) ni pone ninguna tarea. Ponerla en marcha es el paso siguiente.
⚠️ El neerlandés lo tiene que revisar un nativo.
"""

from __future__ import annotations

from typing import Any

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

NIVELES = ["Módulos 1 a 3", "Módulos 4 a 6", "Módulos 7 a 10"]


def _l(id_, modulo, titulo):
    return {"id": id_, "modulo": modulo, "titulo": titulo}


def _s(tema, nl, reto, lecciones, lunes, masterclass, conversatieles, viernes, niveles):
    return {
        "tema": tema, "nl": nl, "reto": reto, "lecciones": lecciones, "lunes": lunes, "masterclass": masterclass,
        "conversatieles": conversatieles, "viernes": viernes, "niveles": niveles,
    }


RUEDA: list[dict] = [
    _s("Conocer a alguien", "Kennismaken", "presentate",
       [_l("les-1-voorstellen", 1, "Jezelf voorstellen"), _l("extra-landen-talen", 1, "Landen en talen")],
       "Decir quién eres: «Ik ben …», «Ik kom uit …», «Ik woon in …». Cada uno se presenta a tres personas.",
       "«Ik ben», «ik kom», «ik woon», «ik werk»: el verbo en el segundo sitio, y delante del sujeto cuando preguntas («Waar woon je?»).",
       "Una fiesta en la que no conoces a nadie: habla con tres personas y luego presenta a una de ellas.",
       "Waarom woon je in Nederland? Wat vind je leuk aan Nederland?",
       ["Tres frases sobre ti, con ayuda.", "Te presentas y haces dos preguntas al otro.", "Presentas a un compañero y cuentas por qué está aquí."]),
    _s("En el supermercado", "Boodschappen doen", "panaderia",
       [_l("m3-les-2-grammatica", 3, "Ik wil… / Mag ik…?"), _l("m3-les-5-aantallen", 3, "Aantallen & graag")],
       "Pedir y pagar: «Ik wil graag …», «Mag ik …?», «Kan ik pinnen?», «Dat is alles».",
       "Pedir con educación: «Ik wil graag» y «Mag ik», con las cantidades («twee broodjes», «een pak melk»).",
       "La panadería y la caja: uno atiende y otro compra. Después, al revés.",
       "Wat koop je elke week? Welk Nederlands product vind je lekker?",
       ["Pedir dos cosas y pagar.", "Pedir, preguntar el precio y decir que eso es todo.", "Algo sale mal: no queda, está mal cobrado o quieres devolverlo."]),
    _s("El colegio", "Op school", "hijo-enfermo",
       [_l("m4-les-2-hebben-zijn", 4, "Hebben & Zijn"), _l("thuis-les-2-niet-geen", 6, "Niet & geen")],
       "Avisar de algo: «Leo is ziek», «Hij heeft koorts», «Hij komt vandaag niet».",
       "«Zijn» o «hebben»: «Hij is ziek», pero «Hij heeft koorts». Y dónde va «niet»: «Hij komt vandaag niet naar school».",
       "Llamar o escribir al colegio. Quien no tiene hijos hace de profesora, o avisa a su propio curso.",
       "Hoe was school in jouw land? Welk vak vond jij leuk?",
       ["Decir quién está enfermo y que no va.", "Decir además qué le pasa.", "Preguntar por los deberes y cuándo puede volver."]),
    _s("Un día normal", "Een gewone dag", "un-dia-normal",
       [_l("m4-les-4-hoe-laat", 4, "Hoe laat is het?"), _l("m2-extra-routines", 2, "Dagelijkse routines")],
       "Las horas y lo que haces: «Ik sta om zeven uur op», «Ik ga om elf uur naar bed».",
       "Los verbos que se separan («opstaan»: ik sta … op) y el orden cuando empiezas por la hora: «Om acht uur ga ik naar mijn werk».",
       "Adivinar el trabajo de alguien solo con preguntas sobre su día.",
       "Welke dag is jouw drukste dag? Wat doe je 's avonds?",
       ["Cuatro cosas de tu día con su hora.", "Tu día entero, empezando frases por la hora.", "Compara tu día aquí con el que tenías en tu país."]),
    _s("En el médico", "Bij de huisarts", "medico",
       [_l("m6-les-4-sinds", 7, "Sinds wanneer?"), _l("m6-les-5-dokter", 7, "Bij de dokter")],
       "Decir qué te pasa: «Ik heb keelpijn», «Ik heb last van mijn rug», «Al drie dagen».",
       "Pedir cita y contar desde cuándo: «Ik wil graag een afspraak maken», «al drie dagen» y «sinds maandag».",
       "La llamada entera con la recepcionista, de espaldas, como por teléfono. Los síntomas, inventados.",
       "Is de huisarts hier anders dan in jouw land? Wat doe je als je verkouden bent?",
       ["Pedir la cita y decir qué te duele.", "Decir también desde cuándo y repetir la hora.", "No te va bien la hora: pide otra y pregunta si tienes que llevar algo."]),
    _s("El trabajo", "Mijn werk", "ficha-trabajo",
       [_l("m4-les-1-werk-beroep", 4, "Werk & Beroep"), _l("m2-les-5-voorzetsels", 2, "Om, op, in")],
       "Contar en qué trabajas: «Ik werk als kok», «Ik begin om acht uur».",
       "Días y horas: «op maandag», «om acht uur», «van maandag tot en met donderdag». Y «Ik werk als …», sin artículo.",
       "La pausa de la comida: un compañero nuevo te pregunta por tu trabajo y tú por el suyo.",
       "Wat vind je leuk aan je werk? Wat is jouw droombaan?",
       ["Tu trabajo (o el que quieres), los días y la hora.", "Qué haces en un día de trabajo.", "Qué te gusta, qué no y qué te gustaría hacer."]),
    _s("Planes", "Afspreken", "quedar",
       [_l("m2-les-3-kalender", 2, "Kalender, dagen en momenten"), _l("m4-les-5-modale-werkwoorden", 4, "Modale werkwoorden")],
       "Proponer y contestar: «Heb je zin om …?», «Ja, leuk!», «Nee, ik kan niet».",
       "Quedar: «Zullen we om drie uur afspreken?», «Kun je op zaterdag?». Con «zullen» y «kunnen», el otro verbo se va al final.",
       "Cada uno con una agenda llena: hay que encontrar un hueco para quedar.",
       "Wat doe je dit weekend? Wat is er te doen in jouw stad?",
       ["Proponer un plan, un día y una hora.", "Decir que no puedes y buscar otro día.", "Organizar un plan entre cuatro y quién lleva qué."]),
    _s("Tiempo libre", "Mijn vrije tijd", "tiempo-libre",
       [_l("m5-les-1-hobbys", 5, "Hobby's & vrije tijd"), _l("m3-les-5-aantallen", 3, "Aantallen & graag")],
       "Decir lo que te gusta: «Ik zwem graag», «Ik vind koken leuk».",
       "«Graag» y «leuk vinden», y cada cuánto: «twee keer per week», «in het weekend», «vaak».",
       "Encontrar en el grupo a alguien con dos aficiones como las tuyas.",
       "Welke serie kijk je graag? Wat wil je graag leren?",
       ["Dos cosas que te gustan y cuándo las haces.", "Con quién, dónde y cada cuánto.", "Qué prefieres y por qué: «liever», «het liefst», «want»."]),
    _s("Tu familia y tú", "Mijn familie en ik", "presentacion-completa",
       [_l("m2-les-1-familie", 2, "Familie & relaties"), _l("m2-les-4-lidwoorden", 2, "Lidwoorden & bezit")],
       "Presentar a tu gente: «Dit is mijn zus», «Zij woont in Spanje».",
       "«Mijn», «zijn», «haar», «ons» y «onze», para hablar de otra persona y no solo de ti.",
       "Enseña una foto de tu familia, o inventa una, y explica quién es cada uno. El otro pregunta.",
       "Op wie lijk je? Hoe vaak bel je met je familie?",
       ["Quién es quién, con el nombre y la edad.", "Dónde vive y en qué trabaja cada uno.", "Cómo es una persona importante para ti."]),
    _s("Tu casa", "Thuis", "calefaccion",
       [_l("thuis-les-1-huis", 6, "Het huis"), _l("thuis-les-2-niet-geen", 6, "Niet & geen")],
       "Las cosas de la casa y lo que falla: «De verwarming doet het niet», «Het is koud in huis».",
       "Avisar de un problema y pedir ayuda con «u»: «doet het niet», «sinds maandag», «Kunt u langskomen?».",
       "El casero y el inquilino: contar el problema y quedar un día para arreglarlo.",
       "Welke kamer vind je het fijnst? Wat wil je veranderen in huis?",
       ["Decir qué no funciona.", "Desde cuándo, y pedir que vengan.", "El casero no contesta: vuelve a escribir, con educación y más firme."]),
    _s("El ayuntamiento", "Bij de gemeente", "cambiar-cita",
       [_l("m4-les-5-modale-werkwoorden", 4, "Modale werkwoorden"), _l("les-5-alfabet", 1, "Het alfabet")],
       "Tu nombre letra a letra, el día y la hora de una cita.",
       "Decir que no puedes y pedir un cambio: «Ik kan dinsdag niet», «Ik moet werken», «Kan het op donderdag?».",
       "La ventanilla: cambiar una cita que ya tienes. Uno mira la agenda y el otro propone.",
       "Waarvoor ga je naar de gemeente? Bel je liever of ga je liever langs?",
       ["Decir cuándo es tu cita y que no puedes.", "Decir por qué y proponer otro día.", "Preguntar qué papeles tienes que llevar."]),
    _s("Vida sana", "Gezond leven", "drogueria",
       [_l("m5-les-3-dit-dat-deze-die", 5, "Dit, dat, deze, die"), _l("m5-les-5-vergelijken", 5, "Trappen van vergelijking")],
       "Preguntar en la tienda: «Waar vind ik …?», «Hoeveel kost dat?».",
       "Señalar y comparar: «deze» y «die», «dit» y «dat», y «een grotere» o «goedkoper».",
       "La droguería: buscas algo para la tos o para dormir mejor y el dependiente te enseña dos.",
       "Hoeveel uur slaap je per nacht? Wat doe je tegen stress?",
       ["Preguntar dónde está algo y cuánto cuesta.", "Pedir uno más grande o más barato.", "Pedir consejo y elegir entre dos."]),
    _s("En bici y en tren", "Onderweg", "camino-al-trabajo",
       [_l("m2-les-5-voorzetsels", 2, "Om, op, in"), _l("m2-les-2-zinsstructuur", 2, "Zinnen maken")],
       "Cómo vas: «met de fiets», «met de trein», «lopend». Y cuánto tardas.",
       "«Met de fiets», «het duurt twintig minuten» y la frase con «als»: «Als het regent, neem ik de bus».",
       "Se cancela tu tren: pregunta en el andén y avisa de que llegas tarde.",
       "Vind je de trein duur? Fiets je ook als het regent?",
       ["En qué vas y cuánto tardas.", "A qué hora sales y qué haces si llueve.", "Explicar a otro cómo llegar a tu casa."]),
    _s("Los vecinos y el barrio", "Nieuw in de buurt", "familia-nueva",
       [_l("m3-les-3-grammatica", 3, "Vragende woorden"), _l("les-2-voornaamwoorden", 1, "Persoonlijke voornaamwoorden")],
       "Presentaros: «Wij zijn nieuw hier», «Wij komen uit …», «Thuis spreken we Spaans».",
       "Hablar por los dos: «wij» y «ons / onze», y las preguntas prácticas: «Hoe laat …?», «Waar …?», «Wie …?».",
       "Llamas a la puerta del vecino: primero para presentarte y luego porque hay ruido.",
       "Ken je je buren? Hoe maak je kennis met nieuwe buren?",
       ["Decir quiénes sois y de dónde.", "Añadir en qué trabajáis y hacer una pregunta.", "Pedir un favor o quejarte sin quedar mal."]),
    _s("Hablar por teléfono", "Je gegevens doorgeven", "paciente-nuevo",
       [_l("les-4-nummers", 1, "De nummers"), _l("m2-extra-maanden", 2, "Maanden van het jaar")],
       "Decir números, fechas y tu apellido letra a letra, sin que el otro te vea la cara.",
       "Dar tus datos: «Ik ben geboren op …», «Ik ben allergisch voor …», y qué decir cuando no entiendes: «Kunt u dat herhalen?».",
       "Llamadas de un minuto, de espaldas: uno pregunta los datos y los apunta. Al final se comprueba. Los datos, inventados.",
       "Vind je bellen moeilijk? Wat zeg je als je iets niet begrijpt?",
       ["Nombre, fecha y teléfono.", "Pedir que lo repitan y corregir un dato mal apuntado.", "Contar además qué te pasa y qué necesitas."]),
    _s("Apuntarte a algo", "Inschrijven", "formulario",
       [_l("m4-extra-mail-schrijven", 4, "Een mail schrijven"), _l("m2-extra-dagen", 2, "Dagen van de week")],
       "Preguntar por un curso o un gimnasio: «Ik wil me inschrijven», «Wat kost het?».",
       "Las palabras de cualquier formulario («voornaam», «achternaam», «geboortedatum», «postcode») y decir por qué te apuntas, con «want».",
       "La recepción del gimnasio: preguntar los horarios, el precio y rellenar la ficha entre los dos.",
       "Zit je op een sportclub? Wat zou je graag willen leren?",
       ["Rellenar los datos.", "Decir qué días puedes y por qué te apuntas.", "Preguntar cómo te das de baja y si hay una clase de prueba."]),
]


def tareas_de_la_rueda(banco: list[dict]) -> list[dict]:
    """La rueda con la tarea de cada semana dentro. `banco` es el de la página
    Tareas (`pagina._banco`), con lo que se haya cambiado allí. Pura."""
    por_clave = {b["clave"]: b for b in banco}
    return [{**s, "n": i + 1, "tarea": por_clave.get(s["reto"])} for i, s in enumerate(RUEDA)]


def cobertura(semanas: list[dict]) -> dict[str, list[int]]:
    """{«5»: [3, 6, …]}: en qué semanas se trabaja cada estándar. Pura."""
    from src.services.tareas.rubrica import NUMEROS

    salida: dict[str, list[int]] = {str(n): [] for n in sorted(NUMEROS)}
    for s in semanas:
        for n in ((s.get("tarea") or {}).get("tarea") or {}).get("estandares") or []:
            salida.setdefault(str(n), []).append(s["n"])
    return salida


async def pagina(org_id: int, db: AsyncSession) -> dict[str, Any]:
    from src.db.organization_config import OrganizationConfig
    from src.services.panel.tandas import hoy_nl
    from src.services.tareas.pagina import _banco
    from src.services.temas.temas import _eventos, semanas_de_vacaciones

    fila = (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))).scalars().first()
    semanas = tareas_de_la_rueda(await _banco(org_id, db))
    return {
        "hoy": hoy_nl(),
        "niveles": NIVELES,
        "semanas": semanas,
        "cobertura": cobertura(semanas),
        "vacaciones": sorted(semanas_de_vacaciones(_eventos(fila.config if fila else {}))),
    }
