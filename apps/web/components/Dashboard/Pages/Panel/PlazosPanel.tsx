'use client'

/**
 * Estadísticas → Pagos a plazos (20/10/2026): "una parte de pagos aplazados,
 * en qué punto están del pago… quién tiene un pago aplazado de los alumnos".
 *
 * Cada plan propio (3 o 4 pagos, apps/api/src/services/payments/plazos.py):
 * en qué pago va, cuánto lleva y cuánto falta, el próximo cobro, si el último
 * falló y por qué, y si Stripe tiene puesto el calendario que corta la
 * suscripción en el último pago. Debajo, las plazas reservadas con señal a las
 * que les falta el resto. Solo administradores (es dinero).
 */

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import {
  anularCobro,
  cambiarSinPausa,
  cobrarLoQueFalta,
  comprobarTodosLosPlazos,
  getPlazos,
  guardarReglaPlazos,
  mandarCorreoCobro,
  pagadoFuera,
  type ListaPlazos,
  type PlanEnLista,
  type ReglaPlazos,
} from '@services/stats/kpis'
import { comprobarPlazos, getReservas, type Reserva } from '@services/stats/contactos'
import { euros } from '@services/stats/school'
import { numeroWhatsApp } from '@/lib/nawar/telefono'
import EnlaceCuota from './EnlaceCuota'
import { Loader2, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import FichaCliente from './Ficha'
import { confirmar } from '@/lib/nawar/confirmar'
import { BOTON, BOTON_PRINCIPAL, ENLACE, Estado, META, Meta, Plegable, Seccion, TARJETA, type Tono } from './ui'

const TONO: Record<string, Tono> = { fallido: 'rojo', activo: 'azul', completado: 'verde', cancelado: 'gris' }

const fecha = (iso: string) =>
  iso
    ? new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Amsterdam' })
    : ''

/** La cuota que toca en el pago `n` (1, 2…): los céntimos que sobran van en las primeras. */
function cuotaDel(plan: PlanEnLista, n: number): number {
  const base = Math.floor(plan.total_cents / plan.cuotas)
  const resto = plan.total_cents - base * plan.cuotas
  return n <= resto ? base + 1 : base
}

function Cifra({ titulo, valor, sub, alerta }: { titulo: string; valor: string; sub?: string; alerta?: boolean }) {
  return (
    <div className={`${TARJETA} px-4 py-3.5 min-w-0`}>
      <p className="text-[12px] font-medium text-[#6B7280]">{titulo}</p>
      <p className={`mt-1 text-[26px] font-semibold leading-none tabular-nums ${alerta ? 'text-red-700' : 'text-gray-900'}`}>{valor}</p>
      {sub ? <p className={`${META} mt-1.5 leading-snug`}>{sub}</p> : null}
    </div>
  )
}

const dia = (d: string) =>
  d ? new Date(`${d}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Amsterdam' }) : ''

/** El día de un correo (fecha ISO con hora). */
const diaCorreo = (iso: string) =>
  iso ? new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Amsterdam' }) : ''

function masDias(d: string, n: number): string {
  const f = new Date(`${d}T12:00:00Z`)
  f.setUTCDate(f.getUTCDate() + n)
  return f.toISOString().slice(0, 10)
}

/** ¿Tiene este plan algo que hacer? Debe una cuota, Stripe lo cortó o el cobro falló. */
export function necesitaAlgo(p: PlanEnLista): boolean {
  return !!p.pausa?.debe || !!p.cortado || p.estado === 'fallido'
}

/** Una frase con lo que pasa ahora con este plan. */
function queLePasa(p: PlanEnLista): { texto: string; tono: Tono } {
  const falta = p.cuotas - p.cuotas_pagadas
  if (p.estado === 'completado') return { texto: 'Pagado entero', tono: 'verde' }
  if (p.pausa?.debe) return { texto: `Debe el pago ${p.cuotas_pagadas + 1} de ${p.cuotas}`, tono: 'rojo' }
  if (p.cortado) return { texto: `Cortado en Stripe: faltan ${falta} ${falta === 1 ? 'pago' : 'pagos'}`, tono: 'rojo' }
  if (p.estado === 'fallido') return { texto: 'Cobro fallido', tono: 'rojo' }
  if (p.en_camino) return { texto: 'Cobro en camino', tono: 'ambar' }
  return { texto: 'Al día', tono: 'azul' }
}

/** Los pagos uno a uno: hecho (con su día), el que se debe, y los que vienen. */
function Cuotas({ plan }: { plan: PlanEnLista }) {
  const pagos = [...(plan.pagos || [])].sort((a, b) => a.numero - b.numero)
  const debe = !!plan.pausa?.debe || plan.estado === 'fallido'
  return (
    <div className="flex flex-wrap gap-1.5">
      {Array.from({ length: plan.cuotas }, (_, i) => {
        const n = i + 1
        const hecho = pagos[i]
        let clase = 'border-[#E6E8EE] text-[#8A93A3]'
        let texto = ''
        if (hecho) {
          clase = 'border-[#BBE5CB] bg-[#F1FAF4] text-[#14532D]'
          texto = `✓ ${diaCorreo(hecho.fecha)}${hecho.fuera ? ' · fuera de Stripe' : ''}`
        } else if (n === plan.cuotas_pagadas + 1 && plan.en_camino) {
          clase = 'border-[#EBD9B0] bg-[#FFFBF2] text-[#8A6A2A]'
          texto = 'en camino'
        } else if (n === plan.cuotas_pagadas + 1 && debe) {
          clase = 'border-[#F3C5C1] bg-[#FDF3F2] text-[#9B2C24]'
          texto = 'sin pagar'
        } else if (plan.cortado) {
          texto = 'no se cobra solo'
        } else if (n === plan.cuotas_pagadas + 1 && plan.proximo_cobro) {
          texto = `se cobra el ${diaCorreo(plan.proximo_cobro)}`
        } else {
          texto = 'más adelante'
        }
        return (
          <span key={n} className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[12.5px] tabular-nums ${clase}`}>
            <span className="font-semibold">Pago {n}</span>
            <span>{euros(cuotaDel(plan, n))}</span>
            <span className="opacity-80">· {texto}</span>
          </span>
        )
      })}
    </div>
  )
}

