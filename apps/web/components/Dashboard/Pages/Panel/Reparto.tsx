'use client'

/**
 * Repartir las llamadas entre los closers (22/10/2026): «Para mí» o «Para
 * <otro closer>». Lo usan la columna «Por asignar» del tablero de Ventas y la
 * ficha de cada persona. Al closer que la recibe le llega un correo (salvo que
 * se la quede quien reparte); ver `apps/api/src/services/panel/reparto.py`.
 *
 * Desde el 31/10 también en Leads: cada tarjeta lleva una etiqueta pequeña con
 * el nombre del closer, de su color (`EtiquetaCloser`), y las que no tiene
 * nadie, «Asignarme».
 */

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, Plus } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { asignarCloser, getReparto, guardarCorreosCalendly, type MiembroEquipo, type UltimaReserva } from '@services/panel/panel'
import { colorCloser } from '@lib/nawar/colorCloser'
import toast from 'react-hot-toast'

export interface Reparto {
  equipo: MiembroEquipo[]
  yo: number
  repartidorId: number
  /** {id del usuario: su correo en Calendly} (Calendly Teams, 31/10). */
  calendly: Record<string, string>
  /** {id del usuario: a qué correo le avisa la escuela de sus llamadas} (04/11). */
  avisar: Record<string, string>
  /** Qué hizo la escuela con la última reserva que avisó Calendly (05/11). */
  ultimaReserva: UltimaReserva | null
  recargar: () => void
}

/** El equipo del panel, quién soy y quién reparte. */
export function useReparto(): Reparto {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const [datos, setDatos] = useState<{
    equipo: MiembroEquipo[]
    yo: number
    repartidorId: number
    calendly: Record<string, string>
    avisar: Record<string, string>
    ultimaReserva: UltimaReserva | null
  }>({
    equipo: [],
    yo: 0,
    repartidorId: 0,
    calendly: {},
    avisar: {},
    ultimaReserva: null,
  })
  const cargar = useCallback(async () => {
    if (!org?.id || !accessToken) return
    const r = await getReparto(org.id, accessToken)
    if (r.ok && r.datos)
      setDatos({
        equipo: r.datos.equipo,
        yo: r.datos.yo,
        repartidorId: r.datos.repartidor_id,
        calendly: r.datos.calendly ?? {},
        avisar: r.datos.avisar ?? {},
        ultimaReserva: r.datos.ultima_reserva ?? null,
      })
  }, [org?.id, accessToken])
  useEffect(() => {
    cargar()
  }, [cargar])
  return { ...datos, recargar: cargar }
}

/** A quién se le puede pasar una llamada: los closers, y yo aunque no lo sea
 *  (un administrador también puede quedarse una). Yo primero. */
export function aQuienRepartir(equipo: MiembroEquipo[], yo: number): MiembroEquipo[] {
  const closers = equipo.filter((m) => m.rol === 'Closer' || m.id === yo)
  return [...closers.filter((m) => m.id === yo), ...closers.filter((m) => m.id !== yo)]
}

/** El nombre de pila, para que los botones quepan en la tarjeta. */
export const nombreCorto = (nombre: string) => (nombre || '').trim().split(/\s+/)[0] || nombre

export function BotonesReparto({
  email,
  closerId,
  reparto,
  onHecho,
  pequeno = false,
  mesa = '',
}: {
  email: string
  closerId: number
  reparto: Reparto
  onHecho: (closerId: number, closer: string) => void
  pequeno?: boolean
  mesa?: 'leads' | 'ventas' | ''
}) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const [enviando, setEnviando] = useState(0)
  const opciones = aQuienRepartir(reparto.equipo, reparto.yo)
  if (!opciones.length) return null

  async function dar(m: MiembroEquipo | null) {
    const id = m?.id ?? 0
    setEnviando(id || -1)
    const r = await asignarCloser(org?.id, email, id, accessToken, mesa)
    setEnviando(0)
    if (!r.ok) {
      if (!r.cancelado) toast.error(r.error || 'No se ha podido asignar')
      return
    }
    if (!m) toast.success(mesa === 'leads' ? 'Sin closer' : 'Vuelve a «Por asignar»')
    else if (m.id === reparto.yo) toast.success('Para ti')
    else toast.success(r.datos?.avisado ? `Para ${nombreCorto(m.nombre)}: le ha llegado un correo` : `Para ${nombreCorto(m.nombre)}`)
    onHecho(id, m?.nombre ?? '')
  }

  const clase = pequeno
    ? 'h-7 px-2 rounded-md text-[12px] font-semibold'
    : 'h-8 px-2.5 rounded-md text-[12.5px] font-semibold'
  return (
    <div className="flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      {opciones.map((m) => {
        const suyo = closerId === m.id
        return (
          <button
            key={m.id}
            type="button"
            disabled={Boolean(enviando) || suyo}
            onClick={() => dar(m)}
            className={`${clase} ${
              suyo ? 'bg-gray-900 text-white' : 'border border-[#E5E7EB] bg-white text-gray-800 hover:bg-[#F9FAFB]'
            } disabled:opacity-100`}
          >
            {enviando === m.id ? '…' : m.id === reparto.yo ? 'Para mí' : `Para ${nombreCorto(m.nombre)}`}
          </button>
        )
      })}
      {closerId ? (
        <button
          type="button"
          disabled={Boolean(enviando)}
          onClick={() => dar(null)}
          className={`${clase} border border-[#E5E7EB] bg-white text-[#6B7280] hover:bg-[#F9FAFB]`}
        >
          Sin asignar
        </button>
      ) : null}
    </div>
  )
}

