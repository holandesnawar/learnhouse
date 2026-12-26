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
import { useSearchParams } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { getAPIUrl } from '@services/config/config'
import { BotonEnviar, Campo } from '@components/Auth/MarcoAcceso'
import { AvisoPago, CabeceraPago, CourseSummary, EsperaPago, MarcoPago, PagandoComo, PieSeguro } from './checkout'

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
    <MarcoPago
      resumen={<CourseSummary amountCents={cents} currency={sp.get('cur') || 'eur'} pagos={pagosDe(elegido, cents)} />}
    >
      <form onSubmit={seguir}>
        <CabeceraPago />
        <PagandoComo email={email} fullName={`${d.nombre} ${d.apellidos}`.trim()} cambiar={false} />
        <AvisoPago>
          <b>Entra hoy y paga después o en varias veces.</b> Escribe tu nombre y tu dirección como en tu documento. Te dicen
          al momento si está aprobado.
        </AvisoPago>

        <fieldset>
          <legend>Cómo quieres pagar</legend>
          {metodos === null ? (
            <p className="flex items-center gap-2 py-3 text-[15px]">
              <Loader2 size={16} className="animate-spin" /> Mirando tus opciones…
            </p>
          ) : metodos.length ? (
            metodos.map((m) => (
              <label key={m.id} className={`pg-op${elegido === m.id ? ' si' : ''}`}>
                <input type="radio" name="metodo" value={m.id} checked={elegido === m.id} onChange={() => setElegido(m.id)} />
                <span className="cuerpo">
                  <b>{m.nombre}</b>
                  {m.linea}
                </span>
                {/* Un logo por método, en /public (pago-in3.svg…). Uno sin logo se queda con su nombre. */}
                <img
                  src={`/pago-${m.id}.svg`}
                  alt=""
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              </label>
            ))
          ) : (
            <p className="text-[15px] leading-relaxed">
              {errorMetodos || 'En tu país no hay ninguna de estas opciones para este importe.'}{' '}
              {errorMetodos ? (
                <button type="button" onClick={() => setVuelta((n) => n + 1)} className="font-semibold text-[#2a10a8] underline underline-offset-4">
                  Volver a intentarlo
                </button>
              ) : null}
            </p>
          )}
        </fieldset>
        <div className="ac-dos nombres">
          <Campo nombre="Nombre">
            <input required value={d.nombre} onChange={pon('nombre')} autoComplete="given-name" />
          </Campo>
          <Campo nombre="Apellidos">
            <input required value={d.apellidos} onChange={pon('apellidos')} autoComplete="family-name" />
          </Campo>
        </div>
        <Campo nombre="País donde vives">
          <select value={d.pais} onChange={pon('pais')} autoComplete="country">
            {PAISES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </Campo>
        <Campo nombre="Calle y número">
          <input required value={d.calle} onChange={pon('calle')} autoComplete="street-address" placeholder="Voorstraat 12" />
        </Campo>
        <div className="ac-dos corto">
          <Campo nombre="Código postal">
            <input required value={d.cp} onChange={pon('cp')} autoComplete="postal-code" placeholder={PAISES.find((p) => p.id === d.pais)?.cp} />
          </Campo>
          <Campo nombre="Ciudad">
            <input required value={d.ciudad} onChange={pon('ciudad')} autoComplete="address-level2" />
          </Campo>
        </div>
        {error ? (
          <p className="ac-error" role="alert">
            {error}
          </p>
        ) : null}
        <BotonEnviar yendo={yendo} disabled={!token || !metodos?.length}>
          {nombreElegido ? `Seguir con ${nombreElegido}` : 'Seguir'}
        </BotonEnviar>
      </form>
      {otro ? (
        <a href={otraForma} className="ac-otro text-center">
          Prefiero pagar con tarjeta, iDEAL, Klarna o Scalapay
        </a>
      ) : null}
      <p className="ac-ayuda">
        Tu dirección solo se usa para el pago y la factura.{' '}
        <a href="/auth/privacidad" target="_blank">
          Privacidad
        </a>
      </p>
      <PieSeguro />
    </MarcoPago>
  )
}

export default function Financiar() {
  return (
    <EsperaPago>
      <Formulario />
    </EsperaPago>
  )
}
