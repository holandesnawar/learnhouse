"""
La «Lectura semanal» (12/11/2026).

Usuario: "en Recursos, cada semana un texto: la lectura de esta semana arriba
y luego pasa a un archivo de lecturas, con el texto, todo lo que va escrito y
su vídeo… que salga al inicio también como lectura de esta semana". Los
ejercicios van en la comunidad: la lectura solo enlaza al post.

Qué es una lectura (todo opcional menos el título y la semana):
- `semana`: el LUNES de su semana (AAAA-MM-DD). Se publica sola ese lunes,
  en hora de Países Bajos: antes, solo la ve el equipo.
- `titulo` (en neerlandés) y `titulo_es`.
- `hoja`: el PDF de la hoja hecha en Claude Design ({url, name, size}),
  subido con el almacén de adjuntos de la escuela, como Recursos.
- `texto` y `traduccion`: el texto en neerlandés, para leerlo en pantalla y
  escucharlo, y su traducción (se enseña plegada).
- `palabras`: [{nl, es, ejemplo}] — las palabras de la semana.
- `video`: el enlace del vídeo (NOS Jeugdjournaal, YouTube…).
- `video_equipo`: el vídeo solo lo ve el equipo, que lo pone en la clase
  (vídeos con licencia que no se dejan incrustar, como los de Nieuwsbegrip).
- `comunidad`: el enlace a la publicación de los ejercicios en la comunidad.
- `portada`: la foto del tema ({url, name}), para el archivo de lecturas
  (01/12/2026: «un mini banner o foto del tema de la semana, así no queda tan
  soso el archivo»). Sin ella, la pantalla usa la miniatura del vídeo de
  YouTube si la hay, y si no, una portada azul con un libro.

Dónde se guarda: en la configuración de la escuela (org_config `lecturas`,
una lista). Sin tabla nueva: son unas 50 al año y se leen todas a la vez.

⚠️ El texto de Nieuwsbegrip NO se sube tal cual (su licencia es para
colegios): la lectura la escribe la escuela con su tema de base.
"""

import json
import logging
import re
from datetime import date, datetime, timedelta
from typing import Any, Optional
from uuid import uuid4
from zoneinfo import ZoneInfo

from fastapi import HTTPException, UploadFile
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.db.organization_config import OrganizationConfig
from src.db.organizations import Organization

logger = logging.getLogger(__name__)

CLAVE = "lecturas"
NL = ZoneInfo("Europe/Amsterdam")
MAX_TEXTO = 6000
MAX_PALABRAS = 30
MAX_EJERCICIOS = 30
TIPOS_EJERCICIO = ("vf", "op", "hu", "ab")


def hoy_nl() -> date:
    return datetime.now(NL).date()


def lunes_de(valor: Any) -> str:
    """El lunes de la semana de esa fecha (AAAA-MM-DD). Vacío si no vale."""
    try:
        d = date.fromisoformat(str(valor or "")[:10])
    except ValueError:
        return ""
    return (d - timedelta(days=d.weekday())).isoformat()


def _texto(valor: Any, tope: int) -> str:
    return str(valor or "").replace("\r\n", "\n").strip()[:tope]


def _url(valor: Any) -> str:
    u = str(valor or "").strip()
    if not u:
        return ""
    if not re.match(r"^https?://", u, re.I):
        raise HTTPException(status_code=400, detail="El enlace tiene que empezar por https://")
    return u[:600]


def leer_palabras(valor: Any) -> list[dict]:
    """Las palabras de la semana, vengan como lista o como texto pegado
    (una por línea: «de fiets | la bici | Ik ga met de fiets.»)."""
    filas: list = []
    if isinstance(valor, str):
        for linea in valor.splitlines():
            partes = [p.strip() for p in re.split(r"\s*[|\t]\s*", linea.strip(" -•*")) if p.strip()]
            if partes:
                filas.append({"nl": partes[0], "es": partes[1] if len(partes) > 1 else "", "ejemplo": " ".join(partes[2:])})
    elif isinstance(valor, list):
        filas = [p for p in valor if isinstance(p, dict)]
    salida = []
    for p in filas:
        nl = _texto(p.get("nl"), 80)
        if not nl:
            continue
        salida.append({"nl": nl, "es": _texto(p.get("es"), 120), "ejemplo": _texto(p.get("ejemplo"), 200)})
    return salida[:MAX_PALABRAS]


