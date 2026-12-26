'use client'

import React from 'react'
import { ChevronLeft } from 'lucide-react'
import { BRAND } from '@/lib/brand'

/**
 * Las páginas legales de la escuela y de la app (22/12/2026): privacidad,
 * condiciones de uso y cómo borrar la cuenta. Viven en /auth/… porque se ven
 * sin entrar (Apple y Google las piden) y NO llevan a la web, donde se vende
 * la formación: la app solo es para quien ya es alumno.
 */
export default function PaginaLegal({ titulo, fecha, children }: { titulo: string; fecha: string; children: React.ReactNode }) {
  const volver = () => {
    if (window.history.length > 1) window.history.back()
    else window.location.href = '/login'
  }
  return (
    <main className="min-h-dvh bg-white text-[#120a4d]" style={{ fontFamily: 'var(--font-inter), system-ui, sans-serif', paddingTop: 'var(--sa-top, 0px)', paddingBottom: 'var(--sa-bottom, 0px)' }}>
      <div className="mx-auto max-w-[720px] px-5 pb-16 pt-4 sm:px-8 sm:pt-10">
        <img src={BRAND.logo.claro} alt="Holandés Nawar" className="mb-6 h-9 w-auto" />
        <button type="button" onClick={volver} className="-ml-1.5 inline-flex h-10 items-center gap-1 text-[15px] font-semibold text-[#2a10a8]">
          <ChevronLeft size={20} /> Volver
        </button>
        <h1 className="mt-3 text-[28px] font-semibold leading-[1.14] tracking-[-0.035em] sm:text-[40px]" style={{ fontFamily: 'var(--font-inter), system-ui, sans-serif' }}>
          {titulo}
        </h1>
        <p className="mt-2 text-[14px] text-[#4b4a74]">Holandés Nawar · {fecha}</p>
        <div className="legal mt-6 space-y-4 text-[16px] leading-relaxed text-[#120a4d] [&_a]:font-semibold [&_a]:text-[#2a10a8] [&_a]:underline [&_h2]:pt-5 [&_h2]:text-[19px] [&_h2]:font-semibold [&_h2]:text-[#120a4d] [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </div>
      </div>
    </main>
  )
}
