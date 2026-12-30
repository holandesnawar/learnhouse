"""
El proceso «Cómo cobrar: qué forma de pago usar y qué ve la persona» (24/12/2026).

Pedido del usuario: "un proceso para closers con los métodos de pago, cómo son,
cuándo usar cuál, qué ve el user por si hay que ayudarlo en llamada, con
capturas en el doc".

28/12/2026, "el proceso de venta definitivo sobre los pagos": es EL proceso de
cobrar, del «sí» al primer día. Los demás de ventas no repiten las formas de pago:
mandan aquí. Ese mismo día pidió el orden de las formas de pago (in3, Scalapay,
Klarna y, al final, con nosotros con un primer pago más alto) y el precio de 797 €.

Se crea UNA vez al arrancar (marca `pagos-v1`), en borrador, como los demás de
`procesos_equipo.py`. Mientras nadie cambie su TEXTO en el panel, uno nuevo aquí
llega solo (asignarlo o moverlo de carpeta no es cambiarlo: se compara la letra,
`HUELLAS`); en cuanto se retoca, manda lo de allí. ⚠️ Al publicar otro texto, añadir
a `HUELLAS` la huella del que había. Lleva fotos, así que el texto se guarda ya como JSON del
editor: `a_editor` pasa el formato sencillo (`## `, `- `, `1. `, `> `, tablas
con `|` y `![foto]`) a piezas de Tiptap. Las fotos viven en `procesos_pagos/` y
se copian a `content/orgs/<uuid>/procesos/`, que /content sirve a cualquiera con
la dirección: nada de datos de una persona en ellas (en la del plan de in3 se
tapó el límite de crédito y en la de Scalapay, el nombre; las de la escuela son de prueba).

⚠️ Nombra botones y precios de la escuela (EnlacePago.tsx, `precio_panel_cents`,
PLAZOS_PANEL): si cambian, cambiarlos aquí y en el proceso ya creado. Un test
mira que los precios sean los del cobro.
"""

from __future__ import annotations

import hashlib
import json
import logging
import re
from datetime import datetime, timezone
from pathlib import Path

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

MARCA = "pagos-v1"
CARPETA_FOTOS = Path(__file__).parent / "procesos_pagos"
CARPETA = "Ventas / Llamadas"
TITULO = "Cómo cobrar: qué forma de pago usar y qué ve la persona"
RESUMEN = "Del «sí» al primer día: qué forma de pago ofrecer y en qué orden, qué ve en su móvil, qué hacer si no se lo aprueban o si no paga ese día."

#: Lo que se ha publicado antes: un proceso con esta letra no lo ha retocado nadie.
HUELLAS = {"8c19a1d8c8019424", "2d62d0597760c094", "f81e6adcee0912db", "27747031bd4f3a90", "c88983c9c9a0107b", "d4b033199ed99617", "638c3dfe0af083cc", "b81bde928296fbe8", "d803e40038b63fd9"}

