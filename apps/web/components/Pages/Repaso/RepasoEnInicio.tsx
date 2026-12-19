'use client'

/** La tarjeta del repaso diario en el Inicio (20/12/2026). En pruebas: solo
 *  administradores y la lista de pruebas (`useEnPruebas`). */
import Link from 'next/link'
import { ArrowRight, Check, Lightning } from '@phosphor-icons/react'
import { useEnPruebas } from '@services/novedades/novedades'
import { useRepaso } from '@services/student/repaso'

export default function RepasoEnInicio() {
  const enPruebas = useEnPruebas()
  const { repaso } = useRepaso()
  if (!enPruebas || !repaso) return null
  const hecho = repaso.hecho_hoy
  return (
    <Link
      href="/repaso"
      className="group flex items-center gap-4 rounded-2xl border border-[#E4E8F2] bg-white px-5 py-4"
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 ${hecho ? 'border-[#16A34A] text-[#16A34A]' : 'border-[#0b2da0] text-[#0b2da0]'}`}>
        {hecho ? <Check size={22} weight="bold" /> : <Lightning size={22} weight="fill" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold text-[#0B1020] group-hover:text-[#0b2da0]">
          {hecho ? 'Repaso de hoy hecho' : 'Tu repaso de hoy · 5 min'}
        </span>
        <span className="block text-[13.5px] text-[#5A6480]">
          {hecho
            ? repaso.racha > 1
              ? `${repaso.racha} días seguidos. Mañana, otro.`
              : 'Mañana te esperan otras preguntas.'
            : repaso.racha > 0
              ? `Llevas ${repaso.racha} ${repaso.racha === 1 ? 'día' : 'días'} seguidos: no lo cortes`
              : 'Palabras, lo que fallaste y dos frases en voz alta'}
        </span>
      </span>
      {!hecho && (
        <span className="hidden shrink-0 items-center gap-1.5 rounded-xl bg-[#0b2da0] px-4 py-2.5 text-[14px] font-semibold text-white sm:inline-flex">
          Empezar <ArrowRight size={16} weight="bold" />
        </span>
      )}
      {!hecho && <ArrowRight size={18} className="shrink-0 text-[#0b2da0] sm:hidden" />}
    </Link>
  )
}
