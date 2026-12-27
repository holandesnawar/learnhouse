'use client'

/**
 * Elegir 3 o 4 pagos (20/10/2026): "que elijan desde la misma página si lo
 * quieren en 3 o 4 plazos". El enlace «A plazos» del equipo trae aquí
 * (`/payments/pagar/{token}` redirige con `elegir=plazos`), la persona elige y
 * vuelve al mismo enlace con `?cuotas=`, que es cuando se crea la sesión de
 * pago de Stripe. Las opciones llegan en `op` ("3x49700,4x54000") desde
 * `OPCIONES` en apps/api/src/services/payments/plazos.py.
 */

import React from 'react'
import { useSearchParams } from 'next/navigation'
import { ArrowRight, Loader2 } from 'lucide-react'
import { getAPIUrl } from '@services/config/config'
import { AvisoPago, EsperaPago, MarcoPago, PagandoComo, PanelCurso, PieSeguro } from './checkout'

type Opcion = { cuotas: number; total: number }

/** Por si faltara `op`: las mismas que el servidor. */
const POR_DEFECTO: Opcion[] = [
  { cuotas: 3, total: 49700 },
  { cuotas: 4, total: 54000 },
]

function leerOpciones(op: string): Opcion[] {
  const lista = op
    .split(',')
    .map((p) => p.split('x').map((n) => parseInt(n, 10)))
    .filter(([n, t]) => n >= 2 && n <= 12 && t > 0)
    .map(([cuotas, total]) => ({ cuotas, total }))
  return lista.length ? lista : POR_DEFECTO
}

/** Como `reparto` en plazos.py: los céntimos que sobran, en las primeras. */
function reparto(total: number, n: number): number[] {
  const base = Math.floor(total / n)
  const resto = total - base * n
  return Array.from({ length: n }, (_, i) => (i < resto ? base + 1 : base))
}

const euros = (cents: number) =>
  new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)

function Elegir() {
  const sp = useSearchParams()
  const token = sp.get('t') || ''
  const email = sp.get('em') || ''
  const nombre = sp.get('nm') || ''
  const opciones = React.useMemo(() => leerOpciones(sp.get('op') || ''), [sp])
  const [elegida, setElegida] = React.useState(opciones[0]?.cuotas || 3)
  const [yendo, setYendo] = React.useState(false)
  const actual = opciones.find((o) => o.cuotas === elegida) || opciones[0]
  const primera = reparto(actual.total, actual.cuotas)[0]

  function seguir() {
    if (!token || yendo) return
    setYendo(true)
    window.location.href = `${getAPIUrl()}payments/pagar/${encodeURIComponent(token)}?cuotas=${actual.cuotas}`
  }

  return (
    <MarcoPago resumen={<PanelCurso />}>
      <h1>
        Elige en <span>cuántos pagos.</span>
      </h1>
      <PagandoComo email={email} fullName={nombre} corregir={false} />
      <AvisoPago>
        Entras en la escuela con el primer pago. Los demás se cobran solos cada mes con el mismo método de pago, y con el
        último se acaba: no hay nada que cancelar.
      </AvisoPago>
      <div role="radiogroup" aria-label="Número de pagos">
        {opciones.map((o) => {
          const cuotas = reparto(o.total, o.cuotas)
          const iguales = cuotas.every((c) => c === cuotas[0])
          const activa = o.cuotas === elegida
          return (
            <button key={o.cuotas} type="button" role="radio" aria-checked={activa} onClick={() => setElegida(o.cuotas)} className={`pg-op${activa ? ' si' : ''}`}>
              <span className="bola" />
              <span className="cuerpo">
                <b>
                  {o.cuotas} pagos de {euros(cuotas[0])}
                </b>
                {euros(o.total)} en total{iguales ? '' : ` (el último, ${euros(cuotas[cuotas.length - 1])})`}
              </span>
            </button>
          )
        })}
      </div>
      <button type="button" onClick={seguir} disabled={!token || yendo} className="ac-btn" style={{ marginTop: 26 }}>
        {yendo ? <Loader2 className="animate-spin" /> : null}
        Pagar el primer mes, {euros(primera)}
        {yendo ? null : <ArrowRight strokeWidth={2.2} />}
      </button>
      <PieSeguro />
    </MarcoPago>
  )
}

export default function ElegirPlazos() {
  return (
    <EsperaPago>
      <Elegir />
    </EsperaPago>
  )
}
