'use client'
/**
 * Dinero → Cobros (28/12/2026, el Panel nuevo): una fila por alumno que ha
 * pagado. Al abrirla está todo lo suyo: sus pagos uno a uno, qué hacer si uno no
 * ha entrado y la comisión del closer. Junta lo que estaba en Clientes y en Pagos
 * a plazos, con las MISMAS piezas y rutas (`FilaPlan`, comisiones.py).
 * «?ver=» abre un filtro (lo usan los enlaces del Resumen).
 */
import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { ChevronDown, Loader2, RefreshCw, Search } from 'lucide-react'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { coincide } from '@/lib/nawar/buscar'
import { confirmar } from '@lib/nawar/confirmar'
import { textoPct } from '@lib/nawar/comision'
import { comprobarTodosLosPlazos, getPlazos, type ListaPlazos, type PlanEnLista } from '@services/stats/kpis'
import { euros, fechaCorta, getClientes, marcarComision, marcarComisiones, quitarComision, type Cliente, type ComisionesCloser } from '@services/panel/panel'
import ComisionPct from '../Panel/ComisionPct'
import Ficha from '../Panel/Ficha'
import PlazasReservadas from '../Panel/PlazasReservadas'
import { FilaPlan, necesitaAlgo, queLePasa, ReglaPausa } from '../Panel/PlazosPanel'
import { BOTON, BOTON_PRINCIPAL, ENLACE, Estado, filtro, Plegable, Seccion, type Tono } from '../Panel/ui'
import { useTramos } from '../Panel/useTramos'
import { useRecordado } from '@/lib/nawar/recordado'

type Ver = 'todos' | 'debe' | 'plazos' | 'pagado' | 'comision'
type FilaCobro = { c: Cliente; plan: PlanEnLista | null }

const sinComision = (c: Cliente) => !!c.comision && !c.comision.pagada && c.comision.con_llamada
const alPlazo = (f: FilaCobro) => !!f.plan && !f.plan.cerrado && (!necesitaAlgo(f.plan) || !!f.plan.sin_tarjeta) && f.plan.estado !== 'completado' && f.plan.estado !== 'cancelado'
const FILTROS: { id: Ver; nombre: string; va: (f: FilaCobro) => boolean }[] = [
  { id: 'todos', nombre: 'Todos', va: () => true },
  { id: 'debe', nombre: 'Deben un pago', va: (f) => !!f.plan && necesitaAlgo(f.plan) && !f.plan.sin_tarjeta },
  { id: 'plazos', nombre: 'A plazos, al día', va: alPlazo },
  { id: 'pagado', nombre: 'Pagado entero', va: (f) => !f.plan || f.plan.estado === 'completado' },
  { id: 'comision', nombre: 'Comisión pendiente', va: (f) => sinComision(f.c) },
]

function estadoDe(f: FilaCobro): { texto: string; tono: Tono } {
  if (!f.plan || f.plan.estado === 'completado') return { texto: 'Pagado', tono: 'verde' }
  if (f.plan.cerrado) return { texto: 'Plan cerrado', tono: 'gris' }
  return queLePasa(f.plan)
}

