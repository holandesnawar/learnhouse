"""
Las presentaciones de los alumnos, de chat a tablón (09/11/2026).

Pedido: "activa el diseño nuevo con los mensajes de los alumnos de
presentaciones ya como posts… con cuidado".

Cómo es por dentro (estudiado antes de tocar nada): los mensajes del chat y
las publicaciones del tablón son la MISMA tabla (`discussion`), y lo único que
decide cómo se pinta un canal es `community.kind` ("chat" o "posts"). Así que
pasar el canal a tablón es cambiar esa columna y nada más:

- **No se toca ni se borra ningún mensaje.** Cada mensaje sale como una
  publicación con su foto y su audio; las respuestas en hilo (`threadParent`
  dentro del contenido) salen debajo de su presentación como respuestas
  (ChannelPosts / DiscussionDetail), no como publicaciones sueltas.
- **Se hace UNA vez** (`_MARCA` en org_config `migraciones`), al arrancar, solo
  con los canales que se llaman como de presentaciones (`es_de_presentaciones`)
  y que siguen siendo chat. Si después alguien lo devuelve a chat, no se vuelve
  a cambiar solo.
- **Vuelta atrás**: `UPDATE community SET kind='chat' WHERE community_uuid IN
  (…)` con los uuid que guarda la marca. Los mensajes siguen ahí.
- Nunca rompe el arranque: cualquier fallo queda en el registro.
"""

from __future__ import annotations

import logging
import unicodedata
from datetime import datetime

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

_MARCA = "presentaciones_posts"


def _plano(t: str) -> str:
    t = unicodedata.normalize("NFD", t or "")
    return "".join(c for c in t if unicodedata.category(c) != "Mn").lower()


def es_de_presentaciones(nombre: str) -> bool:
    """«👋 Presentaciones», «Preséntate», «Presentate aquí»… (sin tildes)."""
    n = _plano(nombre)
    return "presenta" in n or "presentate" in n


async def pasar(db: AsyncSession) -> dict:
    from src.db.communities.communities import Community
    from src.db.organization_config import OrganizationConfig

    hechos: dict = {}
    configs = (await db.execute(select(OrganizationConfig))).scalars().all()
    for oc in configs:
        config = dict(oc.config or {}) if isinstance(oc.config, dict) else {}
        migraciones = dict(config.get("migraciones") or {}) if isinstance(config.get("migraciones"), dict) else {}
        if migraciones.get(_MARCA):
            continue
        canales = (
            await db.execute(select(Community).where(Community.org_id == oc.org_id, Community.equipo == ""))
        ).scalars().all()
        cambiados = []
        for c in canales:
            if (getattr(c, "kind", "chat") or "chat") == "chat" and es_de_presentaciones(c.name or ""):
                c.kind = "posts"
                c.update_date = str(datetime.now())
                db.add(c)
                cambiados.append(c.community_uuid)
        migraciones[_MARCA] = {"fecha": datetime.now().isoformat(timespec="seconds"), "canales": cambiados}
        config["migraciones"] = migraciones
        oc.config = config
        db.add(oc)
        hechos[oc.org_id] = cambiados
    await db.commit()
    return hechos


SUBTITULO_RECURSOS = "Materiales extra: vídeos, audios, carpetas compartidas y enlaces útiles."
_MARCA_RECURSOS = "recursos_subtitulo"


async def subtitulo_recursos(db: AsyncSession) -> list:
    """09/11/2026, "recursos subtítulo en banner lo guardo y me lo pone como
    antes… pon: Materiales extra…". Una sola vez: si la portada de Recursos
    está guardada, se le pone esta frase (si no lo está, ya sale de serie)."""
    from src.db.organization_config import OrganizationConfig

    hechos = []
    for oc in (await db.execute(select(OrganizationConfig))).scalars().all():
        config = dict(oc.config or {}) if isinstance(oc.config, dict) else {}
        migraciones = dict(config.get("migraciones") or {}) if isinstance(config.get("migraciones"), dict) else {}
        if migraciones.get(_MARCA_RECURSOS):
            continue
        portadas = dict(config.get("portadas") or {}) if isinstance(config.get("portadas"), dict) else {}
        if isinstance(portadas.get("recursos"), dict):
            portadas["recursos"] = {**portadas["recursos"], "subtitulo": SUBTITULO_RECURSOS}
            config["portadas"] = portadas
        migraciones[_MARCA_RECURSOS] = datetime.now().isoformat(timespec="seconds")
        config["migraciones"] = migraciones
        oc.config = config
        db.add(oc)
        hechos.append(oc.org_id)
    await db.commit()
    return hechos


