'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import { CalendarDays, User, Timer, Radio, ListVideo, Pencil, Check, X, Circle } from 'lucide-react'
import toast from 'react-hot-toast'
import { leerEventos } from '@/hooks/queries/useClasesCalendario'
import { useMisGrupos } from '@/hooks/queries/useMisGrupos'
import { eventoParaMi } from '@/lib/nawar/eventosGrupo'
import { cubre, esVacaciones } from '@/lib/nawar/vacaciones'
import { WEEKDAYS, nextBroadcastLabel, diasDelRecuadro } from '@/lib/course/weeklyClass'
import { CURSO_CLASE_SEMANAL_UUID, ajustesDirecto } from '@/lib/nawar/cursos'
import { getSala, guardarRecuadro, rutaSala } from '@services/salas/salas'
import { useSemanasClase, claveSemanas } from './SemanasClase'
import { useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/keys'
import { textosDeClase } from '@/lib/nawar/palabraClase'

// Cada clase en directo tiene su recuadro (27/10/2026: la clase semanal se
// parte en dos grupos, cada uno con su día y su profe). Se guarda por curso en
// org_config `salas[curso].banner`. La clase semanal de siempre lee el
// recuadro viejo de toda la escuela (`weekly_class_banner`) mientras no se
// guarde el suyo, así que no cambia nada hasta que se edite.
const POR_CONFIRMAR = 'Por confirmar'

/**
 * Debajo de la portada del curso, sin marco: cuándo es la próxima clase y con
 * quién, y un botón grande para entrar. Nació en la Masterclass (27/10/2026,
 * "quitar ese bloque y ponerlo en línea… que se vea claro un botón para
 * entrar") y el 28/10 pasó a TODAS las clases en directo, la clase semanal de
 * siempre incluida ("cambiar el banner antiguo por el nuevo"). El recuadro
 * viejo (subtítulo y cuatro bloques en una tarjeta) se quitó.
 */
export default function WeeklyClassBanner({
  courseUuid,
  grabadas = true,
  nombreCurso,
  enTarjeta = false,
}: {
  courseUuid: string
  /** Dentro de la tarjeta de la cabecera nueva (04/12/2026, lo nuevo): botón a lo ancho. */
  enTarjeta?: boolean
  /** El nombre del curso: en el Spreek Club se dice «sesión», no «clase» (18/11/2026). */
  nombreCurso?: string
  /** La página enseña las clases grabadas: si no, fuera «Clases anteriores» (27/10). */
  grabadas?: boolean
}) {
  const org = useOrg() as any
  const queryClient = useQueryClient()
  const session = useLHSession() as any
  const { isStaff } = useAdminStatus()
  const token: string = session?.data?.tokens?.access_token || ''
  const curso = String(courseUuid || '').replace(/^course_/, '')
  const ajustes = ajustesDirecto(org?.config?.config, curso)
  const esLaDeSiempre = curso === CURSO_CLASE_SEMANAL_UUID
  const stored: any = ajustes.banner || (esLaDeSiempre ? org?.config?.config?.weekly_class_banner : null) || {}
  // «Entrar a la clase» lleva a la sala de la escuela. Y se enseña quién hay dentro.
  const [dentro, setDentro] = useState<string[]>([])
  // Encendida o no, según la escuela AHORA (02/11/2026). La configuración se
  // lee al abrir la página: quien la tenía abierta cuando el profe encendió la
  // sala seguía yendo a Zoom (o a «no hay enlace») hasta recargar. Se pregunta
  // al entrar y cada 30 s mientras la página está a la vista; hasta la primera
  // respuesta manda lo de la configuración.
  const [abiertaAhora, setAbiertaAhora] = useState<boolean | null>(null)
  // ¿Es del equipo EN ESTA clase? Un monitor ve la Masterclass, pero no la
  // cambia (22/11/2026): lo dice el servidor; mientras no contesta, el papel.
  const [equipoAqui, setEquipoAqui] = useState<boolean | null>(null)
  const abierta = abiertaAhora ?? !!ajustes.activo

  useEffect(() => {
    if (!token || !curso) return
    let vivo = true
    const leer = () =>
      getSala(curso, token)
        .then((s) => {
          if (!vivo) return
          setAbiertaAhora(!!s.activo)
          setEquipoAqui(!!s.equipo)
          setDentro(s.activo ? s.presentes || [] : [])
        })
        .catch(() => {})
    leer()
    const t = window.setInterval(() => {
      if (document.visibilityState === 'visible') leer()
    }, 30000)
    return () => {
      vivo = false
      window.clearInterval(t)
    }
  }, [token, curso])

  const desdeConfig = () => ({
    title: stored.title ?? '',
    subtitle: stored.subtitle ?? '',
    live_url: stored.live_url ?? '',
    next_day: stored.next_day ?? '',
    // Día de la semana ('4' = jueves): con esto el banner calcula solo la fecha
    // de la próxima clase, sin tener que cambiarla cada semana.
    next_weekday: stored.next_weekday ?? '',
    // Fecha concreta (AAAA-MM-DD) para una clase suelta o un cambio puntual.
    next_date: stored.next_date ?? '',
    schedule: stored.schedule ?? '',
    teacher: stored.teacher ?? '',
    duration: stored.duration ?? '',
  })
  const [data, setData] = useState(desdeConfig)
  // Si la configuración llega después (la de la página era una copia vieja y
  // se vuelve a pedir), el recuadro se pone al día (19/12/2026: «pongo la
  // fecha, guardo y se queda la antigua»). Antes se quedaba con la primera.
  const firmaConfig = JSON.stringify(stored)
  useEffect(() => {
    setData(desdeConfig())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [firmaConfig])
  const [draft, setDraft] = useState(data)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)

  // Las semanas ya creadas mandan sobre el recuadro (16/11/2026): la franja
  // decía un día distinto del de las semanas o una fecha ya pasada.
  const { data: datosSemanas } = useSemanasClase(curso)
  const diasSemanas = (datosSemanas?.semanas || []).map((s) => s.fecha).filter(Boolean)
  // En vacaciones (las del calendario, para su grupo) no se anuncia la clase de
  // ese día: el 25/12/2026 seguía diciendo «próxima emisión, lunes 28».
  const { data: yo } = useMisGrupos()
  const cierres = leerEventos(org).filter((e: any) => esVacaciones(e) && eventoParaMi(e, yo))
  const deVacaciones = (dia: string) => cierres.some((e: any) => cubre(e, dia))
  // Con la hora: acabada la de hoy, ya sale la siguiente (13/12/2026).
  const proxima = nextBroadcastLabel(data.next_weekday, data.next_date, data.next_day.trim() || POR_CONFIRMAR, new Date(), diasSemanas, data.schedule, deVacaciones)

  function startEdit() {
    setDraft(data)
    setEditing(true)
  }

  async function handleSave() {
    setSaving(true)
    try {
      await guardarRecuadro(curso, draft, token)
      setData(draft)
      // Que el resto de la escuela no siga con la copia vieja de la
      // configuración (5 minutos en el navegador) ni de las semanas.
      queryClient.invalidateQueries({ queryKey: queryKeys.org.detail(org?.slug || '') })
      queryClient.invalidateQueries({ queryKey: claveSemanas(curso) })
      setEditing(false)
      toast.success('Recuadro actualizado')
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo guardar el recuadro')
    } finally {
      setSaving(false)
    }
  }

  function goToRecordings() {
    if (typeof document === 'undefined') return
    // La página nueva por pestañas abre «Clases anteriores» antes de bajar.
    window.dispatchEvent(new Event('nawar:clases-anteriores'))
    setTimeout(() => document.getElementById('sesiones-grabadas')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }

  if (editing) {
    const field = (
      key: keyof typeof draft,
      label: string,
      opts: { textarea?: boolean; placeholder?: string } = {}
    ) => (
      <div>
        <label className="block text-[11px] font-semibold text-[#5A6480] uppercase tracking-wide mb-1">{label}</label>
        {opts.textarea ? (
          <textarea
            value={draft[key]}
            onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
            rows={3}
            placeholder={opts.placeholder}
            className="w-full text-[13px] rounded-lg border border-[#DDE6F5] px-3 py-2 text-gray-800 focus:outline-none focus:border-[#0b2da0] resize-y"
          />
        ) : (
          <input
            value={draft[key]}
            onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
            placeholder={opts.placeholder}
            className="w-full text-[13px] rounded-lg border border-[#DDE6F5] px-3 py-2 text-gray-800 focus:outline-none focus:border-[#0b2da0]"
          />
        )}
      </div>
    )
    return (
      <div className="w-full rounded-2xl bg-white nice-shadow border border-[#DDE6F5] p-4 sm:p-5 space-y-3">
        <h3 className="text-sm font-bold text-[#0B1033]" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif, "Apple Color Emoji", var(--font-emoji, "Segoe UI Emoji")' }}>
          Editar el recuadro de esta clase
        </h3>
        {/* El título ya no vive aquí: es el nombre del curso, que se cambia
            en los ajustes del curso. Tener dos sitios para lo mismo acababa
            siempre en dos títulos distintos, uno encima del otro. Tampoco el
            subtítulo: la franja no lo enseña (la clase semanal enseña la
            descripción del curso debajo). */}
        <p className="text-[12px] text-[#5A6480] leading-relaxed">
          «Entrar a la clase» lleva siempre a la sala de la escuela. Si aún no está encendida, el alumno ve «La clase aún no ha comenzado» y entra solo cuando empiece.
        </p>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#5A6480] uppercase tracking-wide mb-1">
              Días de la semana
            </label>
            {/* Varios días (13/12/2026): el Spreek Club es lunes y viernes. */}
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((d) => {
                const elegidos = diasDelRecuadro(draft.next_weekday).map(String)
                const on = elegidos.includes(d.value)
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => {
                      const otros = on ? elegidos.filter((x) => x !== d.value) : [...elegidos, d.value]
                      setDraft({ ...draft, next_weekday: otros.join(',') })
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[12px] font-semibold border transition-colors ${
                      on ? 'bg-[#0b2da0] border-[#0b2da0] text-white' : 'bg-white border-[#DDE6F5] text-gray-700 hover:text-[#0b2da0]'
                    }`}
                  >
                    {d.label.slice(0, 3)}
                  </button>
                )
              })}
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#5A6480] uppercase tracking-wide mb-1">
              Fecha concreta (opcional)
            </label>
            <input
              type="date"
              value={draft.next_date}
              onChange={(e) => setDraft({ ...draft, next_date: e.target.value })}
              className="w-full text-[13px] rounded-lg border border-[#DDE6F5] px-3 py-2 text-gray-800 focus:outline-none focus:border-[#0b2da0]"
            />
          </div>
        </div>
        <p className="text-[12px] text-[#5A6480] leading-relaxed">
          Con los días de la semana basta (uno o varios): el banner enseña solo la
          fecha de la próxima ({nextBroadcastLabel(draft.next_weekday, draft.next_date, '—', new Date(), diasSemanas, draft.schedule, deVacaciones)})
          y, cuando acaba la clase de hoy, ya la siguiente. La fecha concreta manda por encima — úsala
          para una clase suelta o si un día cambia.
        </p>

        <div className="grid grid-cols-2 gap-3">
          {field('schedule', 'Horario', { placeholder: '19:00 (CET)' })}
          {field('teacher', 'Profe(s)', { placeholder: 'Paul' })}
          {field('duration', 'Duración', { placeholder: '60 min' })}
          {field('next_day', 'Texto libre (si no usas fecha)', { placeholder: 'Por confirmar' })}
        </div>
        <div className="flex items-center gap-2 pt-1">
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0b2da0] text-white text-[13px] font-semibold hover:bg-[#0a2690] transition-colors disabled:opacity-50"
          >
            <Check size={14} /> {saving ? 'Guardando…' : 'Guardar'}
          </button>
          <button
            onClick={() => setEditing(false)}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold text-[#5A6480] hover:text-[#0B1033] transition-colors"
          >
            <X size={14} /> Cancelar
          </button>
        </div>
      </div>
    )
  }

  // «Entrar a la clase» lleva SIEMPRE a la sala de la escuela (12/11/2026:
  // "que no redirija más a Zoom"). Si aún está apagada, la sala dice «La
  // clase aún no ha comenzado» y entra sola en cuanto el profe la enciende.
  // Un enlace de Zoom guardado de antes ya no se usa.
  function botonEntrar(className: string, texto: string) {
    return (
      <Link href={rutaSala(curso)} className={className}>
        <Radio size={17} strokeWidth={2.5} /> {texto}
      </Link>
    )
  }

  // Sin recuadro ni dos columnas (27/10, segunda vuelta: "quitar el marco
  // y ponerlo en línea"): debajo de la portada, como debajo de un vídeo de
  // YouTube, una línea con cuándo, otra con quién, y el botón. Solo lo que
  // se ha rellenado: «Con Por confirmar» no dice nada. Letra gruesa (27/10,
  // "esta letra tan fina no me convence"): la fecha en negrita, no semibold.
  const hora = data.schedule.trim()
  const cuando = hora ? `${proxima} · ${hora}` : proxima
  const profe = data.teacher.trim()
  const duracion = data.duration.trim()
  const enDirecto = abierta && dentro.length > 0
  return (
    <div className="w-full pt-1">
      {enDirecto ? (
        <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#15803D]">
          <Circle size={8} className="fill-[#16A34A] text-[#16A34A]" /> En directo ahora
        </p>
      ) : (
        <p className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.08em] text-[#0b2da0]">
          <CalendarDays size={13} /> Próxima emisión
        </p>
      )}
      <p
        className="mt-1 text-[23px] sm:text-[28px] font-bold tracking-[-0.01em] text-gray-900 leading-tight break-words first-letter:uppercase"
        style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}
      >
        {cuando}
      </p>
      {(profe || duracion || enDirecto) && (
        <p className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-[15px] font-medium text-[#1F2937]">
          {profe && (
            <span className="inline-flex items-center gap-1.5">
              <User size={16} className="text-[#0b2da0]" /> Con {profe}
            </span>
          )}
          {duracion && (
            <span className="inline-flex items-center gap-1.5">
              <Timer size={16} className="text-[#0b2da0]" /> {duracion}
            </span>
          )}
          {enDirecto && (
            <span className="min-w-0 truncate">
              {dentro.length === 1 ? '1 persona en la sala' : `${dentro.length} personas en la sala`}
            </span>
          )}
        </p>
      )}

      <div className={`mt-5 flex flex-col gap-3 ${enTarjeta ? '' : 'sm:flex-row sm:items-center sm:gap-5'}`}>
        {botonEntrar(
          `inline-flex items-center justify-center gap-2 bg-[#0b2da0] hover:bg-[#0a2690] text-white font-bold py-3.5 px-8 rounded-lg text-[15px] transition-colors ${enTarjeta ? 'w-full' : ''}`,
          enDirecto ? 'Entrar ahora' : textosDeClase(nombreCurso)('Entrar a la clase')
        )}
        <div className={`flex items-center justify-center gap-4 ${enTarjeta ? '' : 'sm:justify-start'}`}>
          {grabadas ? (
            <button
              onClick={goToRecordings}
              // En la app ya están las pestañas justo debajo (19/12/2026).
              className="solo-web inline-flex items-center gap-1.5 text-[14px] font-bold text-[#0b2da0] hover:text-[#0B1033] transition-colors"
            >
              <ListVideo size={15} /> {textosDeClase(nombreCurso)('Clases anteriores')}
            </button>
          ) : null}
          {/* El recuadro (día, hora, profe) lo cambia el equipo, también los profes (02/11/2026). */}
          {isStaff && equipoAqui !== false ? (
            <button
              onClick={startEdit}
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#5A6480] hover:text-[#0b2da0] transition-colors"
            >
              <Pencil size={13} /> Editar
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
