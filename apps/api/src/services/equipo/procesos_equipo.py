"""
Los procesos de ventas y de cobros, en borrador (17/12/2026).

Pedido del usuario: "tú conoces bien qué procesos hay que tener escritos…
me cuesta empezar a escribir yo solo… solo sé cómo lo hacemos hasta ahora".
De los cinco que se recomendaron, tres ya existían (alta de un alumno nuevo,
la clase en directo y el trabajo del monitor). Aquí van los que faltaban,
escritos con lo que la escuela hace hoy:

- Del lead a la llamada agendada (closer / setter).
- La llamada de venta y el cierre (closer).
- Cobros a plazos y pagos que no entran (dirección).

Se crean UNA vez al arrancar (marca `equipo-v1` en org_config
`procesos_auditoria`), en borrador (`visible = "asignados"`, solo los ven los
administradores) y en carpetas. Si ya hay un proceso con el mismo título, ese
no se crea. Lo que es propuesta lo dice el propio texto («Propuesta»).

⚠️ Nombran botones de la escuela por su nombre: si se cambia uno, cambiar el
texto también aquí (y en el proceso ya creado, desde Procesos).
"""

from __future__ import annotations

import json
import logging
from datetime import datetime, timezone

from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.services.equipo.procesos_auditoria import AUTOR, CLAVE

logger = logging.getLogger(__name__)

MARCA = "equipo-v1"

#: La letra de «La llamada de venta y el cierre» que se ha publicado antes (tal cual y
#: pasada por el editor): si el proceso guardado es una de estas, nadie lo ha retocado
#: y le llega solo el texto de ahora. ⚠️ Al cambiarlo, añadir aquí la de antes.
HUELLAS_LLAMADA = {
    "0a0888704ea08683", "0aa4e86013616e3c", "0faaedd3da16788e", "15f48259fbc8266e", "1a7bd01b22492855", "2370017d3a31034d",
    "28e85ad497162482", "44fe99304e870b47", "6383a2d38a615f22", "6a149187e91923b7", "75626350b3de7570", "76dc71912ccf5ba6",
    "83fcba58f304b5c0", "85ddb9aed500b19f", "890d9c7ed9077d2b", "924a35fea13e69ce", "93e464574cfc1748", "a2fcbb0b088427b2",
    "b222657ef78fad42", "b855c1671618d2db", "c84c07ca3147618e", "e97214b1f6bd8f93", "f264f89150244b44", "f516fbabf902b860",
    "f9ac967e460c874f", "fe517d646084b483", "1237c80c2edb5f23", "d29f461203a89146", "4f11f000a95576c9", "e05d1dcd199841bd",
}

#: Lo mismo, de «Alta de un alumno nuevo» (`procesos_auditoria_textos.py`).
HUELLAS_ALTA = {
    "6c85d4dbc49bd49c", "7762a957ac7424dd",
}

#: Lo mismo, de «Cobros a plazos y pagos que no entran».
HUELLAS_COBROS = {
    "48d83f669b0c57aa", "751b22fc6472c680",
}

