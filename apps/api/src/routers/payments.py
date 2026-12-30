"""Public endpoints driving Stripe checkout + webhook for the formación."""

import logging
from typing import Annotated, Optional
from urllib.parse import quote

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from fastapi.responses import RedirectResponse
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.enrollment import EnrollmentCreate, EnrollmentIntentResponse, EnrollmentResponse
from src.db.enrollment_request import EnrollmentRequestCreate
from src.services.payments.solicitudes import crear_solicitud
from src.services.payments.payments import (
    create_formacion_checkout_session,
    enroll_and_checkout,
    enroll_and_checkout_session,
    enroll_and_payment_intent,
    ensure_matricula_abierta,
    get_seat_status,
    process_webhook_event,
)
from src.services.security.rate_limiting import check_enroll_rate_limit
from src.services.utils.pagina_aviso import pagina_aviso


logger = logging.getLogger(__name__)


router = APIRouter()


def _enforce_enroll_rate_limit(request: Request) -> None:
    """5/hour/IP. Returns 429 with a Retry-After header when exhausted so
    the client (matrícula form on holandesnawar.com) can surface a useful
    message and Cloudflare will honour the backoff."""
    is_allowed, retry_after = check_enroll_rate_limit(request)
    if not is_allowed:
        raise HTTPException(
            status_code=429,
            detail="Demasiados intentos. Vuelve a probar en unos minutos.",
            headers={"Retry-After": str(max(1, retry_after))},
        )


def venta_por_la_web() -> bool:
    """¿Se puede comprar sin un enlace del equipo? De serie, no."""
    import os

    return (os.environ.get("LEARNHOUSE_VENTA_WEB") or "").strip().lower() in ("si", "sí")


def solo_con_enlace() -> None:
    """Cierra las rutas que abren un pago a cualquiera (27/12/2026).

    Cobraban 435 € mientras los enlaces del panel cobran 597 €, y se llegaba a
    ellas desde el «Cambiar» de la propia caja. Los enlaces del equipo no pasan
    por aquí: van por `/pagar/{token}` y `/reserva/{token}`. Para volver a
    vender desde la web, `LEARNHOUSE_VENTA_WEB=si`, y antes mirar el precio
    (`precio_base_cents`).
    """
    if not venta_por_la_web():
        raise HTTPException(
            status_code=403,
            detail="La matrícula se hace con un asesor. Escríbenos y te mandamos tu enlace de pago.",
        )


def _es_la_web(request: Request) -> bool:
    """La cabecera X-Web-Token coincide con LEARNHOUSE_WEB_TOKEN. Sin la
    variable puesta, nunca: si no, cualquiera se saltaría el tope."""
    import hmac
    import os

    esperado = (os.environ.get("LEARNHOUSE_WEB_TOKEN") or "").strip()
    dado = (request.headers.get("X-Web-Token") or "").strip()
    return bool(esperado and dado and hmac.compare_digest(dado, esperado))


@router.post(
    "/enroll",
    dependencies=[Depends(solo_con_enlace)],
    response_model=EnrollmentResponse,
    summary="Save the enrollment intent + open a pre-filled Stripe Checkout.",
)
async def api_enroll(
    data: EnrollmentCreate,
    request: Request,
    db_session: AsyncSession = Depends(get_db_session),
):
    _enforce_enroll_rate_limit(request)
    url = await enroll_and_checkout(data, db_session)
    return EnrollmentResponse(checkout_url=url)