async def pasar_si_toca() -> None:
    """Lo llama el arranque. Nunca rompe el arranque."""
    try:
        from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

        from config.config import get_learnhouse_config

        url = str(get_learnhouse_config().database_config.sql_connection_string)  # type: ignore
        url = url.replace("postgresql+psycopg2://", "postgresql+asyncpg://").replace("postgresql://", "postgresql+asyncpg://")
        motor = create_async_engine(url, echo=False, pool_pre_ping=True)
        try:
            async with async_sessionmaker(motor, class_=AsyncSession, expire_on_commit=False)() as db:
                hechos = await pasar(db)
                if any(hechos.values()):
                    logger.warning("Presentaciones a tablón: %s", hechos)
                for org_id in await subtitulo_recursos(db):
                    hechos.setdefault(org_id, [])
                try:
                    from src.services.equipo.monitores import subir_monitores

                    subidos = await subir_monitores(db)
                    if subidos:
                        logger.warning("Monitores que pasan a profe: %s", len(subidos))
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudo revisar el grupo Monitores")
                # La novedad de la app, los puntos y los avisos, en borrador (07/12/2026).
                try:
                    from src.services.novedades.borrador_app import crear_si_toca

                    for org_id in await crear_si_toca(db):
                        hechos.setdefault(org_id, [])
                        logger.warning("Novedad en borrador creada en la escuela %s", org_id)
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudo crear la novedad en borrador")
                # Los cuadernos (Werkboek) de cada lección, con el logo nuevo (27/12/2026).
                try:
                    from src.services.courses.werkboeks import poner_si_toca as poner_werkboeks

                    if puestos := await poner_werkboeks(db):
                        logger.warning(
                            "Werkboeks: %s cambiados, %s creados, %s sin lección",
                            len(puestos["cambiados"]), len(puestos["creados"]), len(puestos["faltan"]),
                        )
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudieron poner los Werkboek")
                # Que la formación tenga su certificado (28/12/2026).
                try:
                    from src.services.courses.certificado_formacion import asegurar_plantilla

                    if await asegurar_plantilla(db):
                        logger.warning("Certificado de la formación creado")
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudo crear el certificado de la formación")
                # El banco de temas de las clases en directo, una vez (25/12/2026).
                try:
                    from src.services.temas.temas import sembrar_si_toca as sembrar_temas

                    for org_id in await sembrar_temas(db):
                        hechos.setdefault(org_id, [])
                        logger.warning("Banco de temas creado en la escuela %s", org_id)
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudo crear el banco de temas")
                # Las clases del módulo de la salud (Gezondheid), una vez (15/12/2026).
                try:
                    from src.services.courses.clases_gezondheid import crear_si_toca as clases_m6

                    for org_id in await clases_m6(db):
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudieron crear las clases de Gezondheid")
                # El módulo 6, «Thuis & wonen»: su capítulo y sus clases (17/12/2026).
                try:
                    from src.services.courses.clases_thuis import crear_si_toca as clases_thuis

                    for org_id in await clases_thuis(db):
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudieron crear las clases de Thuis & wonen")
                # La parte de pronunciación «Uitspraak» en la lección 1 del módulo 6 (20/12/2026).
                try:
                    from src.services.courses.uitspraak_m6 import crear_si_toca as uitspraak_m6

                    for org_id in await uitspraak_m6(db):
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudo poner la parte de pronunciación del módulo 6")
                # Y el vídeo de cada lección, de Bunny, delante de su N.1 (17/12/2026).
                try:
                    from src.services.courses.videos_gezondheid import colgar_si_toca as videos_m7

                    for org_id in await videos_m7(db):
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudieron colgar los vídeos de Gezondheid")
                # La presentación de cada lección en su vídeo, en cada arranque (17/12/2026).
                try:
                    from src.services.courses.presentaciones_leccion import colgar_si_toca as presentaciones

                    for org_id in await presentaciones(db):
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudieron colgar las presentaciones de las lecciones")
                # Los procesos para la auditoría, en borrador, una vez (16/12/2026).
                try:
                    from src.services.equipo.procesos_auditoria import crear_si_toca as procesos_arp

                    for org_id in await procesos_arp(db):
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudieron crear los procesos de auditoría")
                # Y repartidos en subcarpetas, una vez (16/12/2026).
                try:
                    from src.services.equipo.procesos_auditoria import ordenar_en_carpetas

                    for org_id in await ordenar_en_carpetas(db):
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudieron ordenar los procesos de auditoría")
                # Con los textos nuevos, prácticos, una vez (16/12/2026).
                try:
                    from src.services.equipo.procesos_auditoria import actualizar_textos

                    for org_id in await actualizar_textos(db):
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudieron poner los textos nuevos de los procesos")
                # El proceso del monitor, con sus WhatsApp, una vez (16/12/2026).
                try:
                    from src.services.equipo.procesos_monitor import crear_si_toca as proceso_monitor

                    for org_id in await proceso_monitor(db):
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudo crear el proceso del monitor")
                # Los procesos de ventas y de cobros, una vez (17/12/2026).
                try:
                    from src.services.equipo.procesos_equipo import crear_si_toca as procesos_equipo

                    for org_id in await procesos_equipo(db):
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudieron crear los procesos de ventas y cobros")
                # El proceso del Spreek Club (profe una hora, monitor dos), una vez (24/12/2026).
                try:
                    from src.services.equipo.procesos_spreekclub import crear_si_toca as proceso_spreekclub

                    for org_id in await proceso_spreekclub(db):
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudo crear el proceso del Spreek Club")
                # El de «Para hoy», el seguimiento de cada mañana (24/12/2026).
                try:
                    from src.services.equipo.procesos_para_hoy import crear_si_toca as proceso_para_hoy

                    for org_id in await proceso_para_hoy(db):
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudo crear el proceso de «Para hoy»")
                # Cómo cobrar, para los closers, con capturas, una vez (24/12/2026).
                try:
                    from src.services.equipo.procesos_pagos import crear_si_toca as proceso_pagos

                    for org_id in await proceso_pagos(db):
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudo crear el proceso de las formas de pago")
                # La llamada de venta solo habla de la llamada, y las clases en un solo cuaderno (28/12/2026).
                try:
                    from src.services.equipo.carpetas_procesos import juntar_clases
                    from src.services.equipo.procesos_equipo import bienvenida_al_dia, llamada_al_dia

                    for org_id in [*await llamada_al_dia(db), *await juntar_clases(db), *await bienvenida_al_dia(db)]:
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudieron poner al día la llamada de venta y los cuadernos")
                # Los caminos del Panel único en todos los procesos, una vez (24/12/2026).
                try:
                    from src.services.equipo.rutas_panel import al_dia as rutas_panel

                    for org_id in await rutas_panel(db):
                        hechos.setdefault(org_id, [])
                except Exception:  # noqa: BLE001
                    logger.exception("No se pudieron poner al día los caminos de los procesos")
                # Los ejercicios mal hechos por nuestra culpa no cuentan como fallo (20/12/2026).
                try:
                    from src.services.exercise_attempts.anulados import limpiar_si_toca as anulados

                    await anulados(db)
                except Exception:  # noqa: BLE001
                    await db.rollback()
                    logger.exception("No se pudieron limpiar los ejercicios anulados")
        finally:
            await motor.dispose()
        try:
            from src.services.orgs.cache import invalidate_org_config_cache

            for org_id in hechos:
                invalidate_org_config_cache(org_id)
        except Exception:  # noqa: BLE001
            pass
    except Exception as e:  # noqa: BLE001
        logger.warning("Presentaciones a tablón: no se pudo (%s)", e)
