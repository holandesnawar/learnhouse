'use client'
import React, { useId } from 'react'

/**
 * La insignia del nivel (02/12/2026). Antes el nivel era un círculo plano con
 * el número («se ve soso»). Ahora es un hexágono con degradado, un borde de
 * luz por dentro y el número en Poppins. El color sube con el nivel: azules de
 * la marca del 1 al 4, violeta en el 5 y 6, y dorado apagado en el 7
 * (Meester). Nada de naranja: ese es solo para estrellas.
 */
const TONOS: Record<number, [string, string]> = {
  1: ['#6FB4FF', '#2B63D9'],
  2: ['#4DA3FF', '#0B2DA0'],
  3: ['#3F7BFF', '#1D0084'],
  4: ['#2F5BE0', '#140062'],
  5: ['#8A6BFF', '#3B1FB0'],
  6: ['#7A55F5', '#2A0F8F'],
  7: ['#EBCB78', '#A9781F'],
}

export function tonosDeNivel(nivel: number): [string, string] {
  return TONOS[Math.min(7, Math.max(1, Math.round(nivel || 1)))]
}

// Hexágono con la punta arriba, en una caja de 100 × 100.
const HEX = '50,4 90,27 90,73 50,96 10,73 10,27'
const HEX_DENTRO = '50,13 82,31.5 82,68.5 50,87 18,68.5 18,31.5'

export default function InsigniaNivel({
  nivel,
  size = 40,
  borde = true,
  className = '',
  title,
}: {
  nivel: number
  size?: number
  /** Borde blanco alrededor (para ponerla encima de una foto). */
  borde?: boolean
  className?: string
  title?: string
}) {
  const id = useId().replace(/:/g, '')
  const [claro, oscuro] = tonosDeNivel(nivel)
  const dorado = nivel >= 7
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      title={title ?? `Nivel ${nivel}`}
    >
      <svg viewBox="0 0 100 100" width={size} height={size} className="absolute inset-0" aria-hidden>
        <defs>
          <linearGradient id={`g${id}`} x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor={claro} />
            <stop offset="100%" stopColor={oscuro} />
          </linearGradient>
          <linearGradient id={`b${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#fff" stopOpacity="0.05" />
          </linearGradient>
        </defs>
        {borde ? <polygon points={HEX} fill="#fff" stroke="#fff" strokeWidth={14} strokeLinejoin="round" /> : null}
        <polygon points={HEX} fill={`url(#g${id})`} stroke={`url(#g${id})`} strokeWidth={6} strokeLinejoin="round" />
        <polygon points={HEX_DENTRO} fill="none" stroke={`url(#b${id})`} strokeWidth={3} strokeLinejoin="round" />
        {/* Brillo arriba a la izquierda */}
        <path d="M50 13 L82 31.5 L82 40 Q50 30 18 44 L18 31.5 Z" fill="#fff" opacity={0.12} />
      </svg>
      <span
        className="relative font-bold leading-none tabular-nums"
        style={{
          fontFamily: 'Poppins, sans-serif',
          fontSize: Math.round(size * 0.44),
          color: dorado ? '#3D2A05' : '#fff',
          textShadow: dorado ? 'none' : '0 1px 1px rgba(10,22,86,0.35)',
          marginTop: Math.round(size * 0.02),
        }}
      >
        {nivel}
      </span>
    </span>
  )
}

/**
 * El mismo hexágono con un icono dentro en lugar del número (03/12/2026,
 * usuario: «esos iconos mejor de puntos y top… sí, el hexágono»). Para los
 * iconos de los puntos y de la clasificación en Logros: así casan con la
 * insignia del nivel. `tono`: un nivel de 1 a 7 (los mismos colores).
 */
export function HexIcono({
  children,
  size = 28,
  tono = 2,
  className = '',
  title,
}: {
  children: React.ReactNode
  size?: number
  tono?: number
  className?: string
  title?: string
}) {
  const id = useId().replace(/:/g, '')
  const [claro, oscuro] = tonosDeNivel(tono)
  const dorado = tono >= 7
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size, color: dorado ? '#3D2A05' : '#fff' }}
      title={title}
      aria-hidden={title ? undefined : true}
    >
      <svg viewBox="0 0 100 100" width={size} height={size} className="absolute inset-0" aria-hidden>
        <defs>
          <linearGradient id={`hg${id}`} x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor={claro} />
            <stop offset="100%" stopColor={oscuro} />
          </linearGradient>
        </defs>
        <polygon points={HEX} fill={`url(#hg${id})`} stroke={`url(#hg${id})`} strokeWidth={6} strokeLinejoin="round" />
        <polygon points={HEX_DENTRO} fill="none" stroke="#fff" strokeOpacity={0.3} strokeWidth={3} strokeLinejoin="round" />
        <path d="M50 13 L82 31.5 L82 40 Q50 30 18 44 L18 31.5 Z" fill="#fff" opacity={0.12} />
      </svg>
      <span className="relative inline-flex">{children}</span>
    </span>
  )
}
