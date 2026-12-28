/**
 * Las reuniones del equipo (28/12/2026): proponer horas, contestar, confirmar.
 * La API está en apps/api/src/routers/reuniones.py y la explicación entera en
 * apps/api/src/services/equipo/reuniones.py. Las horas van en hora de Países
 * Bajos y sin zona («2027-01-05T18:00»): lo que se escribe es lo que se ve.
 */
import { getAPIUrl } from '@services/config/config'
import type { Miembro } from '@services/equipo/equipo'

export type Voto = 'si' | 'quizas' | 'no'
export type Votos = Record<string, Voto>

export interface OpcionReunion {
  id: string
  inicio: string
  si: number
  quizas: number
  no: number
  mejor: boolean
}

export interface PersonaReunion {
  clave: string
  user_id: number
  nombre: string
  /** Vacío si no la llevas tú. */
  email: string
  votos: Votos
  va: '' | 'si' | 'no'
  /** La hora que propone esta persona porque la que hay no le va. */
  propone: string
  contestado: boolean
  correo: { at: string; que: string; ok: boolean } | null
}

export interface Reunion {
  id: number
  titulo: string
  notas: string
  lugar: string
  duracion: number
  estado: 'propuesta' | 'confirmada' | 'cancelada'
  inicio: string
  opciones: OpcionReunion[]
  personas: PersonaReunion[]
  creado_por: string
  creado_por_id: number
  created_at: string
  /** La lleva quien mira (la creó o es de dirección). */
  puedo: boolean
  mia: boolean
  mi_clave: string
  me_toca: boolean
  google: string
}

export interface DatosReuniones {
  reuniones: Reunion[]
  lugar_habitual: string
  equipo: Miembro[]
  yo: { id: number; admin: boolean }
}

export interface CambioReunion {
  titulo?: string
  notas?: string
  lugar?: string
  duracion?: number
  personas?: number[]
  invitados?: string[]
  opciones?: string[]
}

/** Lo que enseña el enlace del correo. */
export interface ReunionEnlace {
  estado: 'propuesta' | 'confirmada' | 'cancelada' | 'pasada' | 'no-vale'
  titulo?: string
  notas?: string
  lugar?: string
  duracion?: number
  inicio?: string
  de?: string
  nombre?: string
  opciones?: { id: string; inicio: string; si: number }[]
  votos?: Votos
  va?: '' | 'si' | 'no'
  propone?: string
  contestado?: boolean
  google?: string
}

const base = () => `${getAPIUrl()}reuniones`

async function pedir<T>(url: string, token = '', metodo = 'GET', cuerpo?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    credentials: 'include',
    cache: 'no-store',
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  })
  const datos = await res.json().catch(() => null)
  if (!res.ok) throw new Error(datos && typeof datos.detail === 'string' ? datos.detail : 'No se ha podido hacer. Prueba otra vez.')
  return datos as T
}

export const getReuniones = (org: number, token: string) => pedir<DatosReuniones>(`${base()}/org/${org}`, token)
export const crearReunion = (org: number, d: CambioReunion, token: string) => pedir<Reunion>(`${base()}/org/${org}`, token, 'POST', d)
export const cambiarReunion = (org: number, id: number, d: CambioReunion, token: string) => pedir<Reunion>(`${base()}/org/${org}/${id}`, token, 'PUT', d)
export const elegirHora = (org: number, id: number, opcion: string, token: string) => pedir<Reunion>(`${base()}/org/${org}/${id}/elegir`, token, 'POST', { opcion })
export const recordarReunion = (org: number, id: number, token: string) => pedir<{ avisados: number }>(`${base()}/org/${org}/${id}/recordar`, token, 'POST', {})
export const contestarReunion = (org: number, id: number, r: { votos?: Votos; va?: string; propone?: string }, token: string) =>
  pedir<Reunion>(`${base()}/org/${org}/${id}/respuesta`, token, 'PUT', r)
export const cancelarReunion = (org: number, id: number, token: string) => pedir<{ ok: boolean }>(`${base()}/org/${org}/${id}`, token, 'DELETE')

export const verEnlaceReunion = (r: string) => pedir<ReunionEnlace>(`${base()}/enlace?r=${encodeURIComponent(r)}`)
export const contestarEnlaceReunion = (r: string, x: { votos?: Votos; va?: string; propone?: string }) => pedir<ReunionEnlace>(`${base()}/enlace`, '', 'POST', { r, ...x })
export const icsDeEnlace = (r: string) => `${base()}/enlace/reunion.ics?r=${encodeURIComponent(r)}`
