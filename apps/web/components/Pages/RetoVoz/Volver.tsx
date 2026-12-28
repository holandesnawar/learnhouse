'use client'
/**
 * Volver al reto sin el enlace personal (28/12/2026): con el correo y las cuatro
 * últimas cifras de su WhatsApp. Los correos de systeme.io traen el correo puesto
 * en su botón (`?correo=…`), pero no pueden llevar el enlace personal.
 */
import React, { useState } from 'react'
import { BOTON, POPPINS, pedir } from './comun'

const CAMPO =
  'w-full rounded-2xl border border-[#D9DFEA] bg-white px-4 py-3.5 text-[16px] text-[#0B1020] outline-none placeholder:text-[#7C8AA8] focus:border-[#0b2da0]'

export default function Volver({ correo, onListo, onNuevo }: { correo: string; onListo: (token: string) => void; onNuevo?: () => void }) {
  const [email, setEmail] = useState(correo.trim().replace(/ /g, '+'))
  const [final, setFinal] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function entrar(e: React.FormEvent) {
    e.preventDefault()
    if (enviando) return
    setEnviando(true)
    setError('')
    try {
      onListo((await pedir<{ token: string }>('/recuperar', { metodo: 'POST', cuerpo: { email, final } })).token)
    } catch (e: any) {
      setError(e?.message || 'Algo no ha ido bien. Prueba otra vez.')
      setEnviando(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[460px] px-5 pb-16 pt-10 sm:pt-16">
      <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#0B1020]" style={POPPINS}>
        Entra en tu reto
      </h1>
      <p className="mt-2.5 text-[16.5px] leading-relaxed text-[#0B1020]">En este móvil o navegador aún no lo has abierto. Escribe las cuatro últimas cifras del WhatsApp con el que te apuntaste.</p>
      <form onSubmit={entrar} className="mt-6 space-y-3">
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Tu correo" aria-label="Tu correo" autoComplete="email" required className={CAMPO} />
        <input value={final} onChange={(e) => setFinal(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="Últimas 4 cifras de tu WhatsApp" aria-label="Últimas 4 cifras de tu WhatsApp" inputMode="numeric" autoComplete="off" required minLength={4} className={CAMPO} />
        {error ? <p className="text-[14.5px] text-[#B91C1C]">{error}</p> : null}
        <button type="submit" disabled={enviando || final.length < 4} className={BOTON}>
          {enviando ? 'Un momento…' : 'Entrar'}
        </button>
      </form>
      {onNuevo ? (
        <button type="button" onClick={onNuevo} className="mt-5 text-[15px] font-semibold text-[#0b2da0]">
          Todavía no me he apuntado
        </button>
      ) : null}
    </div>
  )
}