/** Los correos de cobro que le han llegado de verdad, con su día, y el siguiente. */
function Correos({ plan, recordatorios }: { plan: PlanEnLista; recordatorios: boolean }) {
  const lista = plan.correos || []
  const desde = plan.pausa?.sin_pagar_desde || ''
  let siguiente = ''
  if (plan.pausa?.debe && recordatorios && !plan.pausa?.sin_pausa && desde) {
    const tiene = (q: string) => lista.some((c) => c.que.startsWith(q))
    if (!tiene('Último aviso') && !tiene('Recordatorio')) siguiente = `Recordatorio el ${dia(masDias(desde, 3))}`
    else if (!tiene('Último aviso')) siguiente = `Último aviso el ${dia(masDias(desde, 7))}`
  }
  if (!lista.length && !plan.pausa?.debe && !necesitaAlgo(plan)) return null
  return (
    <div className="text-[13px] text-gray-700">
      <span className="text-[#8A93A3]">Correos de cobro: </span>
      {lista.length ? (
        lista.map((c, i) => (
          <span key={i} title={c.asunto}>
            {i ? ' · ' : ''}
            <span className="tabular-nums">{diaCorreo(c.fecha)}</span> {c.que}{' '}
            {c.entrega_texto ? (
              <span className={c.entrega_mala ? 'text-red-700 font-semibold' : c.entrega ? 'text-[#15803D]' : 'text-[#8A93A3]'}>
                ({c.entrega_texto.toLowerCase()})
              </span>
            ) : c.ok ? null : (
              <span className="text-red-700"> (no salió)</span>
            )}
          </span>
        ))
      ) : (
        <span>ninguno todavía</span>
      )}
      {siguiente ? <span className="text-[#8A93A3]"> · siguiente: {siguiente}</span> : null}
      {plan.pausa?.debe && plan.pausa?.sin_pausa ? <span className="text-[#8A93A3]"> · sin recordatorios (acordado con el equipo)</span> : null}
    </div>
  )
}

const CORREOS_A_MANO: { paso: 1 | 2 | 3; nombre: string; que: string }[] = [
  { paso: 1, nombre: 'No hemos podido cobrar', que: 'el del día del fallo: «No hemos podido cobrar tu pago»' },
  { paso: 2, nombre: 'Recordatorio', que: 'el del día 3: «Tu pago sigue pendiente»' },
  { paso: 3, nombre: 'Último aviso', que: 'el del día 7, más firme' },
]

/** «Mandar un correo» (04/12/2026): los tres correos de cobro, cuando lo
 * decida el equipo. Primero «Mandármelo a mí» para verlo; luego a la persona.
 * Sale en «Correos de cobro» de arriba y la escuela no lo repite sola. */
