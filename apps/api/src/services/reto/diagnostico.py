"""
El diagnóstico del reto (30/12/2026): qué frena a esa persona al hablar, qué
tiene ya ganado y por dónde empieza. Sale tras las preguntas de la casa, antes de
comprometerse, y otra vez en el PDF del final («De dónde partías»).

⚠️ Solo dice lo que la persona ha contado o acaba de demostrar (la prueba de
oído). NO es un examen de nivel: ni «A1», ni porcentajes, ni cifras inventadas.
Sin género para la persona. `titulo`, 29 letras como mucho: va en una línea.
"""

from __future__ import annotations

#: Lo que le frena (`contenido.BLOQUEOS`): a quien ya vive aquí, y a quien aún no.
FRENO = {
    "rapido": ("Te hablan rápido", "Sales del paso como puedes, y la conversación se acaba ahí.", "Te da respeto que te hablen rápido", "Es lo primero que vas a oír. Con una frase, bajan el ritmo."),
    "ingles": ("Acabas en inglés", "Es lo cómodo para los dos. Y así nunca te toca practicar.", "Te da respeto acabar en inglés", "Pasa mucho al llegar. Se evita con una frase, desde el primer día."),
    "blanco": ("Te quedas en blanco", "Buscas la frase perfecta y, cuando la tienes, ya han cambiado de tema.", "Te da respeto quedarte en blanco", "Pasa por buscar la frase perfecta. Basta con una que ya te sepas."),
    "verguenza": ("Te da vergüenza decirlo mal", "Esperas a que te salga perfecto, y mientras habla otra persona.", "Te da respeto decirlo mal", "Nadie espera que lo digas perfecto. Esperan que lo intentes."),
}
_SIN_FRENO = ("Te faltan frases tuyas", "Sabes palabras sueltas, y con palabras sueltas no se contesta.")

#: Lo que se queda de lo que ya probó. No promete nada: es lo que suele dejar.
QUEDA = {
    "app": "De la app te quedan palabras. Falta usarlas.",
    "curso": "Del curso te queda la base. Falta usarla.",
    "particular": "De las clases te queda la base. Falta usarla en la calle.",
    "videos": "De los vídeos te queda el oído. Falta la boca.",
    "oido": "Y lo has aprendido oyendo a la gente.",
}

EMPIEZA = {
    "rapido": "El día 2 te llevas cómo pedir que hablen más despacio, en holandés.",
    "ingles": "El día 2 te llevas la frase para que no te cambien al inglés.",
    "blanco": "El día 2 te llevas qué decir mientras piensas: «Even denken…».",
    "verguenza": "El día 2 te llevas la frase que quita la presión: «Ik ben nog aan het leren».",
}
LO_TUYO = {
    "trabajo": "tu trabajo",
    "medico": "el médico",
    "tramites": "las cartas y los trámites",
    "colegio": "el colegio",
    "pareja": "la familia de tu pareja",
    "dia": "las tiendas",
    "familia": "la familia",
    "amigos": "los amigos",
}


def _tienes(r: dict, fuera: bool) -> tuple[str, str]:
    queda = QUEDA.get(r["probado"], "")
    if r["nivel"] != "nada":
        return "Ya entiendes algo", " ".join(x for x in ("Has entendido a la primera lo que te hemos dicho.", queda) if x)
    if queda:
        return "No empiezas de cero", queda
    if not fuera and (r["anos"] or 0) >= 1:
        cuanto = "un año" if r["anos"] == 1 else f"{r['anos']} años"
        return "Lo oyes cada día", f"Llevas {cuanto} con el holandés alrededor. Esta semana empieza a sonarte a algo."
    return ("Empiezas antes de mudarte", "Vas a llegar con tus primeras frases aprendidas.") if fuera else ("Empiezas pronto", "Aún no has cogido la costumbre de tirar del inglés para todo.")


def diagnostico(respuestas: dict) -> dict:
    """Con las respuestas ya limpias (`reto.limpiar_respuestas`). Pura."""
    r = respuestas
    fuera = r["trajo"] == "fuera" or r["vive"] == "fuera"
    f = FRENO.get(r["bloqueo"])
    freno = _SIN_FRENO if f is None else f[2:] if fuera else f[:2]
    tienes = _tienes(r, fuera)
    empieza = " ".join(x for x in (EMPIEZA.get(r["bloqueo"], "El primer día ya hablas tú."), f"Los días 4 y 6, {LO_TUYO.get(r['motivo'], 'lo tuyo')}.") if x)
    titulo = "Entiendes más de lo que dices" if r["nivel"] != "nada" else "Vas a llegar con frases" if fuera else "Te faltan frases, no ganas"
    return {
        "titulo": titulo,
        "filas": [
            {"id": "freno", "rotulo": "Lo que te frena", "t": freno[0], "x": freno[1]},
            {"id": "tienes", "rotulo": "Lo que ya tienes", "t": tienes[0], "x": tienes[1]},
            {"id": "empieza", "rotulo": "Por dónde empiezas", "t": "Por hablar, desde el día 1", "x": empieza},
        ],
    }
