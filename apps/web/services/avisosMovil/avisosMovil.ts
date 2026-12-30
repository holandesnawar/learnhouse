'use client'
import { getAPIUrl } from '@services/config/config'

/**
 * Avisos en el móvil (29/11/2026; abiertos a todos desde el 30/11/2026). El
 * servidor, en apps/api/src/services/avisos_movil/avisos_movil.py; lo que
 * recibe el móvil, en public/sw-avisos.js.
 */

export type TipoAviso = { id: string; nombre: string; descripcion: string; para: 'alumno' | 'equipo' | 'admin' }
export type EstadoAvisos = {
  puede: boolean
  admin?: boolean
  alumno?: boolean
  para?: 'admins' | 'todos'
  clave: string
  apagado: boolean
  /** La escuela tiene la clave de Firebase (sin ella, la app no recibe avisos). */
  firebase?: boolean
  moviles: { id: number; dispositivo: string; endpoint: string; ultimo_ok: string; app?: boolean }[]
  tipos?: TipoAviso[]
  apagados?: string[]
}

async function pedir<T>(ruta: string, metodo: string, cuerpo: unknown, t: string): Promise<{ ok: boolean; datos?: T; error?: string }> {
  try {
    const res = await fetch(`${getAPIUrl()}${ruta}`, {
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

export const estadoAvisos = (org: number, t: string) => pedir<EstadoAvisos>(`avisos-movil/org/${org}`, 'GET', null, t)
export const guardarSuscripcion = (org: number, s: { endpoint: string; p256dh: string; auth: string; dispositivo: string }, t: string) =>
  pedir<{ ok: boolean }>(`avisos-movil/org/${org}/suscribir`, 'POST', s, t)
/** La app de la escuela (14/12/2026): su token de Firebase. */
export const guardarSuscripcionApp = (org: number, s: { token: string; plataforma: string; dispositivo?: string }, t: string) =>
  pedir<{ ok: boolean; endpoint: string; firebase: boolean }>(`avisos-movil/org/${org}/suscribir-app`, 'POST', s, t)
export const quitarSuscripcion = (org: number, endpoint: string, t: string) => pedir<{ quitados: number }>(`avisos-movil/org/${org}/quitar`, 'POST', { endpoint }, t)
export const avisoDePrueba = (org: number, endpoint: string, t: string, tipo = '') =>
  pedir<{ enviados: number; fallidos: number; motivos: string[] }>(
    `avisos-movil/org/${org}/prueba?endpoint=${encodeURIComponent(endpoint)}${tipo ? `&tipo=${encodeURIComponent(tipo)}` : ''}`,
    'POST',
    null,
    t
  )
export const guardarPreferencias = (org: number, apagados: string[], t: string) =>
  pedir<{ apagados: string[] }>(`avisos-movil/org/${org}/preferencias`, 'PUT', { apagados }, t)

/** La clave del servidor, como la quiere `pushManager.subscribe`. */
export function claveComoBytes(b64: string): Uint8Array {
  const relleno = '='.repeat((4 - (b64.length % 4)) % 4)
  const crudo = atob((b64 + relleno).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(crudo, (c) => c.charCodeAt(0))
}

/** Pide permiso y apunta este navegador. En el iPhone tiene que salir del toque de un botón. */
export async function suscribirNavegador(org: number, clave: string, t: string): Promise<{ ok: boolean; endpoint: string; bloqueado?: boolean; error?: string }> {
  const no = (error: string, bloqueado?: boolean) => ({ ok: false, endpoint: '', error, bloqueado })
  try {
    const permiso = await Notification.requestPermission()
    if (permiso === 'denied') return no('Los avisos están bloqueados para la escuela. Actívalos en Ajustes del móvil → Notificaciones y vuelve a probar.', true)
    if (permiso !== 'granted') return no('No se ha dado permiso para los avisos.', false)
    const reg = await navigator.serviceWorker.register('/sw-avisos.js', { scope: '/' })
    await navigator.serviceWorker.ready
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: claveComoBytes(clave) as BufferSource }))
    const j = sub.toJSON() as any
    const r = await guardarSuscripcion(org, { endpoint: sub.endpoint, p256dh: j?.keys?.p256dh || '', auth: j?.keys?.auth || '', dispositivo: nombreDelDispositivo() }, t)
    return r.ok ? { ok: true, endpoint: sub.endpoint } : no(r.error || 'No se ha podido guardar')
  } catch (e: any) {
    return no('No se ha podido activar: ' + (e?.message || String(e)))
  }
}

/** Por qué este navegador no puede recibir avisos, o '' si puede. */
export function motivoSinAvisos(): string {
  if (typeof window === 'undefined') return 'cargando'
  // Dentro de la app de la escuela, siempre se puede (avisos por Firebase).
  if ((window as any).Capacitor?.isNativePlatform?.()) return ''
  const ua = navigator.userAgent || ''
  const iphone = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const instalada = window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true
  if (iphone && !instalada) return 'iphone-sin-instalar'
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'no-soporta'
  return ''
}

export function nombreDelDispositivo(): string {
  const ua = navigator.userAgent || ''
  if (/iPhone/.test(ua)) return 'iPhone'
  if (/iPad/.test(ua)) return 'iPad'
  if (/Android/.test(ua)) return 'Android'
  if (/Mac/.test(ua)) return 'Mac'
  if (/Windows/.test(ua)) return 'Windows'
  return 'Navegador'
}

/** Correos y avisos → Avisos a los alumnos (02/12/2026, administradores). */
export type AvisoEscuela = {
  id: string
  nombre: string
  descripcion: string
  encendido: boolean
  de_serie: boolean
  ejemplo: { titulo: string; texto: string }
}
export type AvisosEscuela = { alumnos_con_movil: number; tipos: AvisoEscuela[] }
export const avisosEscuela = (org: number, t: string) => pedir<AvisosEscuela>(`avisos-movil/org/${org}/escuela`, 'GET', null, t)
export const encenderAvisoEscuela = (org: number, tipo: string, encendido: boolean, t: string) =>
  pedir<AvisosEscuela>(`avisos-movil/org/${org}/escuela`, 'PUT', { tipo, encendido }, t)
