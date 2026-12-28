'use client'
/** Poner, cambiar y cerrar el próximo paso con un alumno (28/12/2026). Lo usa Seguimiento. */
import React, { useState } from 'react'
import { BOTON } from '@components/Dashboard/Pages/Panel/ui'
import { enDias } from '@/lib/nawar/seguimiento'
import type { DatosPaso, MesaSeguimiento, PasoAlumno } from '@services/equipo/equipo'

const CAMPO = 'h-10 w-full rounded-lg border border-[#d5d9e8] bg-white px-3 text-[14.5px] text-[#0e1330] outline-none focus:border-[#1546d6]'
const ROTULO = 'mb-1 block text-[13px] font-medium text-[#0e1330]'
const PRI = 'pz-pri h-9 rounded-lg bg-[#1d0084] px-4 text-[14px] font-semibold text-white disabled:opacity-60'
const chip = (on: boolean) =>
  `h-8 rounded-lg border px-3 text-[13px] font-medium ${on ? 'border-[#1546d6] bg-white text-[#1546d6]' : 'border-[#d5d9e8] bg-white text-[#2b3157] hover:text-[#0e1330]'}`

function useGuardar(f: () => Promise<unknown>) {
  const [guardando, setGuardando] = useState(false)
  return {
    guardando,
    enviar: async (e: React.FormEvent) => {
      e.preventDefault()
      setGuardando(true)
      await f()
      setGuardando(false)
    },
  }
}

export function FormPaso({
  titulo, paso, propuesto = '', pedirQue = false, conHora = false, gente, soy, hoy, onGuardar, onCerrar,
}: {
  titulo?: string
  paso?: PasoAlumno
  propuesto?: string
  pedirQue?: boolean
  conHora?: boolean
  gente: MesaSeguimiento['gente']
  soy: number
  hoy: string
  onGuardar: (d: DatosPaso) => Promise<unknown>
  onCerrar: () => void
}) {
  const monitor = gente.find((g) => g.rol === 'Monitor')
  const [que, setQue] = useState(paso?.que || propuesto)
  const [quien, setQuien] = useState(paso?.quien_id || monitor?.id || soy)
  const [dia, setDia] = useState(paso && paso.dia >= hoy ? paso.dia : hoy)
  const [hora, setHora] = useState(paso?.hora || '')
  const { guardando, enviar } = useGuardar(() => onGuardar({ ...(pedirQue ? { que } : {}), quien_id: quien, dia, ...(conHora ? { hora } : {}) }))
  return (
    <form onSubmit={enviar} className="space-y-3">
      {titulo ? <p className="text-[15.5px] font-semibold leading-snug text-[#0e1330]">{titulo}</p> : null}
      {pedirQue ? (
        <div>
          <label>
            <span className={ROTULO}>Qué hay que hacer</span>
            <input value={que} onChange={(e) => setQue(e.target.value)} maxLength={200} required placeholder="Llamarle, revisar su tarea…" className={CAMPO} />
          </label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {['Escribirle por WhatsApp', 'Llamarle', 'Revisar su tarea'].map((t) => (
              <button key={t} type="button" aria-pressed={que === t} onClick={() => setQue(t)} className={chip(que === t)}>
                {t}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <label className="block">
        <span className={ROTULO}>Quién</span>
        <select value={quien} onChange={(e) => setQuien(Number(e.target.value))} className={CAMPO}>
          {gente.map((g) => (
            <option key={g.id} value={g.id}>
              {g.nombre} · {g.rol}
            </option>
          ))}
        </select>
      </label>
      <div>
        <span className={ROTULO}>Qué día</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {([['Hoy', 0], ['Mañana', 1], ['En una semana', 7]] as const).map(([t, n]) => (
            <button key={t} type="button" aria-pressed={dia === enDias(hoy, n)} onClick={() => setDia(enDias(hoy, n))} className={chip(dia === enDias(hoy, n))}>
              {t}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <input type="date" aria-label="Día" value={dia} min={hoy} onChange={(e) => setDia(e.target.value)} required className={CAMPO} />
          {conHora ? <input type="time" aria-label="Hora" value={hora} onChange={(e) => setHora(e.target.value)} className={`${CAMPO} !w-[116px]`} /> : null}
        </div>
      </div>
      <div className="flex gap-2 pt-1">
        <button type="submit" disabled={guardando} className={PRI}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" onClick={onCerrar} className={`${BOTON} !h-9`}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

const RESULTADOS = [
  { id: 'hablado', nombre: 'Hablamos' },
  { id: 'enviado', nombre: 'Le escribí' },
  { id: 'no-contesta', nombre: 'No contesta' },
]

/** «Hecho»: qué pasó y, si se quiere, una línea. Una tutoría siempre es hablar. */
export function FormHecho({ tutoria = false, onGuardar, onCerrar }: { tutoria?: boolean; onGuardar: (d: { resultado: string; nota: string }) => Promise<unknown>; onCerrar: () => void }) {
  const [resultado, setResultado] = useState(tutoria ? 'hablado' : '')
  const [nota, setNota] = useState('')
  const { guardando, enviar } = useGuardar(() => onGuardar({ resultado, nota }))
  return (
    <form onSubmit={enviar} className="mt-3 space-y-3">
      {!tutoria ? (
        <div className="flex flex-wrap gap-1.5">
          {RESULTADOS.map((r) => (
            <button key={r.id} type="button" aria-pressed={resultado === r.id} onClick={() => setResultado(resultado === r.id ? '' : r.id)} className={chip(resultado === r.id)}>
              {r.nombre}
            </button>
          ))}
        </div>
      ) : null}
      <textarea
        value={nota}
        onChange={(e) => setNota(e.target.value)}
        rows={3}
        maxLength={2000}
        aria-label="Qué pasó"
        placeholder={tutoria ? 'Cómo le va, qué le cuesta y en qué habéis quedado' : 'Una línea de lo que pasó (si quieres)'}
        className="w-full rounded-lg border border-[#d5d9e8] bg-white px-3 py-2 text-[14.5px] text-[#0e1330] outline-none focus:border-[#1546d6]"
      />
      <div className="flex gap-2">
        <button type="submit" disabled={guardando} className={PRI}>
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" onClick={onCerrar} className={`${BOTON} !h-9`}>
          Cancelar
        </button>
      </div>
    </form>
  )
}
