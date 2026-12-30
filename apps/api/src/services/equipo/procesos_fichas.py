"""
La ficha de un proceso: lo que hay que hacer, en una pantalla (30/12/2026).

Usuario: «el tema de procesos, no me convence… ¿cuál sería una alternativa?». Había que
leerlo todo para saber una cosa. Ahora un proceso se abre por su ficha: quién lo hace,
cuándo y unos cinco pasos, cada uno con un botón a la página exacta. El texto largo sigue
igual, plegado debajo, y «Si pasa esto» sale de él (en pantalla,
`apps/web/lib/nawar/fichaProceso.ts`): no hay dos sitios que mantener.

`equipo_documento.ficha` (JSON):
    {quien, cuando, pasos: [{titulo, detalle, boton, href, ver}]}
- `href`: una página de la escuela («/…») u otro proceso («proceso:<su título>»).
- `ver`: el título del apartado del texto que lo explica entero («Ver cómo»). Si ya no
  está en el texto, el enlace no sale.
- "" = la de aquí abajo si el proceso es uno de los nuestros (llega sola al cambiarla);
  "{}" = sin ficha, se quitó a mano.

⚠️ Nombra botones y precios de la escuela, como los textos. `test_procesos_fichas.py` mira
que cada apartado exista, que cada botón «entre comillas» salga también en el texto y que
cada página sea una del Panel.
"""

from __future__ import annotations

import json

MAX_PASOS = 8
_LIMITES = {"titulo": 120, "detalle": 400, "boton": 40, "href": 300, "ver": 200}

_LEADS = "/dash/estadisticas?tab=matriculas&mesa=leads"
_VENTAS = "/dash/estadisticas?tab=matriculas&mesa=ventas"
_LLAMADAS = "/dash/estadisticas?tab=llamadas"


def _paso(titulo: str, detalle: str, ver: str, boton: str = "", href: str = "") -> dict:
    return {"titulo": titulo, "detalle": detalle, "boton": boton, "href": href, "ver": ver}


