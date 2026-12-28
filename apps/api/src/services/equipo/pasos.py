"""
Seguimiento: cómo va cada alumno, su próximo paso, sus tutorías y su historia
(28/12/2026). Usuario: «seguimiento está guay pero simple, me faltan opciones».

Hasta hoy la página dependía de que alguien escribiera una nota. Ahora:

- **Cómo va lo dice la escuela** (`como_va`, pura), con las MISMAS señales que «Para
  hoy» (`para_hoy.candidatos`): si no entra, no avanza, no viene o no entrega. Lo
  que marque una persona ESTA semana en su nota manda sobre eso.
- **Un próximo paso por alumno**: qué hay que hacer, quién y qué día. Si no hay
  ninguno, se enseña lo que propone «Para hoy» y se pone con un botón. A quien se le
  asigna le sale en su Hoy. Un profe solo ve y cierra los suyos; ponerlos, la
  dirección y el monitor.
- **Las tres tutorías** (primera semana, mitad y final) son pasos con número.
- Cerrar un paso apunta también el contacto en «Para hoy», para que no vuelva a
  pedir lo mismo al día siguiente.
- **La historia** junta notas, WhatsApp, llamadas, pasos y tutorías por fecha.

Nada se manda solo al alumno. Los pagos no salen aquí: ni cuentan para cómo va, ni
los ve el monitor. Tabla `seguimiento_paso`; test `test_pasos_seguimiento.py`.
"""

from __future__ import annotations

import re
from datetime import date, datetime, timedelta, timezone
from typing import Any, Optional

from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.seguimiento_contacto import SeguimientoContacto
from src.db.seguimiento_paso import SeguimientoPaso
from src.services.equipo import para_hoy as PH

SEMANAS = 6
TUTORIAS = {1: "Reunión de bienvenida", 2: "Tutoría de la mitad", 3: "Tutoría final"}
RESULTADOS = ("", "hablado", "enviado", "no-contesta")
_REGULAR = ("sin-avanzar", "sin-clases", "sin-tarea")
_PEOR = {"atencion": 0, "regular": 1, "bien": 2}


class PasoError(Exception):
    def __init__(self, mensaje: str, status: int = 400):
        super().__init__(mensaje)
        self.mensaje, self.status = mensaje, status


# ── Lógica pura (con test) ─────────────────────────────────────────────────


def _motivo_corto(clave: str, s: dict, hoy: date) -> str:
    if clave == "acceso":
        return "Aún no ha entrado"
    if clave == "atencion":
        return "Lo ha marcado la dirección"
    if clave == "sin-entrar":
        return f"{PH.dias_desde(s.get('ultima_entrada'), hoy)} días sin entrar"
    if clave == "sin-avanzar":
        return f"{s.get('dias_sin_avanzar')} días sin avanzar"
    if clave == "sin-clases":
        return "No viene a las clases"
    if clave == "sin-tarea":
        return f"{s.get('tareas_seguidas_sin')} tareas sin entregar"
    return ""


def como_va(s: dict, notas_semana: list[dict], hoy: date) -> dict:
    """{estado, por_que}. estado: atencion · regular · bien · nuevo · pausa ·
    terminado. `s`: las señales de `para_hoy.leer`; `notas_semana`: las de esta."""
    marcadas = [n for n in notas_semana if n.get("estado") in _PEOR]
    if marcadas:
        peor = min(marcadas, key=lambda n: _PEOR[n["estado"]])
        return {"estado": peor["estado"], "por_que": f"Lo dice {str(peor.get('por') or 'el equipo').split()[0]}"}
    if s.get("pausa") == "activa":
        return {"estado": "pausa", "por_que": "Formación en pausa"}
    if s.get("camino") == "terminado":
        return {"estado": "terminado", "por_que": "Ha terminado sus 16 semanas"}
    claves = [c for c, _ in PH.candidatos({**s, "debe_pago": False}, hoy)]
    graves = [c for c in claves if c in ("acceso", "atencion", "sin-entrar")]
    medias = [c for c in claves if c in _REGULAR]
    if graves or len(medias) >= 2:
        return {"estado": "atencion", "por_que": " · ".join(_motivo_corto(c, s, hoy) for c in (graves or medias)[:2])}
    if "bienvenida" in claves:
        dias = PH.dias_desde(s.get("alta"), hoy) or 0
        return {"estado": "nuevo", "por_que": "Entró hoy" if not dias else f"Entró hace {PH._plural(dias, 'día', 'días')}"}
    if medias:
        return {"estado": "regular", "por_que": _motivo_corto(medias[0], s, hoy)}
    if s.get("modulo_nuevo"):
        return {"estado": "bien", "por_que": "Ha superado un módulo"}
    if s.get("camino") == "ultimas":
        return {"estado": "bien", "por_que": "En la recta final"}
    return {"estado": "bien", "por_que": "Al día"}


