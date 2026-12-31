"""Estadísticas de la escuela — solo para administradores de la organización."""

import logging

from fastapi.responses import FileResponse
from fastapi import File, UploadFile, APIRouter, Depends, HTTPException, Request
from typing import Optional

from pydantic import BaseModel
from sqlmodel import select
from sqlmodel.ext.asyncio.session import AsyncSession

from src.core.events.database import get_db_session
from src.db.organizations import Organization
from datetime import datetime

from src.db.school_expense import SchoolExpenseWrite, RecurringExpenseWrite
from src.db.school_stats import ManualEntryWrite
from src.services.stats.gastos import borrar_fijo, borrar_gasto, guardar_fijo, guardar_gasto, panel_gastos
from src.db.users import AnonymousUser, PublicUser
from src.security.auth import get_current_user
from src.services.orgs.acceso import exigir_acceso
from src.services.orgs.orgs import rbac_check
from src.services.payments.solicitudes import (
    borrar_solicitud,
    descartar_matricula,
    marcar_contactada,
)
from src.services.stats.school import (
    delete_manual_entry,
    save_manual_entry,
    school_stats,
)

logger = logging.getLogger(__name__)

router = APIRouter()

VALID_KINDS = {"cost", "delivery", "attendance"}


class SolicitudWrite(BaseModel):
    """Si ya se ha escrito a esa persona o no."""

    contacted: bool = True


async def _admin_org(
    request: Request,
    org_id: int,
    current_user: PublicUser | AnonymousUser,
    db_session: AsyncSession,
) -> Organization:
    org = (
        await db_session.execute(select(Organization).where(Organization.id == org_id))
    ).scalars().first()
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    # Los números del negocio no son para los alumnos: hace falta permiso de
    # edición sobre la organización, el mismo que para mandar un aviso.
    await rbac_check(request, org.org_uuid, current_user, "update", db_session)
    return org