/** La etiqueta de un closer: su nombre de pila con su color. */
export function PildoraCloser({ nombre, color, title }: { nombre: string; color: string; title?: string }) {
  return (
    <span
      title={title}
      className="inline-flex max-w-full items-center gap-1 h-5 px-1.5 rounded-full border text-[11px] font-semibold leading-none"
      style={{ color, background: `${color}12`, borderColor: `${color}40` }}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: color }} />
      <span className="truncate">{nombreCorto(nombre)}</span>
    </span>
  )
}

/**
 * En cada tarjeta del tablero (31/10): quién la lleva, sin abrirla. Con closer,
 * su etiqueta; tocándola se cambia (desde el 22/11/2026, cualquier closer o
 * administrador: antes solo la suya o un administrador). Sin
 * closer, «Asignarme» (un toque) y la flecha para pasársela a otro.
 * No abre la tarjeta: el clic se queda aquí.
 */
export function EtiquetaCloser({
  email,
  closerId,
  closer,
  reparto,
  mesa,
  onHecho,
  ofrecer = true,
}: {
  email: string
  closerId: number
  closer: string
  reparto: Reparto
  mesa: 'leads' | 'ventas'
  onHecho: (closerId: number, closer: string) => void
  /** Sin closer: enseñar «Asignarme» (no en Descartado ni en Ganada). */
  ofrecer?: boolean
}) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null)
  const [enviando, setEnviando] = useState(false)
  const caja = useRef<HTMLDivElement | null>(null)
  const lista = useRef<HTMLDivElement | null>(null)
  const opciones = aQuienRepartir(reparto.equipo, reparto.yo)

  useEffect(() => {
    if (!menu) return
    const cerrar = (e: Event) => {
      if (e.type === 'keydown' && (e as KeyboardEvent).key !== 'Escape') return
      if (e.type === 'mousedown' && (caja.current?.contains(e.target as Node) || lista.current?.contains(e.target as Node))) return
      setMenu(null)
    }
    document.addEventListener('mousedown', cerrar)
    document.addEventListener('keydown', cerrar)
    window.addEventListener('scroll', cerrar, true)
    window.addEventListener('resize', cerrar)
    return () => {
      document.removeEventListener('mousedown', cerrar)
      document.removeEventListener('keydown', cerrar)
      window.removeEventListener('scroll', cerrar, true)
      window.removeEventListener('resize', cerrar)
    }
  }, [menu])

  if (!reparto.yo) return null
  const color = closerId ? colorCloser(closerId, reparto.equipo, closer) : ''
  const nombreActual = reparto.equipo.find((m) => m.id === closerId)?.nombre || closer
  // Cualquiera del equipo del panel (closer o administrador) cambia de quién
  // es un lead (22/11/2026). El servidor sigue mirando que lo pueda ver.
  const puedeCambiar = true

  async function dar(id: number) {
    setMenu(null)
    if (id === closerId) return
    const m = reparto.equipo.find((x) => x.id === id)
    setEnviando(true)
    const r = await asignarCloser(org?.id, email, id, accessToken, mesa)
    setEnviando(false)
    if (!r.ok) {
      if (!r.cancelado) toast.error(r.error || 'No se ha podido asignar')
      return
    }
    if (!id) toast.success(mesa === 'ventas' ? 'Vuelve a «Por asignar»' : 'Sin closer')
    else if (id === reparto.yo) toast.success('Para ti')
    else toast.success(r.datos?.avisado ? `Para ${nombreCorto(m?.nombre || '')}: le ha llegado un correo` : `Para ${nombreCorto(m?.nombre || '')}`)
    onHecho(id, m?.nombre ?? '')
  }

  function abrir(e: React.MouseEvent<HTMLElement>) {
    if (menu) return setMenu(null)
    const r = e.currentTarget.getBoundingClientRect()
    // Cabe a la derecha del botón o, si no, pegado al borde derecho.
    setMenu({ x: Math.max(8, Math.min(r.left, window.innerWidth - 216)), y: r.bottom + 4 })
  }

  return (
    <div
      ref={caja}
      className="inline-flex max-w-full"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {closerId ? (
        puedeCambiar && opciones.length ? (
          <button type="button" onClick={abrir} disabled={enviando} className="max-w-full rounded-full outline-none focus-visible:ring-2 focus-visible:ring-gray-900">
            <PildoraCloser nombre={nombreActual} color={color} title={`La lleva ${nombreActual}. Toca para cambiarla.`} />
          </button>
        ) : (
          <PildoraCloser nombre={nombreActual} color={color} title={`La lleva ${nombreActual}`} />
        )
      ) : ofrecer && opciones.length ? (
        <span className="inline-flex h-5 items-stretch rounded-full border border-dashed border-[#C4CAD3] text-[11px] font-semibold text-[#6B7280] leading-none">
          <button
            type="button"
            disabled={enviando}
            onClick={() => dar(reparto.yo)}
            className="inline-flex items-center gap-0.5 pl-1.5 pr-1.5 rounded-l-full hover:text-gray-900 hover:bg-white"
            title="Quedártela: saldrá tu nombre en la tarjeta para todos"
          >
            <Plus size={11} strokeWidth={2.5} />
            {enviando ? '…' : 'Asignarme'}
          </button>
          {opciones.length > 1 ? (
            <button
              type="button"
              disabled={enviando}
              onClick={abrir}
              aria-label="Pasársela a otra persona"
              title="Pasársela a otra persona"
              className="inline-flex items-center pl-1 pr-1.5 rounded-r-full border-l border-dashed border-[#C4CAD3] hover:text-gray-900 hover:bg-white"
            >
              <ChevronDown size={11} strokeWidth={2.5} />
            </button>
          ) : null}
        </span>
      ) : null}
      {menu && typeof document !== 'undefined'
        ? createPortal(
            <div
              ref={lista}
              className="fixed z-[1000] w-52 rounded-lg border border-[#E5E7EB] bg-white py-1 text-[13px]"
              style={{ left: menu.x, top: menu.y }}
            >
              {opciones.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => dar(m.id)}
                  className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-gray-900 hover:bg-[#F9FAFB]"
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ background: colorCloser(m.id, reparto.equipo, m.nombre) }} />
                  <span className="flex-1 truncate">{m.id === reparto.yo ? 'Asignarme a mí' : `Para ${nombreCorto(m.nombre)}`}</span>
                  {m.id === closerId ? <Check size={13} className="text-gray-500" /> : null}
                </button>
              ))}
              {closerId ? (
                <button
                  type="button"
                  onClick={() => dar(0)}
                  className="w-full px-3 py-1.5 text-left text-[#6B7280] hover:bg-[#F9FAFB] border-t border-[#F3F4F6] mt-1 pt-2"
                >
                  {mesa === 'ventas' ? 'Sin asignar (a «Por asignar»)' : 'Quitar el closer'}
                </button>
              ) : null}
            </div>,
            document.body
          )
        : null}
    </div>
  )
}

