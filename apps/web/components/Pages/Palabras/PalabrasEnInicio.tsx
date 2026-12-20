'use client'

/** La tarjeta de «Mis palabras» en el Inicio (20/12/2026): cuántas tocan hoy.
 *  Solo sale a quien tiene alguna palabra guardada. */
import Link from 'next/link'
import { ArrowRight, Cards, Check } from '@phosphor-icons/react'
import { usePalabras } from '@services/student/palabras'

export default function PalabrasEnInicio() {
  const { palabras } = usePalabras()
  if (!palabras || palabras.total === 0) return null
  const tocan = palabras.tocan_hoy
  return (
    <Link
      href="/mis-palabras"
      className="group flex items-center gap-4 rounded-2xl border border-[#E4E8F2] bg-white px-5 py-4"
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center ${tocan ? 'text-[#0b2da0]' : 'text-[#16A34A]'}`}>
        {tocan ? <Cards size={28} weight="fill" /> : <Check size={26} weight="bold" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold text-[#0B1020] group-hover:text-[#0b2da0]">
          {tocan
            ? `Tienes ${tocan} ${tocan === 1 ? 'palabra' : 'palabras'} para repasar hoy`
            : 'Tus palabras, al día'}
        </span>
        <span className="block text-[13.5px] text-[#5A6480]">
          {tocan
            ? 'Las que marcaste «No la domino». Dos minutos.'
            : palabras.manana
              ? `Mañana te tocan ${palabras.manana}.`
              : `${palabras.total} guardadas${palabras.aprendidas ? ` · ${palabras.aprendidas} aprendidas` : ''}`}
        </span>
      </span>
      {tocan > 0 && (
        <span className="hidden shrink-0 items-center gap-1.5 rounded-xl bg-[#0b2da0] px-4 py-2.5 text-[14px] font-semibold text-white sm:inline-flex">
          Repasar <ArrowRight size={16} weight="bold" />
        </span>
      )}
      <ArrowRight size={18} className={`shrink-0 text-[#0b2da0] ${tocan ? 'sm:hidden' : ''}`} />
    </Link>
  )
}
