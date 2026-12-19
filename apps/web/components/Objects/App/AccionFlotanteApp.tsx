'use client'
/**
 * El botón que se queda abajo al bajar (19/12/2026, «como Circle»).
 *
 * En la app, cuando el botón principal de una página (p. ej. «Continuar donde
 * lo dejaste» de la formación) se va por arriba al bajar por la lista, sale
 * una pastilla igual encima de las pestañas, como el «Empezar» de Circle. Al
 * volver arriba, se va. Fuera de la app no pinta nada más que el botón de
 * siempre.
 */
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useEsApp, vibrar } from '@/lib/nawar/app'

export default function AccionFlotanteApp({
  href,
  texto,
  icono,
  children,
}: {
  href: string
  texto: string
  icono?: React.ReactNode
  children: React.ReactNode
}) {
  const enApp = useEsApp()
  const ref = useRef<HTMLDivElement>(null)
  const [fuera, setFuera] = useState(false)
  useEffect(() => {
    if (!enApp || !ref.current) return
    const io = new IntersectionObserver(([e]) => setFuera(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(ref.current)
    return () => io.disconnect()
  }, [enApp])
  return (
    <>
      <div ref={ref}>{children}</div>
      {enApp && typeof document !== 'undefined'
        ? createPortal(
            <Link
              href={href}
              onClick={() => vibrar()}
              aria-hidden={!fuera}
              tabIndex={fuera ? 0 : -1}
              className={`accion-flotante-app md:hidden fixed left-1/2 -translate-x-1/2 h-12 px-6 rounded-full bg-[#0b2da0] text-white text-[15.5px] font-semibold inline-flex items-center gap-2 whitespace-nowrap shadow-[0_12px_30px_-8px_rgba(11,45,160,0.6)] transition-[opacity,transform] duration-200 active:scale-[0.96] ${
                fuera ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none'
              }`}
              style={{ zIndex: 'var(--z-nav)' }}
            >
              {icono}
              {texto}
            </Link>,
            document.body,
          )
        : null}
    </>
  )
}
