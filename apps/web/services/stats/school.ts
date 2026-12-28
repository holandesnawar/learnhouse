'use client'
import { getAPIUrl } from '@services/config/config'
import { RequestBodyWithAuthHeader } from '@services/utils/ts/requests'

/** Números de la escuela. Todo sale de nuestra base de datos. */

/**
 * Vendido ≠ cobrado (22/11/2026). Una venta a plazos vale el total del plan
 * (`vendido_cents`) aunque hasta hoy solo haya entrado una parte
 * (`cobrado_cents`). `revenue_cents` es lo cobrado, con su nombre de siempre.
 * El ticket medio va sobre lo vendido.
 */
export interface Dinero {
  vendido_cents?: number
  cobrado_cents?: number
  por_cobrar_cents?: number
}

export interface SalesRow extends Dinero {
  key: string
  label: string
  sales: number
  revenue_cents: number
  avg_ticket_cents: number
  by_product: Record<string, { sales: number; revenue_cents: number; vendido_cents?: number }>
}

export interface ProductRow {
  product: string
  sales: number
  revenue_cents: number
  vendido_cents?: number
}

/** Lo vendido de una fila; si el servidor aún no lo manda, lo cobrado. */
export const vendidoDe = (x?: { vendido_cents?: number; revenue_cents?: number } | null): number =>
  x?.vendido_cents ?? x?.revenue_cents ?? 0
/** Lo cobrado de una fila. */
export const cobradoDe = (x?: { cobrado_cents?: number; revenue_cents?: number } | null): number =>
  x?.cobrado_cents ?? x?.revenue_cents ?? 0
/** Lo que falta por entrar: nunca negativo. */
export const porCobrarDe = (x?: { vendido_cents?: number; cobrado_cents?: number; revenue_cents?: number; por_cobrar_cents?: number } | null): number =>
  x?.por_cobrar_cents ?? Math.max(0, vendidoDe(x) - cobradoDe(x))

export interface SalesBlock extends Dinero {
  total_sales: number
  total_revenue_cents: number
  avg_ticket_cents: number
  a_plazos?: number
  con_fallo?: number
  by_month: SalesRow[]
  by_quarter: SalesRow[]
  by_product: ProductRow[]
  undated: number
  last_30_days: { sales: number; revenue_cents: number } & Dinero
  funnel: {
    started: number
    paid: number
    conversion_pct: number
    abandoned: number
    /** Quién rellenó el formulario y no pagó, una entrada por persona, la más reciente primero. */
    pending?: Array<{
      name: string
      email: string
      phone: string
      created_at: string
      /** Empezó otra matrícula pero ya había comprado. No hay que escribirle. */
      ya_alumno?: boolean
    }>
  }
  leads_by_month: Record<string, number>
}

export interface StudentsBlock {
  total: number
  active_7d: number
  active_30d: number
  active_30d_pct: number
  new_by_month: { key: string; label: string; count: number }[]
}

export interface CourseBlock {
  course_uuid: string
  name: string
  students_started: number
  modules: { name: string; total_activities: number; students_completed: number; pct: number }[]
  biggest_drop: { after: string; activity: string; reached: number; lost: number } | null
}

export interface CostRow {
  id: number
  period: string
  label: string
  cost_cents: number
  leads: number
  cost_per_lead_cents: number | null
  note: string
}

export interface AttendanceRow {
  id: number
  period: string
  label: string
  value: number
  note: string
}

export interface DeliveryRow {
  id: number
  period: string
  label: string
  cost_cents: number
  note: string
}

export interface MarginRow {
  key: string
  label: string
  revenue_cents: number
  marketing_cents: number
  delivery_cents: number
  margin_cents: number
  sales: number
  margin_per_student_cents: number | null
  breakeven_sales: number | null
}

export interface AtRiskRow {
  user_id: number
  name: string
  email: string
  days_since_join: number | null
  days_inactive: number | null
  activities_done: number
  reason: string
}

export interface Activation {
  window_days: number
  eligible: number
  activated: number
  pct: number
}

export interface Retention {
  weeks: (number | null)[]
  cohorts: { key: string; label: string; size: number; weeks: (number | null)[] }[]
  tracking_since: string | null
}

export interface Support {
  answered: number
  pending: number
  median_hours: number | null
  under_24h_pct: number
}

export interface Refunds {
  available: boolean
  refunds: number
  refunded_cents: number
  disputes: number
}

/** Alguien que pidió plaza por el formulario que NO cobra. Hay que llamarle. */
export interface EnrollmentRequestRow {
  id: number
  name: string
  email: string
  phone: string
  /** Qué FORMULARIO rellenó: 'web' o 'ads'. Ojo, no es de dónde vino. */
  source: string
  /** La primera página por la que pasó, ya en cristiano. */
  vino_de: string
  /** Si pasó por la única página que enseña la cifra. Es EL dato. */
  vio_precio: boolean
  /** El camino entero, para mirarlo si hace falta. */
  camino: string
  created_at: string
  /** Vacío mientras no se le haya escrito. */
  contacted_at: string
}