def sugerido(rec: dict) -> Optional[dict]:
    """Lo que propone «Para hoy», como próximo paso. Los pagos, no."""
    if rec.get("estado") != "hoy" or rec.get("motivo") == "pago":
        return None
    que = {"whatsapp": "Escribirle por WhatsApp", "llamada": "Llamarle"}.get(rec.get("canal") or "", "Decidir qué hacer")
    return {"que": que, "por_que": rec.get("por_que") or "", "motivo": rec.get("motivo") or ""}


def hechas_en(semana: dict) -> int:
    """Lo que hizo esa semana, para la barrita: partes de la formación, clases en
    directo a las que vino y tareas entregadas."""
    return (
        int(semana.get("hechas") or 0)
        + int((semana.get("directo") or {}).get("fue") or 0)
        + sum(1 for t in semana.get("tareas") or [] if t.get("estado") not in ("pendiente", None))
    )


def historia(contactos: list[dict], notas: list[dict], pasos: list[dict]) -> list[dict]:
    """Lo último primero. Un contacto que salió de cerrar un paso no se repite."""
    out: list[dict] = []
    de_pasos = {p["hecho_at"] for p in pasos if p["hecho_at"]}
    verbo = {
        ("whatsapp", "enviado"): "WhatsApp", ("correo", "enviado"): "Recordatorio por correo", ("llamada", "hablado"): "Llamada",
        ("whatsapp", "hablado"): "Hablaron por WhatsApp", ("llamada", "no-contesta"): "Le llamó y no contestó", ("whatsapp", "no-contesta"): "WhatsApp sin respuesta",
    }
    for c in contactos:
        if c["at"] in de_pasos or c["resultado"] in ("pospuesto", "descartado"):
            continue
        out.append({"at": c["at"], "dia": c["dia"], "titulo": verbo.get((c["canal"], c["resultado"]), "Hablaron"), "texto": c["nota"] or PH.MOTIVOS.get(c["motivo"], {}).get("nombre", ""), "por": c["por"]})
    for n in notas:
        texto = "\n".join(t for t in (n["como_va"], f"Necesita: {n['necesita']}" if n["necesita"] else "", f"Le preocupa: {n['preocupa']}" if n["preocupa"] else "") if t)
        out.append({"at": n["cambiado_at"], "dia": str(n["cambiado_at"] or n["semana"])[:10], "titulo": "Nota", "texto": texto, "por": n["por"], "estado": n["estado"]})
    como = {"hablado": "", "enviado": "Le escribió", "no-contesta": "No contestó", "": ""}
    for p in pasos:
        if not p["hecho_at"]:
            continue
        texto = " ".join(t for t in (f"{como[p['resultado']]}." if como.get(p["resultado"]) else "", p["nota"]) if t)
        out.append({"at": p["hecho_at"], "dia": p["hecho_dia"], "titulo": p["que"], "texto": texto, "por": p["hecho_por"], "tutoria": p["numero"] if p["tipo"] == "tutoria" else 0})
    out.sort(key=lambda x: str(x["at"] or x["dia"]), reverse=True)
    return out


def _dia_ok(valor: Any) -> str:
    d = PH._dia(valor)
    return d.isoformat() if d else ""


# ── Leer ───────────────────────────────────────────────────────────────────


def _dict(p: SeguimientoPaso, hoy: str = "") -> dict:
    from src.services.panel.tandas import dia_nl

    d = {
        c: getattr(p, c)
        for c in ("id", "user_id", "tipo", "numero", "que", "motivo", "quien_id", "quien", "dia", "hora", "hecho_at", "hecho_por", "resultado", "creado_por")
    }
    return {**d, "nota": p.nota or "", "hecho_dia": dia_nl(p.hecho_at) if p.hecho_at else "", "vencido": bool(hoy and not p.hecho_at and p.dia and p.dia < hoy)}


async def _todos(org_id: int, db: AsyncSession, user_id: Optional[int] = None) -> list[SeguimientoPaso]:
    q = select(SeguimientoPaso).where(SeguimientoPaso.org_id == org_id)
    if user_id:
        q = q.where(SeguimientoPaso.user_id == int(user_id))
    return list((await db.execute(q.order_by(SeguimientoPaso.dia, SeguimientoPaso.id))).scalars().all())  # type: ignore[arg-type]


