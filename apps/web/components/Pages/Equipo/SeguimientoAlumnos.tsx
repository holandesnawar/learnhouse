'use client'
/**
 * Seguimiento de cada alumno, semana a semana (03/12/2026). Usuario: «una
 * nueva pestaña, Seguimiento, donde salga cada alumno y ponga yo notas internas
 * semana por semana… cómo los veo, qué necesitan y qué les preocupa; esto solo
 * lo debe ver Miguel el monitor para enfocarse en ellos».
 *
 * La misma pieza en dos sitios: Panel → Alumnos → Seguimiento (el
 * administrador escribe) y la sala de profesores → «Alumnos» (el monitor lee).
 * El servidor decide quién la ve y quién escribe
 * (apps/api/src/services/equipo/seguimiento_alumnos.py).
 */
import React, { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, History, Pencil, Search } from 'lucide-react'
import toast from 'react-hot-toast'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { mediaSrc } from '@services/messages/direct'
import {
  getSeguimientoAlumnos,
  guardarNotaSeguimiento,
  type AlumnoSeguimiento,
  type DatosSeguimiento,
  type EstadoSeguimiento,
  type NotaSeguimiento,
} from '@services/equipo/equipo'
import { rangoSemana } from './TemaSemana'

const ESTADOS: { id: EstadoSeguimiento; nombre: string; color: string }[] = [
  { id: 'bien', nombre: 'Va bien', color: '#16A34A' },
  { id: 'regular', nombre: 'Regular', color: '#D4A017' },
  { id: 'atencion', nombre: 'Necesita atención', color: '#C8322B' },
]
const colorEstado = (e: EstadoSeguimiento) => ESTADOS.find((x) => x.id === e)?.color || '#C5CBD8'
const nombreEstado = (e: EstadoSeguimiento) => ESTADOS.find((x) => x.id === e)?.nombre || ''
const ORDEN: Record<string, number> = { atencion: 0, regular: 1, bien: 2, '': 3 }

const masSemanas = (lunes: string, n: number) => {
  const [a, m, d] = lunes.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d + 7 * n)).toISOString().slice(0, 10)
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic']
const diaCorto = (iso: string) => {
  const [a, m, d] = (iso || '').slice(0, 10).split('-').map(Number)
  return a && m && d ? `${d} ${MESES[m - 1]}` : ''
}

function Lineas({ nota }: { nota: NotaSeguimiento }) {
  const partes: [string, string][] = [
    ['Cómo lo veo', nota.como_va],
    ['Qué necesita', nota.necesita],
    ['Qué le preocupa', nota.preocupa],
  ]
  return (
    <div className="space-y-1.5">
      {nota.estado ? (
        <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold" style={{ color: colorEstado(nota.estado) }}>
          <span className="h-2 w-2 rounded-full" style={{ background: colorEstado(nota.estado) }} />
          {nombreEstado(nota.estado)}
        </p>
      ) : null}
      {partes
        .filter(([, t]) => t)
        .map(([titulo, t]) => (
          <p key={titulo} className="text-[14px] leading-relaxed text-[#1F2433] whitespace-pre-wrap">
            <span className="font-semibold text-[#0B1033]">{titulo}: </span>
            {t}
          </p>
        ))}
      <p className="text-[12px] text-[#8A93A3]">
        {nota.por ? `${nota.por} · ` : ''}
        {diaCorto(nota.cambiado_at)}
      </p>
    </div>
  )
}