@router.get(
    "/org/{org_id}",
    summary="Números de la escuela: ventas, embudo, alumnos y avance por módulo.",
)
async def api_school_stats(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    # Administradores siempre; el closer solo si el administrador le abrió
    # los Números (Panel → Estadísticas → Contactos → "Qué ve el closer").
    await exigir_acceso(request, org_id, current_user, "numeros", db_session)
    return await school_stats(org_id, db_session)


@router.put(
    "/org/{org_id}/manual",
    summary="Guarda un dato que no se puede deducir solo (gasto del mes, asistencia).",
)
async def api_save_manual(
    request: Request,
    org_id: int,
    data: ManualEntryWrite,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_org(request, org_id, current_user, db_session)

    if data.kind not in VALID_KINDS:
        raise HTTPException(status_code=400, detail="Tipo de dato desconocido")
    period = (data.period or "").strip()
    if not period:
        raise HTTPException(status_code=400, detail="Falta el periodo")
    if data.value < 0:
        raise HTTPException(status_code=400, detail="El valor no puede ser negativo")

    entry = await save_manual_entry(
        org_id, data.kind, period, float(data.value),
        (data.label or "").strip(), (data.note or "").strip(), db_session,
    )
    return {
        "id": entry.id,
        "kind": entry.kind,
        "period": entry.period,
        "label": entry.label,
        "value": entry.value,
        "note": entry.note,
        "updated_at": entry.updated_at,
    }


@router.put(
    "/org/{org_id}/solicitudes/{request_id}",
    summary="Marca una solicitud de plaza como ya contactada (o la devuelve a pendiente).",
)
async def api_marcar_solicitud(
    request: Request,
    org_id: int,
    request_id: int,
    data: SolicitudWrite,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    # Marcar "ya le he escrito" es trabajo del closer: pasa con la puerta de
    # contactos, no con la de administrador.
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    resultado = await marcar_contactada(request_id, bool(data.contacted), db_session)
    if resultado is None:
        raise HTTPException(status_code=404, detail="No existe esa solicitud")
    return resultado


@router.delete(
    "/org/{org_id}/solicitudes/{request_id}",
    summary="Borra una solicitud de plaza (para las de prueba).",
)
async def api_borrar_solicitud(
    request: Request,
    org_id: int,
    request_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    # Borrar es de administradores; el closer solo marca "Hecho".
    await _admin_org(request, org_id, current_user, db_session)
    if not await borrar_solicitud(request_id, db_session):
        raise HTTPException(status_code=404, detail="No existe esa solicitud")
    return {"detail": "ok"}


class Descarte(BaseModel):
    email: str


@router.post(
    "/org/{org_id}/matriculas/descartar",
    summary="Quita de las listas a quien llegó al pago y no pagó (pruebas).",
)
async def api_descartar_matricula(
    request: Request,
    org_id: int,
    data: Descarte,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_org(request, org_id, current_user, db_session)
    return {"descartadas": await descartar_matricula(data.email, db_session)}


# ── Gastos: cuadro de mando, no contabilidad (ver src/db/school_expense.py) ──


@router.get("/org/{org_id}/gastos", summary="Gastos apuntados y lo que dicen: margen, coste por matrícula y por alumno.")
async def api_gastos(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_org(request, org_id, current_user, db_session)
    return await panel_gastos(org_id, db_session)


@router.get("/org/{org_id}/dinero", summary="Cada mes: vendido, cobrado, gastado y lo que queda (administradores).")
async def api_dinero(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.stats.dinero import resumen_dinero

    await _admin_org(request, org_id, current_user, db_session)
    return await resumen_dinero(org_id, db_session)


def _validar_gasto(data: SchoolExpenseWrite) -> None:
    try:
        datetime.strptime(data.fecha, "%Y-%m-%d")
    except (TypeError, ValueError):
        raise HTTPException(status_code=400, detail="La fecha no es válida")
    if data.importe is None or data.importe <= 0:
        raise HTTPException(status_code=400, detail="El importe tiene que ser mayor que cero")


@router.post("/org/{org_id}/gastos", summary="Apunta un gasto.")
async def api_nuevo_gasto(
    request: Request,
    org_id: int,
    data: SchoolExpenseWrite,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_org(request, org_id, current_user, db_session)
    _validar_gasto(data)
    g = await guardar_gasto(
        org_id, data.fecha, data.categoria, data.concepto, data.importe, data.nota, db_session,
        proveedor=data.proveedor, numero=data.numero, fijo_id=data.fijo_id, campana_id=data.campana_id,
    )
    return {"id": g.id if g else None}


@router.put("/org/{org_id}/gastos/{gasto_id}", summary="Cambia un gasto.")
async def api_cambiar_gasto(
    request: Request,
    org_id: int,
    gasto_id: int,
    data: SchoolExpenseWrite,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_org(request, org_id, current_user, db_session)
    _validar_gasto(data)
    g = await guardar_gasto(
        org_id, data.fecha, data.categoria, data.concepto, data.importe, data.nota, db_session, gasto_id,
        proveedor=data.proveedor, numero=data.numero, fijo_id=data.fijo_id, campana_id=data.campana_id,
    )
    if g is None:
        raise HTTPException(status_code=404, detail="No existe ese gasto")
    return {"id": g.id}


@router.post("/org/{org_id}/gastos/{gasto_id}/archivo", summary="Sube el PDF o la foto de la factura de un gasto.")
async def api_subir_factura(
    request: Request,
    org_id: int,
    gasto_id: int,
    archivo: UploadFile = File(...),
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_org(request, org_id, current_user, db_session)
    from src.services.stats.gastos import MAX_FACTURA_BYTES, guardar_archivo

    datos = await archivo.read(MAX_FACTURA_BYTES + 1)
    r = await guardar_archivo(org_id, gasto_id, archivo.filename or "", datos, db_session)
    if not r.get("ok"):
        raise HTTPException(status_code=400, detail=r.get("motivo"))
    return r


@router.get("/org/{org_id}/gastos/{gasto_id}/archivo", summary="Baja la factura de un gasto (solo administradores).")
async def api_bajar_factura(
    request: Request,
    org_id: int,
    gasto_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_org(request, org_id, current_user, db_session)
    from src.services.stats.gastos import archivo_de

    r = await archivo_de(org_id, gasto_id, db_session)
    if r is None:
        raise HTTPException(status_code=404, detail="Este gasto no tiene factura")
    ruta, nombre = r
    tipos = {".pdf": "application/pdf", ".png": "image/png", ".webp": "image/webp", ".heic": "image/heic"}
    return FileResponse(
        path=str(ruta),
        media_type=tipos.get(ruta.suffix.lower(), "image/jpeg"),
        filename=nombre,
        content_disposition_type="inline",
        headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"},
    )


@router.post("/org/{org_id}/gastos-fijos", summary="Apunta un gasto fijo mensual.")
async def api_nuevo_fijo(
    request: Request,
    org_id: int,
    data: RecurringExpenseWrite,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_org(request, org_id, current_user, db_session)
    if data.importe is None or data.importe <= 0:
        raise HTTPException(status_code=400, detail="El importe tiene que ser mayor que cero")
    f = await guardar_fijo(org_id, data.model_dump(), db_session)
    return {"id": f.id if f else None}


@router.put("/org/{org_id}/gastos-fijos/{fijo_id}", summary="Cambia un gasto fijo (o lo da de baja poniendo hasta).")
async def api_cambiar_fijo(
    request: Request,
    org_id: int,
    fijo_id: int,
    data: dict,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_org(request, org_id, current_user, db_session)
    f = await guardar_fijo(org_id, data, db_session, fijo_id)
    if f is None:
        raise HTTPException(status_code=404, detail="No existe ese gasto fijo")
    return {"id": f.id}


@router.delete("/org/{org_id}/gastos-fijos/{fijo_id}", summary="Borra un gasto fijo (también de los meses pasados).")
async def api_borrar_fijo(
    request: Request,
    org_id: int,
    fijo_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_org(request, org_id, current_user, db_session)
    if not await borrar_fijo(org_id, fijo_id, db_session):
        raise HTTPException(status_code=404, detail="No existe ese gasto fijo")
    return {"ok": True}


@router.delete("/org/{org_id}/gastos/{gasto_id}", summary="Borra un gasto.")
async def api_borrar_gasto(
    request: Request,
    org_id: int,
    gasto_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_org(request, org_id, current_user, db_session)
    if not await borrar_gasto(org_id, gasto_id, db_session):
        raise HTTPException(status_code=404, detail="No existe ese gasto")
    return {"ok": True}


@router.delete(
    "/org/{org_id}/manual/{entry_id}",
    summary="Borra un dato manual.",
)
async def api_delete_manual(
    request: Request,
    org_id: int,
    entry_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    await _admin_org(request, org_id, current_user, db_session)
    ok = await delete_manual_entry(org_id, entry_id, db_session)
    if not ok:
        raise HTTPException(status_code=404, detail="No existe ese dato")
    return {"detail": "ok"}


@router.get(
    "/org/{org_id}/kpis",
    summary="KPIs de ventas: embudo de la web, entradas, llamadas (asistencia, no-show, cierre) y ventas.",
)
async def api_kpis(
    request: Request,
    org_id: int,
    dias: int = 30,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.security.rbac.constants import CLOSER_ROLE_ID
    from src.services.orgs.acceso import rol_en_la_escuela
    from src.services.stats.kpis import kpis, para_el_closer

    # Administradores y el closer (25/10/2026). Al closer, sin el dinero.
    await exigir_acceso(request, org_id, current_user, "contactos", db_session)
    datos = await kpis(dias, db_session)
    if (await rol_en_la_escuela(current_user.id, org_id, db_session)) == CLOSER_ROLE_ID:
        return para_el_closer(datos)
    return datos


@router.get("/org/{org_id}/cuadro", summary="KPIs: de la agenda a la venta, ROAS, CAC, lo que deja una venta y de dónde vienen (administradores).")
async def api_cuadro(
    request: Request,
    org_id: int,
    periodo: str = "mes",
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.stats.cuadro import cuadro

    await _admin_org(request, org_id, current_user, db_session)
    return await cuadro(org_id, periodo, db_session)


class AjustesKpis(BaseModel):
    iva_pct: Optional[float] = None
    cobro_pct: Optional[float] = None
    clases: Optional[list[dict]] = None
    objetivo: Optional[int] = None
    objetivos: Optional[dict[str, int]] = None


@router.put("/org/{org_id}/cuadro/ajustes", summary="IVA, cobro, coste de las clases y objetivo de los KPIs (administradores).")
async def api_cuadro_ajustes(
    request: Request,
    org_id: int,
    datos: AjustesKpis,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.stats.cuadro import guardar_ajustes

    await _admin_org(request, org_id, current_user, db_session)
    return {"ajustes": await guardar_ajustes(org_id, datos.model_dump(exclude_none=True), db_session)}


@router.get("/org/{org_id}/anuncios", summary="Lo gastado, el ROAS y el CAC de cada campaña de anuncios y del total (administradores).")
async def api_anuncios(
    request: Request,
    org_id: int,
    periodo: str = "mes",
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.stats.anuncios import pagina

    await _admin_org(request, org_id, current_user, db_session)
    return await pagina(org_id, periodo, db_session)


class MetaDesde(BaseModel):
    todo: bool = False


@router.put("/org/{org_id}/meta-ads/desde", summary="Contar también lo gastado en Meta antes de conectarla, o dejar de contarlo (administradores).")
async def api_meta_desde(
    request: Request,
    org_id: int,
    datos: MetaDesde,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.stats import meta_ads

    await _admin_org(request, org_id, current_user, db_session)
    return await meta_ads.contar_desde(org_id, datos.todo, db_session)


@router.post("/org/{org_id}/meta-ads/leer", summary="Leer ahora el gasto de Meta (administradores).")
async def api_meta_leer(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.stats import meta_ads

    await _admin_org(request, org_id, current_user, db_session)
    hecho = await meta_ads.sincronizar(org_id, db_session)
    if hecho.get("ok") is False:
        raise HTTPException(status_code=502, detail=hecho.get("motivo") or "Meta no contesta ahora.")
    return hecho


@router.get(
    "/org/{org_id}/analitica",
    summary="Analítica de las webs: visitas, leads, llamadas y ventas por canal, fuente, campaña y anuncio.",
)
async def api_analitica(
    request: Request,
    org_id: int,
    desde: str = "",
    hasta: str = "",
    modelo: str = "ficha",
    canal: str = "",
    fuente: str = "",
    campana: str = "",
    anuncio: str = "",
    bf_todo: str = "",
    pais: str = "",
    comparar: str = "1",
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.stats.analitica import analitica

    # Solo administradores: lleva lo cobrado por campaña.
    await _admin_org(request, org_id, current_user, db_session)
    return await analitica(
        org_id,
        {"desde": desde, "hasta": hasta, "modelo": modelo, "canal": canal, "fuente": fuente,
         "campana": campana, "anuncio": anuncio, "bf_todo": bf_todo, "pais": pais, "comparar": comparar},
        db_session,
    )


@router.get(
    "/org/{org_id}/plazos",
    summary="Los planes de pago a plazos: en qué pago va cada uno, próximo cobro y fallos.",
)
async def api_plazos(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.payments.plazos import listar_planes

    await _admin_org(request, org_id, current_user, db_session)
    return await listar_planes(db_session)


@router.post(
    "/org/{org_id}/plazos/comprobar",
    summary="Pregunta a Stripe por todos los planes vivos ahora (lo mismo que la tarea diaria).",
)
async def api_comprobar_plazos_todos(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.payments.plazos import listar_planes, sincronizar_planes

    await _admin_org(request, org_id, current_user, db_session)
    resultado = await sincronizar_planes(db_session)
    # Con la regla de los plazos sin pagar ENCENDIDA, también los cancelados
    # que aún deben una factura (pausa.py). Apagada, lo de siempre.
    from src.services.payments import pausa as PA

    if (await PA.regla(db_session))["activa"]:
        resultado["errores"] = int(resultado.get("errores") or 0) + await PA.poner_al_dia_cancelados(db_session)
    return {"resultado": resultado, **(await listar_planes(db_session))}


@router.put(
    "/org/{org_id}/plazos/regla",
    summary="La regla de los plazos sin pagar: encenderla, apagarla o cambiar los días. Nace apagada.",
)
async def api_plazos_regla(
    request: Request,
    org_id: int,
    datos: dict,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.payments import pausa as PA
    from src.services.payments.plazos import listar_planes

    await _admin_org(request, org_id, current_user, db_session)
    await PA.guardar_regla(org_id, datos or {}, db_session)
    return await listar_planes(db_session)


@router.put(
    "/org/{org_id}/plazos/{plan_id}/sin-pausa",
    summary="«No pausar a esta persona»: ponerlo o quitarlo en un plan.",
)
async def api_plazos_sin_pausa(
    request: Request,
    org_id: int,
    plan_id: int,
    datos: dict,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.payments import pausa as PA
    from src.services.payments.plazos import listar_planes

    await _admin_org(request, org_id, current_user, db_session)
    await PA.cambiar_exencion(plan_id, bool((datos or {}).get("sin_pausa")), db_session)
    return await listar_planes(db_session)


@router.post(
    "/org/{org_id}/plazos/{plan_id}/cerrar",
    summary="«Cerrar el plan» (devolución, baja): sale de los que deben y no recibe más cobros ni correos.",
)
async def api_plazos_cerrar(
    request: Request,
    org_id: int,
    plan_id: int,
    datos: dict,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.payments.plazos import cerrar_plan, listar_planes

    await _admin_org(request, org_id, current_user, db_session)
    por = " ".join(x for x in [getattr(current_user, "first_name", ""), getattr(current_user, "last_name", "")] if x).strip()
    d = datos or {}
    r = await cerrar_plan(plan_id, str(d.get("motivo") or ""), por or "el equipo", bool(d.get("en_stripe", True)), db_session)
    return {**r, **(await listar_planes(db_session))}


@router.delete(
    "/org/{org_id}/plazos/{plan_id}/cerrar",
    summary="Volver a abrir un plan cerrado (solo en la escuela).",
)
async def api_plazos_reabrir(
    request: Request,
    org_id: int,
    plan_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.payments.plazos import listar_planes, reabrir_plan

    await _admin_org(request, org_id, current_user, db_session)
    await reabrir_plan(plan_id, db_session)
    return await listar_planes(db_session)


@router.post(
    "/org/{org_id}/plazos/{plan_id}/pagado-fuera",
    summary="«Ya ha pagado por otro sitio»: apunta la cuota como pagada y la marca así en Stripe.",
)
async def api_plazos_pagado_fuera(
    request: Request,
    org_id: int,
    plan_id: int,
    datos: dict,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.payments.plazos import apuntar_pago_fuera, listar_planes

    await _admin_org(request, org_id, current_user, db_session)
    por = " ".join(x for x in [getattr(current_user, "first_name", ""), getattr(current_user, "last_name", "")] if x).strip()
    r = await apuntar_pago_fuera(plan_id, str((datos or {}).get("nota") or ""), por or "el equipo", db_session)
    return {"aviso": r.get("aviso", ""), **(await listar_planes(db_session))}


@router.post(
    "/org/{org_id}/plazos/{plan_id}/cobrar",
    summary="«Cobrar lo que falta»: factura suelta en Stripe para los pagos de un plan que Stripe cortó.",
)
async def api_plazos_cobrar(
    request: Request,
    org_id: int,
    plan_id: int,
    datos: dict,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.payments.plazos import cobrar_lo_que_falta, listar_planes

    await _admin_org(request, org_id, current_user, db_session)
    por = " ".join(x for x in [getattr(current_user, "first_name", ""), getattr(current_user, "last_name", "")] if x).strip()
    r = await cobrar_lo_que_falta(plan_id, bool((datos or {}).get("todas")), por or "el equipo", db_session)
    return {"cobro": r.get("cobro"), **(await listar_planes(db_session))}


@router.post(
    "/org/{org_id}/plazos/{plan_id}/correo",
    summary="Manda a mano uno de los tres correos de cobro (1 fallo, 2 recordatorio, 3 último aviso), o una prueba a quien lo pide.",
)
async def api_plazos_correo(
    request: Request,
    org_id: int,
    plan_id: int,
    datos: dict,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.payments.avisos_cobro import mandar_a_mano
    from src.services.payments.plazos import listar_planes

    await _admin_org(request, org_id, current_user, db_session)
    try:
        paso = int((datos or {}).get("paso") or 0)
    except (TypeError, ValueError):
        paso = 0
    a_mi = str(getattr(current_user, "email", "") or "") if (datos or {}).get("prueba") else ""
    r = await mandar_a_mano(plan_id, paso, db_session, a_mi=a_mi)
    return {"correo": r, **(await listar_planes(db_session))}


@router.post(
    "/org/{org_id}/plazos/{plan_id}/cobrar/anular",
    summary="Anula en Stripe un enlace de «Cobrar lo que falta» aún sin pagar.",
)
async def api_plazos_cobrar_anular(
    request: Request,
    org_id: int,
    plan_id: int,
    datos: dict,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.payments.plazos import anular_cobro, listar_planes

    await _admin_org(request, org_id, current_user, db_session)
    await anular_cobro(plan_id, str((datos or {}).get("factura") or ""), db_session)
    return await listar_planes(db_session)


# ---------------------------------------------------------------------------
# Campañas y su cierre (02/12/2026, Panel → Dinero → Campañas). Solo
# administradores: es dinero. Ver services/stats/campanas_cierre.py.
# ---------------------------------------------------------------------------


class CampanaWrite(BaseModel):
    nombre: str | None = None
    tipo: str | None = None
    utm: str | None = None
    inicio: str | None = None
    fin: str | None = None
    ventas_hasta: str | None = None
    objetivo: str | None = None
    conclusiones: str | None = None
    meta: list[str] | None = None
    cerrada: bool | None = None


@router.get("/org/{org_id}/campanas", summary="Las campañas, para cerrarlas con sus números.")
async def api_campanas(
    request: Request,
    org_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.stats import campanas_cierre as CC
    from src.services.stats.gastos import CATEGORIAS

    await _admin_org(request, org_id, current_user, db_session)
    todo = await CC.con_anuncios(org_id, db_session)
    lista = todo["campanas"]
    bf = CC.sugerida_black_friday()
    return {
        **todo,
        "tipos": CC.TIPOS,
        "categorias": CATEGORIAS,
        "sugerida": None if any(c["utm"] == bf["utm"] for c in lista) else bf,
    }


@router.post("/org/{org_id}/campanas", summary="Crea una campaña.")
async def api_nueva_campana(
    request: Request,
    org_id: int,
    data: CampanaWrite,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.stats import campanas_cierre as CC

    await _admin_org(request, org_id, current_user, db_session)
    return await CC.guardar(org_id, data.model_dump(exclude_none=True), db_session)


@router.put("/org/{org_id}/campanas/{campana_id}", summary="Cambia una campaña (o la cierra).")
async def api_cambiar_campana(
    request: Request,
    org_id: int,
    campana_id: int,
    data: CampanaWrite,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.stats import campanas_cierre as CC

    await _admin_org(request, org_id, current_user, db_session)
    try:
        return await CC.guardar(org_id, data.model_dump(exclude_none=True), db_session, campana_id)
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.delete("/org/{org_id}/campanas/{campana_id}", summary="Borra una campaña (sus gastos se quedan, sin campaña).")
async def api_borrar_campana(
    request: Request,
    org_id: int,
    campana_id: int,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.stats import campanas_cierre as CC

    await _admin_org(request, org_id, current_user, db_session)
    if not await CC.borrar(org_id, campana_id, db_session):
        raise HTTPException(status_code=404, detail="No existe esa campaña")
    return {"ok": True}


@router.get("/org/{org_id}/campanas/{campana_id}/cierre", summary="El cierre de una campaña: dinero, embudo, quién se quedó fuera y KPIs.")
async def api_cierre_campana(
    request: Request,
    org_id: int,
    campana_id: int,
    todas: bool = False,
    current_user: PublicUser = Depends(get_current_user),
    db_session: AsyncSession = Depends(get_db_session),
):
    from src.services.stats import campanas_cierre as CC

    await _admin_org(request, org_id, current_user, db_session)
    try:
        return await CC.cierre_de(org_id, campana_id, db_session, todas)
    except LookupError as e:
        raise HTTPException(status_code=404, detail=str(e))