def leer_ejercicios(valor: Any) -> list[dict]:
    """Los ejercicios sobre el texto (14/11/2026: "en la lectura, un botón
    para hacer los ejercicios ahí mismo y ver la respuesta"). La pantalla
    del equipo pega el texto y lo convierte (`lib/nawar/ejerciciosLectura.ts`);
    aquí se comprueba cada uno. Tipos:
    - vf: verdadero o falso (correcta = «waar» / «niet waar»);
    - op: elegir (correcta + otras opciones, se barajan al enseñarlas);
    - hu: completar el hueco «___» (con opciones, se elige; sin, se escribe);
    - ab: escribir tú (sin corrección: «correcta» es un ejemplo de respuesta).
    No se guarda lo que contesta cada alumno: es para corregirse solo."""
    salida: list[dict] = []
    for e in valor if isinstance(valor, list) else []:
        if not isinstance(e, dict):
            continue
        tipo = str(e.get("tipo") or "").strip().lower()
        pregunta = _texto(e.get("pregunta"), 400)
        correcta = _texto(e.get("correcta"), 200)
        if tipo not in TIPOS_EJERCICIO or not pregunta or (tipo != "ab" and not correcta):
            continue
        if tipo == "vf":
            correcta = "niet waar" if "niet" in correcta.lower() or correcta.lower() in ("falso", "no") else "waar"
        opciones = []
        for o in e.get("opciones") or []:
            o = _texto(o, 200)
            if o and o.lower() != correcta.lower() and o.lower() not in [x.lower() for x in opciones]:
                opciones.append(o)
        salida.append(
            {
                "tipo": tipo,
                "pregunta": pregunta,
                "correcta": correcta,
                "opciones": opciones[:5] if tipo in ("op", "hu") else [],
                "explicacion": _texto(e.get("explicacion"), 400),
            }
        )
    return salida[:MAX_EJERCICIOS]


def limpiar(datos: dict, antes: Optional[dict] = None) -> dict:
    """Una lectura lista para guardar. Lo que no venga se queda como estaba."""
    base = dict(antes or {})
    if "semana" in datos or not base.get("semana"):
        semana = lunes_de(datos.get("semana"))
        if not semana:
            raise HTTPException(status_code=400, detail="Elige la semana de la lectura")
        base["semana"] = semana
    if "titulo" in datos or not base.get("titulo"):
        titulo = _texto(datos.get("titulo"), 140)
        if not titulo:
            raise HTTPException(status_code=400, detail="La lectura necesita un título")
        base["titulo"] = titulo
    for campo, tope in (("titulo_es", 140), ("texto", MAX_TEXTO), ("traduccion", MAX_TEXTO)):
        if campo in datos:
            base[campo] = _texto(datos.get(campo), tope)
    for campo in ("video", "comunidad"):
        if campo in datos:
            base[campo] = _url(datos.get(campo))
    if "video_equipo" in datos:
        base["video_equipo"] = bool(datos.get("video_equipo"))
    # «Sin portada» (01/12/2026): no usar la miniatura del vídeo; sale la
    # portada azul con el libro.
    if "sin_portada" in datos:
        base["sin_portada"] = bool(datos.get("sin_portada"))
    if "palabras" in datos:
        base["palabras"] = leer_palabras(datos.get("palabras"))
    if "ejercicios" in datos:
        base["ejercicios"] = leer_ejercicios(datos.get("ejercicios"))
    base.setdefault("id", uuid4().hex[:12])
    return base


def para_alumnos(lectura: dict) -> dict:
    """Con «Solo para el equipo» marcado (`video_equipo`), el enlace del vídeo
    no le llega al alumno: es un vídeo con licencia (Nieuwsbegrip…) que el profe
    o el monitor pone en la clase compartiendo pantalla. El alumno solo sabe que
    lo verá en la clase (`video_en_clase`)."""
    if not (lectura.get("video_equipo") and lectura.get("video")):
        return lectura
    copia = {k: v for k, v in lectura.items() if k not in ("video", "video_equipo")}
    copia["video_en_clase"] = True
    return copia


