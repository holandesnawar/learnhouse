"""
La ficha completa de una persona, para indagar sin saltar de pantalla en
pantalla: quién es, en qué columna del tablero está, qué páginas vio, qué
correos le mandó la escuela, qué pagó, qué ha apuntado el equipo y qué tareas
hay pendientes con ella. Todo en una sola llamada.

La línea de tiempo se monta con una función pura (`linea_de_tiempo`), con test.
"""

from sqlmodel import func, select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.enrollment import Enrollment
from src.db.panel_negocio import EmailLog
from src.services.contactos.contactos import _emails_con_cuenta, _todos_los_eventos, fusionar_contactos
from src.services.contactos.seguimiento import seguimiento_de
from src.services.panel import tareas as tareas_srv
from src.services.panel.ads import limpiar_anuncio, nombre_del_anuncio
from src.services.panel.pipeline import canal_de, citas_por_email, colocar, datos_adelante, filas_de
from src.services.payments.solicitudes import _NOMBRES as NOMBRES_PAGINA


def paginas_vistas(ficha: dict) -> list[dict]:
    """Las páginas de la web por las que pasó, en orden y sin repetir, con su
    nombre en cristiano y si enseñan el precio."""
    vistas: list[str] = []
    for ev in ficha.get("eventos") or []:
        for p in (ev.get("recorrido") or "").split(","):
            p = p.strip()
            if p and p not in vistas:
                vistas.append(p)
    return [{"id": p, "nombre": NOMBRES_PAGINA.get(p, p), "precio": p == "landing-precio"} for p in vistas]


def _correo_del_enlace(ficha: dict) -> str:
    """El asunto del correo si el último enlace por el que volvió era el botón
    de un correo ("" si no). Sin asunto conocido, «un correo»."""
    from src.services.panel.black_friday import asunto_de, es_de_correo

    if not es_de_correo(ficha.get("utm_source", ""), ficha.get("utm_medium", "")):
        return ""
    return asunto_de(ficha.get("utm_content", "")) or "un correo"


def por_que_vio_el_precio(eventos: list[dict]) -> str:
    """Por qué la ficha dice "ha visto el precio", en una frase, con lo que
    guardó la matrícula al crearse (02/10, "¿cómo encontró Paula el precio?").

    La escuela solo apunta "llegó al pago" de dos maneras: el formulario de
    pago de la web (/matricula-formacion-nawar) o un enlace de pago creado en
    el panel (basta con ABRIRLO, aunque no se pague). Cada matrícula guarda
    cuál fue y desde dónde llegó: aquí se cuenta. Vacío si no lo ha visto."""
    for e in eventos:
        if e.get("kind") != "matricula":
            continue
        rec = str(e.get("recorrido") or "")
        if e.get("utm_medium") == "enlace-pago" or "enlace-pago" in rec:
            return (
                "Llegó a la caja de pago con un enlace de pago creado en el panel (Llamadas → «Crear su enlace "
                "de pago»). La matrícula se crea al ABRIR el enlace: si nadie se lo mandó, puede que alguien "
                "del equipo lo abriera para verlo."
            )
        texto = "Rellenó ella misma el formulario de pago de la web (la página de matrícula con el precio)"
        if e.get("referrer"):
            texto += f", llegando desde {e['referrer']}"
        if e.get("utm_campaign") or e.get("utm_source"):
            texto += f", con el enlace de la campaña «{e.get('utm_campaign') or e.get('utm_source')}»"
        pasos = [NOMBRES_PAGINA.get(p, p) for p in rec.split(",") if p]
        if pasos:
            texto += ". Antes pasó por: " + " → ".join(pasos)
        elif not e.get("referrer"):
            texto += ". Entró directamente a esa página (un enlace guardado, un correo o un mensaje)"
        return texto + "."
    if any("landing-precio" in str(e.get("recorrido") or "") for e in eventos):
        return "Pasó por la página de la formación que enseña el precio."
    if any(e.get("kind") == "senal" for e in eventos):
        return "Pagó una señal para reservar su plaza con un enlace que le creó el equipo."
    if any(e.get("kind") == "pago" for e in eventos):
        return "Pagó la formación."
    return ""


#: Los eventos donde la web guarda las preguntas de admisión (o de /agendar).
_PREGUNTAS_KINDS = ("cualificacion", "admision", "agendar-empezado")


def _extra(e: dict) -> dict:
    extra = e.get("extra") or {}
    if isinstance(extra, str):
        try:
            import json

            extra = json.loads(extra) if extra else {}
        except Exception:  # noqa: BLE001
            extra = {}
    return extra if isinstance(extra, dict) else {}


