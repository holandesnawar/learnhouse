import { consultasClient } from './supabase'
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
}

export type StatusFilter = 'all' | 'pending' | 'resolved'

const FEED_COLUMNS =
  'id,title,content,category,author_name,created_at,resolved,respuesta_nawar'

export async function listConsultas(opts: {
  category?: string
  status?: StatusFilter
} = {}): Promise<Consulta[]> {
  let query = consultasClient
    .from('consultas')
    .select(FEED_COLUMNS)
    .order('created_at', { ascending: false })

  if (opts.category) query = query.eq('category', opts.category)
  if (opts.status === 'resolved') query = query.eq('resolved', true)
  if (opts.status === 'pending') query = query.eq('resolved', false)

  const { data, error } = await query
  if (error) throw error
  return (data ?? []) as Consulta[]
}

// Fetch a single consulta by id (used by the lesson deep-link "?id=..." so the
// detail modal opens reliably, independent of whatever the feed currently has
// loaded or filtered). Compares loosely on the DB side, so it works whether the
// id column is text/uuid or numeric. Never throws — returns null on any miss.
export async function getConsulta(id: string): Promise<Consulta | null> {
  if (!id) return null
  try {
    const { data, error } = await consultasClient
      .from('consultas')
      .select(FEED_COLUMNS)
      .eq('id', id)
      .maybeSingle()
    if (error) return null
    return (data as Consulta) ?? null
  } catch {
    return null
  }
}

// "Mis consultas": las creadas por el usuario actual (por su email), con su
// estado (resuelta/pendiente) y la respuesta. Nunca lanza — devuelve [] si falla.
export async function listMyConsultas(email: string): Promise<Consulta[]> {
  if (!email) return []
  try {
    const { data, error } = await consultasClient
      .from('consultas')
      .select(FEED_COLUMNS)
      .eq('author_email', email)
      .order('created_at', { ascending: false })
    if (error) return []
    return (data ?? []) as Consulta[]
  } catch {
    return []
  }
}

export async function createConsulta(input: {
  title: string
  content: string
  category: string
  author_name: string
  author_email: string
}): Promise<string | null> {
  const { data, error } = await consultasClient
    .from('consultas')
    .insert([
      {
        title: input.title,
        content: input.content,
        category: input.category,
        author_name: input.author_name,
        author_email: input.author_email,
      },
    ])
    .select('id, edit_token')
    .single()
  if (error) throw error
  const row = data as { id?: string; edit_token?: string } | null
  if (row?.id && row?.edit_token) setMyToken(row.id, row.edit_token)
  return row?.id || null
}

/**
 * Traduce el error que devuelve Supabase a algo que se le pueda enseñar a una
 * alumna.
 *
 * Las funciones `update_my_consulta` / `delete_my_consulta` viven en la base de
 * datos de Consultas, no en este código, y cuando no dejan pasar contestan
 * *"Token inválido, consulta no encontrada o ya resuelta"*. Eso salía tal cual
 * en la pantalla. **`Token` es una palabra nuestra**, de cómo está montado por
 * dentro: la alumna no sabe qué es ni puede hacer nada con esa información, y
 * un mensaje que suena a avería asusta cuando en realidad no ha pasado nada
 * malo —simplemente su consulta ya está respondida y por eso no se toca—.
 *
 * Se traduce aquí y no allí porque el mensaje de la base de datos lo comparten
 * las dos operaciones y no se puede cambiar desde este repositorio.
 */
function enCastellano(error: { message?: string } | null, accion: 'editar' | 'borrar'): Error {
  const crudo = (error?.message || '').toLowerCase()
  if (crudo.includes('token') || crudo.includes('no encontrada') || crudo.includes('resuelta')) {
    return new Error('Consulta no encontrada o ya respondida.')
  }
  return new Error(error?.message || `No se pudo ${accion} la consulta.`)
}

export async function updateMyConsulta(
  id: string,
  input: { title: string; content: string; category: string }
): Promise<void> {
  const token = getMyTokens()[id]
  if (!token) throw new Error('No tienes permiso para editar esta consulta.')
  const { error } = await consultasClient.rpc('update_my_consulta', {
    consulta_id: id,
    consulta_token: token,
    new_title: input.title,
    new_content: input.content,
    new_category: input.category,
  })
  if (error) throw enCastellano(error, 'editar')
}

export async function deleteMyConsulta(id: string): Promise<void> {
  const token = getMyTokens()[id]
  if (!token) throw new Error('No tienes permiso para borrar esta consulta.')
  const { error } = await consultasClient.rpc('delete_my_consulta', {
    consulta_id: id,
    consulta_token: token,
  })
  if (error) throw enCastellano(error, 'borrar')
  removeMyToken(id)
}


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
    if (data?.detail) return String(data.detail)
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
  if (!r.ok) {
    let detalle = 'No se pudo borrar la consulta.'
    try {
      const data = await r.json()
      if (data?.detail) detalle = data.detail
    } catch {
      /* respuesta sin JSON: nos quedamos con el mensaje genérico */
    }
    throw new Error(detalle)
  }
  removeMyToken(id)
}

/* ── Ownership: a student "owns" a consulta if we hold its edit_token locally.
   Mirrors the original app's token pattern (no full auth needed to edit/delete
   your own consulta). ── */

const TOKENS_KEY = 'nawar_consulta_tokens'

function getMyTokens(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  try {
    return JSON.parse(localStorage.getItem(TOKENS_KEY) || '{}')
  } catch {
    return {}
  }
}

function setMyToken(id: string, token: string): void {
  if (typeof window === 'undefined') return
  const tokens = getMyTokens()
  tokens[id] = token
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens))
  } catch {
    /* la consulta ya está creada: solo no podrá editarla desde aquí */
  }
}

function removeMyToken(id: string): void {
  if (typeof window === 'undefined') return
  const tokens = getMyTokens()
  delete tokens[id]
  try {
    localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens))
  } catch {
    /* nada */
  }
}

export function isMyConsulta(id: string): boolean {
  return Boolean(getMyTokens()[id])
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