function CorreoAMano({ plan, onHecho }: { plan: PlanEnLista; onHecho: (d: ListaPlazos) => void }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const [abierto, setAbierto] = useState(false)
  const [paso, setPaso] = useState<1 | 2 | 3>(1)
  const [haciendo, setHaciendo] = useState(false)
  if (plan.cuotas_pagadas >= plan.cuotas || !plan.email) return null
  const lista = plan.correos || []
  const yaMandado = (p: number) => lista.some((c) => c.que.startsWith(CORREOS_A_MANO[p - 1].nombre))
  const conBoton = !!(plan.pausa?.debe && plan.pausa?.pagar_url) || (plan.cobros || []).some((c) => c.estado === 'abierta' && c.url)

  function abrir() {
    setPaso(!yaMandado(1) ? 1 : !yaMandado(2) ? 2 : 3)
    setAbierto(true)
  }

  async function mandar(prueba: boolean) {
    const c = CORREOS_A_MANO[paso - 1]
    if (!prueba) {
      const ok = await confirmar(
        `¿Mandar «${c.nombre}» a ${plan.nombre || plan.email} (${plan.email})?${yaMandado(paso) ? ' Ya le llegó uno igual antes.' : ''}`,
        { boton: 'Mandar el correo' },
      )
      if (!ok) return
    }
    setHaciendo(true)
    const r = await mandarCorreoCobro(org?.id, plan.id, paso, prueba, accessToken)
    setHaciendo(false)
    if (!r.ok || !r.datos) {
      toast.error(r.error || 'No se ha podido mandar el correo', { duration: 9000 })
      return
    }
    onHecho(r.datos)
    if (prueba) toast.success(`Te lo hemos mandado a ti (${r.datos.correo?.a || 'tu correo'}) para que lo veas`)
    else {
      setAbierto(false)
      toast.success(`Correo mandado a ${plan.email}`)
    }
  }

  if (!abierto) {
    return (
      <button onClick={abrir} className={ENLACE}>
        Mandar un correo
      </button>
    )
  }
  return (
    <div className="w-full rounded-lg border border-[#E6E8EE] bg-[#F7F8FA] p-3 space-y-2.5">
      <p className="text-[13px] font-semibold text-gray-900">¿Qué correo le mandas?</p>
      <div className="space-y-1.5">
        {CORREOS_A_MANO.map((c) => (
          <label key={c.paso} className="flex items-start gap-2 text-[13px] text-gray-800 cursor-pointer">
            <input type="radio" name={`correo-${plan.id}`} checked={paso === c.paso} onChange={() => setPaso(c.paso)} className="mt-0.5" />
            <span>
              <span className="font-semibold text-gray-900">{c.nombre}</span> · {c.que}
              {yaMandado(c.paso) ? <span className="text-[#8A93A3]"> · ya le llegó uno</span> : null}
            </span>
          </label>
        ))}
      </div>
      <p className="text-[12.5px] text-[#4B5565]">
        {conBoton
          ? 'Lleva el botón para pagar lo que debe.'
          : 'Ojo: ahora mismo no hay enlace para pagar, así que el correo sale sin botón. Si Stripe cortó el plan, crea antes el enlace con «Cobrar lo que falta».'}
      </p>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => mandar(true)} disabled={haciendo} className={`${BOTON} disabled:opacity-50`}>
          Mandármelo a mí para verlo
        </button>
        <button onClick={() => mandar(false)} disabled={haciendo} className={`${BOTON_PRINCIPAL} disabled:opacity-50`}>
          {haciendo ? 'Mandando…' : `Mandárselo a ${plan.nombre?.split(' ')[0] || 'la persona'}`}
        </button>
        <button onClick={() => setAbierto(false)} className={BOTON}>
          Cancelar
        </button>
      </div>
    </div>
  )
}

/** «Ya ha pagado por otro sitio»: transferencia, Tikkie, en mano… */
function PagadoFuera({ plan, onHecho }: { plan: PlanEnLista; onHecho: (d: ListaPlazos) => void }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const [abierto, setAbierto] = useState(false)
  const [nota, setNota] = useState('')
  const [guardando, setGuardando] = useState(false)
  if (plan.cuotas_pagadas >= plan.cuotas) return null
  const n = plan.cuotas_pagadas + 1

  async function guardar() {
    setGuardando(true)
    const r = await pagadoFuera(org?.id, plan.id, nota, accessToken)
    setGuardando(false)
    if (!r.ok || !r.datos) {
      toast.error(r.error || 'No se ha podido apuntar')
      return
    }
    setAbierto(false)
    onHecho(r.datos)
    if (r.datos.aviso) toast.error(r.datos.aviso, { duration: 9000 })
    else toast.success(`Pago ${n} apuntado como pagado`)
  }

  if (!abierto) {
    return (
      <button onClick={() => setAbierto(true)} className={ENLACE}>
        Ya ha pagado por otro sitio
      </button>
    )
  }
  return (
    <div className="w-full rounded-lg border border-[#E6E8EE] bg-[#F7F8FA] p-3 space-y-2">
      <p className="text-[13px] text-gray-900">
        Se apunta el pago {n} ({euros(cuotaDel(plan, n))}) como pagado.
        {plan.pausa?.debe ? ' En Stripe, su factura queda como pagada fuera de Stripe, para que no se le cobre otra vez.' : ''}
        {plan.cortado ? '' : ' Los pagos siguientes se siguen cobrando solos.'}
      </p>
      <input
        value={nota}
        onChange={(e) => setNota(e.target.value)}
        placeholder="¿Cómo pagó? Transferencia, Tikkie… (opcional)"
        className="w-full rounded-lg border border-[#E6E8EE] bg-white px-3 py-2 text-[13px]"
      />
      <div className="flex gap-2">
        <button onClick={guardar} disabled={guardando} className={`${BOTON_PRINCIPAL} disabled:opacity-50`}>
          {guardando ? 'Apuntando…' : 'Apuntar como pagado'}
        </button>
        <button onClick={() => setAbierto(false)} className={BOTON}>
          Cancelar
        </button>
      </div>
    </div>
  )
}