TEXTO = """## En corto
- **Quién**: el closer que lleva la llamada.
- **Cuándo**: en cuanto la persona dice que sí. Lo mejor es que pague en la llamada, contigo al lado.
- **Para qué**: que nadie que quiere entrar se quede fuera por la forma de pagar.
- **Dónde**: en su ficha, en el bloque **«Cobrar»**. También en la cita, en Ventas → Llamadas.
- **Lo de la llamada**: cómo prepararla, llevarla y apuntarla está en «La llamada de venta y el cierre». Aquí, solo cobrar.
- **Regla de oro**: tú creas el enlace y la acompañas. Sus códigos, sus claves y su banco los pone siempre ella.

## De principio a fin
1. Dices el precio: **797 €, IVA incluido**. Te callas y dejas que conteste.
2. Te dice que sí y le preguntas cómo prefiere pagar.
3. Si lo quiere en varias veces, vas por orden: **in3, Scalapay, Klarna** y, si no se lo aprueba nadie, **con nosotros**.
4. Creas el enlace y se lo mandas **sin colgar**.
5. Paga contigo al lado. Si no se lo aprueban, pasas a la siguiente forma.
6. Abre el correo de su contraseña y entra en la escuela.
7. Le dices que la vamos a llamar para su **reunión de bienvenida** y que esté pendiente del WhatsApp. Entonces cuelgas.
8. **Avisas a Miguel** ese mismo día para que la planee.
9. Apuntas en su ficha cómo ha pagado. Si hoy no ha pagado, le pones fecha.

## Qué preguntarle
1. «¿Prefieres pagarlo de una vez o en varias?»
2. Si es en varias: «¿Con qué banco pagas?». Su banco te dice por dónde empezar.

Y se lo dices así: «Son 797 €. Lo puedes pagar hoy entero o repartirlo en tres pagos sin intereses. Te mando el enlace y lo hacemos juntos ahora, son unos minutos».

Si lo paga de una vez, no le des más vueltas: enlace de **«Pago único, Klarna o Scalapay»** y paga 797 € con tarjeta, iDEAL o Bancontact.

## Si lo quiere en varias veces, en este orden
| Orden | Con qué | Para quién | Lo que paga |
| **1** | **in3** | Vive en Países Bajos y tiene un banco holandés de toda la vida | 265,67 € hoy y lo mismo a los 30 y a los 60 días |
| **2** | **Scalapay** | No tiene banco holandés, o in3 le ha dicho que no | 3 pagos de 265,67 € o 4 de 199,25 € |
| **3** | **Klarna** | Scalapay tampoco le ha funcionado | En 30 días o en 3 pagos, según lo que le ofrezca |
| **4** | **Con nosotros** | No se lo ha aprobado nadie | Hoy 400 €, siempre, y el resto en 3 meses |

> **No te saltes el orden.** Con in3, Scalapay y Klarna la escuela cobra todo y, si un mes no paga, es cosa de ellos. Con nosotros, el riesgo es nuestro: por eso va siempre al final.

### 1. in3, solo con un banco holandés
Pregúntale con qué banco paga. Le vale si es uno de estos: **ING, Rabobank, ABN AMRO, ASN, SNS o RegioBank**.
- **Tiene uno de esos**: enlace de **«in3 o Riverty»**.
- **Tiene solo un banco del móvil o de otro país** (Revolut, N26, Wise, bunq, un banco español…): no lo intentes con in3, pasa directamente a Scalapay.

### 2. Scalapay
Enlace de **«Pago único, Klarna o Scalapay»**. Solo pide una tarjeta, y elige pagar en **3 o en 4 veces**. Si no puede en 3, que pruebe en 4.

### 3. Klarna
Está en el mismo enlace que Scalapay, no hace falta crear otro. Que vuelva atrás y elija Klarna.

### 4. Con nosotros: 400 € hoy y el resto en 3 meses
Es el **pago adelantado**. Aquí nadie comprueba si podrá pagar: si un mes falla, lo tenemos que reclamar nosotros. Por eso **hoy se pagan siempre 400 €**. No se elige ni se negocia.

Díselo así: «No pasa nada, lo podemos hacer directamente con nosotros, sin ninguna financiera. Hoy pagas 400 € y entras ya. El resto lo dejamos en 3 meses, a 132,34 € al mes».

- **No le preguntes cuánto puede pagar hoy.** Son 400 €, los mismos para todo el mundo, y en la escuela salen ya puestos.
- **Tampoco le preguntes «¿en 3 o en 4 meses?».** Primero 3. Solo si te dice que no puede, le ofreces 4.
- **Si hoy no llega a 400 €**, no bajes la cifra. Quedad en el día en que pueda y ponlo en «Volver a llamar». Si quiere guardar su plaza mientras tanto, cóbrale una señal.

| Paga hoy | El resto en 3 meses | Si no puede, en 4 meses |
| 400 € | 132,34 € al mes | 99,25 € al mes |

El total es siempre **797 €**: con nosotros no paga más.

En su ficha: **«Cobrar»** → **«¿No se lo aprueban? Pago adelantado y el resto a plazos»**. Los 400 € de hoy salen fijos. Mira que ponga **«En 3 meses»** y pulsa **«Crear enlace»**.

- **Pone su método de pago una sola vez.** Al pagar los 400 € queda guardado y los demás pagos se cobran solos cada mes. Vale con tarjeta, iDEAL y Bancontact.
- **Entra en la escuela hoy**, en cuanto paga los 400 €.

Antes de que pague, que quede claro: «Hoy pagas 400 €. Después se te cobran solos 132,34 € al mes durante 3 meses, el mismo día que hoy».

## Otros dos casos
- **«Este mes no puedo nada, el que viene sí»**: **Riverty**, en el enlace de «in3 o Riverty». Hoy paga 0 € y tiene 30 días para pagar los 797 €.
- **«Hoy solo puedo dejar algo pequeño»**: **«Cobrar una señal (sin acceso)»**. Guarda su plaza, pero no entra hasta pagar el resto. Está explicado más abajo.

> **Una señal no es un pago adelantado.** Si paga una parte hoy y el resto cada mes, es un pago adelantado: entra hoy y lo demás se cobra solo. Con la señal no entra, y nadie le cobra el resto.

## Paso a paso, en la llamada

### 1. Crea el enlace
En su ficha, en **«Cobrar»**, pon **cuánto paga** (sale 797 € puesto; cámbialo solo si dirección ha dado otro precio) y pulsa **«Crear enlace»** en la que toque:
- **«Pago único, Klarna o Scalapay»**: tarjeta, iDEAL, Bancontact, Klarna y Scalapay, todo en la misma página.
- **«in3 o Riverty»**: salen solo las que están activas y valen para esa cifra.

El pago adelantado con nosotros está debajo, en **«¿No se lo aprueban? Pago adelantado y el resto a plazos»**.

![1-crear-enlace]

### 2. Mándaselo sin colgar
Pulsa **«Mandar por WhatsApp»** o **«Copiar»**. El enlace lleva sus datos puestos y vale 14 días. Dile: «Te acaba de llegar un enlace. Ábrelo y lo hacemos juntos, son unos minutos».

![2-mandar-enlace]

### 3. Elige cómo pagar
Las dos páginas de pago son casi iguales: a un lado la formación con el precio, al otro cómo pagar. En la de pago único elige y paga ahí mismo. En la de **«in3 o Riverty»** elige in3 o Riverty y escribe su dirección. Ayúdale con esto:
- **Nombre y apellidos** como en su documento, sin apodos.
- **La dirección donde vive de verdad.** El código postal de Países Bajos son 4 números y 2 letras.
- **El país** cambia las opciones: in3 solo sale con Países Bajos.
- Al elegir in3 o Riverty, en el resumen ve cuánto paga hoy y cuánto después.
- Pulsa **«Seguir con…»**.

![3-elegir]

### 4. Termina en la página de in3, Scalapay, Klarna o Riverty
Ahí ya no estamos nosotros. Abajo tienes qué ve en cada una.

### 5. Comprueba que ha entrado
Al terminar vuelve a la escuela y ve «¡Bienvenid@ a Holandés Nawar!». En unos minutos le llega el correo para crear su contraseña. **No cuelgues hasta que lo haya abierto**: si no lo ve, que mire en Spam y en Promociones. Su tarjeta pasa sola a **Ganada**.

### 6. Avisa a Miguel para la reunión de bienvenida
**Es responsabilidad tuya, del closer que ha cobrado.** Miguel es el monitor de la formación y su primer contacto con nosotros después de pagar: le enseña la escuela, le explica cómo funciona todo y resuelve sus primeras dudas.

1. **Díselo a la persona antes de colgar**: «Ya estás dentro. Lo siguiente es tu reunión de bienvenida con Miguel, el monitor de la formación: te enseña la escuela y te explica cómo funciona todo. Nos ponemos en contacto contigo para planearla, así que estate pendiente del WhatsApp y contéstanos en cuanto puedas».
2. **Pregúntale qué días y a qué horas le va bien**, para que Miguel no empiece de cero.
3. **Escribe a Miguel nada más colgar**, el mismo día. Cópialo y rellénalo:

«Hola Miguel, tenemos alumno nuevo: [nombre], [teléfono]. Acaba de pagar y ya puede entrar en la escuela. Quiere el neerlandés para [para qué]. Le va bien [días y horas]. ¿Le escribes para planear su reunión de bienvenida?»

Miguel le escribe y pone el día y la hora. Tú no tienes que agendarla, solo asegurarte de que Miguel lo sabe y de que la persona espera su mensaje.

### 7. Apúntalo
En su ficha, en **Notas**: con qué ha pagado y, si alguna le dijo que no, cuál. Si ha pagado con nuestros plazos, escribe también que sabe qué día se le cobra cada mes. Y una línea más: **«Miguel avisado»**, con la fecha.

## Qué ve con in3
Si ya lo ha usado antes, pone su número de móvil y va directa a su plan (paso 5). La primera vez son unos minutos más:
1. Pone su **número de móvil**.
2. **Verifica su correo.** Que tenga el correo abierto en el móvil.
3. **Acepta las condiciones** de pagar después.
4. **Confirma quién es con su banco** (iDIN): elige su banco, entra en su app y lo confirma. Aquí todavía no paga nada.
5. Ve su plan: los 3 pagos, las fechas y 0 € de intereses.
6. Marca la casilla de las condiciones y pulsa el botón de iDEAL. Paga **el primero** en su banco.

### El paso del banco, el que más frena
Los que usamos: **ING, Rabobank, ABN AMRO, ASN, SNS y RegioBank**. En la lista salen también bunq y la app itsme, pero con un banco solo del móvil no lo intentes: ve a Scalapay.

![4-in3-banco]

- **Si nunca ha usado in3 y su único banco no está ahí** (Revolut, N26, Wise, un banco español…), no puede seguir. No insistas y pasa a **Scalapay**, que solo pide una tarjeta.
- La casilla «I agree to receive updates, offers & promotions» es publicidad de in3. Puede dejarla sin marcar.

### El plan
En la captura el importe es el de una prueba. Con 797 € salen 3 pagos de unos 265,67 €.

![5-in3-plan]

La página puede salirle en inglés o en neerlandés. Para traducírselo:
- **Confirm it's you**: confirma quién eres, con tu banco.
- **Within limit**: el importe está dentro de lo que in3 le deja gastar.
- **Fees and interest € 0,00**: sin gastos ni intereses.
- **Pay today (1/3)**: lo que paga hoy, el primero de tres.
- **Order now with commitment to pay**: al pulsar se compromete a pagar los tres.

Dile también:
- **El segundo y el tercero los paga ella.** in3 le avisa antes de cada fecha y tiene que hacer el pago.
- Si se retrasa, in3 le puede cobrar gastos.
- in3 pide tener 20 años o más.

El límite lo pone in3 y cambia con cada persona. En nuestra prueba, alguien nuevo y sin historial tuvo 1.000 €: de sobra para la formación. Es solo una prueba, así que no se lo prometas.

## Qué ve con Scalapay
Está en el enlace de **pago único**. Es la segunda opción, y la primera para quien no tiene banco holandés: va con una tarjeta Visa o Mastercard, de crédito o de débito.
1. En nuestra página elige **Scalapay** y pasa a la suya. Puede pedirle antes su móvil y algún dato para saber quién es.
2. Elige pagar en **3 o en 4 veces**. Ve las fechas y cuánto paga cada una.
3. Escribe los datos de su tarjeta y paga la primera parte. Las demás se cobran en esa misma tarjeta, una al mes.

![6-scalapay-plan]

![7-scalapay-tarjeta]

En la captura el importe es el de una prueba. Suele salir en neerlandés:
- **Betaal in 3 / in 4**: paga en 3 o en 4 veces.
- **Vandaag**: hoy.
- **Naam op de kaart**: el nombre que pone en la tarjeta.
- **Kaartnummer, Maand, Jaar**: número de la tarjeta, mes y año en que caduca.
- **Nu betalen**: pagar ahora.
- **Onthoud mij…** y **Krijg exclusieve toegang…**: guardar sus datos y recibir publicidad. Puede dejar las dos sin marcar.

Dile también que tenga dinero en la tarjeta cada mes, el mismo día: si un cobro no pasa, Scalapay le puede cobrar gastos.

## Qué ve con Klarna
También está en el enlace de **pago único**. Es la tercera opción.
1. Pone su **número de móvil** y le llega un **código por SMS**. Si ya tiene la app de Klarna, puede confirmarlo ahí.
2. Klarna le enseña las opciones que tiene ella: pagar en 30 días o en 3 pagos. No a todo el mundo le salen las mismas.
3. Elige una y confirma.

## Qué ve con Riverty
1. Confirma sus datos en la página de Riverty.
2. Riverty le dice al momento si está aprobado.
3. Hoy no paga nada. Tiene **30 días** para pagar los 797 € en **un solo pago**, y Riverty le escribe por correo con lo que debe.

No le digas que con Riverty se paga en 3 veces: su web lo anuncia, pero con nosotros es solo a 30 días. Para 3 veces, in3 o Scalapay.

## Si hoy solo puede dejar algo
Es la señal: guarda su plaza, pero **todavía no entra en la escuela**.
1. En **«Cobrar»**, pulsa **«Cobrar una señal (sin acceso)»**. Salen 50 € puestos.
2. Mándale el enlace y que la pague contigo en la llamada.
3. Quedad en un día para el resto y ponlo en **«Volver a llamar»**.
4. Ese día, pulsa **«Enlace por lo que falta»**. Al completarlo entra en la escuela.

> **El resto se cobra siempre con «Enlace por lo que falta».** El enlace de 797 € no descuenta la señal: pagaría de más.

### Si dejó una señal y quiere el resto a plazos
También vale si lo cobraste como señal por error:
1. **Tiene que haber pagado 400 € en total.** Si dejó 50 €, cóbrale antes los 350 € que faltan con **«Enlace por lo que falta»**: cambia ahí la cifra.
2. En su ficha, pulsa **«Financiar lo que falta»**, elige en cuántos meses y **«Dar acceso y crear su enlace»**. Entra en la escuela en ese momento.
3. Mándale el enlace que sale. Ahí guarda su tarjeta y **hoy no paga nada**: el primer cobro es un mes después de lo que ya pagó.
4. Hasta que lo haga no se le cobra el resto. Su plan sale en ámbar, «Falta su tarjeta».

## Si no paga en la llamada
Un «sí» sin pagar se enfría en un día. Antes de colgar, pregúntale qué falta y qué día lo hace. Luego:
1. En la cita, **«Rellenar resultado»** → **«Va a pagar»**, con una nota de lo que falta.
2. En su ficha, cambia la etapa a **Por pagar** y pon fecha en **«Volver a llamar»**: mañana.
3. Escríbele desde su ficha. En **«WhatsApp»** tienes los mensajes ya escritos, en «Después de la llamada».

![9-mensajes]

**Propuesta** de cuándo escribirle:
| Cuándo | Qué haces | Mensaje |
| Al día siguiente | La llamas. Si no contesta, le escribes | «Tiene el enlace de pago y no ha pagado» o «Se lo está pensando» |
| A los 3 días | La llamas otra vez y le ofreces otra forma de pago | Lo que hayáis hablado, con tus palabras |
| A los 7 días | Le escribes por última vez | «Último mensaje» |

Si después del último no contesta, pásala a **Descartado** con una nota de por qué. Si te dice que quiere empezar en otro mes, a **Más adelante**, con la fecha para volver a llamarla.

El enlace vale 14 días. Si ha caducado, crea otro: el viejo no cobra nada.

## Si pasa esto
- **No se lo aprueban**: con in3 o Riverty vuelve a nuestra página y ve el aviso de abajo. Lo deciden ellos y nosotros no podemos cambiarlo. Dile: «No pasa nada, es una comprobación automática. Probamos con otra».
- **Pasar de in3 a Scalapay**: en la misma página pulsa «Prefiero pagar con tarjeta, iDEAL, Klarna o Scalapay». No hace falta otro enlace.
- **Le dicen que no en las tres**: pasa a **«Con nosotros»**: 400 € hoy y el resto en 3 meses.
- **Quiere saber por qué no**: solo se lo pueden decir ellos. El servicio de atención de in3 (payin3.eu) se lo explica por teléfono, WhatsApp o correo.
- **No le sale in3 en la lista**: mira que haya elegido Países Bajos y que el importe esté entre 50 € y 5.000 €.
- **Su banco no sale al confirmar quién es**: no puede usar in3. Que vuelva atrás y pague con Scalapay.
- **No le llega el código por SMS**: que revise el número con su prefijo (+31, +32…), espere un minuto y pida otro.
- **Le falla la tarjeta**: suele ser el límite de su banco. Que lo suba en su app o que pague con iDEAL, en el mismo enlace.
- **Ha pagado y no le llega el correo**: mira en su ficha si sale el pago. Si sale y no lo encuentra en Spam, avisa a dirección, que le da otro enlace para entrar.
- **Ha pagado y nadie le ha escrito para la bienvenida**: pregúntale a Miguel ese mismo día si le llegó tu aviso.
- **Pide un descuento**: no lo decides tú. Dile que lo preguntas y contéstale el mismo día.
- **Cierra la página sin querer**: que abra otra vez el mismo enlace.
- **Quiere que le devolvamos el dinero**: no lo gestiones tú. Pásalo a dirección el mismo día.

![8-no-aprobado]

## Lo que no hacemos
- Pedirle el código del SMS, la clave del banco o una foto de su tarjeta. Si comparte pantalla, que la quite antes de entrar en su banco.
- Rellenar la financiación con los datos de otra persona. Tiene que ser quien vaya a pagar.
- Decirle «seguro que te lo aprueban». No lo sabemos.
- Mandar el enlace y colgar. La mayoría de los fallos se arreglan en dos minutos si estás ahí.
- Cobrar una señal a quien va a pagar el resto a plazos: no entra. Es un pago adelantado.
- Ofrecer los plazos con nosotros antes de probar las otras tres.
- Bajar los 400 € de hoy en los plazos con nosotros, o preguntar cuánto puede pagar.
- Preguntar «¿en 3 o en 4 meses?». Primero 3; si no puede, 4.
- Decir que es gratis sin más. Es sin intereses **si paga a tiempo**.

## Está bien hecho cuando
- La persona sabe cuánto paga, qué días y a quién, antes de pulsar el botón.
- Ha abierto el correo de la contraseña antes de colgar.
- Sabe que la vamos a llamar para su reunión de bienvenida, y Miguel está avisado el mismo día.
- En su ficha hay una nota con la forma de pago que ha elegido y, si le dijeron que no, con cuál.
- Nadie se queda en **Por pagar** sin fecha de volver a llamar.
"""


