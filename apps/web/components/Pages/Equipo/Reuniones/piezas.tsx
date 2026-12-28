'use client'
/** Piezas del calendario del equipo: las caras y cómo se pinta cada cosa. */
import React from 'react'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import type { EventoEquipo } from '@/lib/nawar/reuniones'
import type { Miembro } from '@services/equipo/equipo'
import type { Reunion } from '@services/reuniones/reuniones'
import { mediaSrc } from '@services/messages/direct'

export const fotoDe = (equipo: Miembro[], id: number) => {
  const a = equipo.find((m) => m.id === id)?.avatar
  return a ? mediaSrc(a) : null
}

/** Las caras de los que van, montadas una sobre otra. */
export function Caras({ r, equipo, size = 24, max = 4 }: { r: Reunion; equipo: Miembro[]; size?: number; max?: number }) {
  const gente = r.personas.slice(0, r.personas.length > max ? max - 1 : max)
  const mas = r.personas.length - gente.length
  if (!gente.length) return null
  return (
    <span className="flex shrink-0 items-center" title={r.personas.map((p) => p.nombre).join(', ')}>
      {gente.map((p, i) => (
        <span key={p.clave} className="rounded-full ring-2 ring-white" style={{ marginLeft: i ? -size * 0.28 : 0 }}>
          <AvatarPersona nombre={p.nombre} src={fotoDe(equipo, p.user_id)} size={size} />
        </span>
      ))}
      {mas ? <span className="ml-1 text-[12.5px] font-semibold text-[#3B4262]">+{mas}</span> : null}
    </span>
  )
}

/** Reunión confirmada: azul. Propuesta: a rayas. Clase: su color, en claro. */
export function pinta(e: EventoEquipo): { className: string; style?: React.CSSProperties } {
  if (e.tipo === 'reunion') return { className: 'bg-[#0b2da0] text-white' }
  if (e.tipo === 'propuesta') return { className: 'border-[1.5px] border-dashed border-[#0b2da0] bg-white text-[#0b2da0]' }
  const color = e.color || '#64748B'
  return { className: 'text-[#0B1033]', style: { background: `color-mix(in srgb, ${color} 13%, white)`, boxShadow: `inset 3px 0 0 ${color}` } }
}