function listaPagos(n: number[]) {
  if (n.length === 1) return `el pago ${n[0]}`
  return `los pagos ${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}`
}

/** «Cobrar lo que falta» (03/12/2026): Stripe cortó la suscripción y los pagos
 * que faltan ya no se cobran solos. Una factura suelta en Stripe con su página
 * para pagar; Stripe no le manda ningún correo: el enlace se copia o se manda
 * por WhatsApp. El pago que ya debe tiene su propio enlace y no entra. */
function CobrarLoQueFalta({ plan, onHecho }: { plan: PlanEnLista; onHecho: (d: ListaPlazos) => void }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const [abierto, setAbierto] = useState(false)
  const [haciendo, setHaciendo] = useState(false)
  const faltan = plan.sin_enlace || []
  const abiertos = (plan.cobros || []).filter((c) => c.estado === 'abierta')
  if (!plan.cortado || (!faltan.length && !abiertos.length)) return null
  const importe = (n: number[]) => n.reduce((t, x) => t + cuotaDel(plan, x), 0)

  async function crear(todas: boolean) {
    setHaciendo(true)
    const r = await cobrarLoQueFalta(org?.id, plan.id, todas, accessToken)
    setHaciendo(false)
    if (!r.ok || !r.datos) {
      toast.error(r.error || 'Stripe no ha dejado crear el enlace', { duration: 9000 })
      return
    }
    setAbierto(false)
    onHecho(r.datos)
    toast.success('Enlace creado: cópialo o mándaselo por WhatsApp')
  }

  async function anular(factura: string) {
    const ok = await confirmar('¿Anular este enlace? Ya no se podrá pagar con él. Luego puedes crear otro.', { boton: 'Anular el enlace' })
    if (!ok) return
    setHaciendo(true)
    const r = await anularCobro(org?.id, plan.id, factura, accessToken)
    setHaciendo(false)
    if (!r.ok || !r.datos) {
      toast.error(r.error || 'No se ha podido anular')
      return
    }
    onHecho(r.datos)
    toast.success('Enlace anulado')
  }

  return (
    <div className="w-full space-y-2">
      {abiertos.map((c) => (
        <div key={c.factura} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
          <span className="text-gray-900">
            Enlace para {listaPagos(c.pagos)} · {euros(c.importe_cents)}
            <span className="text-[#8A93A3]"> · sin pagar{c.at ? `, creado el ${fecha(c.at)}` : ''}{c.por ? ` por ${c.por}` : ''}</span>
          </span>
          <EnlaceCuota url={c.url} nombre={plan.nombre} telefono={plan.telefono} que={listaPagos(c.pagos)} />
          <button onClick={() => anular(c.factura)} disabled={haciendo} className={`${ENLACE} disabled:opacity-50`}>
            Anular
          </button>
        </div>
      ))}
      {faltan.length ? (
        abierto ? (
          <div className="rounded-lg border border-[#E6E8EE] bg-[#F7F8FA] p-3 space-y-2">
            <p className="text-[13px] text-gray-900 leading-relaxed">
              Se crea en Stripe un enlace para pagar con tarjeta, iDEAL o Bancontact. Stripe no le manda nada: tú le pasas el enlace.
              {plan.pausa?.debe ? ' El pago que ya debe tiene su propio enlace (arriba) y no entra aquí.' : ''}
            </p>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => crear(false)} disabled={haciendo} className={`${BOTON} disabled:opacity-50`}>
                Solo {listaPagos(faltan.slice(0, 1))} · {euros(importe(faltan.slice(0, 1)))}
              </button>
              {faltan.length > 1 ? (
                <button onClick={() => crear(true)} disabled={haciendo} className={`${BOTON_PRINCIPAL} disabled:opacity-50`}>
                  Todo de una vez: {listaPagos(faltan)} · {euros(importe(faltan))}
                </button>
              ) : null}
              <button onClick={() => setAbierto(false)} className={BOTON}>
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setAbierto(true)} className={`${BOTON_PRINCIPAL}`}>
            Cobrar lo que falta
          </button>
        )
      ) : null}
    </div>
  )
}

