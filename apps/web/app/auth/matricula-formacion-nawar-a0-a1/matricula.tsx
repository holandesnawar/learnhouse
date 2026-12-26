'use client'

import React, { useState } from 'react'
import { getAPIUrl } from '@services/config/config'
import { BotonEnviar, Campo } from '@components/Auth/MarcoAcceso'
import { MarcoPago, PanelCurso } from './checkout'

// Países más habituales primero; "Otro" al final.
const COUNTRIES = [
  { code: 'NL', label: 'Países Bajos' },
  { code: 'ES', label: 'España' },
  { code: 'BE', label: 'Bélgica' },
  { code: 'DE', label: 'Alemania' },
  { code: 'FR', label: 'Francia' },
  { code: 'IT', label: 'Italia' },
  { code: 'PT', label: 'Portugal' },
  { code: 'MX', label: 'México' },
  { code: 'AR', label: 'Argentina' },
  { code: 'CO', label: 'Colombia' },
  { code: 'CL', label: 'Chile' },
  { code: 'PE', label: 'Perú' },
  { code: 'US', label: 'Estados Unidos' },
  { code: 'GB', label: 'Reino Unido' },
  { code: 'OTRO', label: 'Otro' },
]

export default function MatriculaClient() {
  const [first_name, setFirst] = useState('')
  const [last_name, setLast] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [country, setCountry] = useState('NL')
  const [city, setCity] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!first_name.trim() || !last_name.trim() || !email.trim()) {
      setError('Rellena nombre, apellidos y email para continuar.')
      return
    }
    setIsSubmitting(true)
    try {
      // enroll-intent returns the URL of our embedded Nawar-branded
      // checkout (Stripe Elements under the hood). The buyer never leaves
      // the school domain (app.holandesnawar.com) — better conversion + a
      // consistent brand experience all the way through payment.
      const r = await fetch(`${getAPIUrl()}payments/enroll-intent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: first_name.trim(),
          last_name: last_name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          country,
          city: city.trim(),
        }),
      })
      const data = await r.json()
      if (!r.ok || !data?.payment_url) {
        setError(data?.detail || 'No se pudo crear la matrícula. Vuelve a intentarlo en un momento.')
        setIsSubmitting(false)
        return
      }
      window.location.href = data.payment_url
    } catch (err) {
      setError('Hubo un problema de red. Revisa tu conexión y vuelve a intentarlo.')
      setIsSubmitting(false)
    }
  }

  return (
    <MarcoPago resumen={<PanelCurso />}>
      <h1>
        Tu <span>matrícula.</span>
      </h1>
      <p className="ac-texto">Rellena tus datos y pasa al pago. Solo tarda un minuto.</p>
      <form onSubmit={onSubmit}>
        <div className="ac-dos nombres">
          <Campo nombre="Nombre">
            <input type="text" value={first_name} onChange={(e) => setFirst(e.target.value)} required autoComplete="given-name" />
          </Campo>
          <Campo nombre="Apellidos">
            <input type="text" value={last_name} onChange={(e) => setLast(e.target.value)} required autoComplete="family-name" />
          </Campo>
        </div>
        <Campo nombre="Correo electrónico">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" required autoComplete="email" />
        </Campo>
        <Campo nombre="Teléfono, con el prefijo del país">
          <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+31 6 12345678" autoComplete="tel" />
        </Campo>
        <div className="ac-dos nombres">
          <Campo nombre="País">
            <select value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country">
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </Campo>
          <Campo nombre="Ciudad">
            <input type="text" value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" />
          </Campo>
        </div>
        {error ? (
          <p className="ac-error" role="alert">
            {error}
          </p>
        ) : null}
        <BotonEnviar yendo={isSubmitting}>{isSubmitting ? 'Preparando tu pago…' : 'Continuar al pago'}</BotonEnviar>
      </form>
      <p className="ac-ayuda">
        Al continuar aceptas los{' '}
        <a href="https://www.holandesnawar.com/terminos-y-condiciones" target="_blank" rel="noreferrer">
          términos
        </a>{' '}
        y la{' '}
        <a href="https://www.holandesnawar.com/politica-de-privacidad" target="_blank" rel="noreferrer">
          política de privacidad
        </a>
        .
      </p>
    </MarcoPago>
  )
}
