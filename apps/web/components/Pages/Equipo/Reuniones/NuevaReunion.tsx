'use client'
/**
 * Crear o cambiar una reunión (28/12/2026). Una sola ventana para las dos cosas:
 * con UNA hora sale confirmada; con varias, cada uno dice cuáles le van.
 */
import React, { useState } from 'react'
import { Check, Loader2, Plus, X } from 'lucide-react'
import toast from 'react-hot-toast'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { cerrarConCuidado } from '@/lib/nawar/cerrarConCuidado'
import { ahoraNL, horaDe, sumaDias } from '@/lib/nawar/reuniones'
import { mediaSrc } from '@services/messages/direct'
import type { Miembro } from '@services/equipo/equipo'
import { cambiarReunion, crearReunion, type Reunion } from '@services/reuniones/reuniones'
import { POPPINS } from '../estilo'

const CAMPO = 'w-full rounded-lg border border-[#DDE3EF] bg-white px-3 h-11 text-[15px] text-[#0B1033] outline-none focus:border-[#0b2da0]'
const ETIQUETA = 'block text-[13px] font-semibold text-[#0B1033] mb-1.5'
const DURACIONES = [15, 30, 45, 60, 90, 120]
type Hora = { fecha: string; hora: string }

export default function NuevaReunion({
  orgId,
  token,
  equipo,
  yo,
  lugarHabitual,
  dia,
  editar,
  onCerrar,
  onHecho,
}: {
  orgId: number
  token: string
  equipo: Miembro[]
  yo: number
  lugarHabitual: string
  /** El día que se tocó en el calendario. */
  dia?: string
  editar?: Reunion
  onCerrar: () => void
  onHecho: (r: Reunion) => void
}) {
  const [titulo, setTitulo] = useState(editar?.titulo || '')
  const [notas, setNotas] = useState(editar?.notas || '')
  const [lugar, setLugar] = useState(editar ? editar.lugar : lugarHabitual)
  const [duracion, setDuracion] = useState(editar?.duracion || 30)
  const [horas, setHoras] = useState<Hora[]>(() => {
    const de = (i: string) => ({ fecha: i.slice(0, 10), hora: horaDe(i) })
    if (editar?.estado === 'confirmada') return [de(editar.inicio)]
    if (editar) return editar.opciones.map((o) => de(o.inicio))
    return [{ fecha: dia || '', hora: '' }]
  })
  const [gente, setGente] = useState<number[]>(editar ? editar.personas.map((p) => p.user_id).filter(Boolean) : [])
  const [correos, setCorreos] = useState(editar ? editar.personas.filter((p) => !p.user_id).map((p) => p.email).join(', ') : '')
  const [conCorreos, setConCorreos] = useState(!!correos)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const fija = editar?.estado === 'confirmada'
  const quien = editar?.creado_por_id || yo
  const otros = equipo.filter((m) => m.id !== quien)
  const completas = horas.filter((h) => h.fecha && h.hora)
  const hoy = ahoraNL().slice(0, 10)
  const cerrar = () => cerrarConCuidado(!editar && !!(titulo.trim() || notas.trim() || gente.length), onCerrar)

  async function guardar() {
    if (!titulo.trim()) return setError('Ponle un nombre a la reunión')
    if (!completas.length) return setError('Pon al menos un día y una hora')
    const invitados = correos.split(/[\s,;]+/).filter(Boolean)
    if (!gente.length && !invitados.length) return setError('Elige al menos a una persona')
    setGuardando(true)
    setError('')
    const d = { titulo, notas, lugar, duracion, personas: gente, invitados, opciones: completas.map((h) => `${h.fecha}T${h.hora}`) }
    try {
      const r = editar ? await cambiarReunion(orgId, editar.id, d, token) : await crearReunion(orgId, d, token)
      toast.success(editar ? 'Guardado' : r.estado === 'confirmada' ? 'Reunión creada. Les llega por correo.' : 'Horas propuestas. Les llega por correo.')
      onHecho(r)
    } catch (e: any) {
      setError(e?.message || 'No se ha podido guardar')
      setGuardando(false)
    }
  }

  return (
    <EnElCuerpo>
      <div className="ventana-app fixed inset-0 z-[1000] flex items-end justify-center bg-[#0B1033]/40 sm:items-center sm:p-4" onClick={cerrar} role="dialog" aria-modal="true" aria-label={editar ? 'Cambiar la reunión' : 'Nueva reunión'}>
        <div className="flex max-h-[92dvh] w-full max-w-[620px] flex-col rounded-t-2xl bg-white shadow-xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between border-b border-[#EEF1F7] px-5 py-4 sm:px-6">
            <h2 className="text-[18px] font-bold text-[#0B1033]" style={POPPINS}>
              {editar ? 'Cambiar la reunión' : 'Nueva reunión'}
            </h2>
            <button onClick={cerrar} aria-label="Cerrar" className="-mr-1.5 p-1.5 text-[#5B6382] hover:text-[#0B1033]">
              <X size={19} />
            </button>
          </div>
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
            <label className="block">
              <span className={ETIQUETA}>De qué va</span>
              <input autoFocus={!editar} className={CAMPO} value={titulo} maxLength={160} onChange={(e) => setTitulo(e.target.value)} placeholder="Preparar las clases de enero" />
            </label>

            <div>
              <div className="mb-1.5 flex items-end justify-between gap-3">
                <span className={`${ETIQUETA} !mb-0`}>{fija ? 'Cuándo' : 'Cuándo puede ser'}</span>
                <label className="flex items-center gap-2 text-[13px] text-[#3B4262]">
                  Dura
                  <select value={duracion} onChange={(e) => setDuracion(Number(e.target.value))} className="h-9 rounded-lg border border-[#DDE3EF] bg-white px-2 text-[14px] text-[#0B1033] outline-none focus:border-[#0b2da0]">
                    {[...new Set([...DURACIONES, duracion])].sort((a, b) => a - b).map((d) => (
                      <option key={d} value={d}>
                        {d < 60 ? `${d} min` : d % 60 ? `${Math.floor(d / 60)} h ${d % 60} min` : `${d / 60} h`}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="space-y-2">
                {horas.map((h, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input type="date" aria-label="Día" min={hoy} className={CAMPO} value={h.fecha} onChange={(e) => setHoras(horas.map((x, j) => (j === i ? { ...x, fecha: e.target.value } : x)))} />
                    <input type="time" aria-label="Hora" step={300} className={`${CAMPO} !w-[130px] shrink-0`} value={h.hora} onChange={(e) => setHoras(horas.map((x, j) => (j === i ? { ...x, hora: e.target.value } : x)))} />
                    {horas.length > 1 ? (
                      <button type="button" aria-label="Quitar esta hora" onClick={() => setHoras(horas.filter((_, j) => j !== i))} className="shrink-0 p-2 text-[#5B6382] hover:text-[#B4413C]">
                        <X size={16} />
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
              {!fija && horas.length < 10 ? (
                <button
                  type="button"
                  onClick={() => {
                    const u = horas[horas.length - 1]
                    setHoras([...horas, { fecha: u?.fecha ? sumaDias(u.fecha, 1) : '', hora: u?.hora || '' }])
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0b2da0]"
                >
                  <Plus size={15} /> Proponer otra hora
                </button>
              ) : null}
              <p className="mt-1.5 text-[13px] text-[#3B4262]">
                {fija
                  ? 'Si cambias el día o la hora, les llega un correo y vuelven a decir si van.'
                  : completas.length > 1
                    ? 'Cada uno dirá qué horas le van y tú eliges la definitiva.'
                    : 'Con una sola hora queda ya confirmada. Con varias, cada uno dice cuáles le van.'}
              </p>
            </div>

            <div>
              <span className={ETIQUETA}>Con quién</span>
              <div className="flex flex-wrap gap-2">
                {otros.map((m) => {
                  const on = gente.includes(m.id)
                  return (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setGente(on ? gente.filter((x) => x !== m.id) : [...gente, m.id])}
                      className={`inline-flex h-10 items-center gap-2 rounded-full border py-1 pl-1 pr-3.5 text-[14px] font-medium transition-colors ${on ? 'border-[#0b2da0] text-[#0b2da0]' : 'border-[#DDE3EF] text-[#0B1033] hover:border-[#0b2da0]'}`}
                    >
                      <AvatarPersona nombre={m.nombre} src={m.avatar ? mediaSrc(m.avatar) : null} size={30} />
                      {m.nombre}
                      {on ? <Check size={14} strokeWidth={3} /> : null}
                    </button>
                  )
                })}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
                {otros.length > 1 ? (
                  <button type="button" onClick={() => setGente(gente.length === otros.length ? [] : otros.map((m) => m.id))} className="text-[13.5px] font-semibold text-[#0b2da0]">
                    {gente.length === otros.length ? 'Quitar a todos' : 'Todo el equipo'}
                  </button>
                ) : null}
                {conCorreos ? null : (
                  <button type="button" onClick={() => setConCorreos(true)} className="text-[13.5px] font-semibold text-[#0b2da0]">
                    Invitar a alguien de fuera
                  </button>
                )}
              </div>
              {conCorreos ? <input className={`${CAMPO} mt-2.5`} value={correos} onChange={(e) => setCorreos(e.target.value)} placeholder="Su correo (si son varios, con comas)" inputMode="email" aria-label="Correos de fuera del equipo" /> : null}
            </div>

            <div>
              <div className="mb-1.5 flex items-end justify-between gap-3">
                <span className={`${ETIQUETA} !mb-0`}>Dónde</span>
                <a href="https://meet.google.com/new" target="_blank" rel="noreferrer" className="text-[13px] font-semibold text-[#0b2da0]">
                  Crear una sala de Google Meet
                </a>
              </div>
              <input className={CAMPO} value={lugar} maxLength={400} onChange={(e) => setLugar(e.target.value)} placeholder="Pega el enlace de la videollamada o escribe el sitio" aria-label="Dónde" />
            </div>

            <label className="block">
              <span className={ETIQUETA}>Notas</span>
              <textarea value={notas} onChange={(e) => setNotas(e.target.value)} rows={3} maxLength={4000} placeholder="De qué vais a hablar y qué tiene que traer cada uno" className="w-full rounded-lg border border-[#DDE3EF] px-3 py-2.5 text-[15px] text-[#0B1033] outline-none focus:border-[#0b2da0]" />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-[#EEF1F7] px-5 py-4 sm:px-6">
            {error ? (
              <p className="flex-1 text-[13.5px] font-medium text-[#B4413C]" role="alert">
                {error}
              </p>
            ) : (
              <span className="flex-1 text-[13px] text-[#3B4262]">Hora de Países Bajos</span>
            )}
            <button onClick={guardar} disabled={guardando} className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#0b2da0] px-5 text-[14.5px] font-semibold text-white disabled:opacity-60">
              {guardando ? <Loader2 size={15} className="animate-spin" /> : null}
              {editar ? 'Guardar' : completas.length > 1 ? 'Proponer estas horas' : 'Crear la reunión'}
            </button>
          </div>
        </div>
      </div>
    </EnElCuerpo>
  )
}
