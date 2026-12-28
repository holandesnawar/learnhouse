from fastapi import APIRouter, Depends
from src.routers import admin as admin_router_module
from src.routers import analytics as analytics_router_module
from src.routers import code_execution
from src.routers import code_submissions
from src.routers import health
from src.routers import instance
from src.routers import plans
from src.routers import usergroups
from src.routers import dev, trail, users, auth, orgs, roles, search, superadmin, exercise_attempts, student_progress, payments, notifications, community_engagement, messages, stats, consultas, automations, backup, contactos, recursos, webs, panel, vision, salas, tareas, ebook, correos, equipo, estudio, reto, pizarra, resenas, grabaciones, estado, lecturas, produccion, fallos, asistente_ventas, avisos_movil, puntos, novedades, soporte, app_movil, moderacion, opdracht, temas, reuniones
from src.routers import notifications as notifications_router_module
from src.routers import stream
from src.routers import api_tokens
from src.routers import webhooks
from src.routers.integrations import zapier as zapier_integration
from src.routers.ai import ai, magicblocks, courseplanning, rag
from src.routers.boards import boards_playground
from src.routers.orgs import ai_credits
from src.routers.orgs import custom_domains
from src.routers.orgs import packs
from src.routers.courses import chapters, collections, courses, assignments, certifications
from src.routers.courses import migration as migration_router_module
from src.routers.communities import communities as communities_router_module
from src.routers.communities import discussions as discussions_router_module
from src.routers.courses.activities import activities, blocks
from src.routers.podcasts import podcasts as podcasts_router_module
from src.routers.podcasts import episodes as episodes_router_module
from src.routers.boards import boards as boards_router_module
from src.routers.playgrounds import playgrounds as playgrounds_router_module
from src.routers.playgrounds import playgrounds_generator as playgrounds_generator_router
from src.core.ee_hooks import register_ee_routers
from src.services.dev.dev import isDevModeEnabledOrRaise
from src.routers.utils import router as utils_router
from src.security.auth import get_current_user
from src.security.api_token_utils import (
    get_authenticated_non_api_token_user,
    require_non_api_token_user,
)
from src.security.features_utils.plan_check import require_plan, require_plan_for_boards, require_plan_for_certifications, require_plan_for_community, require_plan_for_usergroups, require_plan_for_playgrounds

from src.security.solo_direccion import solo_direccion

v1_router = APIRouter(prefix="/api/v1")

# Helper dependency to reject API token access (still admits AnonymousUser —
# use on routers that contain at least one deliberately-public endpoint).
async def get_non_api_token_user(user = Depends(get_current_user)):
    """Dependency that rejects API token access."""
    return await require_non_api_token_user(user)


# Alias used by routers that have zero public endpoints. Requires a real
# authenticated session AND rejects API tokens. See F-2 in the security
# audit for context: the plain ``get_non_api_token_user`` silently admits
# anonymous callers, which is the wrong default for admin-only or
# billing/compute-sensitive routes.
require_authenticated_user = get_authenticated_non_api_token_user

