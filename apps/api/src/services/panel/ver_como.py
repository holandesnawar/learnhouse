"""
«Ver como» un alumno (08/11/2026).

Pedido: "ver la escuela como la ve un alumno concreto, sin tener que entrar
con su contraseña; un botón «Ver como Marta» en Organizar → Alumnos".

Cómo funciona, de punta a punta:

1. El administrador pulsa «Ver como» en Organizar → Alumnos. La pantalla
   llama a la ruta de Next `/api/auth/ver-como` (app/api/auth/ver-como).
2. Esa ruta pide aquí (`entrada`) una sesión del alumno, guarda la sesión
   del administrador aparte (cookies `LH_vercomo_*`, solo del servidor) y pone
   la del alumno. La escuela se recarga y se ve exactamente como la ve él:
   sus grupos, sus clases, su progreso.
3. Arriba sale una franja «Estás viendo la escuela como Marta · Volver a mi
   cuenta». Volver (`/api/auth/ver-como/salir`) devuelve la sesión del
   administrador. Cerrar sesión desde el perfil también vuelve.

Lo que protege:

- **Solo mirar.** La sesión lleva `ver_como` (el id del administrador) y
  `get_current_user` (security/auth.py) rechaza todo lo que no sea leer: no
  se publica, no se marca nada como hecho, no cuentan visitas. El alumno no
  se entera de nada.
- **Solo a cuentas de alumno.** Pide un administrador de esta escuela o, desde
  el 30/12/2026, el monitor («que Miguel vea lo que ve el alumno»). La cuenta a
  mirar, alumno (rol 4) y nada más: nunca otro administrador, un profe ni un closer.
- **El monitor no ve ni dinero ni lo privado** (`PRIVADO`): los mensajes del
  alumno con el equipo, sus solicitudes privadas y todo lo de pagos le dan 403
  (`security/auth.py`), y `/student/acceso` no le dice cuánto debe. La sesión lo
  lleva escrito (`ver_como_monitor`): no depende de la pantalla.
- **Dura 2 horas** y no se puede alargar (no hay refresco).
- **Salir no cierra las sesiones del alumno de verdad** (routers/auth.py,
  logout).
"""

from datetime import timedelta

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.user_organizations import UserOrganization
from src.db.users import User
from src.security.auth import create_access_token
from src.security.rbac.constants import STUDENT_ROLE_ID

DURACION = timedelta(hours=2)

#: Lo que el monitor no puede leer mientras mira como un alumno.
PRIVADO = ("/api/v1/messages", "/api/v1/soporte", "/api/v1/payments")


def es_privado(ruta: str) -> bool:
    """Pura. Vale la ruta y todo lo que cuelga de ella."""
    limpia = (ruta or "").rstrip("/")
    return any(limpia == p or limpia.startswith(p + "/") for p in PRIVADO)


async def entrada(org_id: int, admin_id: int, user_id: int, db_session: AsyncSession, monitor: bool = False) -> dict:
    """La sesión de solo mirar. `admin_id`: quien mira (`monitor` si no es administrador)."""
    if user_id == admin_id:
        return {"ok": False, "motivo": "Esa es tu propia cuenta."}
    filas = (
        await db_session.execute(
            select(UserOrganization).where(UserOrganization.user_id == user_id, UserOrganization.org_id == org_id)
        )
    ).scalars().all()
    roles = {f.role_id for f in filas}
    if not roles:
        return {"ok": False, "motivo": "Esa persona no es de esta escuela."}
    if roles != {STUDENT_ROLE_ID}:
        return {"ok": False, "motivo": "Solo se puede ver la escuela como un alumno."}
    user = (await db_session.execute(select(User).where(User.id == user_id))).scalars().first()
    if not user or not user.email:
        return {"ok": False, "motivo": "No se encuentra la cuenta."}
    datos = {"sub": user.email, "ver_como": admin_id}
    if monitor:
        datos["ver_como_monitor"] = True
    token = create_access_token(datos, expires_delta=DURACION)
    nombre = " ".join(x for x in [user.first_name or "", user.last_name or ""] if x).strip() or user.username or user.email
    return {"ok": True, "access_token": token, "nombre": nombre, "segundos": int(DURACION.total_seconds())}
