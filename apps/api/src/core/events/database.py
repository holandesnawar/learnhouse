import logging
import os
import importlib
from config.config import get_learnhouse_config
from fastapi import FastAPI
from sqlmodel import SQLModel, Session
from sqlalchemy import event
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker
from sqlmodel.ext.asyncio.session import AsyncSession


def import_all_models():
    # List of directories to scan for models
    model_configs = [
        {'base_dir': 'src/db', 'base_module_path': 'src.db'},
        {'base_dir': 'ee/db', 'base_module_path': 'ee.db'}
    ]

    for config in model_configs:
        base_dir = config['base_dir']
        base_module_path = config['base_module_path']

        if not os.path.exists(base_dir):
            continue

        # Recursively walk through the base directory
        for root, dirs, files in os.walk(base_dir):
            # Filter out __init__.py and non-Python files
            module_files = [f for f in files if f.endswith('.py') and f != '__init__.py']

            # Calculate the module's base path from its directory structure
            path_diff = os.path.relpath(root, base_dir)
            if path_diff == '.':
                current_module_base = base_module_path
            else:
                current_module_base = f"{base_module_path}.{path_diff.replace(os.sep, '.')}"

            # Dynamically import each module
            for file_name in module_files:
                module_name = file_name[:-3]  # Remove the '.py' extension
                full_module_path = f"{current_module_base}.{module_name}"
                try:
                    importlib.import_module(full_module_path)
                except Exception as e:
                    logging.error(f"Failed to import model {full_module_path}: {e}")

# Import all models before creating engine
import_all_models()

learnhouse_config = get_learnhouse_config()

# Check if we're in test mode
is_testing = os.getenv("TESTING", "false").lower() == "true"

if is_testing:
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        echo=False,
    )
else:
    sql_url = str(learnhouse_config.database_config.sql_connection_string)  # type: ignore

    # Ensure we use the asyncpg driver for PostgreSQL
    if sql_url.startswith("postgresql+psycopg2://"):
        sql_url = sql_url.replace("postgresql+psycopg2://", "postgresql+asyncpg://", 1)
    elif sql_url.startswith("postgresql://"):
        sql_url = sql_url.replace("postgresql://", "postgresql+asyncpg://", 1)
    elif sql_url.startswith("postgres://"):
        sql_url = sql_url.replace("postgres://", "postgresql+asyncpg://", 1)

    # PgBouncer/Supavisor in transaction pool mode recycles backend connections
    # between client requests, which breaks asyncpg's named prepared statements:
    # two asyncpg connections independently generate __asyncpg_stmt_N__ and when
    # PgBouncer routes them to the same backend, the second prepare fails with
    # DuplicatePreparedStatementError.
    #
    # Root cause: asyncpg._prepare() does `named=True if name is None else name`.
    # When SQLAlchemy calls prepare(query, name=None) (its default), asyncpg
    # generates named statements (__asyncpg_stmt_N__) even when statement_cache_size=0.
    # Passing name="" makes named="" (falsy) → asyncpg uses stmt_name='' (unnamed slot).
    #
    # All three connect_args are popped by SQLAlchemy's asyncpg dialect before
    # forwarding to asyncpg.connect(), so they do NOT reach asyncpg as raw kwargs:
    #   statement_cache_size=0           → disable asyncpg's own per-connection LRU
    #   prepared_statement_name_func=""  → force unnamed prepared statements
    #   prepared_statement_cache_size=0  → disable SQLAlchemy's adapter-level LRU
    _connect_args = {
        "statement_cache_size": 0,
        "prepared_statement_name_func": lambda: "",
        "prepared_statement_cache_size": 0,
    }

    # Detect connection poolers (Supavisor, PgBouncer) to use a smaller
    # client-side pool so we don't overwhelm the pooler's upstream limit.
    is_pooled = (
        "pooler.supabase" in sql_url
        or ":6543/" in sql_url
        or ":6432/" in sql_url
        or "pgbouncer" in sql_url.lower()
        or os.getenv("LEARNHOUSE_PGBOUNCER", "").lower() in ("1", "true", "yes")
    )

    if is_pooled:
        engine_kwargs = dict(
            pool_pre_ping=True,
            pool_size=5,
            max_overflow=10,
            pool_recycle=1800,
            pool_timeout=30,
            connect_args=_connect_args,
        )
        logging.info("DB engine: detected connection pooler — using small client-side pool.")
    else:
        engine_kwargs = dict(
            pool_pre_ping=True,
            pool_size=20,
            max_overflow=10,
            pool_recycle=300,
            pool_timeout=30,
            connect_args=_connect_args,
        )

    engine = create_async_engine(sql_url, echo=False, **engine_kwargs)  # type: ignore

    @event.listens_for(engine.sync_engine, "connect")
    def receive_connect(dbapi_connection, connection_record):
        logging.debug("Database connection established")

    @event.listens_for(engine.sync_engine, "checkout")
    def receive_checkout(dbapi_connection, connection_record, connection_proxy):
        logging.debug("Connection checked out from pool")

    @event.listens_for(engine.sync_engine, "checkin")
    def receive_checkin(dbapi_connection, connection_record):
        logging.debug("Connection returned to pool")