# API Routes
v1_router.include_router(
    users.router,
    prefix="/users",
    tags=["users"],
    dependencies=[Depends(get_non_api_token_user)]
)
v1_router.include_router(
    usergroups.router,
    prefix="/usergroups",
    tags=["usergroups"],
    dependencies=[
        Depends(require_authenticated_user),
        Depends(require_plan_for_usergroups("standard", "User Groups")),
    ],
)
v1_router.include_router(auth.router, prefix="/auth", tags=["auth"])
v1_router.include_router(
    orgs.router,
    prefix="/orgs",
    tags=["orgs"],
    dependencies=[Depends(get_non_api_token_user)]
)
v1_router.include_router(
    ai_credits.router,
    prefix="/orgs",
    tags=["ai-credits"],
    dependencies=[Depends(require_authenticated_user)]
)
v1_router.include_router(
    roles.router,
    prefix="/roles",
    tags=["roles"],
    dependencies=[Depends(require_authenticated_user)]
)
v1_router.include_router(
    api_tokens.router,
    prefix="/orgs",
    tags=["api-tokens"],
    dependencies=[Depends(require_authenticated_user), Depends(require_plan("pro", "API Access"))]
)
v1_router.include_router(
    webhooks.router,
    prefix="/orgs",
    tags=["webhooks"],
    dependencies=[Depends(require_authenticated_user), Depends(require_plan("pro", "Webhooks"))]
)
v1_router.include_router(
    zapier_integration.router,
    prefix="/integrations/zapier",
    tags=["integrations", "zapier"],
)
v1_router.include_router(
    custom_domains.router,
    prefix="/orgs",
    tags=["custom-domains"],
    dependencies=[Depends(require_authenticated_user), Depends(require_plan("standard", "Custom Domains"))]
)
# Public domain resolution endpoint (no auth required)
v1_router.include_router(
    custom_domains.public_router,
    prefix="/orgs",
    tags=["custom-domains"],
)
# Internal domain listing endpoint (protected by internal key)
v1_router.include_router(
    custom_domains.internal_router,
    prefix="/internal",
    tags=["custom-domains-internal"],
)
# Internal packs endpoint (protected by platform key)
v1_router.include_router(
    packs.internal_router,
    prefix="/internal/packs",
    tags=["packs-internal"],
)
# Org-facing packs endpoint (user auth, admin only)
v1_router.include_router(
    packs.router,
    prefix="/orgs",
    tags=["packs"],
    dependencies=[Depends(require_authenticated_user)],
)
v1_router.include_router(
    blocks.router,
    prefix="/blocks",
    tags=["blocks"],
    # Mixed router: public course pages legitimately fetch block media as
    # anonymous visitors. Anonymous access is gated per-handler: GET block
    # handlers run RBAC + org-membership checks in the service layer; POST
    # block handlers (creates) require ownership via check_resource_access.
    dependencies=[Depends(get_non_api_token_user)]
)
v1_router.include_router(
    admin_router_module.router,
    prefix="/admin",
    tags=["admin"],
)
v1_router.include_router(courses.router, prefix="/courses", tags=["courses"])
v1_router.include_router(
    migration_router_module.router,
    prefix="/courses",
    tags=["migration"],
    dependencies=[Depends(require_authenticated_user), Depends(solo_direccion)]
)
v1_router.include_router(search.router, prefix="/search", tags=["search"])
v1_router.include_router(
    assignments.router,
    prefix="/assignments",
    tags=["assignments"],
    dependencies=[Depends(require_authenticated_user)]
)
v1_router.include_router(chapters.router, prefix="/chapters", tags=["chapters"])
v1_router.include_router(activities.router, prefix="/activities", tags=["activities"])
v1_router.include_router(
    collections.router, prefix="/collections", tags=["collections"]
)
v1_router.include_router(
    communities_router_module.router,
    prefix="/communities",
    tags=["communities"],
    dependencies=[Depends(require_plan_for_community("standard", "Communities"))]
)
v1_router.include_router(
    discussions_router_module.router,
    tags=["discussions"],
    dependencies=[Depends(require_plan_for_community("standard", "Communities"))]
)
v1_router.include_router(
    podcasts_router_module.router,
    prefix="/podcasts",
    tags=["podcasts"]
)
v1_router.include_router(
    episodes_router_module.router,
    prefix="/podcasts",
    tags=["podcasts", "episodes"]
)
v1_router.include_router(
    certifications.router,
    prefix="/certifications",
    tags=["certifications"],
    dependencies=[Depends(require_plan_for_certifications("pro", "Certifications"))]
)
v1_router.include_router(
    boards_router_module.router,
    prefix="/boards",
    tags=["boards"],
    dependencies=[Depends(get_non_api_token_user), Depends(require_plan_for_boards("personal", "Boards"))]
)
v1_router.include_router(
    boards_router_module.internal_router,
    prefix="/boards",
    tags=["boards-internal"],
)
v1_router.include_router(
    trail.router,
    prefix="/trail",
    tags=["trail"],
    dependencies=[Depends(require_authenticated_user)]
)
v1_router.include_router(
    ai.router,
    prefix="/ai",
    tags=["ai"],
    dependencies=[Depends(require_authenticated_user), Depends(solo_direccion)]
)
v1_router.include_router(
    magicblocks.router,
    prefix="/ai",
    tags=["ai", "magicblocks"],
    dependencies=[Depends(require_authenticated_user), Depends(solo_direccion)]
)
v1_router.include_router(
    courseplanning.router,
    prefix="/ai",
    tags=["ai", "courseplanning"],
    dependencies=[Depends(require_authenticated_user), Depends(solo_direccion)]
)
v1_router.include_router(
    rag.router,
    prefix="/ai",
    tags=["ai", "rag"],
    dependencies=[Depends(require_authenticated_user), Depends(solo_direccion)]
)
v1_router.include_router(
    boards_playground.router,
    prefix="/boards",
    tags=["boards", "boards-playground"],
    dependencies=[Depends(require_authenticated_user), Depends(solo_direccion), Depends(require_plan_for_boards("personal", "Boards"))]
)
v1_router.include_router(
    playgrounds_router_module.router,
    prefix="/playgrounds",
    tags=["playgrounds"],
    dependencies=[Depends(require_authenticated_user), Depends(solo_direccion), Depends(require_plan_for_playgrounds("personal", "Playgrounds"))]
)
v1_router.include_router(
    playgrounds_generator_router.router,
    prefix="/playgrounds",
    tags=["playgrounds", "playgrounds-generator"],
    dependencies=[Depends(require_authenticated_user), Depends(solo_direccion), Depends(require_plan_for_playgrounds("personal", "Playgrounds"))]
)

