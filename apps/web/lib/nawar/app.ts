'use client'
import { useEffect, useState } from 'react'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { apuntarDia as apuntarDiaValoracion, leerEstado as leerEstadoValoracion, tocaPedir as tocaPedirValoracion } from './valoracion'

/**
 * La APP de la escuela (14/12/2026). La app (`apps/movil`, Capacitor) abre la
 * escuela de siempre dentro de un marco nativo: el código es el mismo y esto
 * es lo único que cambia cuando la escuela se ve DENTRO de la app.
 *
 * Los complementos nativos se llaman por su nombre (`registerPlugin`) sin
 * meter sus paquetes en la web: dentro de la app los pone el marco nativo y
 * fuera de ella estas funciones no hacen nada.
 *
 * Lo que hace la escuela distinto dentro de la app:
 * - Avisos al móvil por Firebase (no por el «Web Push» del navegador).
 * - Las descargas (PDF, Werkboek, CSV…) se guardan con la hoja de compartir del
 *   móvil: dentro de una app no hay carpeta de Descargas ni pestañas.
 * - Los enlaces de fuera se abren en el navegador del móvil, sin salir de la
 *   app; WhatsApp, el correo y el teléfono, en su app.
 * - No se enseña nada para pagar (Apple y Google no dejan cobrar fuera de su
 *   sistema dentro de una app; aquí no se vende nada).
 * - «Borrar mi cuenta» en Mi cuenta (Apple lo exige).
 */

export function esApp(): boolean {
  try {
    return typeof window !== 'undefined' && Capacitor.isNativePlatform()
  } catch {
    return false
  }
}

/** Para pintar distinto dentro de la app sin que el servidor y el navegador
 *  pinten cosas distintas (el servidor nunca sabe que es la app). */
export function useEsApp(): boolean {
  const [enApp, setEnApp] = useState(false)
  useEffect(() => setEnApp(esApp()), [])
  return enApp
}

export function plataformaApp(): 'ios' | 'android' | '' {
  if (!esApp()) return ''
  const p = Capacitor.getPlatform()
  return p === 'ios' || p === 'android' ? p : ''
}

/** Versión de la app que se ve en el navegador (`NawarApp/2.0` → 2). Puro, con test. */
export function versionApp(ua: string): number {
  const m = /NawarApp\/(\d+)/.exec(ua || '')
  return m ? Number(m[1]) : 0
}

/**
 * ¿La pantalla de carga nativa es la del logo nuevo (azul noche con la «N»)?
 * Desde la app 2.2 (22/12/2026). Las de antes la traen en azul claro, y la
 * entrada (IntroApp) pasa de un color al otro. Puro, con test.
 */
export function splashMarino(ua: string): boolean {
  const m = /NawarApp\/(\d+)(?:\.(\d+))?/.exec(ua || '')
  if (!m) return false
  const mayor = Number(m[1])
  return mayor > 2 || (mayor === 2 && Number(m[2] || 0) >= 2)
}

/**
 * ¿La escuela llega hasta el borde de arriba del iPhone? (18/12/2026). Desde
 * la app 2.0 el marco nativo deja la escuela detrás de la hora y la batería
 * (`contentInset: 'never'`) y es la escuela la que se aparta con la zona
 * segura (`html.app-borde` en globals.css). La 1.0 ya la ponía debajo: si la
 * escuela se apartara también, quedaría el doble de hueco.
 */
export function appConBorde(): boolean {
  if (plataformaApp() !== 'ios') return false
  try {
    return versionApp(navigator.userAgent) >= 2
  } catch {
    return false
  }
}

/**
 * El color de la hora y la batería según lo que haya debajo (18/12/2026):
 * `claro` = fondo blanco (letra oscura). Fuera de la app, nada.
 */