LEAD_A_LLAMADA = """## En corto
- **Quién**: el closer que hace de setter (hoy, quien recibe las llamadas de la web). Dirección mira el tablero cada día.
- **Cuándo**: cada día laborable, dos veces: por la mañana y a media tarde.
- **Dónde**: Panel → Ventas → Matrículas → **Leads**, y Panel → Ventas → **Llamadas**.
- **Para qué**: que cada persona que deja sus datos hable con nosotros pronto y llegue a la llamada sabiendo a qué viene.

## Paso a paso

### 1. Abre el tablero de Leads
Panel → Ventas → Matrículas → Leads. Las columnas son: **Nuevo** (entró hace menos de 48 horas), **Por llamar**, **No contesta**, **Contactado** y **Descartado**.
Arriba, «Mías» enseña solo las tuyas. Si una no tiene closer, pulsa «+ Asignarme».

### 2. Empieza siempre por Nuevo
- Primero las rojas («Caliente · llamar ya»). Dentro de cada color, la que entró más tarde.
- **Propuesta**: llamar a cada Nuevo el mismo día, y si se puede en la primera hora. Cuanto antes se llama, más contesta.

### 3. Antes de llamar, abre su ficha (1 minuto)
Toca la tarjeta. Mira:
- **De dónde viene** (Ads u Orgánico, y qué anuncio o qué página).
- **Proceso de admisión**: hasta dónde llegó y sus respuestas (para qué lo quiere, cuánto tiempo tiene, si puede invertir).
- **Si ha visto el precio**.
- Las notas que haya del equipo.
Con eso ya sabes de qué hablarle sin preguntarle lo que ya nos contó.

### 4. Llama
- **Si contesta**: preséntate, pregúntale qué le llevó a escribirnos y ofrécele la llamada de admisión (media hora, sin compromiso). Muévela a **Contactado** y escribe una nota corta.
- **Si no contesta**: muévela a **No contesta** y mándale un WhatsApp corto: «Hola Ana, soy [tu nombre] de Holandés Nawar. Te he llamado por tu solicitud de la formación. ¿Cuándo te va bien que hablemos?». Sigue en tu lista de Llamadas para volver a probar.

### 5. Agenda la llamada en ese momento
En su ficha, **«Agendar llamada»**: elige el día y una de las horas libres. Calendly le manda la invitación con el enlace y la tarjeta pasa sola a **Agendado**.
Si prefiere reservar ella, mándale el enlace de la web por WhatsApp: cuando reserve, la tarjeta se mueve sola.

### 6. Los tres WhatsApp antes de la llamada
Panel → Ventas → Llamadas → **Recordatorios por WhatsApp**. Cada llamada lleva tres mensajes, en este orden:
1. **Presentarte** (en cuanto reserva).
2. **El método en PDF** (una hora después, y no antes del día anterior).
3. **El enlace de la llamada** (unas horas antes).
Pulsa el que toca, envíalo desde WhatsApp y, al volver, contesta **«Sí, enviado»**. Solo así queda apuntado.

### 7. Confirma que viene
Cuando te diga que sí, en la cita pulsa **«Marcar como confirmada»**. La lista «Recordatorios por WhatsApp» enseña las de hoy y mañana que aún no están confirmadas: a esas, una llamada corta.

## Si pasa esto
- **Habló contigo y luego ya no contesta**: déjala en **Contactado** y apunta los seguimientos en su ficha (seguimiento 1, 2 y 3: cada uno, una llamada y un mensaje, con unos días entre ellos). Después del tercero sin respuesta, **Descartar**.
- **No es para nosotros** (no vive aquí ni piensa venir, no puede invertir y no quiere buscar la forma, solo curiosidad): **Descartado**, con una nota de por qué.
- **El teléfono está mal escrito**: en su ficha, **«Editar»** y corrígelo. Lo que dejó la persona no se borra.
- **Pide otra hora**: en la cita, **«Cambiar hora»**. La escuela cancela la vieja y le llega la nueva.
- **La llamada sale en «Por asignar»** (en Ventas): quien reparte pulsa «Para mí» o el nombre del otro closer.

## Está bien hecho cuando
- Ningún Nuevo pasa de un día sin que nadie le haya llamado.
- Cada tarjeta que se mueve tiene su nota.
- Cada llamada agendada tiene sus tres WhatsApp enviados y está confirmada el día antes.
"""

