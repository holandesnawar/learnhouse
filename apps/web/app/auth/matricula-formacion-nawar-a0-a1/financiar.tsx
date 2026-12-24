'use client'

/**
 * Financiar el pago por Mollie (24/12/2026): entra hoy y paga después o en
 * varias veces. El enlace que crea el equipo (`/payments/reserva/{token}`) trae
 * aquí: Mollie exige la dirección, y la persona elige entre lo que hay activo
 * en Mollie para su país y su importe (Riverty, in3…). Todo lo demás está en
 * apps/api/src/services/payments/mollie.py.
 *
 * Es la misma página que la de Stripe (checkout.tsx) a propósito: "que se vean
 * casi iguales, solo con diferentes métodos de pago". La cabecera, el «pagando
 * como», el resumen del curso y el pie salen de allí: se cambian una vez.
 */

import React from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { AlertTriangle, ArrowRight, Loader2 } from 'lucide-react'
import { getAPIUrl } from '@services/config/config'
import { AvisoPago, CabeceraPago, CourseSummary, FondoPago, LOGO_URL, PagandoComo, PieSeguro } from './checkout'

const PAISES = [
  { id: 'NL', nombre: 'Países Bajos', cp: '1234 AB' },
  { id: 'BE', nombre: 'Bélgica', cp: '1000' },
  { id: 'DE', nombre: 'Alemania', cp: '10115' },
  { id: 'AT', nombre: 'Austria', cp: '1010' },
  { id: 'ES', nombre: 'España', cp: '28001' },
  { id: 'FR', nombre: 'Francia', cp: '75001' },
  { id: 'IT', nombre: 'Italia', cp: '00118' },
  { id: 'LU', nombre: 'Luxemburgo', cp: '1009' },
  { id: 'PT', nombre: 'Portugal', cp: '1000-001' },
]
const INPUT =
  'w-full bg-[#F0F5FF] rounded-xl px-4 py-3 text-[16px] text-[#1D0084] placeholder:text-[#1D0084]/45 border border-transparent outline-none focus:bg-white focus:border-[#4da3ff] focus:ring-[3px] focus:ring-[#4da3ff]/22 transition-colors'

const GUARDADO = 'nawar.financiar.direccion'

type Metodo = { id: string; nombre: string; linea: string }

const NOMBRES: Record<string, string> = { riverty: 'Riverty', in3: 'in3', klarna: 'Klarna', billink: 'Billink', alma: 'Alma' }

/** Qué paga y cuándo con lo que elija. Klarna y los demás lo deciden en su página. */
function pagosDe(metodo: string, cents: number): { cuando: string; cents: number }[] {
  if (metodo === 'riverty')
    return [
      { cuando: 'Hoy pagas', cents: 0 },
      { cuando: 'En 30 días', cents },
    ]
  if (metodo !== 'in3') return []
  // Los céntimos que sobran van en los primeros, como hace in3.
  const base = Math.floor(cents / 3)
  const resto = cents - base * 3
  return ['Hoy pagas', 'En 30 días', 'En 60 días'].map((cuando, i) => ({ cuando, cents: i < resto ? base + 1 : base }))
}

