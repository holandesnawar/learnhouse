"""
El certificado de finalización de la formación (28/12/2026).

Decidido con el usuario: **terminar no es aprobar**. Son dos papeles:
- **Certificado de finalización** («heeft afgerond»): quien supera los 10
  módulos, el 80 % de las clases de cada uno. Es lo de este archivo y sale solo.
- **Diploma** («met goed gevolg»): quien además aprueba el examen final. Aún no
  existe, porque el examen no está hecho.
Quien no completa la formación no recibe ninguno de los dos.

Hasta hoy el certificado pedía el 100 % de lo que hubiera subido. Fallaba por los
dos lados: una sola clase sin abrir lo dejaba sin él, y con los módulos 8 a 10
sin subir lo habría dado al terminar el 7. Ahora se cuentan los MÓDULOS y tienen
que estar los 10 (uno con menos de 10 clases aún se está grabando). Un módulo se
supera con la misma regla que da su insignia y abre el siguiente.

Los certificados ya dados no se tocan. Los demás cursos siguen con el 100 %.
"""
from __future__ import annotations

from datetime import datetime
from uuid import uuid4

from sqlalchemy import func
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.courses.certifications import Certifications, CertificateUser
from src.db.courses.courses import Course
from src.db.users import User
from src.services.courses import avance_modulos as AM
from src.services.insignias.insignias import insignias_de

MODULOS = 10
NOMBRE = "Formación Holandés Nawar A0-A1"


def es_la_formacion(course: Course | None) -> bool:
    uuid = (course.course_uuid if course else "") or ""
    return uuid.removeprefix("course_") == AM.FORMACION_UUID


def superada(modulos: list[dict], hechas: dict[int, datetime]) -> bool:
    """¿Tiene los 10 módulos superados? Pura, con test."""
    suyos = {i["numero"] for i in insignias_de(modulos, hechas) if i["conseguida"]}
    return set(range(1, MODULOS + 1)) <= suyos


def acaba_de_superarla(modulos: list[dict], hechas: dict[int, datetime], clase: int | None) -> bool:
    """¿Ha sido justo con esta clase? Pura, con test."""
    antes = {c: f for c, f in hechas.items() if c != clase}
    return superada(modulos, hechas) and not superada(modulos, antes)


async def estado(user_id: int, course_id: int, db: AsyncSession, clase: int | None = None) -> tuple[bool, bool]:
    """(la tiene superada, ha sido justo con esta clase)."""
    modulos = await AM.modulos_en_orden(course_id, db)
    if len({m["numero"] for m in modulos} & set(range(1, MODULOS + 1))) < MODULOS:
        return False, False  # aún no están los 10 módulos: nadie puede tenerla
    hechas = await AM.clases_hechas(user_id, course_id, db)
    return superada(modulos, hechas), acaba_de_superarla(modulos, hechas, clase)


async def asegurar_plantilla(db: AsyncSession) -> bool:
    """LearnHouse solo da certificado si el curso tiene uno configurado. Lo crea el
    arranque si la formación no lo tiene; el que haya no se toca."""
    curso = await AM.curso_formacion(db)
    if not curso or not curso.id:
        return False
    if (await db.execute(select(Certifications.id).where(Certifications.course_id == curso.id))).first():
        return False
    ahora = str(datetime.now())
    db.add(
        Certifications(
            course_id=curso.id,
            certification_uuid=f"certification_{uuid4()}",
            config={
                "certification_name": NOMBRE,
                "certification_description": "",
                "certification_type": "completion",
                "certificate_pattern": "professional",
                "certificate_instructor": "",
            },
            creation_date=ahora,
            update_date=ahora,
        )
    )
    await db.commit()
    return True


async def comprobar(codigo: str, db: AsyncSession) -> dict | None:
    """Lo que ve quien comprueba un papel nuestro, sin cuenta: el nombre, qué es, de
    qué curso y de qué día. Nada más (ni correo ni usuario). Da igual cómo escriba
    las mayúsculas o si deja espacios."""
    limpio = "".join((codigo or "").split()).lower()
    if not 8 <= len(limpio) <= 80:
        return None
    fila = (
        await db.execute(
            select(CertificateUser, Certifications, Course, User)
            .join(Certifications, Certifications.id == CertificateUser.certification_id)
            .join(Course, Course.id == Certifications.course_id)
            .join(User, User.id == CertificateUser.user_id)
            .where(func.lower(CertificateUser.user_certification_uuid) == limpio)
        )
    ).first()
    if not fila:
        return None
    dado, plantilla, curso, persona = fila
    return {
        "codigo": dado.user_certification_uuid,
        "documento": "certificado",
        "nombre": " ".join(p for p in ((persona.first_name or "").strip(), (persona.last_name or "").strip()) if p),
        "curso": (plantilla.config or {}).get("certification_name") or curso.name,
        "fecha": str(dado.created_at or "")[:10],
    }