LLAMADA_Y_CIERRE = """## En corto
- **Quién**: el closer que lleva la llamada.
- **Cuándo**: en cada llamada de admisión, y el seguimiento de los días siguientes.
- **Cuánto tarda**: 15 minutos para prepararla, la llamada (30 a 45 minutos) y 5 minutos para apuntarla.
- **Dónde**: Panel → Ventas → **Llamadas** (la agenda) y la ficha de la persona.

## Paso a paso

### 1. Prepárala (15 minutos antes)
- Llamadas → toca la cita → **Detalle de la llamada**. Lee la **Cualificación** (sus respuestas), de dónde viene y las notas.
- Comprueba que está **confirmada** y que le llegó el WhatsApp con el enlace. Si no, mándaselo ahora.
- Pídele que **se conecte desde el ordenador** y que tenga el móvil a mano. Si luego paga, ve mejor la página en grande y en el móvil confirma con su banco.
- Ten a mano el **Guion** y el **Enfoque** (Panel → Ventas → Material): ahí están la oferta y las respuestas a las dudas de siempre.

### 2. Entra a la hora
- Entra 2 minutos antes con el botón de la cita (Google Meet o Zoom).
- **Si a los 5 minutos no ha entrado**: un WhatsApp (desde su ficha, «WhatsApp» → «El enlace para entrar»). Espera 10 minutos en total.

### 3. La llamada
Sigue el guion. En corto:
1. **Su situación**: qué hace aquí, para qué necesita el neerlandés, qué ha probado antes.
2. **Lo que le frena**: qué le pasa hoy por no hablarlo (el médico, el trabajo, depender de otros).
3. **La formación**: cómo es una semana (lecciones, ejercicios, clases en directo, consultas) y cómo le resuelve lo que te ha contado. Cuéntale que tendrá **tres tutorías privadas**: al empezar, a mitad y al final.
4. **Si encaja**: es una llamada de admisión de verdad. Pregúntale qué días y a qué hora va a estudiar. Si no puede sacar 20 o 30 minutos al día, díselo con sinceridad: es mejor que empiece más adelante.
5. **El precio**: **797 €, IVA incluido**. Lo dices y te callas.
6. **La decisión**: pregúntale si quiere empezar.
No ofrezcas descuentos ni condiciones que dirección no haya dado.

> **Si te pide ver más casos de alumnos**: enséñale los que hay y dile la verdad, que la escuela es joven y por eso cada alumno tiene tanto seguimiento. No hables de casos que no tenemos ni digas que los hay pero no quieren salir. Tampoco digas que la formación está certificada hasta que dirección te avise.

### 4. Si dice que sí: abre «Cómo cobrar»
Que pague en la llamada, contigo al lado. **Aquí termina este proceso y empieza «Cómo cobrar»**: qué forma de pago ofrecer y en qué orden, qué ve en su móvil y qué hacer si no se lo aprueban. Está en este mismo cuaderno. Cuando haya pagado, o si hoy no puede, vuelve aquí.

### 5. Antes de colgar, si ha pagado
1. **Que entre contigo**: abre el correo, crea su contraseña y ve la escuela por dentro.
2. **Qué espera ella de nosotros y nosotros de ella**: «Nosotros te acompañamos cada semana. Lo que te pedimos es que le dediques 20 o 30 minutos al día y que vengas a las clases en directo».
3. **Si paga a plazos con nosotros** (400 € hoy y el resto en 3 meses): repite cuánto y qué día se le cobra cada mes. Se cobra solo, no tiene que volver a poner la tarjeta.
4. **La reunión de bienvenida**: «Lo siguiente es tu reunión de bienvenida con Miguel, el monitor de la formación. Te enseña la escuela y te explica cómo funciona todo. Nos ponemos en contacto contigo para planearla, así que estate pendiente del WhatsApp». Pregúntale ya qué días y a qué horas le va bien.
5. **Que empiece hoy**: que haga la primera lección antes de acostarse.

> **Al colgar, avisa a Miguel.** Es cosa tuya y se hace el mismo día: nombre, teléfono, para qué quiere el neerlandés y qué días le van bien. El mensaje, listo para copiar, está en «Cómo cobrar», en el paso 6.

### 6. Apunta qué pasó (el mismo día, sin falta)
En la cita, **«Rellenar resultado»** (el «¿Qué pasó?»):
- **Pagó**: no hace falta mover nada, pasa sola a Ganada.
- **Va a pagar** o **Lo piensa**: va a **Seguimiento**. Pon fecha de **volver a llamar**.
- **No encaja**: va a **Perdida**. Di por qué en la nota.
- **No vino**: va a **No show**. Te pregunta si quieres agendar otra: si sí, hazlo ahí mismo.
Escribe una nota corta: qué le frena, qué ha quedado en hacer y cuándo. Los botones rápidos «Va a pagar» y «Lo piensa» ayudan.

### 7. Deja la grabación y tu nota en Grabaciones
Panel → Ventas → **Grabaciones**:
- Las llamadas de Zoom aparecen solas con su enlace. Las de Google Meet: pega el enlace de la grabación.
- Pulsa **«Dejar una nota»** y contesta las preguntas (qué objeciones salieron, por qué no se cerró, qué harías distinto). Sirve para que el equipo aprenda de cada llamada.

### 8. El seguimiento de los días siguientes
- En Ventas, mira cada día **Seguimiento** y llama en la fecha que pusiste. Los mensajes ya escritos están en su ficha, en «WhatsApp».
- A quien ya dijo que sí y está en **Por pagar**, síguelo como dice «Cómo cobrar», en «Si no paga en la llamada».
- **Propuesta**: a quien dijo «lo pienso», como mucho tres contactos en una semana. Después, Perdida con su nota.

## Si pasa esto
- **Un alumno tuyo quiere dejarlo o no paga**: dirección te puede pedir que le llames, porque fuiste tú quien habló con él. Está en «Cobros a plazos y pagos que no entran».
- **Pagó y dice que no le ha llegado nada**: avisa a dirección (proceso «Alta de un alumno nuevo»).
- **Quiere hablarlo con su pareja**: propón una segunda llamada corta con los dos y agéndala antes de colgar.
- **Te pide algo que no está en la oferta**: no lo prometas en la llamada. Dile que lo consultas y contéstale el mismo día.
- **Tienes dos llamadas a la misma hora**: la cita lo marca en rojo. Avisa a dirección para pasársela al otro closer.

## La comisión
La marca dirección en Panel → Dinero → Clientes, venta a venta. Si la persona la seteaste tú, díselo: lleva otro porcentaje.

## Está bien hecho cuando
- Miguel sabe el mismo día de cada persona que ha pagado, y esa persona espera su mensaje.
- Cada llamada pasada tiene su «¿Qué pasó?» y su nota el mismo día.
- Cada persona en Seguimiento o Por pagar tiene fecha de volver a llamar.
- Cada llamada tiene su grabación en Grabaciones.
- Quien ha pagado ha entrado en la escuela antes de colgar y sabe que Miguel le va a escribir.
"""

