"""
La novedad «la escuela en tu móvil, tus puntos y los avisos», creada sola en
BORRADOR al arrancar (07/12/2026).

El usuario: «quiero que lo crees tú, haz las capturas… y me lo dejas como
borrador con las fotos donde toca». Desde aquí no se puede entrar en la escuela
de verdad, así que el despliegue la deja hecha:

- Las capturas viven en el repo (`borrador_app/*.webp`) y se copian al volumen
  (`content/orgs/<org_uuid>/novedades/`), que /content sirve a todos (como el
  logo). Así salen también en el correo de la novedad.
- La novedad nace como borrador (`publicada_at` vacío: solo la ven los
  administradores) y «en pruebas». Publicarla y abrirla a toda la escuela lo
  hace el administrador desde su página.
- Una sola vez por escuela: la marca va en org_config
  `novedades_borradores` (lista). Si se borra la novedad, NO vuelve a salir.
- Nunca rompe el arranque.
"""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any

from sqlalchemy.orm.attributes import flag_modified
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

logger = logging.getLogger(__name__)

MARCA = "app-puntos-avisos-v1"
CARPETA = Path(__file__).parent / "borrador_app"

TITULO = "Nuevo: la escuela en tu móvil, tus puntos y los avisos"
RESUMEN = "Instala la escuela como una app, suma puntos con todo lo que haces y recibe un aviso cuando toca. Te lo explicamos paso a paso."


# ── El texto, como piezas del editor (Tiptap) ──────────────────────────────
def _txt(texto: str, negrita: bool = False) -> dict:
    n: dict[str, Any] = {"type": "text", "text": texto}
    if negrita:
        n["marks"] = [{"type": "bold"}]
    return n


def _p(*partes: Any) -> dict:
    cont = [_txt(x) if isinstance(x, str) else x for x in partes if x]
    return {"type": "paragraph", "content": cont} if cont else {"type": "paragraph"}


def _b(texto: str) -> dict:
    return _txt(texto, True)


def _h(nivel: int, texto: str) -> dict:
    return {"type": "heading", "attrs": {"level": nivel}, "content": [_txt(texto)]}


def _lista(items: list, numerada: bool = False) -> dict:
    return {
        "type": "orderedList" if numerada else "bulletList",
        **({"attrs": {"start": 1}} if numerada else {}),
        "content": [{"type": "listItem", "content": [_p(*(i if isinstance(i, (list, tuple)) else [i]))]} for i in items],
    }


def _foto(src: str) -> dict:
    return {"type": "media", "attrs": {"tipo": "imagen", "src": src}}


FOTOS = [
    "1-app-empieza-aqui",
    "2-app-iphone",
    "3-app-android",
    "4-logros-menu",
    "5-logros-mis-puntos",
    "5b-logros-como-sumar",
    "5c-logros-sorteo",
    "6-logros-clasificacion",
    "7-logros-mas-puntos",
    "8-avisos-ventana",
    "9-avisos-mi-cuenta",
]


