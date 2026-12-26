'use client'
import { getAPIUrl, getBackendUrl } from '@services/config/config'
import { RequestBodyWithAuthHeader } from '@services/utils/ts/requests'
import { prepararFoto, subirConTope } from '@/lib/nawar/prepararFoto'
import { extensionAudio } from '@/lib/nawar/notaDeVoz'

/**
 * Mensajes directos entre el alumno y el equipo de la escuela.
 *
 * El alumno tiene una sola conversación (no elige destinatario); el equipo ve
 * la bandeja entera, un hilo por alumno.
 */

/** Una foto, un audio o un archivo colgado de un mensaje. */
export interface DirectAttachment {
  url: string
  name: string
  /** `image`, `audio` o `file` — decide con qué se pinta. */
  kind: 'image' | 'audio' | 'file'
  size: number
}

export interface DirectMessage {
  id: number
  body: string
  /** Ruta de la nota de voz servida por el backend, o cadena vacía. */
  audio_url: string
  audio_seconds: number
  /** Fotos y archivos que van con el mensaje. */
  attachments?: DirectAttachment[]
  created_at: string
  author_id: number | null
  author_name: string
  /** Foto de quien escribe (o el logo de la escuela). Ruta relativa. */
  author_avatar: string
  /** Cargo del equipo ("Director Académico"), si lo tiene puesto. */
  author_title: string
  /**
   * Quién escribió el mensaje DE VERDAD. Solo llega al equipo y solo en el hilo
   * "con el equipo", donde al alumno se le enseña todo firmado igual. Al alumno
   * le llega siempre vacío. Vacío también en los mensajes automáticos, que no
   * tienen una persona detrás.
   */
  real_author_name?: string
  from_staff: boolean
  /** El mensaje al que contesta, ya resuelto por el servidor. */
  reply_to_id?: number | null
  reply_to_author?: string
  reply_to_text?: string
  /** Vacío = sin editar. */
  edited_at?: string
  /** Reacciones con emoji (20/12/2026). */
  reactions?: { emoji: string; count: number; has_reacted: boolean }[]
}

export interface DirectThread {
  id: number
  student_id: number
  student_name: string
  student_avatar: string
  last_message_at: string
  last_message_preview: string
  unread: number
  /** Con quién es la conversación, visto desde quien mira. */
  title: string
  /** Foto de esa persona (o el logo de la escuela). */
  title_avatar: string
  /** Cargo de esa persona ("Director Académico"). */
  title_role: string
  /** Vacío = conversación con todo el equipo. */
  staff_id: number | null
  staff_name: string
}

export interface DirectoryEntry {
  user_id: number
  name: string
  email: string
  avatar: string
  role: string
  thread_id: number | null
}

export interface DirectThreadDetail {
  thread: DirectThread
  messages: DirectMessage[]
  is_staff: boolean
}

const base = () => `${getAPIUrl()}messages`

/**
 * Las rutas (audio, fotos) vienen relativas al backend; aquí se completan.
 * Sirve igual para las notas de voz y para los avatares.
 */
export function mediaSrc(url: string): string {
  if (!url) return ''
  if (url.startsWith('http')) return url
  // Los dibujos de la marca los sirve la propia web (lib/brand.ts), no la API.
  if (url.startsWith('/nawar-')) return url
  // getBackendUrl() ya termina en "/" (así lo exige la configuración).
  return `${getBackendUrl()}${url.replace(/^\//, '')}`
}

/** Nombre antiguo, para no tocar quien ya lo usaba. */
export const audioSrc = mediaSrc

/**
 * La bandeja de la última vez (19/12/2026: «vuelvo atrás a Mensajes y se pone
 * a cargar para enseñarme los chats»). Al volver a Mensajes se pinta al
 * momento con esto y se pone al día por detrás.
 */
export const memoriaBandeja: { lista: DirectThread[] | null } = { lista: null }

/** `null` = no se ha podido pedir (no es lo mismo que «no tiene ninguna»). */
export async function getThreads(accessToken: string | undefined): Promise<DirectThread[] | null> {
  if (!accessToken) return null
  try {
    const r = await fetch(`${base()}/threads`, RequestBodyWithAuthHeader('GET', null, null, accessToken))
    if (!r.ok) return null
    const data = await r.json()
    if (Array.isArray(data)) memoriaBandeja.lista = data
    return Array.isArray(data) ? data : []
  } catch {
    return null
  }
}

export async function getMyThread(
  accessToken: string | undefined
): Promise<DirectThreadDetail | null> {
  if (!accessToken) return null
  try {
    const r = await fetch(`${base()}/thread`, RequestBodyWithAuthHeader('GET', null, null, accessToken))
    if (!r.ok) return null
    return await r.json()
  } catch {
    return null
  }
}

