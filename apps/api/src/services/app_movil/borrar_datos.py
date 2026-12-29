"""
Borrar de verdad lo de un alumno cuando borra su cuenta (22/12/2026).

1. Lo que cuelga de `user` por clave ajena. Los modelos dicen ON DELETE
   CASCADE, pero en tablas creadas antes de que se añadiera esa regla la base
   de datos no la tiene y borrar la cuenta daría un error. Así que se borra a
   mano, de abajo arriba, siguiendo las relaciones de los propios modelos
   (`_vaciar`): lo que se borraría en cascada, se borra; lo que se queda sin
   dueño (SET NULL), se queda sin dueño.
2. Las tablas de la escuela que guardan `user_id` sin clave ajena
   (`_SUELTAS`), con sus archivos (notas de voz, vídeo y foto de la reseña).
   **Una tabla nueva con cosas de un alumno: añadirla ahí.**

Se quedan a propósito: pagos y facturas (la ley), los reportes de moderación
(sin su nombre visible) y lo de Contactos de antes de matricularse. Las
consultas del tablón se quedan SIN su nombre (`anonimizar_consultas`): la
respuesta sigue sirviendo a los demás.
"""

import logging
import shutil
from pathlib import Path

from sqlalchemy import delete, or_, select, update
from sqlmodel import SQLModel
from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

CONTENT_DIR = Path("content")

# (tabla, columnas que llevan el id de la persona, columnas con un archivo)
_SUELTAS: list[tuple[str, tuple[str, ...], tuple[str, ...]]] = [
    ("tarea_entrega", ("user_id",), ("audio", "correccion_audio")),
    # El reto de la semana (23/12/2026): sus archivos y su chat, en `borrar_datos`.
    ("opdracht_entrega", ("user_id",), ()),
    ("resena", ("user_id",), ("video", "foto")),
    ("soporte_solicitud", ("user_id",), ()),
    ("consulta_mensaje", ("user_id",), ()),
    ("prod_comentario", ("user_id",), ()),
    ("sala_presencia", ("user_id",), ()),
    ("guardado", ("user_id",), ()),
    ("novedad_leida", ("user_id",), ()),
    ("moderacion_bloqueo", ("user_id", "bloqueado_id"), ()),
    ("modulo_abierto", ("user_id",), ()),
    ("drip_email_sent", ("user_id",), ()),
    ("ejercicio_aviso", ("user_id",), ()),
    ("seguimiento_alumno", ("user_id",), ()),
    ("seguimiento_contacto", ("user_id",), ()),
    ("seguimiento_paso", ("user_id",), ()),
    ("pausa_formacion", ("user_id",), ()),
    ("acceso_persona", ("user_id",), ()),
    ("cierre_alumno", ("user_id",), ()),
    ("code_submission", ("user_id",), ()),
    ("aviso_movil", ("user_id",), ()),
    ("aviso_movil_pref", ("user_id",), ()),
    ("aviso_movil_enviado", ("user_id",), ()),
    ("aviso_movil_cola", ("user_id",), ()),
]


def _archivo(relativa: str) -> Path | None:
    """Solo archivos dentro de content/privado/."""
    if not relativa or not str(relativa).startswith("privado/"):
        return None
    base = CONTENT_DIR.resolve()
    ruta = (base / relativa).resolve()
    return ruta if ruta.is_relative_to(base / "privado") else None


async def _vaciar(tabla, condicion, db_session: AsyncSession, camino: tuple[str, ...] = ()) -> None:
    """Borra de `tabla` lo que cumple `condicion`, y antes lo que cuelga de eso."""
    if tabla.name in camino or len(camino) > 8:
        return
    for hija in SQLModel.metadata.sorted_tables:
        for fk in hija.foreign_keys:
            if fk.column.table is not tabla:
                continue
            suyas = fk.parent.in_(select(fk.column).where(condicion))
            if (fk.ondelete or "").upper() == "SET NULL" or (not fk.ondelete and fk.parent.nullable):
                await db_session.execute(update(hija).where(suyas).values({fk.parent.name: None}))
            else:
                await _vaciar(hija, suyas, db_session, camino + (tabla.name,))
    if tabla.name != "user":
        await db_session.execute(delete(tabla).where(condicion))


async def borrar_datos(user_id: int, db_session: AsyncSession) -> list[Path]:
    """Borra lo suyo (sin confirmar la transacción) y devuelve los archivos que
    hay que quitar del disco DESPUÉS de confirmar."""
    archivos: list[Path] = []
    # El reto de la semana: las grabaciones van dentro de un JSON y el chat
    # cuelga de la entrega, así que se quitan antes que la propia entrega.
    from src.db.opdracht import OpdrachtEntrega, OpdrachtMensaje
    from src.services.opdracht.opdracht import archivos_de

    archivos += [r for r in (_archivo(v) for v in await archivos_de(user_id, db_session)) if r is not None]
    await db_session.execute(
        delete(OpdrachtMensaje).where(OpdrachtMensaje.entrega_id.in_(select(OpdrachtEntrega.id).where(OpdrachtEntrega.user_id == user_id)))  # type: ignore
    )
    for nombre, columnas, con_archivo in _SUELTAS:
        t = SQLModel.metadata.tables.get(nombre)
        if t is None:
            continue
        suyo = or_(*[t.c[c] == user_id for c in columnas if c in t.c])
        if con_archivo:
            for fila in (await db_session.execute(select(*[t.c[c] for c in con_archivo]).where(suyo))).all():
                archivos += [r for r in (_archivo(v or "") for v in fila) if r is not None]
        await db_session.execute(delete(t).where(suyo))
    usuarios = SQLModel.metadata.tables["user"]
    # Su permiso de publicidad va por correo (services/stats/meta_compras.py).
    from src.services.stats.meta_compras import borrar_permiso

    correo = (await db_session.execute(select(usuarios.c.email).where(usuarios.c.id == user_id))).scalar()
    await borrar_permiso(correo or "", db_session)
    await _vaciar(usuarios, usuarios.c.id == user_id, db_session)
    return archivos


def quitar_archivos(archivos: list[Path], user_uuid: str) -> None:
    for ruta in archivos:
        try:
            ruta.unlink(missing_ok=True)
        except OSError:
            logger.warning("Un archivo de una cuenta borrada no se ha podido quitar")
    # Su foto y sus notas de voz de Mensajes: content/users/<uuid>/
    uuid = str(user_uuid or "")
    if uuid and "/" not in uuid and ".." not in uuid:
        shutil.rmtree(CONTENT_DIR / "users" / uuid, ignore_errors=True)


async def anonimizar_consultas(correo: str) -> None:
    """Sus consultas del tablón (Supabase) se quedan sin nombre ni correo."""
    from src.services.consultas.admin import _llamar

    for c in {correo, correo.strip().lower()} - {""}:
        try:
            r = await _llamar(
                "PATCH",
                params={"author_email": f"eq.{c}"},
                json={"author_name": "Antiguo alumno", "author_email": ""},
            )
            if r.status_code >= 400:
                logger.warning("Las consultas de una cuenta borrada siguen con su nombre (%s)", r.status_code)
        except Exception:  # noqa: BLE001
            logger.warning("No se pudo quitar el nombre de las consultas de una cuenta borrada")
