/**
 * Los temas de las clases en directo (25/12/2026): el banco, el plan por semanas
 * y qué se ha visto. Servidor: apps/api/src/services/temas/temas.py.
 */
import { getAPIUrl } from '@services/config/config'

export type TipoClaseTema = 'masterclass' | 'spreek' | 'conversacion'

export interface Tema {
  id: number
  titulo: string
  titulo_nl: string
  modulo: number
  meses: string
  masterclass: string
  spreek: string
  conversacion: string
  contenido: string
  enlaces: { url: string; titulo: string }[]
  aportes: { id: number; por: string; por_id: number; at: string; texto: string }[]
  alias: string
  estado: '' | 'propuesto' | 'archivado'
  preparado: boolean
  revisado: boolean
  autor: string
  visto: { clases: Partial<Record<TipoClaseTema, string[]>>; ultima: string; previsto: string }
}

export interface SesionTema {
  id: number
  clase: string
  tipo: TipoClaseTema
  fecha: string
  tema: string
  tema_id: number
  course_uuid: string
}

export interface SemanaTema {
  semana: string
  tema: string
  nota: string
  tema_id: number
  vacaciones: boolean
  sesiones: SesionTema[]
}

export interface PaginaTemas {
  hoy: string
  admin: boolean
  puede_preparar: boolean
  tipos: { id: TipoClaseTema; nombre: string }[]
  temas: Tema[]
  semanas: SemanaTema[]
  historial: SesionTema[]
}

export type CambioTema = Partial<Omit<Tema, 'id' | 'visto' | 'aportes' | 'autor'>>
export type Propuesta = { semana: string; tema_id: number; tema: string; motivo: string }

const base = () => `${getAPIUrl()}temas`

async function pedir<T>(url: string, token: string, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  const res = await fetch(`${base()}${url}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    credentials: 'include',
    cache: 'no-store',
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  })
  const datos = await res.json().catch(() => null)
  if (!res.ok) throw new Error(datos && typeof datos.detail === 'string' ? datos.detail : `Error ${res.status}`)
  return datos as T
}

export const getTemas = (orgId: number, token: string) => pedir<PaginaTemas>(`/org/${orgId}`, token)
export const crearTema = (orgId: number, datos: CambioTema, token: string) => pedir<Tema>(`/org/${orgId}/temas`, token, 'POST', datos)
export const cambiarTema = (orgId: number, id: number, datos: CambioTema, token: string) => pedir<Tema>(`/org/${orgId}/temas/${id}`, token, 'PUT', datos)
export const borrarTema = (orgId: number, id: number, token: string) => pedir<{ ok: boolean }>(`/org/${orgId}/temas/${id}`, token, 'DELETE')
export const aportarTema = (orgId: number, id: number, texto: string, token: string) => pedir<Tema>(`/org/${orgId}/temas/${id}/aportes`, token, 'POST', { texto })
export const quitarAporte = (orgId: number, id: number, aporte: number, token: string) => pedir<Tema>(`/org/${orgId}/temas/${id}/aportes/${aporte}`, token, 'DELETE')
export const unirTema = (orgId: number, id: number, texto: string, token: string) => pedir<Tema>(`/org/${orgId}/temas/${id}/unir`, token, 'POST', { texto })
export const proponerTemas = (orgId: number, semanas: number, token: string) => pedir<{ semanas: Propuesta[] }>(`/org/${orgId}/propuesta?semanas=${semanas}`, token)
export const ponerSemanas = (orgId: number, semanas: { semana: string; tema_id?: number; tema?: string; nota?: string }[], token: string) =>
  pedir<{ puestas: number }>(`/org/${orgId}/semanas`, token, 'PUT', { semanas })
export const ponerEnLasClases = (orgId: number, semana: string, token: string) => pedir<{ clases: number }>(`/org/${orgId}/semanas/${semana}/clases`, token, 'POST')
