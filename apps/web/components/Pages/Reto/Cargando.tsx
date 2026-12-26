'use client'
import { Loader2 } from 'lucide-react'

/** El circulito de siempre (la app lo espera por `data-cargando`). */
export default function Cargando() {
  return (
    <div className="flex justify-center py-24" data-cargando>
      <Loader2 size={24} className="animate-spin text-[#8A93A3]" />
    </div>
  )
}
