'use client'

/**
 * «Confirmo mi asistencia» (24/12/2026): a donde llevan el botón del correo al
 * reservar y el enlace del primer WhatsApp. Un toque y ya está; o elegir otra
 * hora. Abrir la página NO confirma (WhatsApp abre los enlaces solo para la
 * vista previa): ver `services/contactos/confirmar_enlace.py`.
 */

import React, { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { CalendarClock, CheckCircle2, Loader2 } from 'lucide-react'
import { getAPIUrl } from '@services/config/config'
import { BRAND_LOGO_URL, BRAND_SUPPORT_EMAIL } from '@/lib/brand'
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

const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }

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

  let titulo = ''
  let texto: React.ReactNode = null
  if (datos?.estado === 'pendiente') {
    titulo = datos.nombre ? `${datos.nombre}, ¿vienes a tu llamada?` : '¿Vienes a tu llamada?'
    texto =
      limite && !pasado
        ? `Confírmala antes del ${limite.dia} a las ${limite.hora}. Si no, podremos darle tu hueco a otra persona.`
        : 'Confírmala ahora para no perder tu hueco.'
  } else if (datos?.estado === 'confirmada') {
    titulo = datos.nombre ? `¡Perfecto, ${datos.nombre}! Te esperamos` : '¡Perfecto! Te esperamos'
    texto = 'Tu llamada está confirmada. El enlace para entrar lo tienes en el correo de la reserva, y te lo mandaremos también por WhatsApp unas horas antes.'
  } else if (datos?.estado === 'cancelada') {
    titulo = datos.reprogramada ? 'Esta llamada tiene otra hora' : 'Esta llamada se ha cancelado'
    texto = datos.reprogramada ? 'Mira el último correo que te llegó: ahí está la hora nueva.' : 'Si quieres buscar otro momento, escríbenos y lo vemos.'
  } else if (datos?.estado === 'pasada') {
    titulo = 'Esta llamada ya ha pasado'
    texto = 'Si no pudiste venir, escríbenos y buscamos otro momento.'
  } else if (datos?.estado === 'no-vale') {
    titulo = 'Este enlace no está completo'
    texto = 'Ábrelo otra vez desde el correo o el WhatsApp. Si sigue igual, contéstanos y lo confirmamos nosotros.'
  } else if (datos) {
    titulo = 'Ahora mismo no podemos ver tu llamada'
    texto = 'Prueba dentro de unos minutos, o contesta a nuestro WhatsApp y la confirmamos nosotros.'
  }
  const conHora = cuando && (datos?.estado === 'pendiente' || datos?.estado === 'confirmada')

  return (
    <main className="min-h-dvh bg-[#F4F7FE] text-[#0B1033] flex flex-col items-center px-5 pb-16" style={{ paddingTop: 'calc(var(--sa-top, 0px) + 40px)' }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={BRAND_LOGO_URL} alt="Holandés Nawar" className="h-11 w-auto mb-8" />
      <div className="w-full max-w-[460px] rounded-2xl border border-[#DFE5F3] bg-white px-6 py-8 sm:px-9 sm:py-10 text-center" aria-live="polite">
        {!datos && !fallo ? (
          <Loader2 className="mx-auto my-10 animate-spin text-[#8A93A3]" size={26} aria-label="Cargando" />
        ) : !datos ? (
          <>
            <p className="text-[16px] leading-relaxed">{fallo}</p>
            <button onClick={mirar} className="mt-5 h-12 w-full rounded-xl bg-[#0b2da0] text-[16px] font-semibold text-white hover:bg-[#09237e]">
              Volver a intentarlo
            </button>
          </>
        ) : (
          <>
            {datos.estado === 'confirmada' ? <CheckCircle2 size={44} strokeWidth={1.8} className="mx-auto mb-4 text-[#16A34A]" /> : null}
            <h1 className="text-[25px] sm:text-[28px] font-bold leading-tight tracking-tight text-balance" style={POPPINS}>
              {titulo}
            </h1>
            {conHora ? (
              <p className="mt-5 rounded-xl bg-[#F4F7FE] px-4 py-4">
                <span className="block text-[17px] font-semibold first-letter:uppercase">{cuando.dia}</span>
                <span className="block mt-0.5 text-[16px]">
                  a las {cuando.hora}
                  {cuando.otraZona ? ' en tu hora' : ''}
                </span>
                {datos.plataforma ? <span className="block mt-0.5 text-[15px]">Por {datos.plataforma}</span> : null}
              </p>
            ) : null}
            <p className="mt-5 text-[16px] leading-relaxed text-[#1B2142]">{texto}</p>
            {datos.estado === 'pendiente' ? (
              <button
                onClick={confirmar}
                disabled={mandando}
                className="mt-6 h-[52px] w-full rounded-xl bg-[#0b2da0] text-[17px] font-semibold text-white hover:bg-[#09237e] disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                {mandando ? <Loader2 size={18} className="animate-spin" /> : null} Confirmo mi asistencia
              </button>
            ) : null}
            {fallo ? <p className="mt-3 text-[14.5px] text-[#B4271F]">{fallo}</p> : null}
            {conHora && datos.cambiar_url ? (
              <a href={datos.cambiar_url} className="mt-4 inline-flex min-h-11 items-center gap-2 text-[15.5px] font-semibold text-[#0b2da0] hover:underline">
                <CalendarClock size={17} /> Elegir otra hora
              </a>
            ) : null}
          </>
        )}
      </div>
      <p className="mt-6 text-[14.5px] text-[#4B5272]">
        ¿Alguna duda?{' '}
        <a href={`mailto:${BRAND_SUPPORT_EMAIL}`} className="font-semibold text-[#0b2da0] hover:underline">
          {BRAND_SUPPORT_EMAIL}
        </a>
      </p>
    </main>
  )
}
