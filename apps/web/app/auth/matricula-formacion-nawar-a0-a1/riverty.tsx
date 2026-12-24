'use client'

/**
 * Pagar con Riverty (24/12/2026): entra hoy y paga después. El enlace que crea
 * el equipo (`/payments/reserva/{token}`) trae aquí; Mollie exige la dirección
 * para Riverty, así que se pide antes de ir a su página. Todo lo demás está en
 * apps/api/src/services/payments/riverty.py.
 */

import React from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { AlertTriangle, ArrowRight, Loader2, ShieldCheck } from 'lucide-react'
import { getAPIUrl } from '@services/config/config'
import { FondoPago, GUARANTEE_DAYS, LOGO_URL } from './checkout'

const PAISES = [
  { id: 'NL', nombre: 'Países Bajos', cp: '1234 AB' },
  { id: 'BE', nombre: 'Bélgica', cp: '1000' },
  { id: 'DE', nombre: 'Alemania', cp: '10115' },
  { id: 'AT', nombre: 'Austria', cp: '1010' },
]
const INPUT =
  'w-full bg-[#F0F5FF] rounded-xl px-4 py-3 text-[16px] text-[#1D0084] placeholder:text-[#1D0084]/45 border border-transparent outline-none focus:bg-white focus:border-[#4da3ff] focus:ring-[3px] focus:ring-[#4da3ff]/22 transition-colors'

const FALLO: Record<string, string> = {
  fallido: 'Riverty no ha aprobado el pago. Lo decide Riverty, no la escuela. Revisa que tu nombre y tu dirección estén como en tu documento, o paga con tarjeta, iDEAL o Klarna aquí abajo.',
  cancelado: 'El pago con Riverty no se ha terminado y no se te ha cobrado nada. Puedes volver a intentarlo o pagar con tarjeta, iDEAL o Klarna aquí abajo.',
}

function Campo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="block text-[13px] font-semibold text-[#0a1656] tracking-[0.01em] mb-1.5">{titulo}</span>
      {children}
    </label>
  )
}

function Formulario() {
  const sp = useSearchParams()
  const token = sp.get('riverty') || ''
  const otro = sp.get('otro') || ''
  const email = sp.get('em') || ''
  const importe = new Intl.NumberFormat('es-ES', { style: 'currency', currency: (sp.get('cur') || 'eur').toUpperCase(), minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(
    (Number(sp.get('amt')) || 0) / 100
  )
  const [d, setD] = React.useState({ nombre: sp.get('no') || '', apellidos: sp.get('ap') || '', calle: '', cp: '', ciudad: '', pais: 'NL' })
  const [yendo, setYendo] = React.useState(false)
  const [error, setError] = React.useState(FALLO[sp.get('fallo') || ''] || '')
  const pon = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setD({ ...d, [k]: e.target.value })
  const otraForma = `${getAPIUrl()}payments/reserva/${encodeURIComponent(otro)}`

  async function seguir(e: React.FormEvent) {
    e.preventDefault()
    if (yendo) return
    setYendo(true)
    setError('')
    try {
      const r = await fetch(`${getAPIUrl()}payments/riverty/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(d),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.url) throw new Error(typeof j.detail === 'string' ? j.detail : 'No se ha podido abrir Riverty. Prueba otra vez en un momento.')
      window.location.href = j.url
    } catch (err: any) {
      setError(err?.message === 'Failed to fetch' ? 'No hay conexión. Prueba otra vez.' : err?.message || 'No se ha podido abrir Riverty.')
      setYendo(false)
    }
  }

  return (
    <div className="w-full max-w-md mx-auto min-w-0">
      <Link href="https://www.holandesnawar.com/" className="inline-flex items-center mb-5 sm:mb-6" aria-label="Volver a Holandés Nawar">
        <img src={LOGO_URL} alt="Holandés Nawar" className="h-10 sm:h-11 w-auto" />
      </Link>
      <form onSubmit={seguir} className="bg-white rounded-2xl p-4 sm:p-7 shadow-xl space-y-4">
        <div>
          <p className="text-[13.5px] font-semibold text-[#0a1656]">Formación Nawar A0-A1 · {importe}</p>
          <h1 className="text-[24px] sm:text-[28px] font-bold text-[#1D0084] leading-tight mt-1" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}>
            Entra hoy y paga después con Riverty
          </h1>
          <p className="text-[14.5px] text-[#0a1656] leading-relaxed mt-2">
            Tienes 30 días para pagar, en un solo pago y sin coste extra. Escribe tu nombre y tu dirección como en tu documento: con eso Riverty decide al momento si lo aprueba.
          </p>
        </div>

        {error ? (
          <div role="alert" className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-[14px] leading-relaxed">
            <AlertTriangle size={16} className="shrink-0 mt-1" /> {error}
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-3">
          <Campo titulo="Nombre">
            <input required value={d.nombre} onChange={pon('nombre')} autoComplete="given-name" className={INPUT} />
          </Campo>
          <Campo titulo="Apellidos">
            <input required value={d.apellidos} onChange={pon('apellidos')} autoComplete="family-name" className={INPUT} />
          </Campo>
        </div>
        <Campo titulo="País donde vives">
          <select value={d.pais} onChange={pon('pais')} autoComplete="country" className={INPUT}>
            {PAISES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo titulo="Calle y número">
          <input required value={d.calle} onChange={pon('calle')} autoComplete="street-address" placeholder="Voorstraat 12" className={INPUT} />
        </Campo>
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3">
          <Campo titulo="Código postal">
            <input required value={d.cp} onChange={pon('cp')} autoComplete="postal-code" placeholder={PAISES.find((p) => p.id === d.pais)?.cp} className={INPUT} />
          </Campo>
          <Campo titulo="Ciudad">
            <input required value={d.ciudad} onChange={pon('ciudad')} autoComplete="address-level2" className={INPUT} />
          </Campo>
        </div>
        <p className="text-[13.5px] text-[#0a1656] leading-relaxed break-words">
          El acceso a la escuela y la factura te llegan a <strong className="text-[#1D0084]">{email}</strong>.
        </p>

        <button
          type="submit"
          disabled={!token || yendo}
          className="w-full bg-[#4da3ff] hover:bg-[#5eb4ff] disabled:opacity-60 text-[#0a1656] font-bold py-3.5 rounded-xl text-[15px] inline-flex items-center justify-center gap-2.5 transition-colors"
        >
          {yendo ? <Loader2 size={16} className="animate-spin" /> : null}
          Seguir con Riverty
          {yendo ? null : <ArrowRight size={15} strokeWidth={2.5} />}
        </button>
        {otro ? (
          <p className="text-center">
            <a href={otraForma} className="text-[14px] font-semibold text-[#025dc7] underline underline-offset-4">
              Prefiero pagar con tarjeta, iDEAL o Klarna
            </a>
          </p>
        ) : null}
        <div className="flex items-start gap-2.5 border-t border-[#DDE6F5] pt-4">
          <ShieldCheck size={18} className="shrink-0 mt-0.5 text-[#025dc7]" />
          <p className="text-[13.5px] text-[#0a1656] leading-relaxed">
            <strong className="text-[#1D0084]">{GUARANTEE_DAYS} días de garantía.</strong> Tu dirección solo se usa para el pago y la factura:
            se la pasamos a Riverty a través de Mollie.{' '}
            <a href="/auth/privacidad" target="_blank" className="underline underline-offset-2">
              Privacidad
            </a>
          </p>
        </div>
      </form>
    </div>
  )
}

export default function PagarConRiverty() {
  return (
    <FondoPago>
      <Formulario />
    </FondoPago>
  )
}
