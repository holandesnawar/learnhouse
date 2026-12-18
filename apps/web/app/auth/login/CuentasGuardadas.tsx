'use client'
import { useState } from 'react'
import { ChevronRight, MinusCircle, Plus } from 'lucide-react'
import { CuentaApp, inicial } from '@/lib/nawar/cuentasApp'
import { vibrar } from '@/lib/nawar/app'

/**
 * «Iniciar sesión» con las cuentas de este móvil (18/12/2026, solo en la app),
 * como la de Duolingo: una tarjeta por cuenta con su foto, nombre y correo,
 * «Añadir otra cuenta» y, debajo, «Administrar cuentas» para quitar alguna.
 */
export function Avatar({ c, tam = 52 }: { c: Pick<CuentaApp, 'nombre' | 'email' | 'foto'>; tam?: number }) {
  const [mal, setMal] = useState(false)
  if (c.foto && !mal) {
    return (
      <img
        src={c.foto}
        alt=""
        onError={() => setMal(true)}
        className="rounded-full object-cover shrink-0 bg-[#E8EEFB]"
        style={{ width: tam, height: tam }}
      />
    )
  }
  return (
    <span
      className="rounded-full shrink-0 inline-flex items-center justify-center font-bold text-white"
      style={{ width: tam, height: tam, fontSize: tam * 0.42, background: 'linear-gradient(160deg, #4da3ff 0%, #1663d6 100%)' }}
    >
      {inicial(c)}
    </span>
  )
}

export default function CuentasGuardadas({
  cuentas,
  onElegir,
  onOtra,
  onQuitar,
}: {
  cuentas: CuentaApp[]
  onElegir: (c: CuentaApp) => void
  onOtra: () => void
  onQuitar: (email: string) => void
}) {
  const [editar, setEditar] = useState(false)
  const fila = 'w-full flex items-center gap-4 px-4 py-4 text-left transition-opacity active:opacity-60'
  return (
    <div className="w-full max-w-[420px] flex flex-col items-center">
      <h1
        className="text-center font-bold text-[#0B1033] leading-tight"
        style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif', fontSize: 30, letterSpacing: '-0.02em' }}
      >
        Iniciar sesión
      </h1>
      <p className="text-center text-[15px] text-[#5B6382] mt-2 mb-7">
        {editar ? 'Toca una cuenta para quitarla de este móvil.' : 'Elige tu cuenta para entrar a tu escuela.'}
      </p>

      <div className="w-full rounded-[22px] border-2 border-[#E3E8F3] bg-white overflow-hidden">
        {cuentas.map((c, i) => (
          <button
            key={c.email}
            type="button"
            onClick={() => {
              vibrar()
              if (editar) onQuitar(c.email)
              else onElegir(c)
            }}
            className={`${fila} ${i > 0 ? 'border-t-2 border-[#EEF1F7]' : ''}`}
          >
            {editar ? <MinusCircle size={24} className="text-[#E5484D] shrink-0" /> : null}
            <Avatar c={c} />
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-bold text-[#0B1033] truncate">{c.nombre}</span>
              <span className="block text-[14px] text-[#7A8299] truncate">{c.email}</span>
            </span>
            {editar ? null : <ChevronRight size={22} className="text-[#A3AAC0] shrink-0" />}
          </button>
        ))}
        {editar ? null : (
          <button type="button" onClick={() => { vibrar(); onOtra() }} className={`${fila} border-t-2 border-[#EEF1F7]`}>
            <span className="w-[52px] h-[52px] rounded-full border-2 border-[#D4DAE8] inline-flex items-center justify-center shrink-0">
              <Plus size={24} className="text-[#7A8299]" strokeWidth={2.4} />
            </span>
            <span className="text-[16px] font-bold text-[#5B6382]">Añadir otra cuenta</span>
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => setEditar((v) => !v)}
        className="mt-8 text-[14px] font-bold uppercase tracking-[0.08em] text-[#7A8299] active:opacity-60"
      >
        {editar ? 'Listo' : 'Administrar cuentas'}
      </button>
    </div>
  )
}