v1_router.include_router(
    analytics_router_module.router,
    prefix="/analytics",
    tags=["analytics"],
    dependencies=[Depends(require_authenticated_user)],
)

v1_router.include_router(
    code_execution.router,
    prefix="/code",
    tags=["code-execution"],
    dependencies=[Depends(require_authenticated_user)],
)

v1_router.include_router(
    code_submissions.router,
    prefix="/code/submissions",
    tags=["code_submissions"],
    dependencies=[Depends(require_authenticated_user)],
)

# Instance info (public, no auth)
v1_router.include_router(instance.router, prefix="/instance", tags=["instance"])


# Plan limits (public, no auth — used by frontend pricing pages)
v1_router.include_router(plans.router, prefix="/plans", tags=["plans"])

# Register EE Routers if available
register_ee_routers(v1_router)

v1_router.include_router(
    health.router,
    prefix="/health",
    tags=["health"],
    dependencies=[Depends(get_non_api_token_user)]
)

# Dev Routes
v1_router.include_router(
    dev.router,
    prefix="/dev",
    tags=["dev"],
    dependencies=[Depends(isDevModeEnabledOrRaise), Depends(get_non_api_token_user)],
)

# Superadmin tools — production-safe, role-gated inside each endpoint.
v1_router.include_router(
    superadmin.router,
    prefix="/superadmin",
    tags=["superadmin"],
    dependencies=[Depends(get_non_api_token_user)],
)

# Copia del volumen de archivos (logos, imágenes, notas de voz).
#
# ⚠️ A propósito SIN `get_non_api_token_user`: lo llama un workflow de GitHub,
# que no tiene sesión y solo puede identificarse con un token. La puerta la pone
# `require_superadmin` dentro del endpoint, que acepta tokens `lh_sa_` pero
# rechaza anónimos y tokens de organización, y vuelve a comprobar que quien creó
# el token sigue siendo superadmin. El porqué largo está en el propio router.
v1_router.include_router(
    backup.router,
    prefix="/backup",
    tags=["backup"],
)