export interface SchoolStats {
  generated_at: string
  sales: SalesBlock | null
  students: StudentsBlock | null
  courses: CourseBlock[] | null
  manual: { costs: CostRow[]; delivery: DeliveryRow[]; attendance: AttendanceRow[] } | null
  margin: MarginRow[] | null
  at_risk: AtRiskRow[] | null
  activation: Activation | null
  retention: Retention | null
  support: Support | null
  refunds: Refunds | null
  requests: EnrollmentRequestRow[] | null
}

const base = () => `${getAPIUrl()}stats`

export async function getSchoolStats(
  orgId: number,
  accessToken: string | undefined
): Promise<SchoolStats | null> {
  if (!orgId || !accessToken) return null
  try {
    const r = await fetch(
      `${base()}/org/${orgId}`,
      RequestBodyWithAuthHeader('GET', null, null, accessToken)
    )
    if (!r.ok) return null
    return await r.json()
  } catch {
    return null
  }
}

export async function saveManualEntry(
  orgId: number,
  entry: { kind: 'cost' | 'delivery' | 'attendance'; period: string; value: number; label?: string; note?: string },
  accessToken: string | undefined
): Promise<boolean> {
  if (!orgId || !accessToken) return false
  try {
    const r = await fetch(
      `${base()}/org/${orgId}/manual`,
      RequestBodyWithAuthHeader('PUT', entry, null, accessToken)
    )
    return r.ok
  } catch {
    return false
  }
}

export async function deleteManualEntry(
  orgId: number,
  entryId: number,
  accessToken: string | undefined
): Promise<boolean> {
  if (!orgId || !accessToken) return false
  try {
    const r = await fetch(
      `${base()}/org/${orgId}/manual/${entryId}`,
      RequestBodyWithAuthHeader('DELETE', null, null, accessToken)
    )
    return r.ok
  } catch {
    return false
  }
}

/** Marca (o desmarca) una solicitud de plaza como ya contactada. */
export async function marcarSolicitud(
  orgId: number,
  requestId: number,
  contacted: boolean,
  accessToken: string | undefined
): Promise<boolean> {
  if (!orgId || !accessToken) return false
  try {
    const r = await fetch(
      `${base()}/org/${orgId}/solicitudes/${requestId}`,
      RequestBodyWithAuthHeader('PUT', { contacted }, null, accessToken)
    )
    return r.ok
  } catch {
    return false
  }
}

/** Borra una solicitud de plaza (las de prueba). Solo administradores. */
export async function borrarSolicitud(
  orgId: number,
  requestId: number,
  accessToken: string | undefined
): Promise<boolean> {
  if (!orgId || !accessToken) return false
  try {
    const r = await fetch(
      `${base()}/org/${orgId}/solicitudes/${requestId}`,
      RequestBodyWithAuthHeader('DELETE', null, null, accessToken)
    )
    return r.ok
  } catch {
    return false
  }
}

/** Quita de las listas a quien llegó al pago y no pagó. No borra: la marca
 *  como descartada y deja de contar en el embudo. Solo administradores. */
export async function descartarMatricula(
  orgId: number,
  email: string,
  accessToken: string | undefined
): Promise<boolean> {
  if (!orgId || !accessToken) return false
  try {
    const r = await fetch(
      `${base()}/org/${orgId}/matriculas/descartar`,
      RequestBodyWithAuthHeader('POST', { email }, null, accessToken)
    )
    return r.ok
  } catch {
    return false
  }
}

export interface UtmLink {
  name: string
  url: string
  source: string
  medium: string
  campaign: string
  content: string
}

/** Enlaces guardados para copiar y pegar. Viven en la config de la escuela. */
export async function saveUtmLinks(
  orgId: number,
  links: UtmLink[],
  accessToken: string | undefined
): Promise<boolean> {
  if (!orgId || !accessToken) return false
  try {
    const r = await fetch(
      `${getAPIUrl()}orgs/${orgId}/config/utm_links`,
      RequestBodyWithAuthHeader('PUT', { links }, null, accessToken)
    )
    return r.ok
  } catch {
    return false
  }
}

export function readUtmLinks(org: any): UtmLink[] {
  const raw = org?.config?.config?.utm_links?.links
  return Array.isArray(raw) ? raw : []
}

const CLAVES_UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']