async def mesa(org_id: int, db: AsyncSession, admin: bool, yo: str = "", solo: Optional[int] = None) -> dict:
    """Todo lo de la página, de una vez."""
    from src.services.equipo.equipo import miembros

    datos = await PH.leer(org_id, db, admin, yo, solo=solo, semanas_n=SEMANAS)
    hoy = datos["hoy"]
    por: dict[int, list[dict]] = {}
    for p in await _todos(org_id, db, solo):
        por.setdefault(int(p.user_id), []).append(_dict(p, hoy))
    alumnos = []
    for a in datos["alumnos"]:
        pasos = por.get(a["user_id"], [])
        abiertos = [p for p in pasos if not p["hecho_at"]]
        alumnos.append(
            {
                **{k: a[k] for k in ("user_id", "nombre", "avatar", "grupos", "telefono", "alta", "ultima_entrada", "semana", "camino", "modulo", "seguir", "objetivo", "objetivo_texto", "problema")},
                "como_va": a["como_va"],
                "semanas": [{"lunes": w["lunes"], "hechas": w["hechas"], "directo": w["directo"], "tareas": w["tareas"], "frase": w["frase"], "antes_de_entrar": w["antes_de_entrar"], "total": hechas_en(w)} for w in a["semanas"]],
                "pasos": abiertos,
                "sugerido": sugerido(a["recomendacion"]) if not abiertos else None,
                "tutorias": [{"numero": n, "nombre": nombre, "hecha": next((p["hecho_dia"] for p in pasos if p["tipo"] == "tutoria" and p["numero"] == n and p["hecho_at"]), "")} for n, nombre in TUTORIAS.items()],
                "notas": a["notas"],
                "historia": historia(a["contactos"], a["notas"], pasos)[:40],
            }
        )
    mes = hoy[:7]
    return {
        "hoy": hoy,
        "alumnos": alumnos,
        "gente": [{"id": m["id"], "nombre": m["nombre"], "rol": m["rol"]} for m in await miembros(org_id, db)],
        "tutorias_mes": {
            "hechas": sum(1 for ps in por.values() for p in ps if p["tipo"] == "tutoria" and p["hecho_dia"][:7] == mes),
            "puestas": sum(1 for ps in por.values() for p in ps if p["tipo"] == "tutoria" and not p["hecho_at"]),
        },
    }


async def de_una_persona(org_id: int, quien_id: int, db: AsyncSession) -> list[dict]:
    """Sus pasos de hoy, atrasados y de los próximos 3 días, para su Hoy."""
    from src.db.users import User
    from src.services.equipo.equipo import nombre_de
    from src.services.panel.tandas import hoy_nl

    hoy = hoy_nl()
    tope = (date.fromisoformat(hoy) + timedelta(days=3)).isoformat()
    filas = (
        await db.execute(
            select(SeguimientoPaso, User)
            .join(User, User.id == SeguimientoPaso.user_id)
            .where(SeguimientoPaso.org_id == org_id, SeguimientoPaso.quien_id == int(quien_id), SeguimientoPaso.hecho_at == "", SeguimientoPaso.dia <= tope)
            .order_by(SeguimientoPaso.dia, SeguimientoPaso.id)  # type: ignore[arg-type]
        )
    ).all()
    return [{"id": p.id, "user_id": p.user_id, "alumno": nombre_de(u), "que": p.que, "dia": p.dia, "hora": p.hora, "vencido": p.dia < hoy, "es_hoy": p.dia == hoy} for p, u in filas]


# ── Poner, cambiar y cerrar ────────────────────────────────────────────────


async def _responsable(org_id: int, quien_id: Any, db: AsyncSession) -> tuple[int, str]:
    from src.services.equipo.equipo import miembros

    m = next((m for m in await miembros(org_id, db) if int(m["id"]) == int(quien_id or 0)), None)
    if m is None:
        raise PasoError("Elige quién lo hace")
    return int(m["id"]), m["nombre"]


async def _uno(org_id: int, paso_id: int, db: AsyncSession) -> SeguimientoPaso:
    p = (await db.execute(select(SeguimientoPaso).where(SeguimientoPaso.id == int(paso_id), SeguimientoPaso.org_id == org_id))).scalars().first()
    if p is None:
        raise PasoError("Ese paso ya no está", 404)
    return p


def _hora(valor: Any) -> str:
    t = str(valor or "").strip()[:5]
    return t if re.fullmatch(r"([01]\d|2[0-3]):[0-5]\d", t) else ""


