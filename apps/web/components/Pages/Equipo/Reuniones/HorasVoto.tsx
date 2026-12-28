'use client'
/**
 * Decir qué horas te van: «Sí», «Si hace falta» o «No» a cada una. La misma
 * pieza en Reuniones y en el enlace del correo (`/auth/reunion`).
 */
import React, { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { diaLargo, horaDe, horaFin } from '@/lib/nawar/reuniones'
import type { Voto, Votos } from '@services/reuniones/reuniones'

const OPCIONES: { id: Voto; nombre: string; puesto: string }[] = [
  { id: 'si', nombre: 'Sí', puesto: 'bg-[#16A34A] text-white' },
  { id: 'quizas', nombre: 'Si hace falta', puesto: 'bg-[#8A6A2A] text-white' },
  { id: 'no', nombre: 'No', puesto: 'bg-[#5B6382] text-white' },
]

export default function HorasVoto({
  opciones,
  duracion,
  votos,
  contestado,
  onMandar,
}: {
  opciones: { id: string; inicio: string; si?: number }[]
  duracion: number
  votos: Votos
  contestado: boolean
  onMandar: (v: Votos) => Promise<void>
}) {
  const [mios, setMios] = useState<Votos>(votos)
  const [mandando, setMandando] = useState(false)
  const faltan = opciones.filter((o) => !mios[o.id]).length
  const igual = opciones.every((o) => mios[o.id] === votos[o.id])
  return (
    <div>
      <ul className="divide-y divide-[#EEF1F7] rounded-xl border border-[#E4E8F2] bg-white">
        {opciones.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-4 py-3.5">
            <span className="min-w-[170px] flex-1">
              <span className="block text-[15px] font-semibold leading-snug text-[#0B1033] first-letter:uppercase">{diaLargo(o.inicio)}</span>
              <span className="block text-[13.5px] text-[#3B4262]">
                {horaDe(o.inicio)} a {horaFin(o.inicio, duracion)}
                {o.si ? ` · ya ${o.si === 1 ? 'le' : 'les'} va a ${o.si}` : ''}
              </span>
            </span>
            <span className="flex gap-1.5" role="radiogroup" aria-label={diaLargo(o.inicio)}>
              {OPCIONES.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={mios[o.id] === v.id}
                  onClick={() => setMios({ ...mios, [o.id]: v.id })}
                  className={`h-9 rounded-lg px-3 text-[13.5px] font-semibold transition-colors ${mios[o.id] === v.id ? v.puesto : 'border border-[#DDE3EF] text-[#3B4262] hover:border-[#0b2da0] hover:text-[#0b2da0]'}`}
                >
                  {v.nombre}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <button
          type="button"
          disabled={mandando || faltan > 0 || (contestado && igual)}
          onClick={async () => {
            setMandando(true)
            await onMandar(mios).finally(() => setMandando(false))
          }}
          className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0b2da0] px-5 text-[14.5px] font-semibold text-white transition-opacity disabled:opacity-45"
        >
          {mandando ? <Loader2 size={15} className="animate-spin" /> : null}
          {contestado ? 'Cambiar mi respuesta' : 'Mandar mi respuesta'}
        </button>
        {faltan && Object.keys(mios).length ? <span className="text-[13px] text-[#3B4262]">{faltan === 1 ? 'Te falta una hora' : `Te faltan ${faltan} horas`}</span> : null}
      </div>
    </div>
  )
}
