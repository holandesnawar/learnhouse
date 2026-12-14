'use client'
import { FirebaseMessaging, plataformaApp } from '@/lib/nawar/app'
import { guardarSuscripcionApp, quitarSuscripcion } from '@services/avisosMovil/avisosMovil'

/**
 * Los avisos dentro de la APP de la escuela (14/12/2026): Firebase en vez del
 * «Web Push» del navegador. El servidor, en
 * apps/api/src/services/avisos_movil/fcm.py.
 */

const CANAL = 'avisos'

async function crearCanal(): Promise<void> {
  // Android agrupa los avisos por «canales»: el de la escuela, con su nombre.
  if (plataformaApp() !== 'android') return
  await FirebaseMessaging.createChannel({ id: CANAL, name: 'Avisos de la escuela', description: 'Clases, correcciones, mensajes y tu rato de neerlandés', importance: 4, lightColor: '#4da3ff', vibration: true }).catch(() => {})
}

export async function estadoEnApp(): Promise<{ bloqueado: boolean; endpoint: string }> {
  try {
    const p = await FirebaseMessaging.checkPermissions()
    if (p.receive !== 'granted') return { bloqueado: p.receive === 'denied', endpoint: '' }
    const { token } = await FirebaseMessaging.getToken()
    return { bloqueado: false, endpoint: token ? 'fcm:' + token : '' }
  } catch {
    return { bloqueado: false, endpoint: '' }
  }
}

export async function activarEnApp(
  org: number,
  t: string
): Promise<{ ok: boolean; endpoint: string; firebase: boolean; bloqueado?: boolean; error?: string }> {
  try {
    const p = await FirebaseMessaging.requestPermissions()
    if (p.receive !== 'granted') {
      return {
        ok: false,
        endpoint: '',
        firebase: true,
        bloqueado: p.receive === 'denied',
        error:
          p.receive === 'denied'
            ? 'Los avisos están desactivados para la app. Ve a Ajustes del móvil → Holandés Nawar → Notificaciones, actívalos y vuelve a probar.'
            : 'No se ha dado permiso para los avisos.',
      }
    }
    await crearCanal()
    const { token } = await FirebaseMessaging.getToken()
    if (!token) return { ok: false, endpoint: '', firebase: true, error: 'El móvil no ha dado su código de avisos. Prueba otra vez en un momento.' }
    const r = await guardarSuscripcionApp(org, { token, plataforma: plataformaApp() }, t)
    if (!r.ok || !r.datos) return { ok: false, endpoint: '', firebase: true, error: r.error || 'No se ha podido guardar' }
    return { ok: true, endpoint: r.datos.endpoint, firebase: r.datos.firebase }
  } catch (e: any) {
    return { ok: false, endpoint: '', firebase: true, error: 'No se ha podido activar: ' + (e?.message || String(e)) }
  }
}

export async function quitarEnApp(org: number, t: string, endpoint: string): Promise<void> {
  if (endpoint) await quitarSuscripcion(org, endpoint, t)
  await FirebaseMessaging.deleteToken().catch(() => {})
}

/**
 * Al abrir la app, si ya dio permiso: vuelve a mandar su token (Firebase lo
 * cambia de vez en cuando) y escucha si cambia. Sin permiso, no pregunta nada.
 */
export async function renovarEnApp(org: number, t: string): Promise<() => void> {
  const p = await FirebaseMessaging.checkPermissions().catch(() => null)
  if (!p || p.receive !== 'granted') return () => {}
  await crearCanal()
  const guardar = (token: string) => {
    if (token) guardarSuscripcionApp(org, { token, plataforma: plataformaApp() }, t).catch(() => {})
  }
  try {
    const { token } = await FirebaseMessaging.getToken()
    guardar(token)
  } catch {
    /* nada */
  }
  let escucha: Promise<{ remove: () => Promise<void> } | null>
  try {
    escucha = FirebaseMessaging.addListener('tokenReceived', (e) => guardar(e?.token || '')).catch(() => null)
  } catch {
    escucha = Promise.resolve(null)
  }
  return () => {
    escucha.then((x) => x?.remove()).catch(() => {})
  }
}
