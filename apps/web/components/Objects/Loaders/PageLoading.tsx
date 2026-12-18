'use client'
import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { motion } from 'motion/react'
import { useEsApp } from '@/lib/nawar/app'

/**
 * El circulito de carga entre páginas. En la app (18/12/2026) se probó una
 * pantalla con el logo y un consejo, y el usuario la quitó: entre pestañas
 * dura tan poco que no renta. En la app sale a los 200 ms (si la página llega antes,
 * no se ve nada) y lleva `data-cargando`: la entrada de la app espera a que
 * no quede ninguno.
 */
function PageLoading() {
  const enApp = useEsApp()
  const [ver, setVer] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setVer(true), 200)
    return () => window.clearTimeout(t)
  }, [])
  return (
    <div data-cargando className="fixed inset-0 flex items-center justify-center pointer-events-none">
      {ver || !enApp ? (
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
        <Loader2 className="w-9 h-9 text-gray-400 animate-spin" />
      </motion.div>
      ) : null}
    </div>
  )
}

export default PageLoading