def _respuestas(extra: dict) -> list[dict]:
    """Las respuestas como {pregunta, respuesta}, sin las que no contestó."""
    salida = []
    for r in extra.get("respuestas") or []:
        if not isinstance(r, dict):
            continue
        pregunta = str(r.get("pregunta") or "").strip()
        respuesta = str(r.get("respuesta") or "").strip()
        if pregunta and respuesta and respuesta != "Sin responder":
            salida.append({"pregunta": pregunta, "respuesta": respuesta})
    return salida


def proceso_admision(eventos: list[dict]) -> dict | None:
    """Lo que contestó en las preguntas (proceso de admisión o /agendar) y
    dónde se quedó, para la ficha. Función pura, con test.

    08/10 (Lina): "vio el vídeo y completó el formulario, pero no están en
    ningún lado las respuestas". Se guardaban (en el `extra` del evento) pero
    la ficha no las enseñaba: solo salían en Panel → Llamadas, y quien no
    terminaba ya ni ahí. Ahora la ficha las enseña siempre:
    - si terminó, las de su última cualificación, con si encaja;
    - si se fue a mitad, las que llegó a contestar y la última;
    - y en una línea, dónde se quedó (vídeo, preguntas, hora reservada).
    Devuelve None si nunca empezó el proceso."""
    def instante(e: dict) -> str:
        return str(e.get("when") or "")

    propios = sorted((e for e in eventos if e.get("kind") in _PREGUNTAS_KINDS), key=instante)
    if not propios:
        return None
    cualificaciones = [e for e in propios if e.get("kind") == "cualificacion"]
    medias = [e for e in propios if e.get("kind") != "cualificacion"]
    # El vídeo: lo vio entero si cualquiera de sus envíos lo dice.
    video = "visto" if any(_extra(e).get("video") == "visto" for e in propios) else (
        "empezado" if any(_extra(e).get("video") for e in propios) else ""
    )
    embudo = "admision" if any(_extra(e).get("embudo") == "admision" or e.get("kind") == "admision" for e in propios) else ""

    if cualificaciones:
        ultima_cual = cualificaciones[-1]
        extra = _extra(ultima_cual)
        apto = bool(extra.get("apto"))
        motivo = str(extra.get("motivo_fuera") or "").strip()
        reservo = any(e.get("kind") == "reunion" and instante(e) >= instante(ultima_cual) for e in eventos)
        encaje = "encaja" if apto else (f"no encaja: {motivo}" if motivo else "no encaja")
        resumen = f"Terminó las preguntas ({encaje})"
        resumen += " y reservó hora" if reservo else " y no ha reservado hora"
        if embudo:
            resumen = ("Vio el vídeo entero. " if video == "visto" else "") + resumen
        return {
            "terminado": True,
            "cuando": instante(ultima_cual),
            "apto": apto,
            "motivo_fuera": motivo,
            "reservo": reservo,
            "video": video,
            "embudo": embudo,
            "ultima": "",
            "resumen": resumen + ".",
            "respuestas": _respuestas(extra),
        }

    ultima_media = medias[-1]
    extra = _extra(ultima_media)
    respuestas = _respuestas(extra)
    ultima = str(extra.get("ultima") or "").strip()
    if embudo:
        inicio = {"visto": "Vio el vídeo entero", "": "Dejó sus datos"}.get(video, "Dejó sus datos y no terminó el vídeo")
    else:
        inicio = "Dejó sus datos"
    if respuestas:
        n = len(respuestas)
        resumen = f"{inicio}. Contestó {n} pregunta{'s' if n != 1 else ''}"
        resumen += f" y se fue después de «{ultima}»" if ultima else " y no terminó"
    elif embudo and video == "visto":
        resumen = "Vio el vídeo entero y no empezó las preguntas"
    elif embudo:
        resumen = inicio
    else:
        resumen = "Dejó sus datos y no contestó ninguna pregunta"
    return {
        "terminado": False,
        "cuando": instante(ultima_media),
        "apto": None,
        "motivo_fuera": "",
        "reservo": False,
        "video": video,
        "embudo": embudo,
        "ultima": ultima,
        "resumen": resumen + ".",
        "respuestas": respuestas,
    }


def _intentos(eventos: list[dict]) -> dict:
    from src.services.panel.intentos import resumen

    return resumen(eventos)


