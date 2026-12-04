'use client'
/**
 * La columna de la derecha que acompaña a la página (04/12/2026; usuario: «el
 * scroll separado del inicio no me convence, así no lo hacen los softwares
 * buenos»). Antes tenía su propio scroll: con el ratón encima bajaba ella y
 * fuera, la página. Ahora hay UN solo scroll, el de la página, como en Circle
 * o en X:
 *  - si la columna cabe en la pantalla, se queda pegada arriba;
 *  - si es más alta, baja con la página hasta que se ve su final y ahí se
 *    queda pegada (sticky con `top` negativo), así nunca queda un hueco
 *    blanco al lado de un Inicio largo.
 * Solo en el ordenador (lg); en el móvil va debajo, como siempre.
 */
import React, { useEffect, useRef, useState } from 'react'

const ARRIBA = 80 // la barra de arriba (64) y un poco de aire
const ABAJO = 24

export default function ColumnaPegajosa({ className = '', children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const [top, setTop] = useState(ARRIBA)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const medir = () => {
      const alto = window.innerHeight
      const h = el.offsetHeight
      setTop(h + ARRIBA + ABAJO <= alto ? ARRIBA : alto - h - ABAJO)
    }
    medir()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null
    ro?.observe(el)
    window.addEventListener('resize', medir)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', medir)
    }
  }, [])

  return (
    <aside ref={ref} className={`lg:sticky lg:self-start ${className}`} style={{ top }}>
      {children}
    </aside>
  )
}
