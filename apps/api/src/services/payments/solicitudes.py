"""
Solicitudes de plaza: quien deja sus datos para que le llamemos.

El formulario de la web no cobra nada, así que esto no toca Stripe. Lo único
que hace es guardar el contacto para que salga en Panel → Estadísticas y el
equipo pueda escribirle.

El alta en systeme.io la sigue haciendo la web (que es donde vive la clave del
CRM y la automatización de seguimiento); aquí solo se guarda la copia que el
panel necesita para enseñarla.
"""

import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.enrollment_request import EnrollmentRequest, EnrollmentRequestCreate

logger = logging.getLogger(__name__)


# Dos envíos del mismo correo dentro de esta ventana son la misma persona
# dándole dos veces al botón, no dos solicitudes. Mismo criterio que las
# matrículas sin pagar (`_VENTANA_MISMO_INTENTO` en payments.py).
_VENTANA_MISMO_ENVIO = timedelta(hours=24)


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat()


async def crear_solicitud(
    data: EnrollmentRequestCreate, db_session: AsyncSession
) -> EnrollmentRequest:
    """Guarda la solicitud. Si ese correo ya envió una hace poco, actualiza la
    suya en vez de crear otra: en la lista del panel una persona es una línea."""
    email = str(data.email).strip().lower()

    reciente: Optional[EnrollmentRequest] = None
    try:
        previa = (
            await db_session.execute(
                select(EnrollmentRequest)
                .where(EnrollmentRequest.email == email)
                .order_by(EnrollmentRequest.id.desc())  # type: ignore[attr-defined]
            )
        ).scalars().first()
        if previa is not None and previa.created_at:
            creada = datetime.fromisoformat(previa.created_at)
            if creada.tzinfo is None:
                creada = creada.replace(tzinfo=timezone.utc)
            if datetime.now(timezone.utc) - creada <= _VENTANA_MISMO_ENVIO:
                reciente = previa
    except Exception:
        # Una fecha rara guardada no puede impedir que entre un contacto.
        logger.exception("No se pudo comprobar la solicitud previa de %s", email)

    fila = reciente or EnrollmentRequest(email=email, created_at=_ahora())
    fila.first_name = (data.first_name or "").strip() or fila.first_name
    fila.last_name = (data.last_name or "").strip() or fila.last_name
    fila.phone = (data.phone or "").strip() or fila.phone
    fila.source = (data.source or "web").strip() or "web"
    # El recorrido solo se escribe si viene con algo. Un formulario reenviado
    # sin contexto no debe borrar lo que ya se sabía de esa persona.
    recorrido = ",".join(x for x in (data.recorrido or []) if x)[:400]
    if recorrido:
        fila.recorrido = recorrido
    if (data.referrer or "").strip():
        fila.referrer = data.referrer.strip()[:120]
    for campo in ("utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_placement"):
        valor = (getattr(data, campo, "") or "").strip()
        if valor:
            setattr(fila, campo, valor[:120])

    db_session.add(fila)
    await db_session.commit()
    await db_session.refresh(fila)
    if reciente is None:
        # Aviso en el móvil del administrador (29/11/2026, en pruebas).
        try:
            from src.services.avisos_movil.avisos_movil import avisar_admins_sin_esperar

            nombre = " ".join(x for x in (fila.first_name, fila.last_name) if x).strip() or email
            por = _POR_DONDE.get((fila.source or "").strip(), "")
            avisar_admins_sin_esperar(
                "🆕 Matrícula nueva",
                f"{nombre}{' · ' + por if por else ''}",
                "/dash/estadisticas?tab=matriculas",
                clave=f"matricula:{email}",
            )
        except Exception:  # noqa: BLE001
            pass
    return fila


#: Por dónde llegó, para el aviso del móvil.
_POR_DONDE = {
    "admision": "proceso de admisión",
    "llamada": "pidió una llamada",
    "web": "formulario de la web",
    "ads": "anuncio",
}


#: Cómo se llama en cristiano cada página por la que pudo pasar.
_NOMBRES = {
    "home": "el inicio de la web",
    "agendar": "la página de agendar llamada",
    "admision": "el proceso de admisión (el vídeo)",
    "admision-preguntas": "las preguntas del proceso de admisión",
    "landing": "la página de la formación (sin precio)",
    "landing-precio": "la página de la formación CON el precio",
    "landing-metodo": "la página que explica la formación, para anuncios (sin precio)",
    # 07/10: el embudo del anuncio de Facebook/Instagram (nawar-web
    # /formacion-nawar-fb, antes /formacion/v2 = "landing-metodo").
    "anuncio-fb": "la página del anuncio de Facebook e Instagram (sin precio)",
    # 09/10: la misma página con la barra y el pie de la web (nawar-web
    # /formacion), para quien llega desde la web y no desde el anuncio.
    "formacion-web": "la página de la formación de la web (sin precio)",
    # 09/10: las otras dos puertas de la web a /formacion.
    "vision": "la página Nuestra visión",
    "blog": "el blog",
    "matricula-pago": "el formulario de matrícula con pago (enseña el precio)",
    "guia-bases": "la guía de las bases",
    "gracias-bases": "la descarga de la guía de las bases",
    "guia-hebben": "la guía hebben/zijn",
    "gracias-hebben": "la descarga de la guía hebben/zijn",
    "reto": "la página del reto de 7 días",
    "enlace-pago": "un enlace de pago que le mandó el equipo",
    # Black Friday 2026 (28/10): el ebook a 1 € (orgánico y anuncio), la
    # página de la formación de Black Friday y su formulario de llamada.
    "bf-ebook": "la página del ebook de Black Friday",
    "bf-ebook-ads": "la página del ebook de Black Friday, desde el anuncio",
    "black-friday": "la página de Black Friday de la formación (sin precio)",
    "bf-admision": "el formulario de llamada de Black Friday",
    "bf-desbloquear": "el formulario para desbloquear la oferta de Black Friday",
}

