'use client'

/**
 * Enlace de pago personal: el checkout de la escuela con sus datos ya puestos.
 * Para cerrar en la llamada o mandárselo por WhatsApp después. Paga por el
 * camino de siempre, así que la cuenta, el correo y la factura salen solos
 * (con un Payment Link de Stripe no pasaba y había que dar de alta a mano).
 *
 * Una sola pieza para todos los sitios (03/10: "a veces puedo crear el enlace
 * y otras no"): antes solo existía en la lista de solicitudes de Llamadas, y
 * no en la cita del calendario ni en la ficha.
 *
 * Una sola cifra arriba y debajo cómo paga (28/12/2026, "¿por qué con Klarna o
 * Scalapay no me deja elegir la cifra?… lo de financiar con nosotros, más
 * escondido: la prioridad es con otros"):
 *  1. «Pago único, Klarna o Scalapay»: con 797 € va la caja de siempre
 *     (`precio_panel_cents` en payments.py); con otra cifra, la reserva de plaza
 *     con el total = lo que se cobra. La página es la misma, con las mismas
 *     formas de pago, y al pagar entra igual.
 *  2. «in3 o Riverty», por Mollie: sale lo que esté activo allí para esa cifra
 *     (services/payments/mollie.py). Con una clave de pruebas, solo a los
 *     administradores.
 *  3. «Pago adelantado y el resto a plazos», plegado y en gris: el plan propio
 *     (30/12/2026: se llamaba «Plazos con nosotros» y un closer cobró el adelanto
 *     como señal, que no da acceso). Hoy se pagan SIEMPRE 400 € («no a elegir», 30/12;
 *     solo un administrador lo cambia) y el resto, en tres pagos (`PLAZOS_PANEL`): si un
 *     mes no paga, el riesgo es de la escuela; por eso va el último.
 */

