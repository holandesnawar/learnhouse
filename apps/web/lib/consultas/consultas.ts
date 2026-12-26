import { coincide } from '@/lib/nawar/buscar'
import { getAPIUrl } from '@services/config/config'
import { BRAND } from '@/lib/brand'
import { RequestBodyWithAuthHeader } from '@services/utils/ts/requests'

export interface ConsultaCategory {
  id: string
  name: string
  short: string
  color: string // tailwind-ish hue name from the original app
}

// Fixed category set (mirrors the original Consultas app).
export const CONSULTA_CATEGORIES: ConsultaCategory[] = [
  { id: 'acceso',    name: 'Acceso y cuenta',    short: 'Acceso',    color: 'blue' },
  { id: 'gramatica', name: 'Gramática',          short: 'Gramática', color: 'green' },
  { id: 'comunidad', name: 'Comunidad',          short: 'Comunidad', color: 'purple' },
  { id: 'recursos',  name: 'Recursos',           short: 'Recursos',  color: 'yellow' },
  { id: 'tecnico',   name: 'Problemas técnicos', short: 'Técnico',   color: 'red' },
  { id: 'metodo',    name: 'Método y Estudio',   short: 'Método',    color: 'orange' },
]

export const CATEGORY_BY_ID: Record<string, ConsultaCategory> = Object.fromEntries(
  CONSULTA_CATEGORIES.map((c) => [c.id, c])
)

export interface Consulta {
  id: string
  title: string
  content: string
  category: string
  author_name: string | null
  created_at: string
  resolved: boolean
  respuesta_nawar: string | null
  /** La ha hecho quien mira. Solo viene en el tablón del alumno. */
  mia?: boolean
}

export type StatusFilter = 'all' | 'pending' | 'resolved'

/**
 * El tablón del alumno pasa por la escuela, con su sesión (26/12/2026):
 * apps/api/src/services/consultas/tablon.py. `mia` lo decide el servidor por la
 * cuenta, así que vale en cualquier aparato.
 */
async function pedirTablon<T>(
  orgId: number,
  ruta: string,
  metodo: 'GET' | 'POST' | 'PUT' | 'DELETE',
  cuerpo: unknown,
  accessToken: string | undefined,
  porDefecto: string
): Promise<T> {
  if (!accessToken) throw new Error('Necesitas iniciar sesión.')
  let r: Response
  try {
    r = await fetch(`${adminBase(orgId)}/tablon${ruta}`, RequestBodyWithAuthHeader(metodo, cuerpo as any, null, accessToken))
  } catch {
    throw new Error('No hay conexión. Inténtalo de nuevo.')
  }
  if (!r.ok) throw new Error(await detalle(r, porDefecto))
  return (await r.json()) as T
}

export interface DatosConsulta {
  title: string
  content: string
  category: string
}

const cuerpoDe = (d: DatosConsulta) => ({ titulo: d.title, texto: d.content, categoria: d.category })

export const listConsultas = (orgId: number, token: string | undefined): Promise<Consulta[]> =>
  pedirTablon<{ consultas: Consulta[] }>(orgId, '', 'GET', null, token, 'No se han podido cargar las consultas.').then((d) => d.consultas)

export const createConsulta = (orgId: number, d: DatosConsulta, token: string | undefined): Promise<Consulta> =>
  pedirTablon(orgId, '', 'POST', cuerpoDe(d), token, 'No se ha podido publicar. Inténtalo de nuevo.')

export const updateMyConsulta = (orgId: number, id: string, d: DatosConsulta, token: string | undefined): Promise<Consulta> =>
  pedirTablon(orgId, `/${encodeURIComponent(id)}`, 'PUT', cuerpoDe(d), token, 'No se ha podido guardar. Inténtalo de nuevo.')

export const deleteMyConsulta = (orgId: number, id: string, token: string | undefined): Promise<unknown> =>
  pedirTablon(orgId, `/${encodeURIComponent(id)}`, 'DELETE', null, token, 'No se ha podido borrar. Inténtalo de nuevo.')

/** Si una consulta habla de lo que se busca: título, pregunta y respuesta. */
export const hablaDe = (c: Consulta, q: string): boolean =>
  coincide(q, c.title, htmlToText(c.content), htmlToText(c.respuesta_nawar))

/**
 * El tablón visto desde el panel de la escuela.
 *
 * Antes esto era una pantalla aparte, fuera de la escuela, con su propia
 * contraseña: para responder a una alumna había que volver a identificarse.
 * Ahora lo sirve la escuela con la sesión que ya tienes, y por eso trae también
 * el email de quien pregunta, que el tablón del alumno no enseña.
 */