COBROS = """## En corto
- **Quién**: dirección.
- **Cuándo**: cada lunes (15 minutos) y cada vez que llega un correo de «cobro fallido».
- **Dónde**: Panel → Dinero → **Pagos a plazos**.
- **Para qué**: que nadie se quede debiendo sin que lo sepamos, y tratar a todos igual.

## Cómo funciona solo
- Quien paga a plazos paga el primero al matricularse. Los siguientes los cobra **Stripe solo**, cada mes, con su factura.
- Si un cobro no entra, la escuela se entera esa misma mañana y le manda los correos (abajo). A dirección le llega un correo.
- Con iDEAL o Bancontact, los cobros de después van por domiciliación y tardan unos días: sale como **«Cobro en camino»**. Eso no es un fallo: espera.

## Paso a paso

### 1. Mira la lista «Deben un pago»
Panel → Dinero → Pagos a plazos. Arriba están los que deben algo. Cada uno lleva el bloque **«Qué hacer»** con tres pasos.

### 2. Pásale el enlace para pagar
- **«Copiar enlace para pagar»** o **«Mandárselo por WhatsApp»**: es la página de Stripe de ESA cuota.
- **Propuesta**: un WhatsApp personal el primer o segundo día, antes de los correos duros. La mayoría es una tarjeta caducada o sin saldo.

### 3. Los correos (salen solos)
- **El día del fallo**: «No hemos podido cobrar tu pago», con el botón para pagar.
- **A los 3 días**: un recordatorio.
- **A los 7 días**: el **último aviso**. Le da **14 días** para pagar, le dice que se cerrará el acceso y que la factura pasará a una empresa de cobros con los gastos que marca la ley (15 % de la deuda, mínimo 40 €, la cifra exacta va en el correo) más los intereses legales.
En el paso 2 de cada plan ves qué correos le han llegado, el día y si llegaron. Para mandar uno a mano: **«Mandar un correo»** (primero «Mandármelo a mí para verlo»).

### 4. Cuando te diga que ya ha pagado
- **«Comprobar con Stripe»**: si pagó, el plan se pone al día solo.
- **Si pagó por transferencia o Tikkie**: **«Ya ha pagado por otro sitio»**. Apunta la cuota como pagada y Stripe no se la vuelve a cobrar.

### 5. Si Stripe dejó de cobrar el plan
Pasa cuando fallan todos los reintentos: el plan sale en rojo («Stripe lo cortó») y los pagos que faltan ya no se cobran solos.
- **«Cobrar lo que falta»**: «Solo el pago N» o «Todo de una vez». Crea un enlace para pagar y se lo mandas tú.

### 6. Si ha devuelto el cobro en su banco
Un cobro por domiciliación se puede devolver desde la app del banco durante 8 semanas, sin dar motivos. Cuando pasa, Stripe cobra un gasto a la escuela y puede cortar el plan: los siguientes ya no se cobran solos.
1. **No lo discutas por chat.** Por escrito solo hay quejas. Propónle una videollamada de 15 minutos, mejor con el closer que le vendió.
2. En la llamada, por este orden: qué ha pasado, cómo va con las clases, qué necesita para seguir y, al final, el pago.
3. Si sigue: **«Cobrar lo que falta»** y que pague el pago devuelto en la llamada. Los que vengan después, también con enlace: no se vuelve a poner el cobro automático.
4. Si no contesta en una semana, sigue el camino de siempre: los correos y, después, el paso 7.
5. Apúntalo en su ficha: qué dijo y en qué habéis quedado.

### 7. Si pasan los 14 días del último aviso sin pagar
1. En su ficha (Progreso → su nombre) → Acceso → **«Parar acceso»**. Pon el motivo y elige si avisarle por correo. Deja de ver la formación y las clases. La comunidad y los mensajes siguen abiertos.
2. Decide si pasarlo a una empresa de cobros (incassobureau). La escuela no lo hace sola: dales la factura y los correos enviados (están en el plan).
3. Si paga después: **«Volver a abrir el acceso»**.

## Si pasa esto
- **Pide más tiempo y se lo das**: apúntalo en su ficha y marca **«No pausar a esta persona»** en el plan. Así no le llegan los recordatorios del día 3 ni el último aviso hasta que lo quites.
- **Se va y le devolvemos el dinero**: la devolución se hace en Stripe (proceso «Devoluciones, desistimiento y garantía»). Después, en el plan, **«Cerrar el plan»** (motivo y «También en Stripe») y, en su ficha, **«Parar acceso»**. Un plan cerrado no vuelve a salir en «Deben un pago» ni recibe correos.
- **Le salen dos enlaces para el mismo pago**: la escuela anula sola la factura repetida. Pásale solo el que sale en «Qué hacer».
- **Quiere pausar la formación**: se puede, pero los plazos se siguen cobrando igual. **Díselo por escrito antes de poner la pausa**: «Te pauso las clases hasta el [día]. Los pagos siguen el mismo día de cada mes, y tu acceso se alarga lo que dure la pausa». Espera a que te conteste que sí y copia su respuesta en la ficha.
- **Se queja de algo que no estaba en lo que compró**: explícale con calma qué incluye y qué es un extra. Si se pone difícil, videollamada, no chat.

## Está bien hecho cuando
- Nadie lleva más de 3 semanas en «Deben un pago» sin una decisión apuntada (pagó, más tiempo, acceso parado o plan cerrado).
- Cada caso tiene una nota en su ficha.
- Nadie tiene la formación en pausa sin haber dicho por escrito que sabe que los pagos siguen.
"""