def cuerpo(base: str) -> dict:
    """El texto entero con las fotos en su sitio. `base` = /content/orgs/<uuid>/novedades/. Pura."""

    def f(nombre: str) -> dict:
        return _foto(f"{base}{nombre}.webp")

    return {
        "type": "doc",
        "content": [
            _p("¡Hola! 👋"),
            _p("Hemos preparado tres cosas nuevas para que estudiar con nosotros sea más fácil y más divertido. Aquí te explicamos cada una, paso a paso y con fotos."),
            _h(2, "1. Pon la escuela en tu móvil"),
            _p("Puedes tener la escuela en la pantalla de inicio de tu móvil, como una app. Se abre a pantalla completa y entras de un toque, sin buscarla en el navegador."),
            _p("Lo encuentras en ", _b("Empieza aquí → Bienvenida → «Tenla en el móvil» → Descubre cómo"), "."),
            f("1-app-empieza-aqui"),
            _h(3, "En el iPhone"),
            _lista(
                [
                    ["Abre ", _b("app.holandesnawar.com"), " en ", _b("Safari"), "."],
                    ["Toca el botón ", _b("Compartir"), ", en la barra de abajo."],
                    ["Baja y toca ", _b("Ver más"), ": ahí aparece ", _b("«Añadir a pantalla de inicio»"), ". Tócalo y confirma."],
                ],
                numerada=True,
            ),
            f("2-app-iphone"),
            _h(3, "En Android"),
            _lista(
                [
                    ["Abre ", _b("app.holandesnawar.com"), " en ", _b("Chrome"), "."],
                    ["Toca el menú ", _b("⋮"), " arriba a la derecha."],
                    ["Elige ", _b("«Instalar aplicación»"), " (o «Añadir a pantalla de inicio») y confirma."],
                ],
                numerada=True,
            ),
            f("3-app-android"),
            _p("Desde ahora, entra siempre desde el icono de Nawar de tu pantalla de inicio."),
            _h(2, "2. Tus puntos, tu nivel y la clasificación"),
            _p("Todo lo que haces en la escuela suma puntos:"),
            _lista(
                [
                    ["📘 ", _b("1 punto"), " por cada clase de la formación que terminas"],
                    ["🏅 ", _b("20 puntos"), " cada vez que superas un módulo (y te llevas su insignia)"],
                    ["🎥 ", _b("5 puntos"), " por cada clase en directo a la que vienes"],
                    ["✍️ ", _b("5 puntos"), " por cada tarea que entregas"],
                    ["📰 ", _b("3 puntos"), " por hacer los ejercicios de la lectura de la semana"],
                ]
            ),
            _p("Cuando ganas puntos, te sale un pequeño aviso arriba a la derecha."),
            f("7-logros-mas-puntos"),
            _h(3, "Mis puntos"),
            _p("En ", _b("«Mis puntos»"), " ves tu nivel, cuántos puntos te faltan para el siguiente y cómo sumar más. Con tus puntos vas subiendo de nivel, desde Beginner hasta Meester."),
            f("5-logros-mis-puntos"),
            f("5b-logros-como-sumar"),
            _h(3, "La clasificación del mes"),
            _p("En ", _b("«Clasificación»"), " ves quién va arriba este mes. Hay tres podios: más puntos, más días estudiando y más clases en directo. Cada mes empezamos todos de cero, así que da igual cuándo empezaste."),
            f("6-logros-clasificacion"),
            _h(3, "El sorteo del mes 🎟️"),
            _p("Por cada ", _b("10 puntos"), " que sumas en el mes, tienes una papeleta. A final de mes sorteamos ", _b("una sesión privada de 1 hora con un profe"), ". Cuantas más papeletas, más posibilidades, y no hace falta ir primero para ganar."),
            f("5c-logros-sorteo"),
            _h(3, "¿Dónde están?"),
            _lista(
                [
                    ["En el ordenador: ", _b("«Clasificación»"), " está en la barra de arriba, y ", _b("«Mis puntos»"), " en la barra de la izquierda, dentro de «Mi espacio»."],
                    ["En el móvil: toca las tres rayitas ", _b("☰"), " de arriba a la izquierda. En «Mi espacio» tienes «Mis puntos» y «Clasificación»."],
                ]
            ),
            f("4-logros-menu"),
            _h(2, "3. Avisos en el móvil"),
            _p("La escuela te puede avisar en el móvil de lo importante, sin que tengas que entrar a mirar:"),
            _lista(
                [
                    "Tu rato de neerlandés, los días y a la hora que elegiste en tu plan",
                    "Tu clase en directo, una hora antes",
                    "Tu tarea corregida y la respuesta a tus consultas",
                    "Cada módulo nuevo en cuanto se te abre",
                    "Los mensajes que te escribe el equipo",
                ]
            ),
            _p("Nada de publicidad, y puedes elegir cuáles quieres o quitarlos cuando quieras."),
            _h(3, "Cómo activarlos"),
            _lista(
                [
                    ["En el iPhone, primero pon la escuela en tu pantalla de inicio (el paso 1 de arriba) y ", _b("ábrela desde su icono"), ". Sin eso, el iPhone no deja que lleguen los avisos. En Android no hace falta."],
                    ["Al entrar, te saldrá la ventana ", _b("«¿Te avisamos en el móvil?»"), ". Toca ", _b("«Activar avisos»"), "."],
                    ["Tu móvil te preguntará si permites avisos: pulsa ", _b("Permitir"), "."],
                ],
                numerada=True,
            ),
            f("8-avisos-ventana"),
            _p("Si no te sale la ventana, o quieres cambiar algo: toca tu foto, arriba a la derecha → ", _b("Mi cuenta → «Avisos en el móvil»"), ". Ahí los enciendes y, en «Elegir qué avisos te llegan», eliges cuáles quieres."),
            f("9-avisos-mi-cuenta"),
            _p("¿Alguna duda? Escríbenos en Mensajes y te ayudamos."),
            _p("¡A por ello! 💪"),
            _p("El equipo de Nawar"),
        ],
    }


async def crear_si_toca(db: AsyncSession) -> list[int]:
    """Crea el borrador en cada escuela que aún no lo tenga. Devuelve los org_id tocados."""
    from src.db.novedades import Novedad
    from src.db.organization_config import OrganizationConfig
    from src.db.organizations import Organization
    from src.services.novedades.novedades import ahora_iso
    from src.services.utils.upload_content import upload_content

    if not all((CARPETA / f"{n}.webp").exists() for n in FOTOS):
        logger.warning("Borrador de la novedad: faltan capturas en %s", CARPETA)
        return []
    hechos: list[int] = []
    for org in (await db.execute(select(Organization))).scalars().all():
        try:
            fila = (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org.id))).scalars().first()
            if fila is None or not isinstance(fila.config, dict):
                continue
            marcas = fila.config.get("novedades_borradores")
            marcas = marcas if isinstance(marcas, list) else []
            if MARCA in marcas:
                continue
            for n in FOTOS:
                await upload_content(
                    directory="novedades",
                    type_of_dir="orgs",
                    uuid=org.org_uuid,
                    file_binary=(CARPETA / f"{n}.webp").read_bytes(),
                    file_and_format=f"{n}.webp",
                    allowed_formats=None,
                )
            base = f"/content/orgs/{org.org_uuid}/novedades/"
            ahora = ahora_iso()
            db.add(
                Novedad(
                    org_id=org.id,
                    titulo=TITULO,
                    resumen=RESUMEN,
                    cuerpo=json.dumps(cuerpo(base), ensure_ascii=False),
                    publicada_at="",
                    para="pruebas",
                    autor_id=0,
                    autor_nombre="El equipo de Nawar",
                    creada_at=ahora,
                    cambiada_at=ahora,
                )
            )
            fila.config = {**fila.config, "novedades_borradores": marcas + [MARCA]}
            flag_modified(fila, "config")
            db.add(fila)
            await db.commit()
            hechos.append(org.id)
        except Exception:  # noqa: BLE001
            await db.rollback()
            logger.exception("No se pudo crear el borrador de la novedad en la escuela %s", getattr(org, "id", "?"))
    return hechos