export interface ConsultaAdmin extends Consulta {
  author_email: string | null
  resolved_at: string | null
  resolved_by: string | null
}

const adminBase = (orgId: number) => `${getAPIUrl()}consultas/org/${orgId}`

/** Mensaje de error del backend, o uno genérico si no vino ninguno. */
async function detalle(r: Response, porDefecto: string): Promise<string> {
  try {
    const data = await r.json()
    if (typeof data?.detail === 'string' && data.detail) return data.detail
  } catch {
    /* respuesta sin JSON: nos quedamos con el mensaje genérico */
  }
  return porDefecto
}

/**
 * Se trae el tablón entero y el panel filtra en el navegador: así los
 * contadores de las pestañas (pendientes / resueltas) son de verdad y cambiar
 * de pestaña no cuesta otro viaje. El endpoint acepta además `?status=`, por si
 * algún día hay tantas consultas que compense pedirlas por partes.
 */
export async function listConsultasAsStaff(
  orgId: number,
  accessToken: string | undefined
): Promise<ConsultaAdmin[]> {
  if (!accessToken) throw new Error('Necesitas iniciar sesión.')
  const r = await fetch(
    adminBase(orgId),
    RequestBodyWithAuthHeader('GET', null, null, accessToken)
  )
  if (!r.ok) throw new Error(await detalle(r, 'No se pudieron cargar las consultas.'))
  return (await r.json()) as ConsultaAdmin[]
}

/**
 * Publica la respuesta y da la consulta por resuelta.
 *
 * Va en texto plano a propósito: las pantallas del alumno lo pintan con los
 * saltos de línea respetados y sin interpretar ni una etiqueta.
 */
export async function answerConsulta(
  orgId: number,
  id: string,
  respuesta: string,
  accessToken: string | undefined
): Promise<ConsultaAdmin> {
  if (!accessToken) throw new Error('Necesitas iniciar sesión.')
  const r = await fetch(
    `${adminBase(orgId)}/${encodeURIComponent(id)}/respuesta`,
    RequestBodyWithAuthHeader('PUT', { respuesta }, null, accessToken)
  )
  if (!r.ok) throw new Error(await detalle(r, 'No se pudo guardar la respuesta.'))
  return (await r.json()) as ConsultaAdmin
}

/**
 * Borrado desde el panel: sirve para CUALQUIER consulta, no solo las tuyas.
 *
 * No va directo a Supabase porque eso exigiría la clave maestra en el
 * navegador. Pasa por la escuela, que comprueba que quien lo pide es
 * administrador y guarda la clave en el servidor.
 */
export async function deleteConsultaAsAdmin(
  orgId: number,
  id: string,
  accessToken: string | undefined
): Promise<void> {
  if (!accessToken) throw new Error('Necesitas iniciar sesión.')
  const r = await fetch(
    `${getAPIUrl()}consultas/org/${orgId}/${encodeURIComponent(id)}`,
    RequestBodyWithAuthHeader('DELETE', null, null, accessToken)
  )
  if (!r.ok) throw new Error(await detalle(r, 'No se pudo borrar la consulta.'))
}

// Rich-text answers/content from the old app may contain HTML. We never inject
// it as HTML (XSS); instead convert to plain text with line breaks preserved.
export function htmlToText(html: string | null | undefined): string {
  return (html || '')
    .replace(/<br\s*\/?>(?!\n)/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}


/**
 * Piezas de presentación compartidas por las dos pantallas de consultas
 * (el tablón público y "Mis consultas"), para que se vean iguales.
 */

/** Foto de Team Nawar en las respuestas. */
export const TEAM_LOGO = BRAND.icono.mediano

/** Colores de la etiqueta de categoría. */
export function catClasses(color?: string): string {
  switch (color) {
    case 'blue':   return 'bg-[#F0F5FF] text-[#025dc7] border-[#DDE6F5]'
    case 'green':  return 'bg-emerald-50 text-emerald-700 border-emerald-100'
    case 'purple': return 'bg-purple-50 text-purple-700 border-purple-100'
    case 'yellow': return 'bg-amber-50 text-amber-700 border-amber-100'
    case 'red':    return 'bg-red-50 text-red-700 border-red-100'
    case 'orange': return 'bg-orange-50 text-orange-700 border-orange-100'
    default:       return 'bg-gray-50 text-gray-600 border-gray-100'
  }
}

const MESES_ES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

/** "5 de agosto de 2026" */
export function formatConsultaDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getDate()} de ${MESES_ES[d.getMonth()]} de ${d.getFullYear()}`
}