function Editor({
  nota,
  onGuardar,
  onCerrar,
}: {
  nota?: NotaSeguimiento
  onGuardar: (d: Pick<NotaSeguimiento, 'estado' | 'como_va' | 'necesita' | 'preocupa'>) => Promise<void>
  onCerrar: () => void
}) {
  const [estado, setEstado] = useState<EstadoSeguimiento>(nota?.estado || '')
  const [comoVa, setComoVa] = useState(nota?.como_va || '')
  const [necesita, setNecesita] = useState(nota?.necesita || '')
  const [preocupa, setPreocupa] = useState(nota?.preocupa || '')
  const [guardando, setGuardando] = useState(false)
  const campo = 'mt-1 w-full rounded-lg border border-[#DDE3EF] px-3 py-2 text-[14px] outline-none focus:border-[#0b2da0]'
  const guardar = async () => {
    setGuardando(true)
    try {
      await onGuardar({ estado, como_va: comoVa, necesita, preocupa })
    } finally {
      setGuardando(false)
    }
  }
  return (
    <div className="mt-3 rounded-xl border border-[#DDE3EF] bg-[#F8FAFE] p-4">
      <div className="flex flex-wrap gap-1.5">
        {ESTADOS.map((e) => (
          <button
            key={e.id}
            type="button"
            onClick={() => setEstado(estado === e.id ? '' : e.id)}
            className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold ${
              estado === e.id ? 'border-[#0B1033] bg-white text-[#0B1033]' : 'border-[#DDE3EF] bg-white text-[#5B6382] hover:text-[#0B1033]'
            }`}
          >
            <span className="h-2 w-2 rounded-full" style={{ background: e.color }} />
            {e.nombre}
          </button>
        ))}
      </div>
      <label className="mt-3 block text-[13px] font-semibold text-[#0B1033]">Cómo lo veo</label>
      <textarea value={comoVa} onChange={(e) => setComoVa(e.target.value)} rows={2} maxLength={3000} className={campo} placeholder="Cómo avanza esta semana, con tus palabras" />
      <label className="mt-3 block text-[13px] font-semibold text-[#0B1033]">Qué necesita</label>
      <textarea value={necesita} onChange={(e) => setNecesita(e.target.value)} rows={2} maxLength={3000} className={campo} placeholder="Más conversación, que le escribamos, repasar la lección 3…" />
      <label className="mt-3 block text-[13px] font-semibold text-[#0B1033]">Qué le preocupa</label>
      <textarea value={preocupa} onChange={(e) => setPreocupa(e.target.value)} rows={2} maxLength={3000} className={campo} placeholder="Lo que te ha contado o lo que notas" />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={guardar}
          disabled={guardando}
          className="h-9 rounded-lg bg-[#0b2da0] px-4 text-[13.5px] font-semibold text-white hover:bg-[#0a2690] disabled:opacity-60"
        >
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" onClick={onCerrar} className="h-9 px-3 text-[13.5px] font-semibold text-[#5B6382] hover:text-[#0B1033]">
          Cancelar
        </button>
        <span className="text-[12.5px] text-[#6B7393]">Dejarlo todo vacío borra la nota de esta semana.</span>
      </div>
    </div>
  )
}

function FilaAlumno({
  alumno,
  notas,
  semana,
  esta,
  puedeEscribir,
  onGuardar,
}: {
  alumno: AlumnoSeguimiento
  notas: NotaSeguimiento[]
  semana: string
  esta: string
  puedeEscribir: boolean
  onGuardar: (semana: string, d: Pick<NotaSeguimiento, 'estado' | 'como_va' | 'necesita' | 'preocupa'>) => Promise<void>
}) {
  const [editando, setEditando] = useState(false)
  const [historial, setHistorial] = useState(false)
  const nota = notas.find((n) => n.semana === semana)
  const antes = notas.filter((n) => n.semana < semana)
  const ultima = !nota ? antes[0] : undefined

  return (
    <li className="py-4">
      <div className="flex items-start gap-3">
        <AvatarPersona nombre={alumno.nombre} src={alumno.avatar ? mediaSrc(alumno.avatar) : null} size={36} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <p className="text-[15px] font-semibold text-[#0B1033]">{alumno.nombre}</p>
            {nota?.estado ? <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: colorEstado(nota.estado) }} title={nombreEstado(nota.estado)} /> : null}
          </div>
          <p className="text-[12.5px] text-[#6B7393]">
            {[alumno.grupos.join(' · '), alumno.ultima_vez ? `entró el ${diaCorto(alumno.ultima_vez)}` : 'aún no ha entrado'].filter(Boolean).join(' · ')}
          </p>
          <div className="mt-2">
            {nota && !editando ? (
              <Lineas nota={nota} />
            ) : !editando ? (
              <p className="text-[13.5px] text-[#8A93A3]">
                Sin nota {semana === esta ? 'esta semana' : 'esa semana'}.
                {ultima ? ` La última, del ${rangoSemana(ultima.semana)}.` : ''}
              </p>
            ) : null}
            {editando ? (
              <Editor
                nota={nota}
                onCerrar={() => setEditando(false)}
                onGuardar={async (d) => {
                  await onGuardar(semana, d)
                  setEditando(false)
                }}
              />
            ) : null}
          </div>
          {antes.length ? (
            <button type="button" onClick={() => setHistorial(!historial)} className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#0b2da0] hover:underline">
              <History size={13} /> {historial ? 'Esconder' : `Semanas anteriores (${antes.length})`}
            </button>
          ) : null}
          {historial ? (
            <ul className="mt-2 space-y-3 border-l-2 border-[#E4E8F2] pl-3">
              {antes.map((n) => (
                <li key={n.semana}>
                  <p className="text-[12.5px] font-semibold text-[#5B6382]">{rangoSemana(n.semana)}</p>
                  <Lineas nota={n} />
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        {puedeEscribir && !editando ? (
          <button
            type="button"
            onClick={() => setEditando(true)}
            className="shrink-0 inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#DDE3EF] bg-white px-2.5 text-[12.5px] font-semibold text-[#0b2da0] hover:border-[#0b2da0]"
          >
            <Pencil size={13} /> {nota ? 'Cambiar' : 'Escribir'}
          </button>
        ) : null}
      </div>
    </li>
  )
}

export default function SeguimientoAlumnos({ orgId, token }: { orgId: number; token: string }) {
  const [datos, setDatos] = useState<DatosSeguimiento | null>(null)
  const [error, setError] = useState('')
  const [semana, setSemana] = useState('')
  const [buscar, setBuscar] = useState('')
  const [grupo, setGrupo] = useState('')
  const [filtro, setFiltro] = useState<'todos' | 'atencion' | 'sin'>('todos')

  useEffect(() => {
    if (!orgId || !token) return
    getSeguimientoAlumnos(orgId, token)
      .then((d) => {
        setDatos(d)
        setSemana((s) => s || d.esta_semana)
      })
      .catch((e) => setError(e?.message || 'No se ha podido cargar el seguimiento'))
  }, [orgId, token])

  const grupos = useMemo(() => {
    const todos = new Set<string>()
    datos?.alumnos.forEach((a) => a.grupos.forEach((g) => todos.add(g)))
    return Array.from(todos).sort()
  }, [datos])

  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700">{error}</p>
  if (!datos) return <p className="text-[14px] text-[#6B7393]">Cargando los alumnos…</p>

  const notasDe = (id: number) => datos.notas[String(id)] || []
  const notaDe = (id: number) => notasDe(id).find((n) => n.semana === semana)
  const q = buscar.trim().toLowerCase()
  const lista = datos.alumnos
    .filter((a) => !q || a.nombre.toLowerCase().includes(q))
    .filter((a) => !grupo || a.grupos.includes(grupo))
    .filter((a) => (filtro === 'atencion' ? notaDe(a.user_id)?.estado === 'atencion' : filtro === 'sin' ? !notaDe(a.user_id) : true))
    .sort((a, b) => ORDEN[notaDe(a.user_id)?.estado ?? ''] - ORDEN[notaDe(b.user_id)?.estado ?? ''] || a.nombre.localeCompare(b.nombre))
  const conNota = datos.alumnos.filter((a) => notaDe(a.user_id)).length
  const atencion = datos.alumnos.filter((a) => notaDe(a.user_id)?.estado === 'atencion').length

  const guardar = async (userId: number, sem: string, d: Pick<NotaSeguimiento, 'estado' | 'como_va' | 'necesita' | 'preocupa'>) => {
    try {
      const { nota } = await guardarNotaSeguimiento(orgId, userId, sem, d, token)
      setDatos((prev) => {
        if (!prev) return prev
        const otras = (prev.notas[String(userId)] || []).filter((n) => n.semana !== sem)
        const nuevas = (nota ? [...otras, nota] : otras).sort((x, y) => (x.semana < y.semana ? 1 : -1))
        return { ...prev, notas: { ...prev.notas, [String(userId)]: nuevas } }
      })
      toast.success(nota ? 'Nota guardada' : 'Nota borrada')
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido guardar')
      throw e
    }
  }

  const pill = (activo: boolean) =>
    `h-8 rounded-full border px-3 text-[13px] font-semibold ${activo ? 'border-[#0B1033] bg-[#0B1033] text-white' : 'border-[#DDE3EF] bg-white text-[#5B6382] hover:text-[#0B1033]'}`

  return (
    <div>
      <p className="text-[13.5px] text-[#5B6382]">
        {datos.puede_escribir
          ? 'Tus notas internas de cada alumno, semana a semana. Solo las ven los administradores y el monitor; los alumnos nunca.'
          : 'Las notas del equipo sobre cada alumno, semana a semana: cómo va, qué necesita y qué le preocupa. Son internas: los alumnos no las ven.'}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setSemana(masSemanas(semana, -1))} className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#DDE3EF] bg-white hover:border-[#0b2da0]" aria-label="Semana anterior">
          <ChevronLeft size={16} />
        </button>
        <p className="min-w-[150px] text-center text-[14px] font-semibold text-[#0B1033]">
          {semana === datos.esta_semana ? 'Esta semana' : 'Semana'} · {rangoSemana(semana)}
        </p>
        <button
          type="button"
          onClick={() => setSemana(masSemanas(semana, 1))}
          disabled={semana >= datos.esta_semana}
          className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#DDE3EF] bg-white hover:border-[#0b2da0] disabled:opacity-40"
          aria-label="Semana siguiente"
        >
          <ChevronRight size={16} />
        </button>
        {semana !== datos.esta_semana ? (
          <button type="button" onClick={() => setSemana(datos.esta_semana)} className="text-[13px] font-semibold text-[#0b2da0] hover:underline">
            Volver a esta semana
          </button>
        ) : null}
        <span className="ml-auto text-[13px] text-[#6B7393]">
          {conNota} de {datos.alumnos.length} con nota{atencion ? ` · ${atencion} necesitan atención` : ''}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8A93A3]" />
          <input
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            placeholder="Buscar alumno"
            className="h-8 w-[190px] rounded-full border border-[#DDE3EF] bg-white pl-8 pr-3 text-[13px] outline-none focus:border-[#0b2da0]"
          />
        </div>
        <button type="button" onClick={() => setFiltro('todos')} className={pill(filtro === 'todos')}>
          Todos
        </button>
        <button type="button" onClick={() => setFiltro('atencion')} className={pill(filtro === 'atencion')}>
          Necesitan atención
        </button>
        <button type="button" onClick={() => setFiltro('sin')} className={pill(filtro === 'sin')}>
          Sin nota
        </button>
        {grupos.length ? (
          <select value={grupo} onChange={(e) => setGrupo(e.target.value)} className="h-8 rounded-full border border-[#DDE3EF] bg-white px-3 text-[13px] text-[#0B1033]">
            <option value="">Todos los grupos</option>
            {grupos.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        ) : null}
      </div>

      {lista.length ? (
        <ul className="mt-2 divide-y divide-[#EEF1F7]">
          {lista.map((a) => (
            <FilaAlumno
              key={a.user_id}
              alumno={a}
              notas={notasDe(a.user_id)}
              semana={semana}
              esta={datos.esta_semana}
              puedeEscribir={datos.puede_escribir}
              onGuardar={(sem, d) => guardar(a.user_id, sem, d)}
            />
          ))}
        </ul>
      ) : (
        <p className="mt-6 text-[14px] text-[#6B7393]">Ningún alumno con ese filtro.</p>
      )}
    </div>
  )
}
