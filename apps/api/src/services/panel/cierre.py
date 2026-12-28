"""
Fin de curso: qué pasa cuando un alumno termina sus 16 semanas (28/12/2026).

Hasta hoy no pasaba nada: seguía entrando a las clases en directo sin fecha de fin
y nadie le escribía. Decidido con el usuario:
- **Las clases en directo son 16 semanas (4 meses), para todos.** No 6 meses.
- **No todos siguen.** «A los que de verdad hayan hecho por aprender, no a todos.
  Los que no se lo han tomado en serio, fuera: ni renta venderles el siguiente
  nivel.» Por eso NADA sale solo: la dirección elige, alumno a alumno.
  - **sigue**: correo de Rida con su certificado (o lo que le falta), la última
    llamada y el siguiente nivel; la plataforma se le queda abierta sin fecha de fin.
  - **termina**: correo corto y educado, sin llamada ni venta. Conserva la
    plataforma los 6 meses que contrató y entonces se cierra sola.
- La escuela solo PROPONE (`propuesta`, pura): lo que ha avanzado, las clases a las
  que fue, sus tareas y si sigue entrando.

⚠️ **APAGADO hasta que el usuario lo encienda** (org_config `cierre_curso.activo`; «lo
dejamos listo, pero sin salir nada fuera»): se mira y uno se manda la carta a sí mismo,
pero no se guarda ninguna decisión, no se escribe a nadie y la tarea diaria no hace nada.

Quien entró desde `INDEFINIDO_DESDE` compró con acceso indefinido a la plataforma:
aunque termine aquí, no se le cierra. ⚠️ No quitar esa comprobación.

Las clases se apagan con los interruptores de `acceso_persona.py` (se ve en su ficha y
se puede deshacer) al día siguiente de su último día, en la tarea de cada mañana
(`tarea_diaria`), y solo a quien ya tiene decisión. Los pagos no se tocan.
Solo administradores. Test `test_cierre.py`.
"""

from __future__ import annotations

import json
import logging
from datetime import date, datetime, timedelta, timezone
from typing import Any, Optional

from sqlalchemy import func
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.cierre_alumno import CierreAlumno

logger = logging.getLogger(__name__)

#: Desde esta semana sale en la página: da tiempo a decidir antes del final.
DESDE_SEMANA = 14
#: Quien entra desde este día tiene la plataforma sin fecha de fin (la oferta nueva).
INDEFINIDO_DESDE = "2026-12-28"
DECISIONES = ("sigue", "termina")
CLAVE = "cierre_curso"
_MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()


class CierreError(Exception):
    def __init__(self, mensaje: str, status: int = 400):
        super().__init__(mensaje)
        self.mensaje, self.status = mensaje, status


# ── Lógica pura (con test) ─────────────────────────────────────────────────


def en_letra(iso: str) -> str:
    d = date.fromisoformat(iso)
    return f"{d.day} de {_MESES[d.month - 1]}"


def propuesta(avance_pct: int, directo: int, tareas: int, dias_sin_entrar: Optional[int]) -> str:
    """«sigue», «termina» o «mirar» (a medias: lo tiene que ver una persona)."""
    puntos = 2 if avance_pct >= 50 else 1 if avance_pct >= 25 else 0
    puntos += 2 if directo >= 8 else 1 if directo >= 4 else 0
    puntos += 1 if tareas >= 4 else 0
    puntos += 1 if dias_sin_entrar is not None and dias_sin_entrar <= 14 else 0
    return "sigue" if puntos >= 4 else "termina" if puntos <= 1 else "mirar"


def indefinido(entro: str, decision: str) -> bool:
    return decision == "sigue" or (entro or "") >= INDEFINIDO_DESDE


def ultimo_dia(termina: str, hoy: str) -> str:
    """Su último día de clases: el de la semana 16, nunca uno que ya pasó."""
    return max(termina or hoy, hoy)


def _lista(numeros: list[int]) -> str:
    t = [str(n) for n in numeros]
    return t[0] if len(t) == 1 else ", ".join(t[:-1]) + " y " + t[-1]