@router.post(
    "/enroll-intent",
    dependencies=[Depends(solo_con_enlace)],
    response_model=EnrollmentIntentResponse,
    summary="Guarda la matrícula y abre la sesión de pago embebida de Stripe.",
    description=(
        "El comprador se queda en la página de pago de la escuela; la caja de "
        "pago la pinta Stripe dentro de ella. Devuelve el `client_secret` de la "
        "sesión, la clave pública y la `payment_url` a la que redirigir.\n\n"
        "El nombre de la ruta se mantiene a propósito: la landing solo lee "
        "`payment_url`, así que el cambio de PaymentIntent a sesión de pago no "
        "la afecta."
    ),
)
async def api_enroll_intent(
    data: EnrollmentCreate,
    request: Request,
    db_session: AsyncSession = Depends(get_db_session),
):
    """
    Sesión de pago, no PaymentIntent.

    Con PaymentIntent, Stripe manda un recibo escueto y no emite factura: había
    que fabricarla a mano después del cobro, y esa pieza falló de tres formas
    distintas y todas invisibles. Con la sesión, `invoice_creation` hace que
    Stripe emita la factura numerada y la mande él. Menos código nuestro en el
    camino del dinero es menos sitios donde se rompa en silencio.

    `enroll_and_payment_intent` se queda en el código como vuelta atrás: si
    hubiera que volver, es cambiar esta línea.
    """
    _enforce_enroll_rate_limit(request)
    result = await enroll_and_checkout_session(data, db_session)
    return EnrollmentIntentResponse(**result)


# Los robots que abren un enlace para pintar su vista previa (16/11). Al pegar
# el enlace de pago en WhatsApp, WhatsApp lo abre él solo: eso creaba una
# matrícula «llegó al pago», un cliente de Stripe y, en una reserva, caducaba
# la sesión que la persona tenía abierta. A ellos se les da una página con el
# título y no se crea nada.
_ROBOTS_DE_VISTA_PREVIA = (
    "whatsapp",
    "facebookexternalhit",
    "facebookcatalog",
    "meta-externalagent",
    "telegrambot",
    "slackbot",
    "twitterbot",
    "discordbot",
    "linkedinbot",
    "googlebot",
    "bingbot",
    "applebot",
    "skypeuripreview",
    "pinterest",
    "redditbot",
    "embedly",
    "vkshare",
    "snapchat",
    "viber",
)


def es_robot_de_vista_previa(user_agent: Optional[str]) -> bool:
    ua = (user_agent or "").lower() if isinstance(user_agent, str) else ""
    return any(r in ua for r in _ROBOTS_DE_VISTA_PREVIA)


_PAGINA_VISTA_PREVIA = """<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Pago de la Formación Holandés Nawar Principiante</title>
<meta property="og:title" content="Pago de la Formación Holandés Nawar Principiante">
<meta property="og:description" content="Tu enlace personal para matricularte en la Formación Holandés Nawar Principiante.">
<meta property="og:site_name" content="Holandés Nawar">
<meta name="robots" content="noindex"></head>
<body><h1>Pago de la Formación Holandés Nawar Principiante</h1></body></html>"""


# Quien ya pagó la formación y abre otra vez un enlace de pago (16/11): no se
# le abre la caja, se le manda a entrar en la escuela.
def _pagina_ya_alumna(url: str):
    return pagina_aviso(
        "Ya estás matriculado/a",
        "Tu pago de la formación ya está hecho: no tienes que pagar nada más. Entra en la escuela con tu correo y tu "
        "contraseña. Si no la tienes, mira el correo «Welkom» que te mandamos.",
        "Entrar en la escuela",
        url,
    )


