"""
El proceso «Cómo cobrar: qué forma de pago usar y qué ve la persona» (24/12/2026).

Pedido del usuario: "un proceso para closers con los métodos de pago, cómo son,
cuándo usar cuál, qué ve el user por si hay que ayudarlo en llamada, con
capturas en el doc".

Se crea UNA vez al arrancar (marca `pagos-v1`), en borrador, como los demás de
`procesos_equipo.py`. Lleva fotos, así que el texto se guarda ya como JSON del
editor: `a_editor` pasa el formato sencillo (`## `, `- `, `1. `, `> `, tablas
con `|` y `![foto]`) a piezas de Tiptap. Las fotos viven en `procesos_pagos/` y
se copian a `content/orgs/<uuid>/procesos/`, que /content sirve a cualquiera con
la dirección: nada de datos de una persona en ellas (en la del plan de in3 se
tapó el límite de crédito; las demás son de una escuela de prueba).

⚠️ Nombra botones y precios de la escuela (EnlacePago.tsx, `precio_panel_cents`,
PLAZOS_PANEL): si cambian, cambiarlos aquí y en el proceso ya creado. Un test
mira que los precios sean los del cobro.
"""

from __future__ import annotations

import json
import logging
import re
from pathlib import Path

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

MARCA = "pagos-v1"
CARPETA_FOTOS = Path(__file__).parent / "procesos_pagos"
CARPETA = "Ventas / Llamadas"
TITULO = "Cómo cobrar: qué forma de pago usar y qué ve la persona"
RESUMEN = "Qué enlace crear según lo que te diga, qué ve en su móvil con in3, Klarna o Riverty y qué hacer si no se lo aprueban."

