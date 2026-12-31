'use client'
/**
 * KPIs, el cuadro nuevo (28/12/2026). Lo calcula el servidor:
 * apps/api/src/services/stats/cuadro.py (y las cuentas, en formulas.py).
 */
import { getAPIUrl } from '@services/config/config'

export type PeriodoKpis = '7' | 'mes' | 'mes-pasado' | '90' | 'todo'
export type ClaseCoste = { nombre: string; importe_cents: number; veces: number }
export type AjustesKpis = { iva_pct: number; cobro_pct: number; clases: ClaseCoste[]; objetivo: number; objetivos: Record<string, number> }
export type EmbudoKpis = {
  agendaron: number
  vinieron: number
  oferta: number
  compraron: number
  pct_vinieron: number | null
  pct_oferta: number | null
  pct_compraron: number | null
  no_vino: number
  cancelaron: number
  sin_apuntar: number
  no_encajan: number
  dijo_que_si: number
  piensa: number
  mas_adelante: number
  por_venir: number
}
export type CanalKpis = {
  canal: string
  nombre: string
  leads: number
  agendan: number
  vienen: number
  compran: number
  vendido_cents: number
  gastado_cents: number
  cac_cents: number | null
  roas: number | null
}
export type EstadoMeta = { configurado: boolean; desde: string; leido_at: string; error: string; moneda: string; compras: { configurado: boolean; avisadas: number; error: string } }
export type Cuadro = {
  periodo: PeriodoKpis
  desde: string
  hasta: string
  ventas: number
  vendido_cents: number
  cobrado_cents: number
  antes: { desde: string; hasta: string; ventas: number; vendido_cents: number } | null
  objetivo: number | null
  mes: string
  embudo: EmbudoKpis
  ventas_sin_llamada: number
  gasto: { publicidad: number; contenido: number; total_cents: number }
  cac_cents: number | null
  cac_anuncios_cents: number | null
  roas: number | null
  vendido_anuncios_cents: number
  venta: {
    precio_cents: number
    iva_cents: number
    comision_cents: number
    cobro_cents: number
    cac_cents: number
    queda_cents: number
    queda_pct: number
    roas_minimo: number | null
    comision_pct: number
    iva_pct: number
    cobro_pct: number
  }
  fijo: { clases_cents: number; programas_cents: number; ventas: number | null }
  palanca: { clave: 'asistencia' | 'oferta' | 'cierre' | 'agendas'; ahora: number; meta: number; ventas_al_mes: number; cents: number } | null
  canales: CanalKpis[]
  falta: { sin_apuntar: number; sin_gasto: boolean; publicidad_doble: boolean; calendly: string }
  meta: EstadoMeta
  ajustes: AjustesKpis
}

async function pedir<T>(ruta: string, token: string, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  const res = await fetch(`${getAPIUrl()}stats/org/${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    credentials: 'include',
    cache: 'no-store',
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  })
  const datos = await res.json().catch(() => null)
  if (!res.ok) throw new Error(datos && typeof datos.detail === 'string' ? datos.detail : 'No se han podido leer los datos')
  return datos as T
}

export const getCuadro = (orgId: number, periodo: PeriodoKpis, token: string) => pedir<Cuadro>(`${orgId}/cuadro?periodo=${periodo}`, token)
export const guardarAjustesKpis = (orgId: number, datos: Partial<AjustesKpis>, token: string) => pedir<{ ajustes: AjustesKpis }>(`${orgId}/cuadro/ajustes`, token, 'PUT', datos)
export const leerMeta = (orgId: number, token: string) => pedir<{ ok: boolean; campanas: number; sin_utm: number }>(`${orgId}/meta-ads/leer`, token, 'POST')

// ── Anuncios por campaña (30/12/2026): apps/api/src/services/stats/anuncios.py ──
export type FilaAnuncios = {
  clave: string
  utm: string
  nombre: string
  id?: number | null
  plataforma?: string
  de_meta?: boolean
  gastado_cents: number
  leads: number
  agendan: number
  vienen: number
  compran: number
  vendido_cents: number
  por_lead_cents: number | null
  cac_cents: number | null
  roas: number | null
  /** De principio a fin, no solo en las fechas elegidas. */
  inicio?: string
  ultimo?: string
  activa?: boolean
  total_cents?: number
  /** Las campañas de Meta que hay dentro, si comparten enlace. */
  partes?: { nombre: string; gastado_cents: number }[]
  personas?: { email: string; nombre: string; etapa: string; when: string }[]
}
export type PaginaAnuncios = {
  periodo: PeriodoKpis
  desde: string
  hasta: string
  filas: FilaAnuncios[]
  total: Omit<FilaAnuncios, 'clave' | 'utm' | 'nombre'> & { publicidad_cents: number; contenido_cents: number }
  roas_minimo: number | null
  meta: Omit<EstadoMeta, 'compras'>
  /** Cuánto gastó cada campaña cada mes. */
  meses: { columnas: string[]; filas: { clave: string; nombre: string; activa: boolean; meses: Record<string, number>; total_cents: number }[]; total: Record<string, number>; total_cents: number }
  /** Publicidad apuntada a mano en Gastos. `de_meta`: ya está en lo leído, aquí no se suma. */
  apuntado: { concepto: string; importe_cents: number; fecha: string; de_meta: boolean }[]
  /** Lo gastado en Meta que aún no cuenta en los KPIs ni en Gastos. */
  antes: { cents: number; campanas: string[]; desde: string; hasta: string } | null
  todo_contado: boolean
  a_mano: string[]
  gastos_a_mano: boolean
}
export const getAnuncios = (orgId: number, periodo: PeriodoKpis, token: string) => pedir<PaginaAnuncios>(`${orgId}/anuncios?periodo=${periodo}`, token)
export const contarLoDeAntes = (orgId: number, todo: boolean, token: string) => pedir<Omit<EstadoMeta, 'compras'>>(`${orgId}/meta-ads/desde`, token, 'PUT', { todo })