def partir(lecturas: list[dict], hoy: date, equipo: bool) -> dict:
    """{actual, archivo, proximas}. La actual es la de la semana más reciente
    que ya ha empezado; el archivo, las anteriores (la más nueva arriba).
    Las de semanas que aún no han llegado solo las ve el equipo."""
    hoy_s = hoy.isoformat()
    ordenadas = sorted(
        (l for l in lecturas if isinstance(l, dict) and l.get("semana")),
        key=lambda l: (l["semana"], l.get("creada", "")),
        reverse=True,
    )
    if not equipo:
        ordenadas = [para_alumnos(l) for l in ordenadas]
    publicadas = [l for l in ordenadas if l["semana"] <= hoy_s]
    proximas = sorted((l for l in ordenadas if l["semana"] > hoy_s), key=lambda l: l["semana"])
    return {
        "actual": publicadas[0] if publicadas else None,
        "archivo": publicadas[1:],
        "proximas": proximas if equipo else [],
    }


# ── Guardar en la configuración de la escuela ─────────────────────────────


async def _fila(org_id: int, db_session: AsyncSession) -> OrganizationConfig:
    fila = (
        await db_session.execute(select(OrganizationConfig).where(OrganizationConfig.org_id == org_id))
    ).scalars().first()
    if fila is None:
        raise HTTPException(status_code=500, detail="La escuela no tiene configuración")
    return fila


def _de_config(config: Any) -> list[dict]:
    valor = (config or {}).get(CLAVE) if isinstance(config, dict) else None
    return [l for l in valor if isinstance(l, dict)] if isinstance(valor, list) else []


async def todas(org_id: int, db_session: AsyncSession) -> list[dict]:
    return _de_config((await _fila(org_id, db_session)).config)


async def _guardar(org_id: int, lecturas: list[dict], db_session: AsyncSession) -> None:
    fila = await _fila(org_id, db_session)
    config = json.loads(json.dumps(fila.config or {}))
    config[CLAVE] = lecturas
    fila.config = config
    fila.update_date = str(datetime.now())
    db_session.add(fila)
    await db_session.commit()


async def para_mi(org_id: int, equipo: bool, db_session: AsyncSession) -> dict:
    return partir(await todas(org_id, db_session), hoy_nl(), equipo)


def aviso_de(lecturas: list[dict], ahora: datetime) -> dict | None:
    """El aviso de la campana: la lectura de ESTA semana, mientras lo sea y
    como mucho 7 días. La fecha es el lunes en que salió (00:00 de Países
    Bajos) o, si se creó más tarde, cuándo se creó: así enciende el punto de
    la campana en el momento en que de verdad aparece. Pura."""
    ahora = ahora.astimezone(NL)
    actual = partir(lecturas, ahora.date(), False)["actual"]
    if not actual:
        return None
    try:
        lunes = datetime.fromisoformat(actual["semana"]).replace(tzinfo=NL)
    except ValueError:
        return None
    salio = lunes
    try:
        creada = datetime.fromisoformat(actual.get("creada") or "")
        if creada.tzinfo and creada > salio:
            salio = creada
    except ValueError:
        pass
    if (ahora - lunes).days >= 7:
        return None
    titulo = actual.get("titulo") or ""
    es = actual.get("titulo_es") or ""
    return {
        "id": f"lectura:{actual.get('id')}",
        "kind": "lectura",
        "title": f"Nueva lectura de la semana: {titulo}",
        "excerpt": (es + ". " if es else "") + "Está en Recursos, con su audio y sus palabras.",
        "url": "/recursos?ver=lecturas",
        "date": salio.astimezone(ZoneInfo("UTC")).isoformat(),
    }


async def avisos(org_id: int, db_session: AsyncSession) -> list[dict]:
    aviso = aviso_de(await todas(org_id, db_session), datetime.now(NL))
    return [aviso] if aviso else []


