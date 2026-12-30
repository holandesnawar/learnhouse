"""
«Mijn eerste week» (10/11/2026): tu primera semana en neerlandés, a tu medida.

Pedido del usuario: "crear algo brutal como lead magnet, que no sea un ebook,
medio personalizado, que pase por la escuela; así cualificamos mucho más… ya
con su mail, número y nombre listos… que den sus primeros pasos antes de
entrar con nosotros". Y el ángulo: "el dolor de que siempre hay que pagar
para todo".

Qué es:

- La persona deja nombre, correo y WhatsApp y contesta cinco cosas (dónde
  vive, de dónde es, para qué necesita el neerlandés, a qué se dedica y cuánto
  sabe). Con eso la escuela le arma SIETE DÍAS de 10 minutos: las frases de SU
  situación con SUS datos ya puestos («Ik ben Ana, ik kom uit Colombia en ik
  woon in Utrecht»), con audio, una práctica corta y un reto para la calle.
- Se abre UN DÍA CADA DÍA (hora de Países Bajos), para que vuelva. El día 7 es
  su presentación entera y el botón de la llamada.
- Entra con un ENLACE PERSONAL firmado (como la descarga del ebook): sin
  cuenta ni contraseña, y sin tocar nada de los alumnos. Rotar el secreto JWT
  invalida esos enlaces.
- El plan NO se guarda: `armar` lo calcula con las respuestas. Es texto fijo
  con huecos, sin IA en vivo (sin clave en la escuela, a propósito).

Para el equipo:

- Al apuntarse queda en su ficha (`contact_event` de tipo `reto`, con sus utm):
  sale en Contactos con su origen.
- `para_la_ficha` da al closer para qué lo quiere, a qué se dedica, cuánto
  sabe, cuántos días ha hecho y si pulsó el botón de la llamada. Quien hace
  cinco de siete es a quien se llama primero.

⚠️ El neerlandés de `armar` tiene que ser el de la calle y correcto: antes de
cambiar una frase, pasarla por la skill `dutch-content-checker` o por un profe.
Las frases con barra («de moeder / de vader») llevan `practica: False`: no
entran en los ejercicios.

Desde el 28/12/2026 (campaña de año nuevo) la gente se apunta en la web,
holandesnawar.com/reto, solo con nombre, correo y WhatsApp: así Meta puede medirlo
y no se pierde a quien se va a media pregunta. Llega aquí con su enlace y contesta
las preguntas después (`contestar`; mientras, `sin_preguntas`).
- Al apuntarse, etiqueta «Reto 7 días» en systeme.io, que es quien manda los correos.
- systeme.io no puede llevar el enlace personal: sus botones traen el correo
  (`?correo=…`) y, si ese navegador no recuerda el reto, se pide el final del
  WhatsApp (`recuperar`).
"""

from __future__ import annotations
from src.services.email.utils import en_hilo

import json
import logging
import re
from datetime import date, datetime, timedelta, timezone
from typing import Any, Optional

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.reto import RetoSemana
from src.services.reto import contenido as C
from src.services.reto.diagnostico import diagnostico
from src.services.reto.cuenta import PENDIENTE, fallo_clave, firma_de
from src.services.reto.cuenta import crear as crear_cuenta
from src.services.reto import situaciones as S

logger = logging.getLogger(__name__)

TIPO = "reto"
DIAS = 7
#: La etiqueta de systeme.io que arranca los correos del reto.
ETIQUETA = "Reto 7 días"
#: Cuánto vale el enlace personal.
DIAS_ENLACE = 120
_CORREO_OK = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

VIVE = [
    {"id": "nl", "nombre": "En Países Bajos"},
    {"id": "be", "nombre": "En Bélgica"},
    {"id": "fuera", "nombre": "Todavía no, me mudo pronto"},
]
_PAIS_NL = {"nl": "Nederland", "be": "België"}

#: País de origen: su nombre en español y en neerlandés.
ORIGENES = [
    ("espana", "España", "Spanje"),
    ("mexico", "México", "Mexico"),
    ("colombia", "Colombia", "Colombia"),
    ("venezuela", "Venezuela", "Venezuela"),
    ("argentina", "Argentina", "Argentinië"),
    ("peru", "Perú", "Peru"),
    ("chile", "Chile", "Chili"),
    ("ecuador", "Ecuador", "Ecuador"),
    ("dominicana", "República Dominicana", "de Dominicaanse Republiek"),
    ("cuba", "Cuba", "Cuba"),
    ("bolivia", "Bolivia", "Bolivia"),
    ("uruguay", "Uruguay", "Uruguay"),
    ("paraguay", "Paraguay", "Paraguay"),
    ("guatemala", "Guatemala", "Guatemala"),
    ("honduras", "Honduras", "Honduras"),
    ("elsalvador", "El Salvador", "El Salvador"),
    ("nicaragua", "Nicaragua", "Nicaragua"),
    ("costarica", "Costa Rica", "Costa Rica"),
    ("panama", "Panamá", "Panama"),
    ("puertorico", "Puerto Rico", "Puerto Rico"),
    ("otro", "Otro país", ""),
]
_ORIGEN_NL = {i: nl for i, _es, nl in ORIGENES}

MOTIVOS = [
    {"id": "trabajo", "nombre": "El trabajo", "detalle": "Entender a mis compañeros y a mi jefe"},
    {"id": "medico", "nombre": "El médico y la farmacia", "detalle": "Ir sin que nadie me acompañe"},
    {"id": "tramites", "nombre": "Las cartas y los trámites", "detalle": "El gemeente, los impuestos, el seguro"},
    {"id": "colegio", "nombre": "El colegio de mis hijos", "detalle": "Hablar con los profes y otros padres"},
    {"id": "pareja", "nombre": "Mi pareja y su familia", "detalle": "Dejar de quedarme fuera de la conversación"},
    {"id": "dia", "nombre": "El día a día", "detalle": "El súper, los vecinos, la calle"},
    # Desde la casa (30/12/2026): «familia a secas», y la gente.
    {"id": "familia", "nombre": "La familia", "detalle": "Hablar de los tuyos y con los suyos"},
    {"id": "amigos", "nombre": "La gente", "detalle": "Conocer a alguien y hablar en grupo"},
]
_MOTIVOS = {m["id"]: m["nombre"] for m in MOTIVOS}