/** La comisión de una venta: el %, y marcarla o quitarle la marca. */
function Comision({ c, pcts, onCambio }: { c: Cliente; pcts: number[]; onCambio: () => void }) {
  const org = useOrg() as any
  const token = (useLHSession() as any)?.data?.tokens?.access_token
  const [ocupado, setOcupado] = useState(false)
  const com = c.comision
  if (!com) return null
  if (!com.con_llamada && !com.pagada) return <p className="text-[14px] text-[#4B5565]">Compró sin llamada: no lleva comisión.</p>
  async function pagar() {
    setOcupado(true)
    const r = await marcarComision(org.id, c.email, com!.estimada_cents, token, com!.pct)
    setOcupado(false)
    if (!r.ok) return toast.error(r.error || 'No se ha podido guardar')
    toast.success('Comisión marcada como pagada')
    onCambio()
  }
  async function quitar() {
    if (!(await confirmar(`¿Quitar la marca de comisión pagada de ${c.nombre || c.email}? Vuelve a salir como pendiente.`, { boton: 'Quitar la marca' }))) return
    setOcupado(true)
    const r = await quitarComision(org.id, c.email, token)
    setOcupado(false)
    if (!r.ok) return toast.error(r.error || 'No se ha podido quitar')
    onCambio()
  }
  const quien = com.closer ? com.closer.split(/\s+/)[0] : 'Sin closer apuntado'
  return com.pagada ? (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Estado tono="verde">
        {quien}: pagada, {euros(com.pagada.importe_cents)} el {fechaCorta(com.pagada.cuando)}
      </Estado>
      <button type="button" onClick={quitar} disabled={ocupado} className={ENLACE}>
        Quitar la marca
      </button>
    </div>
  ) : (
    <div className="space-y-2.5">
      <p className="text-[14px] text-[#0B1020]">
        {quien}: <b className="font-semibold tabular-nums">{euros(com.estimada_cents)}</b>, el {textoPct(com.pct)} de {euros(com.base_cents)}
      </p>
      <ComisionPct email={c.email} com={com} pcts={pcts} onCambio={onCambio} />
      <button type="button" onClick={pagar} disabled={ocupado} className={BOTON_PRINCIPAL}>
        {ocupado ? <Loader2 size={13} className="animate-spin" /> : null} Marcar como pagada
      </button>
    </div>
  )
}