# (carpeta, título, resumen, texto)
PROCESOS: list[tuple[str, str, str, str]] = [
    (
        "Ventas / Llamadas",
        "Del lead a la llamada agendada",
        "Cada día: a quién llamar primero, qué mirar antes, cómo agendar y los tres WhatsApp antes de la llamada.",
        LEAD_A_LLAMADA,
    ),
    (
        "Ventas / Llamadas",
        "La llamada de venta y el cierre",
        "Prepararla, llevarla y apuntar qué pasó el mismo día. Para cobrar, «Cómo cobrar».",
        LLAMADA_Y_CIERRE,
    ),
    (
        "Administración / Dinero y reclamaciones",
        "Cobros a plazos y pagos que no entran",
        "Qué pasa solo, qué hacemos cuando un plazo no entra y cuándo se para el acceso.",
        COBROS,
    ),
]


async def al_dia(db: AsyncSession, titulo: str, resumen: str, texto: str, huellas: set[str]) -> list[int]:
    """El texto de ahora de un proceso, a quien no lo haya cambiado en el panel. Se
    guarda como lo guarda el editor: así salen las tablas y las citas."""
    from src.db.equipo import EquipoDocumento
    from src.services.equipo.procesos_pagos import a_editor, huella

    nuevo = json.dumps(a_editor(texto, ""), ensure_ascii=False)
    tocadas: list[int] = []
    suyos = select(EquipoDocumento).where(EquipoDocumento.titulo == titulo, EquipoDocumento.creado_por == AUTOR)
    for doc in (await db.execute(suyos)).scalars().all():
        if doc.texto == nuevo or (huella(doc.texto) not in huellas and huella(doc.texto) != huella(texto)):
            continue
        cambia = huella(doc.texto) != huella(nuevo)
        doc.texto, doc.resumen = nuevo, resumen
        if cambia:  # a quien lo tiene asignado le vuelve a tocar leerlo
            doc.cambiado_at = datetime.now(timezone.utc).isoformat()
        db.add(doc)
        await db.commit()
        logger.warning("Proceso «%s»: puesto al día (escuela %s)", titulo, doc.org_id)
        tocadas.append(doc.org_id)
    return tocadas