/**
 * La dirección sin los utm_ que ya llevara pegados.
 *
 * Hace falta porque el enlace guardado se guarda YA montado, con sus
 * parámetros dentro de `url`. Al editarlo hay que volver al punto de partida,
 * que si no cada retoque añadiría otra tanda de `utm_source=…` a la anterior.
 * Sirve igual cuando se pega una dirección que ya traía los suyos.
 */
export function baseSinUtm(url: string): string {
  const bruto = (url || '').trim()
  if (!bruto) return ''
  const [conParams, hash] = bruto.split('#')
  const corte = conParams.indexOf('?')
  if (corte === -1) return bruto
  const camino = conParams.slice(0, corte)
  const resto = conParams
    .slice(corte + 1)
    .split('&')
    .filter((p) => p && !CLAVES_UTM.includes(p.split('=')[0]))
  return `${camino}${resto.length ? `?${resto.join('&')}` : ''}${hash ? `#${hash}` : ''}`
}

/** Monta el enlace con sus parámetros, sin duplicar los que ya lleve. */
export function buildUtmUrl(link: Omit<UtmLink, 'name'>): string {
  const base = baseSinUtm(link.url || '')
  if (!base) return ''
  const params: [string, string][] = [
    ['utm_source', link.source],
    ['utm_medium', link.medium],
    ['utm_campaign', link.campaign],
    ['utm_content', link.content],
  ]
  const clean = params
    .filter(([, v]) => (v || '').trim())
    .map(([k, v]) => `${k}=${encodeURIComponent(v.trim())}`)
  if (!clean.length) return base
  const [withoutHash, hash] = base.split('#')
  const joiner = withoutHash.includes('?') ? '&' : '?'
  return `${withoutHash}${joiner}${clean.join('&')}${hash ? `#${hash}` : ''}`
}

/** 1234 (céntimos) → "12,34 €" */
export function euros(cents: number | null | undefined): string {
  const value = (cents || 0) / 100
  // `useGrouping: 'always'`: el punto de los miles también en 1.000-9.999.
  return value.toLocaleString('es-ES', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
    useGrouping: 'always',
  } as Intl.NumberFormatOptions)
}

// ── Gastos (cuadro de mando, no contabilidad) ─────────────────────────────

export interface MesGastos {
  mes: string
  label: string
  ventas: number
  /** Lo COBRADO ese mes (caja): sobre esto va el margen. */
  ingresos_cents: number
  /** Lo vendido (22/11/2026: con plazos, el total del plan) y lo que falta. */
  vendido_cents?: number
  por_cobrar_cents?: number
  gastos_cents: number
  por_categoria: Record<string, number>
  margen_cents: number
  coste_por_matricula_cents: number | null
  coste_por_alumno_cents: number | null
}

export interface Gasto {
  /** null en los antiguos (apuntados en Estadísticas): esos llevan antiguo_id. */
  id: number | null
  antiguo_id?: number | null
  fecha: string
  categoria: string
  concepto: string
  importe_cents: number
  nota: string
  /** Viene de una campaña de Anuncios: se cambia allí, no aquí. */
  anuncio_id?: number
  /** Viene de los números de una campaña de Visión: se cambia allí. */
  vision_id?: number
  /** La factura (facturas de la empresa). */
  proveedor?: string
  numero?: string
  tiene_archivo?: boolean
  archivo_nombre?: string
  /** Factura de un gasto fijo: no suma, el fijo ya cuenta solo. */
  fijo_id?: number
}

export interface PanelGastos {
  total: {
    ventas: number
    ingresos_cents: number
    vendido_cents?: number
    por_cobrar_cents?: number
    gastos_cents: number
    margen_cents: number
    margen_pct: number | null
    por_categoria: Record<string, number>
    coste_por_matricula_cents: number | null
  }
  meses: MesGastos[]
  alumnos: number
  gastos: Gasto[]
  categorias: Record<string, string>
  desde: string
  /** Gastos que se repiten cada mes (cuentan solos mientras estén activos). */
  fijos: GastoFijo[]
  fijos_al_mes_cents: number
}

export interface GastoFijo {
  id: number
  concepto: string
  categoria: string
  importe_cents: number
  /** "AAAA-MM" */
  desde: string
  hasta: string
  nota: string
  activo: boolean
}

export async function getGastos(orgId: number, accessToken: string | undefined): Promise<PanelGastos | null> {
  if (!orgId || !accessToken) return null
  try {
    const r = await fetch(`${base()}/org/${orgId}/gastos`, RequestBodyWithAuthHeader('GET', null, null, accessToken))
    if (!r.ok) return null
    return await r.json()
  } catch {
    return null
  }
}

