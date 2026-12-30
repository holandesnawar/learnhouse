'use client'
/** Guardar su semana: nombre, correo, WhatsApp y una contraseña. En una pantalla. */
import React, { useState } from 'react'
import { Eye, EyeSlash } from '@phosphor-icons/react'
import { REGLAS_CLAVE, claveVale, falloCorreo } from '@/lib/nawar/clave'
import { base, diaLargo, pedir } from '@components/Pages/RetoVoz/comun'
import { avisarALaWeb, origenDe } from '@/lib/nawar/casa/desdeLaWeb'
import type { SonidoCasa } from '@/lib/nawar/casa/sonido'
import { Titulo } from './piezas'
import type { Respuestas } from './Preguntas'

type Props = { respuestas: Respuestas; utm: URLSearchParams; sesion: string; prueba: boolean; salida: string; yo?: { first_name?: string; last_name?: string; email?: string }; sonido: SonidoCasa; onListo: (token: string, entrar?: { email: string; clave: string }) => void }

export default function Datos({ respuestas, utm, sesion, prueba, salida, yo, sonido, onListo }: Props) {
  const [nombre, setNombre] = useState([yo?.first_name, yo?.last_name].filter(Boolean).join(' '))
  const [email, setEmail] = useState(yo?.email || '')
  const [telefono, setTelefono] = useState(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Brussels' ? '+32 ' : '+31 '
    } catch {
      return '+31 '
    }
  })
  const [clave, setClave] = useState('')
  const [ver, setVer] = useState(false)
  const [trampa, setTrampa] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const faltan = REGLAS_CLAVE.filter((x) => !x.vale(clave)).map((x) => x.texto.toLowerCase())

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (enviando) return
    sonido.clic()
    const mal = !nombre.trim() ? 'Escribe tu nombre.' : falloCorreo(email.trim()) || (telefono.replace(/\D/g, '').length < 8 ? 'Escribe tu WhatsApp con el prefijo del país.' : '') || (claveVale(clave) ? '' : `A la contraseña le falta: ${faltan.join(', ')}.`)
    if (mal) return setError(mal)
    setEnviando(true)
    setError('')
    try {
      const res = await pedir<{ token: string; nuevo: boolean }>('/empezar', {
        metodo: 'POST',
        sesion,
        cuerpo: {
          nombre: nombre.trim(),
          email: email.trim(),
          telefono,
          clave,
          respuestas,
          website: trampa,
          ...origenDe(utm, document.referrer),
        },
      })
      // Una prueba no cuenta para nadie; quien ya estaba apuntado, tampoco otra vez.
      if (res.token && res.nuevo && !prueba) void avisarALaWeb(new URLSearchParams(utm.toString()), base().replace(/reto$/, ''), { email, telefono, nombre })
      if (res.token) return onListo(res.token, sesion ? undefined : { email: email.trim().toLowerCase(), clave })
      setError('No se ha podido guardar. Prueba otra vez.')
    } catch (x: any) {
      setError(x?.message || 'Algo no ha ido bien. Prueba otra vez.')
    }
    setEnviando(false)
  }

  return (
    <>
      <div>
        <Titulo>Guarda tu semana</Titulo>
        <p className="cs-sub">{salida ? `Con esto entras cada día. Empezamos el ${diaLargo(salida)}.` : 'Con esto entras cada día. Hoy mismo haces el primero.'}</p>
      </div>
      <form className="cs-form" onSubmit={enviar} noValidate>
        <input className="cs-campo" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tu nombre" aria-label="Tu nombre" autoComplete="name" maxLength={80} />
        <input className="cs-campo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Tu correo" aria-label="Tu correo" autoComplete="email" inputMode="email" />
        <input className="cs-campo" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} placeholder="Tu WhatsApp" aria-label="Tu WhatsApp, con el prefijo" autoComplete="tel" />
        <div style={{ position: 'relative' }}>
          <input className="cs-campo" style={{ paddingRight: 52 }} type={ver ? 'text' : 'password'} value={clave} onChange={(e) => setClave(e.target.value)} placeholder="Crea una contraseña" aria-label="Crea una contraseña" autoComplete="new-password" />
          <button type="button" className="cs-ic" style={{ position: 'absolute', right: 4, top: 4 }} aria-label={ver ? 'Esconder la contraseña' : 'Ver la contraseña'} onClick={() => setVer(!ver)}>
            {ver ? <EyeSlash size={20} /> : <Eye size={20} />}
          </button>
        </div>
        <p className="cs-regla">{clave && !faltan.length ? 'Contraseña lista.' : `${clave ? 'Le falta' : 'Con'}: ${(clave ? faltan : REGLAS_CLAVE.map((x) => x.texto.toLowerCase())).join(', ')}.`}</p>
        <input value={trampa} onChange={(e) => setTrampa(e.target.value)} name="website" tabIndex={-1} autoComplete="off" aria-hidden style={{ display: 'none' }} />
        {error ? <p className="cs-error" role="alert" style={{ fontSize: 15 }}>{error}</p> : null}
        <button type="submit" className="cs-go" disabled={enviando}>
          {enviando ? 'Guardando…' : 'Empezar gratis'}
        </button>
        <p className="cs-legal">
          Al seguir aceptas la{' '}
          <a href="/auth/privacidad" target="_blank" rel="noreferrer">política de privacidad</a>. Te escribimos durante el reto y, después, de vez en cuando con consejos y novedades. Te das de baja cuando quieras. La voz que oyes está creada con IA.
        </p>
      </form>
    </>
  )
}