# ── del formato sencillo a piezas del editor ───────────────────────────────


def _linea(texto: str) -> list[dict]:
    trozos = []
    for i, t in enumerate(re.split(r"\*\*(.+?)\*\*", texto)):
        if t:
            trozos.append({"type": "text", "text": t, **({"marks": [{"type": "bold"}]} if i % 2 else {})})
    return trozos


def _parrafo(texto: str) -> dict:
    return {"type": "paragraph", "content": _linea(texto)}


def a_editor(texto: str, base: str, nombres: dict | None = None) -> dict:
    """El texto entero como documento del editor. `base`: dónde están las fotos.
    `nombres`: el archivo de cada foto (de serie, `<foto>.webp`). Pura."""
    nombres = nombres or {}
    piezas: list[dict] = []

    def seguir(tipo: str, nuevo: dict) -> dict:
        """Una línea más de la misma lista o tabla que la anterior."""
        if piezas and piezas[-1]["type"] == tipo and seguidas:
            return piezas[-1]
        piezas.append(nuevo)
        return nuevo

    seguidas = False
    for cruda in texto.strip().split("\n"):
        t = cruda.strip()
        if not t:
            seguidas = False
            continue
        if m := re.fullmatch(r"!\[([\w-]+)\]", t):
            piezas.append({"type": "media", "attrs": {"tipo": "imagen", "src": base + nombres.get(m.group(1), f"{m.group(1)}.webp")}})
        elif m := re.match(r"(#{2,3}) (.+)", t):
            piezas.append({"type": "heading", "attrs": {"level": len(m.group(1))}, "content": _linea(m.group(2))})
        elif t.startswith("> "):
            piezas.append({"type": "blockquote", "content": [_parrafo(t[2:])]})
        elif t.startswith("|"):
            tabla = seguir("table", {"type": "table", "content": []})
            celda = "tableCell" if tabla["content"] else "tableHeader"
            tabla["content"].append(
                {"type": "tableRow", "content": [{"type": celda, "content": [_parrafo(c.strip())]} for c in t.strip("|").split("|")]}
            )
        elif t.startswith("- "):
            seguir("bulletList", {"type": "bulletList", "content": []})["content"].append({"type": "listItem", "content": [_parrafo(t[2:])]})
        elif m := re.match(r"\d+\. (.+)", t):
            seguir("orderedList", {"type": "orderedList", "attrs": {"start": 1}, "content": []})["content"].append(
                {"type": "listItem", "content": [_parrafo(m.group(1))]}
            )
        else:
            piezas.append(_parrafo(t))
        seguidas = True
    return {"type": "doc", "content": piezas}


