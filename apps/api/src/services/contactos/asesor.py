"""
«Habla con un asesor»: la ventana de la web que solo pide nombre y teléfono
(27/12/2026, como la de UDIA) y acaba en el WhatsApp de la closer.

Todo el CRM va por correo (la ficha, las notas, el tablero, los pagos) y aquí
no hay correo. Así que a cada teléfono se le da uno PROVISIONAL,
`tel-31612345678@sin-correo.holandesnawar.com`, y la persona es una matrícula
como las demás: se arrastra, se asigna y tiene su ficha. Reglas:

- Si ese teléfono ya es de alguien con correo, se apunta en SU ficha y no se
  crea otra persona.
- Al provisional no se le escribe nunca (`send_email` lo rechaza) y no se le
  crean enlaces de pago ni llamadas hasta tener el de verdad
  (`exigir_correo_de_verdad`): con ese correo se crea la cuenta del alumno.
- El de verdad se pone en la ficha → «Editar». Pasa todo lo suyo al bueno
  (`juntar_correo.mover`), y si ya existía esa ficha, se juntan.

La web avisa dos veces: al dejar el teléfono y al contestar qué busca. Es la
misma línea (`_SE_COMPLETAN` en `contactos.py`). Test `test_asesor.py`.
"""

import re

from sqlalchemy import func, or_
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

KIND = "asesor"
DOMINIO = "sin-correo.holandesnawar.com"
FALTA_CORREO = "Falta su correo: ponlo primero en la ficha, en «Editar»."


def _cifras(telefono: str) -> str:
    return re.sub(r"\D", "", telefono or "")


def correo_provisional(telefono: str) -> str:
    return f"tel-{_cifras(telefono)[:20]}@{DOMINIO}"


def es_provisional(email: str) -> bool:
    return (email or "").strip().lower().endswith(f"@{DOMINIO}")


def exigir_correo_de_verdad(email: str) -> None:
    if es_provisional(email):
        from fastapi import HTTPException

        raise HTTPException(status_code=400, detail=FALTA_CORREO)


async def correo_de_ese_telefono(telefono: str, db_session: AsyncSession) -> str:
    """El correo de quien ya dejó ese teléfono (el último), o "". Se busca por
    las 8 últimas cifras y luego se compara entero, con o sin el prefijo."""
    from src.db.contact_event import ContactEvent
    from src.db.enrollment_request import EnrollmentRequest

    buscado = _cifras(telefono)
    if len(buscado) < 8:
        return ""

    def limpia(columna):
        for x in (" ", "-", ".", "(", ")"):
            columna = func.replace(columna, x, "")
        return columna

    def el_mismo(otro: str) -> bool:
        a, b = _cifras(otro), buscado
        if a.startswith("00"):
            a = a[2:]
        # «0612345678» y «31612345678» son el mismo: sin prefijo lleva un 0.
        return a == b or (a.startswith("0") and len(a) >= 9 and b.endswith(a[1:]))

    candidatos: list[tuple[str, str]] = []
    for M in (ContactEvent, EnrollmentRequest):
        for email, tel, cuando in (
            await db_session.execute(
                select(M.email, M.phone, M.created_at)
                .where(limpia(M.phone).like(f"%{buscado[-8:]}"))
                .where(or_(M.email != "", M.email.is_not(None)))  # type: ignore[attr-defined]
                .order_by(M.id.desc())  # type: ignore[attr-defined]
                .limit(50)
            )
        ).all():
            if email and not es_provisional(email) and el_mismo(tel or ""):
                candidatos.append((str(cuando or ""), str(email).strip().lower()))
    return max(candidatos)[1] if candidatos else ""


async def dejar_datos(datos: dict, db_session: AsyncSession) -> dict:
    """Apunta a la persona (o lo que busca, en el segundo aviso)."""
    from src.db.contact_event import ContactEventCreate
    from src.services.contactos.contactos import _empezado_reciente, limpiar_telefono, registrar_evento

    nombre = " ".join(str(datos.get("nombre") or "").split())[:120]
    telefono = limpiar_telefono(datos.get("telefono") or "")
    cifras = _cifras(telefono)
    if not nombre or not 8 <= len(cifras) <= 15:
        raise ValueError("Falta el nombre o el teléfono no vale")
    email = await correo_de_ese_telefono(telefono, db_session) or correo_provisional(telefono)
    busca = " ".join(str(datos.get("busca") or "").split())[:160]
    nueva = await _empezado_reciente(email, db_session, KIND) is None
    fila = await registrar_evento(
        ContactEventCreate(
            email=email,
            kind=KIND,
            first_name=nombre,
            phone=telefono,
            source="web",
            recorrido=list(datos.get("recorrido") or [])[-12:],
            referrer=str(datos.get("referrer") or ""),
            extra={"busca": busca} if busca else {},
            **{c: str(datos.get(c) or "") for c in ("utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "utm_placement")},
        ),
        db_session,
    )
    if nueva:
        try:
            from src.services.avisos_movil.avisos_movil import avisar_admins_sin_esperar

            avisar_admins_sin_esperar(
                "🆕 Quiere hablar con un asesor",
                f"{nombre} · {telefono}",
                "/dash/estadisticas?tab=matriculas",
                clave=f"asesor:{email}",
            )
        except Exception:  # noqa: BLE001
            pass
    return {"ok": True, "id": fila.id}


async def poner_correo(antes: str, nuevo: str, autor: str, db_session: AsyncSession) -> str:
    """El correo de verdad de una ficha provisional: pasa todo lo suyo."""
    from src.services.contactos.juntar_correo import mover

    bueno = (nuevo or "").strip().lower()
    if not es_provisional(antes):
        raise ValueError("El correo de esta persona no se cambia aquí")
    if es_provisional(bueno) or not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]{2,}", bueno):
        raise ValueError("Ese correo no parece bien escrito")
    await mover(antes, bueno, db_session, por=autor)
    return bueno