/** Dinero → Resumen: cada mes, con cada pago en el mes en que entró (stats/dinero.py). */
export interface MesDinero {
  mes: string
  label: string
  ventas: number
  vendido_cents: number
  cobrado_cents: number
  gastos_cents: number
  queda_cents: number
  por_categoria: Record<string, number>
}
export interface PanelDinero {
  meses: MesDinero[]
  categorias: Record<string, string>
  por_cobrar_cents: number
  sin_factura: number
}
export async function getDinero(orgId: number, accessToken: string | undefined): Promise<PanelDinero | null> {
  if (!orgId || !accessToken) return null
  try {
    const r = await fetch(`${base()}/org/${orgId}/dinero`, RequestBodyWithAuthHeader('GET', null, null, accessToken))
    return r.ok ? await r.json() : null
  } catch {
    return null
  }
}

export async function guardarGasto(
  orgId: number,
  datos: { fecha: string; categoria: string; concepto: string; importe: number; nota: string; proveedor?: string; numero?: string; fijo_id?: number },
  accessToken: string | undefined,
  id?: number
): Promise<{ ok: boolean; error?: string; id?: number }> {
  if (!orgId || !accessToken) return { ok: false, error: 'Sin sesión' }
  try {
    const r = await fetch(
      `${base()}/org/${orgId}/gastos${id ? `/${id}` : ''}`,
      RequestBodyWithAuthHeader(id ? 'PUT' : 'POST', datos, null, accessToken)
    )
    const cuerpo = await r.json().catch(() => ({}))
    if (r.ok) return { ok: true, id: cuerpo?.id ?? id }
    return { ok: false, error: cuerpo?.detail || 'No se ha podido guardar' }
  } catch {
    return { ok: false, error: 'No se ha podido guardar' }
  }
}

export async function borrarGasto(orgId: number, id: number, accessToken: string | undefined): Promise<boolean> {
  if (!orgId || !accessToken) return false
  try {
    const r = await fetch(`${base()}/org/${orgId}/gastos/${id}`, RequestBodyWithAuthHeader('DELETE', null, null, accessToken))
    return r.ok
  } catch {
    return false
  }
}

async function pedirFijo(url: string, metodo: string, cuerpo: unknown, accessToken: string | undefined) {
  if (!accessToken) return { ok: false, error: 'Sin sesión' }
  try {
    const r = await fetch(`${base()}${url}`, RequestBodyWithAuthHeader(metodo, cuerpo, null, accessToken))
    const d = await r.json().catch(() => ({}))
    return r.ok ? { ok: true } : { ok: false, error: (d as any)?.detail || 'No se ha podido guardar' }
  } catch {
    return { ok: false, error: 'No se ha podido conectar' }
  }
}

export const crearFijo = (
  orgId: number,
  datos: { concepto: string; categoria: string; importe: number; desde: string; nota?: string },
  accessToken: string | undefined
) => pedirFijo(`/org/${orgId}/gastos-fijos`, 'POST', datos, accessToken)

export const cambiarFijo = (orgId: number, id: number, datos: Record<string, unknown>, accessToken: string | undefined) =>
  pedirFijo(`/org/${orgId}/gastos-fijos/${id}`, 'PUT', datos, accessToken)

export const borrarFijo = (orgId: number, id: number, accessToken: string | undefined) =>
  pedirFijo(`/org/${orgId}/gastos-fijos/${id}`, 'DELETE', null, accessToken)

/** Sube el PDF o la foto de la factura de un gasto. */
export async function subirFactura(orgId: number, gastoId: number, archivo: File, accessToken: string | undefined) {
  if (!accessToken) return { ok: false, error: 'Sin sesión' }
  const body = new FormData()
  body.append('archivo', archivo)
  try {
    const r = await fetch(`${base()}/org/${orgId}/gastos/${gastoId}/archivo`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: 'include',
      body,
    })
    const d = await r.json().catch(() => ({}))
    return r.ok ? { ok: true } : { ok: false, error: (d as any)?.detail || 'No se ha podido subir' }
  } catch {
    return { ok: false, error: 'No se ha podido conectar' }
  }
}

/**
 * Abre la factura en una pestaña nueva. No es un enlace normal: la factura
 * solo se baja con la sesión de administrador, así que se pide con la
 * cabecera y se abre lo recibido.
 */
export async function abrirFactura(orgId: number, gastoId: number, accessToken: string | undefined) {
  if (!accessToken) return false
  // La pestaña se abre YA (antes de esperar): si se abre después, Safari la
  // bloquea como ventana emergente.
  const ventana = window.open('', '_blank')
  try {
    const r = await fetch(`${base()}/org/${orgId}/gastos/${gastoId}/archivo`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: 'include',
    })
    if (!r.ok) {
      ventana?.close()
      return false
    }
    const url = URL.createObjectURL(await r.blob())
    if (ventana) ventana.location.href = url
    else window.location.href = url
    return true
  } catch {
    ventana?.close()
    return false
  }
}
