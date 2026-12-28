'use client'
/**
 * La semana con sus horas (28/12/2026): cada cosa en su sitio y con su alto, la
 * raya roja de la hora que es y, al pasar por un hueco, la hora en la que se
 * propondría la reunión. Solo ordenador; en el móvil, la lista del día.
 */
import React, { useState } from 'react'
import Link from 'next/link'
import { aMinutos, deMinutos, diaLargo, franjaHoras, repartir, type Colocado, type EventoEquipo } from '@/lib/nawar/reuniones'
import type { Miembro } from '@services/equipo/equipo'
import type { Reunion } from '@services/reuniones/reuniones'
import { Caras, pinta } from './piezas'

const HORA = 58
const DIAS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']

function Bloque({ x, desde, equipo, pasado, onAbrir }: { x: Colocado; desde: number; equipo: Miembro[]; pasado: boolean; onAbrir: (r: Reunion) => void }) {
  const { e } = x
  const alto = ((x.hasta - x.desde) / 60) * HORA - 2
  const p = pinta(e)
  // Con poco alto, el nombre entero antes que la hora (ya la dice el sitio).
  const conHora = alto >= 50
  const lineas = Math.max(1, Math.floor((alto - (conHora ? 24 : 8)) / 15.7))
  const comun = {
    title: [e.hora, e.titulo, e.detalle].filter(Boolean).join(' · '),
    onClick: (ev: React.MouseEvent) => {
      ev.stopPropagation()
      if (e.reunion) onAbrir(e.reunion)
    },
    onMouseMove: (ev: React.MouseEvent) => ev.stopPropagation(),
    className: `absolute flex flex-col items-stretch overflow-hidden rounded-lg px-1.5 text-left text-[12.5px] leading-[1.25] transition-[filter] hover:brightness-95 ${alto < 40 ? 'justify-center py-0' : 'justify-start py-1'} ${pasado ? 'opacity-60' : ''} ${p.className}`,
    style: { ...p.style, top: ((x.desde - desde) / 60) * HORA + 1, height: alto, left: `calc(${(x.col / x.cols) * 100}% + 2px)`, width: `calc(${100 / x.cols}% - 4px)` } as React.CSSProperties,
  }
  const dentro =
    alto < 40 ? (
      <span className="truncate">
        <b className="font-semibold">{e.titulo}</b>
      </span>
    ) : (
      <>
        <span className="font-semibold break-words hyphens-auto" style={{ display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: Math.min(3, lineas), overflow: 'hidden' }}>
          {e.titulo}
        </span>
        {conHora ? (
          <span className="truncate tabular-nums">
            {e.hora} a {deMinutos(Math.min(1439, aMinutos(e.hora) + (e.duracion || 60)))}
          </span>
        ) : null}
        {e.detalle && alto > 80 ? <span className="truncate">{e.detalle}</span> : null}
        {e.reunion && alto > 86 ? (
          <span className="mt-auto pt-1">
            <Caras r={e.reunion} equipo={equipo} size={20} max={3} />
          </span>
        ) : null}
      </>
    )
  return e.href ? (
    <Link href={e.href} prefetch={false} {...comun}>
      {dentro}
    </Link>
  ) : (
    <button type="button" {...comun}>
      {dentro}
    </button>
  )
}

