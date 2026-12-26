'use client'

/** La tarjeta del reto en el Inicio (23/12/2026, EN PRUEBAS). Solo sale a quien
 *  lo tiene. Un solo botón, según dónde esté: hacerlo o escuchar a su profe. */
import Link from 'next/link'
import { ArrowRight, ChatCircleText, Check, Microphone } from '@phosphor-icons/react'
import { cuantoQueda } from '@/lib/nawar/reto'
import { useMisRetos } from '@services/opdracht/opdracht'

export default function RetoEnInicio() {
  const { data } = useMisRetos()
  if (!data?.ve) return null
  // Lo que le ha dicho el profe va antes que un reto nuevo.
  const contestado = (data.actual?.sin_ver ? data.actual : null) || data.anteriores.find((x) => x.sin_ver)
  const a = data.actual
  if (!contestado && !a) return null
  const profe = contestado ? contestado.corregida_por.split(' ')[0] || 'Tu profe' : ''
  const hecho = !contestado && a?.estado !== 'sin-empezar'
  const destino = `/reto/${(contestado || a)!.semana_id}`

  if (hecho)
    return (
      <Link href={destino} className="group flex items-center gap-4 rounded-2xl border border-[#E4E8F2] bg-white px-5 py-4">
        <Check size={26} weight="bold" className="shrink-0 text-[#16A34A]" />
        <span className="min-w-0 flex-1">
          <span className="block text-[16px] font-semibold text-[#0B1020] group-hover:text-[#0b2da0]">{a!.titulo}</span>
          <span className="block text-[14px] text-[#3D4560]">{a!.estado === 'corregida' ? `Tu reto de esta semana: ${a!.puntos.total} de 12` : 'Entregado. Tu profe te contesta en 2 días laborables.'}</span>
        </span>
        <ArrowRight size={18} className="shrink-0 text-[#0b2da0]" />
      </Link>
    )

  return (
    <Link href={destino} className="group block rounded-2xl border border-[#CBD8F5] bg-[#F5F8FF] px-5 py-5">
      <span className="flex items-start gap-3.5">
        {contestado ? <ChatCircleText size={30} weight="fill" className="shrink-0 text-[#0b2da0]" /> : <Microphone size={30} weight="fill" className="shrink-0 text-[#0b2da0]" />}
        <span className="min-w-0 flex-1">
          <span className="block text-[14px] font-medium text-[#3D4560]">{contestado ? contestado.titulo : `Tu reto de la semana · ${cuantoQueda(data.hoy, a!.hasta)}`}</span>
          <span className="block text-[20px] font-semibold leading-snug text-[#0B1020]" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}>
            {contestado ? `${profe} te ha contestado` : a!.titulo}
          </span>
        </span>
      </span>
      <span className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#0b2da0] px-5 py-3 text-[16px] font-semibold text-white transition-colors group-hover:bg-[#0a2690] sm:inline-flex">
        {contestado ? 'Escuchar' : 'Hacer mi reto'}
      </span>
    </Link>
  )
}