/** Lo que dice la regla de los plazos sin pagar de este plan (pausa.py). */
function LineaPausa({ plan, activa, onCambio }: { plan: PlanEnLista; activa: boolean; onCambio: (p: PlanEnLista) => void }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const [guardando, setGuardando] = useState(false)
  const p = plan.pausa
  if (!p?.debe) return null

  async function exentar(valor: boolean) {
    setGuardando(true)
    const r = await cambiarSinPausa(org?.id, plan.id, valor, accessToken)
    setGuardando(false)
    if (!r.ok || !r.datos) {
      toast.error(r.error || 'No se ha podido guardar')
      return
    }
    const nuevo = r.datos.planes.find((x) => x.id === plan.id)
    if (nuevo) onCambio(nuevo)
  }

  let texto = ''
  let rojo = false
  if (p.sin_pausa) texto = 'No se le pausa el acceso (acordado con el equipo).'
  else if (p.nota) texto = p.nota
  else if (p.en_pausa) {
    texto = `Acceso en pausa desde el ${dia(p.pausa_el)}: no puede abrir la formación ni las clases hasta que pague.`
    rojo = true
  } else if (p.cumple) texto = `Con la regla encendida, tendría el acceso en pausa desde el ${dia(p.pausa_el)}.`
  else texto = activa ? `Se pausa el ${dia(p.pausa_el)} si no paga.` : `Con la regla encendida, se pausaría el ${dia(p.pausa_el)} si no paga.`

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <p className={`text-[13px] ${rojo ? 'text-red-700 font-medium' : 'text-gray-700'}`}>{texto}</p>
      <button onClick={() => exentar(!p.sin_pausa)} disabled={guardando} className={`${ENLACE} disabled:opacity-50`}>
        {p.sin_pausa ? 'Volver a aplicar la regla' : 'No pausar a esta persona'}
      </button>
    </div>
  )
}