# Per-user memory of the last attempt at an exercise practice (Luisteren, etc.).
v1_router.include_router(
    exercise_attempts.router,
    prefix="/exercise-attempts",
    tags=["exercise-attempts"],
    dependencies=[Depends(get_non_api_token_user)],
)

# Per-student progress signals: streak, last position, onboarding, theme,
# lesson completions, weak words.
v1_router.include_router(
    student_progress.router,
    prefix="/student",
    tags=["student"],
    dependencies=[Depends(get_non_api_token_user)],
)
v1_router.include_router(
    notifications.router,
    prefix="/notifications",
    tags=["notifications"],
    dependencies=[Depends(get_non_api_token_user)],
)
v1_router.include_router(
    community_engagement.router,
    prefix="/community-engagement",
    tags=["community-engagement"],
    dependencies=[Depends(get_non_api_token_user)],
)

# Mensajes directos alumno ↔ equipo (incluye notas de voz).
v1_router.include_router(
    messages.router,
    prefix="/messages",
    tags=["messages"],
    dependencies=[Depends(get_non_api_token_user)],
)

# Números de la escuela (ventas, embudo, avance). Solo administradores.
v1_router.include_router(
    stats.router,
    prefix="/stats",
    tags=["stats"],
    dependencies=[Depends(get_non_api_token_user)],
)

# Contactos: la ficha de cada persona (guías, solicitudes, matrículas, pagos)
# y el aviso que manda la web cuando alguien descarga una guía. Sin
# dependencia de sesión al montarlo: `/evento` es público (con candado
# opcional) y las lecturas piden administrador dentro. Ver
# `src/routers/contactos.py`.
v1_router.include_router(
    contactos.router,
    prefix="/contactos",
    tags=["contactos"],
)

# Panel de negocio: kanban de matrículas, ficha completa del cliente y tareas
# del equipo. Misma puerta que contactos (administradores y closer), puesta
# dentro de cada ruta. Ver `src/routers/panel.py`.
v1_router.include_router(
    panel.router,
    prefix="/panel",
    tags=["panel"],
)

# Visión: el mapa del negocio y el centro de campañas. Solo administradores,
# comprobado en cada ruta. Ver `src/routers/vision.py`.
v1_router.include_router(
    vision.router,
    prefix="/vision",
    tags=["vision"],
)

# Salas en directo dentro de la escuela (Daily). Entrar, quien ve el curso;
# encender y grabaciones, administradores. Ver `src/services/salas/salas.py`.
v1_router.include_router(
    salas.router,
    prefix="/salas",
    tags=["salas"],
)

# Las semanas de las clases en directo y su tarea (28/10/2026). Entregar, quien
# ve la clase; corregir y el seguimiento, el equipo. Ver
# `src/services/tareas/tareas.py`.
v1_router.include_router(
    tareas.router,
    prefix="/tareas",
    tags=["tareas"],
)

# Reseñas en vídeo (10/11/2026): invitar a alumnos, que graben o suban su
# vídeo con permiso, revisarlo y bajarlo. Ver `src/services/resenas/resenas.py`.
v1_router.include_router(
    resenas.router,
    prefix="/resenas",
    tags=["resenas"],
)

# Grabaciones de la sala (10/11/2026): las de Daily aparecen solas, se
# recortan sin procesar vídeo y se publican en su semana. Ver
# `src/services/salas/estudio_grabaciones.py`.
v1_router.include_router(
    grabaciones.router,
    prefix="/grabaciones",
    tags=["grabaciones"],
)

# Avisos en el móvil (29/11/2026, en pruebas: solo administradores). Ver
# `src/services/avisos_movil/avisos_movil.py`.
v1_router.include_router(
    avisos_movil.router,
    prefix="/avisos-movil",
    tags=["avisos-movil"],
)

