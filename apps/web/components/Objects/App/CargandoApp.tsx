'use client'
/**
 * El circulito de carga al cambiar de página dentro de la app (19/12/2026:
 * «cuando cambio de Clases a Formación se queda en blanco, luego parece que
 * carga la clase pero no, y luego ya sale el símbolo de cargando… si cambias
 * de pestaña, que salga el icono en medio cargando, como en todas las apps, y
 * cuando carga, sale»).
 *
 * Al tocar un enlace de la escuela que lleva a otra página, se tapa el
 * contenido (entre la cabecera y las pestañas, que se quedan) con el fondo de
 * la página y un circulito en el centro. Se quita cuando la dirección ya ha
 * cambiado y en la página nueva no queda nada cargando: ni `data-cargando`
 * (las pantallas de carga y los esqueletos) ni un circulito girando a la
 * vista. Así no se ven medias páginas, páginas en blanco ni dos cargas
 * seguidas. Si lo de antes tarda menos de 150 ms, no se enseña nada; como
 * mucho dura 12 s.
 */
import { useEffect, useRef, useState } from 'react'

/*
 * 19/12/2026, noche: «para ir atrás a Mensajes tiene que cargar también…
 * para cualquier pequeña cosa que te muevas ya tiene que cargar». Salía
 * siempre: al volver atrás dentro de la MISMA página (de un chat a la
 * bandeja) y aunque la página nueva ya estuviera entera. Ahora solo sale si,
 * pasados los 150 ms, de verdad falta algo: la dirección aún no ha cambiado
 * o la página nueva sigue cargando. Volver atrás sin cambiar de página
 * (solo la búsqueda o un paso del historial de la propia pantalla) no lo
 * enseña nunca.
 */

const RETRASO = 150
const TOPE = 12000

function destinoDe(e: MouseEvent): string | null {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null
  const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
  if (!a || a.target === '_blank' || a.hasAttribute('download')) return null
  let url: URL
  try {
    url = new URL(a.href, location.href)
  } catch {
    return null
  }
  if (url.origin !== location.origin) return null
  // La misma página (la pestaña en la que ya estás, un ancla): nada.
  if (url.pathname === location.pathname && url.search === location.search) return null
  return url.pathname + url.search
}

function sigueCargando(propio: Element | null): boolean {
  for (const el of Array.from(document.querySelectorAll('[data-cargando]'))) {
    if (propio && propio.contains(el)) continue
    return true
  }
  const alto = window.innerHeight
  // Los huecos grises que laten (`animate-pulse`) también son «aún cargando».
  for (const el of Array.from(document.querySelectorAll('.animate-spin, .animate-pulse'))) {
    if (propio && propio.contains(el)) continue
    if (el.closest('button')) continue
    const r = el.getBoundingClientRect()
    // Un punto que late («en directo», «grabando») no es que algo cargue: con
    // la clase en la esquina, cada página tardaba los 12 s enteros (22/12/2026).
    if (r.width <= 12 && r.height <= 12) continue
    if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < alto) return true
  }
  return false
}

export default function CargandoApp() {
  const [ver, setVer] = useState(false)
  const caja = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let activo = false
    let desde = ''
    let empezo = 0
    let retraso = 0
    let raf = 0
    let quietoDesde = 0
    // La página en la que estábamos, para saber si «atrás» cambia de página.
    let ruta = location.pathname

    const terminar = () => {
      activo = false
      ruta = location.pathname
      window.clearTimeout(retraso)
      cancelAnimationFrame(raf)
      setVer(false)
    }
    const vigilar = () => {
      if (!activo) return
      const cambio = location.pathname + location.search !== desde
      if (Date.now() - empezo > TOPE) return terminar()
      // Sin cambiar de dirección en 2,5 s (la página no se movió), se quita.
      if (!cambio && Date.now() - empezo > 2500) return terminar()
      if (cambio && document.readyState !== 'loading' && !sigueCargando(caja.current)) {
        // 300 ms seguidos sin nada cargando: la página está lista (si se
        // mira antes, a veces aún no ha salido la carga de lo de dentro).
        if (!quietoDesde) quietoDesde = Date.now()
        else if (Date.now() - quietoDesde >= 300) return terminar()
      } else quietoDesde = 0
      raf = requestAnimationFrame(vigilar)
    }
    // A los 150 ms: solo si aún no se ha movido o la página nueva sigue a medias.
    const mostrarSiFalta = () => {
      if (!activo) return
      const cambio = location.pathname + location.search !== desde
      if (!cambio || sigueCargando(caja.current)) setVer(true)
    }
    const alTocar = (e: MouseEvent) => {
      const destino = destinoDe(e)
      if (!destino) return
      activo = true
      desde = location.pathname + location.search
      empezo = Date.now()
      quietoDesde = 0
      window.clearTimeout(retraso)
      retraso = window.setTimeout(mostrarSiFalta, RETRASO)
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(vigilar)
    }
    // También al ir hacia atrás (la flecha, deslizar desde el borde).
    const alVolver = () => {
      // Atrás dentro de la misma página (un chat → la bandeja): nada.
      if (location.pathname === ruta) return
      ruta = location.pathname
      activo = true
      desde = '\u0000'
      empezo = Date.now()
      quietoDesde = 0
      window.clearTimeout(retraso)
      retraso = window.setTimeout(mostrarSiFalta, RETRASO)
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(vigilar)
    }
    document.addEventListener('click', alTocar, true)
    window.addEventListener('popstate', alVolver)
    return () => {
      document.removeEventListener('click', alTocar, true)
      window.removeEventListener('popstate', alVolver)
      window.clearTimeout(retraso)
      cancelAnimationFrame(raf)
    }
  }, [])

  if (!ver) return null
  return (
    <div ref={caja} aria-live="polite" aria-label="Cargando" className="cargando-app">
      <span className="cargando-app-circulo" />
    </div>
  )
}