async def llamada_al_dia(db: AsyncSession) -> list[int]:
    """La llamada de venta, los cobros a plazos y el alta, con lo hablado con el closer y
    la reunión de bienvenida con el monitor (28/12/2026)."""
    from src.services.equipo.procesos_auditoria_textos import PROCESOS as DE_AUDITORIA

    alta = next(p for p in DE_AUDITORIA if p[1] == "Alta de un alumno nuevo")
    tocadas = []
    for (_, titulo, resumen, texto), huellas in (
        (PROCESOS[1], HUELLAS_LLAMADA), (PROCESOS[2], HUELLAS_COBROS), (alta, HUELLAS_ALTA)
    ):
        tocadas += await al_dia(db, titulo, resumen, texto, huellas)
    return sorted(set(tocadas))


#: La reunión de bienvenida (28/12/2026), para los procesos retocados en el panel: a esos
#: no les llega el texto de aquí, así que se añade solo esto al final, una vez.
MARCA_BIENVENIDA = "bienvenida-v1"
_AVISO = """## Al cobrar: avisa a Miguel para la reunión de bienvenida
**Es responsabilidad del closer que ha cobrado**, el mismo día. Miguel es el monitor de la formación y su primer contacto con nosotros después de pagar: le enseña la escuela y le explica cómo funciona todo.
1. **Antes de colgar, díselo a la persona**: «Lo siguiente es tu reunión de bienvenida con Miguel. Nos ponemos en contacto contigo para planearla, así que estate pendiente del WhatsApp».
2. **Pregúntale qué días y a qué horas le va bien.**
3. **Al colgar, escribe a Miguel** con su nombre, su teléfono, para qué quiere el neerlandés y cuándo puede.
"""
BIENVENIDA = {
    "La llamada de venta y el cierre": _AVISO,
    "Cómo cobrar: qué forma de pago usar y qué ve la persona": _AVISO,
    "Alta de un alumno nuevo": """## La reunión de bienvenida con Miguel
La planea **Miguel**, el monitor, y es el primer contacto del alumno con nosotros: le enseña la escuela y le explica cómo funciona todo. El closer le avisa el día del pago. A los 3 o 4 días, mira que ya tienen fecha.
""",
    "Seguimiento de alumnos: el trabajo del monitor": """## La reunión de bienvenida
Eres el primer contacto del alumno después de pagar. El closer te avisa ese día con su nombre, su teléfono y cuándo puede. Escríbele **ese día o al siguiente** y quedad esa misma semana: 30 minutos para conocerle, enseñarle la escuela y explicarle cómo funciona todo.
""",
}