import { aCentimos } from '@/lib/nawar/importe'
import React, { useState } from 'react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import { useQuery } from '@tanstack/react-query'
import { crearEnlacePago, crearEnlaceReserva, getPrecioReserva, type CondicionesPlazos } from '@services/stats/contactos'
import { ChevronDown, Copy, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { BOTON, BOTON_PRINCIPAL, META } from './ui'
import { euros, repartir, textoPlan } from '@/lib/nawar/plazosNuestros'
import { numeroWhatsApp } from '@/lib/nawar/telefono'

/** El pago único, para el rótulo del botón. El que cobra de verdad es
 *  `precio_panel_cents` en apps/api/src/services/payments/payments.py, y
 *  después de crear el enlace se enseña el que devuelve el servidor. */
const PRECIO_UNICO_CENTS = 79700
/** El plan propio de serie, `PLAZOS_PANEL` en plazos.py: hoy 400 € y tres pagos más. */
const PLAZOS_CENTS = 79700
const PLAZOS_HOY_CENTS = 40000
const PLAZOS_DESPUES = 3

/** Los pagos que quedan después del de hoy (`CUOTAS_A_MEDIDA` en plazos.py: de 2 a 6 en total). */
const DESPUES = [1, 2, 3, 4, 5]

type Hecho = {
  url: string
  dias: number
  tipo: 'unico' | 'plazos' | 'mollie'
  importe: number
  opciones: CondicionesPlazos[]
  /** Ya es alumna: se avisa (no se bloquea). */
  yaAlumna?: boolean
}

export default function EnlacePago({ email, nombre: nombreCompleto, telefono }: { email: string; nombre?: string; telefono?: string }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const { isAdmin } = useAdminStatus()
  const [hecho, setHecho] = useState<Hecho | null>(null)
  const [creando, setCreando] = useState<'' | 'unico' | 'plazos' | 'mollie'>('')
  const [cifra, setCifra] = useState(String(PRECIO_UNICO_CENTS / 100))
  const [nuestroAbierto, setNuestroAbierto] = useState(false)
  const [cifraNuestra, setCifraNuestra] = useState(String(PLAZOS_CENTS / 100))
  const [cifraHoy, setCifraHoy] = useState(String(PLAZOS_HOY_CENTS / 100))
  const [despues, setDespues] = useState(PLAZOS_DESPUES)

  const { data: mollie } = useQuery({
    queryKey: ['pagos', 'mollie', org?.id],
    queryFn: async () => (await getPrecioReserva(org.id, accessToken)).datos?.mollie ?? null,
    enabled: !!org?.id && !!accessToken,
    staleTime: 5 * 60 * 1000,
  })

  const partes = (nombreCompleto || '').trim().split(/\s+/).filter(Boolean)
  const nombre = partes[0] || ''
  const apellidos = partes.slice(1).join(' ')
  // Sin nombre, la parte del correo antes de la @: el backend pide uno.
  const persona = { email, first_name: nombre || email.split('@')[0] || email, last_name: apellidos, phone: telefono || '' }

  const cents = aCentimos(cifra)
  const cifraVale = Number.isFinite(cents) && cents >= 50
  const centsNuestros = aCentimos(cifraNuestra)
  // Un closer no lo elige (el servidor tampoco lo deja).
  const centsHoy = isAdmin ? aCentimos(cifraHoy) : PLAZOS_HOY_CENTS
  const nuestraVale =
    Number.isFinite(centsNuestros) && Number.isFinite(centsHoy) && centsHoy >= 50 && centsNuestros - centsHoy >= 50 * despues
  const planNuestro = nuestraVale ? repartir(centsNuestros, despues + 1, centsHoy) : []

  const activosMollie = mollie?.metodos || []
  const cabenMollie = activosMollie.filter((m) => cifraVale && cents >= (m.min_cents || 0) && (!m.max_cents || cents <= m.max_cents))
  const nombresMollie = activosMollie.map((m) => m.nombre).join(' o ') || 'Financiación de Mollie'

  function fallo(texto?: string) {
    toast.error(texto || 'No se ha podido crear el enlace')
  }

  /** Pago único, Klarna o Scalapay, por la cifra que se haya puesto. */
  async function crearUnico() {
    if (!cifraVale) return fallo('Pon un importe en euros, por ejemplo 797')
    setCreando('unico')
    if (cents === PRECIO_UNICO_CENTS) {
      const r = await crearEnlacePago(org?.id, { ...persona, plan: '' }, accessToken)
      setCreando('')
      if (!r.url) return fallo(r.error)
      setHecho({ url: r.url, dias: r.dias || 0, tipo: 'unico', importe: r.precio_cents || cents, opciones: [], yaAlumna: !!r.ya_alumna })
      return
    }
    const r = await crearEnlaceReserva(org?.id, { ...persona, importe_cents: cents, total_cents: cents }, accessToken)
    setCreando('')
    if (!r.ok || !r.datos?.url) return fallo(r.error)
    setHecho({ url: r.datos.url, dias: r.datos.dias || 0, tipo: 'unico', importe: r.datos.importe_cents, opciones: [] })
  }

  async function crearMollie() {
    if (!cifraVale) return fallo('Pon un importe en euros, por ejemplo 797')
    setCreando('mollie')
    const r = await crearEnlaceReserva(org?.id, { ...persona, importe_cents: cents, total_cents: cents, metodo: 'mollie' }, accessToken)
    setCreando('')
    if (!r.ok || !r.datos?.url) return fallo(r.error)
    setHecho({ url: r.datos.url, dias: r.datos.dias || 0, tipo: 'mollie', importe: r.datos.importe_cents, opciones: [] })
  }

  async function crearNuestro() {
    if (!nuestraVale) return fallo('Lo de hoy tiene que ser menos que el total')
    setCreando('plazos')
    const r = await crearEnlacePago(org?.id, { ...persona, plan: 'plazos', total_cents: centsNuestros, cuotas: despues + 1, primero_cents: centsHoy }, accessToken)
    setCreando('')
    if (!r.url) return fallo(r.error)
    setHecho({ url: r.url, dias: r.dias || 0, tipo: 'plazos', importe: centsNuestros, opciones: r.opciones || [], yaAlumna: !!r.ya_alumna })
  }

  function abrirNuestro() {
    // Con otra cifra arriba, el plan sale por esa misma; con la de siempre, por
    // lo que cuesta nuestro plan.
    if (!nuestroAbierto) setCifraNuestra(cifraVale && cents !== PRECIO_UNICO_CENTS ? cifra : String(PLAZOS_CENTS / 100))
    setNuestroAbierto((v) => !v)
  }

  if (!hecho) {
    return (
      <div className="w-full max-w-[560px]">
        <label className="flex items-center gap-3">
          <span className="text-[13.5px] font-medium text-[#0B1020]">Cuánto paga</span>
          <CajaEuros valor={cifra} cambiar={setCifra} etiqueta="Cuánto paga, en euros" />
        </label>
        <div className="mt-3 divide-y divide-[#E6E8EE] rounded-[10px] border border-[#E6E8EE] bg-white">
          <Opcion
            titulo="Pago único, Klarna o Scalapay"
            texto="De una vez con tarjeta o iDEAL, o en varias veces con Klarna o Scalapay. Lo elige en la página."
          >
            <button onClick={crearUnico} disabled={!!creando || !email || !cifraVale} className={`${BOTON_PRINCIPAL} disabled:opacity-50`}>
              {creando === 'unico' ? <Loader2 size={13} className="animate-spin" /> : null}
              Crear enlace
            </button>
          </Opcion>
          {mollie?.activo ? (
            <Opcion
              titulo={`${nombresMollie}${mollie.pruebas ? ' (pruebas)' : ''}`}
              texto={
                mollie.metodos === null
                  ? 'Mollie no contesta ahora mismo, así que no se ve qué hay activo.'
                  : !activosMollie.length
                    ? 'En Mollie no hay ninguna financiación activa todavía.'
                    : cifraVale && !cabenMollie.length
                      ? `Con ${euros(cents)} no se puede: ${activosMollie.map((m) => `${m.nombre}, de ${euros(m.min_cents)} a ${euros(m.max_cents || 0)}`).join(' · ')}.`
                      : cifraVale && cabenMollie.length < activosMollie.length
                        ? `Con ${euros(cents)} solo sale ${cabenMollie.map((m) => m.nombre).join(' y ')}.`
                        : textoMollie(activosMollie.map((m) => m.nombre))
              }
            >
              <button
                onClick={crearMollie}
                disabled={!!creando || !email || !cifraVale || (mollie.metodos !== null && !cabenMollie.length)}
                className={`${BOTON} disabled:opacity-50`}
              >
                {creando === 'mollie' ? <Loader2 size={13} className="animate-spin" /> : null}
                Crear enlace
              </button>
            </Opcion>
          ) : null}
        </div>

        <button
          type="button"
          onClick={abrirNuestro}
          aria-expanded={nuestroAbierto}
          className="mt-2.5 inline-flex items-center gap-1 text-left text-[12.5px] text-[#6B7384] hover:text-[#0B1020]"
        >
          ¿No se lo aprueban? Pago adelantado y el resto a plazos
          <ChevronDown size={13} className={nuestroAbierto ? 'rotate-180' : ''} />
        </button>
        {nuestroAbierto ? (
          <div className="mt-2 rounded-[10px] border border-[#E6E8EE] bg-white px-3.5 py-3">
            <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
              <Campo titulo="Precio total">
                <CajaEuros valor={cifraNuestra} cambiar={setCifraNuestra} etiqueta="Total a plazos con nosotros, en euros" />
              </Campo>
              <Campo titulo="Pago adelantado, hoy">
                {isAdmin ? (
                  <CajaEuros valor={cifraHoy} cambiar={setCifraHoy} etiqueta="Pago adelantado de hoy, en euros" />
                ) : (
                  <span className="inline-flex h-9 items-center text-[15px] font-semibold tabular-nums text-[#0B1020]">{euros(PLAZOS_HOY_CENTS)}</span>
                )}
              </Campo>
              <Campo titulo="El resto">
                <select
                  value={despues}
                  onChange={(e) => setDespues(Number(e.target.value))}
                  aria-label="En cuántos meses el resto"
                  className="h-9 rounded-md border border-[#D3D8E2] bg-white px-2 text-[14px] text-[#0B1020]"
                >
                  {DESPUES.map((n) => (
                    <option key={n} value={n}>
                      {n === 1 ? 'En 1 mes' : `En ${n} meses`}
                    </option>
                  ))}
                </select>
              </Campo>
              <button onClick={crearNuestro} disabled={!!creando || !email || !nuestraVale} className={`${BOTON} disabled:opacity-50`}>
                {creando === 'plazos' ? <Loader2 size={13} className="animate-spin" /> : null}
                Crear enlace
              </button>
            </div>
            <p className={`${META} mt-2.5`}>
              {nuestraVale ? `${textoPlan(planNuestro)}, uno cada mes. ` : 'Lo de hoy tiene que ser menos que el total. '}
              Entra en la escuela hoy, pone su método de pago una sola vez y el resto se cobra solo. Lo de hoy son siempre 400 €, y lo demás en los menos meses posibles: si un mes no paga, lo reclamamos nosotros.
            </p>
          </div>
        ) : null}
      </div>
    )
  }

  const { url, dias, tipo, importe, opciones, yaAlumna } = hecho
  const queEs =
    tipo === 'plazos'
      ? `con pago adelantado: ${textoPlan(planDe(opciones))}`
      : tipo === 'mollie'
        ? `de ${euros(importe)} para financiar: en la página se elige cómo y, si lo aprueban, entra hoy`
        : `de ${euros(importe)}: de una vez o en varias con Klarna o Scalapay`
  const num = numeroWhatsApp(telefono)
  const textoWa = encodeURIComponent(
    `Hola${nombre ? ` ${nombre}` : ''}, aquí tienes tu enlace para apuntarte a la formación${
      tipo === 'plazos'
        ? ` a plazos (${textoPlan(planDe(opciones))}: lo demás se cobra solo cada mes)`
        : tipo === 'mollie'
          ? ` (${euros(importe)}: entras hoy y pagas después o en varias veces; lo eliges en la página)`
          : ` (${euros(importe)}; en la página puedes pagarlo de una vez, o en 3 o 4 veces con Klarna o Scalapay)`
    }: ${url}`
  )

  return (
    <div className="w-full rounded-md border border-[#E5E7EB] px-3 py-2.5 space-y-2">
      {yaAlumna ? (
        <p className="text-[12.5px] text-[#8A6A2A] bg-[#FFFBF2] rounded-md px-2.5 py-1.5">
          Esta persona ya es alumna. Si ya pagó la formación, al abrir el enlace no se le cobra: le sale que ya está matriculada.
        </p>
      ) : null}
      <p className={META}>
        Enlace <strong className="text-gray-900 font-semibold">{queEs}</strong>, con sus datos puestos. Vale {dias} días.{' '}
        {tipo === 'plazos'
          ? 'Con el primer pago entra en la escuela; los otros se cobran solos cada mes y al último se acaba.'
          : 'Al pagar se le crea la cuenta y le llega la factura.'}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <input readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="flex-1 min-w-[180px] h-8 text-[12.5px] border border-[#E5E7EB] rounded-md px-2.5 text-gray-700" />
        <button onClick={() => navigator.clipboard.writeText(url).then(() => toast.success('Copiado'))} className={BOTON}>
          <Copy size={13} /> Copiar
        </button>
        {num ? (
          <a href={`https://wa.me/${num}?text=${textoWa}`} target="_blank" rel="noreferrer" className={BOTON_PRINCIPAL}>
            Mandar por WhatsApp
          </a>
        ) : null}
      </div>
      <button onClick={() => setHecho(null)} className="text-[12px] text-gray-400 hover:text-gray-700 underline underline-offset-2">
        Crear otro enlace
      </button>
    </div>
  )
}

/** El plan que devuelve el servidor, pago a pago. */
function planDe(opciones: CondicionesPlazos[]): number[] {
  const o = opciones[0]
  return o ? o.pagos || repartir(o.total_cents, o.cuotas) : []
}

function Campo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col items-start gap-1">
      <span className="text-[13px] font-medium text-[#0B1020]">{titulo}</span>
      {children}
    </label>
  )
}