/** El interruptor de la regla, con sus días y a quién afectaría hoy. */
function ReglaPausa({ regla, onCambio }: { regla: ReglaPlazos; onCambio: (d: ListaPlazos) => void }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const [dias, setDias] = useState(regla.dias)
  const [guardando, setGuardando] = useState(false)
  useEffect(() => setDias(regla.dias), [regla.dias])

  async function guardar(datos: { activa?: boolean; dias?: number; recordatorios?: boolean }) {
    setGuardando(true)
    const r = await guardarReglaPlazos(org?.id, datos, accessToken)
    setGuardando(false)
    if (!r.ok || !r.datos) {
      toast.error(r.error || 'No se ha podido guardar')
      return
    }
    onCambio(r.datos)
    toast.success(
      datos.recordatorios !== undefined
        ? datos.recordatorios
          ? 'Recordatorios de pago encendidos'
          : 'Recordatorios de pago apagados'
        : datos.activa === undefined
          ? 'Guardado'
          : datos.activa
            ? 'Regla encendida'
            : 'Regla apagada'
    )
  }

  async function cambiarInterruptor() {
    if (!regla.activa && regla.afectaria > 0) {
      const ok = await confirmar(
        `Hoy dejaría con el acceso en pausa a ${regla.afectaria} ${regla.afectaria === 1 ? 'persona' : 'personas'}. Antes se le pregunta a Stripe por si alguien ya ha pagado. A quien quede en pausa le llegará un correo mañana por la mañana.`,
        { boton: 'Encender la regla' }
      )
      if (!ok) return
    }
    guardar({ activa: !regla.activa })
  }

  const cambiado = dias !== regla.dias
  return (
    <Seccion titulo="Cuando un pago no entra">
      <div className={`${TARJETA} px-4 py-4 space-y-3`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 max-w-[620px]">
            <p className="text-[14px] font-semibold text-gray-900">Pausar el acceso si una cuota sigue sin pagar</p>
            <p className="text-[13px] text-gray-700 mt-1 leading-relaxed">
              A los {regla.dias} días de un cobro que no entra, la persona deja de poder abrir la formación y las clases en directo (la
              comunidad y los mensajes, sí). En cuanto paga, el acceso vuelve solo. Nunca al equipo.
            </p>
          </div>
          <button
            onClick={cambiarInterruptor}
            disabled={guardando}
            role="switch"
            aria-checked={regla.activa}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
              regla.activa ? 'bg-[#16A34A]' : 'bg-[#D1D5DB]'
            }`}
          >
            <span className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${regla.activa ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
            <span className="sr-only">{regla.activa ? 'Apagar la regla' : 'Encender la regla'}</span>
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-gray-700">
          <span>Días de margen</span>
          <input
            type="number"
            min={regla.dias_min}
            max={regla.dias_max}
            value={dias}
            onChange={(e) => setDias(Math.max(regla.dias_min, Math.min(regla.dias_max, Number(e.target.value) || regla.dias_min)))}
            className="w-16 rounded-lg border border-[#E6E8EE] px-2 py-1 text-[13px] tabular-nums"
          />
          {cambiado ? (
            <button onClick={() => guardar({ dias })} disabled={guardando} className={BOTON}>
              Guardar
            </button>
          ) : null}
          <span className={META}>de {regla.dias_min} a {regla.dias_max}</span>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-3 border-t border-[#E6E8EE] pt-3">
          <div className="min-w-0 max-w-[620px]">
            <p className="text-[14px] font-semibold text-gray-900">Correos para que pague</p>
            <p className="text-[13px] text-gray-700 mt-1 leading-relaxed">
              El mismo día le llega «No hemos podido cobrar tu pago». Si sigue sin pagar, a los 3 días un recordatorio y a los 7 días un
              último aviso, más firme{regla.activa ? ', con el día en que su acceso queda en pausa' : ''}. Todos con el botón para pagar.
              Se paran en cuanto paga.
            </p>
            <Link href="/dash/avisos?tab=automaticos" className={`${BOTON} mt-2 inline-flex`}>
              Ver cómo son los correos →
            </Link>
          </div>
          <button
            onClick={() => guardar({ recordatorios: !(regla.recordatorios ?? true) })}
            disabled={guardando}
            role="switch"
            aria-checked={regla.recordatorios ?? true}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
              regla.recordatorios ?? true ? 'bg-[#16A34A]' : 'bg-[#D1D5DB]'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${regla.recordatorios ?? true ? 'translate-x-[22px]' : 'translate-x-0.5'}`}
            />
            <span className="sr-only">{regla.recordatorios ?? true ? 'Apagar los recordatorios' : 'Encender los recordatorios'}</span>
          </button>
        </div>
        <p className={`text-[13px] ${regla.activa && regla.en_pausa ? 'text-red-700 font-medium' : 'text-gray-900'}`}>
          {regla.activa
            ? regla.en_pausa
              ? `En pausa ahora: ${regla.en_pausa} ${regla.en_pausa === 1 ? 'persona' : 'personas'} (mira abajo quién).`
              : 'En pausa ahora: nadie.'
            : `Apagada. Si estuviera encendida, hoy afectaría a ${regla.afectaria} ${regla.afectaria === 1 ? 'persona' : 'personas'}.`}
        </p>
      </div>
    </Seccion>
  )
}