def linea_de_tiempo(eventos: list[dict], correos: list[dict], notas: list[dict], tareas: list[dict]) -> list[dict]:
    """Todo lo que ha pasado con esta persona, lo más reciente arriba."""
    items: list[dict] = []
    for e in eventos:
        items.append({"tipo": "evento", "cuando": e.get("when", ""), "texto": e.get("que", ""), "kind": e.get("kind", "")})
    for c in correos:
        items.append({"tipo": "correo", "cuando": c.get("created_at", ""), "texto": c.get("asunto", ""), "ok": c.get("ok", True)})
    for n in notas:
        items.append({"tipo": "nota", "cuando": n.get("created_at", ""), "texto": n.get("texto", ""), "autor": n.get("autor", "")})
    for t in tareas:
        items.append({"tipo": "tarea", "cuando": t.get("created_at", ""), "texto": t.get("titulo", ""), "estado": t.get("estado", ""), "autor": t.get("asignado", "")})
    items.sort(key=lambda i: str(i.get("cuando") or ""), reverse=True)
    return items


def venta_de_la_ficha(dinero: dict | None, total_pagado: int) -> dict | None:
    """Lo vendido, lo cobrado y lo que falta de UNA persona. Función pura.

    `dinero` es su entrada de `ventas.por_email` (None si no tiene ninguna
    matrícula pagada: una señal suelta no es una venta). Lo cobrado es lo que
    suman sus pagos de la ficha; lo vendido, el total del plan si paga a
    plazos, y nunca menos que lo cobrado."""
    if not dinero:
        return None
    cobrado = max(0, int(total_pagado or 0))
    vendido = max(int(dinero.get("vendido_cents") or 0), cobrado)
    return {"vendido_cents": vendido, "cobrado_cents": cobrado, "por_cobrar_cents": vendido - cobrado}


async def _venta_de(clave: str, total_pagado: int, db_session: AsyncSession) -> dict | None:
    from src.services.stats.ventas import leer_ventas, por_email

    dinero = por_email(await leer_ventas(db_session, con_corte=False, con_excluidos=True)).get(clave)
    return venta_de_la_ficha(dinero, total_pagado)


