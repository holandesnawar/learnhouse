'use client'
import { getAPIUrl } from '@services/config/config'

/**
 * Reportar y bloquear (22/12/2026). El servidor y el porqué, en
 * apps/api/src/services/moderacion/moderacion.py.
 */

export type TipoReporte = 'publicacion' | 'comentario' | 'mensaje' | 'consulta'

/** Los mismos motivos que `MOTIVOS` del servidor. */
export const MOTIVOS_REPORTE: Array<{ id: string; texto: string }> = [
  { id: 'ofensivo', texto: 'Insulta, acosa o falta al respeto' },
  { id: 'odio', texto: 'Odio o discriminación' },
  { id: 'sexual', texto: 'Contenido sexual' },
  { id: 'violencia', texto: 'Violencia o algo peligroso' },
  { id: 'spam', texto: 'Publicidad o engaño' },
  { id: 'privado', texto: 'Datos privados de alguien' },
  { id: 'otro', texto: 'Otra cosa' },
]

export type Reporte = {
  id: number
  tipo: TipoReporte
  texto: string
  donde: string
  url: string
  autor: string
  por: string
  motivo: string
  detalle: string
  estado: 'pendiente' | 'quitado' | 'descartado'
  created_at: string
  resuelto_at: string
  resuelto_por: string
  sigue: boolean
}
export type ListaReportes = { reportes: Reporte[]; pendientes: number }
export type Bloqueo = { user_id: number; nombre: string; at: string }

/** Lanza un Error con el motivo que da el servidor. */
async function pedir<T>(ruta: string, token: string, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${getAPIUrl()}moderacion/${ruta}`, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    })
  } catch {
    throw new Error('No se ha podido conectar. Prueba otra vez.')
  }
  const datos = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(typeof datos?.detail === 'string' ? datos.detail : 'No se ha podido. Prueba otra vez.')
  return datos as T
}

export const reportar = (
  orgId: number,
  r: { tipo: TipoReporte; objeto: string; motivo: string; detalle: string; bloquear: boolean },
  token: string
) => pedir<{ ok: boolean; bloqueada: boolean; aviso: string }>(`org/${orgId}/reportes`, token, 'POST', r)
export const listarReportes = (orgId: number, token: string) => pedir<ListaReportes>(`org/${orgId}/reportes`, token)
export const resolverReporte = (orgId: number, id: number, accion: 'quitar' | 'descartar', token: string) =>
  pedir<ListaReportes>(`org/${orgId}/reportes/${id}`, token, 'PUT', { accion })
export const misBloqueos = (orgId: number, token: string) => pedir<Bloqueo[]>(`org/${orgId}/bloqueos`, token)
/** Las consultas del tablón de quien he bloqueado: el tablón se lee de Supabase
 *  y ahí no se sabe de quién son. En blando: sin respuesta, no se esconde nada. */
export const consultasOcultas = (orgId: number, token: string): Promise<Set<string>> =>
  pedir<string[]>(`org/${orgId}/consultas-ocultas`, token).then((l) => new Set(l), () => new Set<string>())
export const bloquear = (orgId: number, userId: number, token: string) =>
  pedir<{ ok: boolean }>(`org/${orgId}/bloqueos/${userId}`, token, 'POST')
export const desbloquear = (orgId: number, userId: number, token: string) =>
  pedir<{ ok: boolean }>(`org/${orgId}/bloqueos/${userId}`, token, 'DELETE')