_async_session_factory = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


def _register_cache_invalidation_hooks():
    """
    Automatically invalidate the org Redis cache when Organization or
    OrganizationConfig rows are inserted, updated, or deleted.

    Uses mapper-level events (after_insert/after_update/after_delete) which
    fire per-object DURING the flush via the underlying sync session layer.
    Slugs/ids are collected per-session, then the actual Redis invalidation
    runs after_commit (so we only invalidate on successful transactions).
    """
    from sqlalchemy import event as sa_event, inspect as sa_inspect
    from src.db.organizations import Organization
    from src.db.organization_config import OrganizationConfig

    def _ensure_set(session):
        if not hasattr(session, '_org_slugs_to_invalidate'):
            session._org_slugs_to_invalidate = set()
        return session._org_slugs_to_invalidate

    def _ensure_org_config_ids(session):
        if not hasattr(session, '_org_config_ids_to_invalidate'):
            session._org_config_ids_to_invalidate = set()
        return session._org_config_ids_to_invalidate

    # ── Mapper-level events: fire per-object during flush ──

    @sa_event.listens_for(Organization, "after_insert")
    def _org_after_insert(mapper, connection, target):
        session = Session.object_session(target)
        if session and target.slug:
            _ensure_set(session).add(target.slug)

    @sa_event.listens_for(Organization, "after_update")
    def _org_after_update(mapper, connection, target):
        session = Session.object_session(target)
        if not session:
            return
        if target.slug:
            _ensure_set(session).add(target.slug)
        try:
            history = sa_inspect(target).attrs.slug.history
            for old_slug in (history.deleted or []):
                _ensure_set(session).add(old_slug)
        except Exception:
            logging.debug("Could not inspect slug history for org %s", target.id, exc_info=True)

    @sa_event.listens_for(Organization, "after_delete")
    def _org_after_delete(mapper, connection, target):
        session = Session.object_session(target)
        if session and target.slug:
            _ensure_set(session).add(target.slug)

    def _orgconfig_changed(mapper, connection, target):
        session = Session.object_session(target)
        if not session or not target.org_id:
            return
        _ensure_org_config_ids(session).add(target.org_id)
        try:
            key = sa_inspect(Organization).identity_key_from_primary_key(
                (target.org_id,)
            )
            org = session.identity_map.get(key)
            if org and org.slug:
                _ensure_set(session).add(org.slug)
        except Exception:
            try:
                from sqlalchemy import text as sa_text
                row = connection.execute(
                    sa_text("SELECT slug FROM organization WHERE id = :oid"),
                    {"oid": target.org_id},
                ).first()
                if row and row[0]:
                    _ensure_set(session).add(row[0])
            except Exception:
                logging.debug("Could not look up org slug for config org_id=%s", target.org_id, exc_info=True)

    sa_event.listen(OrganizationConfig, "after_insert", _orgconfig_changed)
    sa_event.listen(OrganizationConfig, "after_update", _orgconfig_changed)
    sa_event.listen(OrganizationConfig, "after_delete", _orgconfig_changed)

    # ── Course cache invalidation: bust course list cache on changes ──
    from src.db.courses.courses import Course

    def _ensure_course_uuids(session):
        if not hasattr(session, '_course_uuids_to_invalidate'):
            session._course_uuids_to_invalidate = set()
        return session._course_uuids_to_invalidate

    def _course_changed(mapper, connection, target):
        session = Session.object_session(target)
        if not session:
            return
        if target.course_uuid:
            _ensure_course_uuids(session).add(target.course_uuid)
        if not target.org_id:
            return
        try:
            key = sa_inspect(Organization).identity_key_from_primary_key(
                (target.org_id,)
            )
            org = session.identity_map.get(key)
            if org and org.slug:
                _ensure_set(session).add(org.slug)
        except Exception:
            try:
                from sqlalchemy import text as sa_text
                row = connection.execute(
                    sa_text("SELECT slug FROM organization WHERE id = :oid"),
                    {"oid": target.org_id},
                ).first()
                if row and row[0]:
                    _ensure_set(session).add(row[0])
            except Exception:
                logging.debug("Could not look up org slug for course org_id=%s", target.org_id, exc_info=True)

    sa_event.listen(Course, "after_insert", _course_changed)
    sa_event.listen(Course, "after_update", _course_changed)
    sa_event.listen(Course, "after_delete", _course_changed)

    # ── Activity/Chapter/ChapterActivity changes also invalidate course meta ──
    from src.db.courses.activities import Activity
    from src.db.courses.chapters import Chapter
    from src.db.courses.chapter_activities import ChapterActivity

    def _course_child_changed(mapper, connection, target):
        session = Session.object_session(target)
        if not session or not getattr(target, 'course_id', None):
            return
        try:
            course_key = sa_inspect(Course).identity_key_from_primary_key(
                (target.course_id,)
            )
            course = session.identity_map.get(course_key)
            if course and course.course_uuid:
                _ensure_course_uuids(session).add(course.course_uuid)
                return
        except Exception:
            logging.debug("Could not look up course UUID from identity map for course_id=%s", target.course_id, exc_info=True)
        try:
            from sqlalchemy import text as sa_text
            row = connection.execute(
                sa_text("SELECT course_uuid FROM course WHERE id = :cid"),
                {"cid": target.course_id},
            ).first()
            if row and row[0]:
                _ensure_course_uuids(session).add(row[0])
        except Exception:
            logging.debug("Could not query course UUID for course_id=%s", target.course_id, exc_info=True)

    for model in (Activity, Chapter, ChapterActivity):
        sa_event.listen(model, "after_insert", _course_child_changed)
        sa_event.listen(model, "after_update", _course_child_changed)
        sa_event.listen(model, "after_delete", _course_child_changed)

    # ── Session-level events: run after transaction completes ──
    # These fire on the underlying sync Session that AsyncSession wraps.

    @sa_event.listens_for(Session, "after_commit")
    def _on_after_commit(session):
        slugs = getattr(session, '_org_slugs_to_invalidate', None)
        course_uuids = getattr(session, '_course_uuids_to_invalidate', None)
        org_config_ids = getattr(session, '_org_config_ids_to_invalidate', None)
        try:
            if slugs:
                from src.services.orgs.cache import invalidate_org_cache
                from src.services.courses.cache import invalidate_courses_cache
                for slug in slugs:
                    invalidate_org_cache(slug)
                    invalidate_courses_cache(slug)
            if org_config_ids:
                from src.services.orgs.cache import invalidate_org_config_cache
                for org_id in org_config_ids:
                    invalidate_org_config_cache(org_id)
            if course_uuids:
                from src.services.courses.cache import invalidate_course_meta_cache
                for uuid in course_uuids:
                    invalidate_course_meta_cache(uuid)
        except Exception:
            logging.warning("Cache invalidation after commit failed", exc_info=True)
        finally:
            session._org_slugs_to_invalidate = set()
            session._course_uuids_to_invalidate = set()
            session._org_config_ids_to_invalidate = set()

    @sa_event.listens_for(Session, "after_rollback")
    def _on_after_rollback(session):
        session._org_slugs_to_invalidate = set()
        session._course_uuids_to_invalidate = set()
        session._org_config_ids_to_invalidate = set()