/**
 * Las conversaciones ya abiertas, guardadas en memoria mientras la escuela
 * está abierta (06/12/2026): al volver a una, o al abrirla desde el
 * desplegable de arriba, sale al momento y se pone al día por detrás.
 */
export const memoriaHilos = new Map<number, { detalle: DirectThreadDetail; at: number }>()

export async function getThread(
  threadId: number,
  accessToken: string | undefined,
  marcar: boolean = true
): Promise<DirectThreadDetail | null> {
  if (!accessToken) return null
  try {
    const r = await fetch(
      `${base()}/thread/${threadId}${marcar ? '' : '?marcar=false'}`,
      RequestBodyWithAuthHeader('GET', null, null, accessToken)
    )
    if (!r.ok) return null
    const detalle = (await r.json()) as DirectThreadDetail
    if (detalle?.thread?.id) memoriaHilos.set(threadId, { detalle, at: Date.now() })
    return detalle
  } catch {
    return null
  }
}

const pidiendo = new Set<number>()
/**
 * Pide una conversación por adelantado (al pasar el ratón por ella), sin
 * darla por leída. Si ya está en memoria de hace menos de 30 s, no pide nada.
 */
export function precargarHilo(threadId: number, accessToken: string | undefined) {
  if (!accessToken || !threadId || pidiendo.has(threadId)) return
  const ya = memoriaHilos.get(threadId)
  if (ya && Date.now() - ya.at < 30_000) return
  pidiendo.add(threadId)
  getThread(threadId, accessToken, false).finally(() => pidiendo.delete(threadId))
}

export async function getUnreadMessages(accessToken: string | undefined): Promise<number> {
  if (!accessToken) return 0
  try {
    const r = await fetch(`${base()}/unread`, RequestBodyWithAuthHeader('GET', null, null, accessToken))
    if (!r.ok) return 0
    const data = await r.json()
    return Number(data?.unread || 0)
  } catch {
    return 0
  }
}

/**
 * Sube una foto o un archivo para mandarlo en un mensaje.
 *
 * El servidor decide dónde guardarlo (Cloudflare R2 si está configurado, si no
 * el volumen de siempre) y devuelve la dirección lista para pintar. Es el
 * mismo almacén que el chat de la comunidad.
 */
export async function uploadMessageAttachment(
  file: File,
  accessToken: string | undefined
): Promise<DirectAttachment> {
  if (!accessToken) throw new Error('Entra a tu cuenta para adjuntar archivos')
  const lista = await prepararFoto(file)
  const body = new FormData()
  body.append('file', lista, lista.name)
  const r = await subirConTope(`${base()}/attachments`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
    credentials: 'include',
    body,
  })
  if (!r.ok) {
    let detail = 'No se pudo subir el archivo'
    try {
      const data = await r.json()
      if (data?.detail) detail = String(data.detail)
    } catch {
      /* la respuesta no era JSON: nos quedamos con el mensaje genérico */
    }
    throw new Error(detail)
  }
  return r.json()
}

/**
 * Manda texto, fotos/archivos y/o una nota de voz. Va como multipart (por el
 * audio), así que NO se pone Content-Type a mano: el navegador tiene que poner
 * el suyo con el separador que toca.
 */
