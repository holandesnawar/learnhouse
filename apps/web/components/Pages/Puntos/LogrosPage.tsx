'use client'
import React from 'react'
import Link from 'next/link'
import Logros from './Logros'
import { usePuntosEstado } from './TusPuntos'

/** Si esta cuenta no ve los puntos (todavía), lo dice en vez de quedarse cargando. */
export default function LogrosPage() {
  const estado = usePuntosEstado()
  if (estado && !estado.ve) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-[17px] font-semibold text-[#0B1033]">Esta página aún no está abierta</p>
        <p className="mt-2 text-[14px] text-[#5B6382]">Muy pronto podrás ver aquí tus logros.</p>
        <Link href="/" className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#0b2da0] px-4 text-[14px] font-semibold text-white">
          Volver al inicio
        </Link>
      </div>
    )
  }
  return <Logros />
}