if not is_testing:
    try:
        _register_cache_invalidation_hooks()
    except Exception:
        logging.warning("Failed to register cache invalidation hooks", exc_info=True)


# Columnas añadidas DESPUÉS de que una tabla nuestra ya estuviera en producción.
# `create_all` crea tablas que faltan, pero nunca añade columnas a las que ya
# existen: sin esto, un despliegue con una columna nueva reventaría con "column
# does not exist". Todo lo de aquí es idempotente (IF EXISTS / IF NOT EXISTS),
# así que da igual ejecutarlo mil veces o que la tabla acabe de nacer con la
# forma nueva.
_ADDED_COLUMNS = [
    # El reto de 7 días: las grabaciones del primer día y del último (26/12/2026).
    "ALTER TABLE IF EXISTS reto_semana ADD COLUMN IF NOT EXISTS voces TEXT DEFAULT '{}'",
    "ALTER TABLE IF EXISTS reto_semana ADD COLUMN IF NOT EXISTS prueba BOOLEAN DEFAULT FALSE",
    "ALTER TABLE IF EXISTS reto_semana ADD COLUMN IF NOT EXISTS confirmado VARCHAR(40) DEFAULT ''",
    "ALTER TABLE IF EXISTS reto_semana ADD COLUMN IF NOT EXISTS avisos TEXT DEFAULT '{}'",
    # El Planificador: las piezas del Estudio, en el calendario (25/12/2026).
    "ALTER TABLE IF EXISTS estudio_item ADD COLUMN IF NOT EXISTS hora VARCHAR(5) DEFAULT ''",
    "ALTER TABLE IF EXISTS estudio_item ADD COLUMN IF NOT EXISTS campana_id INTEGER DEFAULT 0",
    "ALTER TABLE IF EXISTS estudio_item ADD COLUMN IF NOT EXISTS listo BOOLEAN DEFAULT FALSE",
    "ALTER TABLE IF EXISTS estudio_item ADD COLUMN IF NOT EXISTS responsable VARCHAR(80) DEFAULT ''",
    "ALTER TABLE IF EXISTS estudio_item ADD COLUMN IF NOT EXISTS archivos TEXT DEFAULT '[]'",
    "ALTER TABLE IF EXISTS estudio_item ADD COLUMN IF NOT EXISTS enlaces TEXT DEFAULT '[]'",
    # Lo que decía cada aviso al móvil, para la ficha del alumno (24/12/2026).
    "ALTER TABLE IF EXISTS aviso_movil_enviado ADD COLUMN IF NOT EXISTS titulo VARCHAR(160) DEFAULT ''",
    "ALTER TABLE IF EXISTS aviso_movil_enviado ADD COLUMN IF NOT EXISTS texto VARCHAR(300) DEFAULT ''",
    # Tableros: compartir con quien se quiera y @menciones (11/12/2026).
    "ALTER TABLE IF EXISTS prod_tablero ADD COLUMN IF NOT EXISTS visible VARCHAR(12) DEFAULT ''",
    "ALTER TABLE IF EXISTS prod_tablero ADD COLUMN IF NOT EXISTS compartido TEXT DEFAULT '[]'",
    "ALTER TABLE IF EXISTS prod_comentario ADD COLUMN IF NOT EXISTS menciones TEXT DEFAULT '[]'",
    # Seguimiento de alumnos: la nota propia del monitor (06/12/2026).
    "ALTER TABLE IF EXISTS seguimiento_alumno ADD COLUMN IF NOT EXISTS tipo VARCHAR(12) DEFAULT ''",
    # Novedad enviada por correo (06/12/2026).
    "ALTER TABLE IF EXISTS novedad ADD COLUMN IF NOT EXISTS correo_at VARCHAR(40) DEFAULT ''",
    "ALTER TABLE IF EXISTS novedad ADD COLUMN IF NOT EXISTS correo_n INTEGER DEFAULT 0",
    "ALTER TABLE IF EXISTS novedad ADD COLUMN IF NOT EXISTS correo_por VARCHAR(160) DEFAULT ''",
    # Reseñas por escrito, con foto (25/11/2026).
    "ALTER TABLE IF EXISTS resena ADD COLUMN IF NOT EXISTS escrita TEXT DEFAULT ''",
    "ALTER TABLE IF EXISTS resena ADD COLUMN IF NOT EXISTS foto VARCHAR(300) DEFAULT ''",
    "ALTER TABLE IF EXISTS resena ADD COLUMN IF NOT EXISTS foto_mime VARCHAR(40) DEFAULT ''",
    # El % de comisión de cada venta, a mano (24/11/2026).
    "ALTER TABLE IF EXISTS comision_closer ADD COLUMN IF NOT EXISTS pct DOUBLE PRECISION DEFAULT 0",
    # Procesos del equipo (24/11/2026): el manual, para todo el equipo.
    "ALTER TABLE IF EXISTS equipo_documento ADD COLUMN IF NOT EXISTS resumen VARCHAR(300) DEFAULT ''",
    "ALTER TABLE IF EXISTS equipo_documento ADD COLUMN IF NOT EXISTS asignados TEXT DEFAULT ''",
    "ALTER TABLE IF EXISTS equipo_documento ADD COLUMN IF NOT EXISTS visible VARCHAR(12) DEFAULT ''",
    "ALTER TABLE IF EXISTS equipo_documento ADD COLUMN IF NOT EXISTS lecturas TEXT DEFAULT ''",
    "ALTER TABLE IF EXISTS equipo_documento ADD COLUMN IF NOT EXISTS cambiado_at VARCHAR(40) DEFAULT ''",
    "ALTER TABLE IF EXISTS equipo_documento ADD COLUMN IF NOT EXISTS ficha TEXT DEFAULT ''",
    # Tareas del panel: «flotar» o «mover» (22/11/2026).
    "ALTER TABLE IF EXISTS panel_task ADD COLUMN IF NOT EXISTS tipo VARCHAR(10) DEFAULT ''",
    # Analítica (22/11/2026): país por la zona horaria del navegador, si ya
    # había venido y si en esa visita dejó sus datos. Sin nada personal.
    "ALTER TABLE IF EXISTS web_visita ADD COLUMN IF NOT EXISTS zona VARCHAR(40) DEFAULT ''",
    "ALTER TABLE IF EXISTS web_visita ADD COLUMN IF NOT EXISTS vuelve BOOLEAN DEFAULT FALSE",
    "ALTER TABLE IF EXISTS web_visita ADD COLUMN IF NOT EXISTS dejo_datos BOOLEAN DEFAULT FALSE",
    # Las casillas de la campana de cada semana de clase (05/11/2026).
    "ALTER TABLE IF EXISTS tarea_semana ADD COLUMN IF NOT EXISTS aviso_presentacion VARCHAR(40) DEFAULT 'si'",
    "ALTER TABLE IF EXISTS tarea_semana ADD COLUMN IF NOT EXISTS aviso_grabacion VARCHAR(40) DEFAULT ''",
    # Los avisos a la clase desde cada semana (06/11/2026): JSON con a quién y qué.
    "ALTER TABLE IF EXISTS tarea_semana ADD COLUMN IF NOT EXISTS avisos TEXT DEFAULT ''",
    # La lista que pasa el profe en cada clase (07/11/2026): JSON de quién vino.
    "ALTER TABLE IF EXISTS tarea_semana ADD COLUMN IF NOT EXISTS asistencia TEXT DEFAULT ''",
    "ALTER TABLE IF EXISTS tarea_semana ADD COLUMN IF NOT EXISTS confirmaciones TEXT DEFAULT ''",
    "ALTER TABLE IF EXISTS tarea_semana ADD COLUMN IF NOT EXISTS cambios TEXT DEFAULT ''",
    # El material del profe de cada semana (09/11/2026, material_profe.py).
    "ALTER TABLE IF EXISTS tarea_semana ADD COLUMN IF NOT EXISTS material_profe TEXT DEFAULT ''",
    # La grabación de la sala publicada en la semana (10/11/2026, estudio_grabaciones.py).
    "ALTER TABLE IF EXISTS tarea_semana ADD COLUMN IF NOT EXISTS grabacion_sala TEXT DEFAULT ''",
    # La rúbrica de las tareas semanales (21/12/2026, services/tareas/rubrica.py).
    "ALTER TABLE IF EXISTS tarea_semana ADD COLUMN IF NOT EXISTS rubrica TEXT DEFAULT ''",
    "ALTER TABLE IF EXISTS tarea_entrega ADD COLUMN IF NOT EXISTS rubrica TEXT DEFAULT ''",
    # El objetivo y los días de estudio de cada alumno (14/11/2026, services/plan/plan.py).
    "ALTER TABLE IF EXISTS student_progress ADD COLUMN IF NOT EXISTS plan TEXT DEFAULT ''",
    # Los resultados de los ejercicios de la lectura semanal (16/11/2026, services/lecturas/resultados.py).
    "ALTER TABLE IF EXISTS student_progress ADD COLUMN IF NOT EXISTS lecturas TEXT DEFAULT ''",
    "ALTER TABLE IF EXISTS student_progress ADD COLUMN IF NOT EXISTS repaso TEXT DEFAULT ''",
    "ALTER TABLE IF EXISTS student_progress ADD COLUMN IF NOT EXISTS palabras TEXT DEFAULT ''",
    # Conversaciones con una persona concreta (antes solo existía "el equipo").
    'ALTER TABLE IF EXISTS direct_thread ADD COLUMN IF NOT EXISTS staff_id INTEGER',
    'ALTER TABLE IF EXISTS direct_thread DROP CONSTRAINT IF EXISTS uq_thread_org_student',
    # Qué se vendió y por cuánto, para la tabla de ventas de Estadísticas.
    "ALTER TABLE IF EXISTS enrollment ADD COLUMN IF NOT EXISTS product VARCHAR DEFAULT 'formacion-a0-a1'",
    'ALTER TABLE IF EXISTS enrollment ADD COLUMN IF NOT EXISTS amount_cents INTEGER DEFAULT 0',
    "ALTER TABLE IF EXISTS enrollment ADD COLUMN IF NOT EXISTS currency VARCHAR DEFAULT 'eur'",
    "ALTER TABLE IF EXISTS enrollment ADD COLUMN IF NOT EXISTS paid_at VARCHAR DEFAULT ''",
    # Canal de chat o tablón de posts (la tabla ya existía en producción).
    "ALTER TABLE IF EXISTS community ADD COLUMN IF NOT EXISTS kind VARCHAR(16) DEFAULT 'chat'",
    "ALTER TABLE IF EXISTS notification_seen ADD COLUMN IF NOT EXISTS trabajo_at VARCHAR DEFAULT ''",
    # El chat del equipo (22/12/2026, services/equipo/chat_equipo.py).
    "ALTER TABLE IF EXISTS community ADD COLUMN IF NOT EXISTS equipo VARCHAR(16) DEFAULT ''",
    "ALTER TABLE IF EXISTS community ADD COLUMN IF NOT EXISTS miembros TEXT DEFAULT ''",
    # Fotos y archivos en los mensajes directos (JSON en texto).
    "ALTER TABLE IF EXISTS direct_message ADD COLUMN IF NOT EXISTS attachments TEXT DEFAULT ''",
    # Qué texto de la lección resalta cada subrayado (resumen, lezen_nl…).
    "ALTER TABLE IF EXISTS lesson_highlight ADD COLUMN IF NOT EXISTS block_key VARCHAR(120) DEFAULT ''",
    # Cuándo se atendió cada matrícula pagada (correo de bienvenida + factura).
    "ALTER TABLE IF EXISTS enrollment ADD COLUMN IF NOT EXISTS provisioned_at VARCHAR DEFAULT ''",
    # Citar y editar en los mensajes directos.
    "ALTER TABLE IF EXISTS direct_message ADD COLUMN IF NOT EXISTS reply_to_id INTEGER",
    "ALTER TABLE IF EXISTS direct_message ADD COLUMN IF NOT EXISTS edited_at VARCHAR DEFAULT ''",
    "ALTER TABLE IF EXISTS direct_message ADD COLUMN IF NOT EXISTS reacciones TEXT DEFAULT ''",
    # Qué había visto el lead antes de dejar sus datos.
    "ALTER TABLE IF EXISTS enrollment_request ADD COLUMN IF NOT EXISTS recorrido VARCHAR DEFAULT ''",
    "ALTER TABLE IF EXISTS enrollment_request ADD COLUMN IF NOT EXISTS referrer VARCHAR DEFAULT ''",
    # De qué anuncio viene cada solicitud y cada venta (Contactos, sept 2026).
    "ALTER TABLE IF EXISTS enrollment_request ADD COLUMN IF NOT EXISTS utm_source VARCHAR DEFAULT ''",
    "ALTER TABLE IF EXISTS enrollment_request ADD COLUMN IF NOT EXISTS utm_medium VARCHAR DEFAULT ''",
    "ALTER TABLE IF EXISTS enrollment_request ADD COLUMN IF NOT EXISTS utm_campaign VARCHAR DEFAULT ''",
    # Qué anuncio concreto (utm_content, 07/10): el embudo del anuncio de Meta.
    "ALTER TABLE IF EXISTS enrollment_request ADD COLUMN IF NOT EXISTS utm_content VARCHAR DEFAULT ''",
    "ALTER TABLE IF EXISTS contact_event ADD COLUMN IF NOT EXISTS utm_content VARCHAR DEFAULT ''",
    # El conjunto de anuncios y la ubicación (utm_term, utm_placement, 07/10).
    "ALTER TABLE IF EXISTS enrollment_request ADD COLUMN IF NOT EXISTS utm_term VARCHAR DEFAULT ''",
    "ALTER TABLE IF EXISTS enrollment_request ADD COLUMN IF NOT EXISTS utm_placement VARCHAR DEFAULT ''",
    "ALTER TABLE IF EXISTS contact_event ADD COLUMN IF NOT EXISTS utm_term VARCHAR DEFAULT ''",
    "ALTER TABLE IF EXISTS contact_event ADD COLUMN IF NOT EXISTS utm_placement VARCHAR DEFAULT ''",
    "ALTER TABLE IF EXISTS enrollment ADD COLUMN IF NOT EXISTS utm_source VARCHAR DEFAULT ''",
    "ALTER TABLE IF EXISTS enrollment ADD COLUMN IF NOT EXISTS utm_medium VARCHAR DEFAULT ''",
    "ALTER TABLE IF EXISTS enrollment ADD COLUMN IF NOT EXISTS utm_campaign VARCHAR DEFAULT ''",
    "ALTER TABLE IF EXISTS enrollment ADD COLUMN IF NOT EXISTS recorrido VARCHAR DEFAULT ''",
    "ALTER TABLE IF EXISTS enrollment ADD COLUMN IF NOT EXISTS referrer VARCHAR DEFAULT ''",
    # Carpetas de recursos solo para el equipo (facturas del negocio, etc.).
    "ALTER TABLE IF EXISTS resource_folder ADD COLUMN IF NOT EXISTS private BOOLEAN DEFAULT FALSE",
    # Facturas de la empresa: cada gasto puede llevar su factura (sept 2026).
    "ALTER TABLE IF EXISTS school_expense ADD COLUMN IF NOT EXISTS proveedor VARCHAR(200) DEFAULT ''",
    "ALTER TABLE IF EXISTS school_expense ADD COLUMN IF NOT EXISTS numero VARCHAR(80) DEFAULT ''",
    "ALTER TABLE IF EXISTS school_expense ADD COLUMN IF NOT EXISTS archivo VARCHAR(300) DEFAULT ''",
    "ALTER TABLE IF EXISTS school_expense ADD COLUMN IF NOT EXISTS archivo_nombre VARCHAR(200) DEFAULT ''",
    "ALTER TABLE IF EXISTS school_expense ADD COLUMN IF NOT EXISTS fijo_id INTEGER DEFAULT 0",
    # El gasto es de una campaña (02/12/2026, Panel → Dinero → Campañas).
    "ALTER TABLE IF EXISTS school_expense ADD COLUMN IF NOT EXISTS campana_id INTEGER DEFAULT 0",
    "ALTER TABLE IF EXISTS campana ADD COLUMN IF NOT EXISTS meta TEXT DEFAULT ''",
    "ALTER TABLE IF EXISTS lead_pipeline ADD COLUMN IF NOT EXISTS oculto BOOLEAN DEFAULT FALSE",
    # Quién ve cada carpeta de Recursos (06/10): grupos de usuarios / "alumnos".
    "ALTER TABLE IF EXISTS resource_folder ADD COLUMN IF NOT EXISTS grupos VARCHAR(400) DEFAULT ''",
    # Temperatura puesta a mano en Llamadas templadas (06/10). Vacía = automática.
    "ALTER TABLE IF EXISTS llamada_templada ADD COLUMN IF NOT EXISTS temperatura_manual VARCHAR(12) DEFAULT ''",
    # El total del plan de pagos propio (19/10): 435 o 497 €. 0 = cuotas × cuota.
    "ALTER TABLE IF EXISTS plan_pagos ADD COLUMN IF NOT EXISTS total_cents INTEGER DEFAULT 0",
    # Los plazos con nosotros, con un primer pago más alto (28/12/2026).
    "ALTER TABLE IF EXISTS plan_pagos ADD COLUMN IF NOT EXISTS primero_cents INTEGER DEFAULT 0",
    # El pago adelantado cobrado aparte (30/12/2026, payments/pago_adelantado.py).
    "ALTER TABLE IF EXISTS plan_pagos ADD COLUMN IF NOT EXISTS sub_desde INTEGER NOT NULL DEFAULT 0",
    # La regla de los plazos sin pagar (23/11/2026, services/payments/pausa.py):
    # la factura que se debe y desde cuándo, y «no pausar a esta persona».
    "ALTER TABLE IF EXISTS plan_pagos ADD COLUMN IF NOT EXISTS impago TEXT DEFAULT '{}'",
    "ALTER TABLE IF EXISTS plan_pagos ADD COLUMN IF NOT EXISTS sin_pausa BOOLEAN DEFAULT FALSE",
    # Los recordatorios de pago del día 3 y del día 7 (03/12/2026).
    "ALTER TABLE IF EXISTS plan_pagos ADD COLUMN IF NOT EXISTS avisos_cobro TEXT DEFAULT ''",
    "ALTER TABLE IF EXISTS plan_pagos ADD COLUMN IF NOT EXISTS en_camino TEXT DEFAULT ''",
    "ALTER TABLE IF EXISTS plan_pagos ADD COLUMN IF NOT EXISTS cobros_extra TEXT DEFAULT '{}'",
    # Riverty por Mollie (24/12/2026).
    "ALTER TABLE IF EXISTS reserva_pago ADD COLUMN IF NOT EXISTS factura VARCHAR(60) NOT NULL DEFAULT ''",
    "ALTER TABLE IF EXISTS plan_pagos ADD COLUMN IF NOT EXISTS cerrado TEXT DEFAULT ''",
    "ALTER TABLE IF EXISTS email_log ADD COLUMN IF NOT EXISTS proveedor_id VARCHAR(80) DEFAULT ''",
    # El closer que lleva cada llamada (22/10): tablero de Ventas y reparto.
    "ALTER TABLE IF EXISTS lead_pipeline ADD COLUMN IF NOT EXISTS closer_id INTEGER DEFAULT 0",
    "ALTER TABLE IF EXISTS lead_pipeline ADD COLUMN IF NOT EXISTS closer VARCHAR(120) DEFAULT ''",
    "ALTER TABLE IF EXISTS lead_pipeline ADD COLUMN IF NOT EXISTS asignado_at VARCHAR DEFAULT ''",
    "ALTER TABLE IF EXISTS lead_pipeline ADD COLUMN IF NOT EXISTS asignado_por VARCHAR(120) DEFAULT ''",
    # «Más adelante» (24/12): cuándo quiere empezar, qué nivel y qué día vuelve.
    "ALTER TABLE IF EXISTS lead_pipeline ADD COLUMN IF NOT EXISTS empieza_mes VARCHAR(7) DEFAULT ''",
    "ALTER TABLE IF EXISTS lead_pipeline ADD COLUMN IF NOT EXISTS nivel_interes VARCHAR(20) DEFAULT ''",
    "ALTER TABLE IF EXISTS lead_pipeline ADD COLUMN IF NOT EXISTS vuelve_el VARCHAR(10) DEFAULT ''",
]


