/**
 * Las campañas y su cierre (02/12/2026, Panel → Dinero → Campañas). Servidor:
 * apps/api/src/services/stats/campanas_cierre.py.
 */
import { getAPIUrl } from '@services/config/config'
import { RequestBodyWithAuthHeader } from '@services/utils/ts/requests'

const base = () => `${getAPIUrl()}stats`

export type Campana = {
  id: number
  nombre: string
  tipo: string
  tipo_nombre: string
  utm: string
  inicio: string
  fin: string
  ventas_hasta: string
  objetivo: string
  conclusiones: string
  cerrada_at: string
  /** Las campañas de Meta que son de esta (sus ids). */
  meta: string[]
  /** Las que cuentan: las elegidas o, si nadie ha elegido, las que la escuela reconoce. */
  meta_ids?: string[]
  /** Lo gastado en anuncios de principio a fin. */
  anuncios?: Recorrido
  otros_cents?: number
}

export type Recorrido = { inicio: string; ultimo: string; activa: boolean; total_cents: number; meses: Record<string, number> }
/** Una campaña de Meta que no es de ninguna de las nuestras. */
export type CampanaSuelta = Recorrido & { id: string; nombre: string; utm: string }

export type ListaCampanas = {
  campanas: Campana[]
  sueltas: CampanaSuelta[]
  tipos: Record<string, string>
  categorias: Record<string, string>
  sugerida: Partial<Campana> | null
}

export type PersonaCierre = { email: string; nombre: string; telefono: string; fuente: string; dia: string; detalle: string }
export type GrupoCierre = { clave: string; titulo: string; hacer: string; n: number; pct: number | null; personas: PersonaCierre[] }
export type LineaGasto = {
  id: number | null
  categoria: string
  concepto: string
  proveedor: string
  fecha: string
  importe_cents: number
  nota: string
  origen: 'apuntado' | 'anuncios' | 'comision'
}

export type Cierre = {
  campana: Campana
  personas: number
  nuevos: number
  ya_conocian: number
  ventas_hasta: string
  calendly: boolean
  embudo: { clave: string; titulo: string; n: number; pct_total: number | null; pct_paso: number | null }[]
  dinero: {
    ebook_cents: number
    ebook_n: number
    formacion: { ventas: number; vendido_cents: number; cobrado_cents: number; por_cobrar_cents: number; ticket_medio_cents: number; a_plazos: number }
    ingresos_cobrados_cents: number
    ingresos_vendidos_cents: number
    gasto_total_cents: number
    por_categoria: { categoria: string; cents: number }[]
    lineas: LineaGasto[]
    comisiones: { total_cents: number; pagada_cents: number; detalle: { nombre: string; closer: string; cents: number; pagada: boolean; pct: number }[] }
    en_caja_cents: number
    por_cobrar_cents: number
    por_pagar_cents: number
    resultado_final_cents: number
    resultado_hoy_cents: number
  }
  kpis: Record<string, number | null>
  meta: {
    configurado: boolean
    leido_at: string
    error: string
    /** Lo que gastó cada campaña de Meta en los días de esta. `cuenta`: ya está en los gastos. */
    posibles: { id: string; nombre: string; gasto_cents: number; sugerida: boolean; elegida: boolean; cuenta: boolean }[]
    /** Publicidad apuntada a mano que parece de Meta: contaría dos veces. */
    a_mano: { concepto: string; importe_cents: number }[]
  }
  grupos: GrupoCierre[]
  motivos_no_encaja: { motivo: string; n: number }[]
  fuentes: { fuente: string; canal: string; personas: number; ebook: number; reservaron: number; vinieron: number; pagaron: number; vendido_cents: number; pct_venta: number | null }[]
  serie: { dia: string; entraron: number; ventas: number }[]
  ventas: { email: string; nombre: string; fuente: string; dia: string; vendido_cents: number; cobrado_cents: number; plazos: boolean; closer: string; comision_cents: number; ebook: boolean; por_campana?: boolean }[]
  /** Si cuenta también las ventas de esas fechas de gente que no pasó por la campaña. */
  todas?: boolean
  otras_ventas?: { email: string; nombre: string; fuente: string; entro: string; dia: string; vendido_cents: number; cobrado_cents: number; plazos: boolean; closer: string; contada: boolean }[]
  otras_totales?: { ventas: number; vendido_cents: number; cobrado_cents: number }
}

async function pedir<T>(url: string, metodo: string, cuerpo: unknown, token?: string): Promise<{ ok: boolean; datos?: T; error?: string }> {
  if (!token) return { ok: false, error: 'Sin sesión' }
  try {
    const r = await fetch(`${base()}${url}`, RequestBodyWithAuthHeader(metodo, cuerpo, null, token))
    const d = await r.json().catch(() => ({}))
    if (r.ok) return { ok: true, datos: d as T }
    const det = (d as any)?.detail
    return { ok: false, error: typeof det === 'string' ? det : 'No se ha podido' }
  } catch {
    return { ok: false, error: 'No se ha podido conectar' }
  }
}

export const listarCampanas = (orgId: number, token?: string) => pedir<ListaCampanas>(`/org/${orgId}/campanas`, 'GET', null, token)
export const crearCampana = (orgId: number, datos: Partial<Campana>, token?: string) => pedir<Campana>(`/org/${orgId}/campanas`, 'POST', datos, token)
export const cambiarCampana = (orgId: number, id: number, datos: Partial<Campana> & { cerrada?: boolean }, token?: string) =>
  pedir<Campana>(`/org/${orgId}/campanas/${id}`, 'PUT', datos, token)
export const borrarCampana = (orgId: number, id: number, token?: string) => pedir<{ ok: boolean }>(`/org/${orgId}/campanas/${id}`, 'DELETE', null, token)
export const cierreDe = (orgId: number, id: number, token?: string, todas = false) =>
  pedir<Cierre>(`/org/${orgId}/campanas/${id}/cierre${todas ? '?todas=true' : ''}`, 'GET', null, token)

/** Un gasto de la campaña: es un gasto normal (sale también en Gastos). */
export const apuntarGasto = (
  orgId: number,
  datos: { fecha: string; categoria: string; concepto: string; importe: number; nota?: string; proveedor?: string; campana_id: number },
  token?: string,
  id?: number
) => pedir<{ id: number }>(`/org/${orgId}/gastos${id ? `/${id}` : ''}`, id ? 'PUT' : 'POST', { nota: '', numero: '', fijo_id: 0, ...datos }, token)

export const quitarGasto = (orgId: number, id: number, token?: string) => pedir<{ ok: boolean }>(`/org/${orgId}/gastos/${id}`, 'DELETE', null, token)

export function eur(cents: number | null | undefined, decimales = false): string {
  if (cents === null || cents === undefined) return '—'
  return (cents / 100).toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: decimales ? 2 : 0, minimumFractionDigits: decimales ? 2 : 0, useGrouping: 'always' } as Intl.NumberFormatOptions)
}