def _certificado(a: dict) -> str:
    if a.get("certificado"):
        return "Has superado los 10 módulos: aquí tienes tu certificado, con tu nombre.\n[certificado]"
    faltan, sin_subir = a.get("faltan") or [], a.get("sin_subir") or []
    if faltan:
        cual = f"te falta el módulo {faltan[0]}" if len(faltan) == 1 else f"te faltan los módulos {_lista(faltan)}"
        extra = " Los últimos los estamos terminando de grabar y te avisaremos cuando estén." if sin_subir else ""
        return f"Para tu certificado {cual}. Sale solo, con tu nombre, en cuanto termines los 10.{extra}"
    if not a.get("superado"):
        return "Tu certificado sale solo, con tu nombre, en cuanto termines los 10 módulos."
    return "Has superado todo lo que hay publicado. Los últimos módulos los estamos terminando de grabar: te avisaremos cuando estén y, al hacerlos, tu certificado sale solo."


def carta(a: dict, decision: str, clases_hasta: str, hoy: str) -> dict:
    """El correo, para que la dirección lo lea y lo retoque antes de mandarlo.
    `a` = {nombre, entro, acceso_hasta, hechas, directo, certificado, faltan, sin_subir, superado}."""
    nombre = (a.get("nombre") or "").split(" ")[0]
    hola = f"¡Hola, {nombre}!" if nombre else "¡Hola!"
    cuando = "terminan hoy" if clases_hasta <= hoy else f"terminan el {en_letra(clases_hasta)}"
    if decision == "termina":
        abierta = "La plataforma se queda abierta para ti, con las lecciones y la comunidad." if indefinido(a.get("entro") or "", decision) else (
            f"Las lecciones y la comunidad las sigues teniendo hasta el {en_letra(a['acceso_hasta'])}: si te quedó algo a medias, aún puedes hacerlo." if (a.get("acceso_hasta") or "") > hoy else "")
        partes = [
            hola,
            f"Has llegado al final de tus 16 semanas, y con ellas {cuando} tus clases en directo.",
            abierta,
            "Tu certificado sale solo, con tu nombre, si superas los 10 módulos." if not a.get("certificado") else _certificado(a),
            "Gracias por haber confiado en nosotros. Si algún día quieres retomarlo, escríbenos.",
            "Un saludo,\nRida",
        ]
        return {"asunto": "Tus 16 semanas han terminado", "texto": "\n\n".join(p for p in partes if p)}
    hechos = [f"{a['hechas']} lecciones hechas" if a.get("hechas") else "", f"{a['directo']} clases en directo" if a.get("directo") else ""]
    hechos = [h for h in hechos if h]
    partes = [
        hola,
        "Has llegado al final de tus 16 semanas." + (f" Son {' y '.join(hechos)}." if hechos else ""),
        "Eso no lo hace todo el mundo. Se nota que te lo has tomado en serio, y quería decírtelo yo.",
        _certificado(a),
        f"Tus clases en directo {cuando}. La plataforma no: las lecciones, la comunidad y la app se quedan abiertas para ti, sin fecha de fin.",
        "Antes de cerrar me gustaría hablar contigo una última vez, unos 20 minutos: qué has conseguido, qué te falta y cómo seguir.\n[llamada]",
        "Ahí te contamos también lo siguiente, Holandés Intermedio, del A1 al A2. Todavía no está abierto, y quienes habéis llegado hasta aquí vais primero.",
        "Un abrazo,\nRida",
    ]
    return {"asunto": f"{nombre}, has llegado al final" if nombre else "Has llegado al final", "texto": "\n\n".join(partes)}


# ── Base de datos ──────────────────────────────────────────────────────────


def _ahora() -> str:
    return datetime.now(timezone.utc).isoformat()


async def de_todos(db: AsyncSession) -> dict[int, CierreAlumno]:
    return {int(c.user_id): c for c in (await db.execute(select(CierreAlumno))).scalars().all()}


async def _config(org_id: int, db: AsyncSession):
    from src.db.organization_config import OrganizationConfig

    return (await db.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))).scalars().first()


async def _ajustes(org_id: int, db: AsyncSession) -> dict:
    c = await _config(org_id, db)
    v = (c.config or {}).get(CLAVE) if c is not None and isinstance(c.config, dict) else None
    return v if isinstance(v, dict) else {}


async def enlace_llamada(org_id: int, db: AsyncSession) -> str:
    return str((await _ajustes(org_id, db)).get("llamada") or "")


async def activo(org_id: int, db: AsyncSession) -> bool:
    return (await _ajustes(org_id, db)).get("activo") is True


async def _guardar_ajuste(org_id: int, clave: str, valor: Any, db: AsyncSession) -> None:
    from sqlalchemy.orm.attributes import flag_modified

    c = await _config(org_id, db)
    if c is None:
        raise CierreError("La escuela no tiene configuración", 404)
    c.config = {**(c.config or {}), CLAVE: {**(await _ajustes(org_id, db)), clave: valor}}
    flag_modified(c, "config")
    db.add(c)
    await db.commit()