#: A qué se dedica: lo que elige, y cómo lo dice en neerlandés.
TRABAJOS = [
    ("zorg", "Sanidad o cuidados", "Ik werk in de zorg.", "Trabajo en el sector de los cuidados."),
    ("horeca", "Hostelería", "Ik werk in de horeca.", "Trabajo en la hostelería."),
    ("magazijn", "Almacén o logística", "Ik werk in een magazijn.", "Trabajo en un almacén."),
    ("schoonmaak", "Limpieza", "Ik werk in de schoonmaak.", "Trabajo en la limpieza."),
    ("bouw", "Construcción", "Ik werk in de bouw.", "Trabajo en la construcción."),
    ("kantoor", "Oficina", "Ik werk op kantoor.", "Trabajo en una oficina."),
    ("it", "Informática", "Ik werk in de IT.", "Trabajo en informática."),
    ("winkel", "Tienda o supermercado", "Ik werk in een winkel.", "Trabajo en una tienda."),
    ("studie", "Estudio", "Ik studeer.", "Estudio."),
    ("zoek", "Busco trabajo", "Ik zoek werk.", "Estoy buscando trabajo."),
    ("thuis", "Cuido de mi familia", "Ik zorg voor mijn gezin.", "Cuido de mi familia."),
    ("anders", "Otra cosa", "Ik heb een baan.", "Tengo trabajo."),
]
_TRABAJO = {i: (es, nl, tr) for i, es, nl, tr in TRABAJOS}
#: Quien no tiene compañeros de trabajo a quien saludar.
_SIN_COMPANEROS = {"studie", "zoek", "thuis"}

NIVELES = [
    {"id": "nada", "nombre": "Nada todavía"},
    {"id": "palabras", "nombre": "Algunas palabras sueltas"},
    {"id": "algo", "nombre": "Me defiendo un poco"},
]
_NIVELES = {n["id"]: n["nombre"] for n in NIVELES}
_TIEMPOS = {x["id"]: x["nombre"] for x in C.TIEMPOS}
_BLOQUEOS = {x["id"]: x["nombre"] for x in C.BLOQUEOS}


#: Lo que se pregunta en la casa (30/12): qué le trajo, qué fue lo último que probó
#: y por qué ahora. Los ids, los de `lib/nawar/casa/preguntas.ts`.
TRAJO = {"amor": "El amor", "trabajo": "El trabajo", "familia": "Su familia", "cero": "Empezar de cero", "estudios": "Los estudios", "fuera": "Aún no se ha mudado"}
PROBADO = {"app": "Una app", "curso": "Un curso en grupo", "particular": "Clases particulares", "videos": "Vídeos por su cuenta", "oido": "Aprender de oído", "nada": "Todavía nada"}
AHORA = {"depender": "No quiere depender de nadie", "trabajo": "Quiere un trabajo mejor", "quedo": "Se queda a vivir aquí", "fecha": "Tiene una fecha por delante", "curiosidad": "Por curiosidad"}


class RetoError(Exception):
    def __init__(self, mensaje: str, status: int = 400):
        super().__init__(mensaje)
        self.mensaje = mensaje
        self.status = status


def opciones() -> dict:
    """Lo que pinta el formulario."""
    return {
        "vive": VIVE,
        "origenes": [{"id": i, "nombre": es, "nl": nl} for i, es, nl in ORIGENES],
        "motivos": [m for m in MOTIVOS if m["id"] not in ("familia", "amigos")],
        "trabajos": [{"id": i, "nombre": es} for i, es, _nl, _tr in TRABAJOS],
        "niveles": NIVELES,
        "tiempos": C.TIEMPOS,
        "bloqueos": C.BLOQUEOS,
        "metas": C.METAS,
        "reacciones": C.REACCIONES,
    }


def _texto(v: Any, n: int) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[<>{}]", "", str(v or ""))).strip()[:n]


def limpiar_respuestas(r: Any) -> dict:
    """Solo lo que la escuela conoce. Lo que no valga, a su valor de serie. Pura."""
    r = r if isinstance(r, dict) else {}
    ciudad = re.sub(r"[^\w\s\-'.áéíóúÁÉÍÓÚñÑüÜ]", "", str(r.get("ciudad") or "")).strip()[:40]
    return {
        "vive": r.get("vive") if r.get("vive") in {v["id"] for v in VIVE} else "nl",
        "ciudad": ciudad,
        "origen": r.get("origen") if r.get("origen") in _ORIGEN_NL else "otro",
        "motivo": r.get("motivo") if r.get("motivo") in _MOTIVOS else "dia",
        "trabajo": r.get("trabajo") if r.get("trabajo") in _TRABAJO else "anders",
        "nivel": r.get("nivel") if r.get("nivel") in _NIVELES else "nada",
        # Desde el 26/12: cuánto lleva allí, qué le pasa al hablar y qué haría
        # si ya hablara (con sus palabras). Vacío en los de antes.
        "tiempo": r.get("tiempo") if r.get("tiempo") in _TIEMPOS else "",
        "bloqueo": r.get("bloqueo") if r.get("bloqueo") in _BLOQUEOS else "",
        "meta": re.sub(r"\s+", " ", re.sub(r"[<>{}]", "", str(r.get("meta") or ""))).strip()[:140],
        # Desde la casa (30/12): qué querría decir, qué hace ahora, por qué ahora,
        # cuántos años lleva, a qué hora lo hace y si se comprometió.
        "decir": r.get("decir") if r.get("decir") in {x["id"] for x in S.DECIR.get(str(r.get("motivo")), [])} else "",
        "escena": _texto(r.get("escena"), 90),
        "ahora": _texto(r.get("ahora"), 90),
        "anos": max(0, min(60, int(r["anos"]))) if str(r.get("anos", "")).isdigit() else None,
        "hora": max(0, min(23, int(r["hora"]))) if str(r.get("hora", "")).isdigit() else None,
        "pacto": r.get("pacto") is True,
        "trajo": r.get("trajo") if r.get("trajo") in TRAJO else "",
        "probado": r.get("probado") if r.get("probado") in PROBADO else "",
    }


# ── El plan: siete días con sus frases ───────────────────────────────────


def _f(nl: str, es: str, practica: bool = True, oyes: bool = False) -> dict:
    """Una frase. `oyes` = no la dices tú: es lo que te van a decir."""
    return {"nl": nl, "es": es, "practica": practica, "oyes": oyes}


