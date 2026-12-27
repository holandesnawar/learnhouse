'use client'
import React, { useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import GeneralWrapperStyled from '@components/Objects/StyledElements/Wrappers/GeneralWrapper'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import { updateOrgEvents } from '@services/organizations/orgs'
import { broadcastNotification } from '@services/notifications/broadcast'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { borrarSemana } from '@services/tareas/tareas'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import { getUriWithOrg } from '@services/config/config'
import { leerEventos, useClasesCalendario } from '@/hooks/queries/useClasesCalendario'
import { useMisGrupos } from '@/hooks/queries/useMisGrupos'
import { eventoParaMi, paraQuien } from '@/lib/nawar/eventosGrupo'
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  X,
  Check,
  Loader2,
  Clock,
  ExternalLink,
  CalendarDays,
  Mail,
  Sun,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { confirmar } from '@lib/nawar/confirmar'
import { cubre, esVacaciones, finDe, rangoCorto, sigue, textoRango } from '@/lib/nawar/vacaciones'
import { useEsApp } from '@/lib/nawar/app'

interface LhEvent {
  id: string
  title: string
  date: string // YYYY-MM-DD
  time?: string
  link?: string
  description?: string
  /** Solo para estos grupos de usuarios (25/10/2026). Vacío = para todos. */
  grupos?: number[]
  /** Vacaciones (25/11/2026): de `date` a `hasta`, los dos incluidos. */
  tipo?: 'vacaciones'
  hasta?: string
  /** Una clase en directo: su página. Sale sola, no se edita aquí (25/12/2026). */
  clase?: string
  /** Si esa clase tiene su sesión creada, un administrador la puede quitar (27/12/2026). */
  semana?: number
}

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
const WEEKDAYS_FULL = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

const readEvents = (org: any): LhEvent[] => leerEventos<LhEvent>(org)

function newId() {
  try {
    return crypto.randomUUID()
  } catch {
    return String(Date.now()) + Math.random().toString(36).slice(2, 8)
  }
}

export default function CalendarView({ orgslug }: { orgslug: string }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  // El calendario lo lleva quien da clase, no solo quien dirige la escuela: el
  // profe tiene que poder poner la clase semanal. El backend lo permite igual
  // (`_es_del_equipo` en `services/orgs/orgs.py`), así que el botón y el
  // permiso dicen lo mismo.
  const { isStaff, isAdmin } = useAdminStatus() as any
  const canEdit = !!isStaff
  // Avisar por correo es de administradores (el servidor da 403 al profe, 16/11/2026).
  const canNotify = !!isAdmin
  // Cada uno ve los eventos de su grupo (la beta, la clase semanal; el programa
  // nuevo, la masterclass y los spreekuren). El equipo, todos.
  const { data: yo } = useMisGrupos()
  const [notifying, setNotifying] = useState<string | null>(null)
  // Al llegar desde el email (?evento=…) se resalta ese evento y se lleva la
  // vista hasta él.
  const [focusedEvent, setFocusedEvent] = useState<string | null>(null)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const id = new URLSearchParams(window.location.search).get('evento')
    if (!id) return
    setFocusedEvent(id)
    const timer = setTimeout(() => {
      document.getElementById(`evento-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 350)
    return () => clearTimeout(timer)
  }, [])

  // Avisar por email de una clase ya confirmada. Va a los ALUMNOS de la escuela
  // (no al equipo) y se manda en segundo plano, así que la respuesta es
  // inmediata.
  //
  // `soloAMi` manda el mismo correo, con el mismo texto y las mismas
  // variables, pero solo a quien pulsa. Es la única forma de ver cómo queda de
  // verdad en una bandeja antes de mandárselo a cuarenta personas: la vista
  // previa del panel enseña el diseño, no cómo lo pinta Gmail.
  const notifyEvent = async (ev: LhEvent, soloAMi = false) => {
    if (!org?.id || notifying) return
    const whenText = [
      `${WEEKDAYS_FULL[(dayjs(ev.date).day() + 6) % 7]} ${dayjs(ev.date).date()} de ${MONTHS[dayjs(ev.date).month()].toLowerCase()}`,
      ev.time ? `· ${ev.time}` : '',
    ]
      .filter(Boolean)
      .join(' ')
    const aQuien = ev.grupos?.length ? `a los alumnos de «${paraQuien(ev, yo?.todos).replace(/^Solo /, '')}»` : 'a TODOS los alumnos'
    if (!soloAMi && !(await confirmar(`Se enviará un email ${aQuien} con:\n\n${ev.title}\n${whenText}\n\n¿Enviar?`, { boton: 'Enviar' }))) return
    setNotifying(ev.id)
    // Con enlace de reunión el botón entra directo a la clase; sin él, lleva
    // al evento concreto del calendario (antes caía en la portada).
    const eventUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}?evento=${encodeURIComponent(ev.id)}`
        : ''
    const res = await broadcastNotification(
      {
        org_id: org.id,
        kind: 'class',
        title: ev.title,
        when_text: whenText,
        url: ev.link || '',
        event_url: eventUrl,
        test_only: soloAMi,
        grupos: ev.grupos || [],
      },
      accessToken
    )
    setNotifying(null)
    if (res)
      toast.success(
        soloAMi
          ? 'Enviado solo a ti. Míralo en tu bandeja.'
          : `Aviso enviado a ${res.queued} alumnos.`
      )
    else toast.error('No se pudo enviar el aviso.')
  }

  const [events, setEvents] = useState<LhEvent[]>(() => readEvents(org))
  // La escuela a veces aún no ha cargado al pintar la página: sin esto el
  // calendario se quedaba vacío para siempre (08/11/2026).
  const eventosGuardados = JSON.stringify(readEvents(org))
  useEffect(() => {
    setEvents(JSON.parse(eventosGuardados))
  }, [eventosGuardados])
  const [cursor, setCursor] = useState(() => dayjs().startOf('month'))
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<LhEvent | null>(null)
  // En la app (19/12/2026), el mes compacto como el calendario del iPhone:
  // se toca un día y debajo sale lo que hay ese día.
  const enApp = useEsApp()
  const [elegido, setElegido] = useState(() => dayjs().format('YYYY-MM-DD'))

  const mios = useMemo(() => events.filter((e) => eventoParaMi(e, yo)), [events, yo])
  // Las clases en directo de cada uno salen solas, sin apuntarlas dos veces.
  const clases = useClasesCalendario(mios, !!isStaff)
  const visibles = useMemo(() => [...mios, ...(clases as LhEvent[])], [mios, clases])
  const router = useRouter()
  const queryClient = useQueryClient()
  const [claseAbierta, setClaseAbierta] = useState<LhEvent | null>(null)
  const [quitando, setQuitando] = useState(false)
  /** Quitar una sesión creada (de prueba, o que no se da). Lo mismo que «Quitar
   *  esta clase» en su ficha; antes, desde aquí no se podía. */
  const quitarClase = async (ev: LhEvent) => {
    const ok = await confirmar(
      `¿Quitar «${ev.title}» del ${dayjs(ev.date).date()} de ${MONTHS[dayjs(ev.date).month()].toLowerCase()}?\n\nDeja de salir en el calendario y en la página de los alumnos. Si tenía grabación publicada, asistencia o tareas entregadas, se pierden.`,
      { boton: 'Quitar la clase', peligro: true }
    )
    if (!ok) return
    setQuitando(true)
    try {
      await borrarSemana(ev.semana!, accessToken)
      await queryClient.invalidateQueries({ queryKey: ['tareas', 'semanas'] })
      setClaseAbierta(null)
      toast.success('Clase quitada')
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido quitar')
    } finally {
      setQuitando(false)
    }
  }
  /** Tocar un evento: la clase lleva a su página; lo demás se edita o se abre. */
  const abrir = (ev: LhEvent) => {
    if (ev.clase && ev.semana && isAdmin) setClaseAbierta(ev)
    else if (ev.clase) router.push(getUriWithOrg(orgslug, ev.clase))
    else if (canEdit) setEditing(ev)
    else if (ev.link) window.open(ev.link, '_blank')
  }

  const eventsByDay = useMemo(() => {
    const map: Record<string, LhEvent[]> = {}
    for (const ev of visibles) {
      if (!ev?.date || esVacaciones(ev)) continue
      ;(map[ev.date] ||= []).push(ev)
    }
    return map
  }, [visibles])
  // Las vacaciones van aparte: pintan de otro color todos sus días.
  const vacaciones = useMemo(() => visibles.filter((e) => esVacaciones(e)), [visibles])

  const gridDays = useMemo(() => {
    const first = cursor.startOf('month')
    const offset = (first.day() + 6) % 7 // Monday-start
    const start = first.subtract(offset, 'day')
    return Array.from({ length: 42 }, (_, i) => start.add(i, 'day'))
  }, [cursor])

  const todayStr = dayjs().format('YYYY-MM-DD')
  const monthIndex = cursor.month()

  const upcoming = useMemo(
    () =>
      [...visibles]
        .filter((e) => e.date && sigue(e, todayStr))
        .sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
        .slice(0, 8),
    [visibles, todayStr]
  )

  const persist = async (next: LhEvent[]) => {
    setSaving(true)
    try {
      await updateOrgEvents(org.id, { events: next }, accessToken)
      setEvents(next)
    } catch {
      toast.error('No se pudo guardar el calendario')
      throw new Error('save failed')
    } finally {
      setSaving(false)
    }
  }

  const saveEvent = async (ev: LhEvent) => {
    if (!ev.title.trim() || !ev.date) {
      toast.error('Pon al menos un título y una fecha')
      return
    }
    if (esVacaciones(ev)) ev = { ...ev, hasta: finDe(ev), time: '', link: '' }
    const exists = events.some((e) => e.id === ev.id)
    const next = exists ? events.map((e) => (e.id === ev.id ? ev : e)) : [...events, ev]
    try {
      await persist(next)
      setEditing(null)
      toast.success(esVacaciones(ev) ? 'Vacaciones guardadas' : 'Evento guardado')
    } catch {
      /* toast already shown */
    }
  }

  const deleteEvent = async (id: string) => {
    try {
      await persist(events.filter((e) => e.id !== id))
      setEditing(null)
    } catch {
      /* toast already shown */
    }
  }

  // Al cambiar de mes, en la app queda elegido hoy (si es este mes) o el día 1.
  const irAMes = (m: dayjs.Dayjs) => {
    setCursor(m)
    setElegido(m.isSame(dayjs(), 'month') ? dayjs().format('YYYY-MM-DD') : m.format('YYYY-MM-DD'))
  }
  const openNew = (date?: string) =>
    setEditing({ id: newId(), title: '', date: date || todayStr, time: '', link: '', description: '' })
  const openVacaciones = () => setEditing({ id: newId(), tipo: 'vacaciones', title: 'Vacaciones', date: todayStr, hasta: todayStr, description: '' })

  return (
    <GeneralWrapperStyled>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 pb-5">
        <div className="flex items-center gap-2">
          <h1 className="text-[26px] sm:text-[30px] font-bold text-[#0B1033] tracking-tight" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}>Calendario</h1>
        </div>
        {canEdit && (
          <div className="flex items-center gap-2">
            <button
              onClick={openVacaciones}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[#E2E7F0] bg-white hover:bg-[#F7F9FD] text-[#0B1033] text-sm font-semibold transition-colors"
            >
              <Sun size={16} /> Añadir vacaciones
            </button>
            <button
              onClick={() => openNew()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#0b2da0] hover:bg-[#0a2690] text-white text-sm font-semibold transition-colors"
            >
              <Plus size={16} /> Añadir evento
            </button>
          </div>
        )}
      </div>

      {/* Month nav */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold text-gray-900">
          {MONTHS[monthIndex]} {cursor.year()}
        </h2>
        <div className="flex items-center gap-1">
          <button onClick={() => irAMes(cursor.subtract(1, 'month'))} className="p-2 rounded-lg text-gray-500" aria-label="Mes anterior">
            <ChevronLeft size={18} />
          </button>
          <button onClick={() => irAMes(dayjs().startOf('month'))} className="px-3 py-1.5 rounded-lg text-sm font-medium text-gray-600">
            Hoy
          </button>
          <button onClick={() => irAMes(cursor.add(1, 'month'))} className="p-2 rounded-lg text-gray-500" aria-label="Mes siguiente">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {enApp ? (
        <MesApp
          dias={gridDays}
          mes={monthIndex}
          hoy={todayStr}
          elegido={elegido}
          onElegir={setElegido}
          eventosDe={(d) => eventsByDay[d] || []}
          vacacionDe={(d) => vacaciones.find((v) => cubre(v, d))}
          onAbrir={abrir}
          onNuevo={canEdit ? () => openNew(elegido) : undefined}
        />
      ) : (
      <>
      {/* Month grid */}
      <div className="bg-white nice-shadow rounded-lg overflow-hidden">
        <div className="grid grid-cols-7 border-b border-gray-100">
          {WEEKDAYS.map((d) => (
            <div key={d} className="px-2 py-2 text-center text-[11px] font-semibold text-gray-400 uppercase tracking-wide">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {gridDays.map((day) => {
            const dStr = day.format('YYYY-MM-DD')
            const inMonth = day.month() === monthIndex
            const isToday = dStr === todayStr
            const dayEvents = eventsByDay[dStr] || []
            const vac = vacaciones.find((v) => cubre(v, dStr))
            // El nombre de las vacaciones, el primer día y cada lunes (en la semana se lee de un vistazo).
            const rotulo = vac && (dStr === vac.date || day.day() === 1)
            return (
              <div
                key={dStr}
                onClick={canEdit ? () => openNew(dStr) : undefined}
                className={`min-h-[84px] border-b border-r border-gray-100 p-1.5 ${
                  vac ? (inMonth ? 'bg-[#FFFBF2]' : 'bg-[#FFFBF2]/60') : inMonth ? 'bg-white' : 'bg-gray-50/50'
                } ${canEdit ? 'cursor-pointer hover:bg-[#0b2da0]/5' : ''}`}
                title={vac ? `${vac.title || 'Vacaciones'} · ${rangoCorto(vac)}` : undefined}
              >
                <div className="flex justify-end">
                  <span
                    className={`inline-flex items-center justify-center w-6 h-6 text-xs rounded-full ${
                      isToday ? 'bg-[#0b2da0] text-white font-bold' : inMonth ? 'text-gray-700' : 'text-gray-300'
                    }`}
                  >
                    {day.date()}
                  </span>
                </div>
                <div className="mt-1 space-y-1">
                  {rotulo ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        if (canEdit) setEditing(vac)
                      }}
                      className={`w-full flex items-center gap-1.5 text-left rounded px-1 py-0.5 text-[12px] text-[#8A6A2A] ${canEdit ? '' : 'cursor-default'}`}
                    >
                      <Sun size={12} className="shrink-0" />
                      <span className="hidden sm:inline truncate font-semibold">{vac!.title || 'Vacaciones'}</span>
                    </button>
                  ) : null}
                  {dayEvents.slice(0, 3).map((ev) => (
                    <button
                      key={ev.id}
                      onClick={(e) => {
                        e.stopPropagation()
                        abrir(ev)
                      }}
                      className="w-full flex items-center gap-1.5 text-left rounded px-1 py-0.5 text-[12px] text-[#0B1033]"
                      title={ev.title}
                    >
                      {/* Como en un calendario de verdad: punto, hora y título, sin pastilla (08/11). */}
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0b2da0] shrink-0" />
                      {/* En el móvil la casilla es estrecha: solo el punto (el detalle va en la lista de abajo). */}
                      {ev.time ? <span className="hidden sm:inline text-[#6B7393] tabular-nums shrink-0">{ev.time}</span> : null}
                      <span className="hidden sm:inline truncate font-medium">{ev.title}</span>
                    </button>
                  ))}
                  {dayEvents.length > 3 && (
                    <span className="block text-[10px] text-gray-400 px-1.5">+{dayEvents.length - 3} más</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      </>
      )}

      {/* Upcoming agenda */}
      <div className="mt-8">
        <h2 className={`${enApp ? 'text-[20px]' : 'text-lg'} font-bold text-gray-900 mb-3`}>Próximos eventos</h2>
        {upcoming.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 px-4 border-2 border-dashed border-gray-100 rounded-2xl bg-gray-50/30 text-center">
            <CalendarDays size={26} className="text-gray-300 mb-2" />
            <p className="text-sm text-gray-400">No hay eventos próximos.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {upcoming.map((ev) => (
              <div
                key={ev.id}
                id={`evento-${ev.id}`}
                className={`bg-white nice-shadow rounded-lg p-4 flex items-start gap-4 transition-shadow ${
                  focusedEvent === ev.id ? 'ring-2 ring-[#0b2da0]' : ''
                }`}
              >
                <div className="shrink-0 w-12 text-center">
                  {esVacaciones(ev) ? (
                    <Sun size={22} className="mx-auto mt-1 text-[#8A6A2A]" />
                  ) : (
                    <>
                      <div className="text-[11px] font-semibold text-[#0b2da0] uppercase">{MONTHS[dayjs(ev.date).month()].slice(0, 3)}</div>
                      <div className="text-xl font-bold text-gray-900 leading-none">{dayjs(ev.date).date()}</div>
                    </>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-gray-900">{ev.title}</h3>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                    <span className="first-letter:uppercase">
                      {esVacaciones(ev)
                        ? `${textoRango(ev)}${ev.date <= todayStr ? ' · ahora' : ''}`
                        : `${WEEKDAYS_FULL[(dayjs(ev.date).day() + 6) % 7]} ${dayjs(ev.date).date()} de ${MONTHS[dayjs(ev.date).month()].toLowerCase()}`}
                    </span>
                    {ev.time && (
                      <span className="inline-flex items-center gap-1">
                        <Clock size={12} /> {ev.time}
                      </span>
                    )}
                    {canEdit && ev.grupos?.length ? <span className="text-[#0b2da0]">{paraQuien(ev, yo?.todos)}</span> : null}
                  </div>
                  {ev.description && <p className="mt-1 text-sm text-gray-600 whitespace-pre-line">{ev.description}</p>}
                  {ev.clase ? (
                    <button type="button" onClick={() => abrir(ev)} className="mt-2 text-sm font-semibold text-[#0b2da0] hover:underline">
                      Ver la clase
                    </button>
                  ) : null}
                  {ev.link && (
                    <a
                      href={ev.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0b2da0] hover:underline"
                    >
                      <ExternalLink size={14} /> Unirse / Abrir
                    </a>
                  )}
                </div>
                {canEdit && !ev.clase && (
                  <div className="shrink-0 flex items-center gap-1">
                    {canNotify && !esVacaciones(ev) ? (
                    <>
                    <button
                      onClick={() => notifyEvent(ev)}
                      disabled={notifying === ev.id}
                      className={`px-2.5 py-1.5 rounded-lg text-[12px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        notifying === ev.id
                          ? 'text-gray-400 cursor-not-allowed'
                          : 'text-[#0b2da0]'
                      }`}
                      title="Avisar a los alumnos por email"
                    >
                      <Mail size={14} /> {notifying === ev.id ? 'Enviando…' : 'Avisar'}
                    </button>
                    <button
                      onClick={() => notifyEvent(ev, true)}
                      disabled={notifying === ev.id}
                      className="px-2.5 py-1.5 rounded-lg text-[12px] font-semibold text-gray-500 hover:text-[#0b2da0] transition-colors disabled:opacity-50"
                      title="Enviarme este aviso solo a mí, para verlo antes"
                    >
                      Probar
                    </button>
                    </>
                    ) : null}
                    <button onClick={() => setEditing(ev)} className="p-2 text-gray-400 hover:text-gray-700" aria-label="Editar evento">
                      <Pencil size={15} />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {claseAbierta ? (
        <EnElCuerpo>
          <div className="ventana-app fixed inset-0 z-[1000] flex items-center justify-center bg-[#0a1656]/40 p-4" onClick={() => setClaseAbierta(null)}>
            <div role="dialog" aria-modal="true" className="w-full max-w-[420px] rounded-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-[18px] font-bold leading-snug text-[#0B1033]">{claseAbierta.title}</h2>
                <button type="button" onClick={() => setClaseAbierta(null)} aria-label="Cerrar" className="-mr-1 -mt-1 p-1.5 text-[#3B4262] hover:text-[#0B1033]">
                  <X size={18} />
                </button>
              </div>
              <p className="mt-1.5 text-[14.5px] text-[#3B4262]">
                <span className="inline-block first-letter:uppercase">
                  {WEEKDAYS_FULL[(dayjs(claseAbierta.date).day() + 6) % 7]} {dayjs(claseAbierta.date).date()} de {MONTHS[dayjs(claseAbierta.date).month()].toLowerCase()}
                </span>
                {claseAbierta.time ? ` · ${claseAbierta.time}` : ''}
                {claseAbierta.description ? ` · ${claseAbierta.description}` : ''}
              </p>
              <div className="mt-6 flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={quitando}
                  onClick={() => quitarClase(claseAbierta)}
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#B4413C] hover:text-[#8E2F2B] disabled:opacity-60"
                >
                  <Trash2 size={15} /> {quitando ? 'Quitando…' : 'Quitar esta clase'}
                </button>
                <button
                  type="button"
                  onClick={() => router.push(getUriWithOrg(orgslug, claseAbierta.clase!))}
                  className="h-10 rounded-lg bg-[#0b2da0] px-4 text-[14px] font-semibold text-white hover:bg-[#0a2690]"
                >
                  Ver la clase
                </button>
              </div>
            </div>
          </div>
        </EnElCuerpo>
      ) : null}

      {/* Editor modal */}
      {editing && (
        <EventModal
          event={editing}
          saving={saving}
          onClose={() => setEditing(null)}
          onSave={saveEvent}
          onDelete={events.some((e) => e.id === editing.id) ? () => deleteEvent(editing.id) : undefined}
          grupos={(yo?.todos || []).filter((g) => !/^(testers?|pruebas)$/i.test(g.nombre.trim()))}
        />
      )}
    </GeneralWrapperStyled>
  )
}

function EventModal({
  event,
  saving,
  onClose,
  onSave,
  onDelete,
  grupos = [],
}: {
  event: LhEvent
  saving: boolean
  onClose: () => void
  onSave: (e: LhEvent) => void
  onDelete?: () => void
  grupos?: { id: number; nombre: string }[]
}) {
  const [form, setForm] = useState<LhEvent>(event)
  const set = (k: keyof LhEvent, v: string) => setForm((f) => ({ ...f, [k]: v }))
  const vac = esVacaciones(form)

  return (
    <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4" style={{ zIndex: 60 }}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-xl nice-shadow p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">{vac ? (onDelete ? 'Editar vacaciones' : 'Nuevas vacaciones') : onDelete ? 'Editar evento' : 'Nuevo evento'}</h3>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Título *</label>
            <input value={form.title} onChange={(e) => set('title', e.target.value)} placeholder={vac ? 'Vacaciones de Navidad' : 'Clase semanal A0-A1'} className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#0b2da0]/30" />
          </div>
          {vac ? (
            <>
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Desde *</label>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value, hasta: f.hasta && f.hasta >= e.target.value ? f.hasta : e.target.value }))}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#0b2da0]/30"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Hasta *</label>
                  <input type="date" min={form.date} value={form.hasta || ''} onChange={(e) => set('hasta', e.target.value)} className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#0b2da0]/30" />
                </div>
              </div>
              {form.date ? <p className="-mt-1 text-[12.5px] text-[#6B7393] first-letter:uppercase">{textoRango(form)}, los dos días incluidos.</p> : null}
            </>
          ) : (
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Fecha *</label>
              <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#0b2da0]/30" />
            </div>
            <div className="w-32">
              <label className="block text-sm font-medium text-gray-700 mb-1">Hora</label>
              <input type="time" value={form.time || ''} onChange={(e) => set('time', e.target.value)} className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#0b2da0]/30" />
            </div>
          </div>
          )}
          {vac ? null : (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Enlace (Zoom, Meet…)</label>
            <input value={form.link || ''} onChange={(e) => set('link', e.target.value)} placeholder="https://…" className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#0b2da0]/30" />
          </div>
          )}
          {grupos.length ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Para quién</label>
              <select
                value={form.grupos?.[0] ? String(form.grupos[0]) : ''}
                onChange={(e) => setForm((f) => ({ ...f, grupos: e.target.value ? [Number(e.target.value)] : [] }))}
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#0b2da0]/30 bg-white"
              >
                <option value="">Todos los alumnos</option>
                {grupos.map((g) => (
                  <option key={g.id} value={g.id}>
                    Solo {g.nombre}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Descripción</label>
            <textarea value={form.description || ''} onChange={(e) => set('description', e.target.value)} placeholder={vac ? 'No hay clases en directo. La formación y la comunidad siguen abiertas.' : ''} rows={3} className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#0b2da0]/30 resize-y" />
          </div>
        </div>
        <div className="flex items-center justify-between pt-1">
          {onDelete ? (
            <button onClick={onDelete} disabled={saving} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-rose-600 hover:bg-rose-50">
              <Trash2 size={15} /> Eliminar
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-medium text-gray-600">Cancelar</button>
            <button onClick={() => onSave(form)} disabled={saving} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0b2da0] text-white text-sm font-semibold hover:bg-[#0a2690] disabled:opacity-60">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Guardar
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}


/* El mes en la app (19/12/2026): sin casillas con borde, el número en el
   centro, un punto si ese día hay algo y debajo lo del día que se toca. */
function MesApp({
  dias, mes, hoy, elegido, onElegir, eventosDe, vacacionDe, onAbrir, onNuevo,
}: {
  dias: dayjs.Dayjs[]
  mes: number
  hoy: string
  elegido: string
  onElegir: (d: string) => void
  eventosDe: (d: string) => LhEvent[]
  vacacionDe: (d: string) => LhEvent | undefined
  onAbrir: (ev: LhEvent) => void
  onNuevo?: () => void
}) {
  // Solo las semanas que tienen algún día del mes.
  const semanas: dayjs.Dayjs[][] = []
  for (let i = 0; i < dias.length; i += 7) {
    const semana = dias.slice(i, i + 7)
    if (semana.some((d) => d.month() === mes)) semanas.push(semana)
  }
  const delDia = eventosDe(elegido)
  const vac = vacacionDe(elegido)
  const d = dayjs(elegido)
  const titulo = elegido === hoy
    ? `Hoy, ${WEEKDAYS_FULL[(d.day() + 6) % 7].toLowerCase()} ${d.date()}`
    : `${WEEKDAYS_FULL[(d.day() + 6) % 7]} ${d.date()} de ${MONTHS[d.month()].toLowerCase()}`
  return (
    <div>
      <div className="grid grid-cols-7 mb-1">
        {WEEKDAYS.map((w) => (
          <div key={w} className="text-center text-[12px] font-medium text-[#8A93A3]">{w.charAt(0)}</div>
        ))}
      </div>
      {semanas.map((semana, i) => (
        <div key={i} className="grid grid-cols-7">
          {semana.map((dia) => {
            const ds = dia.format('YYYY-MM-DD')
            const enMes = dia.month() === mes
            const esHoy = ds === hoy
            const esElegido = ds === elegido
            const hay = eventosDe(ds).length > 0
            const enVac = !!vacacionDe(ds)
            return (
              <button
                key={ds}
                type="button"
                onClick={() => onElegir(ds)}
                className="h-[52px] flex flex-col items-center justify-start pt-1.5"
              >
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-[17px] tabular-nums ${
                    esElegido
                      ? esHoy ? 'bg-[#0b2da0] text-white font-semibold' : 'bg-[#0B1033] text-white font-semibold'
                      : esHoy ? 'text-[#0b2da0] font-semibold' : enMes ? 'text-[#0B1033]' : 'text-[#C4C9D4]'
                  }`}
                >
                  {dia.date()}
                </span>
                <span className="h-1.5 mt-0.5 flex items-center gap-0.5">
                  {hay && <span className="w-1.5 h-1.5 rounded-full bg-[#0b2da0]" />}
                  {enVac && <span className="w-1.5 h-1.5 rounded-full bg-[#E4B252]" />}
                </span>
              </button>
            )
          })}
        </div>
      ))}

      <div className="mt-4 border-t border-[#E6E8EE] pt-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[17px] font-semibold text-[#0B1033] first-letter:uppercase">{titulo}</h2>
          {onNuevo && (
            <button type="button" onClick={onNuevo} aria-label="Añadir evento este día" className="w-9 h-9 -mr-1 flex items-center justify-center text-[#0b2da0]">
              <Plus size={22} />
            </button>
          )}
        </div>
        {vac && (
          <div className="flex items-center gap-2.5 py-2 text-[15px] text-[#8A6A2A]">
            <Sun size={18} className="shrink-0" />
            <span className="font-medium">{vac.title || 'Vacaciones'}</span>
            <span className="text-[13px] text-[#A88B4E]">{rangoCorto(vac)}</span>
          </div>
        )}
        {delDia.length === 0 && !vac ? (
          <p className="py-2 text-[15px] text-[#8A93A3]">Nada este día.</p>
        ) : (
          <div className="divide-y divide-[#EEF1F6]">
            {delDia
              .slice()
              .sort((a, b) => (a.time || '').localeCompare(b.time || ''))
              .map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onAbrir(ev)}
                  className="w-full text-left flex items-start gap-3 py-3"
                >
                  <span className="w-1 self-stretch rounded-full bg-[#0b2da0] shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-semibold text-[#0B1033]">{ev.title}</span>
                    <span className="block text-[14px] text-[#6B7393]">
                      {ev.time ? ev.time : 'Todo el día'}
                      {ev.link ? ' · Toca para abrir' : ''}
                    </span>
                  </span>
                </button>
              ))}
          </div>
        )}
      </div>
    </div>
  )
}