# Cambios de DATOS de una sola vez, idempotentes: solo actúan si el dato
# sigue como estaba. Si alguien lo cambia después desde el panel, no se tocan.
_DATOS_UNA_VEZ = [
    # La clase semanal se llama «Clase semanal», no «Clases Nawar» (29/10/2026).
    "UPDATE course SET name = 'Clase semanal' "
    "WHERE course_uuid = 'course_bfbcb42b-7dc3-4448-9df8-5d7b96135859' AND name = 'Clases Nawar'",
    # El regalo de las invitaciones a testimonio ya no es «un mes de
    # Spreekclub» de serie (03/12/2026): se quita de las que aún no se han
    # contestado. Las ya hechas, si lo tienen, se cambian a mano en el panel.
    "UPDATE resena SET regalo = '' WHERE estado = 'invitada' "
    "AND regalo IN ('Un mes de Spreekclub', 'Una clase privada de 1 hora para mejorar tu pronunciación') "
    "AND COALESCE(regalo_dado_at, '') = ''",
    # Desde el 03/12/2026 el testimonio es solo en vídeo: el mensaje de serie
    # de las invitaciones pendientes ya no habla de contestar por escrito.
    "UPDATE resena SET mensaje = 'Nos encantaría que nos contaras cómo te está yendo con el neerlandés. "
    "Es un vídeo corto contestando unas preguntas, que grabas desde la propia escuela.' "
    "WHERE estado = 'invitada' AND mensaje IN ("
    "'Nos encantaría que nos contaras cómo te está yendo con el neerlandés. Son unas preguntas que contestas "
    "por escrito en unos cinco minutos, desde la propia escuela (y si te animas, también en vídeo).', "
    "'Nos encantaría que nos contaras en un vídeo corto cómo te está yendo con el neerlandés. "
    "Son cuatro preguntas y un minuto y medio, y lo grabas desde la propia escuela.')",
]