async def ficha_cliente(
    email: str,
    user_id: int,
    es_admin: bool,
    db_session: AsyncSession,
    nombres_anuncios: dict | None = None,
    org_id: int | None = None,
) -> dict | None:
    clave = (email or "").strip().lower()
    if not clave:
        return None
    eventos = [e for e in await _todos_los_eventos(db_session, clave) if e["email"] == clave]
    if not eventos:
        return None
    ficha = fusionar_contactos(eventos, await _emails_con_cuenta(db_session, clave))[0]

    from src.services.contactos.metricas import emails_excluidos

    ficha["fuera_de_metricas"] = clave in await emails_excluidos(db_session)

    # La misma fila que lee el tablero (la última que se tocó, si hubiera dos).
    filas = await filas_de(clave, db_session)
    guardada = next(iter(filas), None)
    # El closer de su llamada: el del último reparto (puede estar en otra fila).
    from src.services.panel.pipeline import _la_asignada, emails_con_llamada

    asignada = _la_asignada(filas) if filas else None
    # Su fila en Llamadas, como la ve el tablero: la ficha dice la misma
    # columna que la tarjeta (Seguimiento incluido).
    try:
        from src.services.contactos.templadas import llamada_de

        llamada = await llamada_de(clave, ficha, db_session)
    except Exception:  # noqa: BLE001
        llamada = None
    tablero = colocar(
        ficha,
        {
            "etapa": guardada.etapa, "canal": guardada.canal, "motivo": guardada.motivo, "updated_at": guardada.updated_at,
            "updated_by": guardada.updated_by,
            "closer_id": int(getattr(asignada, "closer_id", 0) or 0), "closer": getattr(asignada, "closer", "") or "",
            **datos_adelante(guardada),
        }
        if guardada
        else None,
        llamada,
        nombres_anuncios=nombres_anuncios,
        # Su llamada de Calendly, para que la ficha diga Agendado como la tarjeta.
        citas=(await citas_por_email(db_session)).get(clave),
        con_llamada=clave in await emails_con_llamada(db_session),
    )

    # El plan de pagos propio (3 plazos): su matrícula lleva la suma de lo
    # cobrado, así que aquí se enseñan sus pagos uno a uno y no la suma.
    from src.services.payments.plazos import plan_de, planes_de

    planes = await planes_de(clave, db_session)
    de_planes = {p.enrollment_id for p in planes if p.enrollment_id}
    pagos = [
        {
            "fecha": r.paid_at or r.updated_at or r.created_at,
            "importe_cents": r.amount_cents or 0,
            "moneda": r.currency or "eur",
            "producto": r.product or "",
        }
        for r in (
            await db_session.execute(select(Enrollment).where(func.lower(Enrollment.email) == clave))
        ).scalars().all()
        # La matrícula que cierra una reserva lleva el total: aquí se enseñan
        # sus pagos uno a uno (abajo), no dos veces.
        if r.status == "paid" and getattr(r, "recorrido", "") != "reserva" and r.id not in de_planes
    ]
    from src.services.payments.plazos import resumen as resumen_plan

    for plan in planes:
        datos_plan = resumen_plan(plan)
        for p in datos_plan["pagos"]:
            # El pago adelantado de una reserva ya sale abajo, con los suyos.
            if str(p["factura"]).startswith("reserva:"):
                continue
            pagos.append(
                {
                    "fecha": p["fecha"],
                    "importe_cents": p["importe_cents"],
                    "moneda": datos_plan["moneda"],
                    "producto": f"Pago {p['numero']} de {datos_plan['cuotas']} (plazos)",
                }
            )
    # Los pagos de plazas reservadas: la señal, lo pagado a cuenta y el resto.
    from src.db.reservas import ReservaPago, ReservaPlaza
    from src.services.payments.reservas import NOMBRE_TIPO

    for pago, _reserva in (
        await db_session.execute(
            select(ReservaPago, ReservaPlaza)
            .join(ReservaPlaza, ReservaPlaza.id == ReservaPago.reserva_id)
            .where(func.lower(ReservaPlaza.email) == clave)
            .where(ReservaPago.estado == "pagado")
        )
    ).all():
        pagos.append(
            {
                "fecha": pago.paid_at or pago.created_at,
                "importe_cents": pago.importe_cents or 0,
                "moneda": pago.currency or "eur",
                "producto": "Pago adelantado" if _reserva.estado == "financiada" else NOMBRE_TIPO.get(pago.tipo, "Pago"),
            }
        )
    pagos.sort(key=lambda p: str(p["fecha"] or ""), reverse=True)

    correos = [
        {"asunto": c.asunto, "ok": c.ok, "created_at": c.created_at}
        for c in (
            await db_session.execute(
                select(EmailLog).where(EmailLog.email == clave).order_by(EmailLog.id.desc()).limit(100)  # type: ignore[attr-defined]
            )
        ).scalars().all()
    ]

    # Las etiquetas de systeme.io (en qué campaña de correos está), solo para
    # administradores: al closer no le sirven y es una llamada de fuera.
    crm = None
    if es_admin:
        from src.services.contactos.contactos import etiquetas_en_systeme

        crm = await etiquetas_en_systeme(clave)

    seg = await seguimiento_de(clave, db_session)
    tareas = await tareas_srv.listar(db_session, user_id, es_admin, email=clave)

    # Sus llamadas de Calendly (pasadas y próximas) con lo que pasó en cada
    # una. En blando: si Calendly no contesta, la ficha sale igual.
    llamadas: list[dict] = []
    try:
        from src.services.contactos.agenda import agenda
        from src.services.contactos.confirmar_enlace import para_la_cita
        from src.services.contactos.confirmar_llamada import confirmadas
        from src.services.contactos.resultado_llamada import resultados

        from src.services.contactos.whatsapp_llamada import enviados as whatsapp_enviados

        hechos = await resultados(db_session)
        confirmada = await confirmadas(db_session)
        whatsapp = await whatsapp_enviados(db_session)
        llamadas = [
            {
                **c,
                "resultado": hechos.get(c.get("id") or ""),
                "confirmada": confirmada.get(c.get("id") or ""),
                # Qué WhatsApp de la llamada se le han mandado (02/11).
                "whatsapp": whatsapp.get(c.get("id") or "") or {},
                # Su enlace para confirmar ella misma, y hasta cuándo (24/12).
                **para_la_cita(c),
            }
            for c in (await agenda()).get("citas") or []
            if c.get("email") == clave
        ]
    except Exception:  # noqa: BLE001
        llamadas = []

    # Por dónde va en la formación, si tiene cuenta (ver services/panel/avance.py).
    avance = None
    cuenta_id = None
    try:
        from src.db.users import User
        from src.services.panel.avance import avance_formacion

        uid = (
            await db_session.execute(select(User.id).where(func.lower(User.email) == clave))
        ).scalars().first()
        if uid:
            cuenta_id = int(uid)
            avance = (await avance_formacion(db_session, [int(uid)])).get(int(uid))
    except Exception:  # noqa: BLE001
        avance = None

    # Si está en Llamadas templadas (para el botón de la ficha).
    try:
        from src.services.contactos.templadas import templada_de

        templada = await templada_de(clave, db_session)
    except Exception:  # noqa: BLE001
        templada = None

    # Plaza reservada con señal: lo pagado, lo pendiente y sus pagos.
    try:
        from src.services.payments.reservas import reserva_de

        reserva = await reserva_de(clave, db_session)
    except Exception:  # noqa: BLE001
        reserva = None

    # Black Friday (29/10): de dónde vino, si tiene el ebook, en qué campaña
    # de correos está y qué le ha llegado (ver services/panel/black_friday.py).
    try:
        from datetime import datetime, timezone

        from src.services.ebook.ebook import leer as leer_ebook
        from src.services.panel.black_friday import resumen as resumen_bf

        black_friday = resumen_bf(ficha, datetime.now(timezone.utc), (await leer_ebook(db_session)).get("systeme_desde", ""))
    except Exception:  # noqa: BLE001
        black_friday = None
    # «Mijn eerste week» (10/11): para qué lo quiere y cuántos días ha hecho.
    try:
        from src.services.reto.reto import para_la_ficha as reto_de

        reto = await reto_de(clave, db_session)
    except Exception:
        reto = None

    plan_pagos = await plan_de(clave, db_session)
    total_pagado = sum(int(p["importe_cents"] or 0) for p in pagos)
    # La venta (22/11/2026, la ficha del alumno): vendido ≠ cobrado, y la
    # comisión del closer. Solo administradores (es dinero), y en blando: si
    # algo falla, la ficha sale igual sin ese bloque.
    venta = None
    comision = None
    porcentajes_comision: list[float] = []
    if es_admin:
        try:
            venta = await _venta_de(clave, total_pagado, db_session)
        except Exception:  # noqa: BLE001
            venta = None
        if venta and org_id is not None:
            try:
                from src.services.panel.comisiones import para_clientes

                cliente = {
                    "email": clave,
                    "total_cents": total_pagado,
                    "primer_pago": min((str(p["fecha"] or "") for p in pagos if p["fecha"]), default=""),
                    "plazos": plan_pagos,
                }
                _, porcentajes_comision = await para_clientes([cliente], org_id, db_session)
                comision = cliente.get("comision")
            except Exception:  # noqa: BLE001
                comision = None

    return {
        "reserva": reserva,
        "plan_pagos": plan_pagos,
        # La cuenta de la escuela con ESTE correo (None si no tiene, o si entra con otro).
        "user_id": cuenta_id,
        "venta": venta,
        "comision": comision,
        "porcentajes_comision": porcentajes_comision,
        "email": clave,
        "nombre": ficha["nombre"],
        "telefono": ficha["telefono"],
        "etapa_contacto": ficha["etapa"],
        "tablero": tablero,
        "vio_precio": ficha["vio_precio"],
        "precio_por": por_que_vio_el_precio(eventos),
        "vino_de": ficha["vino_de"],
        # «Ads» u «Orgánico», arriba junto a sus datos (ver `canal_de`).
        "canal": canal_de(ficha, nombres_anuncios),
        "black_friday": black_friday,
        "reto": reto,
        # Los intentos de contacto de «Contactado» (08/11, services/panel/intentos.py).
        "intentos": _intentos(eventos),
        "utm": {
            "source": ficha["utm_source"], "medium": ficha["utm_medium"], "campaign": ficha["utm_campaign"],
            # Si el último enlace era el botón de un correo, su asunto: la ficha
            # dice «Correo: …» y no «Anuncio: sys-n3» (29/10).
            "correo": _correo_del_enlace(ficha),
            # El anuncio con el nombre de la escuela si se le puso uno, y el que
            # manda Meta tal cual (congelado al publicar) para el «tal cual».
            "content": nombre_del_anuncio(ficha.get("utm_content", ""), nombres_anuncios),
            "content_meta": limpiar_anuncio(ficha.get("utm_content", "")),
            "term": ficha.get("utm_term", ""),
            "placement": ficha.get("utm_placement", ""),
        },
        "etiquetas": ficha["etiquetas"],
        "fuera_de_metricas": ficha["fuera_de_metricas"],
        "primer_contacto": ficha["primer_contacto"],
        "paginas": paginas_vistas(ficha),
        "admision": proceso_admision(eventos),
        "pagos": pagos,
        "total_pagado_cents": total_pagado,
        "correos": correos,
        "notas": seg.get("notas", []),
        "volver_a_llamar": seg.get("volver_a_llamar"),
        "tareas": tareas,
        "llamadas": llamadas,
        "avance": avance,
        "templada": templada,
        "systeme": crm,
        "linea": linea_de_tiempo(ficha["eventos"], correos, seg.get("notas", []), tareas),
    }
