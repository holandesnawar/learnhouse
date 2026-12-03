'use client'
/**
 * Las tareas del equipo en la sala de profes (03/12/2026). Usuario: «asignar
 * tareas que no tengan que ver con dar clase, como las clases de YouTube:
 * meter ahí la info, la presentación… más estilo kanban, con tareas
 * pendientes… que sea fácil para ellos».
 *
 * No es otra herramienta: son las tarjetas de los Tableros (descripción,
 * archivos, enlaces, fecha, personas y comentarios), enseñadas en tres
 * columnas que entiende cualquiera: Por hacer · En marcha · Hecho. Moverlas
 * aquí las mueve también en su tablero (la primera columna, una de en medio o
 * la última). Al abrir una, la ficha de siempre de los Tableros.
 *
 * `TareasEquipo` es la pestaña «Tareas»; `TareasEnInicio`, las tres primeras
 * arriba del Inicio de la sala.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { DragDropContext, Draggable, Droppable, type DropResult } from '@hello-pangea/dnd'
import { CalendarBlank, ChatCircle, Check, LinkSimple, Paperclip, Plus } from '@phosphor-icons/react'
import FichaTarjeta from '@components/Pages/Produccion/FichaTarjeta'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import {
  crearTarea,
  getTareas,
  getTodo,
  moverTarea,
  type EstadoTarea,
  type ListaTareas,
  type TareaEquipo,
  type Todo,
} from '@services/produccion/produccion'
import { POPPINS } from './estilo'

const COLUMNAS: { id: EstadoTarea; titulo: string; punto: string; vacia: string }[] = [
  { id: 'por_hacer', titulo: 'Por hacer', punto: '#8A93A3', vacia: 'Nada pendiente.' },
  { id: 'en_marcha', titulo: 'En marcha', punto: '#0b2da0', vacia: 'Arrastra aquí lo que estés haciendo.' },
  { id: 'hecho', titulo: 'Hecho', punto: '#16A34A', vacia: 'Lo terminado de las dos últimas semanas.' },
]

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

function fechaCorta(iso: string): string {
  const [y, m, d] = (iso || '').slice(0, 10).split('-').map(Number)
  if (!y || !m || !d) return ''
  return `${d} ${MESES[m - 1]}`
}

function iniciales(nombre: string): string {
  return (nombre || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
}

const SIGUIENTE: Record<EstadoTarea, { a: EstadoTarea; texto: string } | null> = {
  por_hacer: { a: 'en_marcha', texto: 'Empezar' },
  en_marcha: { a: 'hecho', texto: 'Hecha' },
  hecho: null,
}

/** Lo que hace falta para abrir la ficha de una tarjeta desde fuera de los Tableros. */
function useFicha(orgId: number | undefined, token: string) {
  const [todo, setTodo] = useState<Todo | null>(null)
  useEffect(() => {
    if (!orgId || !token) return
    getTodo(orgId, token).then(setTodo).catch(() => setTodo(null))
  }, [orgId, token])
  return todo
}