# Índices de tablas que ya existen en producción (create_all no los añade).
# El chat pide los mensajes de su canal cada 5 s y la campana y el «sin leer»
# cuentan mensajes nuevos por canal y fecha (16/11/2026): sin índice, cada
# petición recorría la tabla entera. Idempotentes.
_INDICES = [
    "CREATE INDEX IF NOT EXISTS ix_discussion_community_creation ON discussion (community_id, creation_date)",
    "CREATE INDEX IF NOT EXISTS ix_discussion_uuid ON discussion (discussion_uuid)",
    "CREATE INDEX IF NOT EXISTS ix_discussion_author ON discussion (author_id)",
    "CREATE INDEX IF NOT EXISTS ix_discussioncomment_discussion ON discussioncomment (discussion_id)",
]

async def _paso_aparte(conn, hacer) -> bool:
    """Ejecuta un paso del arranque dentro de su propio SAVEPOINT.

    Todo el arranque va en UNA transacción (``engine.begin()``). En Postgres,
    una sentencia que falla deja la transacción entera «abortada»: las demás
    fallan con «current transaction is aborted» y al final todo se deshace.
    Así, un solo ALTER que fallara (o el CREATE EXTENSION de pgvector en un
    Postgres sin él) se llevaba por delante TODAS las columnas nuevas. Con un
    SAVEPOINT por paso, lo que falla se deshace solo y lo demás sigue.
    Devuelve si salió bien; el fallo lo registra quien llama.
    """
    async with conn.begin_nested():
        await hacer()
    return True


