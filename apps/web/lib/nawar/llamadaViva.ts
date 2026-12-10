'use client'
/**
 * La llamada que sigue al cambiar de página (10/12/2026). Usuario: «que al
 * estar en una llamada, si cambias de pestaña no te eche de la sala… que no
 * sea necesario salirse de la llamada para ir a ver otras cosas, sino que se
 * minimice».
 *
 * Cómo: la sala de Daily NO se pinta dentro de la página de la sala, sino en
 * una caja propia colgada del <body> (`host`), que se crea una vez y no se
 * mueve nunca del DOM (si un iframe cambia de sitio en el DOM, se recarga y la
 * llamada se corta). Lo que cambia es su POSICIÓN: cada fotograma se coloca
 * encima del sitio que le toca (`objetivo`):
 *
 * - en la página de la sala, encima del hueco de siempre (`SalaPage`);
 * - en cualquier otra página, encima del hueco de la ventanita de la esquina
 *   (`Objects/LlamadaFlotante`), que vive en el layout de la escuela y no se
 *   desmonta al navegar;
 * - sin sitio (la ventanita plegada), escondida, pero la llamada sigue sonando.
 *
 * Aquí viven también lo que tiene que seguir aunque no se vea la sala: el «sigo
 * en la clase» de cada minuto (la asistencia, `avisarPresencia`) y cerrar todo
 * al salir de la llamada. Lo demás (manos, grabación, pizarra) sigue en la
 * página de la sala y se vuelve a enganchar al volver.
 */
import { avisarPresencia, type EntradaSala } from '@services/salas/salas'

export interface LlamadaViva {
  curso: string
  nombre: string
  entrada: EntradaSala
  llamada: any
  host: HTMLDivElement
  objetivo: HTMLElement | null
  /** El objetivo es el hueco de la página de la sala (si no, la ventanita). */
  enPagina: boolean
}

let viva: LlamadaViva | null = null
let version = 0
let token = ''
let presencia: number | undefined
let bucle: number | undefined
const subs = new Set<() => void>()

function avisar() {
  version += 1
  subs.forEach((f) => f())
}

export const suscribir = (f: () => void) => {
  subs.add(f)
  return () => {
    subs.delete(f)
  }
}
export const versionActual = () => version
export const actual = () => viva
export const ponerToken = (t: string) => {
  if (t) token = t
}

/** ¿Hay una llamada viva de ESTE curso? */
export function de(curso: string): LlamadaViva | null {
  if (!viva || viva.curso !== curso) return null
  try {
    const estado = viva.llamada.meetingState()
    if (estado === 'left-meeting' || estado === 'error') return null
  } catch {
    return null
  }
  return viva
}

export function crearHost(): HTMLDivElement {
  const host = document.createElement('div')
  host.setAttribute('data-llamada-viva', '')
  Object.assign(host.style, {
    position: 'fixed',
    left: '-10000px',
    top: '0px',
    width: '640px',
    height: '400px',
    zIndex: '101',
    visibility: 'hidden',
  })
  document.body.appendChild(host)
  return host
}

function enLaLlamada() {
  try {
    return viva?.llamada.meetingState() === 'joined-meeting'
  } catch {
    return false
  }
}

function empezarPresencia() {
  if (presencia || !viva) return
  const curso = viva.curso
  const avisa = () => {
    if (token && enLaLlamada()) avisarPresencia(curso, token).catch(() => {})
  }
  avisa()
  presencia = window.setInterval(avisa, 60_000)
}

/** Cada fotograma, la caja de la llamada encima de su sitio. */
function colocar() {
  bucle = undefined
  if (!viva) return
  const { host, objetivo, enPagina } = viva
  const st = host.style
  const r = objetivo && objetivo.isConnected ? objetivo.getBoundingClientRect() : null
  if (!r || r.width < 4 || r.height < 4) {
    if (st.visibility !== 'hidden') st.visibility = 'hidden'
  } else {
    const px = (n: number) => `${Math.round(n)}px`
    if (st.left !== px(r.left)) st.left = px(r.left)
    if (st.top !== px(r.top)) st.top = px(r.top)
    if (st.width !== px(r.width)) st.width = px(r.width)
    if (st.height !== px(r.height)) st.height = px(r.height)
    const z = enPagina ? '101' : '951'
    if (st.zIndex !== z) st.zIndex = z
    // En la página, la barra de arriba de la escuela (56 px) va por encima:
    // si la página baja, lo que queda debajo de la barra se recorta.
    const grande = document.documentElement.classList.contains('sala-grande')
    const corte = enPagina && !grande ? Math.max(0, 56 - r.top) : 0
    const clip = corte ? `inset(${Math.round(corte)}px 0 0 0)` : ''
    if (st.clipPath !== clip) st.clipPath = clip
    if (st.visibility !== 'visible') st.visibility = 'visible'
  }
  bucle = window.requestAnimationFrame(colocar)
}

export function registrar(v: Omit<LlamadaViva, 'objetivo' | 'enPagina'>) {
  terminar()
  viva = { ...v, objetivo: null, enPagina: false }
  const llamada = v.llamada
  llamada.on('joined-meeting', () => {
    if (viva?.llamada === llamada) empezarPresencia()
  })
  llamada.on('left-meeting', () => {
    // Fuera del manejador: destruir la llamada dentro de su propio aviso falla.
    window.setTimeout(() => {
      if (viva?.llamada === llamada) terminar()
    }, 0)
  })
  if (enLaLlamada()) empezarPresencia()
  if (!bucle) bucle = window.requestAnimationFrame(colocar)
  avisar()
}

export function ponerNombre(nombre: string) {
  if (viva && nombre && viva.nombre !== nombre) {
    viva.nombre = nombre
    avisar()
  }
}

/** Pone la llamada encima de `el`. */
export function ponerEn(el: HTMLElement | null, enPagina: boolean) {
  if (!viva) return
  viva.objetivo = el
  viva.enPagina = enPagina
  avisar()
}

/** Deja de estar encima de `el` (si es el suyo). */
export function quitarDe(el: HTMLElement | null) {
  if (!viva || !el || viva.objetivo !== el) return
  viva.objetivo = null
  avisar()
}

/** La página de la sala se va: si se está dentro de la llamada, pasa a la
 *  ventanita; si no (aún cargando, o ya fuera), se cierra. */
export function soltar(llamada: any) {
  if (!viva || viva.llamada !== llamada) return
  if (!enLaLlamada()) return terminar()
  viva.objetivo = null
  viva.enPagina = false
  avisar()
}

export function terminar() {
  const v = viva
  viva = null
  window.clearInterval(presencia)
  presencia = undefined
  if (bucle) window.cancelAnimationFrame(bucle)
  bucle = undefined
  if (v) {
    try {
      v.llamada.destroy()
    } catch {
      /* ya cerrada */
    }
    v.host.remove()
  }
  avisar()
}

/** «Salir de la clase» desde la ventanita. */
export function salir() {
  const v = viva
  if (!v) return
  try {
    const p = v.llamada.leave()
    // Si no llega «left-meeting», se cierra igual.
    Promise.resolve(p).finally(() => window.setTimeout(() => viva === v && terminar(), 1500))
  } catch {
    terminar()
  }
}