export async function sendDirectMessage(
  params: {
    threadId?: number | null
    body?: string
    audio?: Blob | null
    audioSeconds?: number
    /** Fotos y archivos ya subidos con `uploadMessageAttachment`. */
    attachments?: DirectAttachment[]
    /** Manda además un correo al alumno avisando (sin contar el mensaje). */
    notify?: boolean
    /** A qué mensaje contesta, si contesta a alguno. */
    replyToId?: number | null
  },
  accessToken: string | undefined
): Promise<DirectMessage | null> {
  if (!accessToken) return null
  const form = new FormData()
  if (params.threadId) form.append('thread_id', String(params.threadId))
  form.append('body', params.body || '')
  form.append('audio_seconds', String(Math.round(params.audioSeconds || 0)))
  if (params.attachments?.length) {
    form.append('attachments', JSON.stringify(params.attachments))
  }
  if (params.notify) form.append('notify', 'true')
  if (params.replyToId) form.append('reply_to_id', String(params.replyToId))
  if (params.audio) form.append('audio', params.audio, `nota.${extensionAudio(params.audio.type)}`)

  try {
    const r = await fetch(`${base()}/send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: 'include',
      body: form,
    })
    if (!r.ok) return null
    return await r.json()
  } catch {
    return null
  }
}

export async function markThreadRead(
  threadId: number,
  accessToken: string | undefined
): Promise<void> {
  if (!accessToken) return
  try {
    await fetch(
      `${base()}/thread/${threadId}/read`,
      RequestBodyWithAuthHeader('POST', {}, null, accessToken)
    )
  } catch {
    /* best-effort */
  }
}

/** Texto de bienvenida automático (solo administradores). */
export async function updateDirectWelcome(
  orgId: number,
  message: string,
  accessToken: string | undefined
): Promise<boolean> {
  if (!accessToken) return false
  try {
    const r = await fetch(
      `${getAPIUrl()}orgs/${orgId}/config/direct_welcome`,
      RequestBodyWithAuthHeader('PUT', { message }, null, accessToken)
    )
    return r.ok
  } catch {
    return false
  }
}

/** A quién puedo escribir: el alumno ve al equipo; el equipo ve a los alumnos. */
export async function getDirectory(
  q: string,
  accessToken: string | undefined,
  scope: 'auto' | 'team' = 'auto'
): Promise<DirectoryEntry[]> {
  if (!accessToken) return []
  try {
    const r = await fetch(
      `${base()}/directory?q=${encodeURIComponent(q)}&scope=${scope}`,
      RequestBodyWithAuthHeader('GET', null, null, accessToken)
    )
    if (!r.ok) return []
    const data = await r.json()
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

/** Abre (o recupera) la conversación con esa persona. */
export async function openThreadWith(
  peerId: number,
  accessToken: string | undefined
): Promise<DirectThreadDetail | null> {
  if (!accessToken) return null
  try {
    const r = await fetch(
      `${base()}/open/${peerId}`,
      RequestBodyWithAuthHeader('POST', {}, null, accessToken)
    )
    if (!r.ok) return null
    return await r.json()
  } catch {
    return null
  }
}

/** Cargos del equipo: { "12": "Director Académico" }. Solo administradores. */
export async function updateStaffTitles(
  orgId: number,
  titles: Record<string, string>,
  accessToken: string | undefined
): Promise<boolean> {
  if (!accessToken) return false
  try {
    const r = await fetch(
      `${getAPIUrl()}orgs/${orgId}/config/staff_titles`,
      RequestBodyWithAuthHeader('PUT', { titles }, null, accessToken)
    )
    return r.ok
  } catch {
    return false
  }
}


/** Corregir un mensaje propio. Devuelve el motivo si el servidor dice que no. */
export async function editDirectMessage(
  messageId: number,
  body: string,
  accessToken: string | undefined
): Promise<{ ok: boolean; error?: string }> {
  if (!accessToken) return { ok: false }
  try {
    const r = await fetch(`${base()}/message/${messageId}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify({ body }),
    })
    if (r.ok) return { ok: true }
    const data = await r.json().catch(() => null)
    return { ok: false, error: data?.detail || 'No se pudo editar el mensaje.' }
  } catch {
    return { ok: false, error: 'No se pudo editar el mensaje.' }
  }
}

/** Poner o quitar una reacción. Devuelve las reacciones nuevas del mensaje. */
export async function reactDirectMessage(
  messageId: number,
  emoji: string,
  accessToken: string | undefined
): Promise<DirectMessage['reactions'] | null> {
  if (!accessToken) return null
  try {
    const r = await fetch(`${base()}/message/${messageId}/reaccion`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ emoji }),
    })
    if (!r.ok) return null
    const data = await r.json().catch(() => null)
    return data?.reactions ?? []
  } catch {
    return null
  }
}

/** Retirar un mensaje. */
export async function deleteDirectMessage(
  messageId: number,
  accessToken: string | undefined
): Promise<{ ok: boolean; error?: string }> {
  if (!accessToken) return { ok: false }
  try {
    const r = await fetch(`${base()}/message/${messageId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: 'include',
    })
    if (r.ok) return { ok: true }
    const data = await r.json().catch(() => null)
    return { ok: false, error: data?.detail || 'No se pudo borrar el mensaje.' }
  } catch {
    return { ok: false, error: 'No se pudo borrar el mensaje.' }
  }
}

/** Borrar una conversación entera. Solo administradores. */
export async function deleteDirectThread(
  threadId: number,
  accessToken: string | undefined
): Promise<{ ok: boolean; error?: string }> {
  if (!accessToken) return { ok: false }
  try {
    const r = await fetch(`${base()}/thread/${threadId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: 'include',
    })
    if (r.ok) return { ok: true }
    const data = await r.json().catch(() => null)
    return { ok: false, error: data?.detail || 'No se pudo borrar la conversación.' }
  } catch {
    return { ok: false, error: 'No se pudo borrar la conversación.' }
  }
}
