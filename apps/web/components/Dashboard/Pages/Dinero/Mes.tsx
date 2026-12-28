'use client'
/** El mes que se mira en Dinero: ‹ diciembre de 2026 ›. */
import React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { mesDe, moverMes, nombreMes } from '@/lib/nawar/meses'

export default function Mes({ mes, onMes, desde = '' }: { mes: string; onMes: (m: string) => void; desde?: string }) {
  const hoy = mesDe(new Date())
  const boton = 'w-9 h-9 flex items-center justify-center text-[#4B5565] hover:text-[#0B1020] disabled:opacity-30 transition-colors'
  return (
    <div className="inline-flex items-center rounded-lg border border-[#E6E8EE] bg-white">
      <button type="button" onClick={() => onMes(moverMes(mes, -1))} disabled={!!desde && mes <= desde} aria-label="Mes anterior" className={boton}>
        <ChevronLeft size={17} />
      </button>
      <span className="min-w-[150px] text-center text-[14px] font-semibold text-[#0B1020] first-letter:uppercase" aria-live="polite">
        {nombreMes(mes)}
      </span>
      <button type="button" onClick={() => onMes(moverMes(mes, 1))} disabled={mes >= hoy} aria-label="Mes siguiente" className={boton}>
        <ChevronRight size={17} />
      </button>
    </div>
  )
}
