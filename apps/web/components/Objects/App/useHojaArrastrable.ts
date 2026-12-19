'use client'
/**
 * Una hoja que sube desde abajo y se cierra deslizándola hacia abajo, como en
 * el iPhone (19/12/2026: «cuando deslizo sin darle a la X hacia abajo… da un
 * salto, se abre entero y luego se cierra entero; no está el efecto de
 * deslizar abajo y que te acompañe»).
 *
 * Por qué así y no con estado de React:
 * - Los oyentes de toque de React son pasivos: no se puede frenar el
 *   desplazamiento de la página mientras se arrastra. Aquí van nativos con
 *   `passive: false`.
 * - La hoja se mueve escribiendo `transform` directamente en el elemento (sin
 *   repintar React en cada movimiento del dedo): sigue al dedo sin tirones.
 * - Al cerrar, la hoja sale DESDE DONDE ESTÁ hasta abajo. La animación de
 *   antes empezaba en 0 y por eso «saltaba» arriba antes de bajar.
 * - Se puede arrastrar desde cualquier sitio de la hoja; desde una lista que
 *   se desplaza, solo si la lista está arriba del todo (si no, la lista se
 *   desplaza, como en las hojas del iPhone).
 */
import { useCallback, useEffect, useRef } from 'react'

const CURVA = 'cubic-bezier(0.2, 0.9, 0.25, 1)'
const ABRIR_MS = 320
const CERRAR_MS = 240

function scrollerDe(desde: EventTarget | null, hasta: HTMLElement): HTMLElement | null {
  let el = desde as HTMLElement | null
  while (el && el !== hasta) {
    if (el.scrollHeight > el.clientHeight + 1) {
      const oy = getComputedStyle(el).overflowY
      if (oy === 'auto' || oy === 'scroll') return el
    }
    el = el.parentElement
  }
  return null
}

/** Devuelve las referencias de la hoja y del fondo y la función `cerrar`. */
export function useHojaArrastrable(onCerrar: () => void) {
  const hoja = useRef<HTMLDivElement | null>(null)
  const fondo = useRef<HTMLDivElement | null>(null)
  const cerrando = useRef(false)
  const alCerrar = useRef(onCerrar)
  alCerrar.current = onCerrar
  const alto = useRef(0)

  const mover = (y: number, ms: number) => {
    const h = hoja.current
    if (!h) return
    h.style.transition = ms ? `transform ${ms}ms ${CURVA}` : 'none'
    h.style.transform = `translate3d(0, ${y}px, 0)`
    const f = fondo.current
    if (f) {
      f.style.transition = ms ? `opacity ${ms}ms ease` : 'none'
      f.style.opacity = String(Math.max(0, 1 - y / (alto.current || 1)))
    }
  }

  const cerrar = useCallback(() => {
    if (cerrando.current) return
    cerrando.current = true
    const h = hoja.current
    const sinMovimiento = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (!h || sinMovimiento) {
      alCerrar.current()
      return
    }
    alto.current = h.offsetHeight || alto.current
    mover(alto.current + 40, CERRAR_MS)
    window.setTimeout(() => alCerrar.current(), CERRAR_MS)
  }, [])

  useEffect(() => {
    const h = hoja.current
    if (!h) return
    // Abrir: de abajo del todo a su sitio.
    const sinMovimiento = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    alto.current = h.offsetHeight || window.innerHeight
    if (!sinMovimiento) {
      mover(alto.current, 0)
      void h.offsetHeight
      requestAnimationFrame(() => mover(0, ABRIR_MS))
    } else {
      mover(0, 0)
    }

    let y0 = 0
    let dy = 0
    let arrastrando = false
    let decidido = false
    let scroller: HTMLElement | null = null
    let ultimos: { y: number; t: number }[] = []

    const empieza = (e: TouchEvent) => {
      if (cerrando.current || e.touches.length !== 1) return
      y0 = e.touches[0].clientY
      dy = 0
      arrastrando = false
      decidido = false
      scroller = scrollerDe(e.target, h)
      alto.current = h.offsetHeight || alto.current
      ultimos = [{ y: y0, t: performance.now() }]
    }
    const sigue = (e: TouchEvent) => {
      if (cerrando.current || e.touches.length !== 1) return
      const y = e.touches[0].clientY
      const d = y - y0
      if (!decidido) {
        if (Math.abs(d) < 6) return
        decidido = true
        // Hacia abajo y con la lista arriba del todo (o fuera de una lista):
        // arrastra la hoja. Si no, deja que la lista se desplace.
        arrastrando = d > 0 && (!scroller || scroller.scrollTop <= 0)
        if (arrastrando) y0 = y
      }
      if (!arrastrando) return
      e.preventDefault()
      dy = Math.max(0, y - y0)
      mover(dy, 0)
      ultimos.push({ y, t: performance.now() })
      if (ultimos.length > 5) ultimos.shift()
    }
    const acaba = () => {
      if (!arrastrando) return
      arrastrando = false
      const a = ultimos[0]
      const b = ultimos[ultimos.length - 1]
      const v = a && b && b.t > a.t ? (b.y - a.y) / (b.t - a.t) : 0 // px por ms
      if (dy > (alto.current || window.innerHeight) * 0.25 || (v > 0.5 && dy > 24)) cerrar()
      else mover(0, 280)
    }

    h.addEventListener('touchstart', empieza, { passive: true })
    h.addEventListener('touchmove', sigue, { passive: false })
    h.addEventListener('touchend', acaba)
    h.addEventListener('touchcancel', acaba)
    return () => {
      h.removeEventListener('touchstart', empieza)
      h.removeEventListener('touchmove', sigue)
      h.removeEventListener('touchend', acaba)
      h.removeEventListener('touchcancel', acaba)
    }
  }, [cerrar])

  return { hoja, fondo, cerrar }
}