_SITUACIONES: dict[str, dict] = {
    "trabajo": {
        "nl": "Op het werk",
        "titulo": "En el trabajo",
        "intro": "Las cinco frases que más vas a usar con tus compañeros. Con estas ya no hace falta cambiar al inglés.",
        "frases": [
            _f("Goedemorgen allemaal!", "¡Buenos días a todos!"),
            _f("Ik heb een vraag.", "Tengo una pregunta."),
            _f("Kun je me even helpen?", "¿Me puedes ayudar un momento?"),
            _f("Wat moet ik nu doen?", "¿Qué tengo que hacer ahora?"),
            _f("Ik ben klaar.", "Ya he terminado."),
        ],
        "ojo": "Con los compañeros se dice «je». El «u» se queda para clientes y para gente que no conoces.",
        "reto": "Mañana, saluda al entrar con «Goedemorgen allemaal!». Solo eso. Mira qué cara ponen.",
    },
    "medico": {
        "nl": "Bij de huisarts",
        "titulo": "En el médico",
        "intro": "Para pedir cita y decir qué te pasa sin que nadie tenga que acompañarte.",
        "frases": [
            _f("Ik wil graag een afspraak maken.", "Quería pedir una cita."),
            _f("Ik heb hoofdpijn.", "Me duele la cabeza."),
            _f("Ik heb koorts.", "Tengo fiebre."),
            _f("Sinds gisteren.", "Desde ayer."),
            _f("Kan ik vandaag nog komen?", "¿Puedo ir hoy mismo?"),
            _f("Wat zijn uw klachten?", "¿Qué le pasa? (lo que te van a preguntar)", practica=False, oyes=True),
        ],
        "ojo": "El dolor se pega a la parte del cuerpo: hoofdpijn (cabeza), buikpijn (barriga), keelpijn (garganta), rugpijn (espalda).",
        "reto": "Di en voz alta cómo pedirías cita ahora mismo: «Ik wil graag een afspraak maken». La próxima vez, llama tú.",
    },
    "tramites": {
        "nl": "Bij de gemeente",
        "titulo": "En el ayuntamiento",
        "intro": "Para la ventanilla del gemeente y para cuando llega una carta que no entiendes.",
        "frases": [
            _f("Ik heb een afspraak.", "Tengo una cita."),
            _f("Ik wil me inschrijven.", "Quiero empadronarme."),
            _f("Welke documenten heb ik nodig?", "¿Qué documentos necesito?"),
            _f("Ik heb een brief gekregen.", "He recibido una carta."),
            _f("Kunt u dit uitleggen?", "¿Me lo puede explicar?"),
        ],
        "ojo": "En una ventanilla se habla de «u»: Kunt u…? Con «je» suena demasiado directo.",
        "reto": "Coge la última carta que te llegó en neerlandés y busca en ella tres palabras: brief, afspraak y datum.",
    },
    "colegio": {
        "nl": "Op school",
        "titulo": "En el colegio",
        "intro": "Para hablar con la profe de tus hijos y con los otros padres en la puerta.",
        "frases": [
            _f("Ik ben de moeder / de vader van …", "Soy la madre / el padre de …", practica=False),
            _f("Hoe gaat het op school?", "¿Cómo le va en el colegio?"),
            _f("Mijn kind is vandaag ziek.", "Mi hijo está enfermo hoy."),
            _f("Hoe laat is de school uit?", "¿A qué hora termina el colegio?"),
            _f("Ik heb een vraag over het huiswerk.", "Tengo una pregunta sobre los deberes."),
            _f("Ik weet het nog niet.", "Todavía no lo sé."),
        ],
        "ojo": "«Mijn kind» vale para hijo y para hija. Si quieres decirlo: mijn zoon (mi hijo), mijn dochter (mi hija).",
        "reto": "Mañana en la puerta del colegio, saluda a otro padre con «Goedemorgen!» y pregunta «Hoe gaat het?».",
    },
    "pareja": {
        "nl": "Bij de familie",
        "titulo": "Con su familia",
        "intro": "Para la próxima comida familiar: saludar, decir que está rico y dar las gracias.",
        "frases": [
            _f("Leuk om jullie te zien!", "¡Qué bien veros!"),
            _f("Hoe gaat het met jullie?", "¿Cómo estáis?"),
            _f("Het eten is heel lekker.", "La comida está muy rica."),
            _f("Mag ik nog een beetje?", "¿Puedo repetir un poco?"),
            _f("Bedankt voor de uitnodiging.", "Gracias por la invitación."),
        ],
        "ojo": "«Jullie» es vosotros. Con la familia, siempre «je» y «jullie», nunca «u» (salvo con los abuelos, si ellos lo prefieren).",
        "reto": "En la próxima comida, di «Het eten is heel lekker». En una mesa holandesa da muchos puntos.",
    },
    "dia": {
        "nl": "In de supermarkt",
        "titulo": "En el súper",
        "intro": "La caja del supermercado: la conversación en neerlandés que vas a tener más veces este mes.",
        "frases": [
            _f("Waar staat de melk?", "¿Dónde está la leche?"),
            _f("Mag ik pinnen?", "¿Puedo pagar con tarjeta?"),
            _f("Een tasje, alstublieft.", "Una bolsa, por favor."),
            _f("Wilt u het bonnetje?", "¿Quiere el recibo? (lo que te van a preguntar)", practica=False, oyes=True),
            _f("Nee, dank u.", "No, gracias."),
            _f("Fijne dag!", "¡Que tenga un buen día!"),
        ],
        "ojo": "«Pinnen» es pagar con tarjeta. En Países Bajos casi nadie paga en efectivo: la vas a oír todos los días.",
        "reto": "Hoy, en la caja, contesta en neerlandés: «Nee, dank u. Fijne dag!». Aunque te hablen en inglés.",
    },
}


def _donde_vive(r: dict) -> list[dict]:
    if r["vive"] == "fuera":
        return [
            _f("Ik woon nog niet in Nederland.", "Todavía no vivo en Países Bajos."),
            _f("Ik ga binnenkort verhuizen.", "Me mudo pronto."),
        ]
    if r["ciudad"]:
        return [_f(f"Ik woon in {r['ciudad']}.", f"Vivo en {r['ciudad']}.")]
    pais = _PAIS_NL[r["vive"]]
    return [_f(f"Ik woon in {pais}.", f"Vivo en {'Países Bajos' if r['vive'] == 'nl' else 'Bélgica'}.")]


def presentacion(nombre: str, r: dict) -> dict:
    """Su presentación entera, en una pieza, con su traducción. Pura."""
    origen = _ORIGEN_NL.get(r["origen"], "")
    origen_es = next((es for i, es, _nl in ORIGENES if i == r["origen"]), "")
    _es, trabajo_nl, trabajo_es = _TRABAJO[r["trabajo"]]
    nl = [f"Hoi, ik ben {nombre}."]
    es = [f"Hola, soy {nombre}."]
    if r["vive"] == "fuera":
        if origen:
            nl.append(f"Ik kom uit {origen}.")
            es.append(f"Soy de {origen_es}.")
        nl.append("Ik ga binnenkort in Nederland wonen.")
        es.append("Pronto voy a vivir en Países Bajos.")
    else:
        sitio = r["ciudad"] or _PAIS_NL[r["vive"]]
        sitio_es = r["ciudad"] or ("Países Bajos" if r["vive"] == "nl" else "Bélgica")
        if origen:
            nl.append(f"Ik kom uit {origen} en ik woon in {sitio}.")
            es.append(f"Soy de {origen_es} y vivo en {sitio_es}.")
        else:
            nl.append(f"Ik woon in {sitio}.")
            es.append(f"Vivo en {sitio_es}.")
    nl.append(trabajo_nl)
    es.append(trabajo_es)
    nl.append("Ik spreek Spaans en ik leer Nederlands.")
    es.append("Hablo español y estoy aprendiendo neerlandés.")
    nl.append("Ik spreek nog niet zo goed Nederlands, maar ik oefen elke dag.")
    es.append("Todavía no hablo muy bien neerlandés, pero practico cada día.")
    return {"nl": " ".join(nl), "es": " ".join(es), "frases": [_f(a, b) for a, b in zip(nl, es)]}


