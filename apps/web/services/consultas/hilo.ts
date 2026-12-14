'use client'
import { getAPIUrl } from '@services/config/config'

/**
 * La conversación de una consulta del tablón (14/12/2026): lo que se
 * escriben el alumno y el equipo después de la primera respuesta.
 * Servidor: apps/api/src/services/consultas/hilo.py.
 */

export type MensajeHilo = { id: number; por: string; equipo: boolean; texto: string; at: string }
export type Hilo = { mensajes: MensajeHilo[]; puedo_escribir: boolean; equipo: boolean }
export type ResumenHilo = { n: number; espera_equipo: boolean; ultimo_at: string }

type Resp<T> = { ok: boolean; datos?: T; error?: string }

async function pedir<T>(ruta: string, metodo: string, cuerpo: unknown, t: string): Promise<Resp<T>> {
  try {
    const res = await fetch(`${getAPIUrl()}consultas/org${ruta}`, {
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

export const getHilo = (org: number, consulta: string, t: string) =>
  pedir<Hilo>(`/${org}/${encodeURIComponent(consulta)}/hilo`, 'GET', null, t)
export const escribirHilo = (org: number, consulta: string, texto: string, t: string) =>
  pedir<MensajeHilo>(`/${org}/${encodeURIComponent(consulta)}/hilo`, 'POST', { texto }, t)
export const getHilos = (org: number, t: string) => pedir<{ hilos: Record<string, ResumenHilo> }>(`/${org}/hilos`, 'GET', null, t)