async def crear(org_id: int, user_id: int, datos: dict, por: str, por_id: int, db: AsyncSession) -> dict:
    from src.db.user_organizations import UserOrganization
    from src.services.panel.tandas import hoy_nl

    es_alumno = (await db.execute(select(UserOrganization.id).where(UserOrganization.org_id == org_id, UserOrganization.user_id == int(user_id), UserOrganization.role_id == 4))).first()
    if not es_alumno:
        raise PasoError("No es un alumno de la escuela", 404)
    tipo = "tutoria" if datos.get("tipo") == "tutoria" else ""
    dia = _dia_ok(datos.get("dia"))
    if not dia or dia < hoy_nl():
        raise PasoError("Elige un día de hoy en adelante")
    numero = 0
    que = str(datos.get("que") or "").strip()[:200]
    if tipo:
        suyas = [p for p in await _todos(org_id, db, user_id) if p.tipo == "tutoria"]
        if any(not p.hecho_at for p in suyas):
            raise PasoError("Ya tiene una tutoría puesta: cambia el día de esa")
        libres = [n for n in TUTORIAS if n not in {p.numero for p in suyas}]
        if not libres:
            raise PasoError("Ya ha tenido sus tres tutorías")
        numero = int(datos.get("numero") or 0) if int(datos.get("numero") or 0) in libres else libres[0]
        que = TUTORIAS[numero]
    if not que:
        raise PasoError("Escribe qué hay que hacer")
    quien_id, quien = await _responsable(org_id, datos.get("quien_id"), db)
    motivo = str(datos.get("motivo") or "")
    p = SeguimientoPaso(
        org_id=org_id, user_id=int(user_id), tipo=tipo, numero=numero, que=que, motivo=motivo if motivo in PH.MOTIVOS and motivo != "pago" else "",
        quien_id=quien_id, quien=quien[:160], dia=dia, hora=_hora(datos.get("hora")), creado_at=datetime.now(timezone.utc).isoformat(), creado_por=(por or "")[:160], creado_por_id=int(por_id or 0),
    )
    db.add(p)
    await db.commit()
    await db.refresh(p)
    return _dict(p, hoy_nl())


async def cambiar(org_id: int, paso_id: int, datos: dict, db: AsyncSession) -> dict:
    from src.services.panel.tandas import hoy_nl

    p = await _uno(org_id, paso_id, db)
    if p.hecho_at:
        raise PasoError("Ese paso ya está hecho")
    if datos.get("dia") is not None:
        dia = _dia_ok(datos["dia"])
        if not dia or dia < hoy_nl():
            raise PasoError("Elige un día de hoy en adelante")
        p.dia = dia
    if datos.get("hora") is not None:
        p.hora = _hora(datos["hora"])
    if datos.get("quien_id"):
        p.quien_id, p.quien = await _responsable(org_id, datos["quien_id"], db)
    if (datos.get("que") or "").strip() and not p.tipo:
        p.que = datos["que"].strip()[:200]
    db.add(p)
    await db.commit()
    await db.refresh(p)
    return _dict(p, hoy_nl())


async def hacer(org_id: int, paso_id: int, datos: dict, por: str, por_id: int, manda: bool, db: AsyncSession) -> dict:
    """Cerrar un paso. `manda`: la dirección o el monitor; los demás, solo el suyo."""
    from src.services.panel.tandas import hoy_nl

    p = await _uno(org_id, paso_id, db)
    if not manda and int(p.quien_id) != int(por_id):
        raise PasoError("Ese paso no es tuyo", 403)
    if p.hecho_at:
        return _dict(p, hoy_nl())
    resultado = str(datos.get("resultado") or "")
    if resultado not in RESULTADOS:
        raise PasoError("Ese resultado no vale")
    p.hecho_at, p.hecho_por = datetime.now(timezone.utc).isoformat(), (por or "")[:160]
    p.resultado, p.nota = resultado, str(datos.get("nota") or "").strip()[:2000]
    db.add(p)
    # Para que «Para hoy» sepa que ya se ha hablado con él y espere.
    if p.tipo == "tutoria" and not resultado:
        resultado = "hablado"
    if resultado:
        motivo = p.motivo or ("bienvenida" if p.tipo and p.numero == 1 else "check-in" if p.tipo else "volver")
        canal = "llamada" if resultado == "hablado" or p.que.lower().startswith("llam") else "whatsapp"
        db.add(
            SeguimientoContacto(
                org_id=org_id, user_id=p.user_id, motivo=motivo, canal=canal, resultado=resultado, nota="", volver_el="",
                por=p.hecho_por, por_id=int(por_id or 0), at=p.hecho_at, dia=hoy_nl(),
            )
        )
    await db.commit()
    await db.refresh(p)
    PH._cache.clear()
    return _dict(p, hoy_nl())


async def deshacer(org_id: int, paso_id: int, db: AsyncSession) -> None:
    """Quitar un paso, hecho o no, con el contacto que apuntó."""
    p = await _uno(org_id, paso_id, db)
    if p.hecho_at:
        for c in (await db.execute(select(SeguimientoContacto).where(SeguimientoContacto.org_id == org_id, SeguimientoContacto.user_id == p.user_id, SeguimientoContacto.at == p.hecho_at))).scalars().all():
            await db.delete(c)
    await db.delete(p)
    await db.commit()
    PH._cache.clear()