function Tarjeta({
  t,
  verPersonas,
  onAbrir,
  onMover,
}: {
  t: TareaEquipo
  verPersonas: boolean
  onAbrir: () => void
  onMover: (a: EstadoTarea) => void
}) {
  const sig = SIGUIENTE[t.estado]
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onAbrir}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onAbrir()
      }}
      className="rounded-xl border border-[#E2E8F4] bg-white p-3 text-left hover:border-[#C5D2EA] focus:outline-none focus:ring-2 focus:ring-[#0b2da0]/20"
    >
      <div className="flex items-center gap-1.5 text-[12px] text-[#6B7393] min-w-0">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: t.tablero_color || '#0b2da0' }} />
        <span className="truncate">
          {t.tablero}
          {t.curso ? ` · ${t.curso}` : ''}
        </span>
      </div>
      <p className={`mt-1 text-[14px] font-semibold leading-snug ${t.estado === 'hecho' ? 'text-[#6B7393] line-through' : 'text-[#0B1033]'}`}>{t.titulo}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#6B7393]">
        {t.vence ? (
          <span className={`inline-flex items-center gap-1 ${t.vencida ? 'font-semibold text-[#C8322B]' : ''}`}>
            <CalendarBlank size={13} />
            {t.vencida ? `Se pasó el ${fechaCorta(t.vence)}` : fechaCorta(t.vence)}
          </span>
        ) : null}
        {t.n_adjuntos ? (
          <span className="inline-flex items-center gap-1">
            <Paperclip size={13} />
            {t.n_adjuntos}
          </span>
        ) : null}
        {t.n_enlaces ? (
          <span className="inline-flex items-center gap-1">
            <LinkSimple size={13} />
            {t.n_enlaces}
          </span>
        ) : null}
        {t.n_comentarios ? (
          <span className="inline-flex items-center gap-1">
            <ChatCircle size={13} />
            {t.n_comentarios}
          </span>
        ) : null}
        {t.columna && t.estado === 'en_marcha' ? <span className="truncate">{t.columna}</span> : null}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex -space-x-1.5">
          {(verPersonas ? t.asignados : []).slice(0, 4).map((a) => (
            <span
              key={`${a.id}-${a.nombre}`}
              title={a.nombre}
              className="h-6 w-6 rounded-full border-2 border-white bg-[#EAF0FE] text-[10px] font-semibold text-[#0b2da0] flex items-center justify-center"
            >
              {iniciales(a.nombre)}
            </span>
          ))}
        </div>
        {sig ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onMover(sig.a)
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F4] px-2 py-1 text-[12px] font-semibold text-[#0b2da0] hover:bg-[#F4F7FD]"
          >
            {sig.a === 'hecho' ? <Check size={12} weight="bold" /> : null}
            {sig.texto}
          </button>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onMover('en_marcha')
            }}
            className="text-[12px] font-semibold text-[#6B7393] hover:text-[#0B1033]"
          >
            Volver a abrir
          </button>
        )}
      </div>
    </div>
  )
}

