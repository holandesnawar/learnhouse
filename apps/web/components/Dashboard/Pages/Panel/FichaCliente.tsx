'use client'

/**
 * La ficha completa de una persona, en un panel lateral que se abre desde el
 * tablero, las tareas o Contactos. Pensada para indagar sin salir de donde
 * estás: en qué columna está y por dónde se le habla, qué vio de la web, qué
 * pagó, qué correos le mandó la escuela, las notas, las tareas y todo lo que ha
 * pasado con ella en una línea de tiempo.
 */

import React, { useCallback, useEffect, useState } from 'react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import {
  CANALES,
  euros,
  fechaCorta,
  getFichaCliente,
  haceCuanto,
  moverTarjeta,
  type Canal,
  type EtapaTablero,
  type FichaCliente as Ficha,
  type Tarea,
} from '@services/panel/panel'
import Seguimiento from '@components/Dashboard/Pages/Estadisticas/Seguimiento'
import IntentosContacto from './IntentosContacto'
import { FilaTarea, TareaForm } from './Tareas'
import { quitarPersona } from './quitarPersona'
import EnlacePago from './EnlacePago'
import PlanPagosFicha from './PlanPagosFicha'
import NuevaLlamada from './NuevaLlamada'
import EditarDatos from './EditarDatos'
import SecuenciaWhatsApp, { enlaceCorto } from './SecuenciaWhatsApp'
import ReservaPlaza from './ReservaPlaza'
import { BotonesReparto, useReparto } from './Reparto'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import {
  BookOpen,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Copy,
  CreditCard,
  Eye,
  Globe,
  Loader2,
  Mail,
  MessageCircle,
  Pencil,
  NotebookPen,
  Phone,
  PhoneCall,
  Sparkles,
  Tag,
  X,
  Trash2,
  Video,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { BOTON, BOTON_PELIGRO, Estado, META } from './ui'
import { anadirNota, avisoTrasBorrar, borrarContacto, mandarATemplada, type VolverALlamar } from '@services/stats/contactos'
import { confirmar } from '@lib/nawar/confirmar'
import { numeroWhatsApp } from '@/lib/nawar/telefono'

// Las columnas de cada mesa (22/10): Leads hasta la llamada, Ventas después.
const ETAPAS_LEADS: EtapaTablero[] = ['nuevo', 'llamar', 'no-contesta', 'contactado']
const ETAPAS_VENTAS: EtapaTablero[] = ['agendado', 'no-show', 'seguimiento', 'pendiente-pago', 'descartado']
const ETAPAS: { id: EtapaTablero; nombre: string }[] = [
  { id: 'nuevo', nombre: 'Nuevo' },
  { id: 'llamar', nombre: 'Por llamar' },
  { id: 'no-contesta', nombre: 'No contesta' },
  { id: 'contactado', nombre: 'Contactado' },
  { id: 'agendado', nombre: 'Agendado' },
  { id: 'seguimiento', nombre: 'Seguimiento' },
  { id: 'pendiente-pago', nombre: 'Por pagar' },
  { id: 'no-show', nombre: 'No show' },
  { id: 'descartado', nombre: 'Descartado' },
]

function Bloque({ icono, titulo, children, derecha }: { icono: React.ReactNode; titulo: string; children: React.ReactNode; derecha?: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-[#E5E7EB] bg-white p-4">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <h3 className="text-[13.5px] font-semibold text-gray-900 flex items-center gap-2">
          <span className="text-gray-400">{icono}</span>
          {titulo}
        </h3>
        {derecha}
      </div>
      {children}
    </section>
  )
}

/** «Mijn eerste week» (10/11): el reto de 7 días. Para qué quiere el
 *  neerlandés, a qué se dedica y cuántos días ha hecho: con cinco o más, o si
 *  pulsó el botón de la llamada, es a quien se llama primero. */
export function BloqueReto({ reto }: { reto: NonNullable<Ficha['reto']> }) {
  const filas: { t: string; v: string }[] = [
    ...(reto.trajo ? [{ t: 'Qué le trajo', v: [reto.trajo, reto.anos].filter(Boolean).join(' · ') }] : []),
    { t: reto.trajo ? 'Dónde le pasó la última vez' : 'Para qué lo necesita', v: reto.motivo },
    { t: 'A qué se dedica', v: reto.trabajo },
    { t: 'Cuánto sabe', v: reto.nivel },
    ...(reto.bloqueo ? [{ t: 'Qué le pasa al hablar', v: reto.bloqueo }] : []),
    ...(reto.escena ? [{ t: reto.trajo ? 'Qué hizo' : 'Qué hace en ese momento', v: reto.escena }] : []),
    ...(reto.probado ? [{ t: 'Lo último que probó', v: reto.probado }] : []),
    ...(reto.ahora ? [{ t: 'Por qué ahora', v: reto.ahora }] : []),
    ...(reto.meta ? [{ t: 'Qué haría si ya hablara', v: reto.meta }] : []),
    { t: 'Dónde vive', v: [reto.vive, reto.tiempo?.toLowerCase(), reto.origen ? `de ${reto.origen}` : ''].filter(Boolean).join(' · ') },
    { t: 'Empezó', v: fechaCorta(reto.empezo) + (reto.ultimo ? ` · último día hecho el ${fechaCorta(reto.ultimo)}` : '') },
  ].filter((f) => f.v) // Quien se apuntó en la web y aún no ha contestado las preguntas.
  return (
    <Bloque icono={<Tag size={15} />} titulo="Reto de 7 días">
      <Estado tono={reto.caliente ? 'verde' : reto.hechos ? 'azul' : 'gris'} className="!text-[13px] !text-gray-900">
        {reto.hechos} de {reto.de} días hechos
        {reto.pulso_llamada ? ' · pulsó el botón de la llamada' : ''}
        {reto.caliente || reto.prioridad === 'alta' ? ' · llamar primero' : ''}
      </Estado>
      <dl className="mt-2.5 divide-y divide-[#F3F4F6] border-t border-[#F3F4F6]">
        {filas.map((f) => (
          <div key={f.t} className="py-2 flex justify-between gap-3">
            <dt className="text-[12.5px] text-[#6B7280] shrink-0">{f.t}</dt>
            <dd className="text-[13px] text-gray-900 text-right">{f.v}</dd>
          </div>
        ))}
      </dl>
    </Bloque>
  )
}

/** Black Friday (29/10, para los closers): de dónde vino, si tiene el ebook,
 *  en qué campaña de correos de systeme.io está y qué le ha llegado. Los
 *  correos salen del CALENDARIO de la campaña (services/panel/black_friday.py):
 *  si alguien abre un correo no se puede saber; si pulsó su botón, sí. */
export function BloqueBlackFriday({ bf }: { bf: NonNullable<Ficha['black_friday']> }) {
  const tono = bf.estado === 'ebook' ? 'verde' : bf.estado === 'empezo-ebook' ? 'ambar' : 'azul'
  const filas: { t: string; v: string }[] = []
  if (bf.desbloqueo) filas.push({ t: 'Se apuntó a la lista', v: `${fechaCorta(bf.desbloqueo.cuando)} · por ${bf.desbloqueo.via}` })
  if (bf.ebook) filas.push({ t: 'Compró el ebook (1 €)', v: `${fechaCorta(bf.ebook.cuando)} · por ${bf.ebook.via}` })
  if (bf.empezo_ebook) filas.push({ t: 'Abrió el pago del ebook', v: `${fechaCorta(bf.empezo_ebook)} · no terminó de pagar` })
  if (bf.llamada) filas.push({ t: 'La llamada', v: bf.llamada })
  filas.push({
    t: 'Correos de systeme.io',
    v:
      bf.aviso ||
      (bf.salida
        ? `Fuera de la campaña: ${bf.salida.motivo.charAt(0).toLowerCase()}${bf.salida.motivo.slice(1)}${bf.salida.cuando ? ` (${fechaCorta(bf.salida.cuando)})` : ''}`
        : bf.campana
          ? `En la campaña «${bf.campana}»`
          : 'En ninguna campaña'),
  })
  return (
    <Bloque icono={<Tag size={15} />} titulo="Black Friday">
      <Estado tono={tono} className="!text-[13px] !text-gray-900">
        {bf.titulo}
      </Estado>
      <dl className="mt-2.5 divide-y divide-[#F3F4F6] border-t border-[#F3F4F6]">
        {filas.map((f) => (
          <div key={f.t} className="py-2">
            <dt className="text-[12px] text-gray-500">{f.t}</dt>
            <dd className="text-[13.5px] text-gray-900 break-words">{f.v}</dd>
          </div>
        ))}
      </dl>
      {bf.correos.length || bf.proximo ? (
        <div className="mt-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9CA3AF] mb-1.5">Correos que le han llegado</p>
          <ul className="space-y-1">
            {bf.correos.map((c) => (
              <li key={c.id} className="flex items-baseline gap-2 text-[12.5px] text-gray-800">
                <Mail size={12} className="shrink-0 text-[#9CA3AF] translate-y-[1px]" />
                <span className="w-[52px] shrink-0 text-gray-500 tabular-nums">{fechaCorta(c.cuando)}</span>
                <span className="min-w-0">{c.asunto}</span>
              </li>
            ))}
            {bf.proximo ? (
              <li className="flex items-baseline gap-2 text-[12.5px] text-gray-500">
                <Mail size={12} className="shrink-0 text-[#D1D5DB] translate-y-[1px]" />
                <span className="w-[52px] shrink-0 tabular-nums">{fechaCorta(bf.proximo.cuando)}</span>
                <span className="min-w-0">Próximo: {bf.proximo.asunto}</span>
              </li>
            ) : null}
          </ul>
          <p className={`${META} mt-1.5`}>Según el calendario de la campaña. Si lo abrió no se puede saber; si pulsó el botón, sale abajo.</p>
        </div>
      ) : null}
      {bf.volvio_por.length ? (
        <div className="mt-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9CA3AF] mb-1.5">Pulsó el botón de</p>
          <ul className="space-y-1">
            {bf.volvio_por.map((v) => (
              <li key={v.id} className="flex items-baseline gap-2 text-[12.5px] text-gray-900">
                <CheckCircle2 size={12} className="shrink-0 text-[#15803D] translate-y-[1px]" />
                <span className="w-[52px] shrink-0 text-gray-500 tabular-nums">{fechaCorta(v.cuando)}</span>
                <span className="min-w-0">{v.asunto}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {bf.paginas.length ? (
        <div className="mt-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9CA3AF] mb-1.5">Páginas de Black Friday que vio</p>
          <ol className="space-y-1">
            {bf.paginas.map((p, i) => (
              <li key={p.id} className="flex items-center gap-2 text-[12.5px] text-gray-800">
                <span className="w-5 h-5 shrink-0 rounded-full border border-[#E5E7EB] bg-white text-gray-800 text-[10.5px] font-bold flex items-center justify-center">{i + 1}</span>
                <span className="min-w-0">{p.nombre.charAt(0).toUpperCase() + p.nombre.slice(1)}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </Bloque>
  )
}

/** «Ads» u «Orgánico» junto a sus datos (18/10, "una etiqueta que diga ads u
 *  orgánico cerca de sus datos arriba"). La regla, en `canal_de` (pipeline.py):
 *  si un anuncio la trajo alguna vez, Ads. */
function EtiquetaCanal({ canal }: { canal: NonNullable<Ficha['canal']> }) {
  const ads = canal.canal === 'ads'
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
      <span
        className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-2 py-0.5 text-[12px] font-semibold text-gray-900"
        title={
          ads
            ? 'Llegó por un enlace de anuncio de pago (o por la página del anuncio).'
            : 'Llegó sin anuncio: web, guía, Instagram, un setter… (lo que no lleva enlace de anuncio).'
        }
      >
        <span className="w-1.5 h-1.5 rounded-full" style={{ background: ads ? '#2563EB' : '#16A34A' }} />
        {ads ? 'Ads' : 'Orgánico'}
      </span>
      {canal.detalle ? <span className="text-[12.5px] text-[#4B5563] truncate max-w-full">{canal.detalle}</span> : null}
      {canal.antes ? (
        <span className="text-[12px] text-[#6B7280] truncate max-w-full">Antes ya había llegado sin anuncio: {canal.antes}</span>
      ) : null}
    </div>
  )
}

export default function FichaCliente({
  email,
  onClose,
  onCambio,
  onCambioFecha,
  onQuitar,
  quitarEtiqueta = 'Borrar',
}: {
  email: string
  onClose: () => void
  /** Para que la lista de fuera se refresque (tablero, contactos). */
  onCambio?: () => void
  onCambioFecha?: (email: string, v: VolverALlamar | null) => void
  /** Solo administradores: borrar (lead) o quitar de los números (alumno). */
  onQuitar?: () => void
  quitarEtiqueta?: string
}) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const { isAdmin } = useAdminStatus()
  const [ficha, setFicha] = useState<Ficha | null>(null)
  const [error, setError] = useState('')
  // Para volver a pintar las notas al apuntar una con los botones rápidos.
  const [vueltaNotas, setVueltaNotas] = useState(0)
  // «Agendar llamada» (15/10): la ventana de Llamadas, con sus datos puestos.
  const [agendar, setAgendar] = useState(false)
  // «Cambiar hora» de una de sus llamadas (31/10): la misma ventana.
  const [cambiarCita, setCambiarCita] = useState<import('@services/stats/contactos').Cita | null>(null)
  // «Editar» los datos (06/11): nombre y teléfono mal escritos.
  const [editando, setEditando] = useState(false)
  const reparto = useReparto()

  const cargar = useCallback(async () => {
    if (!org?.id || !accessToken) return
    const r = await getFichaCliente(org.id, email, accessToken)
    if (r.ok && r.datos) setFicha(r.datos)
    else setError(r.error || 'No se ha podido cargar')
  }, [org?.id, accessToken, email])

  useEffect(() => {
    setFicha(null)
    setError('')
    cargar()
  }, [cargar])

  // Escape cierra, como cualquier panel lateral (con la ventana de agendar
  // abierta, Escape cierra solo esa).
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === 'Escape' && !agendar && onClose()
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [onClose, agendar])

  async function mover(etapa: EtapaTablero, canal?: Canal) {
    if (!ficha) return
    const r = await moverTarjeta(org?.id, { email: ficha.email, etapa, canal, nombre: ficha.nombre, telefono: ficha.telefono }, accessToken)
    if (!r.ok) {
      toast.error(r.error || 'No se ha podido mover')
      return
    }
    setFicha({ ...ficha, tablero: { ...ficha.tablero, etapa, canal: canal ?? ficha.tablero.canal } })
    onCambio?.()
    // Salir de Nuevo la marca como hecha en Llamadas: se relee para enseñarlo.
    cargar()
  }

  function tareaCambiada(t: Tarea) {
    if (!ficha) return
    const hay = ficha.tareas.some((x) => x.id === t.id)
    setFicha({ ...ficha, tareas: hay ? ficha.tareas.map((x) => (x.id === t.id ? t : x)) : [t, ...ficha.tareas] })
    onCambio?.()
  }

  const esAlumno = ficha?.tablero.etapa === 'alumno'
  const bloquePagos = ficha ? (
    <Bloque
              icono={<CreditCard size={15} />}
              titulo="Pagos"
              derecha={ficha.pagos.length ? <span className="text-[13px] font-bold text-[#1D0084]">{euros(ficha.total_pagado_cents)}</span> : null}
            >
              {ficha.pagos.length ? (
                <ul className="divide-y divide-[#F3F4F6]">
                  {ficha.pagos.map((p, i) => (
                    <li key={i} className="py-1.5 flex items-center justify-between text-[12.5px]">
                      <span className="text-gray-800">
                        {fechaCorta(p.fecha)} · {p.producto === 'formacion-a0-a1' ? 'Formación A0-A1' : p.producto || 'Pago'}
                      </span>
                      <span className="font-semibold tabular-nums text-gray-900">{euros(p.importe_cents)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12.5px] text-[#9CA3AF]">Todavía no ha pagado nada.</p>
              )}
            </Bloque>
  ) : null
  // Por dónde va en la formación: clases hechas, la última y lo que le toca.
  const av = ficha?.avance
  const bloqueAvance = av ? (
    <Bloque
      icono={<BookOpen size={15} />}
      titulo="Formación"
      derecha={<span className="text-[12.5px] font-semibold tabular-nums text-gray-900">{av.hechas} de {av.total} clases · {av.pct} %</span>}
    >
      <div className="space-y-1 text-[12.5px]">
        {av.ultima ? (
          <p className="text-gray-800">
            <span className="text-[#6B7280]">Lo último que hizo:</span> {av.ultima.modulo} · {av.ultima.clase}
            {av.ultima.fecha ? <span className="text-[#9CA3AF]"> · {fechaCorta(av.ultima.fecha)}</span> : null}
          </p>
        ) : (
          <p className="text-[#9CA3AF]">Todavía no ha terminado ninguna clase.</p>
        )}
        {av.siguiente && av.hechas ? (
          <p className="text-gray-800">
            <span className="text-[#6B7280]">Le falta primero:</span> {av.siguiente.modulo} · {av.siguiente.clase}
          </p>
        ) : null}
      </div>
      {av.modulos.length ? (
        <ul className="mt-3 space-y-1.5">
          {av.modulos.map((m) => (
            <li key={m.nombre} className="flex items-center gap-2.5 text-[12px]">
              <span className="w-[42%] shrink-0 truncate text-gray-700">{m.nombre}</span>
              <span className="flex-1 h-1.5 rounded-full bg-[#F3F4F6] overflow-hidden">
                <span
                  className={`block h-full rounded-full ${m.total && m.hechas === m.total ? 'bg-[#15803D]' : 'bg-gray-800'}`}
                  style={{ width: `${m.total ? Math.round((m.hechas * 100) / m.total) : 0}%` }}
                />
              </span>
              <span className="w-12 shrink-0 text-right tabular-nums text-[#6B7280]">
                {m.hechas}/{m.total}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </Bloque>
  ) : null
  const tel = numeroWhatsApp(ficha?.telefono)

  return (
    <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-modal="true">
      <button aria-label="Cerrar" onClick={onClose} className="absolute inset-0 bg-black/25" />
      <div className="relative h-full w-full sm:max-w-[560px] bg-[#F9FAFB] border-l border-[#E5E7EB] overflow-y-auto">
        {/* Cabecera fija: quién es y cómo hablarle */}
        <div className="sticky top-0 z-10 bg-white border-b border-[#E5E7EB] px-4 sm:px-5 pt-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[18px] font-semibold text-gray-900 truncate">{ficha?.nombre || email}</p>
              <p className="text-[12.5px] text-[#6B7280] truncate">
                {email}
                {ficha?.telefono ? ` · ${ficha.telefono}` : ''}
              </p>
              {ficha?.canal ? <EtiquetaCanal canal={ficha.canal} /> : null}
            </div>
            <button onClick={onClose} aria-label="Cerrar" className="shrink-0 p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]">
              <X size={18} />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tel ? (
              <a
                href={`https://wa.me/${tel}`}
                target="_blank"
                rel="noreferrer"
                className={BOTON}
              >
                <MessageCircle size={13} /> WhatsApp
              </a>
            ) : null}
            {tel ? (
              <a href={`tel:+${tel}`} className={BOTON}>
                <Phone size={13} /> Llamar
              </a>
            ) : null}
            <a href={`mailto:${email}`} className={BOTON}>
              <Mail size={13} /> Correo
            </a>
            {ficha ? (
              <button onClick={() => setEditando((v) => !v)} className={BOTON} title="Corregir el nombre o el teléfono">
                <Pencil size={13} /> {ficha.telefono ? 'Editar' : 'Añadir teléfono'}
              </button>
            ) : null}
            {ficha?.fuera_de_metricas && (isAdmin || onQuitar) ? (
              // Fuera de los números (una prueba): volver a contar es lo
              // contrario de borrar, así que va en gris y sin papelera; y al
              // lado, borrar su rastro de verdad (notas, llamadas, tareas…),
              // que es lo que se busca con una prueba. El pago y la cuenta,
              // si los hay, se quedan (02/10: "le di a borrar y nada").
              <>
                <button
                  onClick={async () => {
                    if (onQuitar) return onQuitar()
                    const r = await quitarPersona(org?.id, accessToken, { email: ficha.email, nombre: ficha.nombre, esAlumno: true, fuera: true })
                    if (r) {
                      onCambio?.()
                      setFicha({ ...ficha, fuera_de_metricas: false })
                    }
                  }}
                  className={BOTON}
                >
                  <Eye size={13} /> Volver a contar
                </button>
                <button
                  onClick={async () => {
                    if (
                      !(await confirmar(
                        `¿Borrar el rastro de ${ficha.nombre || ficha.email}? Se borran sus notas, llamadas, tareas, solicitudes y matrículas sin pagar, y deja de salir en el panel. Si pagó, el pago y la factura se quedan, y su cuenta también.`,
                        { boton: 'Borrar su rastro', peligro: true }
                      ))
                    )
                      return
                    const r = await borrarContacto(org?.id, ficha.email, accessToken)
                    if (!r.ok) return toast.error(r.error || 'No se ha podido borrar')
                    const aviso = avisoTrasBorrar(r.quedan)
                    toast.success(aviso === 'Borrado' ? 'Borrado' : 'Borrado su rastro. Sigue fuera de los números.')
                    onCambio?.()
                    onClose()
                  }}
                  className={BOTON_PELIGRO}
                >
                  <Trash2 size={13} /> Borrar su rastro
                </button>
              </>
            ) : onQuitar ? (
              <button
                onClick={onQuitar}
                className={BOTON_PELIGRO}
              >
                <Trash2 size={13} /> {quitarEtiqueta}
              </button>
            ) : isAdmin && ficha ? (
              // Sin botón de fuera (tablero, Tareas, Clientes, inicio): el de
              // siempre, con la misma regla que Contactos (ver quitarPersona).
              <button
                onClick={async () => {
                  const r = await quitarPersona(org?.id, accessToken, {
                    email: ficha.email,
                    nombre: ficha.nombre,
                    esAlumno: ficha.tablero.etapa === 'alumno',
                    fuera: ficha.fuera_de_metricas,
                  })
                  if (!r) return
                  onCambio?.()
                  if (r === 'borrado' || r === 'fuera') onClose()
                  else setFicha({ ...ficha, fuera_de_metricas: false })
                }}
                className={BOTON_PELIGRO}
              >
                {ficha.fuera_de_metricas ? null : <Trash2 size={13} />}
                {ficha.fuera_de_metricas ? 'Volver a contar' : ficha.tablero.etapa === 'alumno' ? 'Quitar de los números' : 'Borrar'}
              </button>
            ) : null}
            {ficha?.fuera_de_metricas ? (
              <span className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-gray-500 text-[12px] font-semibold">
                Fuera de los números
              </span>
            ) : null}
          </div>
          {editando && ficha ? (
            <EditarDatos
              email={ficha.email}
              nombre={ficha.nombre}
              telefono={ficha.telefono}
              onCancelar={() => setEditando(false)}
              onGuardado={() => {
                setEditando(false)
                cargar()
                onCambio?.()
              }}
            />
          ) : null}
        </div>

        {!ficha ? (
          <div className="flex justify-center py-16">
            {error ? <p className="text-[13px] text-red-700">{error}</p> : <Loader2 className="animate-spin text-gray-400" size={22} />}
          </div>
        ) : (
          <div className="p-3 sm:p-4 space-y-3">
            {/* Dónde está en el tablero */}
            <Bloque icono={<Sparkles size={15} />} titulo="Matrícula">
              {esAlumno ? (
                <>
                  <p className="text-[13px] text-[#15803D] font-semibold flex items-center gap-1.5">
                    <CheckCircle2 size={15} /> Ya es alumno
                  </p>
                  {/* Si paga en 3 plazos: cuántos lleva y si alguno no entró (14/10). */}
                  {ficha.plan_pagos ? (
                    <div className="mt-3">
                      <PlanPagosFicha key={ficha.plan_pagos.id} plan={ficha.plan_pagos} />
                    </div>
                  ) : null}
                  {ficha.reserva?.estado === 'abierta' ? (
                    <div className="mt-3">
                      <ReservaPlaza
                        email={ficha.email}
                        nombre={ficha.nombre}
                        telefono={ficha.telefono}
                        reserva={ficha.reserva}
                        esAlumno
                        onCambio={(r) => setFicha({ ...ficha, reserva: r })}
                      />
                    </div>
                  ) : null}
                </>
              ) : (
                <>
                  {[
                    { titulo: 'Leads', ids: ETAPAS_LEADS },
                    { titulo: 'Ventas', ids: ETAPAS_VENTAS },
                  ].map((g) => (
                    <div key={g.titulo} className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      <span className="w-14 shrink-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9CA3AF]">{g.titulo}</span>
                      {ETAPAS.filter((e) => g.ids.includes(e.id)).map((e) => (
                        <button
                          key={e.id}
                          onClick={() => mover(e.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-[12px] font-semibold transition-colors ${
                            ficha.tablero.etapa === e.id
                              ? e.id === 'descartado'
                                ? 'bg-gray-600 text-white'
                                : 'bg-gray-900 text-white'
                              : 'border border-[#E5E7EB] bg-white text-gray-800 hover:bg-[#F9FAFB]'
                          }`}
                        >
                          {e.id === 'agendado' ? 'Agendada' : e.id === 'descartado' ? 'Descartado' : e.nombre}
                        </button>
                      ))}
                    </div>
                  ))}
                  {/* Quién la lleva (22/10; desde el 31/10 también en Leads): al
                      otro closer le llega un correo. */}
                  {ficha.tablero ? (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="w-14 shrink-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9CA3AF]">Closer</span>
                      <BotonesReparto
                        email={ficha.email}
                        closerId={ficha.tablero.closer_id || 0}
                        reparto={reparto}
                        mesa={ficha.tablero.mesa === 'ventas' ? 'ventas' : 'leads'}
                        onHecho={(id, nombre) => {
                          setFicha({ ...ficha, tablero: { ...ficha.tablero, closer_id: id, closer: nombre } })
                          onCambio?.()
                        }}
                        pequeno
                      />
                    </div>
                  ) : null}
                  {/* En Seguimiento, lo que se sabe de un toque (09/10): se apunta
                      como nota, y la tarjeta enseña la última sin abrirla. */}
                  {ficha.tablero.etapa === 'seguimiento' ? (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-[12px] text-[#6B7280]">Apuntar:</span>
                      {['Va a pagar', 'Lo piensa'].map((texto) => (
                        <button
                          key={texto}
                          onClick={async () => {
                            const r = await anadirNota(org?.id, ficha.email, texto, accessToken)
                            if (!r.ok) return toast.error(r.error || 'No se ha podido apuntar')
                            toast.success(`Apuntado: ${texto}`)
                            setVueltaNotas((n) => n + 1)
                            onCambio?.()
                          }}
                          className="px-2.5 py-1 rounded-md text-[12px] font-medium border border-[#E5E7EB] bg-white text-gray-800 hover:bg-[#F9FAFB]"
                        >
                          {texto}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {/* Los intentos de contacto (08/11): en Contactado, o si ya hay alguno apuntado. */}
                  {ficha.intentos && ficha.tablero.etapa !== 'alumno' && (ficha.tablero.etapa === 'contactado' || ficha.intentos.nivel > 0) ? (
                    <IntentosContacto
                      orgId={org?.id}
                      token={accessToken}
                      email={ficha.email}
                      datos={ficha.intentos}
                      onCambio={() => {
                        cargar()
                        onCambio?.()
                      }}
                      onDescartar={() => mover('descartado')}
                    />
                  ) : null}
                  <div className="mt-3 flex flex-wrap items-start gap-2">
                    <button onClick={() => setAgendar(true)} className={BOTON}>
                      <CalendarPlus size={13} /> Agendar llamada
                    </button>
                    <EnlacePago email={ficha.email} nombre={ficha.nombre} telefono={ficha.telefono} />
                    {/* Mandarla a Llamadas la pone pendiente allí y la devuelve a
                        Nuevo o Por llamar en el tablero: hay que llamarla (09/10). */}
                    {ficha.templada?.estado === 'pendiente' ? (
                      <span className="inline-flex items-center gap-1.5 h-8 text-[12.5px] text-[#4B5563]">
                        <PhoneCall size={13} className="text-gray-500" />
                        En la lista de Llamadas · pendiente
                      </span>
                    ) : (
                      <button
                        onClick={async () => {
                          const r = await mandarATemplada(
                            org?.id,
                            { email: ficha.email, nombre: ficha.nombre, telefono: ficha.telefono },
                            accessToken
                          )
                          if (!r.ok || !r.datos) return toast.error(r.error || 'No se ha podido mandar')
                          toast.success('En Llamadas, pendiente: vuelve a Nuevo o Por llamar')
                          onCambio?.()
                          cargar()
                        }}
                        className={BOTON}
                      >
                        <PhoneCall size={13} /> Mandar a Llamadas
                      </button>
                    )}
                  </div>
                  {/* Señal para reservar la plaza y lo que falta (06/10). */}
                  <div className="mt-2">
                    <ReservaPlaza
                      email={ficha.email}
                      nombre={ficha.nombre}
                      telefono={ficha.telefono}
                      reserva={ficha.reserva}
                      esAlumno={false}
                      onCambio={(r) => {
                        setFicha({ ...ficha, reserva: r })
                        onCambio?.()
                      }}
                    />
                  </div>
                  <p className="text-[11.5px] text-[#9CA3AF] mt-2">
                    {ficha.tablero.movido_por
                      ? `Movido por ${ficha.tablero.movido_por} ${haceCuanto(ficha.tablero.desde)}`
                      : `Aquí desde ${haceCuanto(ficha.tablero.desde)}`}
                  </p>
                </>
              )}
              {esAlumno ? null : (
              <div className="mt-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#9CA3AF] mb-1.5">Le estamos hablando por</p>
                <div className="flex flex-wrap gap-1.5">
                  {CANALES.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => mover(ficha.tablero.etapa === 'alumno' ? 'contactado' : ficha.tablero.etapa, ficha.tablero.canal === c.id ? '' : c.id)}
                      disabled={esAlumno}
                      className={`px-2.5 py-1 rounded-md text-[12px] font-semibold ${
                        ficha.tablero.canal === c.id ? 'bg-gray-900 text-white' : 'border border-[#E5E7EB] bg-white text-gray-700 hover:bg-[#F9FAFB]'
                      } disabled:opacity-50`}
                    >
                      {c.nombre}
                    </button>
                  ))}
                </div>
              </div>
              )}
            </Bloque>

            {/* Notas y volver a llamar, justo debajo de la matrícula (09/10): son
                las MISMAS en todas partes (Llamadas, la lista de Llamadas, el
                «¿Qué pasó?» de cada llamada, que se apunta aquí como «Llamada
                del 05/10: Lo piensa…»), y son lo primero que hay que leer. */}
            <Bloque icono={<NotebookPen size={15} />} titulo="Notas y volver a llamar">
              <Seguimiento key={vueltaNotas} email={ficha.email} onCambioFecha={onCambioFecha} onCambioNotas={onCambio} />
            </Bloque>

            {/* Lo que contestó en las preguntas y dónde se quedó (08/10: estaba
                guardado pero la ficha no lo enseñaba; solo salía en Llamadas y,
                si no terminaba, ni ahí). */}
            {ficha.admision ? (
              <Bloque
                icono={<ClipboardList size={15} />}
                titulo={ficha.admision.terminado ? 'Proceso de admisión · terminado' : 'Proceso de admisión · a medias'}
              >
                <Estado
                  tono={
                    ficha.admision.reservo ? 'verde' : ficha.admision.terminado ? (ficha.admision.apto ? 'azul' : 'gris') : 'ambar'
                  }
                  className="!items-start !text-[13px] !text-gray-900 [&>span:first-child]:mt-[7px]"
                >
                  {ficha.admision.resumen}
                </Estado>
                {ficha.admision.cuando ? <p className={`${META} mt-1`}>{fechaCorta(ficha.admision.cuando)}</p> : null}
                {ficha.admision.respuestas.length ? (
                  <dl className="mt-3 divide-y divide-[#F3F4F6] border-t border-[#F3F4F6]">
                    {ficha.admision.respuestas.map((r, i) => (
                      <div key={`${r.pregunta}-${i}`} className="py-2">
                        <dt className="text-[12px] text-gray-500">{r.pregunta}</dt>
                        <dd className="text-[13.5px] text-gray-900 whitespace-pre-wrap break-words">{r.respuesta}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className={`${META} mt-2`}>No llegó a contestar ninguna pregunta.</p>
                )}
              </Bloque>
            ) : null}

            {/* Black Friday (29/10): de dónde vino, el ebook y sus correos. */}
            {ficha.black_friday ? <BloqueBlackFriday bf={ficha.black_friday} /> : null}
            {ficha.reto ? <BloqueReto reto={ficha.reto} /> : null}

            {/* A un alumno, lo primero que interesa es lo que ha pagado. */}
            {esAlumno ? bloquePagos : null}
            {esAlumno ? bloqueAvance : null}

            {/* Sus llamadas de Calendly y lo que pasó en cada una (se apunta en Llamadas). */}
            {ficha.llamadas?.length ? (
              <Bloque icono={<CalendarDays size={15} />} titulo="Llamadas">
                <ul className="divide-y divide-[#F3F4F6] -my-1">
                  {ficha.llamadas.map((c) => {
                    const cancelada = c.estado === 'cancelada'
                    const pasada = new Date(c.fin || c.inicio).getTime() < Date.now()
                    const cuando = new Date(c.inicio).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
                    return (
                      <li key={c.id || c.inicio} className="py-2 flex flex-wrap items-start gap-x-3 gap-y-1">
                        <span className={`w-[140px] shrink-0 text-[13px] tabular-nums ${cancelada ? 'text-gray-400 line-through' : 'text-gray-700'}`}>{cuando}</span>
                        <div className="flex-1 min-w-0">
                          {cancelada ? (
                            <Estado>{c.reprogramada ? 'Reprogramada' : 'Cancelada'}</Estado>
                          ) : c.resultado ? (
                            <Estado tono={c.resultado.resultado === 'compra' || c.resultado.resultado === 'pagado' ? 'verde' : c.resultado.resultado === 'piensa' ? 'ambar' : 'gris'}>{c.resultado.nombre}</Estado>
                          ) : pasada ? (
                            <Estado tono="rojo">Sin apuntar qué pasó</Estado>
                          ) : c.confirmada ? (
                            <Estado tono="verde">Confirmada</Estado>
                          ) : (
                            <Estado tono="ambar">Sin confirmar</Estado>
                          )}
                          {c.resultado?.nota ? <p className={`${META} !whitespace-normal mt-0.5`}>{c.resultado.nota}</p> : null}
                        </div>
                        {!cancelada && !pasada ? (
                          <button
                            onClick={() => setCambiarCita({ ...c, nombre: c.nombre || ficha.nombre, telefono: c.telefono || ficha.telefono })}
                            className="text-[13px] font-medium text-[#025dc7] hover:underline shrink-0"
                          >
                            Cambiar hora
                          </button>
                        ) : null}
                        {/* El enlace de la videollamada (Meet o Zoom) de su llamada (02/11): sale de la
                            reserva de Calendly, unido a la persona por su correo. */}
                        {c.enlace && !cancelada && !pasada ? (
                          <div className="basis-full sm:pl-[152px] flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-gray-600">
                            <Video size={13} className="text-gray-400 shrink-0" />
                            <a href={c.enlace} target="_blank" rel="noreferrer" className="text-[#025dc7] hover:underline break-all">
                              {enlaceCorto(c.enlace)}
                            </a>
                            <button
                              onClick={() => navigator.clipboard?.writeText(c.enlace).then(() => toast.success('Enlace copiado'))}
                              className="text-[12.5px] font-medium text-[#025dc7] hover:underline inline-flex items-center gap-1"
                            >
                              <Copy size={12} /> Copiar
                            </button>
                          </div>
                        ) : !cancelada && !pasada ? (
                          <p className={`basis-full sm:pl-[152px] ${META}`}>Aún sin enlace de {c.plataforma || 'videollamada'} en Calendly.</p>
                        ) : null}
                        {/* Sus tres WhatsApp, en orden (02/11). */}
                        {!cancelada && !pasada ? (
                          <div className="basis-full sm:pl-[152px] pt-1">
                            <SecuenciaWhatsApp
                              conMeet={false}
                              cita={{ ...c, nombre: ficha.nombre || c.nombre, telefono: c.telefono || ficha.telefono }}
                              onCambio={(w) =>
                                setFicha((f) =>
                                  f ? { ...f, llamadas: (f.llamadas || []).map((x) => (x.id === c.id ? { ...x, whatsapp: w } : x)) } : f
                                )
                              }
                            />
                          </div>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
              </Bloque>
            ) : null}

            {/* Qué ha visto y de dónde viene */}
            <Bloque icono={<Eye size={15} />} titulo="Qué ha visto">
              <div className="flex flex-wrap gap-1.5">
                <span
                  className={`rounded-md px-2.5 py-1 text-[12px] font-semibold ${ficha.vio_precio ? 'text-[#15803D]' : 'text-gray-500'}`}
                >
                  {ficha.vio_precio ? 'Ha visto el precio' : 'No ha visto el precio'}
                </span>
                {ficha.utm.campaign ? (
                  <span className="rounded-md px-2.5 py-1 text-[12px] font-semibold text-[#B45309]">Campaña: {ficha.utm.campaign}</span>
                ) : null}
                {/* El anuncio concreto (utm_content, 07/10): en Meta, el nombre del anuncio. */}
                {/* Si volvió por el botón de un correo (29/10), su asunto: antes
                    salía «Anuncio: sys-n3». */}
                {ficha.utm.correo ? (
                  <span className="rounded-md px-2.5 py-1 text-[12px] font-semibold text-[#B45309]">Correo: {ficha.utm.correo}</span>
                ) : ficha.utm.content ? (
                  <span
                    className="rounded-md px-2.5 py-1 text-[12px] font-semibold text-[#B45309]"
                    title={ficha.utm.content_meta && ficha.utm.content_meta !== ficha.utm.content ? `En Meta: ${ficha.utm.content_meta}` : undefined}
                  >
                    Anuncio: {ficha.utm.content}
                  </span>
                ) : null}
                {/* En Meta: el conjunto de anuncios (utm_term) y dónde lo vio (utm_placement). */}
                {ficha.utm.term ? (
                  <span className="rounded-md px-2.5 py-1 text-[12px] font-semibold text-gray-600">Conjunto: {ficha.utm.term}</span>
                ) : null}
                {ficha.utm.placement ? (
                  <span className="rounded-md px-2.5 py-1 text-[12px] font-semibold text-gray-600">Ubicación: {ficha.utm.placement}</span>
                ) : null}
              </div>
              {ficha.vio_precio && ficha.precio_por ? <p className="text-[12.5px] text-gray-700 mt-2">{ficha.precio_por}</p> : null}
              {ficha.vino_de ? <p className="text-[12.5px] text-[#6B7280] mt-2">Llegó por {ficha.vino_de}.</p> : null}
              {ficha.paginas.length ? (
                <ol className="mt-2.5 space-y-1">
                  {ficha.paginas.map((p, i) => (
                    <li key={p.id} className="flex items-center gap-2 text-[12.5px] text-gray-800">
                      <span className="w-5 h-5 shrink-0 rounded-full border border-[#E5E7EB] bg-white text-gray-800 text-[10.5px] font-bold flex items-center justify-center">{i + 1}</span>
                      <Globe size={12} className="text-[#9CA3AF] shrink-0" />
                      <span className="truncate">{p.nombre}</span>
                      {p.precio ? <span className="shrink-0 text-[10.5px] font-semibold text-[#15803D]">con precio</span> : null}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-[12px] text-[#9CA3AF] mt-2">No tenemos su recorrido por la web.</p>
              )}
            </Bloque>

            {/* Tareas */}
            <Bloque icono={<CheckCircle2 size={15} />} titulo={(() => { const n = ficha.tareas.filter((t) => t.estado !== 'hecha').length; return n ? `Tareas · ${n} ${n === 1 ? 'pendiente' : 'pendientes'}` : 'Tareas' })()}>
              <TareaForm email={ficha.email} compacto onCreada={tareaCambiada} />
              {ficha.tareas.length ? (
                <div className="mt-2 divide-y divide-[#F3F4F6]">
                  {ficha.tareas.map((t) => (
                    <FilaTarea
                      key={t.id}
                      tarea={t}
                      onCambio={tareaCambiada}
                      onBorrada={(id) => setFicha({ ...ficha, tareas: ficha.tareas.filter((x) => x.id !== id) })}
                    />
                  ))}
                </div>
              ) : null}
            </Bloque>

            {/* Lo que systeme.io sabe: sus etiquetas son "en qué campaña de correos está". */}
            {ficha.systeme ? (
              <Bloque icono={<Tag size={15} />} titulo="En el CRM (systeme.io)">
                {!ficha.systeme.ok ? (
                  <p className="text-[12.5px] text-[#9CA3AF]">No se ha podido consultar: {ficha.systeme.motivo || 'sin respuesta'}.</p>
                ) : ficha.systeme.existe === false ? (
                  <p className="text-[12.5px] text-[#6B7280]">
                    Este correo <strong>no está</strong> en systeme.io.
                  </p>
                ) : (
                  <>
                    {ficha.systeme.etiquetas.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {ficha.systeme.etiquetas.map((t) => (
                          <span key={t} className="rounded-full text-gray-700 px-2.5 py-1 text-[12px] font-semibold">
                            {t}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[12.5px] text-[#6B7280]">Está en el CRM pero sin ninguna etiqueta.</p>
                    )}
                    {ficha.systeme.campos.length ? (
                      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[12px]">
                        {ficha.systeme.campos.map((c) => (
                          <React.Fragment key={c.slug}>
                            <dt className="text-[#9CA3AF]">{c.slug}</dt>
                            <dd className="text-gray-800 break-words">{String(c.valor)}</dd>
                          </React.Fragment>
                        ))}
                      </dl>
                    ) : null}
                  </>
                )}
              </Bloque>
            ) : null}

            {esAlumno ? null : bloquePagos}

            {/* Correos */}
            <Bloque icono={<Mail size={15} />} titulo="Correos de la escuela">
              {ficha.correos.length ? (
                <ul className="divide-y divide-[#F3F4F6]">
                  {ficha.correos.map((c, i) => (
                    <li key={i} className="py-1.5 flex items-start justify-between gap-3 text-[12.5px]">
                      <span className={`min-w-0 ${c.ok ? 'text-gray-800' : 'text-red-700'}`}>
                        {c.asunto}
                        {c.ok ? '' : ' · no salió'}
                      </span>
                      <span className="shrink-0 text-[#9CA3AF]">{fechaCorta(c.created_at)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12.5px] text-[#9CA3AF]">Ninguno registrado todavía.</p>
              )}
              <p className="text-[11px] text-[#9CA3AF] mt-2 leading-relaxed">
                Solo los que manda la escuela, desde el 28 de septiembre. Los de systeme.io se ven en systeme.io.
              </p>
            </Bloque>

            {/* Línea de tiempo */}
            <Bloque icono={<Sparkles size={15} />} titulo="Todo lo que ha pasado">
              <ol className="relative border-l-2 border-[#E5E7EB] ml-1.5 space-y-2.5">
                {ficha.linea.map((i, k) => (
                  <li key={k} className="pl-3.5 relative">
                    <span
                      className={`absolute -left-[7px] top-1 w-3 h-3 rounded-full border-2 border-white ${
                        i.tipo === 'correo' ? 'bg-[#4da3ff]' : i.tipo === 'nota' ? 'bg-[#E4B252]' : i.tipo === 'tarea' ? 'bg-[#9CA3AF]' : 'bg-[#1D0084]'
                      }`}
                    />
                    <p className="text-[12.5px] text-gray-800 leading-snug">
                      {i.tipo === 'correo' ? 'Correo: ' : i.tipo === 'nota' ? `Nota de ${i.autor}: ` : i.tipo === 'tarea' ? 'Tarea: ' : ''}
                      {i.texto}
                    </p>
                    <p className="text-[11px] text-[#9CA3AF]">
                      {fechaCorta(i.cuando)} · {haceCuanto(i.cuando)}
                    </p>
                  </li>
                ))}
              </ol>
            </Bloque>
          </div>
        )}
      </div>
      {cambiarCita ? (
        <NuevaLlamada
          cambiar={cambiarCita}
          onClose={() => setCambiarCita(null)}
          onHecho={() => {
            cargar()
            onCambio?.()
          }}
        />
      ) : null}
      {agendar && ficha ? (
        <NuevaLlamada
          inicial={{ nombre: ficha.nombre, email: ficha.email, telefono: ficha.telefono }}
          onClose={() => setAgendar(false)}
          onHecho={() => {
            cargar()
            onCambio?.()
          }}
        />
      ) : null}
    </div>
  )
}