/** Una forma de pagar: qué es, qué ve la persona y su botón. */
function Opcion({ titulo, texto, children }: { titulo: string; texto: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-3.5 py-3">
      <div className="min-w-[200px] flex-1">
        <p className="text-[14px] font-semibold text-[#0B1020]">{titulo}</p>
        <p className={`${META} mt-0.5`}>{texto}</p>
      </div>
      {children}
    </div>
  )
}

function CajaEuros({ valor, cambiar, etiqueta }: { valor: string; cambiar: (v: string) => void; etiqueta: string }) {
  return (
    <span className="inline-flex h-9 items-center gap-1 rounded-md border border-[#D3D8E2] bg-white px-2.5 focus-within:border-[#0B1020]">
      <input
        value={valor}
        onChange={(e) => cambiar(e.target.value)}
        onFocus={(e) => e.currentTarget.select()}
        inputMode="decimal"
        aria-label={etiqueta}
        className="w-16 bg-transparent text-[15px] font-semibold tabular-nums text-[#0B1020] outline-none"
      />
      <span className="text-[13.5px] text-[#6B7384]">€</span>
    </span>
  )
}

/** Lo que hace cada una, solo de las que están activas. */
function textoMollie(nombres: string[]): string {
  const hay = (n: string) => nombres.some((x) => x.toLowerCase().includes(n))
  const trozos = [
    hay('in3') ? 'in3: 3 pagos, para quien vive en Países Bajos' : '',
    hay('riverty') ? 'Riverty: paga todo a los 30 días' : '',
  ].filter(Boolean)
  return `${trozos.join('. ') || 'Elige cómo en la página'}. Si se lo aprueban, entra hoy.`
}
