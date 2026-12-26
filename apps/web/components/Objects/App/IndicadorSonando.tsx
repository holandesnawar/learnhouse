'use client'
/**
 * «Sonando» en la app (20/12/2026, usuario: «el audio de las lecciones, que
 * enseñe que está sonando algo»). Mientras suena cualquier audio de la escuela
 * (lecciones, repaso, «Dilo tú»: `lib/nawar/sonando.ts`), una pastilla de
 * cristal arriba en el centro, como la de «Ahora suena» del iPhone, con las
 * ondas. Al tocarla, se para. Solo en la app; en la web no pinta nada.
 * En el repaso no sale (23/12/2026): allí ya hay dos botones que se encienden.
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePathname } from 'next/navigation'
import { Stop } from '@phosphor-icons/react'
import { useEsApp, vibrar } from '@/lib/nawar/app'
import { useSonando, pararSonido } from '@/lib/nawar/sonando'
import { OndasSonido } from '@components/Objects/Grabar/DiloTu'

export default function IndicadorSonando() {
  const enApp = useEsApp()
  const suena = useSonando()
  const enRepaso = /\/repaso\/?$/.test(usePathname() || '')
  const [ver, setVer] = useState(false)
  useEffect(() => {
    if (!suena) {
      setVer(false)
      return
    }
    // Un sonido de un instante no hace parpadear la pastilla.
    const t = setTimeout(() => setVer(true), 150)
    return () => clearTimeout(t)
  }, [suena])
  if (!enApp || enRepaso || typeof document === 'undefined') return null
  return createPortal(
    <button
      type="button"
      onClick={() => {
        vibrar()
        pararSonido()
      }}
      aria-label="Está sonando. Tocar para parar"
      aria-hidden={!ver}
      tabIndex={ver ? 0 : -1}
      className={`sonando-app md:hidden fixed left-1/2 -translate-x-1/2 h-9 pl-3.5 pr-2 rounded-full capsula-sonando-app inline-flex items-center gap-2.5 text-[13.5px] font-semibold text-[#0b1020] transition-[opacity,transform] duration-200 ${
        ver ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'
      }`}
      style={{ zIndex: 'var(--z-nav)' }}
    >
      <OndasSonido color="#0b2da0" />
      <span>Sonando</span>
      <span className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#0b2da0] text-white">
        <Stop size={11} weight="fill" />
      </span>
    </button>,
    document.body
  )
}
