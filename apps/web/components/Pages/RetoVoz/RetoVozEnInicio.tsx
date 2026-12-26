'use client'
/** El reto de 7 días en el Inicio, SOLO para quien está en pruebas: es un regalo
 *  para captar gente, no algo de los alumnos (26/12/2026). */
import { Microphone, ArrowRight } from '@phosphor-icons/react'
import { useEnPruebas } from '@services/novedades/novedades'

export default function RetoVozEnInicio() {
  if (!useEnPruebas()) return null
  return (
    <a href="/auth/primera-semana" className="group flex items-center gap-4 rounded-2xl border border-[#E4E8F2] bg-white px-5 py-4">
      <Microphone size={28} weight="fill" className="shrink-0 text-[#0b2da0]" />
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold text-[#0B1020] group-hover:text-[#0b2da0]">7 días para hablar holandés</span>
        <span className="block text-[14px] text-[#3D4560]">En pruebas: el reto de enero, tal como lo verá quien se apunte</span>
      </span>
      <ArrowRight size={18} className="shrink-0 text-[#0b2da0]" />
    </a>
  )
}