export function barraEstado(claro: boolean): void {
  if (!esApp()) return
  StatusBar.setStyle({ style: claro ? 'LIGHT' : 'DARK' }).catch(() => {})
  if (plataformaApp() === 'android') StatusBar.setBackgroundColor({ color: claro ? '#FFFFFF' : '#1D0084' }).catch(() => {})
}

/**
 * La escuela, debajo de la hora y la batería (18/12/2026). La app 2.0 salió
 * con el plugin de la barra de estado en `overlaysWebView: false`: bajaba la
 * escuela entera y pintaba su propia franja azul encima. Desde la escuela se
 * le pide que no lo haga, así vale también para la app ya instalada.
 */
export function escuelaHastaArriba(): void {
  if (!appConBorde()) return
  StatusBar.setOverlaysWebView({ overlay: true }).catch(() => {})
}

type Escucha = { remove: () => Promise<void> }

export interface FirebaseMessagingPlugin {
  checkPermissions(): Promise<{ receive: 'granted' | 'denied' | 'prompt' | 'prompt-with-rationale' }>
  requestPermissions(): Promise<{ receive: 'granted' | 'denied' | 'prompt' | 'prompt-with-rationale' }>
  getToken(opciones?: Record<string, unknown>): Promise<{ token: string }>
  deleteToken(): Promise<void>
  createChannel(opciones: { id: string; name: string; description?: string; importance?: number; lightColor?: string; vibration?: boolean }): Promise<void>
  removeAllDeliveredNotifications(): Promise<void>
  addListener(evento: 'notificationActionPerformed', f: (e: { actionId: string; notification: { data?: Record<string, any> } }) => void): Promise<Escucha>
  addListener(evento: 'tokenReceived', f: (e: { token: string }) => void): Promise<Escucha>
}

export const FirebaseMessaging = registerPlugin<FirebaseMessagingPlugin>('FirebaseMessaging')
export const SplashScreen = registerPlugin<{ hide(o?: { fadeOutDuration?: number }): Promise<void> }>('SplashScreen')
export const StatusBar = registerPlugin<{
  setStyle(o: { style: 'DARK' | 'LIGHT' | 'DEFAULT' }): Promise<void>
  setBackgroundColor(o: { color: string }): Promise<void>
  setOverlaysWebView(o: { overlay: boolean }): Promise<void>
}>('StatusBar')
export const AppNativa = registerPlugin<{
  addListener(evento: 'appUrlOpen', f: (e: { url: string }) => void): Promise<Escucha>
  addListener(evento: 'resume', f: () => void): Promise<Escucha>
  /** El botón o gesto atrás de Android (24/12/2026). */
  addListener(evento: 'backButton', f: (e: { canGoBack: boolean }) => void): Promise<Escucha>
  /** Android: sale al escritorio del móvil sin cerrar la app. */
  minimizeApp(): Promise<void>
  getInfo(): Promise<{ version: string; build: string }>
}>('App')
export const Navegador = registerPlugin<{ open(o: { url: string; toolbarColor?: string; presentationStyle?: 'fullscreen' | 'popover' }): Promise<void> }>('Browser')
export const Compartir = registerPlugin<{ share(o: { title?: string; text?: string; url?: string; files?: string[]; dialogTitle?: string }): Promise<unknown> }>('Share')
export const Archivos = registerPlugin<{
  writeFile(o: { path: string; data: string; directory: 'CACHE' | 'DOCUMENTS' | 'DATA'; recursive?: boolean }): Promise<{ uri: string }>
}>('Filesystem')
/** El teclado nativo: sin la barra de «‹ › OK» de encima (cosa de web). */
export const Teclado = registerPlugin<{
  setAccessoryBarVisible(o: { isVisible: boolean }): Promise<void>
  setResizeMode(o: { mode: 'native' | 'body' | 'ionic' | 'none' }): Promise<void>
}>('Keyboard')
export const Vibrar = registerPlugin<{ impact(o: { style: 'LIGHT' | 'MEDIUM' | 'HEAVY' }): Promise<void> }>('Haptics')

