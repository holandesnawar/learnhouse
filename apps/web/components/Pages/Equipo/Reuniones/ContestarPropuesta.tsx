'use client'
/**
 * Contestar a una propuesta de reunión (28/12/2026). Con una sola hora, «Acepto»,
 * «No puedo» o «Propongo otra hora»; con varias, cada una con su voto y también
 * otra hora. La misma pieza en Reuniones y en el enlace del correo.
 */
import React, { useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { ahoraNL, cuandoEs } from '@/lib/nawar/reuniones'
import type { Votos } from '@services/reuniones/reuniones'
import HorasVoto from './HorasVoto'

export type RespuestaPropuesta = { votos?: Votos; propone?: string }
const BASE = 'inline-flex h-11 items-center justify-center gap-2 rounded-lg px-5 text-[14.5px] font-semibold transition-colors disabled:opacity-50'
const LLENO = `${BASE} bg-[#0b2da0] text-white`
const BORDE = `${BASE} border border-[#DDE3EF] text-[#0B1033] hover:border-[#0b2da0] hover:text-[#0b2da0]`
const CAMPO = 'h-11 rounded-lg border border-[#DDE3EF] bg-white px-3 text-[16px] text-[#0B1033] outline-none focus:border-[#0b2da0]'

export default function ContestarPropuesta({
  opciones,
  duracion,
  votos,
  propone = '',
  contestado,
  abrir = '',
  onMandar,
}: {
  opciones: { id: string; inicio: string; si?: number }[]
  duracion: number
  votos: Votos
  propone?: string
  contestado: boolean
  /** Lo que se pulsó en el correo: «otra» abre ya el día y la hora. */
  abrir?: string
  onMandar: (r: RespuestaPropuesta) => Promise<void>
}) {
  const una = opciones.length === 1 ? opciones[0] : null
  const [otra, setOtra] = useState(abrir === 'otra' && !contestado)
  const [fecha, setFecha] = useState((propone || opciones[0]?.inicio || '').slice(0, 10))
  const [hora, setHora] = useState((propone || opciones[0]?.inicio || '').slice(11, 16))
  const [mandando, setMandando] = useState('')
  async function mandar(que: string, r: RespuestaPropuesta) {
    setMandando(que)
    await onMandar(r).finally(() => setMandando(''))
    setOtra(false)
  }
  const mio = una ? votos[una.id] : undefined
  const nueva = fecha && hora ? `${fecha}T${hora}` : ''

  return (
    <div>
      {una ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!!mandando || mio === 'si'} aria-pressed={mio === 'si'} onClick={() => mandar('si', { votos: { [una.id]: 'si' } })} className={contestado && mio !== 'si' ? BORDE : `${LLENO} disabled:opacity-100`}>
            {mandando === 'si' ? <Loader2 size={16} className="animate-spin" /> : mio === 'si' ? <Check size={16} strokeWidth={3} /> : null}
            {mio === 'si' ? 'Has aceptado' : 'Acepto'}
          </button>
          <button type="button" disabled={!!mandando} aria-pressed={mio === 'no' && !propone} onClick={() => mandar('no', { votos: { [una.id]: 'no' } })} className={mio === 'no' && !propone ? LLENO : BORDE}>
            {mandando === 'no' ? <Loader2 size={16} className="animate-spin" /> : null}
            {mio === 'no' && !propone ? 'Has dicho que no puedes' : 'No puedo'}
          </button>
          <button type="button" disabled={!!mandando} aria-expanded={otra} onClick={() => setOtra(!otra)} className={BORDE}>
            Propongo otra hora
          </button>
        </div>
      ) : (
        <>
          <HorasVoto opciones={opciones} duracion={duracion} votos={votos} contestado={contestado && !propone} onMandar={(v) => mandar('votos', { votos: v })} />
          <button type="button" aria-expanded={otra} onClick={() => setOtra(!otra)} className="mt-3 text-[14.5px] font-semibold text-[#0b2da0]">
            Ninguna me va: propongo otra hora
          </button>
        </>
      )}
      {propone && !otra ? <p className="mt-3 text-[14.5px] text-[#0B1033]">Has propuesto el {cuandoEs(propone, duracion)}.</p> : null}
      {otra ? (
        <form
          className="mt-3 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (nueva) mandar('otra', { propone: nueva })
          }}
        >
          <input type="date" required aria-label="Día" min={ahoraNL().slice(0, 10)} value={fecha} onChange={(e) => setFecha(e.target.value)} className={`${CAMPO} min-w-[160px] flex-1`} />
          <input type="time" required aria-label="Hora" step={300} value={hora} onChange={(e) => setHora(e.target.value)} className={`${CAMPO} w-[120px]`} />
          <button type="submit" disabled={!!mandando || !nueva || opciones.some((o) => o.inicio === nueva)} className={LLENO}>
            {mandando === 'otra' ? <Loader2 size={16} className="animate-spin" /> : null} Proponerla
          </button>
        </form>
      ) : null}
    </div>
  )
}