#: Lo que se lleva el día 2, según lo que le frena.
_APRENDES_2 = {
    "blanco": "Tu frase para cuando te quedas en blanco: «Even denken…».",
    "rapido": "Cómo hacer que te hablen más despacio, y en neerlandés.",
    "ingles": "La frase para que no te cambien al inglés.",
    "verguenza": "Una frase que te quita la presión de encima: «Ik ben nog aan het leren».",
}


def previa(respuestas: Any) -> dict:
    """La semana de esa persona ANTES de dejar sus datos: qué aprende cada día y
    una frase de muestra. Con lo que falta (nombre, ciudad) de ejemplo. Pura."""
    respuestas = respuestas if isinstance(respuestas, dict) else {}
    dias = armar("Ana", {**respuestas, "ciudad": ""})
    if not respuestas.get("trabajo"):  # se le pregunta dentro
        dias[2]["aprendes"] = "Cuentas a qué te dedicas, con dos frases de tu oficio."
    muestra = {1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0}
    r = limpiar_respuestas(respuestas)
    trabajo_nl, trabajo_es = _TRABAJO[r["trabajo"]][1:]
    if not respuestas.get("trabajo"):
        trabajo_nl, trabajo_es = "Ik spreek Spaans en ik leer Nederlands.", "Hablo español y estoy aprendiendo neerlandés."
    vive = _donde_vive({**r, "ciudad": ""})[0]
    final_nl = f"Hoi, ik ben … {vive['nl']} {trabajo_nl} Ik spreek nog niet zo goed Nederlands, maar ik oefen elke dag."
    final_es = f"Hola, soy … {vive['es']} {trabajo_es} Todavía no hablo muy bien neerlandés, pero practico cada día."
    return {
        "dias": [
            {
                "n": d["n"],
                "titulo": d["titulo"],
                "aprendes": d["aprendes"],
                "frases": len(d["frases"]),
                "muestra": {k: d["frases"][muestra[d["n"]]][k] for k in ("nl", "es")} if d["n"] in muestra and d["n"] != 1 and not (d["n"] == 3 and not respuestas.get("trabajo")) else None,
            }
            for d in dias
        ],
        "total": len({f["nl"] for d in dias for f in d["frases"]}),
        "final": {"nl": final_nl, "es": final_es},
        "diagnostico": diagnostico(r),
    }


def armar(nombre: str, respuestas: dict) -> list[dict]:
    """Los siete días de esa persona. Pura: mismas respuestas, mismo plan."""
    r = limpiar_respuestas(respuestas)
    nombre = (nombre or "").strip().split(" ")[0] or "Ana"
    origen = _ORIGEN_NL.get(r["origen"], "")
    origen_es = next((es for i, es, _nl in ORIGENES if i == r["origen"]), "")
    trabajo_es, trabajo_nl, trabajo_tr = _TRABAJO[r["trabajo"]]

    d1 = [_f(f"Hoi, ik ben {nombre}.", f"Hola, soy {nombre}.")]
    if origen:
        d1.append(_f(f"Ik kom uit {origen}.", f"Soy de {origen_es}."))
    d1 += _donde_vive(r)
    d1 += [
        _f("Ik spreek Spaans.", "Hablo español."),
        _f("Ik leer Nederlands.", "Estoy aprendiendo neerlandés."),
        _f("En jij?", "¿Y tú?"),
    ]

    salva = S.SALVAVIDAS.get(r["bloqueo"])
    d2 = [
        _f("Sorry, ik begrijp het niet.", "Perdona, no lo entiendo."),
        _f("Kunt u dat herhalen, alstublieft?", "¿Puede repetirlo, por favor?"),
        _f("Kunt u wat langzamer praten?", "¿Puede hablar un poco más despacio?"),
        _f("Wat betekent dat?", "¿Qué significa eso?"),
        _f("Hoe zeg je dat in het Nederlands?", "¿Cómo se dice eso en neerlandés?"),
        _f("Ik spreek nog niet zo goed Nederlands.", "Todavía no hablo muy bien neerlandés."),
    ]
    if salva and all(f["nl"] != salva[0] for f in d2):
        d2.insert(0, _f(*salva))
    if r["nivel"] == "algo":
        d2.append(_f("Zeg ik dat goed?", "¿Lo digo bien?"))

    d3 = [_f(trabajo_nl, trabajo_tr), _f("Wat voor werk doe jij?", "¿A qué te dedicas tú?")]
    if r["trabajo"] in _SIN_COMPANEROS:
        d3 += [_f("Ik ben overdag thuis.", "Durante el día estoy en casa."), _f("Ik heb het druk.", "Tengo mucho que hacer.")]
    else:
        d3 += [_f("Ik werk van maandag tot en met vrijdag.", "Trabajo de lunes a viernes."), _f("Ik heb vandaag vrij.", "Hoy tengo el día libre.")]
    d3 += [_f(*x) for x in S.OFICIOS[r["trabajo"]]]
    d3 += [_f("Tot morgen!", "¡Hasta mañana!"), _f("Fijn weekend!", "¡Buen fin de semana!"), _f("Dank je, jij ook!", "¡Gracias, igualmente!")]

    # Su situación, dos días: el 4 y, un paso más difícil, el 6.
    principal = {"aprendes": S.APRENDES_4.get(r["motivo"], ""), **(S.PRIMERAS.get(r["motivo"]) or _SITUACIONES[r["motivo"]])}
    segunda = S.SEGUNDAS[r["motivo"]]
    quiere = next((x for x in S.DECIR.get(r["motivo"], []) if x["id"] == r["decir"]), None)
    d4 = list(principal["frases"])
    if quiere and all(f["nl"] != quiere["nl"] for f in d4 + segunda["frases"]):
        d4.insert(0, _f(quiere["nl"], quiere["es"] + ("" if quiere["es"][-1] in "?!." else ".")))

    d5 = [
        _f("Kan het op dinsdag?", "¿Puede ser el martes?"),
        _f("Hoe laat?", "¿A qué hora?"),
        _f("Om tien uur.", "A las diez."),
        _f("Morgen kan ik niet.", "Mañana no puedo."),
        _f("Dat is goed.", "Está bien."),
        _f("Tot donderdag!", "¡Hasta el jueves!"),
    ]

    p = presentacion(nombre, r)

    dias = [
        {
            "n": 1,
            "nl": "Wie ben ik?",
            "titulo": "Preséntate",
            "aprendes": "Dices quién eres, de dónde vienes y dónde vives, de corrido.",
            "intro": f"Empezamos por ti, {nombre}. Estas frases son las tuyas: ya llevan tu nombre y tu sitio. Son las primeras que te van a pedir en cualquier parte.",
            "frases": d1,
            "ojo": "Para decir de dónde eres se usa «Ik kom uit…». Traducir «soy de» palabra por palabra («Ik ben van…») es un fallo muy típico de quien habla español.",
            "reto": "Dilo tres veces en voz alta, de corrido. Y hoy, díselo a una persona: un vecino, alguien del trabajo, quien te atienda en una tienda.",
        },
        {
            "n": 2,
            "nl": "Sorry, wat zegt u?",
            "titulo": "Las frases salvavidas",
            "aprendes": _APRENDES_2.get(r["bloqueo"], "Qué decir cuando no entiendes, sin pasarte al inglés."),
            "intro": "Lo que hace que cambies al inglés no es que no sepas: es que te hablan rápido y te quedas en blanco. Con estas frases, la conversación sigue en neerlandés.",
            "frases": d2,
            "ojo": "«Kunt u…?» es de usted y «Kun je…?» es de tú. Con desconocidos, en tiendas y en trámites, empieza siempre por «u».",
            "reto": "Hoy, cuando alguien te hable deprisa, no cambies al inglés. Di: «Kunt u wat langzamer praten?».",
        },
        {
            "n": 3,
            "nl": "Wat doe je?",
            "titulo": "Tu día",
            "aprendes": f"Cuentas a qué te dedicas: «{trabajo_nl}» Y dos frases de las tuyas.",
            "intro": f"Después de tu nombre, lo siguiente que te preguntan es a qué te dedicas. Elegiste «{trabajo_es}»: así se dice lo tuyo.",
            "frases": d3,
            "ojo": "La profesión va sin artículo: «Ik ben kok» (soy cocinero), no «Ik ben een kok».",
            "reto": "Hoy despídete en neerlandés de una persona: «Tot morgen!» o «Fijn weekend!».",
        },
        {"n": 4, **{k: principal[k] for k in ("nl", "titulo", "aprendes", "intro", "ojo", "reto", "extra") if k in principal}, "frases": d4},
        {
            "n": 5,
            "nl": "Wanneer?",
            "titulo": "Quedar: días y horas",
            "aprendes": "Pones día y hora sin liarte con «half drie», que son las dos y media.",
            "intro": "Una cita en el médico, una entrega, un café: todo acaba en un día y una hora. Con seis frases lo resuelves.",
            "frases": d5,
            "ojo": "La hora lleva siempre «om» (om tien uur). Y cuidado: «half drie» son las dos y media, no las tres y media.",
            "extra": {
                "titulo": "Los días de la semana",
                "palabras": ["maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag", "zondag"],
            },
            "reto": "Mira tu agenda de esta semana y di en voz alta el día y la hora de una cosa que tengas: «Op vrijdag, om negen uur».",
        },
        {"n": 6, **{k: segunda[k] for k in ("nl", "titulo", "aprendes", "intro", "frases", "ojo", "reto")}},
        {
            "n": 7,
            "nl": "Dit ben ik",
            "titulo": "Tu presentación entera",
            "aprendes": "Lo dices todo seguido, te grabas y lo comparas con el primer día.",
            "intro": "Todo lo de la semana, en una sola presentación. Escúchala, repítela y, cuando te salga, grábala.",
            "frases": p["frases"],
            "presentacion": {"nl": p["nl"], "es": p["es"]},
            "ojo": "Fíjate en «maar ik oefen elke dag»: después de «maar» (pero) la frase sigue en su orden normal. No hace falta más gramática para sonar bien.",
            "reto": "Hoy, preséntate en holandés a una persona. Entero, sin pasarte al inglés.",
        },
    ]
    return C.enriquecer(
        dias,
        nombre,
        r,
        {
            "origen": origen,
            "origen_es": origen_es,
            "sitio": r["ciudad"] or _PAIS_NL.get(r["vive"], "Nederland"),
            "sitio_es": r["ciudad"] or ("Bélgica" if r["vive"] == "be" else "Países Bajos"),
            "trabajo_nl": trabajo_nl,
            "trabajo_es": trabajo_tr,
            "con_companeros": r["trabajo"] not in _SIN_COMPANEROS,
        },
    )


