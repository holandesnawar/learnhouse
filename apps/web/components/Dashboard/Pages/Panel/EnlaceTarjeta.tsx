'use client'

/**
 * El enlace para que guarde su tarjeta (30/12/2026): pagó por adelantado, ya está
 * dentro, y falta cómo se le cobra el resto cada mes. Al abrirlo no paga nada hoy
 * (apps/api/src/services/payments/pago_adelantado.py). Sale en su ficha y en los
 * pagos a plazos hasta que lo haga.
 */

import React, { useEffect, useState } from 'react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { getEnlaceTarjeta, type PlanPagos } from '@services/stats/contactos'
import { Copy } from 'lucide-react'
import toast from 'react-hot-toast'
import { BOTON, BOTON_PRINCIPAL, META } from './ui'
import { numeroWhatsApp } from '@/lib/nawar/telefono'
import { euros } from '@/lib/nawar/plazosNuestros'

const dia = (iso: string) =>
  iso ? new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' }) : ''

/** «3 pagos de 165,67 €, el primero el 30 de enero». Lo que falta de un plan. */
export function loQueFalta(plan: PlanPagos): string {
  const quedan = (plan.partes || []).slice(plan.cuotas_pagadas)
  if (!quedan.length) return ''
  const cuanto = quedan.length === 1 ? `1 pago de ${euros(quedan[0])}` : `${quedan.length} pagos de ${euros(quedan[0])}`
  const cuando = dia(plan.proximo_cobro)
  return cuando ? `${cuanto}, ${quedan.length === 1 ? '' : 'el primero '}el ${cuando}` : cuanto
}

export default function EnlaceTarjeta({ plan, url: ya, nombre, telefono }: { plan: PlanPagos; url?: string; nombre?: string; telefono?: string }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const [url, setUrl] = useState(ya || '')
  const [error, setError] = useState('')

  useEffect(() => {
    if (url || !org?.id || !accessToken) return
    getEnlaceTarjeta(org.id, plan.id, accessToken).then((r) => {
      if (r.ok && r.datos?.url) setUrl(r.datos.url)
      else setError(r.error || 'No se ha podido crear el enlace')
    })
  }, [url, org?.id, accessToken, plan.id])

  const num = numeroWhatsApp(telefono || '')
  const pila = (nombre || '').trim().split(/\s+/)[0]
  const texto = `Hola${pila ? ` ${pila}` : ''}, ya estás dentro de la formación. Falta un paso: guardar cómo pagas el resto (${loQueFalta(plan)}). Hoy no pagas nada: ${url}`

  if (error) return <p className="text-[13px] text-red-700">{error}</p>
  return (
    <div className="space-y-2">
      <p className="text-[13px] text-gray-700">
        Con este enlace guarda su tarjeta o su banco. Hoy no paga nada: después se le cobran solos {loQueFalta(plan)}.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <input
          readOnly
          value={url || 'Preparando el enlace…'}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Enlace para guardar su tarjeta"
          className="flex-1 min-w-[180px] h-8 text-[12.5px] border border-[#E5E7EB] rounded-md px-2.5 text-gray-700"
        />
        <button onClick={() => navigator.clipboard.writeText(url).then(() => toast.success('Copiado'))} disabled={!url} className={`${BOTON} disabled:opacity-50`}>
          <Copy size={13} /> Copiar
        </button>
        {num && url ? (
          <a href={`https://wa.me/${num}?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" className={BOTON_PRINCIPAL}>
            Mandar por WhatsApp
          </a>
        ) : null}
      </div>
      <p className={META}>Hasta que lo haga, el resto no se cobra.</p>
    </div>
  )
}