async def encender(org_id: int, si: bool, db: AsyncSession) -> bool:
    await _guardar_ajuste(org_id, "activo", bool(si), db)
    return bool(si)


async def guardar_enlace(org_id: int, url: Any, db: AsyncSession) -> str:
    limpio = str(url or "").strip()[:400]
    if limpio and not limpio.startswith("https://"):
        raise CierreError("El enlace tiene que empezar por https://")
    await _guardar_ajuste(org_id, "llamada", limpio, db)
    return limpio


async def _certificados(db: AsyncSession) -> dict[int, str]:
    from src.db.courses.certifications import CertificateUser, Certifications
    from src.services.courses import avance_modulos as AM

    curso = await AM.curso_formacion(db)
    if not curso or not curso.id:
        return {}
    filas = (
        await db.execute(
            select(CertificateUser.user_id, CertificateUser.user_certification_uuid)
            .join(Certifications, Certifications.id == CertificateUser.certification_id)
            .where(Certifications.course_id == curso.id)
        )
    ).all()
    return {int(u): str(c) for u, c in filas}


async def _modulos(ids: list[int], db: AsyncSession) -> tuple[dict[int, list[int]], list[int]]:
    """(por alumno, los módulos publicados que aún no ha superado; los que faltan por subir)."""
    from src.services.courses import avance_modulos as AM
    from src.services.courses.certificado_formacion import MODULOS
    from src.services.insignias.insignias import insignias_de

    curso = await AM.curso_formacion(db)
    if not curso or not curso.id:
        return {}, []
    ms = await AM.modulos_en_orden(curso.id, db)
    listos = {i["numero"] for i in insignias_de(ms, {}) if not i["preparando"]} & set(range(1, MODULOS + 1))
    faltan = {}
    for uid in ids:
        suyos = {i["numero"] for i in insignias_de(ms, await AM.clases_hechas(uid, curso.id, db)) if i["conseguida"]}
        faltan[uid] = sorted(listos - suyos)
    return faltan, sorted(set(range(1, MODULOS + 1)) - listos)


async def pagina(org_id: int, db: AsyncSession, solo: Optional[int] = None) -> dict:
    """Quién está terminando o ha terminado, lo que propone la escuela y la carta."""
    from src.db.tareas import TareaEntrega
    from src.services.courses.certificado_formacion import MODULOS
    from src.services.panel.alumnos import listar_alumnos
    from src.services.panel.camino import camino
    from src.services.equipo.para_hoy import dias_desde
    from src.services.panel.tandas import hoy_nl

    hoy = hoy_nl()
    cierres = await de_todos(db)
    c = await camino(org_id, db, solo=solo)
    tocan = [
        a for a in c["alumnos"]
        if a["user_id"] in cierres or a["estado"] == "terminado" or (a["estado"] not in ("en-pausa", "sin-fecha", "sin-empezar") and int(a.get("semana") or 0) >= DESDE_SEMANA)
    ]
    ids = [a["user_id"] for a in tocan]
    progreso = {a["user_id"]: a for a in (await listar_alumnos(org_id, db, solo=solo))["alumnos"]} if ids else {}
    tareas = {
        int(u): int(n)
        for u, n in (await db.execute(select(TareaEntrega.user_id, func.count()).where(TareaEntrega.user_id.in_(ids)).group_by(TareaEntrega.user_id))).all()  # type: ignore[attr-defined]
    } if ids else {}
    certs = await _certificados(db) if ids else {}
    faltan, sin_subir = await _modulos(ids, db) if ids else ({}, [])
    alumnos = []
    for a in tocan:
        uid = a["user_id"]
        p = progreso.get(uid)
        if p is None:
            continue
        hechas, total = int(p.get("hechas") or 0), int(p.get("total") or 0)
        pct = round(hechas * 100 / total) if total else 0
        sin = dias_desde(p.get("ultima_entrada"), date.fromisoformat(hoy))
        d = {
            "user_id": uid, "nombre": a["nombre"], "email": a["email"], "telefono": p.get("telefono") or "",
            "entro": a["entro"], "semana": a["semana"], "termina": a["termina"], "acceso_hasta": a["acceso_hasta"],
            "avance": pct, "hechas": hechas, "directo": a["clases_directo"], "tareas": tareas.get(uid, 0), "dias_sin_entrar": sin,
            "certificado": certs.get(uid, ""), "faltan": faltan.get(uid, []), "sin_subir": sin_subir,
            "superado": len(sin_subir) < MODULOS and not faltan.get(uid),
            "propuesta": propuesta(pct, a["clases_directo"], tareas.get(uid, 0), sin),
            "clases_hasta": ultimo_dia(a["termina"], hoy), "indefinido": indefinido(a["entro"], ""),
        }
        f = cierres.get(uid)
        d["cierre"] = None if f is None else {
            "decision": f.decision, "clases_hasta": f.clases_hasta, "cerradas": bool(f.cerradas_at), "correo_at": f.correo_at,
            "fuera": bool(f.fuera_at), "por": f.por, "at": f.at, "indefinido": indefinido(a["entro"], f.decision),
        }
        d["cartas"] = {x: carta(d, x, d["clases_hasta"], hoy) for x in DECISIONES}
        alumnos.append(d)
    alumnos.sort(key=lambda x: (x["cierre"] is not None, x["termina"] or "9999", x["nombre"].lower()))
    return {"hoy": hoy, "alumnos": alumnos, "llamada": await enlace_llamada(org_id, db), "sin_subir": sin_subir, "activo": await activo(org_id, db), "aviso": c.get("aviso") or ""}


