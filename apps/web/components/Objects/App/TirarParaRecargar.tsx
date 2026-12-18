'use client'
import { useEffect, useRef, useState } from 'react'
import { ArrowClockwise } from '@phosphor-icons/react'
import { vibrar } from '@/lib/nawar/app'
import { avanceTirar, UMBRAL_TIRAR } from '@/lib/nawar/tirarRecargar'

/**
 * Tirar hacia abajo para recargar, solo dentro de la app (18/12/2026). Con la
 * página arriba del todo, se tira con el dedo: aparece el círculo con la
 * flecha y, si se suelta pasado el umbral, la página se vuelve a cargar.
 *
 * No sale en la sala ni en la pizarra (ahí se tira para dibujar o mover la
 * llamada), con una ventana abierta, con el menú abierto, ni si lo que hay
 * debajo del dedo es una lista con su propio scroll que no está arriba.
 */
export default function TirarParaRecargar() {
  const [tirado, setTirado] = useState(0)
  const [recargando, setRecargando] = useState(false)
  const inicio = useRef<number | null>(null)
  const avisado = useRef(false)
  const recargandoRef = useRef(false)

  useEffect(() => {
    const puede = (objetivo: EventTarget | null) => {
      if (window.scrollY > 2) return false
      if (document.body.style.position === 'fixed') return false
      if (/\/(sala|pizarra|grabaciones)\b/.test(window.location.pathname)) return false
      if (document.querySelector('[role="dialog"], [aria-modal="true"], .intro-app')) return false
      let el = objetivo as HTMLElement | null
      while (el && el !== document.body && el !== document.documentElement) {
        if (el.isContentEditable || el.tagName === 'CANVAS' || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') return false
        if (el.scrollTop > 0) {
          const st = window.getComputedStyle(el)
          if (/(auto|scroll)/.test(st.overflowY)) return false
        }
        el = el.parentElement
      }
      return true
    }
    const alEmpezar = (e: TouchEvent) => {
      if (e.touches.length !== 1 || recargandoRef.current) return
      inicio.current = puede(e.target) ? e.touches[0].clientY : null
      avisado.current = false
    }
    const alMover = (e: TouchEvent) => {
      if (inicio.current === null) return
      const d = avanceTirar(e.touches[0].clientY - inicio.current)
      if (d <= 0 && window.scrollY > 2) {
        inicio.current = null
        setTirado(0)
        return
      }
      setTirado(d)
      if (d >= UMBRAL_TIRAR && !avisado.current) {
        avisado.current = true
        vibrar()
      } else if (d < UMBRAL_TIRAR) avisado.current = false
    }
    const alSoltar = () => {
      if (inicio.current === null) return
      inicio.current = null
      setTirado((d) => {
        if (d >= UMBRAL_TIRAR) {
          recargandoRef.current = true
          setRecargando(true)
          window.setTimeout(() => window.location.reload(), 280)
          return UMBRAL_TIRAR
        }
        return 0
      })
    }
    document.addEventListener('touchstart', alEmpezar, { passive: true })
    document.addEventListener('touchmove', alMover, { passive: true })
    document.addEventListener('touchend', alSoltar, { passive: true })
    document.addEventListener('touchcancel', alSoltar, { passive: true })
    return () => {
      document.removeEventListener('touchstart', alEmpezar)
      document.removeEventListener('touchmove', alMover)
      document.removeEventListener('touchend', alSoltar)
      document.removeEventListener('touchcancel', alSoltar)
    }
  }, [])

  if (tirado <= 4 && !recargando) return null
  const parte = Math.min(1, tirado / UMBRAL_TIRAR)
  return (
    <div
      aria-hidden
      className="fixed left-1/2 pointer-events-none"
      style={{
        top: `calc(var(--sa-top, 0px) + 3.5rem + ${Math.round(tirado * 0.55)}px)`,
        transform: 'translateX(-50%)',
        zIndex: 'var(--z-nav-menu)',
        transition: tirado === 0 || recargando ? 'top 200ms ease' : undefined,
      }}
    >
      <div
        className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-[#E6EAF3] shadow-[0_6px_20px_rgba(11,16,51,0.14)]"
        style={{ opacity: recargando ? 1 : 0.35 + parte * 0.65 }}
      >
        <ArrowClockwise
          size={20}
          weight="bold"
          className={`${parte >= 1 ? 'text-[#0b2da0]' : 'text-[#8A93A3]'} ${recargando ? 'animate-spin' : ''}`}
          style={recargando ? undefined : { transform: `rotate(${Math.round(parte * 300)}deg)` }}
        />
      </div>
    </div>
  )
}