/**
 * Lo mismo para las ventanas que ya suben desde abajo en la app (las de
 * LearnHouse, `.lh-modal-content`): deslizarlas hacia abajo las cierra
 * siguiendo al dedo. `cerrar` es lo que hace la ventana al cerrarse (su botón
 * de cerrar); si la ventana no se deja cerrar, vuelve a su sitio. Devuelve la
 * función para soltar los oyentes.
 */
export function arrastrarParaCerrar(el: HTMLElement, cerrar: () => void): () => void {
  let y0 = 0
  let dy = 0
  let arrastrando = false
  let decidido = false
  let scroller: HTMLElement | null = null
  let ultimos: { y: number; t: number }[] = []
  const poner = (y: number, ms: number) => {
    el.style.animation = 'none'
    el.style.transition = ms ? `transform ${ms}ms ${CURVA}` : 'none'
    el.style.transform = `translate3d(0, ${y}px, 0)`
  }
  const empieza = (e: TouchEvent) => {
    if (e.touches.length !== 1) return
    y0 = e.touches[0].clientY
    dy = 0
    arrastrando = false
    decidido = false
    scroller = scrollerDe(e.target, el) || (el.scrollTop > 0 ? el : null)
    ultimos = [{ y: y0, t: performance.now() }]
  }
  const sigue = (e: TouchEvent) => {
    if (e.touches.length !== 1) return
    const y = e.touches[0].clientY
    const d = y - y0
    if (!decidido) {
      if (Math.abs(d) < 6) return
      decidido = true
      arrastrando = d > 0 && (!scroller || scroller.scrollTop <= 0) && el.scrollTop <= 0
      if (arrastrando) y0 = y
    }
    if (!arrastrando) return
    e.preventDefault()
    dy = Math.max(0, y - y0)
    poner(dy, 0)
    ultimos.push({ y, t: performance.now() })
    if (ultimos.length > 5) ultimos.shift()
  }
  const acaba = () => {
    if (!arrastrando) return
    arrastrando = false
    const a = ultimos[0]
    const b = ultimos[ultimos.length - 1]
    const v = a && b && b.t > a.t ? (b.y - a.y) / (b.t - a.t) : 0
    const alto = el.offsetHeight || window.innerHeight
    if (dy > alto * 0.25 || (v > 0.5 && dy > 24)) {
      poner(alto + 40, CERRAR_MS)
      window.setTimeout(() => {
        cerrar()
        // Si la ventana no se ha ido (no se deja cerrar), vuelve a su sitio.
        window.setTimeout(() => {
          if (el.isConnected) poner(0, 280)
        }, 120)
      }, CERRAR_MS)
    } else poner(0, 280)
  }
  el.addEventListener('touchstart', empieza, { passive: true })
  el.addEventListener('touchmove', sigue, { passive: false })
  el.addEventListener('touchend', acaba)
  el.addEventListener('touchcancel', acaba)
  return () => {
    el.removeEventListener('touchstart', empieza)
    el.removeEventListener('touchmove', sigue)
    el.removeEventListener('touchend', acaba)
    el.removeEventListener('touchcancel', acaba)
  }
}