async def _botones(org_id: int, certificado: str, texto: str, db: AsyncSession) -> list[tuple[str, str, str]]:
    from src.services.users.emails import _school_url

    base = _school_url().rstrip("/")
    todos = [
        ("certificado", "Ver mi certificado", f"{base}/certificates/{certificado}" if certificado else ""),
        ("llamada", "Planear mi última llamada", await enlace_llamada(org_id, db) or f"{base}/mensajes"),
    ]
    # Solo los que lleva el texto: quien borra «[llamada]» no quiere el botón.
    return [b for b in todos if b[2] and f"[{b[0]}]" in texto]


async def _mandar(org_id: int, para: str, certificado: str, asunto: str, texto: str, db: AsyncSession) -> None:
    from src.services.email.utils import en_hilo
    from src.services.users.emails import send_cierre_curso_email

    asunto, texto = (asunto or "").strip()[:160], (texto or "").strip()[:6000]
    if not asunto or not texto:
        raise CierreError("El correo necesita asunto y texto")
    botones = await _botones(org_id, certificado, texto, db)
    # Una marca sin botón no se queda escrita en el correo.
    puestas = {f"[{b[0]}]" for b in botones}
    texto = "\n".join(x for x in texto.split("\n") if x.strip() not in {"[certificado]", "[llamada]"} - puestas)
    await en_hilo(send_cierre_curso_email, para, asunto=asunto, texto=texto, botones=botones)


async def probar(org_id: int, user_id: int, para: str, asunto: str, texto: str, db: AsyncSession) -> None:
    await _mandar(org_id, para, (await _certificados(db)).get(int(user_id), ""), f"[Prueba] {asunto}", texto, db)


async def decidir(org_id: int, user_id: int, datos: dict, por: str, por_id: int, db: AsyncSession) -> dict:
    """La decisión de una persona. Con `correo`, se lo manda (una vez); con `paso`, deja
    la última llamada apuntada en Seguimiento a nombre de quien decide."""
    decision = str(datos.get("decision") or "")
    if decision not in DECISIONES:
        raise CierreError("Elige si sigue o termina")
    if not await activo(org_id, db):
        raise CierreError("El fin de curso está apagado: no se guarda ni se manda nada", 409)
    a = next((x for x in (await pagina(org_id, db, solo=int(user_id)))["alumnos"]), None)
    if a is None:
        raise CierreError("Este alumno todavía no está terminando", 404)
    from src.services.panel.tandas import hoy_nl

    hoy = hoy_nl()
    try:
        hasta = date.fromisoformat(str(datos.get("clases_hasta") or a["clases_hasta"])[:10]).isoformat()
    except ValueError as exc:
        raise CierreError("Esa fecha no vale") from exc
    if hasta < hoy:
        raise CierreError("Su último día de clases tiene que ser hoy o más tarde")
    f = (await db.execute(select(CierreAlumno).where(CierreAlumno.user_id == int(user_id)))).scalars().first()
    if f is not None and f.cerradas_at and hasta != f.clases_hasta:
        raise CierreError("Sus clases ya están cerradas: pulsa «Deshacer» y vuelve a decidir")
    f = f or CierreAlumno(org_id=org_id, user_id=int(user_id))
    f.decision, f.clases_hasta, f.por, f.at = decision, hasta, (por or "")[:160], _ahora()
    db.add(f)
    await db.commit()
    aviso = ""
    if datos.get("correo"):
        try:
            await _mandar(org_id, a["email"], a["certificado"], str(datos.get("asunto") or ""), str(datos.get("texto") or ""), db)
            f.correo_at = _ahora()
            db.add(f)
            await db.commit()
        except CierreError:
            raise
        except Exception:  # noqa: BLE001
            logger.exception("El correo de fin de curso no salió")
            aviso = "Decisión guardada, pero el correo no ha salido. Vuelve a intentarlo."
    if decision == "sigue" and datos.get("paso"):
        from src.services.equipo import pasos

        try:
            await pasos.crear(org_id, int(user_id), {"que": "Última llamada: cómo termina y siguiente nivel", "dia": (date.fromisoformat(hoy) + timedelta(days=3)).isoformat(), "quien_id": por_id}, por, por_id, db)
        except pasos.PasoError as exc:
            aviso = aviso or f"Decisión guardada. La llamada no se ha apuntado: {exc.mensaje}"
    return {"aviso": aviso}