# Puntos, niveles y el sorteo del mes (29/11/2026, en pruebas: solo
# administradores y las cuentas de «Lo ven en pruebas»). Ver
# `src/services/puntos/puntos.py`.
v1_router.include_router(
    puntos.router,
    prefix="/puntos",
    tags=["puntos"],
)

# Lo nuevo al estilo Circle (04/12/2026, en pruebas: administradores y las
# cuentas de «Lo prueban»): Novedades, Guardado y el perfil. Ver
# `src/services/novedades/novedades.py`.
v1_router.include_router(
    novedades.router,
    prefix="/novedades",
    tags=["novedades"],
)

# Asistente de ventas (26/11/2026): solo lectura de Matrículas y las fichas,
# con el secreto `LEARNHOUSE_VENTAS_TOKEN`. Ver `src/routers/asistente_ventas.py`.
v1_router.include_router(
    asistente_ventas.router,
    prefix="/asistente-ventas",
    tags=["asistente-ventas"],
)

# Estado de la escuela (10/11/2026): qué falla, qué va lento y las pantallas
# rotas en el navegador. `POST /estado/pantalla` es pública (el aviso del
# navegador); leer, solo administradores. Ver `src/services/estado/estado.py`.
v1_router.include_router(
    estado.router,
    prefix="/estado",
    tags=["estado"],
)

# La pizarra de clase (10/11/2026): el profe abre la presentación dentro de la
# escuela, escribe encima y la guarda para los alumnos. Ver
# `src/services/tareas/pizarra.py`.
v1_router.include_router(
    pizarra.router,
    prefix="/pizarra",
    tags=["pizarra"],
)

# «Mijn eerste week» (10/11/2026): el reto personalizado de 7 días para
# captar leads. Público (con enlace personal firmado y tope por IP); la lista
# de personas, con la puerta de contactos. Ver `src/services/reto/reto.py`.
v1_router.include_router(
    reto.router,
    prefix="/reto",
    tags=["reto"],
)

# El Estudio (10/11/2026): la pizarra del negocio y el banco de ideas de
# contenido. Administradores y closer (este, solo ventas), comprobado en cada
# ruta. Ver `src/services/estudio/estudio.py`.
v1_router.include_router(
    estudio.router,
    prefix="/estudio",
    tags=["estudio"],
)

# Los temas de las clases en directo (25/12/2026): el banco, el plan por semanas
# y qué se ha visto. Solo el equipo. Ver `src/services/temas/temas.py`.
v1_router.include_router(
    temas.router,
    prefix="/temas",
    tags=["temas"],
)

# La sala de profes (08/11/2026): el tablero de tareas del equipo de clases y
# su manual. Solo el equipo. Ver `src/services/equipo/equipo.py`.
v1_router.include_router(
    equipo.router,
    prefix="/equipo",
    tags=["equipo"],
)

# Las reuniones del equipo, con propuestas de hora por correo (28/12/2026). Solo
# el equipo; el enlace del correo va firmado. Ver `src/services/equipo/reuniones.py`.
v1_router.include_router(
    reuniones.router,
    prefix="/reuniones",
    tags=["reuniones"],
)

# Ayuda y soporte (14/12/2026): las solicitudes de ayuda de los alumnos, con
# estado y tiempos de respuesta. Cada ruta comprueba quién llama.
# La app de la escuela (14/12/2026): borrar la cuenta desde dentro y los
# archivos de los enlaces que abren la app. `services/app_movil/app_movil.py`.
v1_router.include_router(
    app_movil.router,
    prefix="/app",
    tags=["app"],
)

# El reto de la semana (23/12/2026, en pruebas): `services/opdracht/opdracht.py`.
v1_router.include_router(
    opdracht.router,
    prefix="/opdracht",
    tags=["opdracht"],
)