# ── El reloj: un día cada día ────────────────────────────────────────────


def hoy_nl() -> str:
    from zoneinfo import ZoneInfo

    return datetime.now(ZoneInfo("Europe/Amsterdam")).date().isoformat()


def leer_hechos(texto: str) -> dict[int, str]:
    try:
        d = json.loads(texto or "{}")
    except (ValueError, TypeError):
        return {}
    salida: dict[int, str] = {}
    if isinstance(d, dict):
        for k, v in d.items():
            if str(k).isdigit() and 1 <= int(k) <= DIAS and v:
                salida[int(k)] = str(v)
    return salida


def se_abre(inicio: str, n: int) -> str:
    """El día (AAAA-MM-DD) en que se abre el día `n`. Pura."""
    try:
        base = date.fromisoformat((inicio or "")[:10])
    except ValueError:
        base = date.today()
    return (base + timedelta(days=n - 1)).isoformat()


def esta_abierto(inicio: str, n: int, hoy: str, todo: bool = False) -> bool:
    return todo or se_abre(inicio, n) <= hoy


def siguiente(hechos: dict[int, str], inicio: str, hoy: str, todo: bool = False) -> int:
    """El día que le toca: el primero abierto sin hacer; si no hay, el último abierto. Pura."""
    abiertos = [n for n in range(1, DIAS + 1) if esta_abierto(inicio, n, hoy, todo)]
    for n in abiertos:
        if n not in hechos:
            return n
    return abiertos[-1] if abiertos else 1


# ── El enlace personal ───────────────────────────────────────────────────


def _secreto() -> str:
    from config.config import get_learnhouse_config

    return get_learnhouse_config().security_config.auth_jwt_secret_key or ""


def token_de(email: str) -> str:
    from src.services.payments.enlace import firmar

    return firmar({"e": email, "t": TIPO}, _secreto(), dias=DIAS_ENLACE)


def email_de(token: str) -> str:
    from src.services.payments.enlace import verificar

    datos = verificar(token or "", _secreto()) or {}
    return str(datos.get("e") or "") if datos.get("t") == TIPO else ""


def url_del_reto(token: str) -> str:
    from src.services.users.emails import _school_url

    return f"{_school_url()}/auth/primera-semana?t={token}"


def url_de_la_llamada(nombre: str, email: str, hoy: Optional[str] = None) -> str:
    """A dónde lleva el botón de la llamada: durante Black Friday, a su
    formulario (que ya admite nombre y correo); después, al proceso de admisión."""
    from urllib.parse import urlencode

    utm = {"utm_source": "reto", "utm_medium": "escuela", "utm_campaign": "mijn-eerste-week"}
    if (hoy or hoy_nl()) <= "2026-11-30":
        return "https://blackfriday.holandesnawar.com/admision?" + urlencode({"nombre": nombre, "email": email, **utm})
    return "https://www.holandesnawar.com/proceso-de-admision?" + urlencode(utm)


# ── Apuntarse, leer y avanzar ────────────────────────────────────────────


def _telefono(texto: Any) -> str:
    t = re.sub(r"[^\d+]", "", str(texto or ""))[:24]
    return "+" + t[2:] if t.startswith("00") else t


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat()


def _mismo_final(uno: str, otro: str) -> bool:
    """¿Acaban igual? Las cuatro últimas cifras, sin mirar el prefijo. Pura."""
    a, b = (re.sub(r"\D", "", x or "")[-4:] for x in (uno, otro))
    return len(b) == 4 and a == b