export default function SemanaHoras({
  semana,
  dias,
  ahora,
  equipo,
  onAbrir,
  onHueco,
}: {
  semana: string[]
  dias: Record<string, EventoEquipo[]>
  ahora: string
  equipo: Miembro[]
  onAbrir: (r: Reunion) => void
  onHueco: (dia: string, hora: string) => void
}) {
  const [hueco, setHueco] = useState<{ d: string; m: number } | null>(null)
  const hoy = ahora.slice(0, 10)
  const minuto = aMinutos(ahora.slice(11, 16))
  const [h0, h1] = franjaHoras(semana.flatMap((d) => dias[d] || []))
  const horas = Array.from({ length: h1 - h0 }, (_, i) => h0 + i)
  const sinHora = semana.some((d) => (dias[d] || []).some((e) => !e.hora))
  const COLS = { gridTemplateColumns: '52px repeat(7, minmax(0, 1fr))' }
  const enHueco = (d: string, ev: React.MouseEvent) => {
    const y = ev.clientY - ev.currentTarget.getBoundingClientRect().top
    const m = h0 * 60 + Math.floor((y / HORA) * 2) * 30
    return m >= h0 * 60 && m < h1 * 60 && (d > hoy || (d === hoy && m > minuto)) ? { d, m } : null
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E1E6F1] bg-white">
      <div className="grid border-b border-[#E1E6F1]" style={COLS}>
        <span />
        {semana.map((d, i) => (
          <span key={d} className="flex h-[52px] items-center justify-center gap-1.5 text-[13px] text-[#3B4262]" aria-label={diaLargo(d)}>
            {DIAS[i]}
            <b className={`text-[17px] font-semibold tabular-nums ${d === hoy ? 'inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#0b2da0] text-white' : 'text-[#0B1033]'}`}>{Number(d.slice(8))}</b>
          </span>
        ))}
      </div>
      {sinHora ? (
        <div className="grid border-b border-[#E1E6F1]" style={COLS}>
          <span className="py-2 pr-2 text-right text-[11.5px] text-[#3B4262]">sin hora</span>
          {semana.map((d) => (
            <span key={d} className="min-w-0 space-y-1 border-l border-[#EEF1F7] p-1">
              {(dias[d] || [])
                .filter((e) => !e.hora)
                .map((e) => (
                  <Link key={e.id} href={e.href || '#'} prefetch={false} title={e.titulo} className={`block truncate rounded-md px-2 py-1 text-[12.5px] font-semibold ${pinta(e).className}`} style={pinta(e).style}>
                    {e.titulo}
                  </Link>
                ))}
            </span>
          ))}
        </div>
      ) : null}
      <div className="relative grid" style={{ ...COLS, height: horas.length * HORA }} onMouseLeave={() => setHueco(null)}>
        <div className="relative" onMouseMove={() => setHueco(null)}>
          {horas.slice(1).map((h, i) => (
            <span key={h} className="absolute right-2 -translate-y-1/2 text-[12px] tabular-nums text-[#3B4262]" style={{ top: (i + 1) * HORA }}>
              {deMinutos(h * 60)}
            </span>
          ))}
        </div>
        {semana.map((d) => (
          <div
            key={d}
            className={`relative border-l border-[#EEF1F7] ${d >= hoy ? 'cursor-pointer' : ''}`}
            style={{ backgroundImage: `linear-gradient(to bottom, #EEF1F7 1px, transparent 1px)`, backgroundSize: `100% ${HORA}px`, backgroundColor: d < hoy ? '#FAFBFD' : undefined }}
            onMouseMove={(ev) => {
              const x = enHueco(d, ev)
              if (x?.d !== hueco?.d || x?.m !== hueco?.m) setHueco(x)
            }}
            onClick={(ev) => {
              const x = enHueco(d, ev)
              if (x) onHueco(d, deMinutos(x.m))
            }}
          >
            {hueco?.d === d ? (
              <span className="pointer-events-none absolute inset-x-0.5 flex items-center rounded-lg border border-[#0b2da0] px-2 text-[12.5px] font-semibold tabular-nums text-[#0b2da0]" style={{ top: ((hueco.m - h0 * 60) / 60) * HORA + 1, height: HORA / 2 - 2 }}>
                + {deMinutos(hueco.m)}
              </span>
            ) : null}
            {repartir(dias[d] || []).map((x) => (
              <Bloque key={x.e.id} x={x} desde={h0 * 60} equipo={equipo} pasado={d < hoy || (d === hoy && x.hasta <= minuto)} onAbrir={onAbrir} />
            ))}
            {d === hoy && minuto >= h0 * 60 && minuto < h1 * 60 ? (
              <span className="pointer-events-none absolute inset-x-0 z-10 h-[2px] bg-[#D6453D]" style={{ top: ((minuto - h0 * 60) / 60) * HORA }}>
                <span className="absolute -left-[4px] -top-[3px] h-2 w-2 rounded-full bg-[#D6453D]" />
              </span>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  )
}