function textoFallo(fallo: string, metodo: string): string {
  const quien = NOMBRES[metodo] || 'Mollie'
  if (fallo === 'fallido')
    return `${quien} no ha aprobado el pago. Lo decide ${quien}, no la escuela. Revisa que tu nombre y tu dirección estén como en tu documento, o elige otra forma de pagar.`
  if (fallo === 'cancelado') return `El pago con ${quien} no se ha terminado. Puedes volver a intentarlo o elegir otra forma de pagar.`
  return ''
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
  const token = sp.get('financiar') || ''
  const otro = sp.get('otro') || ''
  const email = sp.get('em') || ''
  const cents = Number(sp.get('amt')) || 0
  const [d, setD] = React.useState({ nombre: sp.get('no') || '', apellidos: sp.get('ap') || '', calle: '', cp: '', ciudad: '', pais: 'NL' })
  const [yendo, setYendo] = React.useState(false)
  const [error, setError] = React.useState(textoFallo(sp.get('fallo') || '', sp.get('met') || ''))
  const [metodos, setMetodos] = React.useState<Metodo[] | null>(null)
  const [errorMetodos, setErrorMetodos] = React.useState('')
  const [elegido, setElegido] = React.useState(sp.get('met') || '')
  const [vuelta, setVuelta] = React.useState(0)
  const pon = (k: keyof typeof d) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setD({ ...d, [k]: e.target.value })
  const otraForma = `${getAPIUrl()}payments/reserva/${encodeURIComponent(otro)}`

  // Si vuelve porque no lo han aprobado, no tiene que escribirlo todo otra vez.
  React.useEffect(() => {
    if (!sp.get('fallo')) return
    try {
      const antes = JSON.parse(sessionStorage.getItem(GUARDADO) || 'null')
      if (antes?.calle) setD((x) => ({ ...x, ...antes }))
    } catch {
      /* sin almacenamiento: la escribe de nuevo */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Lo que se puede usar depende del país: se pregunta al cambiarlo.
  React.useEffect(() => {
    let vigente = true
    setMetodos(null)
    setErrorMetodos('')
    fetch(`${getAPIUrl()}payments/financiar/${encodeURIComponent(token)}/metodos?pais=${d.pais}`)
      .then(async (r) => {
        const j = await r.json().catch(() => ({}))
        if (!r.ok) throw new Error(typeof j.detail === 'string' ? j.detail : '')
        return (j.metodos || []) as Metodo[]
      })
      .then((lista) => {
        if (!vigente) return
        setMetodos(lista)
        setElegido((antes) => (lista.some((m) => m.id === antes) ? antes : lista.length === 1 ? lista[0].id : ''))
      })
      .catch((e: any) => {
        if (!vigente) return
        setMetodos([])
        setErrorMetodos(e?.message && e.message !== 'Failed to fetch' ? e.message : 'No se han podido cargar las opciones.')
      })
    return () => {
      vigente = false
    }
  }, [token, d.pais, vuelta])
  const nombreElegido = metodos?.find((m) => m.id === elegido)?.nombre || ''

  async function seguir(e: React.FormEvent) {
    e.preventDefault()
    if (yendo) return
    if (!nombreElegido) {
      setError('Elige cómo quieres pagar.')
      return
    }
    setYendo(true)
    setError('')
    try {
      const r = await fetch(`${getAPIUrl()}payments/financiar/${encodeURIComponent(token)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...d, metodo: elegido }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.url) throw new Error(typeof j.detail === 'string' ? j.detail : 'No se ha podido abrir el pago. Prueba otra vez en un momento.')
      try {
        sessionStorage.setItem(GUARDADO, JSON.stringify(d))
      } catch {
        /* da igual */
      }
      window.location.href = j.url
    } catch (err: any) {
      setError(err?.message === 'Failed to fetch' ? 'No hay conexión. Prueba otra vez.' : err?.message || 'No se ha podido abrir el pago.')
      setYendo(false)
    }
  }

  return (
    <div className="w-full max-w-5xl mx-auto min-w-0">
      <Link href="https://www.holandesnawar.com/" className="inline-flex items-center mb-5 sm:mb-6" aria-label="Volver a Holandés Nawar">
        <img src={LOGO_URL} alt="Holandés Nawar" className="h-10 sm:h-11 w-auto" />
      </Link>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-5 sm:gap-6 lg:gap-8 items-start">
      <form onSubmit={seguir} className="min-w-0 bg-white rounded-2xl p-4 sm:p-7 shadow-xl order-2 lg:order-1 space-y-5">
        <CabeceraPago />
        <PagandoComo email={email} fullName={`${d.nombre} ${d.apellidos}`.trim()} cambiar={false} />
        <AvisoPago>
          <strong className="text-[#1D0084]">Entra hoy y paga después o en varias veces.</strong> Elige cómo pagar y escribe tu nombre y tu
          dirección como en tu documento. Te dicen al momento si está aprobado.
        </AvisoPago>

        {error ? (
          <div role="alert" className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-[14px] leading-relaxed">
            <AlertTriangle size={16} className="shrink-0 mt-1" /> {error}
          </div>
        ) : null}

        <fieldset className="min-w-0">
          <legend className="text-[13px] font-semibold text-[#0a1656] tracking-[0.01em] mb-1.5">Cómo quieres pagar</legend>
          {metodos === null ? (
            <p className="flex items-center gap-2 text-[14px] text-[#0a1656] py-3">
              <Loader2 size={15} className="animate-spin" /> Mirando tus opciones…
            </p>
          ) : metodos.length ? (
            <div className="space-y-2">
              {metodos.map((m) => (
                <label
                  key={m.id}
                  className={`flex items-start gap-3 rounded-xl border px-4 py-3 cursor-pointer transition-colors ${
                    elegido === m.id ? 'border-[#025dc7] ring-1 ring-[#025dc7]' : 'border-[#DDE6F5] hover:border-[#4da3ff]'
                  }`}
                >
                  <input type="radio" name="metodo" value={m.id} checked={elegido === m.id} onChange={() => setElegido(m.id)} className="mt-1 accent-[#025dc7]" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-[#1D0084]">{m.nombre}</span>
                    <span className="block text-[14px] text-[#0a1656] leading-snug">{m.linea}</span>
                  </span>
                  {/* Un logo por método, en /public (pago-in3.svg…). Uno sin logo se queda con su nombre. */}
                  <img
                    src={`/pago-${m.id}.svg`}
                    alt=""
                    className="h-8 w-auto shrink-0 self-center"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none'
                    }}
                  />
                </label>
              ))}
            </div>
          ) : (
            <p className="text-[14px] text-[#0a1656] leading-relaxed">
              {errorMetodos || 'En tu país no hay ninguna de estas opciones para este importe.'}{' '}
              {errorMetodos ? (
                <button type="button" onClick={() => setVuelta((n) => n + 1)} className="font-semibold text-[#025dc7] underline underline-offset-4">
                  Volver a intentarlo
                </button>
              ) : null}
            </p>
          )}
        </fieldset>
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
        <button
          type="submit"
          disabled={!token || yendo || !metodos?.length}
          className="w-full bg-[#4da3ff] hover:bg-[#5eb4ff] disabled:opacity-60 text-[#0a1656] font-bold py-3.5 rounded-xl text-[15px] inline-flex items-center justify-center gap-2.5 transition-colors"
        >
          {yendo ? <Loader2 size={16} className="animate-spin" /> : null}
          {nombreElegido ? `Seguir con ${nombreElegido}` : 'Seguir'}
          {yendo ? null : <ArrowRight size={15} strokeWidth={2.5} />}
        </button>
        {otro ? (
          <p className="text-center">
            <a href={otraForma} className="text-[14px] font-semibold text-[#025dc7] underline underline-offset-4">
              Prefiero pagar con tarjeta, iDEAL, Klarna o Scalapay
            </a>
          </p>
        ) : null}
        <p className="text-center text-[13px] text-[#0a1656] leading-relaxed">
          Tu dirección solo se usa para el pago y la factura.{' '}
          <a href="/auth/privacidad" target="_blank" className="underline underline-offset-2">
            Privacidad
          </a>
        </p>
        <PieSeguro />
      </form>
      <CourseSummary amountCents={cents} currency={sp.get('cur') || 'eur'} pagos={pagosDe(elegido, cents)} />
      </div>
    </div>
  )
}

export default function Financiar() {
  return (
    <FondoPago>
      <Formulario />
    </FondoPago>
  )
}