# Reportar y bloquear (22/12/2026): lo exigen Apple y Google en una app donde
# la gente se escribe. `services/moderacion/moderacion.py`.
v1_router.include_router(
    moderacion.router,
    prefix="/moderacion",
    tags=["moderacion"],
)

v1_router.include_router(
    soporte.router,
    prefix="/soporte",
    tags=["soporte"],
)

# Los tableros de producción de la formación (19/11/2026): como el Deck de
# Nextcloud, dentro de la escuela. Solo el equipo. Ver
# `src/services/produccion/tableros.py`.
v1_router.include_router(
    produccion.router,
    prefix="/produccion",
    tags=["produccion"],
)

# El ebook de Black Friday a 1 € y su campaña de correos (28/10/2026). Pagar,
# público (la página del ebook); descargar y darse de baja, con el enlace del
# correo; lo demás, administradores. Ver `src/services/ebook/ebook.py`.
v1_router.include_router(
    ebook.router,
    prefix="/ebook",
    tags=["ebook"],
)

# Panel → Correos: qué pasa con el email marketing (quién está dónde, a quién
# le llegó qué). Solo administradores. Ver `src/services/correos/correos.py`.
v1_router.include_router(
    correos.router,
    prefix="/correos",
    tags=["correos"],
)

# Recursos: carpetas con archivos y enlaces para los alumnos. Leer, quien está
# dentro; gestionar, administradores. Ver `src/routers/recursos.py`.
v1_router.include_router(
    recursos.router,
    prefix="/recursos",
    tags=["recursos"],
)

# La lectura semanal (12/11/2026): la de esta semana y el archivo, en
# Recursos y en el Inicio. Ver `src/routers/lecturas.py`.
v1_router.include_router(
    lecturas.router,
    prefix="/lecturas",
    tags=["lecturas"],
)

# «¿Ves un fallo? Avísanos» (23/11/2026): lo que un alumno avisa de un
# ejercicio. Avisar, quien esté dentro; verlo, el equipo; cerrarlo,
# administradores (comprobado en cada ruta). Ver `src/routers/fallos.py`.
v1_router.include_router(
    fallos.router,
    prefix="/fallos",
    tags=["fallos"],
)

# Webs: enlaces cortos y redirecciones de holandesnawar.com, editables desde
# el panel. `/resolver` es público (lo llama la web). Ver `src/routers/webs.py`.
v1_router.include_router(
    webs.router,
    prefix="/webs",
    tags=["webs"],
)

# Automatizaciones: lo que la escuela hace sola y lo que añade el admin.
v1_router.include_router(
    automations.router,
    prefix="/automations",
    tags=["automations"],
    dependencies=[Depends(require_authenticated_user)],
)

# El tablón de consultas desde el panel: leer y responder lo hace el equipo
# (incluidos los profes); borrar, solo los administradores. El detalle, en
# `src/routers/consultas.py`.
v1_router.include_router(
    consultas.router,
    prefix="/consultas",
    tags=["consultas"],
    dependencies=[Depends(require_authenticated_user)],
)

# Stripe checkout (formación) + webhook receiver.
# Public — no auth dependency (Stripe signs the webhook; checkout is anonymous).
v1_router.include_router(
    payments.router,
    prefix="/payments",
    tags=["payments"],
)

# Inbound webhooks from sibling services (currently the consultas Supabase
# edge function). Each endpoint inside this router validates its own shared
# secret, so no FastAPI-level auth dependency here.
v1_router.include_router(
    notifications_router_module.router,
    prefix="/notifications",
    tags=["notifications"],
)

v1_router.include_router(
    utils_router,
    prefix="/utils",
    tags=["utils"],
    dependencies=[Depends(require_authenticated_user)]
)

# Video Streaming Routes
v1_router.include_router(
    stream.router,
    prefix="/stream",
    tags=["stream"],
    dependencies=[Depends(get_non_api_token_user)]
)