@router.get(
    "/pagar/{token}",
    summary="Abre un enlace de pago personal: crea la sesión y lleva al checkout.",
    description=(
        "Público. El enlace lo crea el equipo desde el panel "
        "(`POST /contactos/org/{id}/enlace-pago`) y lleva los datos firmados. "
        "Al abrirlo se crea la sesión de pago en ese momento (las de Stripe "
        "caducan en 24 h; el enlace dura más) y se redirige al checkout de la "
        "escuela ya rellenado. El cobro sigue el camino de siempre: cuenta, "
        "correo, factura y venta."
    ),
)
async def api_pagar_enlace(
    token: str,
    cuotas: Optional[int] = None,
    db_session: AsyncSession = Depends(get_db_session),
    user_agent: Annotated[Optional[str], Header()] = None,
):
    from fastapi.responses import HTMLResponse

    if es_robot_de_vista_previa(user_agent):
        return HTMLResponse(_PAGINA_VISTA_PREVIA, headers={"X-Robots-Tag": "noindex"})

    from config.config import get_learnhouse_config
    from src.db.enrollment import EnrollmentCreate
    from src.services.payments.enlace import TIPO_PAGAR, tipo_vale, verificar
    from src.services.payments.payments import _academy_url, _formacion_price_id

    datos = verificar(token, get_learnhouse_config().security_config.auth_jwt_secret_key)
    if not datos or not tipo_vale(datos, TIPO_PAGAR) or not datos.get("e"):
        return pagina_aviso(
            titulo="Este enlace|ya no vale.",
            texto="Ha caducado o no está completo. Escríbenos por WhatsApp y te mandamos uno nuevo.",
            status_code=410,
        )
    # Ya pagó la formación: no se abre otra caja (16/11). Las cuotas de un
    # plan las cobra Stripe solo y las señales van por /reserva, así que esto
    # no les afecta.
    from src.services.payments.payments import ya_pago_la_formacion

    if await ya_pago_la_formacion(str(datos.get("e") or ""), db_session):
        return _pagina_ya_alumna(f"{_academy_url()}/login")
    pedido = EnrollmentCreate(
        email=datos["e"],
        first_name=datos.get("f") or "",
        last_name=datos.get("l") or "",
        phone=datos.get("p") or "",
        utm_source="equipo",
        utm_medium="enlace-pago",
        recorrido=["enlace-pago"],
    )
    try:
        if datos.get("pl") == "plazos":
            # El plan de pagos propio (ver plazos.py).
            from src.services.payments.plazos import OPCIONES, a_medida, abrir_plazos

            if datos.get("pv") == 3:
                # A medida (22/10/2026): el equipo fijó el total y el número
                # de pagos; la persona va directa a la caja.
                medida = a_medida(datos.get("pt"), datos.get("pn"), datos.get("p1"))
                if medida is None:
                    raise HTTPException(status_code=400, detail="Este enlace a plazos no está bien hecho")
                resultado = await abrir_plazos(pedido, str(datos.get("a") or ""), db_session, medida=medida)
            elif datos.get("pv") == 2 and cuotas not in OPCIONES:
                # Desde el 20/10 la persona elige 3 o 4 pagos en la página de
                # pago: primero se le enseñan las opciones, y al elegir vuelve
                # aquí con `?cuotas=` y entonces se crea la sesión.
                opciones = ",".join(f"{n}x{t}" for n, t in sorted(OPCIONES.items()))
                nombre = f"{pedido.first_name} {pedido.last_name}".strip()
                return RedirectResponse(
                    url=(
                        f"{_academy_url()}/auth/matricula-formacion-nawar-a0-a1?elegir=plazos"
                        f"&t={quote(token, safe='')}&op={quote(opciones, safe='')}"
                        f"&em={quote(pedido.email, safe='')}&nm={quote(nombre, safe='')}"
                    ),
                    status_code=303,
                )
            else:
                resultado = await abrir_plazos(
                    pedido, str(datos.get("a") or ""), db_session,
                    total_cents=datos.get("pt"), n_cuotas=cuotas if datos.get("pv") == 2 else None,
                )
        else:
            # Los enlaces de antes del 20/10 no llevan `pu` y respetan el precio
            # de entonces (397 €) hasta caducar; los nuevos cobran el que llevan
            # firmado (435 € hasta el 01/11/2026; 597 € desde entonces, el del
            # panel).
            try:
                pu = int(datos.get("pu") or 0)
            except (TypeError, ValueError):
                pu = 0
            resultado = await enroll_and_checkout_session(
                pedido, db_session,
                precio_id="" if datos.get("pu") else _formacion_price_id(),
                precio_cents=pu if pu >= 50 else 0,
            )
    except HTTPException as exc:
        return pagina_aviso(
            titulo="Ya está|en marcha." if exc.status_code == 409 else "Ahora mismo|no se puede pagar.",
            texto=f"{exc.detail}. Escríbenos por WhatsApp y lo vemos.",
            status_code=exc.status_code,
        )
    return RedirectResponse(url=resultado["payment_url"], status_code=303)