#: La única página que enseña la cifra. Si no pasó por aquí, no ha visto nunca
#: el precio, y ese es el dato que cambia cómo se le escribe.
_CON_PRECIO = "landing-precio"


def resumen_del_lead(recorrido: str, referrer: str, source: str) -> dict:
    """De la lista de páginas a las dos frases que se leen en el panel.

    Función pura a propósito: es la que decide qué se le dice al usuario y no
    depende de la base de datos, así que se puede razonar y probar sola.

    `vio_precio` es lo importante. Con él, el mensaje empieza por el precio y
    la garantía; sin él, hay que contarle antes qué es la formación, porque
    puede haber dejado sus datos sin saber siquiera cuánto cuesta.
    """
    pasos = [p for p in (recorrido or "").split(",") if p]
    vio_precio = _CON_PRECIO in pasos or "matricula-pago" in pasos

    if pasos:
        entrada = _NOMBRES.get(pasos[0], pasos[0])
        # Si aterrizó directamente en un formulario (desde Instagram, un
        # anuncio, un correo…), la web de origen dice más que el formulario.
        if referrer:
            entrada = f"{entrada}, llegando desde {referrer}"
    elif referrer:
        entrada = referrer
    elif source == "ads":
        # Sin recorrido y del formulario de anuncios: lo más probable es que
        # aterrizara directamente ahí, que es lo que hace el tráfico de pago.
        entrada = "el anuncio"
    else:
        entrada = ""

    camino = " → ".join(_NOMBRES.get(p, p) for p in pasos)

    return {
        "vino_de": entrada,
        "vio_precio": vio_precio,
        "camino": camino,
        "pasos": pasos,
    }


async def listar_solicitudes(db_session: AsyncSession, limite: int = 100) -> list[dict]:
    """Las solicitudes para el panel: las pendientes primero, luego las ya
    atendidas, y dentro de cada grupo la más reciente arriba."""
    filas = (
        await db_session.execute(
            select(EnrollmentRequest)
            .order_by(EnrollmentRequest.id.desc())  # type: ignore[attr-defined]
            .limit(limite)
        )
    ).scalars().all()

    salida = [
        {
            "id": f.id,
            "name": f"{f.first_name or ''} {f.last_name or ''}".strip(),
            "email": f.email,
            "phone": f.phone or "",
            "source": f.source or "web",
            **resumen_del_lead(f.recorrido or "", f.referrer or "", f.source or "web"),
            "created_at": f.created_at or "",
            "contacted_at": f.contacted_at or "",
        }
        for f in filas
    ]
    salida.sort(key=lambda s: (bool(s["contacted_at"]), ), reverse=False)
    return salida


async def marcar_contactada(
    request_id: int, contactada: bool, db_session: AsyncSession
) -> Optional[dict]:
    """Marca (o desmarca) una solicitud como ya atendida."""
    fila = (
        await db_session.execute(
            select(EnrollmentRequest).where(EnrollmentRequest.id == request_id)
        )
    ).scalars().first()
    if fila is None:
        return None

    fila.contacted_at = _ahora() if contactada else ""
    db_session.add(fila)
    await db_session.commit()
    return {"id": fila.id, "contacted_at": fila.contacted_at}


async def borrar_solicitud(request_id: int, db_session: AsyncSession) -> bool:
    """Borra una solicitud de verdad. Es para las de prueba: una solicitud no
    lleva cobro detrás, así que no se pierde nada que haya que cuadrar. Para
    quitar de la vista a alguien real está "Hecho", que no borra."""
    fila = (
        await db_session.execute(
            select(EnrollmentRequest).where(EnrollmentRequest.id == request_id)
        )
    ).scalars().first()
    if fila is None:
        return False
    await db_session.delete(fila)
    await db_session.commit()
    return True


async def descartar_matricula(email: str, db_session: AsyncSession) -> int:
    """Quita de las listas a quien llegó al pago sin terminar (casi siempre
    una prueba propia). NO borra: pasa sus filas sin pagar a `descartada`,
    que ni sale en Matrículas nuevas ni cuenta en el embudo. Las pagadas no se
    tocan nunca. Devuelve cuántas filas cambió."""
    from src.db.enrollment import Enrollment

    clave = (email or "").strip().lower()
    if not clave:
        return 0
    filas = (
        await db_session.execute(select(Enrollment).where(Enrollment.status == "pending"))
    ).scalars().all()
    cambiadas = 0
    for f in filas:
        if (f.email or "").strip().lower() == clave:
            f.status = "descartada"
            db_session.add(f)
            cambiadas += 1
    if cambiadas:
        await db_session.commit()
    return cambiadas
