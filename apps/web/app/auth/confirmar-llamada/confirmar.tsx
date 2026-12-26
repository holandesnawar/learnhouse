'use client'

/**
 * «Confirmo mi asistencia» (24/12/2026): a donde llevan el botón del correo al
 * reservar y el enlace del primer WhatsApp. Un toque y ya está; o elegir otra
 * hora. Abrir la página NO confirma (WhatsApp abre los enlaces solo para la
 * vista previa): ver `services/contactos/confirmar_enlace.py`.
 */

import React, { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { CalendarClock, Check, Loader2 } from 'lucide-react'
import { getAPIUrl } from '@services/config/config'
import MarcoAcceso, { AvisoAcceso } from '@components/Auth/MarcoAcceso'
import { diaYHoraPara } from '@/lib/nawar/confirmarLlamada'

type Datos = {
  estado: 'pendiente' | 'confirmada' | 'pasada' | 'cancelada' | 'no-vale' | 'no-se-sabe'
  nombre?: string
  inicio?: string
  plataforma?: string
  cambiar_url?: string
  antes?: string
  reprogramada?: boolean
}

export default function ConfirmarLlamada() {
  const c = useSearchParams().get('c') || ''
  const [datos, setDatos] = useState<Datos | null>(null)
  const [mandando, setMandando] = useState(false)
  const [fallo, setFallo] = useState('')

  const mirar = useCallback(async () => {
    setFallo('')
    try {
      const r = await fetch(`${getAPIUrl()}contactos/confirmar-llamada?c=${encodeURIComponent(c)}`)
      if (!r.ok) throw new Error()
      setDatos(await r.json())
    } catch {
      setFallo('No hemos podido abrir tu llamada. Comprueba tu conexión.')
    }
  }, [c])
  useEffect(() => {
    mirar()
  }, [mirar])

  async function confirmar() {
    setMandando(true)
    setFallo('')
    try {
      const r = await fetch(`${getAPIUrl()}contactos/confirmar-llamada`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ c }),
      })
      if (!r.ok) throw new Error()
      setDatos(await r.json())
    } catch {
      setFallo('No se ha podido guardar. Vuelve a pulsar el botón.')
    }
    setMandando(false)
  }

  const cuando = datos?.inicio ? diaYHoraPara(datos.inicio) : null
  const limite = datos?.antes ? diaYHoraPara(datos.antes) : null
  const pasado = datos?.antes ? new Date(datos.antes).getTime() < Date.now() : false

  let titulo: [string, string] = ['', '']
  let texto: React.ReactNode = null
  if (datos?.estado === 'pendiente') {
    titulo = datos.nombre ? [`${datos.nombre},`, '¿vienes a tu llamada?'] : ['¿Vienes', 'a tu llamada?']
    texto =
      limite && !pasado
        ? `Confírmala antes del ${limite.dia} a las ${limite.hora}. Si no, podremos darle tu hueco a otra persona.`
        : 'Confírmala ahora para no perder tu hueco.'
  } else if (datos?.estado === 'confirmada') {
    titulo = [datos.nombre ? `Perfecto, ${datos.nombre}.` : 'Perfecto.', 'Te esperamos.']
    texto = 'Tu llamada está confirmada. El enlace para entrar lo tienes en el correo de la reserva, y te lo mandaremos también por WhatsApp unas horas antes.'
  } else if (datos?.estado === 'cancelada') {
    titulo = datos.reprogramada ? ['Esta llamada', 'tiene otra hora.'] : ['Esta llamada', 'se ha cancelado.']
    texto = datos.reprogramada ? 'Mira el último correo que te llegó: ahí está la hora nueva.' : 'Si quieres buscar otro momento, escríbenos y lo vemos.'
  } else if (datos?.estado === 'pasada') {
    titulo = ['Esta llamada', 'ya ha pasado.']
    texto = 'Si no pudiste venir, escríbenos y buscamos otro momento.'
  } else if (datos?.estado === 'no-vale') {
    titulo = ['Este enlace', 'no está completo.']
    texto = 'Ábrelo otra vez desde el correo o el WhatsApp. Si sigue igual, contéstanos y lo confirmamos nosotros.'
  } else if (datos) {
    titulo = ['Ahora mismo no podemos', 'ver tu llamada.']
    texto = 'Prueba dentro de unos minutos, o contesta a nuestro WhatsApp y la confirmamos nosotros.'
  }
  const conHora = cuando && (datos?.estado === 'pendiente' || datos?.estado === 'confirmada')

  return (
    <MarcoAcceso>
      <div aria-live="polite">
        {!datos && !fallo ? (
          <span className="ac-icono">
            <Loader2 className="animate-spin" strokeWidth={1.8} aria-label="Cargando" />
          </span>
        ) : !datos ? (
          <AvisoAcceso titulo={['No hemos podido', 'abrir tu llamada.']}>
            <p className="ac-texto">Comprueba tu conexión y vuelve a probar.</p>
            <button onClick={mirar} className="ac-btn">
              Volver a intentarlo
            </button>
          </AvisoAcceso>
        ) : (
          <AvisoAcceso key={datos.estado} icono={datos.estado === 'confirmada' ? <Check strokeWidth={2.6} /> : undefined} titulo={titulo}>
            <p className="ac-texto">{texto}</p>
            {conHora ? (
              <dl className="ac-cuentas">
                <div>
                  <dt>Día</dt>
                  <dd className="dia">{cuando.dia}</dd>
                </div>
                <div>
                  <dt>{cuando.otraZona ? 'Hora (la tuya)' : 'Hora'}</dt>
                  <dd>{cuando.hora}</dd>
                </div>
                {datos.plataforma ? (
                  <div>
                    <dt>Por</dt>
                    <dd>{datos.plataforma}</dd>
                  </div>
                ) : null}
              </dl>
            ) : null}
            {datos.estado === 'pendiente' ? (
              <button onClick={confirmar} disabled={mandando} className="ac-btn">
                {mandando ? <Loader2 className="animate-spin" /> : null} Confirmo mi asistencia
              </button>
            ) : null}
            {fallo ? (
              <p className="ac-error" role="alert">
                {fallo}
              </p>
            ) : null}
            {conHora && datos.cambiar_url ? (
              <a href={datos.cambiar_url} className="ac-btn borde">
                <CalendarClock strokeWidth={2} /> Elegir otra hora
              </a>
            ) : null}
          </AvisoAcceso>
        )}
      </div>
    </MarcoAcceso>
  )
}