@router.get("/resto/{token}", summary="El resto tras un pago adelantado: guarda la tarjeta, hoy no cobra nada.")
async def api_pagar_resto(
    token: str,
    db_session: AsyncSession = Depends(get_db_session),
    user_agent: Annotated[Optional[str], Header()] = None,
):
    """Público (30/12/2026, services/payments/pago_adelantado.py)."""
    from fastapi.responses import HTMLResponse

    if es_robot_de_vista_previa(user_agent):
        return HTMLResponse(_PAGINA_VISTA_PREVIA, headers={"X-Robots-Tag": "noindex"})

    from src.services.payments.pago_adelantado import abrir

    try:
        url = await abrir(token, db_session)
    except HTTPException as exc:
        titulo = "Ya está|todo listo." if exc.status_code == 409 else (
            "Este enlace|ya no vale." if exc.status_code == 410 else "Ahora mismo|no se puede guardar."
        )
        return pagina_aviso(
            titulo=titulo,
            texto=f"{str(exc.detail).rstrip('. ')}. Si tienes cualquier duda, escríbenos por WhatsApp.",
            status_code=exc.status_code,
        )
    return RedirectResponse(url=url, status_code=303)


@router.get(
    "/reserva/{token}",
    summary="Abre un enlace de señal o de pago a cuenta: crea la sesión y lleva al checkout.",
    description=(
        "Público. Lo crea el equipo desde la ficha (`POST /contactos/org/{id}/reserva/enlace`). "
        "Cobra solo esa parte; el acceso a la escuela se da cuando lo pagado llega al total "
        "(ver services/payments/reservas.py)."
    ),
)
async def api_pagar_reserva(
    token: str,
    db_session: AsyncSession = Depends(get_db_session),
    user_agent: Annotated[Optional[str], Header()] = None,
):
    from fastapi.responses import HTMLResponse

    if es_robot_de_vista_previa(user_agent):
        return HTMLResponse(_PAGINA_VISTA_PREVIA, headers={"X-Robots-Tag": "noindex"})

    from src.services.payments.reservas import abrir_pago

    try:
        url = await abrir_pago(token, db_session)
    except HTTPException as exc:
        titulo = "Ya está|todo pagado." if exc.status_code == 409 else (
            "Este enlace|ya no vale." if exc.status_code == 410 else "Ahora mismo|no se puede pagar."
        )
        detalle = str(exc.detail).rstrip()
        if detalle and detalle[-1] not in ".!?":
            detalle += "."
        return pagina_aviso(
            titulo=titulo,
            texto=f"{detalle} Si tienes cualquier duda, escríbenos por WhatsApp.",
            status_code=exc.status_code,
        )
    return RedirectResponse(url=url, status_code=303)


# ── Financiar por Mollie (24/12/2026): services/payments/mollie.py ─────────
# Las rutas /riverty son las de los primeros pagos: siguen valiendo.


@router.get("/financiar/{token}/metodos", summary="Qué financiaciones hay para ese importe y ese país. Público (enlace firmado).")
async def api_financiar_metodos(token: str, pais: str = "NL", db_session: AsyncSession = Depends(get_db_session)):
    from src.services.payments import mollie

    return {"metodos": await mollie.metodos_del_enlace(token, pais.upper()[:2], db_session)}


@router.post("/financiar/{token}", summary="Crea el pago en Mollie con la dirección y la forma de pago elegida. Público (enlace firmado).")
@router.post("/riverty/{token}", include_in_schema=False)
async def api_financiar_pagar(token: str, request: Request, db_session: AsyncSession = Depends(get_db_session)):
    from src.services.payments import mollie

    try:
        formulario = await request.json()
    except ValueError:
        formulario = {}
    return {"url": await mollie.crear_pago(token, formulario if isinstance(formulario, dict) else {}, db_session)}


