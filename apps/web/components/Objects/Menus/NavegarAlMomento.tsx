'use client'
/**
 * Escucha los enlaces de toda la escuela (28/12/2026, ver `lib/nawar/navegar.ts`):
 *  - si el enlace solo cambia de pestaña dentro de la misma página del Panel, la
 *    cambia sin ir al servidor;
 *  - si lleva a otra página, la pide en cuanto se pone el ratón encima (o el dedo),
 *    y al soltar ya está de camino.
 * Los enlaces de la barra van con `prefetch={false}`: antes, cada cambio de página
 * volvía a pedir de 20 a 47 páginas por si acaso, y lo de verdad iba a la cola.
 */
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { cambiarVista, esAlMomento } from '@/lib/nawar/navegar'

const enlaceDe = (e: Event) => {
  const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
  if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.origin !== window.location.origin) return null
  return a
}

export default function NavegarAlMomento() {
  const router = useRouter()
  useEffect(() => {
    const pedidas = new Map<string, number>()
    const alTocar = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = enlaceDe(e)
      if (!a || !esAlMomento(a.href, window.location.href)) return
      const { href } = a
      // El Link de Next no navega si el clic ya viene parado; su onClick sí corre.
      e.preventDefault()
      window.setTimeout(() => cambiarVista(href))
    }
    const alAcercarse = (e: Event) => {
      const a = enlaceDe(e)
      if (!a || a.pathname === window.location.pathname || /^\/(api|content|_next)\//.test(a.pathname) || /\.\w+$/.test(a.pathname)) return
      const h = a.pathname + a.search
      const ahora = Date.now()
      if (ahora - (pedidas.get(h) || 0) < 25_000) return
      pedidas.set(h, ahora)
      try {
        router.prefetch(h, { kind: 'full' } as any)
      } catch {}
    }
    // En `window` y al bajar: antes que los de React, que cuelgan del documento.
    window.addEventListener('click', alTocar, true)
    window.addEventListener('pointerover', alAcercarse, { capture: true, passive: true })
    window.addEventListener('touchstart', alAcercarse, { capture: true, passive: true })
    return () => {
      window.removeEventListener('click', alTocar, true)
      window.removeEventListener('pointerover', alAcercarse, true)
      window.removeEventListener('touchstart', alAcercarse, true)
    }
  }, [router])
  return null
}
