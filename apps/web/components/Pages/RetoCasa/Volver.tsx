'use client'
/** Volver a su casa desde otro móvil: el correo y las cuatro últimas cifras de su
 *  WhatsApp. Los correos de systeme.io traen el correo puesto (`?correo=…`). */
import React, { useState } from 'react'
import { pedir } from '@components/Pages/RetoVoz/comun'
import { Titulo } from './piezas'

export default function Volver({ correo, onListo, onNuevo }: { correo: string; onListo: (token: string) => void; onNuevo?: () => void }) {
  // El «+» de un correo llega como espacio en los enlaces.
  const [email, setEmail] = useState(correo.trim().replace(/ /g, '+'))
  const [final, setFinal] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function entrar(e: React.FormEvent) {
    e.preventDefault()
    if (enviando) return
    if (!email.trim() || final.length < 4) return setError('Escribe tu correo y las cuatro últimas cifras.')
    setEnviando(true)
    setError('')
    try {
      onListo((await pedir<{ token: string }>('/recuperar', { metodo: 'POST', cuerpo: { email, final } })).token)
    } catch (x: any) {
      setError(x?.message || 'Algo no ha ido bien. Prueba otra vez.')
      setEnviando(false)
    }
  }

  return (
    <div className="cs-ui">
      <div>
        <Titulo>Vuelve a tu casa</Titulo>
        <p className="cs-sub">Tu correo y las cuatro últimas cifras del WhatsApp con el que te apuntaste.</p>
      </div>
      <form className="cs-form" onSubmit={entrar} noValidate>
        <input className="cs-campo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Tu correo" aria-label="Tu correo" autoComplete="email" inputMode="email" />
        <input className="cs-campo" value={final} onChange={(e) => setFinal(e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="Últimas 4 cifras" aria-label="Últimas 4 cifras de tu WhatsApp" inputMode="numeric" autoComplete="off" />
        {error ? <p className="cs-error" role="alert" style={{ fontSize: 15 }}>{error}</p> : null}
        <button type="submit" className="cs-go" disabled={enviando}>
          {enviando ? 'Un momento…' : 'Entrar'}
        </button>
        {onNuevo ? (
          <button type="button" className="cs-suelto" onClick={onNuevo}>
            Todavía no me he apuntado
          </button>
        ) : null}
      </form>
    </div>
  )
}
