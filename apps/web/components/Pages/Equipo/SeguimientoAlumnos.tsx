'use client'
/**
 * Seguimiento de cada alumno, semana a semana (03/12/2026). Usuario: «una
 * nueva pestaña, Seguimiento, donde salga cada alumno y ponga yo notas internas
 * semana por semana… cómo los veo, qué necesitan y qué les preocupa; esto solo
 * lo debe ver Miguel el monitor para enfocarse en ellos».
 *
 * La misma pieza en dos sitios: Panel → Alumnos → Seguimiento (el
 * administrador escribe) y la sala de profesores → «Alumnos» (el monitor).
 * Desde el 06/12/2026 el monitor añade también SU nota de cada alumno y
 * semana, con su nombre y su fecha; la de la dirección no la toca.
 * El servidor decide quién la ve y quién escribe
 * (apps/api/src/services/equipo/seguimiento_alumnos.py).
 * Aquí queda el editor de una nota; la página es `SeguimientoNuevo`.
 */
import React, { useState } from 'react'
import type { EstadoSeguimiento, NotaSeguimiento } from '@services/equipo/equipo'
import SeguimientoNuevo from './SeguimientoNuevo'

const ESTADOS: { id: EstadoSeguimiento; nombre: string; color: string }[] = [
  { id: 'bien', nombre: 'Va bien', color: '#16A34A' },
  { id: 'regular', nombre: 'Regular', color: '#D4A017' },
  { id: 'atencion', nombre: 'Necesita atención', color: '#C8322B' },
]
export type CamposNota = Pick<NotaSeguimiento, 'estado' | 'como_va' | 'necesita' | 'preocupa'>
export type Soy = { id: number; admin: boolean; monitor: boolean; nombre?: string }
export const esMia = (n: NotaSeguimiento, soy: Soy) => (soy.admin ? !n.tipo : n.tipo === 'monitor' && n.por_id === soy.id)
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic']
export const diaCorto = (iso: string) => {
  const [a, m, d] = (iso || '').slice(0, 10).split('-').map(Number)
  return a && m && d ? `${d} ${MESES[m - 1]}` : ''
}

export function Editor({
  nota,
  onGuardar,
  onCerrar,
}: {
  nota?: NotaSeguimiento
  onGuardar: (d: Pick<NotaSeguimiento, 'estado' | 'como_va' | 'necesita' | 'preocupa'>) => Promise<void>
  onCerrar: () => void
}) {
  const [estado, setEstado] = useState<EstadoSeguimiento>(nota?.estado || '')
  const [comoVa, setComoVa] = useState(nota?.como_va || '')
  const [necesita, setNecesita] = useState(nota?.necesita || '')
  const [preocupa, setPreocupa] = useState(nota?.preocupa || '')
  const [guardando, setGuardando] = useState(false)
  const campo = 'mt-1 w-full rounded-lg border border-[#DDE3EF] px-3 py-2 text-[14px] outline-none focus:border-[#0b2da0]'
  const guardar = async () => {
    setGuardando(true)
    try {
      await onGuardar({ estado, como_va: comoVa, necesita, preocupa })
    } finally {
      setGuardando(false)
    }
  }
  return (
    <div className="mt-3 rounded-xl border border-[#DDE3EF] bg-[#F8FAFE] p-4">
      <div className="flex flex-wrap gap-1.5">
        {ESTADOS.map((e) => (
          <button
            key={e.id}
            type="button"
            onClick={() => setEstado(estado === e.id ? '' : e.id)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold ${
              estado === e.id ? 'border-[#0B1033] bg-white text-[#0B1033]' : 'border-[#DDE3EF] bg-white text-[#5B6382] hover:text-[#0B1033]'
            }`}
          >
            <span className="h-2 w-2 rounded-full" style={{ background: e.color }} />
            {e.nombre}
          </button>
        ))}
      </div>
      <label className="mt-3 block text-[13px] font-semibold text-[#0B1033]">Cómo lo veo</label>
      <textarea value={comoVa} onChange={(e) => setComoVa(e.target.value)} rows={2} maxLength={3000} className={campo} placeholder="Cómo avanza esta semana, con tus palabras" />
      <label className="mt-3 block text-[13px] font-semibold text-[#0B1033]">Qué necesita</label>
      <textarea value={necesita} onChange={(e) => setNecesita(e.target.value)} rows={2} maxLength={3000} className={campo} placeholder="Más conversación, que le escribamos, repasar la lección 3…" />
      <label className="mt-3 block text-[13px] font-semibold text-[#0B1033]">Qué le preocupa</label>
      <textarea value={preocupa} onChange={(e) => setPreocupa(e.target.value)} rows={2} maxLength={3000} className={campo} placeholder="Lo que te ha contado o lo que notas" />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={guardar}
          disabled={guardando}
          className="h-9 rounded-lg bg-[#0b2da0] px-4 text-[13.5px] font-semibold text-white hover:bg-[#0a2690] disabled:opacity-60"
        >
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" onClick={onCerrar} className="h-9 px-3 text-[13.5px] font-semibold text-[#5B6382] hover:text-[#0B1033]">
          Cancelar
        </button>
        <span className="text-[12.5px] text-[#6B7393]">Dejarlo todo vacío borra tu nota de esta semana.</span>
      </div>
    </div>
  )
}

/** La mesa de seguimiento: la misma para la dirección y para el monitor (desde el
 *  30/12/2026; antes, al monitor le salía una lista de notas). */
export default function SeguimientoAlumnos(p: { orgId: number; token: string }) {
  return <SeguimientoNuevo {...p} />
}