TEXTO = """## En corto
- **Quién**: el closer que lleva la llamada.
- **Cuándo**: en cuanto la persona dice que sí. Lo mejor es que pague en la llamada, contigo al lado.
- **Dónde**: en su ficha, **«Enlace de pago»**. También en la cita, en Ventas → Llamadas.
- **Regla de oro**: tú creas el enlace y la acompañas. Sus códigos, sus claves y su banco los pone siempre ella.

## Cuál usar
| Lo que te dice | Lo que usas | Lo que paga |
| «Lo pago ya» | **Pago único** (tarjeta, iDEAL, Bancontact) | 597 € hoy |
| «Prefiero en 3 veces», vive en Países Bajos y tiene banco neerlandés | **in3** | 199 € hoy, 199 € en 30 días y 199 € en 60 días |
| «Este mes no puedo, el que viene sí» | **Riverty** | 0 € hoy y 597 € en 30 días |
| «Siempre pago con Klarna» | **Klarna** | Lo que Klarna le ofrezca: más tarde o en varios pagos |
| Quiere plazos y no puede con in3 (no se lo aprueban, no tiene banco neerlandés o vive en otro país) | **A plazos · 3 meses** (nuestro plan) | 3 pagos de 230 € (690 €) |
| «Hoy solo puedo dejar algo» | **Cobrar una señal** | 50 € hoy; entra cuando pague el resto |

> **Para pagar en 3, primero in3.** A la persona le sale más barato que nuestros plazos (597 € en vez de 690 €) y la escuela cobra todo de una vez. Antes de crear el enlace, pregúntale con qué banco paga: así sabes si va a poder.

## Qué cambia entre financiar y nuestros plazos
- **in3, Klarna y Riverty**: ellos deciden si lo aprueban y nos pagan el total. Lo que la persona deba después se lo debe a ellos, no a la escuela.
- **A plazos · 3 meses**: no lo aprueba nadie, basta con que pase su primer pago. Los siguientes los cobra la escuela cada mes y, si falla uno, lo reclamamos nosotros.
- El precio es el mismo si paga de una vez o si financia. En Países Bajos no se puede cobrar un recargo por usar in3, Klarna o Riverty.

## Paso a paso

### 1. Crea el enlace
En su ficha, **«Enlace de pago»**:
- **«Pago único o Klarna · 597 €»**: la página de pago de siempre.
- **«A plazos · 3 meses»**: nuestro plan de 3 pagos.
- **«Financiar con…»**: in3, Klarna y Riverty. Pon el importe y pulsa **«Crear enlace para financiar»**. En ese botón salen solo las que están activas.

![1-crear-enlace]

### 2. Mándaselo sin colgar
Pulsa **«Mandar por WhatsApp»** o **«Copiar»**. El enlace lleva sus datos puestos y vale 14 días. Dile: «Te acaba de llegar un enlace. Ábrelo y lo hacemos juntos, son unos minutos».

![2-mandar-enlace]

### 3. Rellena su dirección y elige
Con «Financiar con…», lo primero que ve es esta página. Ayúdale con esto:
- **Nombre y apellidos** como en su documento, sin apodos.
- **La dirección donde vive de verdad.** El código postal de Países Bajos son 4 números y 2 letras.
- **El país** cambia las opciones: in3 solo sale con Países Bajos.
- Elige una y pulsa **«Seguir con…»**.

![3-elegir]

### 4. Termina en la página de in3, Klarna o Riverty
Ahí ya no estamos nosotros. Abajo tienes qué ve en cada una.

### 5. Comprueba que ha entrado
Al terminar vuelve a la escuela y ve «¡Bienvenid@ a Holandés Nawar!». En unos minutos le llega el correo para crear su contraseña. **No cuelgues hasta que lo haya abierto**: si no lo ve, que mire en Spam y en Promociones.

## Qué ve con in3
Si ya lo ha usado antes, pone su número de móvil y va directa a su plan (paso 5). La primera vez son unos minutos más:
1. Pone su **número de móvil**.
2. **Verifica su correo.** Que tenga el correo abierto en el móvil.
3. **Acepta las condiciones** de pagar después.
4. **Confirma quién es con su banco** (iDIN): elige su banco, entra en su app y lo confirma. Aquí todavía no paga nada.
5. Ve su plan: los 3 pagos, las fechas y 0 € de intereses.
6. Marca la casilla de las condiciones y pulsa el botón de iDEAL. Paga **el primero** en su banco.

### El paso del banco, el que más frena
Valen **ING, Rabobank, ABN AMRO, ASN, SNS, RegioBank y bunq**. También la app **itsme**, si ya la tiene.

![4-in3-banco]

- **Si nunca ha usado in3 y su único banco no está ahí** (Revolut, N26, Wise, un banco español…), no puede seguir. No insistas y pasa a **Klarna** o a **«A plazos · 3 meses»**.
- La casilla «I agree to receive updates, offers & promotions» es publicidad de in3. Puede dejarla sin marcar.

### El plan
En la captura el importe es el de una prueba. Con 597 € salen 3 pagos de 199 €.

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

## Qué ve con Klarna
1. Pone su **número de móvil** y le llega un **código por SMS**. Si ya tiene la app de Klarna, puede confirmarlo ahí.
2. Klarna le enseña las opciones que tiene ella: pagar más tarde o en varios pagos. No a todo el mundo le salen las mismas.
3. Elige una y confirma.

Klarna está en dos sitios: en «Pago único o Klarna» y en «Financiar con…». Es la misma empresa. Si le dice que no en uno, no pierdas tiempo con el otro y pasa a otra opción.

## Qué ve con Riverty
1. Confirma sus datos en la página de Riverty.
2. Riverty le dice al momento si está aprobado.
3. Hoy no paga nada. Tiene **30 días** para pagar los 597 € en **un solo pago**, y Riverty le escribe por correo con lo que debe.

No le digas que con Riverty se paga en 3 veces: su web lo anuncia, pero con nosotros es solo a 30 días. Para 3 veces, in3.

## Si pasa esto
- **No se lo aprueban**: vuelve a nuestra página y ve el aviso de abajo. Lo deciden ellos y nosotros no podemos cambiarlo. Dile: «No pasa nada, es una comprobación automática. Probamos con otra». Su dirección sigue escrita: elige otra y sigue.
- **Le dicen que no en dos**: no pruebes una tercera. Pasa a **«A plazos · 3 meses»**.
- **Quiere saber por qué no**: solo se lo pueden decir ellos. El servicio de atención de in3 (payin3.eu) se lo explica por teléfono, WhatsApp o correo.
- **No le sale in3 en la lista**: mira que haya elegido Países Bajos y que el importe esté entre 50 € y 5.000 €.
- **Su banco no sale al confirmar quién es**: no puede usar in3. Que vuelva atrás y elija otra, o pásale el enlace de «A plazos · 3 meses».
- **No le llega el código por SMS**: que revise el número con su prefijo (+31, +32…), espere un minuto y pida otro.
- **Cierra la página sin querer**: que abra otra vez el mismo enlace.
- **Prefiere tarjeta o iDEAL**: en la misma página tiene «Prefiero pagar con tarjeta, iDEAL o Klarna».
- **Quiere que le devolvamos el dinero**: no lo gestiones tú. Pásalo a dirección el mismo día.

![6-no-aprobado]

## Lo que no hacemos
- Pedirle el código del SMS, la clave del banco o una foto de su tarjeta. Si comparte pantalla, que la quite antes de entrar en su banco.
- Rellenar la financiación con los datos de otra persona. Tiene que ser quien vaya a pagar.
- Decirle «seguro que te lo aprueban». No lo sabemos.
- Decir que es gratis sin más. Es sin intereses **si paga a tiempo**.

## Está bien hecho cuando
- La persona sabe cuánto paga, qué días y a quién, antes de pulsar el botón.
- Ha abierto el correo de la contraseña antes de colgar.
- En su ficha hay una nota con la forma de pago que ha elegido y, si le dijeron que no, con cuál.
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


def a_editor(texto: str, base: str) -> dict:
    """El texto entero como documento del editor. `base`: dónde están las fotos. Pura."""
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
            piezas.append({"type": "media", "attrs": {"tipo": "imagen", "src": f"{base}{m.group(1)}.webp"}})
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


def fotos_de(texto: str) -> list[str]:
    return re.findall(r"^!\[([\w-]+)\]$", texto, flags=re.M)


async def crear_si_toca(db: AsyncSession) -> list[int]:
    """Crea el proceso en borrador, una vez por escuela."""
    from src.db.organizations import Organization
    from src.services.equipo.procesos_equipo import crear_si_toca as crear
    from src.services.utils.upload_content import upload_content

    async def con_fotos(org_id: int, texto: str) -> str:
        org = (await db.execute(select(Organization).where(Organization.id == org_id))).scalars().one()
        for nombre in fotos_de(texto):
            await upload_content(
                directory="procesos",
                type_of_dir="orgs",
                uuid=org.org_uuid,
                file_binary=(CARPETA_FOTOS / f"{nombre}.webp").read_bytes(),
                file_and_format=f"{nombre}.webp",
                allowed_formats=None,
            )
        return json.dumps(a_editor(texto, f"/content/orgs/{org.org_uuid}/procesos/"), ensure_ascii=False)

    return await crear(db, MARCA, [(CARPETA, TITULO, RESUMEN, TEXTO)], preparar=con_fotos)