async def _ensure_added_columns(conn):
    from sqlalchemy import text

    for statement in _ADDED_COLUMNS + _DATOS_UNA_VEZ + _INDICES:
        try:
            await _paso_aparte(conn, lambda s=statement: conn.execute(text(s)))
        except Exception as e:  # noqa: BLE001
            logging.warning("No se pudo aplicar '%s': %s", statement, e)


# Al arrancar, Postgres puede tardar más que la aplicación (en Railway el
# contenedor de la base se levanta en paralelo). Sin reintentos, el arranque
# falla, el proceso muere y la escuela se queda sin API. Con reintentos, la
# aplicación simplemente espera a que la base esté lista.
_DB_STARTUP_ATTEMPTS = 12
_DB_STARTUP_DELAY_SECONDS = 5


async def _prepare_schema(conn):
    """Crea lo que falte. Cada paso va aparte: que falle uno no puede impedir
    que la aplicación arranque, porque en producción las tablas ya existen."""
    from sqlalchemy import text

    # pgvector: opcional (solo el chatbot del curso lo usa).
    try:
        await _paso_aparte(
            conn, lambda: conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        )
    except Exception as e:
        logging.warning(
            "pgvector extension not available — RAG features will be disabled. "
            "Install pgvector on your PostgreSQL server to enable course chatbot. "
            "Error: %s", e
        )

    if is_testing:
        return

    try:
        await _paso_aparte(conn, lambda: conn.run_sync(SQLModel.metadata.create_all))
    except Exception:
        # Si esto falla con las tablas ya creadas (un índice a medias, un
        # permiso), la aplicación sigue sirviendo: lo que hay en la base ya
        # basta. Se registra para poder mirarlo con calma.
        logging.exception("No se pudo completar create_all — se continúa con el esquema existente")

    await _ensure_added_columns(conn)