def huella(texto: str) -> str:
    """La letra de un proceso, sin formato ni fotos: igual si solo se abrió y se
    guardó en el editor, si se asignó o si cambió de carpeta. Pura."""

    def letras(n) -> str:
        if isinstance(n, dict):
            return str(n.get("text") or "") + "".join(letras(h) for h in n.get("content") or [])
        return ""

    try:
        texto = letras(json.loads(texto))
    except (ValueError, TypeError):
        texto = texto or ""
    return hashlib.sha256(re.sub(r"\W+", "", texto).lower().encode()).hexdigest()[:16]


def fotos_de(texto: str) -> list[str]:
    return re.findall(r"^!\[([\w-]+)\]$", texto, flags=re.M)


def archivos() -> dict[str, tuple[str, bytes]]:
    """foto → (nombre con su huella, contenido). La huella cambia con la foto: si
    no, el navegador seguiría enseñando la de antes."""
    fotos = {}
    for nombre in fotos_de(TEXTO):
        datos = (CARPETA_FOTOS / f"{nombre}.webp").read_bytes()
        fotos[nombre] = (f"{nombre}-{hashlib.sha256(datos).hexdigest()[:8]}.webp", datos)
    return fotos


async def crear_si_toca(db: AsyncSession) -> list[int]:
    """Crea el proceso en borrador, una vez por escuela. Y si ya está y nadie lo
    ha cambiado en el panel, le pone el texto de ahora."""
    from src.db.equipo import EquipoDocumento
    from src.db.organizations import Organization
    from src.services.equipo.procesos_auditoria import AUTOR
    from src.services.equipo.procesos_equipo import crear_si_toca as crear
    from src.services.utils.upload_content import upload_content

    fotos = archivos()

    async def texto_de(org_id: int) -> tuple[str, str]:
        org = (await db.execute(select(Organization).where(Organization.id == org_id))).scalars().one()
        doc = a_editor(TEXTO, f"/content/orgs/{org.org_uuid}/procesos/", {k: v[0] for k, v in fotos.items()})
        return org.org_uuid, json.dumps(doc, ensure_ascii=False) + "\n"

    async def subir(org_uuid: str) -> None:
        for nombre, datos in fotos.values():
            await upload_content(
                directory="procesos",
                type_of_dir="orgs",
                uuid=org_uuid,
                file_binary=datos,
                file_and_format=nombre,
                allowed_formats=None,
            )

    async def con_fotos(org_id: int, _texto: str) -> str:
        org_uuid, texto = await texto_de(org_id)
        await subir(org_uuid)
        return texto

    tocadas = await crear(db, MARCA, [(CARPETA, TITULO, RESUMEN, TEXTO)], preparar=con_fotos)
    suyos = select(EquipoDocumento).where(EquipoDocumento.titulo == TITULO, EquipoDocumento.creado_por == AUTOR)
    for doc in (await db.execute(suyos)).scalars().all():
        # `editar_doc` cambia siempre `updated_at`: iguales = nadie lo ha tocado. Y si
        # solo se asignó, la letra sigue siendo la de uno de los nuestros.
        if doc.updated_at != doc.created_at and huella(doc.texto) not in HUELLAS:
            continue
        org_uuid, texto = await texto_de(doc.org_id)
        if doc.texto == texto and doc.resumen == RESUMEN:
            continue
        await subir(org_uuid)
        doc.texto, doc.resumen = texto, RESUMEN
        doc.cambiado_at = datetime.now(timezone.utc).isoformat()
        db.add(doc)
        await db.commit()
        logger.warning("Proceso de las formas de pago: puesto al día (escuela %s)", doc.org_id)
        tocadas.append(doc.org_id)
    return tocadas