export default function Cobros() {
  const org = useOrg() as any
  const token = (useLHSession() as any)?.data?.tokens?.access_token
  const [clientes, setClientes] = useRecordado<Cliente[] | null>('cobros', null)
  const [closers, setClosers] = useRecordado<ComisionesCloser[]>('cobros-closers', [])
  const [pcts, setPcts] = useRecordado<number[]>('cobros-pcts', [10, 15, 18])
  const [plazos, setPlazos] = useRecordado<ListaPlazos | null>('cobros-plazos', null)
  const [error, setError] = useState('')
  const [ver, setVer] = useState<Ver>('todos')
  const [q, setQ] = useState('')
  const [abierto, setAbierto] = useState('')
  const [ficha, setFicha] = useState('')
  const [comprobando, setComprobando] = useState(false)

  const cargar = useCallback(async () => {
    if (!org?.id || !token) return
    const [c, p] = await Promise.all([getClientes(org.id, token), getPlazos(org.id, token)])
    if (c.ok && c.datos) {
      setClientes(c.datos.clientes)
      setClosers(c.datos.comisiones || [])
      if (c.datos.porcentajes_comision?.length) setPcts(c.datos.porcentajes_comision)
    } else setError(c.error || 'No se ha podido cargar')
    if (p.ok && p.datos) setPlazos(p.datos)
  }, [org?.id, token])
  useEffect(() => void cargar(), [cargar])
  useEffect(() => {
    const pedido = new URLSearchParams(window.location.search).get('ver') as Ver | null
    if (pedido && FILTROS.some((f) => f.id === pedido)) setVer(pedido)
  }, [])

  const filas: FilaCobro[] = React.useMemo(() => {
    const planes = new Map((plazos?.planes || []).map((p) => [p.email.trim().toLowerCase(), p]))
    return (clientes || []).map((c) => ({ c, plan: planes.get(c.email.trim().toLowerCase()) || null }))
  }, [clientes, plazos])
  const elegido = FILTROS.find((f) => f.id === ver)!
  const lista = filas
    .filter((f) => elegido.va(f) && coincide(q, f.c.nombre, f.c.email, f.c.telefono))
    // Quien debe, primero: es a quien hay que hacer caso.
    .sort((a, b) => Number(!!b.plan && necesitaAlgo(b.plan)) - Number(!!a.plan && necesitaAlgo(a.plan)))
  const { visibles, verMas } = useTramos(lista, `${ver}|${q}`)

  async function comprobarTodos() {
    setComprobando(true)
    const r = await comprobarTodosLosPlazos(org?.id, token)
    setComprobando(false)
    if (!r.ok || !r.datos) return toast.error(r.error || 'Stripe no ha contestado')
    setPlazos(r.datos)
    toast.success('Comprobado con Stripe')
  }
  async function pagarTodas(r: ComisionesCloser) {
    if (!(await confirmar(`¿Marcar como pagadas las ${r.pendientes} comisiones de ${r.closer}? En total, ${euros(r.pendiente_cents)}.`, { boton: 'Marcar pagadas' }))) return
    const res = await marcarComisiones(org.id, r.emails, token)
    if (!res.ok) return toast.error(res.error || 'No se ha podido guardar')
    toast.success('Marcadas como pagadas')
    cargar()
  }

  if (!clientes)
    return error ? (
      <p className="text-[14px] text-[#C8322B]">{error}</p>
    ) : (
      <div data-cargando className="flex justify-center py-16">
        <Loader2 className="animate-spin text-gray-400" size={24} />
      </div>
    )

  const recordatorios = plazos?.regla?.recordatorios ?? true
  const porPagar = closers.filter((r) => r.pendientes)
  return (
    <div className="space-y-9">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          {FILTROS.map((f) => {
            const n = filas.filter(f.va).length
            return (
              <button key={f.id} type="button" onClick={() => setVer(f.id)} aria-pressed={ver === f.id} className={filtro(ver === f.id)}>
                {f.nombre} <span className="tabular-nums opacity-75">{n}</span>
              </button>
            )
          })}
          <label className="relative sm:ml-auto w-full sm:w-[240px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A93A3]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar por nombre o correo"
              className="w-full h-9 rounded-lg border border-[#E6E8EE] bg-white pl-9 pr-3 text-[14px] text-[#0B1020] placeholder:text-[#6B7384] outline-none focus:border-[#0B1020]"
            />
          </label>
        </div>

        {visibles.length ? (
          <ul className="mt-4 border-t border-[#E6E8EE]">
            {visibles.map((f) => {
              const { c, plan } = f
              const on = abierto === c.email
              const vendido = c.vendido_cents ?? c.total_cents
              const cobrado = c.cobrado_cents ?? c.total_cents
              const e = estadoDe(f)
              return (
                <li key={c.email} className="border-b border-[#EDEFF4]">
                  <button type="button" onClick={() => setAbierto(on ? '' : c.email)} aria-expanded={on} className="group w-full flex items-center gap-3.5 py-3.5 text-left">
                    <AvatarPersona nombre={c.nombre || c.email} src={null} size={38} />
                    <span className="flex-1 min-w-0">
                      <span className="block truncate text-[15px] font-semibold text-[#0B1020] group-hover:text-[#2a10a8] transition-colors">{c.nombre || c.email}</span>
                      <span className="block truncate text-[13.5px] text-[#4B5565]">
                        {plan ? `A plazos: ${plan.cuotas_pagadas} de ${plan.cuotas} pagos` : c.pagos > 1 ? `${c.pagos} pagos` : 'Pago único'}, {fechaCorta(c.primer_pago || c.ultimo_pago)}
                      </span>
                      {plan && necesitaAlgo(plan) ? <span className="sm:hidden block text-[13.5px] font-medium text-[#C8322B]">{e.texto}</span> : null}
                    </span>
                    <span className="hidden md:block w-[120px] h-1.5 rounded-full bg-[#EEF0F6]" aria-hidden>
                      <i className="block h-full rounded-full bg-[#2a10a8]" style={{ width: `${vendido ? Math.min(100, (cobrado / vendido) * 100) : 100}%` }} />
                    </span>
                    <span className="shrink-0 sm:w-[124px] text-right">
                      <span className="block text-[15px] font-semibold tabular-nums text-[#0B1020]">{euros(cobrado)}</span>
                      <span className="block text-[13px] tabular-nums text-[#4B5565]">{vendido > cobrado ? `de ${euros(vendido)}` : 'todo'}</span>
                    </span>
                    <span className="hidden sm:block w-[150px] shrink-0">
                      <Estado tono={e.tono}>{e.texto}</Estado>
                    </span>
                    <ChevronDown size={17} className={`shrink-0 text-[#8A93A3] transition-transform ${on ? 'rotate-180' : ''}`} />
                  </button>
                  {on ? (
                    <div className="sm:pl-[52px] pb-6 grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                      <div className="min-w-0">
                        <h3 className="mb-2 text-[14px] font-semibold text-[#0B1020]">Sus pagos</h3>
                        {plan ? (
                          <FilaPlan sinNombre plan={plan} activa={!!plazos?.regla?.activa} recordatorios={recordatorios} onAbrir={() => setFicha(c.email)} onCambio={() => cargar()} onLista={setPlazos} />
                        ) : (
                          <p className="text-[14px] text-[#0B1020]">
                            {euros(cobrado)} el {fechaCorta(c.ultimo_pago)}. No falta nada por cobrar.
                          </p>
                        )}
                      </div>
                      <div className="min-w-0 space-y-6">
                        <div>
                          <h3 className="mb-2 text-[14px] font-semibold text-[#0B1020]">Comisión del closer</h3>
                          <Comision c={c} pcts={pcts} onCambio={cargar} />
                        </div>
                        <button type="button" onClick={() => setFicha(c.email)} className={BOTON}>
                          Abrir su ficha
                        </button>
                      </div>
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="mt-6 text-[14px] text-[#4B5565]">{q ? `Nadie con «${q}».` : ver === 'debe' ? 'Nadie debe ningún pago.' : 'Nadie por aquí.'}</p>
        )}
        {verMas}
      </div>

      <PlazasReservadas onAbrir={setFicha} vuelta={ficha ? 1 : 0} />

      {porPagar.length ? (
        <Seccion titulo="Comisiones por pagar">
          <ul className="border-t border-[#E6E8EE]">
            {porPagar.map((r) => (
              <li key={r.closer} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 border-b border-[#F0F1F5]">
                <span className="flex-1 min-w-[180px]">
                  <span className="block text-[15px] font-semibold text-[#0B1020]">{r.closer}</span>
                  <span className="block text-[13.5px] text-[#4B5565]">{r.pendientes === 1 ? '1 venta' : `${r.pendientes} ventas`}</span>
                </span>
                <b className="text-[15px] font-semibold tabular-nums text-[#0B1020]">{euros(r.pendiente_cents)}</b>
                <button type="button" onClick={() => pagarTodas(r)} className={BOTON}>
                  Marcar pagadas
                </button>
              </li>
            ))}
          </ul>
        </Seccion>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={comprobarTodos} disabled={comprobando} className={BOTON}>
          {comprobando ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />} Comprobar los plazos con Stripe
        </button>
        <Link href="/dash/estadisticas?tab=facturas" className={BOTON}>
          Facturas y alta a mano
        </Link>
      </div>
      {plazos?.regla ? (
        <Plegable
          titulo="Cuando un pago no entra: correos y pausa del acceso"
          recordarComo="plazos-ajustes"
          resumen={`Correos ${recordatorios ? 'encendidos' : 'apagados'}, pausa ${plazos.regla.activa ? 'encendida' : 'apagada'}`}
        >
          <ReglaPausa regla={plazos.regla} onCambio={setPlazos} />
        </Plegable>
      ) : null}

      {ficha ? (
        <Ficha
          email={ficha}
          onClose={() => {
            setFicha('')
            cargar()
          }}
        />
      ) : null}
    </div>
  )
}