async def _la_fila(email: str, db: AsyncSession) -> Optional[RetoSemana]:
    return (await db.execute(select(RetoSemana).where(RetoSemana.email == email).order_by(RetoSemana.id).limit(1))).scalars().first()  # type: ignore[arg-type]


def vista(fila: RetoSemana, todo: bool = False, hoy: Optional[str] = None, videos: Optional[dict] = None) -> dict:
    """Lo que ve la persona: sus siete días, cuáles están abiertos y hechos.
    De un día cerrado solo salen el título y cuándo se abre: las frases, no."""
    from src.services.reto.recordatorio import leer as leer_avisos
    from src.services.reto.voz import para_la_vista

    hoy = hoy or hoy_nl()
    videos = videos or {}
    try:
        respuestas = json.loads(fila.respuestas or "{}")
    except (ValueError, TypeError):
        respuestas = {}
    hechos = leer_hechos(fila.hechos)
    avisos = leer_avisos(fila.avisos, limpiar_respuestas(respuestas))
    dias = []
    # Con cuenta, el día 2 espera a que confirme su correo.
    falta_correo = fila.confirmado == PENDIENTE and not todo
    for d in armar(fila.nombre, respuestas):
        abierto = esta_abierto(fila.inicio, d["n"], hoy, todo) and not (falta_correo and d["n"] > 1)
        base = {"n": d["n"], "nl": d["nl"], "titulo": d["titulo"], "abierto": abierto, "hecho": d["n"] in hechos, "se_abre": se_abre(fila.inicio, d["n"])}
        dias.append({**d, **base, "video": videos.get(str(d["n"]), "")} if abierto else base)
    return {
        "nombre": (fila.nombre or "").split(" ")[0],
        "dias": dias,
        "hechos": len(hechos),
        "toca": siguiente(hechos, fila.inicio, hoy, todo),
        # Sin contar dos veces la que sale en dos días: el mismo número que en su PDF.
        "frases": len({f["nl"] for d in dias if d["hecho"] for f in d.get("frases") or []}),
        "llamada": url_de_la_llamada(fila.nombre, fila.email, hoy),
        "todo_abierto": todo,
        "hoy": hoy,
        # Se apuntó antes de la salida: aún no ha empezado.
        "empieza": fila.inicio if fila.inicio > hoy and not todo else "",
        "meta": limpiar_respuestas(respuestas)["meta"],
        "motivo": limpiar_respuestas(respuestas)["motivo"],
        "vive": limpiar_respuestas(respuestas)["vive"],
        "trabajo": limpiar_respuestas(respuestas)["trabajo"],
        "bloqueo": limpiar_respuestas(respuestas)["bloqueo"],
        # Viene de la casa y aún no ha dicho de dónde es ni dónde vive.
        "sin_origen": bool(respuestas) and not respuestas.get("origen") and not hechos,
        "por_confirmar": falta_correo,
        "email": fila.email,
        # Se apuntó en la web y aún no ha contestado las preguntas.
        "sin_preguntas": not respuestas,
        "voz": para_la_vista(fila, respuestas),
        # A qué hora se le recuerda (None = nunca) y si ya puede bajarse su PDF.
        "recuerda": None if avisos["no"] else avisos["hora"],
        "pdf": len(hechos) >= DIAS or bool(fila.prueba),
    }


async def empezar(datos: dict, db: AsyncSession, prueba: bool = False, salida: str = "", correos_systeme: bool = False) -> dict:
    """Apuntarse al reto. El mismo correo otra vez no empieza de cero: se le
    devuelve su plan (con las respuestas nuevas solo si aún no ha hecho nada).
    `prueba`: con el reto cerrado; no deja rastro en Contactos ni en Matrículas.
    `salida`: el día en que arranca para todos; si ya pasó, empieza hoy.
    Desde la web llega sin `respuestas`: las contesta después (`contestar`)."""
    email = str(datos.get("email") or "").strip().lower()[:255]
    nombre = re.sub(r"\s+", " ", str(datos.get("nombre") or "")).strip()[:120]
    if not nombre:
        raise RetoError("Escribe tu nombre")
    if not _CORREO_OK.match(email):
        raise RetoError("Escribe un correo válido")
    telefono = _telefono(datos.get("telefono"))
    if len(re.sub(r"\D", "", telefono)) < 6:
        raise RetoError("Escribe tu WhatsApp con el prefijo del país")
    # Sin contestar aún (viene de la web) se guarda vacío, no con lo de serie.
    respuestas = _guardables(datos["respuestas"]) if datos.get("respuestas") else {}
    clave = str(datos.get("clave") or "")
    if clave and (fallo := fallo_clave(clave)):
        raise RetoError(fallo)

    fila = await _la_fila(email, db)
    nuevo = fila is None
    if fila is None:
        fila = RetoSemana(email=email, inicio=hoy_nl() if prueba else max(hoy_nl(), salida), prueba=prueba, created_at=_ahora())
    elif not prueba and not _mismo_final(fila.telefono, telefono):
        # Con solo el correo de otra persona no se entra en su reto (lleva su voz).
        raise RetoError("Con ese correo ya te apuntaste, pero con otro WhatsApp. Escribe el mismo número o escríbenos a info@holandesnawar.com.", 409)
    if nuevo or prueba or not leer_hechos(fila.hechos):
        # Volver a apuntarse en la web no borra lo que ya contestó.
        if nuevo or respuestas:
            fila.respuestas = json.dumps(respuestas, ensure_ascii=False)
        fila.nombre = nombre
    fila.telefono = telefono or fila.telefono
    fila.updated_at = _ahora()
    db.add(fila)
    await db.commit()
    await db.refresh(fila)

    token = token_de(email)
    con_cuenta = False
    if clave:
        con_cuenta = await crear_cuenta(email, nombre, clave, db)
        if con_cuenta and not fila.confirmado:
            fila.confirmado = PENDIENTE
            db.add(fila)
            await db.commit()
            await db.refresh(fila)
        await en_hilo(_mandar_casa, email, nombre, con_cuenta)
    if nuevo:
        if not prueba:
            await _a_la_ficha(TIPO, email, nombre, telefono, datos, respuestas, db)
            from src.services.crm.systeme import etiquetar_sin_esperar

            etiquetar_sin_esperar(email, nombre, ETIQUETA)
        # Con los correos en systeme.io, el suyo ya lleva el botón para entrar.
        if not clave and (prueba or not correos_systeme):
            await en_hilo(_mandar_enlace, email, nombre, token)
    return {"ok": True, "nuevo": nuevo, "token": token}