FICHAS: dict[str, dict] = {
    "Del lead a la llamada agendada": {
        "quien": "El closer que recibe los leads de la web",
        "cuando": "Cada día laborable: por la mañana y a media tarde",
        "pasos": [
            _paso(
                "Empieza por la columna Nuevo",
                "Las rojas primero. Si una no tiene closer, pulsa «+ Asignarme».",
                "2. Empieza siempre por Nuevo",
                "Abrir Leads",
                _LEADS,
            ),
            _paso(
                "Mira su ficha antes de llamar",
                "Un minuto: de dónde viene, qué contestó y si ha visto el precio.",
                "3. Antes de llamar, abre su ficha (1 minuto)",
            ),
            _paso(
                "Llama el mismo día",
                "Si contesta, a Contactado con una nota corta. Si no, a No contesta y un WhatsApp.",
                "4. Llama",
            ),
            _paso(
                "Agenda sin colgar",
                "En su ficha, «Agendar llamada». Calendly le manda la invitación con el enlace.",
                "5. Agenda la llamada en ese momento",
            ),
            _paso(
                "Manda los tres WhatsApp y que te confirme",
                "Preséntate, el método en PDF y el enlace. Al volver de WhatsApp, «Sí, enviado».",
                "6. Los tres WhatsApp antes de la llamada",
                "Abrir Llamadas",
                _LLAMADAS,
            ),
        ],
    },
    "La llamada de venta y el cierre": {
        "quien": "El closer que lleva la llamada",
        "cuando": "En cada llamada de admisión y los días siguientes",
        "pasos": [
            _paso(
                "Prepárala 15 minutos antes",
                "Lee sus respuestas y comprueba que está confirmada y que tiene el enlace.",
                "1. Prepárala (15 minutos antes)",
                "Abrir Llamadas",
                _LLAMADAS,
            ),
            _paso(
                "Sigue el guion",
                "Su situación, lo que le frena, la formación, si encaja, el precio (797 €, IVA incluido) y la decisión.",
                "3. La llamada",
                "Abrir el guion",
                "/dash/estadisticas?tab=guion",
            ),
            _paso(
                "Si dice que sí, cobra en la llamada",
                "Con la persona al lado, sin colgar. Antes de despedirte, que entre en la escuela.",
                "5. Antes de colgar, si ha pagado",
                "Cómo cobrar",
                "proceso:Cómo cobrar: qué forma de pago usar y qué ve la persona",
            ),
            _paso(
                "Apunta qué pasó el mismo día",
                "«Rellenar resultado» y una nota corta. Si se lo piensa, ponle fecha para volver a llamar.",
                "6. Apunta qué pasó (el mismo día, sin falta)",
                "Abrir Llamadas",
                _LLAMADAS,
            ),
            _paso(
                "Deja la grabación y tu nota",
                "Las de Zoom salen solas. Las de Google Meet, pega el enlace.",
                "7. Deja la grabación y tu nota en Grabaciones",
                "Abrir Grabaciones",
                "/dash/estadisticas?tab=grabaciones",
            ),
        ],
    },
    "Cómo cobrar: qué forma de pago usar y qué ve la persona": {
        "quien": "El closer que lleva la llamada",
        "cuando": "En cuanto la persona dice que sí, sin colgar",
        "pasos": [
            _paso(
                "Di el precio y espera",
                "797 €, IVA incluido. Después: «¿Prefieres pagarlo de una vez o en varias?»",
                "Qué preguntarle",
            ),
            _paso(
                "Si es en varias veces, en este orden",
                "in3 (si tiene banco holandés), Scalapay, Klarna y, si no se lo aprueba nadie, con nosotros: 400 € hoy y el resto en 3 meses.",
                "Si lo quiere en varias veces, en este orden",
            ),
            _paso(
                "Crea el enlace y mándaselo",
                "En su ficha, en «Cobrar»: «Crear enlace» y «Mandar por WhatsApp».",
                "1. Crea el enlace",
                "Abrir Matrículas",
                _VENTAS,
            ),
            _paso(
                "Que pague contigo al lado",
                "No cuelgues hasta que haya abierto el correo para crear su contraseña.",
                "5. Comprueba que ha entrado",
            ),
            _paso(
                "Avisa a Miguel y apúntalo",
                "El mismo día. El mensaje para Miguel ya está escrito: cópialo y rellénalo.",
                "6. Avisa a Miguel para la reunión de bienvenida",
            ),
        ],
    },
    "Cobros a plazos y pagos que no entran": {
        "quien": "Dirección",
        "cuando": "Cada lunes y cada vez que llega un correo de cobro fallido",
        "pasos": [
            _paso(
                "Mira quién debe un pago",
                "Arriba, en «Deben un pago». Si pone «Cobro en camino», espera: no es un fallo.",
                "1. Mira la lista «Deben un pago»",
                "Abrir Pagos a plazos",
                "/dash/estadisticas?tab=plazos",
            ),
            _paso(
                "Pásale el enlace para pagar",
                "«Mandárselo por WhatsApp», el primer o segundo día. Suele ser una tarjeta caducada.",
                "2. Pásale el enlace para pagar",
            ),
            _paso(
                "Los correos salen solos",
                "El día del fallo, a los 3 días y a los 7 el último aviso, con 14 días para pagar.",
                "3. Los correos (salen solos)",
            ),
            _paso(
                "Si dice que ya ha pagado, compruébalo",
                "«Comprobar con Stripe». Si fue por transferencia, «Ya ha pagado por otro sitio».",
                "4. Cuando te diga que ya ha pagado",
            ),
            _paso(
                "Si pasan los 14 días, decide",
                "En su ficha, «Parar acceso», y si la factura pasa a una empresa de cobros.",
                "7. Si pasan los 14 días del último aviso sin pagar",
                "Abrir Progreso",
                "/dash/estadisticas?tab=progreso",
            ),
        ],
    },
}


def limpiar(datos) -> dict:
    """La ficha que llega de la pantalla, recortada. Sin pasos no hay ficha ({}). Pura."""
    if not isinstance(datos, dict):
        return {}
    pasos = []
    for x in datos.get("pasos") or []:
        if not isinstance(x, dict):
            continue
        paso = {k: " ".join(str(x.get(k) or "").split())[:n] for k, n in _LIMITES.items()}
        if not paso["titulo"]:
            continue
        # Solo páginas de la escuela u otro proceso: nunca un enlace de fuera.
        h = paso["href"]
        if not (h.startswith("proceso:") or (h.startswith("/") and not h.startswith(("//", "/\\")))):
            paso["href"] = paso["boton"] = ""
        elif not paso["boton"]:
            paso["boton"] = "Abrir"
        pasos.append(paso)
    if not pasos:
        return {}
    texto = lambda k: " ".join(str(datos.get(k) or "").split())[:160]  # noqa: E731
    return {"quien": texto("quien"), "cuando": texto("cuando"), "pasos": pasos[:MAX_PASOS]}


def de_serie(d) -> dict:
    """La nuestra, si el proceso lo escribió la escuela. Pura."""
    from src.services.equipo.procesos_auditoria import AUTOR

    return FICHAS.get((d.titulo or "").strip(), {}) if d.creado_por == AUTOR else {}


def ficha_de(d) -> dict:
    guardada = (getattr(d, "ficha", "") or "").strip()
    if not guardada:
        return de_serie(d)
    try:
        return limpiar(json.loads(guardada))
    except (TypeError, ValueError):
        return de_serie(d)


def para_guardar(ficha: dict, serie: dict) -> str:
    """"" si es la nuestra tal cual (así le siguen llegando los cambios)."""
    return "" if ficha == serie else json.dumps(ficha, ensure_ascii=False)
