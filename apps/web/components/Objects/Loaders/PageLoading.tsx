'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useEsApp } from '@/lib/nawar/app'
import { CONSEJOS, consejo, textoCargando } from '@/lib/nawar/cargandoApp'
import LogoVivo from '@components/Objects/App/LogoVivo'

/** Dentro de la app (18/12/2026): el logo con vida, qué se carga y un consejo
 *  de neerlandés, como la pantalla de carga de Duolingo. Sale a los 250 ms:
 *  si la página llega antes, no se ve nada. */
function CargandoApp() {
  const ruta = usePathname() || ''
  const [ver, setVer] = useState(false)
  const [i, setI] = useState(-1)
  useEffect(() => {
    let antes = -1
    try {
      antes = Number(sessionStorage.getItem('nawar.app.consejo') ?? -1)
    } catch {}
    const n = consejo(antes, Math.random())
    setI(n)
    try {
      sessionStorage.setItem('nawar.app.consejo', String(n))
    } catch {}
    const t = window.setTimeout(() => setVer(true), 250)
    return () => window.clearTimeout(t)
  }, [])
  if (!ver) return null
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center px-8 pointer-events-none fundido-app">
      <LogoVivo ancho={150} />
      <p className="mt-8 text-[13px] font-bold uppercase tracking-[0.1em] text-[#7A8299]">{textoCargando(ruta)}</p>
      {i >= 0 ? <p className="mt-3 max-w-[300px] text-center text-[16px] leading-relaxed text-[#2B3150]">{CONSEJOS[i]}</p> : null}
    </div>
  )
}

function PageLoading() {
  const enApp = useEsApp()
  if (enApp) return <CargandoApp />
  return (
    <div className="fixed inset-0 flex items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{
          opacity: [0, 0.5, 1],
          scale: 1,
          transition: {
            duration: 0.8,
            scale: { type: 'spring', stiffness: 50, damping: 15, delay: 0.2 },
            opacity: { duration: 0.6, times: [0, 0.6, 1] },
          },
        }}
        exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.4, ease: 'easeOut' } }}
      >
        <Loader2 className="w-10 h-10 text-gray-400 animate-spin" />
      </motion.div>
    </div>
  )
}

export default PageLoading
