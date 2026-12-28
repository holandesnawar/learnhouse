"""
«Para hoy»: a quién escribir hoy, por qué y qué hacer (24/12/2026).

Pedido del usuario: «que la plataforma sepa qué pasa con cada alumno y
recomiende algo… que los pasos sean fáciles de seguir… qué hizo esta semana,
dónde sí asistió y dónde no… delegar el trabajo al monitor con el contexto del
alumno y ayudarle a qué hacer en cada caso… y no estar un jueves de noche
viendo quién se queda atrás para escribirle manualmente».

Lo que ya había estaba en cinco pantallas (Progreso, Semana a semana, Camino,
Seguimiento y Pagos a plazos) y había que juntarlo a mano. Aquí:

1. `leer` junta lo que YA guarda la escuela de cada alumno (entradas, clases
   terminadas, clases en directo, tareas, camino, notas, pagos). Sin IA y sin
   llamar a nada de fuera (la asistencia es la de la propia escuela).
2. `recomendar` (pura, con test) elige UNA cosa por alumno: la más importante,
   con su motivo en una frase, el paso en que va y qué hacer. Es como lo hacen
   los programas de seguimiento de alumnos: señal → caso → pasos → resultado.
3. Al apuntar un contacto (`apuntar`), la escuela sabe cuándo toca el paso
   siguiente: WhatsApp → a los 3 días sin noticias, llamada → pasa a dirección.
   Si el alumno vuelve a entrar, el caso se cierra solo.

Reglas:
- **Una persona, una recomendación.** Nunca dos mensajes por dos motivos.
- **No se le agobia**: tras un contacto se esperan `ESPERA_DIAS` días.
- **Nada se manda solo**: se abre WhatsApp con el texto puesto.
- **El monitor no ve dinero.** Los pagos (`pago`) solo salen a los
  administradores, y tampoco le llegan correos ni enlaces de pago.
- En pausa, no se le escribe. Terminadas sus 16 semanas, solo lo del final.

Tabla `seguimiento_contacto` (`src/db/seguimiento_contacto.py`). Los WhatsApp
apuntados antes en Progreso (`student_reminder`) también cuentan.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Any, Iterable, Optional

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.seguimiento_contacto import SeguimientoContacto

# ── Los números de las reglas, en un solo sitio ────────────────────────────

SIN_ENTRAR = 7  # días sin entrar: WhatsApp
DESAPARECIDO = 14  # días sin entrar: se empieza por la llamada
SIN_AVANZAR = 14  # entra, pero no termina ninguna clase
SIN_CLASES = 14  # no viene a ninguna clase en directo
BIENVENIDA = 4  # días desde que entró para presentarse
ESPERA_DIAS = 3  # tras escribirle, lo que se espera antes del paso siguiente
CERRADO_DIAS = 10  # tras hablar con él, ese motivo no vuelve a salir
MODULO_DIAS = 7  # cuánto dura el «felicítale» de un módulo superado
MINIMO_MODULO = 10  # un módulo con menos clases está en preparación
SEMANAS = 4  # las semanas que se enseñan

CANALES = ("", "whatsapp", "llamada")
RESULTADOS = ("enviado", "no-contesta", "hablado", "pospuesto", "descartado")

#: Los motivos, del más importante al menos. `para`: quién lo lleva.
MOTIVOS: dict[str, dict] = {
    "volver": {"nombre": "Quedaste en escribirle", "urgencia": "alta", "para": "monitor"},
    "pago": {"nombre": "Pago pendiente", "urgencia": "alta", "para": "direccion"},
    "acceso": {"nombre": "Aún no ha entrado", "urgencia": "alta", "para": "direccion"},
    "atencion": {"nombre": "La dirección pide atención", "urgencia": "alta", "para": "monitor"},
    "sin-entrar": {"nombre": "No entra", "urgencia": "alta", "para": "monitor"},
    "bienvenida": {"nombre": "Alumno nuevo", "urgencia": "media", "para": "monitor"},
    "check-in": {"nombre": "Llamada de seguimiento", "urgencia": "media", "para": "monitor"},
    "sin-avanzar": {"nombre": "Entra, pero no avanza", "urgencia": "media", "para": "monitor"},
    "sin-clases": {"nombre": "No viene a las clases", "urgencia": "media", "para": "monitor"},
    "sin-tarea": {"nombre": "No entrega las tareas", "urgencia": "media", "para": "monitor"},
    "final": {"nombre": "Está terminando", "urgencia": "media", "para": "monitor"},
    "felicitar": {"nombre": "Ha superado un módulo", "urgencia": "buena", "para": "monitor"},
}
ORDEN = list(MOTIVOS)

# ── Los mensajes ───────────────────────────────────────────────────────────
# {nombre} = su nombre de pila · {soy} = «Soy Miguel, el monitor de la
# formación» · {seguir} = la clase en la que se quedó · {modulo} · {enlace}.

MENSAJES: dict[str, str] = {
    "bienvenida": "¡Holaa {nombre}! 👋 {soy}. Te escribo para planear tu reunión de bienvenida: son 30 minutos, te enseño la escuela y te explico cómo funciona todo.\n\n¿Qué día y a qué hora te viene bien esta semana?\n\nMientras tanto, ¿has podido entrar bien en la escuela? Cualquier cosa, me escribes por aquí 😊",
    "sin-entrar-1": "¡Hola {nombre}! {soy}. Hace unos días que no te veo por la escuela y quería saber cómo estás 🙂\n\nTe quedaste en {seguir}. Con 15 minutos hoy ya vuelves a coger el ritmo.\n\n¿Te has atascado con algo o es cuestión de tiempo?",
    "sin-entrar-2": "¡Hola {nombre}! Te acabo de llamar para ver cómo vas, sin prisa ninguna 🙂\n\n¿Qué día de esta semana te viene bien que hablemos 10 minutos? Miramos juntos cómo seguir.",
    "sin-avanzar": "¡Hola {nombre}! {soy}. Veo que entras a la escuela, ¡muy bien! Pero hace un par de semanas que no terminas ninguna lección.\n\nTe quedaste en {seguir}. ¿Hay algo que se te esté haciendo cuesta arriba? Dime qué es y te ayudo.",
    "sin-clases": "¡Hola {nombre}! {soy}. Te echamos de menos en las clases en directo 😊\n\n¿Es por el horario o te da un poco de corte hablar? Puedes venir solo a escuchar, de verdad. ¿Te guardo sitio en la próxima?",
    "sin-tarea": "¡Hola {nombre}! {soy}. He visto que las últimas tareas se te han quedado sin entregar.\n\nNo hace falta que estén perfectas: justo para eso las corregimos. ¿Te animas con la de esta semana? Si no sabes por dónde empezar, dímelo y la vemos juntos.",
    "check-in": "¡Hola {nombre}! {soy}. Ya llevas {semana} semanas con nosotros, ¡qué rápido! 🎉\n\nMe gustaría hablar contigo 10 minutos para ver cómo te está yendo y qué podemos mejorar. ¿Qué día y a qué hora te viene bien esta semana?",
    "final": "¡Hola {nombre}! {soy}. Estás en la recta final de la formación, ¡enhorabuena por llegar hasta aquí! 🎉\n\n¿Hablamos 10 minutos esta semana? Vemos qué te falta para cerrar bien el nivel y cómo seguir después.",
    "felicitar": "¡{nombre}! 🎉 {soy}. Acabo de ver que has superado {modulo}. ¡Enhorabuena, se nota el esfuerzo!\n\nSi te apetece, cuéntalo en el canal de Victorias, que anima mucho a los demás. ¡Sigue así!",
    "atencion": "¡Hola {nombre}! {soy}. Quería saber cómo te está yendo con la formación y si necesitas algo.\n\n¿Tienes 10 minutos esta semana para que hablemos?",
    "volver": "¡Hola {nombre}! {soy}. Quedamos en que te escribía por estos días 🙂\n\n¿Cómo vas? ¿Has podido avanzar un poco?",
    "acceso": "¡Hola {nombre}! {soy}. He visto que todavía no has entrado en la escuela y quiero asegurarme de que todo va bien.\n\n¿Te llegó el correo para crear tu contraseña? Si no lo encuentras, te mando el enlace por aquí ahora mismo.",
    "pago-1": "¡Hola {nombre}! {soy}. El último pago de la formación no ha entrado; suele ser la tarjeta o el límite del banco.\n\nPuedes hacerlo aquí en un minuto: {enlace}\n\nSi ya lo has pagado o hay algún problema, dímelo y lo miramos.",
    "pago-2": "¡Hola {nombre}! Te he llamado por el pago pendiente de la formación. Prefiero que lo hablemos y buscar una solución.\n\nEste es el enlace: {enlace}\n\n¿Cuándo te viene bien que hablemos?",
}

#: Los pasos de cada motivo: (canal, mensaje, qué hacer).
PASOS: dict[str, list[tuple[str, str, list[str]]]] = {
    "sin-entrar": [
        ("whatsapp", "sin-entrar-1", ["Mándale el WhatsApp. Pregunta, no riñas.", "Si te cuenta un problema, propón un solo paso pequeño para hoy."]),
        ("llamada", "sin-entrar-2", ["Llámale. Si no lo coge, mándale el mensaje.", "Busca la causa: tiempo, dificultad o ganas.", "Quedad en un día concreto para volver."]),
        ("direccion", "", ["Ya se le ha escrito y llamado sin respuesta: lo lleva la dirección.", "Decide si se le propone una pausa de la formación."]),
    ],
    "pago": [
        ("whatsapp", "pago-1", ["Mándale el enlace para pagar.", "Los correos de cobro salen solos el día 1, el 3 y el 7."]),
        ("llamada", "pago-2", ["Llámale: casi siempre es la tarjeta o el banco.", "Si no puede pagar ahora, acordad un día."]),
        ("direccion", "", ["Ni mensaje ni llamada han funcionado.", "Decide en Pagos a plazos: esperar o parar el acceso."]),
    ],
    "acceso": [
        ("whatsapp", "acceso", ["Pregúntale si le llegó el correo.", "En su ficha, «No puede entrar» te da el enlace para crear la contraseña."]),
        ("llamada", "acceso", ["Llámale y entrad juntos por teléfono."]),
    ],
    "bienvenida": [("whatsapp", "bienvenida", ["Escríbele el mismo día o al siguiente: ya sabe que le vas a escribir.", "Poned día y hora para su reunión de bienvenida.", "Dile cuál es su próxima clase en directo."])],
    "check-in": [
        ("whatsapp", "check-in", ["Propón una llamada de 10 minutos.", "Pregunta tres cosas: qué le está funcionando, qué le cuesta y para qué quiere el neerlandés este mes.", "Al acabar, apunta lo que te ha dicho."]),
        ("llamada", "check-in", ["No contestó al mensaje: llámale directamente."]),
    ],
    "sin-avanzar": [
        ("whatsapp", "sin-avanzar", ["Pregúntale en qué se ha atascado.", "Propón terminar solo esa lección antes del domingo."]),
        ("llamada", "sin-avanzar", ["Llámale y abrid juntos la lección en la que se quedó."]),
    ],
    "sin-clases": [
        ("whatsapp", "sin-clases", ["Averigua si es horario, vergüenza u olvido.", "Si es vergüenza: que venga solo a escuchar la primera vez."]),
        ("llamada", "sin-clases", ["Llámale antes de la próxima clase y anímale a venir."]),
    ],
    "sin-tarea": [("whatsapp", "sin-tarea", ["Anímale con la de esta semana, no con las atrasadas.", "Ofrece hacer juntos la primera frase."])],
    "final": [("whatsapp", "final", ["Mira qué le falta para cerrar el nivel.", "Pregúntale cómo quiere seguir y apúntalo."])],
    "felicitar": [("whatsapp", "felicitar", ["Un mensaje corto. No pidas nada a cambio."])],
    "atencion": [
        ("whatsapp", "atencion", ["Lee antes la nota de la dirección, aquí abajo."]),
        ("llamada", "atencion", ["No contestó al mensaje: llámale."]),
    ],
    "volver": [("whatsapp", "volver", ["Mira lo que apuntaste la última vez, aquí abajo."])],
}


# ── Lógica pura (con test) ─────────────────────────────────────────────────


def _dia(valor: Any) -> Optional[date]:
    try:
        return date.fromisoformat(str(valor or "")[:10])
    except ValueError:
        return None


def dias_desde(valor: Any, hoy: date) -> Optional[int]:
    d = _dia(valor)
    return max(0, (hoy - d).days) if d else None


def lunes_de(d: date) -> date:
    return d - timedelta(days=d.weekday())


def _plural(n: int, uno: str, varios: str) -> str:
    return f"{n} {uno if n == 1 else varios}"


def candidatos(s: dict, hoy: date) -> list[tuple[str, str]]:
    """[(motivo, por qué)] de lo que le pasa, sin mirar los contactos.

    `s`: ver `leer`. Todo es opcional: lo que no se sabe, no se supone.
    """
    out: list[tuple[str, str]] = []
    if s.get("debe_pago"):
        desde = dias_desde(s.get("debe_desde"), hoy)
        out.append(("pago", f"Debe un pago desde hace {_plural(desde, 'día', 'días')}." if desde else "Debe un pago."))
    if (s.get("pausa") or "") == "activa":
        return out  # en pausa no se le escribe por lo demás
    alta = dias_desde(s.get("alta"), hoy)
    sin = dias_desde(s.get("ultima_entrada"), hoy)
    terminado = s.get("camino") == "terminado"
    if terminado:
        fin = dias_desde(s.get("termina"), hoy)
        if fin is not None and fin <= 14 and s.get("cierre") != "termina":
            out.append(("final", "Ha terminado sus 16 semanas."))
        return out
    if sin is None:
        if alta is not None and alta >= 1:
            out.append(("acceso", f"Se matriculó hace {_plural(alta, 'día', 'días')} y no ha entrado nunca."))
        return out
    if s.get("atencion"):
        out.append(("atencion", "La dirección ha marcado que necesita atención."))
    if sin >= SIN_ENTRAR:
        out.append(("sin-entrar", f"Lleva {sin} días sin entrar en la escuela."))
        return out  # lo demás es consecuencia de no entrar
    if alta is not None and alta <= BIENVENIDA:
        out.append(("bienvenida", "Se matriculó hoy." if alta == 0 else "Se matriculó ayer." if alta == 1 else f"Se matriculó hace {alta} días."))
        return out
    # La llamada de la semana 4 toca en la 4 o la 5. Más tarde ya no es «la de la
    # semana 4» (y al estrenar esto saldrían de golpe todos los que no tuvieron).
    if s.get("hito") and 0 <= int(s.get("semana") or 0) - int(s["hito"]) <= 1:
        out.append(("check-in", f"Le toca la llamada de la semana {s['hito']} de su camino."))
    av = s.get("dias_sin_avanzar")
    if av is not None and av >= SIN_AVANZAR and not s.get("terminada"):
        out.append(("sin-avanzar", f"Entra, pero lleva {av} días sin terminar ninguna clase de la formación."))
    d = s.get("directo_14d") or {}
    if int(d.get("posibles") or 0) >= 2 and not d.get("fue") and (alta or 0) >= SIN_CLASES:
        out.append(("sin-clases", f"No ha venido a ninguna de las {d['posibles']} clases en directo de estas dos semanas."))
    if int(s.get("tareas_seguidas_sin") or 0) >= 2:
        out.append(("sin-tarea", f"Lleva {s['tareas_seguidas_sin']} tareas seguidas sin entregar."))
    if s.get("camino") == "ultimas" and s.get("cierre") != "termina":
        out.append(("final", f"Va por la semana {s.get('semana')} de 16."))
    if s.get("modulo_nuevo"):
        out.append(("felicitar", f"Acaba de superar {s['modulo_nuevo']}."))
    return out


def del_caso(motivo: str, s: dict, contactos: list[dict], hoy: date) -> list[dict]:
    """Los contactos que cuentan para el paso en que va este motivo.

    Si el alumno volvió a entrar después de un contacto por no entrar, ese
    caso se cerró: empieza otra vez por el paso 1. Igual tras hablar con él,
    pasados `CERRADO_DIAS`. En los demás, los de las últimas tres semanas."""
    desde = _dia(s.get("ultima_entrada")) if motivo == "sin-entrar" else hoy - timedelta(days=21)
    suyos = [
        c for c in contactos
        if c.get("motivo") == motivo and _dia(c.get("dia")) and (desde is None or _dia(c["dia"]) >= desde)  # type: ignore[operator]
    ]
    cerrados = [i for i, c in enumerate(suyos) if c.get("resultado") in ("hablado", "descartado")]
    if cerrados:
        ultimo = suyos[cerrados[-1]]
        if (dias_desde(ultimo["dia"], hoy) or 0) >= CERRADO_DIAS:
            return suyos[cerrados[-1] + 1 :]
    return suyos


def recomendar(s: dict, hoy: date) -> dict:
    """La recomendación de UN alumno. Pura.

    `estado`: 'hoy' (hay que hacer algo) · 'esperando' (ya se le escribió) ·
    'pausa' · 'bien'."""
    contactos = sorted(s.get("contactos") or [], key=lambda c: str(c.get("at") or c.get("dia") or ""))
    ultimo = contactos[-1] if contactos else None
    lista = candidatos(s, hoy)

    if ultimo and ultimo.get("volver_el"):
        vuelve = _dia(ultimo["volver_el"])
        if vuelve and vuelve > hoy:
            return {"estado": "esperando", "motivo": ultimo.get("motivo") or "", "por_que": "Quedasteis en volver a hablar.", "hasta": vuelve.isoformat()}
        if vuelve and (s.get("pausa") or "") != "activa":
            return _caso("volver", "Quedaste en volver a escribirle hoy." if vuelve == hoy else "Quedaste en volver a escribirle y ya ha pasado el día.", 0, s)

    esperando: Optional[dict] = None
    for motivo in sorted(lista, key=lambda x: ORDEN.index(x[0])):
        clave, por_que = motivo
        previos = del_caso(clave, s, contactos, hoy)
        cierre = previos[-1] if previos else None
        if cierre and cierre.get("resultado") in ("hablado", "descartado"):
            continue  # ya se habló de esto hace poco
        # A quien se le ha escrito hace nada (por lo que sea) no se le escribe
        # otra vez hoy.
        hace = dias_desde(ultimo["dia"], hoy) if ultimo else None
        if ultimo and hace is not None and hace < ESPERA_DIAS and ultimo.get("resultado") != "descartado":
            esperando = esperando or {
                "estado": "esperando",
                "motivo": clave,
                "por_que": por_que,
                "hasta": (_dia(ultimo["dia"]) + timedelta(days=ESPERA_DIAS)).isoformat(),  # type: ignore[operator]
            }
            continue
        n = len(previos)
        if clave in ("felicitar", "bienvenida", "final", "sin-tarea") and n:
            continue  # con una vez basta
        # A quien lleva dos semanas o más sin entrar, un mensaje se queda corto.
        if clave == "sin-entrar" and n == 0 and (dias_desde(s.get("ultima_entrada"), hoy) or 0) >= DESAPARECIDO:
            n = 1
        return _caso(clave, por_que, n, s)
    if esperando:
        return esperando
    if (s.get("pausa") or "") == "activa":
        return {"estado": "pausa", "motivo": "", "por_que": "Tiene la formación en pausa."}
    return {"estado": "bien", "motivo": "", "por_que": ""}


def _caso(motivo: str, por_que: str, hechos: int, s: dict) -> dict:
    pasos = PASOS[motivo]
    i = min(hechos, len(pasos) - 1)
    canal, mensaje, que = pasos[i]
    return {
        "estado": "hoy",
        "motivo": motivo,
        "nombre": MOTIVOS[motivo]["nombre"],
        "urgencia": MOTIVOS[motivo]["urgencia"],
        "para": "direccion" if canal == "direccion" else MOTIVOS[motivo]["para"],
        "por_que": por_que,
        "paso": i + 1,
        "pasos": len(pasos),
        "canal": "" if canal == "direccion" else canal,
        "mensaje_id": mensaje,
        "que_hacer": que,
        "hito": s.get("hito") if motivo == "check-in" else None,
    }


def rellenar(mensaje_id: str, s: dict, yo: str, admin: bool) -> str:
    """El WhatsApp con sus datos puestos. Lo que falte se quita sin dejar huecos."""
    texto = MENSAJES.get(mensaje_id) or ""
    if not texto:
        return ""
    pila = lambda n: (str(n or "").strip().split() or [""])[0]  # noqa: E731
    yo = pila(yo)
    papel = "de Holandés Nawar" if admin else "el monitor de la formación"
    soy = (f"Soy {yo}, {papel}" if yo else ("Te escribo de Holandés Nawar" if admin else "Soy el monitor de la formación"))
    if not s.get("seguir"):
        texto = texto.replace("Te quedaste en {seguir}. ", "")
    if not s.get("enlace"):
        texto = texto.replace("Puedes hacerlo aquí en un minuto: {enlace}\n\n", "").replace("Este es el enlace: {enlace}\n\n", "")
    nombre = pila(s.get("nombre"))
    if not nombre:
        texto = texto.replace("¡{nombre}! ", "¡Hola! ").replace(" {nombre}", "")
    for k, v in {
        "{nombre}": nombre,
        "{soy}": soy,
        "{seguir}": s.get("seguir") or "",
        "{semana}": str(s.get("semana") or ""),
        "{modulo}": s.get("modulo_nuevo") or "un módulo",
        "{enlace}": s.get("enlace") or "",
    }.items():
        texto = texto.replace(k, v)
    return texto


def frase_semana(w: dict) -> str:
    """«Entró 2 días, hizo 3 partes de la formación y vino a 1 de 2 en directo.» Pura."""
    entro, hechas = int(w.get("dias") or 0), int(w.get("hechas") or 0)
    d = w.get("directo") or {}
    if not entro and not hechas:
        return "No entró" + (" ni vino a las clases en directo." if d.get("posibles") else " ni avanzó en la formación.")
    partes = [f"entró {_plural(entro, 'día', 'días')}" if entro else "no entró"]
    partes.append(f"hizo {_plural(hechas, 'parte', 'partes')} de la formación" if hechas else "no avanzó en la formación")
    if d.get("posibles"):
        fue = int(d.get("fue") or 0)
        partes.append(f"vino a {fue} de {d['posibles']} en directo" if fue else "no vino a las clases en directo")
    frase = ", ".join(partes[:-1]) + (" e " if partes[-1].startswith("hi") else " y ") + partes[-1] + "."
    return frase[0].upper() + frase[1:]


def volvieron(contactos: Iterable[dict], visitas: dict[int, list[str]], hoy: date, dias: int = 21) -> dict:
    """¿Sirve escribirles? De los alumnos a los que se escribió por no entrar
    en los últimos `dias` días, cuántos han entrado después. Pura."""
    primero: dict[int, str] = {}
    for c in contactos:
        if c.get("motivo") != "sin-entrar" or c.get("resultado") in ("descartado", "pospuesto"):
            continue
        hace = dias_desde(c.get("dia"), hoy)
        if hace is None or hace > dias:
            continue
        uid = int(c["user_id"])
        if uid not in primero or c["dia"] < primero[uid]:
            primero[uid] = c["dia"]
    return {
        "escritos": len(primero),
        "volvieron": sum(1 for uid, dia in primero.items() if any(v[:10] > dia for v in visitas.get(uid, []))),
    }


# ── Leer lo que sabe la escuela ────────────────────────────────────────────


async def _directos(org_id: int, desde: str, hoy: str, db: AsyncSession) -> dict[int, list[dict]]:
    """{alumno: [{curso, tema, dia, fue}]}: las clases en directo de estas
    semanas que le tocaban, y si vino. `fue` None = no se sabe (la de hoy)."""
    from src.db.tareas import TareaSemana
    from src.services.panel.tandas import dia_nl
    from src.services.salas import presencia as PR
    from src.services.tareas import tareas as T

    semanas = [
        s
        for s in (
            await db.execute(select(TareaSemana).where(TareaSemana.org_id == org_id, TareaSemana.fecha >= desde, TareaSemana.fecha <= hoy))
        ).scalars().all()
        if s.fecha
    ]
    nombres = {c["uuid"]: c["nombre"] for c in await T.clases_en_directo(org_id, db)}
    out: dict[int, list[dict]] = {}
    dentro = [f for f in await PR.de_la_escuela(org_id, db) if f.dia >= desde and int(f.segundos or 0) >= PR.MINIMO_SEG]
    vistas: set[tuple[str, str]] = set()
    for u in sorted({T.uuid_curso(s.course_uuid) for s in semanas}):
        curso = await T.curso_de(u, db)
        if curso is None:
            continue
        gente = await T.alumnos_del_curso(org_id, curso, db)
        for s in [x for x in semanas if T.uuid_curso(x.course_uuid) == u]:
            vistas.add((u, s.fecha))
            marcas = T.leer_asistencia(getattr(s, "asistencia", ""))
            sala = {str(f.user_id) for f in dentro if T.uuid_curso(f.course_uuid) == u and f.dia == s.fecha}
            for a in gente:
                if dia_nl(a["entro"]) > s.fecha:
                    continue
                fue = T.fue_a_clase(a["user_id"], marcas, sala if PR.sabemos(s.fecha) else (sala or None))
                if fue is False and (s.fecha == hoy or not (marcas or sala)):
                    fue = None  # la de hoy puede no haber empezado, y a la que no fue nadie, no se dio
                out.setdefault(a["user_id"], []).append({"curso": nombres.get(u, curso.name), "tema": s.tema or "", "dia": s.fecha, "fue": fue})
    # Vino a una sesión que nadie creó en el calendario: también cuenta.
    for f in dentro:
        u = T.uuid_curso(f.course_uuid)
        if (u, f.dia) not in vistas:
            out.setdefault(int(f.user_id), []).append({"curso": nombres.get(u, "Clase en directo"), "tema": "", "dia": f.dia, "fue": True})
    for lista in out.values():
        lista.sort(key=lambda x: x["dia"], reverse=True)
    return out


async def _tareas(org_id: int, ids: list[int], hoy: str, db: AsyncSession) -> dict[int, list[dict]]:
    """{alumno: [{tema, limite, estado}]} de las tareas ya cerradas, la última
    primero. Solo las de clases que le tocan y de después de que entrara."""
    from src.db.tareas import TareaSemana
    from src.services.panel.tandas import dia_nl
    from src.services.tareas import rubrica as R
    from src.services.tareas import tareas as T

    # Apagada, las tareas de la rúbrica son una prueba: no le faltan a nadie.
    con_rubrica = await R.encendida(org_id, db)
    filas = [
        T._semana_dict(s)
        for s in (
            await db.execute(select(TareaSemana).where(TareaSemana.org_id == org_id, TareaSemana.enunciado != "").order_by(TareaSemana.fecha.desc()).limit(40))  # type: ignore[attr-defined]
        ).scalars().all()
        if con_rubrica or not R.es_de_rubrica(s)
    ]
    filas = [s for s in filas if s["tiene_tarea"] and s["limite"] and s["limite"] < hoy]
    entregas = {(e.tarea_id, e.user_id): e for e in await T._entregas([s["id"] for s in filas], db, ids)} if filas else {}
    out: dict[int, list[dict]] = {}
    for u in {T.uuid_curso(s["course_uuid"]) for s in filas}:
        curso = await T.curso_de(u, db)
        if curso is None:
            continue
        gente = await T.alumnos_del_curso(org_id, curso, db)
        for s in [x for x in filas if T.uuid_curso(x["course_uuid"]) == u]:
            for a in gente:
                if dia_nl(a["entro"]) <= s["fecha"]:
                    e = entregas.get((s["id"], a["user_id"]))
                    out.setdefault(a["user_id"], []).append({"tema": s["tema"], "limite": s["limite"], "estado": T.estado_entrega(True, T._entrega_dict(e))})
    for lista in out.values():
        lista.sort(key=lambda x: x["limite"], reverse=True)
    return out


async def _pagos(db: AsyncSession) -> dict[str, dict]:
    """{correo: {desde, enlace}} de quien debe un plazo. Solo administradores."""
    from src.db.plan_pagos import PlanPagos
    from src.services.payments import pausa as PA
    from src.services.payments.plazos import resumen

    out: dict[str, dict] = {}
    try:
        async with db.begin_nested():
            planes = list((await db.execute(select(PlanPagos).where(PlanPagos.estado.in_(["fallido", "cancelado", "activo"])))).scalars().all())  # type: ignore[attr-defined]
    except Exception:  # noqa: BLE001 — un extra: sin él, la lista sale igual
        return out
    for p in planes:
        r = resumen(p)
        imp = PA.leer_impago(p.impago)
        if r["cerrado"] or r["en_camino"] or not (imp["desde"] or r["cortado"] or p.estado == "fallido"):
            continue
        abiertos = [c for c in r["cobros"] if c.get("estado") != "pagada" and c.get("url")]
        out[(p.email or "").strip().lower()] = {
            "desde": (imp["desde"] or "")[:10],
            "enlace": (abiertos[0]["url"] if abiertos else "") or imp.get("url") or "",
        }
    return out


async def _contactos(org_id: int, ids: list[int], db: AsyncSession) -> list[dict]:
    from src.db.recordatorios import StudentReminder
    from src.services.panel.tandas import dia_nl

    if not ids:
        return []
    desde = (datetime.now(timezone.utc) - timedelta(days=120)).isoformat()
    out = [
        {
            "id": c.id, "user_id": int(c.user_id), "motivo": c.motivo, "canal": c.canal, "resultado": c.resultado,
            "nota": c.nota or "", "volver_el": c.volver_el or "", "por": c.por, "por_id": int(c.por_id or 0), "at": c.at, "dia": c.dia,
        }
        for c in (
            await db.execute(
                select(SeguimientoContacto).where(
                    SeguimientoContacto.org_id == org_id, SeguimientoContacto.user_id.in_(ids), SeguimientoContacto.at >= desde  # type: ignore[attr-defined]
                )
            )
        ).scalars().all()
    ]
    # Los que se apuntaron antes desde Progreso, y los recordatorios a mano.
    for r in (
        await db.execute(select(StudentReminder).where(StudentReminder.user_id.in_(ids), StudentReminder.sent_at >= desde))  # type: ignore[attr-defined]
    ).scalars().all():
        if r.tipo in ("resumen", "resumen-baja"):
            continue
        out.append(
            {
                "id": None, "user_id": int(r.user_id), "motivo": "sin-avanzar" if r.tipo == "whatsapp" else "sin-entrar",
                "canal": "whatsapp" if r.tipo == "whatsapp" else "correo", "resultado": "enviado", "nota": "", "volver_el": "",
                "por": r.sent_by, "por_id": 0, "at": r.sent_at, "dia": dia_nl(r.sent_at),
            }
        )
    out.sort(key=lambda c: c["at"])
    return out


def modulo_superado(clases: list[dict], hechas: dict[int, str], hoy: date) -> str:
    """El módulo que ha llegado al 80 % en los últimos `MODULO_DIAS` días. Pura."""
    from src.services.courses.avance_modulos import necesarias

    por_modulo: dict[str, list[int]] = {}
    for c in clases:
        if "werkboek" not in (c.get("clase") or "").lower():
            por_modulo.setdefault(c["modulo"], []).append(c["id"])
    mejor = ("", "")
    for modulo, ids in por_modulo.items():
        if len(ids) < MINIMO_MODULO:
            continue
        fechas = sorted(str(hechas[i])[:10] for i in ids if hechas.get(i))
        n = necesarias(len(ids))
        if len(fechas) >= n and (dias_desde(fechas[n - 1], hoy) or 0) <= MODULO_DIAS and fechas[n - 1] >= mejor[0]:
            mejor = (fechas[n - 1], modulo)
    return nombre_modulo(mejor[1])


def nombre_modulo(texto: str) -> str:
    """«MODULE 2 - Familie & vrienden» → «el módulo 2 (Familie & vrienden)»."""
    import re

    m = re.match(r"\s*m[oó]dul[eo]?\s*(\d+)\s*[-–:·]?\s*(.*)$", texto or "", re.I)
    if not m:
        return f"«{texto}»" if texto else ""
    return f"el módulo {int(m.group(1))}" + (f" ({m.group(2).strip()})" if m.group(2).strip() else "")


async def leer(org_id: int, db: AsyncSession, admin: bool, yo: str = "", solo: Optional[int] = None, semanas_n: int = SEMANAS) -> dict:
    """Todos los alumnos con su recomendación y su contexto. `solo`: uno.
    `semanas_n`: cuántas semanas (Seguimiento enseña seis, `pasos.py`)."""
    from src.services.equipo.pasos import como_va
    from src.db.student_progress import StudentVisitDay
    from src.db.trail_steps import TrailStep
    from src.services.equipo import seguimiento_alumnos as SA
    from src.services.panel.alumnos import _iso, listar_alumnos
    from src.services.panel.avance import _curso_formacion, clases_en_orden
    from src.services.panel.camino import semana_del_camino
    from src.services.panel.tandas import dia_nl, hoy_nl
    from src.services.tareas import tareas as T

    hoy_txt = hoy_nl()
    hoy = date.fromisoformat(hoy_txt)
    este_lunes = lunes_de(hoy)
    lunes = [este_lunes - timedelta(weeks=i) for i in range(semanas_n)]
    desde = lunes[-1].isoformat()

    filas = (await listar_alumnos(org_id, db, solo=solo))["alumnos"]
    ids = [a["user_id"] for a in filas]
    if not ids:
        return {"hoy": hoy_txt, "alumnos": [], "resultados": {"escritos": 0, "volvieron": 0}}
    fichas = {a["user_id"]: a for a in await SA._alumnos(org_id, db)}

    visitas: dict[int, list[str]] = {}
    for uid, dia in (await db.execute(select(StudentVisitDay.user_id, StudentVisitDay.day).where(StudentVisitDay.user_id.in_(ids)))).all():  # type: ignore[attr-defined]
        visitas.setdefault(int(uid), []).append(str(dia)[:10])

    curso = await _curso_formacion(db)
    clases = await clases_en_orden(db, curso.id) if curso and curso.id else []
    por_id = {c["id"]: c for c in clases}
    hechas: dict[int, dict[int, str]] = {}
    if curso and curso.id:
        for uid, aid, fecha in (
            await db.execute(
                select(TrailStep.user_id, TrailStep.activity_id, TrailStep.creation_date).where(
                    TrailStep.course_id == curso.id, TrailStep.complete == True, TrailStep.user_id.in_(ids)  # type: ignore[attr-defined]  # noqa: E712
                )
            )
        ).all():
            suyas = hechas.setdefault(int(uid), {})
            f = dia_nl(_iso(fecha)) or str(fecha or "")[:10]
            if int(aid) not in suyas or f < suyas[int(aid)]:
                suyas[int(aid)] = f

    from src.services.panel.cierre import de_todos as _cierres

    cierres = {u: c.decision for u, c in (await _cierres(db)).items()}
    directos = await _directos(org_id, desde, hoy_txt, db)
    tareas = await _tareas(org_id, ids, hoy_txt, db)
    hitos = {c["user_id"]: c["hito"] for c in (await T.checkins(org_id, db))["toca"]}
    pagos = await _pagos(db) if admin else {}
    contactos = await _contactos(org_id, ids, db)
    notas = (await SA.para_ver(org_id, db, semanas=8))["notas"]

    alumnos = []
    for a in filas:
        uid = a["user_id"]
        ficha = fichas.get(uid) or {}
        suyas, sus_visitas = hechas.get(uid, {}), visitas.get(uid, [])
        camino = semana_del_camino(dia_nl(a["alta"]) or a["alta"], hoy_txt, pausa=a.get("pausa"))
        en_directo, sus_tareas = directos.get(uid, []), tareas.get(uid, [])
        suyos = [c for c in contactos if c["user_id"] == uid and (admin or c["motivo"] != "pago")]
        sus_notas = sorted(notas.get(str(uid), []), key=lambda n: n["semana"], reverse=True)
        # La marca «necesita atención» de la dirección vale dos semanas, y se
        # apaga en cuanto alguien contacta con él después de escribirla.
        marca = next((n for n in sus_notas if not n["tipo"] and n["estado"] == "atencion" and n["semana"] >= (este_lunes - timedelta(weeks=1)).isoformat()), None)
        atendida = bool(marca) and any(c["at"] > str(marca["cambiado_at"] or "") for c in suyos)
        seguidas = 0
        for t in sus_tareas:
            if t["estado"] != "pendiente":
                break
            seguidas += 1
        hace14 = (hoy - timedelta(days=SIN_CLASES)).isoformat()
        recientes = [d for d in en_directo if d["dia"] > hace14 and d["fue"] is not None]
        pago = pagos.get(a["email"]) or {}
        donde = a.get("donde") or a.get("siguiente") or {}
        semanas = []
        for ini in lunes:
            fin = ini + timedelta(days=6)
            dentro = lambda d: ini.isoformat() <= d <= fin.isoformat()  # noqa: E731
            de_clase = [d for d in en_directo if dentro(d["dia"])]
            sabidas = [d for d in de_clase if d["fue"] is not None]
            terminadas = sorted((f, i) for i, f in suyas.items() if dentro(f))
            w = {
                "lunes": ini.isoformat(),
                # Terminar algo o venir a una clase también es haber entrado.
                "dias": len({v for v in [*sus_visitas, *suyas.values(), *(d["dia"] for d in en_directo if d["fue"])] if dentro(v)}),
                "hechas": len(terminadas),
                "lecciones": [f"{por_id[i]['modulo'].split(' - ')[0].title()} · {por_id[i]['clase']}" for _, i in terminadas if i in por_id][-8:],
                "directo": {"posibles": len(sabidas), "fue": sum(1 for d in sabidas if d["fue"])},
                "clases": de_clase,
                "tareas": [t for t in sus_tareas if dentro(t["limite"])],
                "antes_de_entrar": (a["alta"] or "") > fin.isoformat(),
            }
            w["frase"] = frase_semana(w)
            semanas.append(w)
        s = {
            "nombre": a["nombre"],
            "alta": a["alta"],
            "ultima_entrada": a["ultima_entrada"],
            "pausa": (a.get("pausa") or {}).get("estado") or "",
            "camino": camino["estado"],
            # Quien la dirección ha decidido que termina aquí ya no se persigue.
            "cierre": cierres.get(uid, ""),
            "semana": camino["semana"],
            "termina": camino["termina"],
            "hito": hitos.get(uid),
            "dias_sin_avanzar": (a.get("sin_avanzar") or {}).get("dias"),
            "terminada": bool(a["total"]) and a["hechas"] >= a["total"],
            "directo_14d": {"posibles": len(recientes), "fue": sum(1 for d in recientes if d["fue"])},
            "tareas_seguidas_sin": seguidas,
            "modulo_nuevo": modulo_superado(clases, suyas, hoy),
            "atencion": bool(marca) and not atendida,
            "debe_pago": bool(pago),
            "debe_desde": pago.get("desde") or "",
            "enlace": pago.get("enlace") or "",
            "seguir": f"{str(donde.get('modulo') or '').split(' - ')[-1].strip()}, {donde['clase']}".strip(", ") if donde.get("clase") else "",
            "contactos": suyos,
        }
        r = recomendar(s, hoy)
        if not admin and r["estado"] == "hoy" and r["para"] == "direccion":
            # Al monitor se le dice que ya lo lleva la dirección, sin nada que hacer.
            r = {"estado": "direccion", "motivo": r["motivo"], "por_que": r["por_que"]}
        if r.get("mensaje_id"):
            r["mensaje"] = rellenar(r["mensaje_id"], s, yo, admin)
        alumnos.append(
            {
                "user_id": uid,
                "nombre": a["nombre"],
                "avatar": ficha.get("avatar") or "",
                "grupos": ficha.get("grupos") or [],
                "telefono": ficha.get("telefono") or a.get("telefono") or "",
                "alta": a["alta"],
                "ultima_entrada": a["ultima_entrada"],
                "semana": camino["semana"],
                "camino": camino["estado"],
                "pct": a["pct"],
                "modulo": nombre_modulo(str(donde.get("modulo") or "")).removeprefix("el ").split(" (")[0].capitalize(),
                "como_va": como_va(s, [n for n in sus_notas if n["semana"] == este_lunes.isoformat()], hoy),
                "seguir": s["seguir"],
                "objetivo": (a.get("plan") or {}).get("objetivo") or "",
                "objetivo_texto": (a.get("plan") or {}).get("texto") or "",
                "problema": ((a.get("plan") or {}).get("conocerte") or {}).get("problema") or "",
                "recomendacion": r,
                "semanas": semanas,
                "tareas_sin": seguidas,
                "contactos": list(reversed(suyos))[:12],
                "notas": sus_notas[: 3 if semanas_n == SEMANAS else 16],
            }
        )
    prioridad = {"alta": 0, "media": 1, "buena": 2}
    alumnos.sort(
        key=lambda x: (
            0 if x["recomendacion"]["estado"] == "hoy" else 1,
            prioridad.get(x["recomendacion"].get("urgencia", ""), 9),
            ORDEN.index(x["recomendacion"]["motivo"]) if x["recomendacion"].get("motivo") in ORDEN else 99,
            x["nombre"].lower(),
        )
    )
    return {"hoy": hoy_txt, "alumnos": alumnos, "resultados": volvieron(contactos, visitas, hoy)}


# ── El aviso de cada mañana ────────────────────────────────────────────────

CLAVE = "seguimiento_diario"  # org_config: {activo: bool}. Apagado de serie.
_CACHE_SEG = 900
_cache: dict[tuple[int, bool], tuple[float, list[str]]] = {}


async def _config(org_id: int, db: AsyncSession):
    from src.db.organization_config import OrganizationConfig

    return (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))).scalars().first()


async def aviso_encendido(org_id: int, db: AsyncSession) -> bool:
    fila = await _config(org_id, db)
    v = (fila.config or {}).get(CLAVE) if fila and isinstance(fila.config, dict) else None
    return bool(isinstance(v, dict) and v.get("activo"))


async def encender_aviso(org_id: int, activo: bool, db: AsyncSession) -> bool:
    from sqlalchemy.orm.attributes import flag_modified

    fila = await _config(org_id, db)
    if fila is None:
        raise ParaHoyError("No existe la configuración de la escuela", 404)
    fila.config = {**(fila.config or {}), CLAVE: {"activo": bool(activo)}}
    flag_modified(fila, "config")
    db.add(fila)
    await db.commit()
    return bool(activo)


def frase_del_dia(nombres: list[str]) -> str:
    """«Ana, Luis y 3 más». Pura."""
    pila = [n.split()[0] for n in nombres if n.strip()]
    if len(pila) <= 3:
        return " y ".join([", ".join(pila[:-1]), pila[-1]]) if len(pila) > 1 else "".join(pila)
    return f"{pila[0]}, {pila[1]} y {len(pila) - 2} más"


async def a_quien_hoy(org_id: int, admin: bool, db: AsyncSession, fresco: bool = False) -> list[str]:
    """Los nombres de quien le toca hoy a esta persona. Se guarda 15 min: la
    campana pregunta cada minuto. El administrador cuenta solo lo suyo
    (`para` = dirección); lo demás es del monitor."""
    import time

    clave = (org_id, admin)
    guardado = _cache.get(clave)
    if guardado and not fresco and time.time() - guardado[0] < _CACHE_SEG:
        return guardado[1]
    datos = await leer(org_id, db, admin)
    nombres = [
        a["nombre"]
        for a in datos["alumnos"]
        if a["recomendacion"]["estado"] == "hoy" and (not admin or a["recomendacion"]["para"] == "direccion")
    ]
    _cache[clave] = (time.time(), nombres)
    return nombres


async def _monitores(org_id: int, db: AsyncSession) -> set[int]:
    from src.db.usergroup_user import UserGroupUser
    from src.db.usergroups import UserGroup
    from src.services.equipo.monitores import es_grupo_monitores, es_monitor

    ids: set[int] = set()
    for uid, nombre in (
        await db.execute(select(UserGroupUser.user_id, UserGroup.name).join(UserGroup, UserGroup.id == UserGroupUser.usergroup_id).where(UserGroup.org_id == org_id))
    ).all():
        if es_grupo_monitores(nombre) and await es_monitor(int(uid), org_id, db):
            ids.add(int(uid))
    return ids


async def avisar_por_la_manana(org_id: int, db: AsyncSession, ahora: datetime) -> int:
    """De lunes a viernes, de 9:00 a 12:00 (hora NL), una vez: a cada monitor y
    administrador con alguien a quien escribir hoy. Desde `avisos_movil.vuelta`."""
    from src.services.avisos_movil import avisos_movil as AM
    from src.services.panel.tandas import ZONA

    aqui = ahora.astimezone(ZONA)
    if aqui.weekday() > 4 or not 9 <= aqui.hour < 12 or not await aviso_encendido(org_id, db):
        return 0
    admins = await AM.ids_admins(org_id, db)
    n = 0
    for uid in admins | await _monitores(org_id, db):
        clave = f"para-hoy:{aqui.date().isoformat()}"
        if await AM._ya_avisado(uid, clave, db):
            continue
        nombres = await a_quien_hoy(org_id, uid in admins, db)
        if not nombres:
            continue
        await AM.avisar_usuario(
            uid, "para-hoy", "Hoy te toca escribir a 1 alumno" if len(nombres) == 1 else f"Hoy te toca escribir a {len(nombres)} alumnos",
            frase_del_dia(nombres), ruta(uid in admins), clave, db,
        )
        n += 1
    return n


def ruta(admin: bool) -> str:
    return "/dash/estadisticas?tab=para-hoy" if admin else "/equipo?vista=alumnos"


async def para_la_campana(org_id: int, user_id: int, admin: bool, db: AsyncSession) -> list[dict]:
    """Una línea al día en la campana, con el aviso encendido."""
    from src.services.equipo.monitores import es_monitor
    from src.services.panel.tandas import ZONA

    if not await aviso_encendido(org_id, db) or not (admin or await es_monitor(user_id, org_id, db)):
        return []
    aqui = datetime.now(ZONA)
    if aqui.weekday() > 4 or aqui.hour < 9:
        return []
    nombres = await a_quien_hoy(org_id, admin, db)
    if not nombres:
        return []
    dia = aqui.date().isoformat()
    return [
        {
            "id": f"para-hoy:{dia}",
            "kind": "para-hoy",
            "title": "Hoy te toca escribir a 1 alumno" if len(nombres) == 1 else f"Hoy te toca escribir a {len(nombres)} alumnos",
            "excerpt": frase_del_dia(nombres),
            "url": ruta(admin),
            "date": aqui.replace(hour=9, minute=0, second=0, microsecond=0).astimezone(timezone.utc).isoformat(),
        }
    ]


# ── Apuntar qué pasó ───────────────────────────────────────────────────────


class ParaHoyError(Exception):
    def __init__(self, mensaje: str, status: int = 400):
        super().__init__(mensaje)
        self.mensaje, self.status = mensaje, status


async def apuntar(org_id: int, user_id: int, datos: dict, por: str, por_id: int, admin: bool, db: AsyncSession) -> dict:
    """Queda apuntado el contacto. Una llamada de seguimiento hecha marca
    además el check-in de siempre (`tareas.marcar_checkin`)."""
    from src.db.user_organizations import UserOrganization
    from src.services.panel.tandas import hoy_nl
    from src.services.tareas import tareas as T

    motivo, canal, resultado = (str(datos.get(k) or "") for k in ("motivo", "canal", "resultado"))
    if motivo not in MOTIVOS or canal not in CANALES or resultado not in RESULTADOS:
        raise ParaHoyError("Eso no se puede apuntar")
    if motivo == "pago" and not admin:
        raise ParaHoyError("Los pagos los lleva la dirección", 403)
    volver = str(datos.get("volver_el") or "")[:10]
    if volver and (not _dia(volver) or volver <= hoy_nl()):
        raise ParaHoyError("Elige un día a partir de mañana")
    if resultado == "pospuesto" and not volver:
        raise ParaHoyError("Falta el día en que vuelves a escribirle")
    es_alumno = (
        await db.execute(
            select(UserOrganization.id).where(UserOrganization.org_id == org_id, UserOrganization.user_id == int(user_id), UserOrganization.role_id == 4)
        )
    ).first()
    if not es_alumno:
        raise ParaHoyError("No es un alumno de la escuela", 404)
    fila = SeguimientoContacto(
        org_id=org_id, user_id=int(user_id), motivo=motivo, canal=canal, resultado=resultado,
        nota=str(datos.get("nota") or "").strip()[:2000], volver_el=volver, por=(por or "")[:160], por_id=int(por_id or 0),
        at=datetime.now(timezone.utc).isoformat(), dia=hoy_nl(),
    )
    db.add(fila)
    await db.commit()
    await db.refresh(fila)
    _cache.clear()
    if motivo == "check-in" and resultado == "hablado":
        try:
            await T.marcar_checkin(org_id, int(user_id), int(datos.get("hito") or 0), fila.nota, por, db)
        except T.TareaError:
            pass  # sin hito no hay check-in que marcar: el contacto queda igual
    return {"id": fila.id}


async def borrar(org_id: int, contacto_id: int, por_id: int, admin: bool, db: AsyncSession) -> None:
    """Deshacer: el suyo, o cualquiera si es administrador."""
    fila = (
        await db.execute(select(SeguimientoContacto).where(SeguimientoContacto.id == contacto_id, SeguimientoContacto.org_id == org_id))
    ).scalars().first()
    if fila is None:
        raise ParaHoyError("Ya no está", 404)
    if not admin and int(fila.por_id or 0) != int(por_id):
        raise ParaHoyError("Solo puedes deshacer lo que has apuntado tú", 403)
    await db.delete(fila)
    await db.commit()
    _cache.clear()