/** Una vibración corta (al ganar puntos, al marcar algo hecho). Fuera de la app, nada. */
export function vibrar(fuerte = false): void {
  if (!esApp()) return
  Vibrar.impact({ style: fuerte ? 'MEDIUM' : 'LIGHT' }).catch(() => {})
}

// ── Enlaces ─────────────────────────────────────────────────────────────────

/** Lo que se abre en su propia app del móvil (WhatsApp, correo, teléfono…). */
export function esDeOtraApp(url: string): boolean {
  return /^(mailto:|tel:|sms:|whatsapp:|intent:|itms|market:)/i.test(url) || /^https?:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\//i.test(url)
}

/** ¿Este enlace descarga un archivo (y no abre una página)? Puro, con test. */
export function pareceDescarga(url: string, conAtributoDownload: boolean): boolean {
  if (conAtributoDownload) return true
  if (/^(blob:|data:)/i.test(url)) return true
  try {
    const u = new URL(url, 'https://app.holandesnawar.com')
    const ruta = u.pathname.toLowerCase()
    if (/\.(pdf|csv|zip|docx?|xlsx?|pptx?|mp3|m4a|wav|webm|mp4|jpe?g|png)$/.test(ruta)) return true
    if (/\/(descarga|archivo|audio|pdf)(\/|$)/.test(ruta) && ruta.startsWith('/api/')) return true
  } catch {
    return false
  }
  return false
}

/** El nombre del archivo: el que diga el enlace, el del servidor o el final de la dirección. */
export function nombreDeArchivo(url: string, sugerido = '', cabecera = ''): string {
  const limpio = (s: string) => s.replace(/[\\/:*?"<>|]+/g, '-').trim()
  if (sugerido) return limpio(sugerido)
  const m = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cabecera || '')
  if (m) {
    try {
      return limpio(decodeURIComponent(m[1]))
    } catch {
      return limpio(m[1])
    }
  }
  try {
    const u = new URL(url, 'https://app.holandesnawar.com')
    const ultimo = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '')
    if (ultimo && /\.\w{2,5}$/.test(ultimo)) return limpio(ultimo)
  } catch {
    /* nada */
  }
  return 'archivo'
}

function aBase64(blob: Blob): Promise<string> {
  return new Promise((ok, mal) => {
    const lector = new FileReader()
    lector.onload = () => ok(String(lector.result || '').split(',')[1] || '')
    lector.onerror = () => mal(lector.error)
    lector.readAsDataURL(blob)
  })
}

const EXTENSION: Record<string, string> = {
  'application/pdf': 'pdf',
  'text/csv': 'csv',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'video/mp4': 'mp4',
}

// Muchas descargas de la escuela se hacen con un `blob:` que se tira justo
// después de pulsar (`URL.revokeObjectURL`). Dentro de la app la descarga
// llega un instante tarde, así que se guardan aquí los últimos.
const blobs = new Map<string, Blob>()
let blobsInstalado = false

export function capturarBlobs(): void {
  if (blobsInstalado || typeof URL === 'undefined') return
  blobsInstalado = true
  const crear = URL.createObjectURL.bind(URL)
  URL.createObjectURL = (obj: Blob | MediaSource) => {
    const url = crear(obj)
    if (obj instanceof Blob) {
      blobs.set(url, obj)
      while (blobs.size > 20) blobs.delete(blobs.keys().next().value as string)
    }
    return url
  }
}

/**
 * Dentro de la app: baja el archivo (con la sesión de la escuela), lo deja en
 * la caché del móvil y abre la hoja de compartir (Guardar en Archivos,
 * Imprimir, WhatsApp…). Devuelve false si no ha podido (y entonces se abre
 * como siempre).
 */