async def crear(org_id: int, datos: dict, autor: str, db_session: AsyncSession) -> dict:
    lecturas = await todas(org_id, db_session)
    nueva = limpiar(datos)
    nueva["creada"] = datetime.now(NL).isoformat(timespec="seconds")
    nueva["por"] = autor[:60]
    lecturas.append(nueva)
    await _guardar(org_id, lecturas, db_session)
    return nueva


async def editar(org_id: int, lectura_id: str, datos: dict, db_session: AsyncSession) -> dict:
    lecturas = await todas(org_id, db_session)
    for i, l in enumerate(lecturas):
        if l.get("id") == lectura_id:
            lecturas[i] = limpiar(datos, l)
            await _guardar(org_id, lecturas, db_session)
            return lecturas[i]
    raise HTTPException(status_code=404, detail="Esa lectura no existe")


async def borrar(org_id: int, lectura_id: str, db_session: AsyncSession) -> dict:
    lecturas = await todas(org_id, db_session)
    quedan = [l for l in lecturas if l.get("id") != lectura_id]
    if len(quedan) == len(lecturas):
        raise HTTPException(status_code=404, detail="Esa lectura no existe")
    # El PDF se queda en el almacén: borrarlo a la primera es perderlo por un clic.
    await _guardar(org_id, quedan, db_session)
    return {"ok": True}


async def subir_hoja(org_id: int, lectura_id: str, file: UploadFile, db_session: AsyncSession) -> dict:
    from src.services.communities.attachments import upload_attachment

    nombre = (file.filename or "").lower()
    if not nombre.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="La hoja tiene que ser un PDF")
    org = (await db_session.execute(select(Organization).where(Organization.id == org_id))).scalars().first()
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found")
    lecturas = await todas(org_id, db_session)
    for l in lecturas:
        if l.get("id") == lectura_id:
            guardado = await upload_attachment(file, org.org_uuid)
            l["hoja"] = {"url": guardado["url"], "name": guardado["name"][:160], "size": int(guardado.get("size") or 0)}
            await _guardar(org_id, lecturas, db_session)
            return l
    raise HTTPException(status_code=404, detail="Esa lectura no existe")


_EXT_FOTO = ("jpg", "jpeg", "png", "webp", "gif")


async def subir_portada(org_id: int, lectura_id: str, file: UploadFile, db_session: AsyncSession) -> dict:
    """La foto del tema de la semana. Se guarda con el almacén de adjuntos (que
    la comprueba por su contenido, no por el nombre)."""
    from src.services.communities.attachments import upload_attachment

    nombre = (file.filename or "").lower()
    tipo = (file.content_type or "").lower()
    if not (tipo.startswith("image/") or nombre.rsplit(".", 1)[-1] in _EXT_FOTO):
        raise HTTPException(status_code=400, detail="La portada tiene que ser una foto (JPG, PNG o WEBP)")
    org = (await db_session.execute(select(Organization).where(Organization.id == org_id))).scalars().first()
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found")
    lecturas = await todas(org_id, db_session)
    for l in lecturas:
        if l.get("id") == lectura_id:
            guardado = await upload_attachment(file, org.org_uuid)
            if guardado.get("kind") != "image":
                raise HTTPException(status_code=400, detail="La portada tiene que ser una foto (JPG, PNG o WEBP)")
            l["portada"] = {"url": guardado["url"], "name": guardado["name"][:160]}
            l.pop("sin_portada", None)
            await _guardar(org_id, lecturas, db_session)
            return l
    raise HTTPException(status_code=404, detail="Esa lectura no existe")


async def quitar_portada(org_id: int, lectura_id: str, db_session: AsyncSession) -> dict:
    lecturas = await todas(org_id, db_session)
    for l in lecturas:
        if l.get("id") == lectura_id:
            l.pop("portada", None)
            await _guardar(org_id, lecturas, db_session)
            return l
    raise HTTPException(status_code=404, detail="Esa lectura no existe")


async def quitar_hoja(org_id: int, lectura_id: str, db_session: AsyncSession) -> dict:
    lecturas = await todas(org_id, db_session)
    for l in lecturas:
        if l.get("id") == lectura_id:
            l.pop("hoja", None)
            await _guardar(org_id, lecturas, db_session)
            return l
    raise HTTPException(status_code=404, detail="Esa lectura no existe")
