'use client'

/**
 * El enlace para pagar una cuota que no entró (03/12/2026: «un cliente me dice
 * que le pase el link para hacer el pago del segundo plazo»). Es la página de
 * Stripe de ESA factura: se paga con otra tarjeta o con iDEAL y el plan sigue
 * solo. Sale en Pagos a plazos y en la ficha, solo si se debe una cuota.
 */

import React from 'react'
import toast from 'react-hot-toast'
import { numeroWhatsApp } from '@/lib/nawar/telefono'
import { ENLACE } from './ui'

export default function EnlaceCuota({
  url,
  nombre,
  telefono,
  que = 'tu cuota',
}: {
  url?: string
  nombre?: string
  telefono?: string
  /** Lo que paga, para el WhatsApp: «tu cuota», «los pagos 3 y 4». */
  que?: string
}) {
  if (!url) return null
  const num = numeroWhatsApp(telefono || '')
  const pila = (nombre || '').split(' ')[0]
  const texto = `Hola${pila ? ` ${pila}` : ''}, aquí tienes el enlace para pagar ${que} de la Formación Nawar. Puedes pagar con tarjeta o con iDEAL: ${url}`

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url!)
      toast.success('Enlace copiado')
    } catch {
      window.prompt('Copia el enlace:', url)
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button onClick={copiar} className={ENLACE}>
        Copiar enlace para pagar
      </button>
      {num ? (
        <a href={`https://wa.me/${num}?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" className={ENLACE}>
          Mandárselo por WhatsApp
        </a>
      ) : null}
    </span>
  )
}