async def connect_to_db(app: FastAPI):
    import asyncio

    last_error: Exception | None = None
    for attempt in range(1, _DB_STARTUP_ATTEMPTS + 1):
        try:
            async with engine.begin() as conn:
                await _prepare_schema(conn)
            last_error = None
            break
        except Exception as e:  # noqa: BLE001 — cualquier fallo de conexión
            last_error = e
            logging.warning(
                "La base de datos aún no responde (intento %s/%s): %s",
                attempt, _DB_STARTUP_ATTEMPTS, e,
            )
            if attempt < _DB_STARTUP_ATTEMPTS:
                await asyncio.sleep(_DB_STARTUP_DELAY_SECONDS)

    if last_error is not None:
        # Ya no es un arranque lento: es que la base no está. Que el proceso
        # muera es lo correcto — pm2 lo reintenta y el fallo se ve en los logs.
        raise last_error

    app.db_engine = engine  # type: ignore
    logging.info("LearnHouse database has been started.")


async def get_db_session() -> AsyncSession:  # type: ignore[override]
    async with _async_session_factory() as session:
        yield session


async def close_database(app: FastAPI):
    db_engine = getattr(app, "db_engine", None)
    if db_engine is not None and hasattr(db_engine, "dispose"):
        await db_engine.dispose()
    logging.info("LearnHouse has been shut down.")
    return app