async def contestar(token: str, respuestas: Any, db: AsyncSession, todo: bool = False) -> dict:
    """Las preguntas, de quien se apuntó en la web. Una vez empezado, su plan no cambia."""
    email = email_de(token)
    fila = await _la_fila(email, db) if email else None
    if fila is None:
        raise RetoError("Este enlace ya no vale.", 404)
    if fila.respuestas in ("", "{}") or not leer_hechos(fila.hechos):
        antes = json.loads(fila.respuestas or "{}")
        nuevas = respuestas if isinstance(respuestas, dict) else {}
        fila.respuestas = json.dumps(_guardables({**antes, **nuevas}), ensure_ascii=False)
        if nuevas.get("zona"):  # para recordárselo a la hora de su casa
            from src.services.reto.recordatorio import zona_valida

            fila.avisos = json.dumps({**json.loads(fila.avisos or "{}"), "zona": zona_valida(nuevas["zona"])})
        fila.updated_at = _ahora()
        db.add(fila)
        await db.commit()
        await db.refresh(fila)
    return vista(fila, todo, videos=await _videos(db))


def _guardables(r: Any) -> dict:
    """Lo que se guarda: limpio, y sin «origen» si aún no lo ha dicho (se le
    pregunta dentro, al hacer su primera frase)."""
    limpias = limpiar_respuestas(r)
    if isinstance(r, dict) and r.get("casa") and r.get("origen") not in _ORIGEN_NL:
        limpias["origen"] = ""
    return limpias


async def mio(email: str, db: AsyncSession) -> str:
    """El enlace de quien ha entrado con su cuenta. Vacío si no hace el reto."""
    fila = await _la_fila((email or "").strip().lower(), db)
    return token_de(fila.email) if fila is not None else ""


async def reenviar(token: str, db: AsyncSession) -> None:
    email = email_de(token)
    fila = await _la_fila(email, db) if email else None
    if fila is not None and fila.confirmado == PENDIENTE:
        await en_hilo(_mandar_casa, email, fila.nombre, True)


async def recuperar(email: str, final: str, db: AsyncSession) -> str:
    """Su enlace, con el correo y las cuatro últimas cifras de su WhatsApp. El
    mismo mensaje si el correo no está: no se dice quién se ha apuntado."""
    # El «+» de un correo llega como espacio en los enlaces de systeme.io.
    fila = await _la_fila((email or "").strip().replace(" ", "+").lower(), db)
    if fila is None or not _mismo_final(fila.telefono, final):
        raise RetoError("No coincide. Revisa el correo y las cuatro últimas cifras del WhatsApp con el que te apuntaste.")
    return token_de(fila.email)


async def _a_la_ficha(tipo: str, email: str, nombre: str, telefono: str, datos: dict, respuestas: dict, db: AsyncSession) -> None:
    """Queda en Contactos, con de dónde vino. En blando: sin esto, el reto funciona igual."""
    try:
        from src.db.contact_event import ContactEvent

        def corto(campo: str, n: int = 120) -> str:
            return str(datos.get(campo) or "").strip()[:n]

        partes = nombre.split(" ", 1)
        db.add(
            ContactEvent(
                email=email,
                kind=tipo,
                source="reto",
                first_name=partes[0][:120],
                last_name=(partes[1] if len(partes) > 1 else "")[:120],
                phone=telefono,
                recorrido=corto("recorrido", 400),
                referrer=corto("referrer"),
                extra=json.dumps({"respuestas": respuestas}, ensure_ascii=False)[:2000],
                **{c: corto(c) for c in ("utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_placement")},
                created_at=_ahora(),
            )
        )
        await db.commit()
    except Exception as exc:  # pragma: no cover - en blando
        logger.warning("Reto: no se pudo apuntar en la ficha: %s", exc)
        await db.rollback()


def _mandar_casa(email: str, nombre: str, nueva: bool) -> None:
    """El correo de quien se apunta en la casa: confirmar que el correo es suyo.
    `nueva` False = ese correo ya tenía cuenta en la escuela."""
    try:
        from src.services.users.emails import _school_url, send_carta_ebook_email

        pila = (nombre or "").split(" ")[0]
        if nueva:
            asunto, boton, url = "Confirma tu correo y enciende el día 2", "Confirmar mi correo", f"{_school_url()}/auth/reto?ok={firma_de(email)}"
            medio = "Tu semana está guardada. Confirma tu correo con este botón: sin eso, el día 2 no se abre.\n\n[boton]\n\nPara entrar otro día, ve a app.holandesnawar.com con tu correo y la contraseña que acabas de crear."
        else:
            asunto, boton, url = "Tu semana está guardada", "Abrir mi reto", f"{_school_url()}/auth/reto?t={token_de(email)}"
            medio = "Tu semana está guardada. Ya tenías cuenta en la escuela con este correo, así que tu contraseña es la de siempre.\n\n[boton]"
        send_carta_ebook_email(
            email,
            asunto,
            f"Hola {pila}:\n\n{medio}\n\nSiete días, diez minutos al día. Hoy, solo una cosa: grábate como te salga. El día 7 lo escuchas otra vez.\n\nRida",
            botones=[("boton", boton, url)],
            por_que="Te escribimos porque te apuntaste al reto de 7 días para hablar holandés.",
        )
    except Exception as exc:  # pragma: no cover - en blando
        logger.warning("Reto: no se pudo mandar el correo de la casa: %s", exc)


def _mandar_enlace(email: str, nombre: str, token: str) -> None:
    """Su enlace personal, por si cierra la pestaña. En blando: lo tiene en pantalla."""
    try:
        from src.services.users.emails import send_carta_ebook_email

        pila = (nombre or "").split(" ")[0]
        send_carta_ebook_email(
            email,
            "Tu reto de 7 días para hablar holandés",
            (
                f"Hola {pila}:\n\n"
                "Ya está montado tu reto. Son siete días, diez minutos al día, "
                "con las frases de tu situación y con tus datos ya puestos.\n\n"
                "Guarda este correo: el botón de abajo es tu enlace personal. Con él entras siempre, sin contraseña.\n\n"
                "[boton]\n\n"
                "Lo primero es grabarte hablando, aunque salga regular. El día 7 te grabas otra vez y lo comparas.\n\n"
                "Rida"
            ),
            botones=[("boton", "Abrir mi reto", url_del_reto(token))],
            por_que="Te escribimos porque te apuntaste al reto de 7 días para hablar holandés.",
        )
    except Exception as exc:  # pragma: no cover - en blando
        logger.warning("Reto: no se pudo mandar el enlace: %s", exc)


async def leer(token: str, db: AsyncSession, todo: bool = False) -> dict:
    email = email_de(token)
    fila = await _la_fila(email, db) if email else None
    if fila is None:
        raise RetoError("Este enlace ya no vale. Vuelve a apuntarte con tu correo y te damos uno nuevo.", 404)
    return vista(fila, todo, videos=await _videos(db))


async def _videos(db: AsyncSession) -> dict:
    """Los vídeos de Rida que ya estén puestos, con la dirección de su reproductor."""
    from src.services.reto.ajustes import ajustes, reproductor

    return {n: reproductor(v) for n, v in (await ajustes(db))["videos"].items()}


#: Los días hechos con los que se le llama primero.
CALIENTE = 5


