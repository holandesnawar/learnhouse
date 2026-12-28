'use client'
/** El mes: en grande con lo de cada día, o en pequeño (`mini`) para saltar a una semana. */
import React, { useState } from 'react'
import Link from 'next/link'
import { diaLargo, mesDe, semanasDelMes, type EventoEquipo } from '@/lib/nawar/reuniones'
import type { Reunion } from '@services/reuniones/reuniones'
import { pinta } from './piezas'

const DIAS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']
const punto = (e: EventoEquipo) => (e.tipo === 'clase' ? e.color : e.tipo === 'reunion' ? '#0b2da0' : '#8CA2E6')

export function MesMini({ mes, dias, hoy, dia, semana, onDia }: { mes: string; dias: Record<string, EventoEquipo[]>; hoy: string; dia: string; semana?: string[]; onDia: (d: string) => void }) {
  return (
    <div>
      <div className="grid grid-cols-7">
        {DIAS.map((d) => (
          <span key={d} className="pb-1.5 text-center text-[12px] text-[#3B4262]">
            {d}
          </span>
        ))}
      </div>
      {semanasDelMes(mes).map((s) => (
        <div key={s[0]} className={`grid grid-cols-7 rounded-lg ${semana?.[0] === s[0] ? 'bg-[#EEF2FC]' : ''}`}>
          {s.map((d) => (
            <button key={d} type="button" onClick={() => onDia(d)} aria-label={diaLargo(d)} aria-pressed={dia === d} className="flex flex-col items-center py-0.5">
              <span className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-[13.5px] tabular-nums ${d === hoy ? 'bg-[#0b2da0] font-semibold text-white' : dia === d && !semana ? 'font-semibold text-[#0b2da0] ring-2 ring-inset ring-[#0b2da0]' : mesDe(d) !== mes ? 'text-[#8A91AD]' : 'text-[#0B1033] hover:text-[#0b2da0]'}`}>{Number(d.slice(8))}</span>
              <span className="flex h-1.5 gap-0.5">
                {(dias[d] || []).slice(0, 3).map((e) => (
                  <span key={e.id} className="h-1.5 w-1.5 rounded-full" style={{ background: punto(e) }} />
                ))}
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

export function Evento({ e, onAbrir }: { e: EventoEquipo; onAbrir: (r: Reunion) => void }) {
  const p = pinta(e)
  const comun = {
    title: [e.hora, e.titulo, e.detalle].filter(Boolean).join(' · '),
    className: `line-clamp-2 w-full break-words rounded-md px-2 py-1 text-left text-[12.5px] leading-[1.3] transition-[filter] hover:brightness-95 ${p.className}`,
    style: p.style,
  }
  const dentro = (
    <>
      {e.hora ? <span className="tabular-nums">{e.hora} </span> : null}
      <b className="font-semibold">{e.titulo}</b>
    </>
  )
  return e.href ? (
    <Link href={e.href} prefetch={false} {...comun} onClick={(ev) => ev.stopPropagation()}>
      {dentro}
    </Link>
  ) : (
    <button
      type="button"
      {...comun}
      onClick={(ev) => {
        ev.stopPropagation()
        if (e.reunion) onAbrir(e.reunion)
      }}
    >
      {dentro}
    </button>
  )
}

export default function MesReuniones({ mes, dias, hoy, onAbrir, onDia }: { mes: string; dias: Record<string, EventoEquipo[]>; hoy: string; onAbrir: (r: Reunion) => void; onDia: (d: string) => void }) {
  const [entero, setEntero] = useState('')
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E1E6F1] bg-white">
      <div className="grid grid-cols-7 border-b border-[#E1E6F1]">
        {DIAS.map((d) => (
          <span key={d} className="py-2.5 text-center text-[13px] text-[#3B4262]">
            {d}
          </span>
        ))}
      </div>
      {semanasDelMes(mes).map((s, i) => (
        <div key={s[0]} className={`grid grid-cols-7 ${i ? 'border-t border-[#EEF1F7]' : ''}`}>
          {s.map((d, j) => {
            const ev = dias[d] || []
            const caben = ev.length > 3 && entero !== d ? 2 : ev.length
            return (
              <div key={d} onClick={() => d >= hoy && onDia(d)} className={`group min-h-[112px] min-w-0 px-1.5 pb-2 pt-1.5 ${d >= hoy ? 'cursor-pointer' : ''} ${j ? 'border-l border-[#EEF1F7]' : ''} ${mesDe(d) !== mes ? 'bg-[#FAFBFD]' : ''}`}>
                <span className="flex items-center justify-between">
                  <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-[14px] tabular-nums ${d === hoy ? 'bg-[#0b2da0] font-semibold text-white' : mesDe(d) !== mes ? 'text-[#8A91AD]' : 'text-[#0B1033]'}`}>{Number(d.slice(8))}</span>
                  {d >= hoy ? (
                    <button type="button" onClick={(x) => (x.stopPropagation(), onDia(d))} aria-label={`Nueva reunión el ${diaLargo(d)}`} className="px-1 text-[18px] leading-none text-[#0b2da0] opacity-0 focus-visible:opacity-100 group-hover:opacity-100">
                      +
                    </button>
                  ) : null}
                </span>
                <span className="mt-1 flex flex-col gap-1">
                  {ev.slice(0, caben).map((e) => (
                    <Evento key={e.id} e={e} onAbrir={onAbrir} />
                  ))}
                  {ev.length > caben ? (
                    <button type="button" onClick={(x) => (x.stopPropagation(), setEntero(d))} className="px-2 text-left text-[12.5px] font-semibold text-[#0b2da0]">
                      {ev.length - caben} más
                    </button>
                  ) : null}
                </span>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