function NuevaTarea({
  todo,
  orgId,
  token,
  onHecha,
  onCerrar,
}: {
  todo: Todo
  orgId: number
  token: string
  onHecha: () => void
  onCerrar: () => void
}) {
  const tableros = useMemo(
    () =>
      todo.cursos
        .filter((c) => !c.archivado)
        .flatMap((c) => c.tableros.filter((t) => !t.archivado).map((t) => ({ ...t, curso: c.nombre }))),
    [todo],
  )
  const [titulo, setTitulo] = useState('')
  const [tablero, setTablero] = useState<number>(() => {
    try {
      const guardado = Number(localStorage.getItem('nawar.tareas.tablero'))
      if (guardado && tableros.some((t) => t.id === guardado)) return guardado
    } catch {}
    return tableros[0]?.id || 0
  })
  const [para, setPara] = useState<number[]>([todo.yo.id])
  const [vence, setVence] = useState('')
  const [guardando, setGuardando] = useState(false)

  async function guardar() {
    if (!titulo.trim() || !tablero) return
    setGuardando(true)
    try {
      await crearTarea(orgId, { tablero_id: tablero, titulo: titulo.trim(), asignados: para, vence }, token)
      try {
        localStorage.setItem('nawar.tareas.tablero', String(tablero))
      } catch {}
      toast.success('Tarea creada')
      onHecha()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido crear la tarea')
    } finally {
      setGuardando(false)
    }
  }

  const campo = 'w-full rounded-lg border border-[#E2E8F4] bg-white px-3 py-2 text-[14px] text-[#0B1033] focus:outline-none focus:ring-2 focus:ring-[#0b2da0]/20'
  return (
    <EnElCuerpo>
      <div className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center bg-black/30 p-0 sm:p-4" onClick={onCerrar}>
        <div className="w-full sm:max-w-[480px] rounded-t-2xl sm:rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
          <h2 className="text-[18px] font-semibold text-[#0B1033]" style={POPPINS}>
            Nueva tarea
          </h2>
          {tableros.length === 0 ? (
            <p className="mt-3 text-[14px] text-[#4B5565] leading-relaxed">
              Las tareas viven en un tablero. Aún no hay ninguno:{' '}
              {todo.yo.admin ? (
                <Link href="/tableros" className="font-semibold text-[#0b2da0] hover:underline">
                  crea uno en Tableros
                </Link>
              ) : (
                'pídele a un administrador que cree uno en Tableros'
              )}{' '}
              (por ejemplo, «Clases de YouTube»).
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="block text-[13px] font-medium text-[#4B5565] mb-1">Qué hay que hacer</span>
                <input
                  autoFocus
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') guardar()
                  }}
                  placeholder="Grabar el vídeo de YouTube de «de of het»"
                  className={campo}
                />
              </label>
              <label className="block">
                <span className="block text-[13px] font-medium text-[#4B5565] mb-1">Tablero</span>
                <select value={tablero} onChange={(e) => setTablero(Number(e.target.value))} className={campo}>
                  {tableros.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.titulo} · {t.curso}
                    </option>
                  ))}
                </select>
              </label>
              <div>
                <span className="block text-[13px] font-medium text-[#4B5565] mb-1">Para quién</span>
                <div className="flex flex-wrap gap-1.5">
                  {todo.miembros.map((m) => {
                    const si = para.includes(m.id)
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPara((p) => (si ? p.filter((x) => x !== m.id) : [...p, m.id]))}
                        className={`rounded-full border px-3 py-1 text-[13px] ${
                          si ? 'border-[#0b2da0] bg-[#EAF0FE] text-[#0b2da0] font-semibold' : 'border-[#E2E8F4] text-[#4B5565]'
                        }`}
                      >
                        {m.id === todo.yo.id ? 'Yo' : m.nombre.split(' ')[0]}
                      </button>
                    )
                  })}
                </div>
              </div>
              <label className="block">
                <span className="block text-[13px] font-medium text-[#4B5565] mb-1">Para cuándo (si hay fecha)</span>
                <input type="date" value={vence} onChange={(e) => setVence(e.target.value)} className={campo} />
              </label>
              <p className="text-[12.5px] text-[#6B7393]">
                La explicación, la presentación, los enlaces y los archivos se ponen después, al abrir la tarea.
              </p>
            </div>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={onCerrar} className="rounded-lg px-3 py-2 text-[14px] font-semibold text-[#4B5565] hover:bg-[#F4F7FD]">
              Cancelar
            </button>
            {tableros.length ? (
              <button
                type="button"
                onClick={guardar}
                disabled={guardando || !titulo.trim()}
                className="rounded-lg bg-[#0b2da0] px-4 py-2 text-[14px] font-semibold text-white hover:bg-[#0a2690] disabled:opacity-50"
              >
                {guardando ? 'Creando…' : 'Crear tarea'}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </EnElCuerpo>
  )
}

