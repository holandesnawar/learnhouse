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