export async function descargarEnApp(url: string, sugerido = ''): Promise<boolean> {
  if (!esApp()) return false
  try {
    let blob = blobs.get(url)
    let cabecera = ''
    if (blob) blobs.delete(url)
    else {
      const r = await fetch(url, { credentials: 'include' })
      if (!r.ok) return false
      blob = await r.blob()
      cabecera = r.headers.get('content-disposition') || ''
    }
    let nombre = nombreDeArchivo(url, sugerido, cabecera)
    if (!/\.\w{2,5}$/.test(nombre) && EXTENSION[blob.type]) nombre += '.' + EXTENSION[blob.type]
    const { uri } = await Archivos.writeFile({ path: nombre, data: await aBase64(blob), directory: 'CACHE', recursive: true })
    await Compartir.share({ title: nombre, files: [uri], dialogTitle: 'Guardar o compartir' })
    return true
  } catch (e: any) {
    // Cerrar la hoja de compartir sin elegir nada también «falla»: no es un error.
    return /cancel/i.test(String(e?.message || e || ''))
  }
}

/** Abre un enlace de fuera: en su app (WhatsApp…) o en el navegador del móvil, sin salir de la app. */
export function abrirFuera(url: string): void {
  if (esDeOtraApp(url)) {
    // La app nativa manda a su app lo que no es de la escuela.
    window.location.href = url
    return
  }
  Navegador.open({ url, toolbarColor: '#1D0084', presentationStyle: 'popover' }).catch(() => {
    window.location.href = url
  })
}

// ── Lo nativo propio (app 1.3, 20/12/2026) ──────────────────────────────────
// `NawarNativoPlugin` en apps/movil/ios/App/App/CapacitorView.swift. En una app
// más vieja no existe: las llamadas fallan y se ignoran.
export const NawarNativo = registerPlugin<{
  ponerNumero(o: { n: number }): Promise<void>
  pedirValoracion(): Promise<void>
  girar(o: { libre: boolean }): Promise<void>
}>('NawarNativo')

/**
 * Desde la app 1.4 (24/12/2026) la app va siempre en vertical: al girar el
 * móvil salía la escuela del ordenador, con su barra lateral. Un vídeo a
 * pantalla completa gira solo (lo pone el marco nativo); la clase en directo,
 * con esto: `libre` deja girar mientras se está en la llamada.
 */
export function girar(libre: boolean): void {
  if (!esApp()) return
  NawarNativo.girar({ libre }).catch(() => {})
}

/** El número rojo del icono (mensajes y avisos sin ver). Fuera de la app, nada. */
export function numeroEnIcono(n: number): void {
  if (plataformaApp() !== 'ios') return
  NawarNativo.ponerNumero({ n: Math.max(0, Math.floor(n || 0)) }).catch(() => {})
}

// ── Valorar la app (20/12/2026) ─────────────────────────────────────────────
const CLAVE_VALORACION = 'nawar.valoracion'

function hoyLocal(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Apunta que hoy se ha usado la app (para no pedir la valoración el primer día). */
export function apuntarUsoApp(): void {
  if (plataformaApp() !== 'ios') return
  try {
    const e = leerEstadoValoracion(localStorage.getItem(CLAVE_VALORACION))
    localStorage.setItem(CLAVE_VALORACION, JSON.stringify(apuntarDiaValoracion(e, hoyLocal())))
  } catch {}
}

/** En un buen momento (insignia, lección entera): la ventanita de Apple, si toca. */
export function pedirValoracionSiToca(): void {
  if (plataformaApp() !== 'ios') return
  try {
    const e = leerEstadoValoracion(localStorage.getItem(CLAVE_VALORACION))
    const hoy = hoyLocal()
    if (!tocaPedirValoracion(e, hoy)) return
    localStorage.setItem(CLAVE_VALORACION, JSON.stringify({ ...e, ultima: hoy }))
    // Un respiro: que se vea primero la celebración.
    setTimeout(() => NawarNativo.pedirValoracion().catch(() => {}), 1800)
  } catch {}
}
