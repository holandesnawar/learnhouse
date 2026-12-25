'use client'
import React, { useMemo } from 'react'
import dayjs from 'dayjs'
import Link from 'next/link'
import { useOrg } from '@components/Contexts/OrgContext'
import { getUriWithOrg } from '@services/config/config'
import { CalendarDays, Clock, ArrowRight } from 'lucide-react'
import { CalendarBlank } from '@phosphor-icons/react'
import { leerEventos, useClasesCalendario } from '@/hooks/queries/useClasesCalendario'
import { useMisGrupos } from '@/hooks/queries/useMisGrupos'
import { eventoParaMi } from '@/lib/nawar/eventosGrupo'
import { esVacaciones, rangoCorto, sigue } from '@/lib/nawar/vacaciones'
import { Sun } from 'lucide-react'

interface LhEvent {
  id: string
  title: string
  date: string
  time?: string
  link?: string
  grupos?: number[]
  tipo?: 'vacaciones'
  hasta?: string
  /** Una clase en directo: su página (25/12/2026). */
  clase?: string
}

const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

export default function UpcomingEvents({ orgslug }: { orgslug: string }) {
  const org = useOrg() as any
  const todayStr = dayjs().format('YYYY-MM-DD')
  // Solo los de su grupo (25/10/2026): a los nuevos no se les anuncia la
  // clase semanal de la beta.
  const { data: yo } = useMisGrupos()

  const mios = useMemo(() => leerEventos<LhEvent>(org).filter((e) => eventoParaMi(e, yo)), [org, yo])
  const clases = useClasesCalendario(mios)
  const upcoming = useMemo(() => {
    return [...mios, ...(clases as LhEvent[])]
      .filter((e) => e?.date && sigue(e, todayStr))
      .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
      .slice(0, 4) // los cuatro siguientes: el Inicio no es el calendario
  }, [mios, clases, todayStr])

  const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
  return (
    <div className="rounded-2xl border border-[#E4E8F2] bg-white">
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <h2 className="text-[15px] font-bold text-[#0B1033]">Próximos eventos</h2>
        <Link href={getUriWithOrg(orgslug, '/calendario')} className="text-[12.5px] font-semibold text-[#0b2da0] hover:underline">
          Calendario
        </Link>
      </div>
      {upcoming.length === 0 ? (
        <p className="px-4 pb-4 text-[13.5px] text-[#8A91AD]">No hay eventos próximos por ahora.</p>
      ) : (
        <ul className="pb-2">
          {upcoming.map((ev) => {
            const d = dayjs(ev.date)
            const vac = esVacaciones(ev)
            const dentro = vac ? (
              <>
                <span className="shrink-0 w-11 flex justify-center">
                  <Sun size={20} className="text-[#8A6A2A]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-[#0B1033] leading-snug line-clamp-2">{ev.title || 'Vacaciones'}</span>
                  <span className="block text-[12.5px] text-[#8A91AD]">
                    {rangoCorto(ev)}
                    {ev.date <= todayStr ? ' · ahora' : ''}
                  </span>
                </span>
              </>
            ) : (
              <>
                <span className="shrink-0 w-11 text-center">
                  <span className="block text-[11px] font-bold text-[#0b2da0] uppercase leading-none">{MONTHS_SHORT[d.month()]}</span>
                  <span className="block text-[19px] font-bold text-[#0B1033] leading-tight">{d.date()}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-semibold text-[#0B1033] leading-snug line-clamp-2">{ev.title}</span>
                  <span className="block text-[12.5px] text-[#8A91AD]">
                    {DIAS[d.day()]}
                    {ev.time ? ` · ${ev.time}` : ''}
                  </span>
                </span>
              </>
            )
            const cls = 'flex items-center gap-3 px-4 py-2.5'
            return ev.link ? (
              <li key={ev.id}>
                <a href={ev.link} target="_blank" rel="noopener noreferrer" className={cls}>
                  {dentro}
                </a>
              </li>
            ) : (
              <li key={ev.id}>
                <Link href={getUriWithOrg(orgslug, ev.clase || '/calendario')} className={cls}>
                  {dentro}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