export default function TareasEquipo({
  orgId,
  token,
  admin,
  abrir,
}: {
  orgId?: number
  token: string
  admin: boolean
  /** `?tarea=` del aviso de la campana: abre esa tarea. */
  abrir?: number | null
}) {
  const todo = useFicha(orgId, token)
  const [todas, setTodas] = useState(false)
  const [datos, setDatos] = useState<ListaTareas | null>(null)
  const [error, setError] = useState('')
  const [ficha, setFicha] = useState<number | null>(abrir || null)
  const [nueva, setNueva] = useState(false)

  const cargar = useCallback(async () => {
    if (!orgId || !token) return
    try {
      setDatos(await getTareas(orgId, todas, token))
      setError('')
    } catch (e: any) {
      setError(e?.message || 'No se han podido cargar las tareas')
    }
  }, [orgId, token, todas])

  useEffect(() => {
    cargar()
  }, [cargar])

  async function mover(id: number, a: EstadoTarea) {
    if (!orgId) return
    setDatos((d) => (d ? { ...d, tareas: d.tareas.map((t) => (t.id === id ? { ...t, estado: a } : t)) } : d))
    try {
      await moverTarea(orgId, id, a, token)
      if (a === 'hecho') toast.success('¡Hecha!')
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido mover')
    }
    cargar()
  }

  function alSoltar(r: DropResult) {
    if (!r.destination) return
    const a = r.destination.droppableId as EstadoTarea
    if (a === r.source.droppableId) return
    mover(Number(r.draggableId), a)
  }

  const tareas = datos?.tareas || []
  const abierta = ficha ? tareas.find((t) => t.id === ficha) : undefined
  const pendientes = tareas.filter((t) => t.estado !== 'hecho').length

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold text-[#0B1033]" style={POPPINS}>
            {todas ? 'Las tareas del equipo' : 'Tus tareas'}
          </h2>
          <p className="mt-0.5 text-[13.5px] text-[#6B7393]">
            {datos
              ? pendientes
                ? `${pendientes} por terminar. Arrástralas de columna o usa el botón de cada una.`
                : 'Nada pendiente.'
              : 'Cargando…'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E2E8F4] p-0.5">
            {[
              { v: false, t: 'Las mías' },
              { v: true, t: 'Todo el equipo' },
            ].map((o) => (
              <button
                key={String(o.v)}
                type="button"
                onClick={() => setTodas(o.v)}
                className={`rounded-md px-3 py-1.5 text-[13px] font-semibold ${todas === o.v ? 'bg-[#0b2da0] text-white' : 'text-[#4B5565]'}`}
              >
                {o.t}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setNueva(true)}
            disabled={!todo}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b2da0] px-3 py-2 text-[13.5px] font-semibold text-white hover:bg-[#0a2690] disabled:opacity-50"
          >
            <Plus size={15} weight="bold" />
            Nueva tarea
          </button>
        </div>
      </div>

      {error ? <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700">{error}</p> : null}

      {datos && !tareas.length ? (
        <div className="mt-6 rounded-xl border border-dashed border-[#D6DEEE] px-5 py-8 text-center">
          <p className="text-[15px] font-semibold text-[#0B1033]">{todas ? 'El equipo no tiene tareas abiertas' : 'No tienes tareas'}</p>
          <p className="mt-1 text-[13.5px] text-[#6B7393] max-w-[520px] mx-auto leading-relaxed">
            {admin
              ? 'Crea una con «Nueva tarea» y elige para quién. Para las clases de YouTube, por ejemplo: un tablero «Clases de YouTube» en Tableros y una tarea por vídeo, con su presentación y lo que tiene que decir.'
              : 'Cuando alguien del equipo te asigne una tarea, saldrá aquí y en la campana.'}
          </p>
        </div>
      ) : null}

      {tareas.length ? (
        <DragDropContext onDragEnd={alSoltar}>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {COLUMNAS.map((c) => {
              const lista = tareas.filter((t) => t.estado === c.id)
              return (
                <section key={c.id} className="rounded-2xl bg-[#F4F7FD] p-3 min-w-0">
                  <h3 className="flex items-center gap-2 px-1 text-[13.5px] font-semibold text-[#0B1033]">
                    <span className="h-2 w-2 rounded-full" style={{ background: c.punto }} />
                    {c.titulo}
                    <span className="text-[#8A93A3] font-medium">{lista.length}</span>
                  </h3>
                  <Droppable droppableId={c.id}>
                    {(p) => (
                      <div ref={p.innerRef} {...p.droppableProps} className="mt-2 space-y-2 min-h-[60px]">
                        {lista.map((t, i) => (
                          <Draggable key={t.id} draggableId={String(t.id)} index={i}>
                            {(d) => (
                              <div ref={d.innerRef} {...d.draggableProps} {...d.dragHandleProps}>
                                <Tarjeta t={t} verPersonas={todas} onAbrir={() => setFicha(t.id)} onMover={(a) => mover(t.id, a)} />
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {p.placeholder}
                        {!lista.length ? <p className="px-1 py-3 text-[12.5px] text-[#8A93A3]">{c.vacia}</p> : null}
                      </div>
                    )}
                  </Droppable>
                </section>
              )
            })}
          </div>
        </DragDropContext>
      ) : null}

      <p className="mt-6 text-[12.5px] text-[#8A93A3]">
        Cada tarea es una tarjeta de los{' '}
        <Link href="/tableros" className="font-semibold text-[#0b2da0] hover:underline">
          Tableros
        </Link>
        : ahí se ven por tablero, con todas sus columnas.
      </p>

      {ficha && todo && orgId && (abierta || !datos) ? (
        <FichaTarjeta
          key={ficha}
          orgId={orgId}
          token={token}
          tarjetaId={ficha}
          etiquetas={todo.cursos.find((c) => c.id === abierta?.curso_id)?.etiquetas || []}
          columnas={abierta ? datos?.columnas[String(abierta.tablero_id)] || [] : []}
          tableros={todo.cursos.flatMap((c) => c.tableros)}
          miembros={todo.miembros}
          yo={todo.yo}
          cursoId={abierta?.curso_id || 0}
          onCambio={() => undefined}
          onBorrada={() => setFicha(null)}
          onEtiquetaNueva={() => undefined}
          onCerrar={() => {
            setFicha(null)
            cargar()
          }}
        />
      ) : null}

      {nueva && todo && orgId ? (
        <NuevaTarea
          todo={todo}
          orgId={orgId}
          token={token}
          onCerrar={() => setNueva(false)}
          onHecha={() => {
            setNueva(false)
            cargar()
          }}
        />
      ) : null}
    </div>
  )
}

/** Arriba del Inicio de la sala: lo pendiente de cada uno, si tiene algo. */
export function TareasEnInicio({ orgId, token, ver }: { orgId?: number; token: string; ver: () => void }) {
  const [tareas, setTareas] = useState<TareaEquipo[] | null>(null)
  useEffect(() => {
    if (!orgId || !token) return
    getTareas(orgId, false, token)
      .then((d) => setTareas(d.tareas.filter((t) => t.estado !== 'hecho')))
      .catch(() => setTareas(null))
  }, [orgId, token])
  if (!tareas || !tareas.length) return null
  return (
    <section className="mb-6 rounded-2xl border border-[#E2E8F4] bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold text-[#0B1033]" style={POPPINS}>
          Tus tareas · {tareas.length} por terminar
        </h2>
        <button type="button" onClick={ver} className="text-[13px] font-semibold text-[#0b2da0] hover:underline">
          Ver todas
        </button>
      </div>
      <ul className="mt-2 divide-y divide-[#EEF1F7]">
        {tareas.slice(0, 3).map((t) => (
          <li key={t.id}>
            <button type="button" onClick={ver} className="w-full py-2 flex items-center gap-2 text-left">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: t.tablero_color || '#0b2da0' }} />
              <span className="min-w-0 flex-1 truncate text-[14px] text-[#0B1033]">{t.titulo}</span>
              <span className="shrink-0 text-[12.5px] text-[#6B7393]">{t.estado === 'en_marcha' ? 'En marcha' : 'Por hacer'}</span>
              {t.vence ? (
                <span className={`shrink-0 text-[12.5px] ${t.vencida ? 'font-semibold text-[#C8322B]' : 'text-[#6B7393]'}`}>{fechaCorta(t.vence)}</span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