@router.get("/financiar/vuelta/{token}", summary="La persona vuelve de Mollie.")
@router.get("/riverty/vuelta/{token}", include_in_schema=False)
async def api_financiar_vuelta(token: str, db_session: AsyncSession = Depends(get_db_session)):
    from src.services.payments import mollie

    return RedirectResponse(url=await mollie.vuelta(token, db_session), status_code=303)


@router.post("/mollie/aviso", summary="Aviso de Mollie. Solo trae el id: el estado se le pregunta a Mollie.")
async def api_mollie_aviso(request: Request, db_session: AsyncSession = Depends(get_db_session)):
    from src.services.payments import mollie

    try:
        pago = str((await request.form()).get("id") or "")
        await mollie.procesar(pago, db_session)
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001 — con un error, Mollie lo vuelve a intentar
        logger.exception("El aviso de Mollie falló")
        raise HTTPException(status_code=503, detail="Vuelve a intentarlo") from exc
    return {"ok": True}


@router.get(
    "/checkout/formacion",
    dependencies=[Depends(solo_con_enlace)],
    summary="Redirect the buyer to a Stripe Checkout Session for the formación.",
    description=(
        "Public endpoint. The external landing's 'Comprar' button can link straight "
        "to this URL — we create the session server-side and 302 to Stripe."
    ),
)
async def api_checkout_formacion(
    request: Request,
    db_session: AsyncSession = Depends(get_db_session),
):
    _enforce_enroll_rate_limit(request)
    await ensure_matricula_abierta(db_session)
    url = await create_formacion_checkout_session()
    return RedirectResponse(url=url, status_code=303)


@router.post(
    "/solicitudes",
    summary="Guarda una solicitud de plaza (el formulario que NO cobra).",
    description=(
        "Público, como el resto del embudo: lo llama holandesnawar.com cuando "
        "alguien deja sus datos en la matrícula sin pago. No toca Stripe ni crea "
        "cuenta: solo guarda el contacto para que salga en Panel → Estadísticas. "
        "El alta en systeme.io la hace la web, que es donde vive la clave del CRM."
    ),
)
async def api_solicitud(
    data: EnrollmentRequestCreate,
    request: Request,
    db_session: AsyncSession = Depends(get_db_session),
):
    # El mismo tope que la matrícula de pago (5/hora/IP): es una escritura
    # pública, y sin esto un script llenaría la lista del panel de basura.
    # Salvo que venga de la web con su clave: todas las peticiones de la web
    # salen de las mismas IP de Vercel, y desde que /agendar es la matrícula
    # (29/09) la sexta persona de una hora se quedaría sin solicitud.
    if not _es_la_web(request):
        _enforce_enroll_rate_limit(request)
    fila = await crear_solicitud(data, db_session)
    return {"ok": True, "id": fila.id}


@router.get(
    "/plazas",
    summary="Plazas de la convocatoria y si la matrícula sigue abierta.",
    description=(
        "Público y sin autenticación: lo consulta la web (holandesnawar.com) para "
        "decidir a dónde mandan los botones y para enseñar 'quedan X plazas'. "
        "Devuelve {abierta, plazas_totales, ocupadas, quedan}; `quedan` es null "
        "cuando no hay tope configurado."
    ),
)
async def api_plazas(db_session: AsyncSession = Depends(get_db_session)):
    return await get_seat_status(db_session)


@router.post(
    "/webhook",
    summary="Stripe webhook receiver — provisions the academy account on payment.",
    description=(
        "Configured in Stripe Dashboard: send `checkout.session.completed`. "
        "Signature is verified against LEARNHOUSE_STRIPE_WEBHOOK_STANDARD_SECRET."
    ),
)
async def api_stripe_webhook(
    request: Request,
    stripe_signature: str = Header(default="", alias="Stripe-Signature"),
    db_session: AsyncSession = Depends(get_db_session),
):
    payload = await request.body()
    return await process_webhook_event(request, payload, stripe_signature, db_session)
