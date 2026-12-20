'use client'
/**
 * «Sin conexión» en la app (20/12/2026, usuario: «en el metro, un aviso de que
 * no tienes conexión»). Cuando el móvil se queda sin internet, una franja
 * arriba lo dice; al volver, «Conexión recuperada» un momento y se va. Lo que
 * ya estaba abierto se sigue viendo. Solo en la app.
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { WifiSlash, WifiHigh } from '@phosphor-icons/react'
import { useEsApp, vibrar } from '@/lib/nawar/app'

export default function SinConexion() {
  const enApp = useEsApp()
  const [estado, setEstado] = useState<'bien' | 'sin' | 'vuelve'>('bien')
  useEffect(() => {
    if (!enApp) return
    let t: ReturnType<typeof setTimeout> | undefined
    const caer = () => {
      clearTimeout(t)
      setEstado('sin')
      vibrar()
    }
    const volver = () => {
      setEstado((e) => (e === 'sin' ? 'vuelve' : e))
      clearTimeout(t)
      t = setTimeout(() => setEstado('bien'), 2200)
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) setEstado('sin')
    window.addEventListener('offline', caer)
    window.addEventListener('online', volver)
    return () => {
      clearTimeout(t)
      window.removeEventListener('offline', caer)
      window.removeEventListener('online', volver)
    }
  }, [enApp])
  if (!enApp || estado === 'bien' || typeof document === 'undefined') return null
  const sin = estado === 'sin'
  return createPortal(
    <div
      role="status"
      className={`sonando-app fixed left-1/2 -translate-x-1/2 h-9 px-4 rounded-full inline-flex items-center gap-2 text-[13.5px] font-semibold whitespace-nowrap shadow-[0_2px_10px_rgba(11,16,51,0.14)] ${
        sin ? 'bg-[#0b1020] text-white' : 'bg-[#16A34A] text-white'
      }`}
      style={{ zIndex: 'calc(var(--z-nav) + 1)' as any }}
    >
      {sin ? <WifiSlash size={16} weight="bold" /> : <WifiHigh size={16} weight="bold" />}
      {sin ? 'Sin conexión · lo que ya ves sigue aquí' : 'Conexión recuperada'}
    </div>,
    document.body
  )
}