async def deshacer(org_id: int, user_id: int, por: str, db: AsyncSession) -> None:
    f = (await db.execute(select(CierreAlumno).where(CierreAlumno.user_id == int(user_id), CierreAlumno.org_id == org_id))).scalars().first()
    if f is None:
        return
    from src.services.panel import acceso_cerrado, acceso_persona

    for r in json.loads(f.cerradas or "[]"):
        try:
            await acceso_persona.poner(org_id, int(user_id), r, None, por, db)
        except acceso_persona.AccesoError:
            continue  # esa clase ya no existe
    if f.fuera_at:
        await acceso_cerrado.abrir(org_id, int(user_id), db)
    await db.delete(f)
    await db.commit()


async def _apagar_clases(f: CierreAlumno, db: AsyncSession) -> None:
    from src.services.panel import acceso_persona

    ficha = await acceso_persona.ficha(f.org_id, f.user_id, db)
    apagadas = []
    for c in ficha["clases"]:
        if c["ve"]:
            await acceso_persona.poner(f.org_id, f.user_id, c["recurso"], False, "Fin de sus 16 semanas", db)
            apagadas.append(c["recurso"])
    f.cerradas, f.cerradas_at = json.dumps(apagadas), _ahora()
    db.add(f)
    await db.commit()


async def tarea_diaria(org_id: int, db: AsyncSession) -> dict:
    """Cada mañana: las clases de quien ya pasó su último día y, a los 6 meses, la
    formación de quien terminó aquí. Solo con decisión tomada. Solo cifras."""
    from src.db.user_organizations import UserOrganization
    from src.services.panel import acceso_cerrado
    from src.services.panel.pausa_formacion import acceso_hasta, de_todos as pausas_de
    from src.services.panel.tandas import dia_nl, hoy_nl

    hoy, n = hoy_nl(), {"clases_cerradas": 0, "fuera": 0, "fallos": 0}
    if not await activo(org_id, db):
        return n
    pendientes = [(int(f.id), int(f.user_id)) for f in (await de_todos(db)).values() if f.org_id == org_id and not (f.cerradas_at and f.fuera_at)]
    pausas = await pausas_de(db)
    for fid, uid in pendientes:
        try:
            f = await db.get(CierreAlumno, fid)
            if f is None:
                continue
            if not f.cerradas_at and f.clases_hasta and hoy > f.clases_hasta:
                await _apagar_clases(f, db)
                n["clases_cerradas"] += 1
            if f.decision == "termina" and not f.fuera_at:
                alta = (await db.execute(select(UserOrganization.creation_date).where(UserOrganization.org_id == org_id, UserOrganization.user_id == uid))).scalars().first()
                entro = dia_nl(alta) if alta else ""
                fin = acceso_hasta(entro, (pausas.get(uid) or {}).get("dias", 0)) if entro else ""
                if fin and hoy > fin and not indefinido(entro, f.decision):
                    await acceso_cerrado.cerrar(org_id, uid, "Terminaron sus 6 meses de acceso", False, "Fin de curso", db)
                    f.fuera_at = _ahora()
                    db.add(f)
                    await db.commit()
                    n["fuera"] += 1
        except Exception:  # noqa: BLE001 — uno que falla no para a los demás
            logger.exception("Fin de curso: un alumno falló")
            await db.rollback()
            n["fallos"] += 1
    return n
