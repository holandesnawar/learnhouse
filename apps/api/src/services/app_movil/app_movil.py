"""
Lo que la escuela le da a su APP (iPhone y Android, 14/12/2026; el marco
nativo vive en `apps/movil`).

1) BORRAR MI CUENTA. Apple no acepta una app con cuentas que no deje borrarlas
   desde dentro (y el RGPD lo pide igual). Solo en la app (Mi cuenta → «Borrar
   mi cuenta»), con la contraseña para que no sea un toque sin querer:
   - Se borra lo que ha hecho en la escuela (`borrar_datos.py`, 22/12/2026), su
     enlace con la escuela, la cuenta y sus
     móviles con avisos.
   - NO se tocan los pagos ni las facturas (van por correo en `enrollment` y en
     Stripe y hay que guardarlos por ley) ni un plan a plazos: por eso sale un
     correo a los administradores, para que lo miren (y, si hace falta,
     cancelen el plan en Stripe).
   - Las cuentas del equipo (administradores, profes, closers) no se borran
     así: se borran desde el panel (que nadie se quede sin acceso a la escuela
     por un toque en el móvil).

2) LOS ARCHIVOS DE LOS ENLACES («universal links» / «app links»): para que un
   enlace a app.holandesnawar.com en un correo abra la app y no el navegador.
   Apple y Google los piden en `/.well-known/…` (nginx los pasa aquí). Salen de
   dos variables que no son secretas: `LEARNHOUSE_APPLE_TEAM_ID` (10 letras) y
   `LEARNHOUSE_ANDROID_SHA256` (la huella de la firma, separadas por coma si
   hay varias). Sin ellas, 404: el enlace abre el navegador, como hasta ahora.
"""

from __future__ import annotations

import logging
import os
import re

from fastapi import HTTPException
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

APP_ID = "com.holandesnawar.escuela"
#: Lo que NO abre la app aunque sea de la escuela: lo de pagar y lo del panel
#: de los alumnos que no se usa en el móvil.
RUTAS_FUERA = [
    "/auth/matricula-formacion-nawar-a0-a1*",
    "/auth/primera-semana*",
    "/signup*",
    "/store*",
    "/api/*",
    "/content/*",
    "/dash/*",
]


def team_id() -> str:
    t = (os.environ.get("LEARNHOUSE_APPLE_TEAM_ID") or "").strip().upper()
    return t if re.fullmatch(r"[A-Z0-9]{10}", t) else ""


def huellas_android() -> list[str]:
    crudo = os.environ.get("LEARNHOUSE_ANDROID_SHA256") or ""
    salida = []
    for h in re.split(r"[,\s]+", crudo.strip()):
        h = h.strip().upper()
        if re.fullmatch(r"([0-9A-F]{2}:){31}[0-9A-F]{2}", h):
            salida.append(h)
    return salida


def apple_app_site_association() -> dict | None:
    t = team_id()
    if not t:
        return None
    componentes = [{"/": r, "exclude": True} for r in RUTAS_FUERA] + [{"/": "/*"}]
    # `webcredentials` (18/12/2026): que el llavero del iPhone ofrezca en la
    # app las contraseñas guardadas de la escuela (con Face ID).
    return {
        "applinks": {"details": [{"appIDs": [f"{t}.{APP_ID}"], "components": componentes}]},
        "webcredentials": {"apps": [f"{t}.{APP_ID}"]},
    }


def assetlinks() -> list | None:
    huellas = huellas_android()
    if not huellas:
        return None
    return [
        {
            "relation": ["delegate_permission/common.handle_all_urls"],
            "target": {"namespace": "android_app", "package_name": APP_ID, "sha256_cert_fingerprints": huellas},
        }
    ]


async def borrar_mi_cuenta(request, user, contrasena: str, db_session: AsyncSession) -> dict:
    from src.db.user_organizations import UserOrganization
    from src.db.users import User
    from src.security.rbac.constants import STUDENT_ROLE_ID
    from src.security.security import security_verify_password

    fila = (await db_session.execute(select(User).where(User.id == user.id))).scalars().first()
    if fila is None:
        raise HTTPException(status_code=404, detail="Esa cuenta ya no existe")
    if not contrasena or not security_verify_password(contrasena, fila.password or ""):
        raise HTTPException(status_code=403, detail="La contraseña no es correcta")
    if getattr(fila, "is_superadmin", False):
        raise HTTPException(status_code=403, detail="Esta cuenta no se puede borrar desde la app")
    enlaces = (await db_session.execute(select(UserOrganization).where(UserOrganization.user_id == fila.id))).scalars().all()
    if any(int(e.role_id or 0) != STUDENT_ROLE_ID for e in enlaces):
        raise HTTPException(
            status_code=403,
            detail="Las cuentas del equipo no se borran desde la app. Escríbenos a info@holandesnawar.com.",
        )
    nombre = " ".join(x for x in [fila.first_name or "", fila.last_name or ""] if x).strip() or fila.username or ""
    correo = fila.email or ""
    uuid = fila.user_uuid or ""
    from sqlalchemy import delete as sql_delete

    from src.services.app_movil.borrar_datos import anonimizar_consultas, borrar_datos, quitar_archivos

    archivos = await borrar_datos(int(fila.id or 0), db_session)
    await db_session.execute(sql_delete(User).where(User.id == fila.id))  # type: ignore[arg-type]
    await db_session.commit()
    quitar_archivos(archivos, uuid)
    from src.services.soporte.soporte import _en_segundo_plano

    _en_segundo_plano(anonimizar_consultas(correo))
    logger.info("App: una cuenta de alumno se ha borrado desde la app")
    _avisar_a_los_administradores(nombre, correo)
    return {"ok": True}


def _avisar_a_los_administradores(nombre: str, correo: str) -> None:
    import html as _html

    from src.services.soporte.soporte import _en_segundo_plano

    async def _hacer() -> None:
        try:
            from src.core.events.database import _async_session_factory
            from src.services.contactos.llamadas import emails_de_administradores
            from src.services.email.utils import en_hilo
            from src.services.users.emails import ACADEMY_URL, send_news_email

            async with _async_session_factory() as db_session:
                destinos = await emails_de_administradores(db_session)
            cuerpo = (
                f"<p><b>{_html.escape(nombre or 'Un alumno')}</b> ({_html.escape(correo)}) ha borrado su cuenta desde la app de la escuela.</p>"
                "<p>Ya no puede entrar y su progreso se ha borrado. Sus pagos y facturas se conservan.</p>"
                "<p><b>Si pagaba a plazos</b>, los cobros siguen en Stripe: míralo en Pagos a plazos y cancela el plan si hace falta.</p>"
            )
            for destino in destinos:
                try:
                    await en_hilo(
                        send_news_email,
                        destino,
                        name="equipo",
                        title=f"Un alumno ha borrado su cuenta: {nombre or correo}"[:120],
                        body_html=cuerpo,
                        cta_label="Ver Pagos a plazos",
                        cta_url=f"{ACADEMY_URL}/dash/estadisticas?tab=plazos",
                    )
                except Exception:  # noqa: BLE001
                    logger.warning("App: no se pudo avisar por correo a un administrador")
        except Exception as e:  # noqa: BLE001
            logger.warning("App: aviso de cuenta borrada: %s", e)

    _en_segundo_plano(_hacer())