/**
 * «Correos de Calendly» (31/10, Calendly Teams, solo administradores): el
 * correo con el que cada closer está en Calendly. Con el evento «por turnos»,
 * Calendly elige el closer de cada reserva y la escuela lo reconoce por ese
 * correo: la tarjeta sale ya con su nombre, sin pasar por «Por asignar». Si
 * es el mismo que el de su cuenta de la escuela, no hace falta escribirlo.
 *
 * «La escuela le avisa a» (04/11): Calendly le manda el aviso de cada reserva
 * al correo de la cuenta de Calendly. Diego usa la del administrador, así que
 * ese aviso no le llega a él: con un correo aquí, la escuela le escribe
 * «Te ha tocado una llamada». Vacío = nada, ya le avisa Calendly.
 */
export function CorreosCalendly({ reparto }: { reparto: Reparto }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const [abierto, setAbierto] = useState(false)
  const [valores, setValores] = useState<Record<string, string>>({})
  const [avisos, setAvisos] = useState<Record<string, string>>({})
  const [guardando, setGuardando] = useState(false)
  useEffect(() => {
    setValores(reparto.calendly || {})
  }, [reparto.calendly])
  useEffect(() => {
    setAvisos(reparto.avisar || {})
  }, [reparto.avisar])
  // Los closers primero; los administradores, por si alguno también atiende.
  const personas = [...reparto.equipo].sort((a, b) => Number(b.rol === 'Closer') - Number(a.rol === 'Closer'))
  const apuntados = Object.keys(reparto.calendly || {}).length

  async function guardar() {
    setGuardando(true)
    const limpiar = (o: Record<string, string>) =>
      Object.fromEntries(
        Object.entries(o)
          .map(([k, v]) => [k, (v || '').trim().toLowerCase()])
          .filter(([, v]) => v.includes('@'))
      )
    const r = await guardarCorreosCalendly(org?.id, limpiar(valores), limpiar(avisos), accessToken)
    setGuardando(false)
    if (!r.ok) return toast.error(r.error || 'No se ha podido guardar')
    toast.success('Guardado')
    setAbierto(false)
    reparto.recargar()
  }

  if (!abierto)
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="text-[12.5px] font-medium text-[#025dc7] hover:underline"
        title="El correo con el que cada closer está en Calendly"
      >
        Correos de Calendly{apuntados ? ` · ${apuntados}` : ''}
      </button>
    )
  return (
    <div className="w-full rounded-md border border-[#E5E7EB] bg-white p-3 space-y-2">
      <p className="text-[12.5px] text-[#6B7280] leading-relaxed">
        Con el evento «por turnos» de Calendly, Calendly elige el closer de cada reserva y se la manda a su correo. Escribe aquí el
        correo con el que cada uno está en Calendly y la tarjeta saldrá ya con su nombre. Si es el mismo que el de su cuenta de la
        escuela, déjalo vacío.
      </p>
      <p className="text-[12.5px] text-[#6B7280] leading-relaxed">
        <strong className="text-gray-900">La escuela le avisa a</strong>: solo para quien no recibe el aviso de Calendly (porque
        su cuenta de Calendly lleva otro correo). Con un correo aquí, la escuela le escribe «Te ha tocado una llamada» con el
        teléfono, el WhatsApp y el enlace. Vacío: nada, ya le avisa Calendly.
      </p>
      {reparto.ultimaReserva ? (
        <div className="rounded-md bg-[#F4F7FD] px-3 py-2 text-[12.5px] leading-relaxed text-gray-900">
          <span className="font-semibold">
            Última reserva que avisó Calendly: {reparto.ultimaReserva.persona}
            {reparto.ultimaReserva.cuando ? ` · ${reparto.ultimaReserva.cuando}` : ''}
          </span>
          {reparto.ultimaReserva.anfitrion ? (
            <>
              <br />
              Correo de Calendly de quien la atiende:{' '}
              <span className="font-mono text-[12px]">{reparto.ultimaReserva.anfitrion}</span>
            </>
          ) : null}
          <br />
          {reparto.ultimaReserva.texto}
        </div>
      ) : (
        <p className="text-[12.5px] text-[#6B7280]">Todavía no ha llegado ninguna reserva de Calendly desde este cambio.</p>
      )}
      <div className="hidden sm:flex gap-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#9CA3AF]">
        <span className="w-28 shrink-0" />
        <span className="flex-1">Su correo en Calendly</span>
        <span className="flex-1">La escuela le avisa a (opcional)</span>
      </div>
      {personas.map((m) => (
        <div key={m.id} className="flex flex-wrap sm:flex-nowrap items-center gap-2 text-[12.5px]">
          <span className="w-28 shrink-0 inline-flex items-center gap-1.5 font-semibold text-gray-900 truncate">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: colorCloser(m.id, reparto.equipo, m.nombre) }} />
            {nombreCorto(m.nombre)}
          </span>
          <input
            type="email"
            aria-label={`Correo en Calendly de ${m.nombre}`}
            value={valores[String(m.id)] ?? ''}
            onChange={(e) => setValores((v) => ({ ...v, [String(m.id)]: e.target.value }))}
            placeholder={m.rol === 'Closer' ? m.email : 'Solo si también atiende llamadas'}
            className="min-w-0 basis-full sm:basis-0 flex-1 h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-[12.5px] text-gray-900 outline-none focus:border-gray-900"
          />
          <input
            type="email"
            aria-label={`La escuela le avisa a ${m.nombre} en`}
            value={avisos[String(m.id)] ?? ''}
            onChange={(e) => setAvisos((v) => ({ ...v, [String(m.id)]: e.target.value }))}
            placeholder="Avisarle a… (opcional)"
            className="min-w-0 basis-full sm:basis-0 flex-1 h-8 rounded-md border border-[#E5E7EB] bg-white px-2 text-[12.5px] text-gray-900 outline-none focus:border-gray-900"
          />
        </div>
      ))}
      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={guardar}
          disabled={guardando}
          className="h-8 px-3 rounded-md bg-gray-900 text-white text-[12.5px] font-semibold disabled:opacity-60"
        >
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
        <button
          type="button"
          onClick={() => {
            setValores(reparto.calendly || {})
            setAvisos(reparto.avisar || {})
            setAbierto(false)
          }}
          className="h-8 px-3 rounded-md border border-[#E5E7EB] bg-white text-[12.5px] font-semibold text-gray-800"
        >
          Cancelar
        </button>
      </div>
    </div>
  )
}