function FilaPlan({
  plan,
  activa,
  recordatorios,
  onAbrir,
  onCambio,
  onLista,
}: {
  plan: PlanEnLista
  activa: boolean
  recordatorios: boolean
  onAbrir: () => void
  onCambio: (p: PlanEnLista) => void
  onLista: (d: ListaPlazos) => void
}) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const [comprobando, setComprobando] = useState(false)
  const num = numeroWhatsApp(plan.telefono)
  const que = queLePasa(plan)
  const falta = plan.cuotas - plan.cuotas_pagadas

  async function comprobar() {
    setComprobando(true)
    const r = await comprobarPlazos(org?.id, plan.id, accessToken)
    setComprobando(false)
    if (!r.ok || !r.plan) {
      toast.error(r.error || 'No se ha podido comprobar')
      return
    }
    const antes = plan.cuotas_pagadas
    onCambio(plan)
    toast.success(r.plan.cuotas_pagadas > antes ? 'Stripe dice que ha pagado: apuntado' : 'Comprobado con Stripe: no le consta ningún pago nuevo')
  }

  // Lo que pasa ahora, en una frase.
  let frase = ''
  let fraseRoja = false
  if (plan.estado === 'completado') frase = `Pagó los ${plan.cuotas} pagos: ${euros(plan.pagado_cents)}.`
  else if (plan.en_camino && !plan.pausa?.debe)
    frase = `El pago ${plan.cuotas_pagadas + 1} está en camino: es una domiciliación bancaria y tarda unos días en llegar.`
  else if (plan.fallo) {
    frase = plan.fallo
    fraseRoja = true
  }
  if (plan.cortado) {
    frase = `${frase ? `${frase} ` : ''}Stripe ha cortado la suscripción: ${falta === 1 ? 'el pago que falta ya no se cobra solo' : `los ${falta} pagos que faltan (${euros(plan.pendiente_cents)}) ya no se cobran solos`}.`
    fraseRoja = true
  }
  if (!frase && plan.proximo_cobro)
    frase = `Próximo cobro el ${fecha(plan.proximo_cobro)}: ${euros(cuotaDel(plan, plan.cuotas_pagadas + 1))}.`

  return (
    <div className="px-4 py-3.5 space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <button onClick={onAbrir} className="text-left min-w-0">
          <span className="text-[14.5px] font-semibold text-gray-900 hover:underline">{plan.nombre || plan.email}</span>
          {plan.fuera_de_metricas ? <span className={`${META} ml-2`}>fuera de los números (prueba)</span> : null}
        </button>
        <Estado tono={que.tono}>{que.texto}</Estado>
      </div>
      <Meta partes={[plan.email, plan.telefono, `${euros(plan.pagado_cents)} de ${euros(plan.total_cents)}`, plan.creado_por ? `enlace de ${plan.creado_por}` : '']} />
      <Cuotas plan={plan} />
      {frase ? <p className={`text-[13px] ${fraseRoja ? 'text-red-700' : 'text-gray-700'}`}>{frase}</p> : null}
      <Correos plan={plan} recordatorios={recordatorios} />
      <LineaPausa plan={plan} activa={activa} onCambio={onCambio} />
      <CobrarLoQueFalta plan={plan} onHecho={onLista} />
      {plan.estado !== 'completado' && plan.estado !== 'cancelado' && !plan.calendario ? (
        <p className="text-[12.5px] text-[#8A6A2A]">
          Stripe aún no tiene el calendario que corta los cobros en el pago {plan.cuotas}. La escuela lo vuelve a poner cada día.
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-0.5">
        {plan.estado !== 'completado' ? (
          <button onClick={comprobar} disabled={comprobando} className={`${ENLACE} disabled:opacity-50`}>
            {comprobando ? 'Preguntando a Stripe…' : 'Comprobar con Stripe'}
          </button>
        ) : null}
        {plan.pausa?.debe ? <EnlaceCuota url={plan.pausa.pagar_url} nombre={plan.nombre} telefono={plan.telefono} /> : null}
        {num ? (
          <a href={`https://wa.me/${num}`} target="_blank" rel="noreferrer" className={ENLACE}>
            WhatsApp
          </a>
        ) : null}
        {necesitaAlgo(plan) ? <PagadoFuera plan={plan} onHecho={onLista} /> : null}
        {necesitaAlgo(plan) ? <CorreoAMano plan={plan} onHecho={onLista} /> : null}
        <span className={META}>{plan.sincronizado_at ? `Comprobado con Stripe el ${fecha(plan.sincronizado_at)}` : 'Aún sin comprobar con Stripe'}</span>
      </div>
    </div>
  )
}

export default function PlazosPanel() {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const [datos, setDatos] = useState<ListaPlazos | null>(null)
  const [reservas, setReservas] = useState<Reserva[]>([])
  const [error, setError] = useState('')
  const [comprobando, setComprobando] = useState(false)
  const [abierta, setAbierta] = useState<string | null>(null)
  const [verAcabados, setVerAcabados] = useState(false)

  const cargar = useCallback(async () => {
    if (!org?.id || !accessToken) return
    const [p, r] = await Promise.all([getPlazos(org.id, accessToken), getReservas(org.id, accessToken)])
    if (p.ok && p.datos) setDatos(p.datos)
    else setError(p.error || 'No se han podido leer los planes')
    setReservas((r.datos?.reservas || []).filter((x) => x.estado === 'abierta' && x.pagado_cents > 0))
  }, [org?.id, accessToken])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function comprobarTodos() {
    setComprobando(true)
    const r = await comprobarTodosLosPlazos(org?.id, accessToken)
    setComprobando(false)
    if (!r.ok || !r.datos) {
      toast.error(r.error || 'Stripe no ha contestado')
      return
    }
    setDatos(r.datos)
    const res = r.datos.resultado
    toast.success(
      res
        ? `Revisados ${res.revisados}: ${res.al_dia} al día, ${res.fallidos} con cobro fallido${res.errores ? `, ${res.errores} sin respuesta de Stripe` : ''}`
        : 'Comprobado con Stripe'
    )
  }

  if (!datos) {
    return error ? (
      <p className="text-[14px] text-red-700">{error}</p>
    ) : (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-gray-400" size={28} />
      </div>
    )
  }

  const t = datos.totales
  const recordatorios = datos.regla?.recordatorios ?? true
  const deben = datos.planes.filter(necesitaAlgo)
  const alDia = datos.planes.filter((p) => !necesitaAlgo(p) && (p.estado === 'activo' || p.estado === 'fallido'))
  const acabados = datos.planes.filter((p) => !necesitaAlgo(p) && !(p.estado === 'activo' || p.estado === 'fallido'))
  const fila = (p: PlanEnLista) => (
    <FilaPlan
      key={p.id}
      plan={p}
      activa={!!datos.regla?.activa}
      recordatorios={recordatorios}
      onAbrir={() => setAbierta(p.email)}
      onCambio={() => cargar()}
      onLista={setDatos}
    />
  )
  const porCobrarDeben = deben.reduce((a, p) => a + (p.pausa?.debe_cents || 0), 0)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Cifra
          titulo="Deben un pago"
          valor={String(deben.length)}
          alerta={deben.length > 0}
          sub={deben.length ? `${euros(porCobrarDeben)} sin cobrar ahora` : 'nadie'}
        />
        <Cifra titulo="Al día" valor={String(alDia.length)} sub="Stripe cobra solo cada mes" />
        <Cifra titulo="Falta por cobrar" valor={euros(t.pendiente_cents)} sub="de los planes en marcha" />
        <Cifra titulo="Pagados enteros" valor={String(t.completados)} sub={`${euros(t.cobrado_cents)} cobrado a plazos`} />
      </div>

      <Seccion
        titulo="Deben un pago"
        extra={
          <button onClick={comprobarTodos} disabled={comprobando} className={BOTON}>
            {comprobando ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} Comprobar todos con Stripe
          </button>
        }
      >
        {deben.length ? (
          <div className={`${TARJETA} divide-y divide-[#F3F4F6]`}>{deben.map(fila)}</div>
        ) : (
          <div className={`${TARJETA} px-4 py-6`}>
            <p className="text-[13.5px] text-gray-700">Nadie debe ningún pago.</p>
          </div>
        )}
        <p className={META}>
          Si te dice que ya ha pagado: pulsa «Comprobar con Stripe». Si Stripe no lo tiene (pagó por transferencia, Tikkie u otro
          sitio), «Ya ha pagado por otro sitio» lo apunta y deja la factura como pagada en Stripe para que no se le cobre otra vez.
        </p>
      </Seccion>

      <Seccion titulo="Al día">
        {alDia.length ? (
          <div className={`${TARJETA} divide-y divide-[#F3F4F6]`}>{alDia.map(fila)}</div>
        ) : (
          <div className={`${TARJETA} px-4 py-6`}>
            <p className="text-[13.5px] text-gray-700">Ahora mismo nadie está pagando a plazos al día.</p>
          </div>
        )}
      </Seccion>

      {reservas.length ? (
        <Seccion titulo="Plazas reservadas con señal (falta el resto)">
          <div className={`${TARJETA} divide-y divide-[#F3F4F6]`}>
            {reservas.map((r) => (
              <div key={r.id} className="px-4 py-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <button onClick={() => setAbierta(r.email)} className="text-[14px] font-semibold text-gray-900 hover:underline text-left">
                    {r.nombre || r.email}
                  </button>
                  <span className="text-[13px] text-gray-900 tabular-nums">
                    {euros(r.pagado_cents)} de {euros(r.total_cents)} · faltan {euros(r.pendiente_cents)}
                  </span>
                </div>
                <Meta partes={[r.email, r.telefono, r.creado_por ? `señal de ${r.creado_por}` : '', `desde el ${fecha(r.created_at)}`]} />
              </div>
            ))}
          </div>
          <p className={META}>Con la señal no entran en la escuela: entran al completar el total. El enlace por lo que falta se crea en su ficha.</p>
        </Seccion>
      ) : null}

      {acabados.length ? (
        <Seccion
          titulo="Pagados enteros"
          extra={
            <button onClick={() => setVerAcabados((v) => !v)} className={ENLACE}>
              {verAcabados ? 'Ocultar' : `Ver (${acabados.length})`}
            </button>
          }
        >
          {verAcabados ? <div className={`${TARJETA} divide-y divide-[#F3F4F6]`}>{acabados.map(fila)}</div> : null}
        </Seccion>
      ) : null}

      {datos.regla ? (
        <Plegable
          titulo="Cuando un pago no entra: correos y pausa del acceso"
          recordarComo="plazos-ajustes"
          resumen={`Correos de cobro ${recordatorios ? 'encendidos' : 'apagados'} · pausa del acceso ${datos.regla.activa ? 'encendida' : 'apagada'}`}
        >
          <ReglaPausa regla={datos.regla} onCambio={setDatos} />
        </Plegable>
      ) : null}

      {abierta ? (
        <FichaCliente
          email={abierta}
          onClose={() => {
            setAbierta(null)
            cargar()
          }}
        />
      ) : null}
    </div>
  )
}