async def _calentar(fila: RetoSemana, db: AsyncSession) -> None:
    """Ha hecho cinco días o ha pedido la llamada: entra en Matrículas, una vez.
    En blando. Quien lo prueba, no."""
    if fila.prueba:
        return
    try:
        from src.db.contact_event import ContactEvent

        ya = (await db.execute(select(ContactEvent.id).where(ContactEvent.email == fila.email, ContactEvent.kind == "reto-caliente").limit(1))).first()
        if ya is None:
            email, nombre, telefono = fila.email, fila.nombre, fila.telefono
            await _a_la_ficha("reto-caliente", email, nombre, telefono, {}, json.loads(fila.respuestas or "{}"), db)
            await db.refresh(fila)
    except Exception as exc:  # pragma: no cover - en blando
        logger.warning("Reto: no se pudo pasar a Matrículas: %s", exc)


async def terminar_dia(token: str, n: int, db: AsyncSession, todo: bool = False) -> dict:
    email = email_de(token)
    fila = await _la_fila(email, db) if email else None
    if fila is None:
        raise RetoError("Este enlace ya no vale.", 404)
    if not 1 <= n <= DIAS:
        raise RetoError("Ese día no existe")
    if n > 1 and fila.confirmado == PENDIENTE and not todo:
        raise RetoError("Confirma antes tu correo: te mandamos un enlace.", 409)
    if not esta_abierto(fila.inicio, n, hoy_nl(), todo):
        raise RetoError("Ese día todavía no está abierto", 409)
    hechos = leer_hechos(fila.hechos)
    if n not in hechos:
        hechos[n] = _ahora()
        fila.hechos = json.dumps({str(k): v for k, v in sorted(hechos.items())})
        fila.updated_at = _ahora()
        db.add(fila)
        await db.commit()
        await db.refresh(fila)
        if len(hechos) >= CALIENTE:
            await _calentar(fila, db)
    return vista(fila, todo, videos=await _videos(db))


async def pulso_la_llamada(token: str, db: AsyncSession) -> None:
    email = email_de(token)
    fila = await _la_fila(email, db) if email else None
    if fila is not None and not fila.llamada_at:
        fila.llamada_at = _ahora()
        db.add(fila)
        await db.commit()
        await db.refresh(fila)
        await _calentar(fila, db)


# ── Para el closer ───────────────────────────────────────────────────────


def _anos(r: dict) -> str:
    a = r["anos"]
    return "" if a is None or r["trajo"] in ("", "fuera") else "menos de un año aquí" if a < 1 else "1 año aquí" if a == 1 else f"{a} años aquí"


def en_una_frase(r: dict) -> str:
    """Todo lo que contó en la casa, en una línea, para quien llama. Pura."""
    if not r["trajo"]:
        return ""
    fuera = r["trajo"] == "fuera"
    trozos = [
        "Aún no se ha mudado" if fuera else f"Vino por: {TRAJO[r['trajo']].lower()}",
        _anos(r),
        _TRABAJO[r["trabajo"]][0],
        f"{'Lo usará primero en' if fuera else 'La última vez'}: {_MOTIVOS[r['motivo']].lower()}" + (f" («{r['escena']}»)" if r["escena"] else ""),
        f"Probó: {PROBADO[r['probado']].lower()}" if r["probado"] and r["probado"] != "nada" else "No ha probado nada" if r["probado"] else "",
        AHORA.get(r["ahora"], r["ahora"]),
    ]
    return " · ".join(t for t in trozos if t)


def prioridad(r: dict) -> str:
    """Por quién empezar ANTES de que haga ningún día, solo con lo que contó:
    "alta" si vive aquí, tiene un motivo de verdad y además lleva tiempo o ya pagó
    por aprender; "baja" si es por curiosidad. Vacío si no pasó por la casa. Pura."""
    if not r["trajo"]:
        return ""
    if r["ahora"] == "curiosidad":
        return "baja"
    pago = r["probado"] in ("curso", "particular")
    if r["trajo"] != "fuera" and r["ahora"] and (pago or (r["anos"] or 0) >= 2):
        return "alta"
    return "media"


def resumen(fila: RetoSemana, hoy: Optional[str] = None) -> dict:
    """Lo que ve el closer en la ficha. Pura sobre la fila."""
    from src.services.reto.voz import leer_voces

    try:
        crudas = json.loads(fila.respuestas or "{}")
    except (ValueError, TypeError):
        crudas = {}
    r = limpiar_respuestas(crudas)
    # Sin contestar, lo de serie no es suyo: se deja en blanco.
    si = bool(crudas)
    hechos = leer_hechos(fila.hechos)
    ultimo = max(hechos.values()) if hechos else ""
    origen_es = next((es for i, es, _nl in ORIGENES if i == r["origen"]), "")
    vive = next((v["nombre"] for v in VIVE if v["id"] == r["vive"]), "")
    return {
        "empezo": fila.inicio,
        "hechos": len(hechos),
        "de": DIAS,
        "dias": sorted(hechos),
        "ultimo": ultimo,
        "sin_preguntas": not si,
        "motivo": _MOTIVOS.get(r["motivo"], "") if si else "",
        "trabajo": _TRABAJO[r["trabajo"]][0] if si else "",
        "nivel": _NIVELES.get(r["nivel"], "") if si else "",
        "vive": f"{vive}{' · ' + r['ciudad'] if r['ciudad'] else ''}" if si else "",
        "origen": origen_es if r["origen"] != "otro" else "",
        "pulso_llamada": bool(fila.llamada_at),
        # A quién se llama primero: quien ha hecho cinco o más, o pidió la llamada.
        "caliente": len(hechos) >= CALIENTE or bool(fila.llamada_at),
        "bloqueo": _BLOQUEOS.get(r["bloqueo"], ""),
        "tiempo": _TIEMPOS.get(r["tiempo"], ""),
        "meta": r["meta"],
        # De la casa (30/12): por qué ahora, qué hace en ese momento, a qué hora.
        "ahora": AHORA.get(r["ahora"], r["ahora"]),
        "trajo": TRAJO.get(r["trajo"], ""),
        "probado": PROBADO.get(r["probado"], ""),
        "anos": _anos(r),
        "frase": en_una_frase(r),
        "prioridad": prioridad(r),
        "escena": r["escena"],
        "hora": r["hora"],
        "pacto": r["pacto"],
        "se_grabo": [c for c in ("inicio", "fin") if isinstance(leer_voces(fila.voces).get(c), dict)],
        "prueba": bool(fila.prueba),
    }


async def para_la_ficha(email: str, db: AsyncSession) -> Optional[dict]:
    fila = await _la_fila((email or "").strip().lower(), db)
    return resumen(fila) if fila is not None else None


async def todos(db: AsyncSession) -> list[dict]:
    """Todos los que han empezado, lo más reciente arriba (para el panel)."""
    filas = (await db.execute(select(RetoSemana).order_by(RetoSemana.created_at.desc()))).scalars().all()  # type: ignore[attr-defined]
    return [{"email": f.email, "nombre": f.nombre, "telefono": f.telefono, **resumen(f)} for f in filas]
