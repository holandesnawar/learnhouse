'use client'
import { getAPIUrl } from '@services/config/config'

/**
 * Ayuda y soporte (14/12/2026): las solicitudes de ayuda de los alumnos, con
 * estado y tiempos de respuesta. Servidor: apps/api/src/services/soporte/soporte.py.
 */

export type MensajeSoporte = { por_id: number; por: string; equipo: boolean; texto: string; at: string }
export type Solicitud = {
  id: number
  tipo: string
  tipo_nombre: string
  asunto: string
  estado: 'abierta' | 'respondida' | 'resuelta'
  mensajes: MensajeSoporte[]
  created_at: string
  updated_at: string
  primera_respuesta_at: string
  resuelta_at: string
  valoracion: number
  valoracion_nota: string
  sin_ver: boolean
  vence: string
  // Solo para el equipo:
  user_id?: number
  nombre?: string
  email?: string
  pagina?: string
  navegador?: string
  fuera_de_plazo?: boolean
  horas_primera?: number | null
}
export type HorarioSoporte = { horas: number; desde: number; hasta: number }
export type MisSolicitudes = { solicitudes: Solicitud[]; horario: HorarioSoporte; tipos: Record<string, string> }
export type MetricasSoporte = {
  dias: number
  total: number
  abiertas: number
  abiertas_fuera_de_plazo: number
  primera_mediana_h: number | null
  contestadas: number
  dentro_del_plazo: number
  pct_dentro: number | null
  resolucion_mediana_h: number | null
  resueltas: number
  valoradas: number
  bien: number
  pct_bien: number | null
}
export type SoporteEquipo = MisSolicitudes & { metricas: MetricasSoporte; metricas_todas?: MetricasSoporte | null }

type Resp<T> = { ok: boolean; datos?: T; error?: string }

async function pedir<T>(ruta: string, metodo: string, cuerpo: unknown, t: string): Promise<Resp<T>> {
  try {
    const res = await fetch(`${getAPIUrl()}soporte${ruta}`, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
      body: cuerpo == null ? undefined : JSON.stringify(cuerpo),
    })
    const datos = await res.json().catch(() => ({}))
    if (!res.ok) {
      const d = (datos as any)?.detail
      return { ok: false, error: typeof d === 'string' && d ? d : 'No se ha podido hacer' }
    }
    return { ok: true, datos: datos as T }
  } catch {
    return { ok: false, error: 'No se ha podido conectar' }
  }
}

export const getMisSolicitudes = (org: number, t: string) => pedir<MisSolicitudes>(`/org/${org}/mias`, 'GET', null, t)
export const crearSolicitud = (
  org: number,
  datos: { tipo: string; asunto: string; texto: string; pagina?: string; navegador?: string },
  t: string,
) => pedir<Solicitud>(`/org/${org}`, 'POST', datos, t)
export const responderSolicitud = (org: number, id: number, texto: string, t: string) =>
  pedir<Solicitud>(`/org/${org}/${id}/responder`, 'POST', { texto }, t)
export const darPorResuelta = (org: number, id: number, t: string) => pedir<Solicitud>(`/org/${org}/${id}/resuelta`, 'POST', {}, t)
export const valorarSolicitud = (org: number, id: number, valor: number, nota: string, t: string) =>
  pedir<Solicitud>(`/org/${org}/${id}/valorar`, 'POST', { valor, nota }, t)
export const marcarVista = (org: number, id: number, t: string) => pedir<{ ok: boolean }>(`/org/${org}/${id}/visto`, 'POST', {}, t)

export const getSoporteEquipo = (org: number, t: string) => pedir<SoporteEquipo>(`/org/${org}/equipo`, 'GET', null, t)
export const responderComoEquipo = (org: number, id: number, texto: string, resolver: boolean, t: string) =>
  pedir<Solicitud>(`/org/${org}/${id}/equipo/responder`, 'POST', { texto, resolver }, t)
export const cambiarEstadoSolicitud = (org: number, id: number, estado: string, t: string) =>
  pedir<Solicitud>(`/org/${org}/${id}/estado`, 'PUT', { estado }, t)
export const guardarHorarioSoporte = (org: number, h: HorarioSoporte, t: string) =>
  pedir<HorarioSoporte>(`/org/${org}/horario`, 'PUT', h, t)

/** «8 horas laborables (lunes a viernes, de 9:00 a 18:00)». */
export function textoCompromiso(h: HorarioSoporte | undefined): string {
  if (!h) return ''
  return `${h.horas} ${h.horas === 1 ? 'hora laborable' : 'horas laborables'} (de lunes a viernes, de ${h.desde}:00 a ${h.hasta}:00, hora de Países Bajos)`
}

/** «3,5 h» / «menos de 1 h». */
export function horasEnTexto(h: number | null | undefined): string {
  if (h == null) return '—'
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`
  return `${String(Math.round(h * 10) / 10).replace('.', ',')} h`
}