def con_bienvenida(titulo: str, texto: str) -> str | None:
    """El proceso con la bienvenida al final, o None si ya habla de ella. Pura."""
    from src.services.equipo.procesos_pagos import a_editor

    trozo = BIENVENIDA.get((titulo or "").strip())
    if not trozo or "reunión de bienvenida" in (texto or "").lower():
        return None
    try:
        doc = json.loads(texto)
        doc["content"] = [*(doc.get("content") or []), *a_editor(trozo, "")["content"]]
        return json.dumps(doc, ensure_ascii=False)
    except (ValueError, TypeError, AttributeError):
        return (texto or "").rstrip() + "\n\n" + trozo


async def bienvenida_al_dia(db: AsyncSession) -> list[int]:
    """Una vez por escuela, y DESPUÉS de los que se ponen al día solos."""
    from src.db.equipo import EquipoDocumento
    from src.db.organization_config import OrganizationConfig

    tocadas: list[int] = []
    for fila in (await db.execute(select(OrganizationConfig))).scalars().all():
        config = fila.config if isinstance(fila.config, dict) else {}
        marcas = config.get(CLAVE) or []
        if not isinstance(marcas, list) or MARCA_BIENVENIDA in marcas:
            continue
        for d in (await db.execute(select(EquipoDocumento).where(EquipoDocumento.org_id == fila.org_id))).scalars().all():
            if texto := con_bienvenida(d.titulo, d.texto):
                d.texto, d.cambiado_at = texto, datetime.now(timezone.utc).isoformat()
                db.add(d)
                logger.warning("Proceso «%s»: retocado a mano, con la bienvenida al final (escuela %s)", d.titulo, fila.org_id)
        fila.config = {**config, CLAVE: marcas + [MARCA_BIENVENIDA]}
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        tocadas.append(fila.org_id)
    return tocadas


async def crear_si_toca(db: AsyncSession, marca: str = MARCA, procesos: list | None = None, preparar=None) -> list[int]:
    """Crea estos procesos en borrador, una vez por escuela (`marca`).
    `preparar(org_id, texto)`: el texto que se guarda (el de los pagos sube sus fotos)."""
    from src.db.equipo import EquipoDocumento
    from src.db.organization_config import OrganizationConfig

    tocadas: list[int] = []
    for fila in (await db.execute(select(OrganizationConfig))).scalars().all():
        config = fila.config if isinstance(fila.config, dict) else {}
        marcas = config.get(CLAVE) or []
        if not isinstance(marcas, list):
            marcas = []
        if marca in marcas:
            continue
        org_id = fila.org_id
        existentes = (
            await db.execute(select(EquipoDocumento).where(EquipoDocumento.org_id == org_id))
        ).scalars().all()
        titulos = {(d.titulo or "").strip().lower() for d in existentes}
        orden = max([float(d.orden or 0) for d in existentes] + [0.0])
        ahora = datetime.now(timezone.utc).isoformat()
        creados = 0
        for carpeta, titulo, resumen, texto in PROCESOS if procesos is None else procesos:
            if titulo.lower() in titulos:
                continue
            if preparar:
                texto = await preparar(org_id, texto)
            orden += 1
            creados += 1
            db.add(
                EquipoDocumento(
                    org_id=org_id,
                    titulo=titulo,
                    seccion=carpeta,
                    resumen=resumen,
                    texto=texto.strip() + "\n",
                    orden=orden,
                    creado_por=AUTOR,
                    actualizado_por=AUTOR,
                    created_at=ahora,
                    updated_at=ahora,
                    cambiado_at=ahora,
                    asignados="{}",
                    lecturas="{}",
                    visible="asignados",
                )
            )
        fila.config = {**config, CLAVE: marcas + [marca]}
        flag_modified(fila, "config")
        db.add(fila)
        await db.commit()
        logger.warning("Procesos %s: %s creados en borrador (escuela %s)", marca, creados, org_id)
        tocadas.append(org_id)
    return tocadas
