'use client'

/**
 * Las notas del equipo de ventas en cada llamada grabada (13/12/2026).
 *
 * "Que entre ellos puedan dejar notas, pero con preguntas ya estándar: ¿por
 * qué no se cerró?, alguna objeción… que sea responder preguntas más que
 * dejar notas abiertas, con la fecha, en su llamada o en la del otro".
 * Las preguntas las manda el servidor (`services/contactos/notas_llamada.py`).
 */

import React, { useState } from 'react'
import { MessageSquarePlus, Pencil, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import {
  borrarNotaLlamada,
  guardarNotaLlamada,
  type NotaLlamada,
  type PreguntaLlamada,
} from '@services/stats/contactos'
import { confirmar } from '@lib/nawar/confirmar'
import { BOTON, BOTON_PRINCIPAL, BOTON_TEXTO } from '../Panel/ui'

export type Objecion = { id: string; nombre: string }

/** «13 dic · 18:40», hora de Países Bajos. */
export function cuandoNota(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const f = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Amsterdam',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(d)
  const v = (t: string) => f.find((p) => p.type === t)?.value || ''
  return `${v('day')} ${v('month')} · ${v('hour')}:${v('minute')}`
}

/** Las objeciones de las notas de estas llamadas: cuántas llamadas tienen
 *  cada una, de más a menos (sin «Ninguna»). */
export function objecionesMas(notas: NotaLlamada[], nombres: Objecion[]): { id: string; nombre: string; llamadas: number }[] {
  const m = new Map<string, Set<string>>()
  for (const n of notas) {
    const lista = n.respuestas?.objeciones
    for (const o of Array.isArray(lista) ? lista : []) {
      if (o === 'ninguna') continue
      if (!m.has(o)) m.set(o, new Set())
      m.get(o)!.add(n.cita_id)
    }
  }
  return Array.from(m.entries())
    .map(([id, s]) => ({ id, nombre: nombres.find((x) => x.id === id)?.nombre || id, llamadas: s.size }))
    .sort((a, b) => b.llamadas - a.llamadas || a.nombre.localeCompare(b.nombre))
}

function Chip({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      className={`h-7 px-2.5 rounded-full text-[12.5px] font-medium border transition-colors ${
        on ? 'bg-[#0B1020] border-[#0B1020] text-white' : 'border-[#E6E8EE] text-[#4B5565] hover:text-[#0B1020] hover:border-[#D3D8E2]'
      } disabled:cursor-default`}
    >
      {children}
    </button>
  )
}

function Formulario({
  preguntas,
  objeciones,
  inicial,
  onGuardar,
  onCancelar,
}: {
  preguntas: PreguntaLlamada[]
  objeciones: Objecion[]
  inicial?: NotaLlamada
  onGuardar: (datos: { respuestas: Record<string, string | string[]>; texto: string }) => Promise<boolean>
  onCancelar: () => void
}) {
  const [r, setR] = useState<Record<string, string | string[]>>(inicial?.respuestas || {})
  const [texto, setTexto] = useState(inicial?.texto || '')
  const [guardando, setGuardando] = useState(false)
  const vacio = !texto.trim() && !Object.values(r).some((v) => (Array.isArray(v) ? v.length : String(v || '').trim()))

  const alternar = (id: string, o: string) =>
    setR((prev) => {
      const actual = Array.isArray(prev[id]) ? (prev[id] as string[]) : []
      let n = actual.includes(o) ? actual.filter((x) => x !== o) : [...actual, o]
      if (o === 'ninguna' && !actual.includes(o)) n = ['ninguna']
      else if (o !== 'ninguna') n = n.filter((x) => x !== 'ninguna')
      return { ...prev, [id]: n }
    })

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault()
        if (vacio || guardando) return
        setGuardando(true)
        const ok = await onGuardar({ respuestas: r, texto })
        setGuardando(false)
        if (ok) onCancelar()
      }}
    >
      {preguntas.map((p) =>
        p.tipo === 'elegir' ? (
          <div key={p.id}>
            <p className="text-[13px] font-medium text-[#0B1020] mb-1.5">{p.titulo}</p>
            <div className="flex flex-wrap gap-1.5">
              {objeciones.map((o) => (
                <Chip key={o.id} on={Array.isArray(r[p.id]) && (r[p.id] as string[]).includes(o.id)} onClick={() => alternar(p.id, o.id)}>
                  {o.nombre}
                </Chip>
              ))}
            </div>
          </div>
        ) : (
          <label key={p.id} className="block">
            <span className="block text-[13px] font-medium text-[#0B1020] mb-1.5">{p.titulo}</span>
            {p.tipo === 'corto' ? (
              <input
                value={String(r[p.id] || '')}
                onChange={(e) => setR({ ...r, [p.id]: e.target.value })}
                placeholder="12:30"
                className="w-32 h-8 px-2.5 rounded-lg border border-[#E6E8EE] text-[13px] outline-none focus:border-[#0B1020]"
              />
            ) : (
              <textarea
                value={String(r[p.id] || '')}
                onChange={(e) => setR({ ...r, [p.id]: e.target.value })}
                rows={2}
                className="w-full px-2.5 py-2 rounded-lg border border-[#E6E8EE] text-[13px] leading-relaxed outline-none focus:border-[#0B1020] resize-y"
              />
            )}
          </label>
        )
      )}
      <label className="block">
        <span className="block text-[13px] font-medium text-[#0B1020] mb-1.5">Algo más</span>
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={2}
          className="w-full px-2.5 py-2 rounded-lg border border-[#E6E8EE] text-[13px] leading-relaxed outline-none focus:border-[#0B1020] resize-y"
        />
      </label>
      <p className="text-[12px] text-[#8A93A3] -mt-2">Ninguna pregunta es obligatoria: contesta las que te sirvan.</p>
      <div className="flex items-center gap-2">
        <button type="submit" className={BOTON_PRINCIPAL} disabled={vacio || guardando}>
          {guardando ? 'Guardando…' : inicial ? 'Guardar cambios' : 'Guardar nota'}
        </button>
        <button type="button" className={BOTON_TEXTO} onClick={onCancelar}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

function Nota({
  n,
  preguntas,
  objeciones,
  puede,
  onEditar,
  onBorrar,
}: {
  n: NotaLlamada
  preguntas: PreguntaLlamada[]
  objeciones: Objecion[]
  puede: boolean
  onEditar: () => void
  onBorrar: () => void
}) {
  const nombreObj = (id: string) => objeciones.find((o) => o.id === id)?.nombre || id
  return (
    <article className="py-3 border-b border-[#F0F1F5] last:border-b-0">
      <div className="flex items-center gap-2">
        <span className="text-[13px] font-semibold text-[#0B1020]">{n.autor || 'Alguien del equipo'}</span>
        <span className="text-[12px] text-[#8A93A3]">
          {cuandoNota(n.created_at)}
          {n.updated_at && n.updated_at !== n.created_at ? ' · cambiada' : ''}
        </span>
        {puede ? (
          <span className="ml-auto flex items-center gap-0.5">
            <button type="button" className={BOTON_TEXTO} title="Cambiar" onClick={onEditar}>
              <Pencil size={13} />
            </button>
            <button type="button" className={BOTON_TEXTO} title="Borrar" onClick={onBorrar}>
              <Trash2 size={13} />
            </button>
          </span>
        ) : null}
      </div>
      <dl className="mt-1.5 space-y-1.5">
        {preguntas.map((p) => {
          const v = n.respuestas?.[p.id]
          if (!v || (Array.isArray(v) && !v.length)) return null
          return (
            <div key={p.id}>
              <dt className="text-[12px] text-[#8A93A3]">{p.titulo}</dt>
              <dd className="text-[13.5px] text-[#0B1020] leading-relaxed whitespace-pre-wrap">
                {Array.isArray(v) ? (
                  <span className="flex flex-wrap gap-1.5 mt-0.5">
                    {v.map((o) => (
                      <span key={o} className="px-2 py-0.5 rounded-full bg-[#F3F4F7] text-[12.5px] text-[#0B1020]">
                        {nombreObj(o)}
                      </span>
                    ))}
                  </span>
                ) : p.tipo === 'corto' ? (
                  `Escuchar en el minuto ${v}`
                ) : (
                  v
                )}
              </dd>
            </div>
          )
        })}
        {n.texto ? <dd className="text-[13.5px] text-[#0B1020] leading-relaxed whitespace-pre-wrap">{n.texto}</dd> : null}
      </dl>
    </article>
  )
}

export default function NotasLlamada({
  orgId,
  token,
  citaId,
  notas,
  preguntas,
  objeciones,
  yo,
  admin,
  onCambio,
}: {
  orgId: number
  token: string
  citaId: string
  notas: NotaLlamada[]
  preguntas: PreguntaLlamada[]
  objeciones: Objecion[]
  yo: number
  admin: boolean
  onCambio: (notas: NotaLlamada[]) => void
}) {
  const [nueva, setNueva] = useState(!notas.length)
  const [editando, setEditando] = useState<number | null>(null)

  async function guardar(datos: { respuestas: Record<string, string | string[]>; texto: string }, id?: number) {
    const r = await guardarNotaLlamada(orgId, citaId, datos, token, id)
    if (!r.ok || !r.datos) {
      toast.error(r.error || 'No se ha podido guardar la nota')
      return false
    }
    const n = r.datos
    onCambio(id ? notas.map((x) => (x.id === id ? n : x)) : [...notas, n])
    toast.success('Nota guardada')
    return true
  }

  async function borrar(id: number) {
    if (!(await confirmar('¿Borrar esta nota?'))) return
    const r = await borrarNotaLlamada(orgId, citaId, id, token)
    if (!r.ok) {
      toast.error(r.error || 'No se ha podido borrar')
      return
    }
    onCambio(notas.filter((x) => x.id !== id))
  }

  return (
    <div className="rounded-[10px] border border-[#E6E8EE] bg-[#FBFBFC] px-4 py-2 mt-1">
      {notas.map((n) =>
        editando === n.id ? (
          <div key={n.id} className="py-3 border-b border-[#F0F1F5]">
            <Formulario
              preguntas={preguntas}
              objeciones={objeciones}
              inicial={n}
              onGuardar={(d) => guardar(d, n.id)}
              onCancelar={() => setEditando(null)}
            />
          </div>
        ) : (
          <Nota
            key={n.id}
            n={n}
            preguntas={preguntas}
            objeciones={objeciones}
            puede={admin || n.autor_id === yo}
            onEditar={() => setEditando(n.id)}
            onBorrar={() => borrar(n.id)}
          />
        )
      )}
      {nueva ? (
        <div className="py-3">
          <p className="text-[13px] font-semibold text-[#0B1020] mb-3">Tu nota sobre esta llamada</p>
          <Formulario preguntas={preguntas} objeciones={objeciones} onGuardar={(d) => guardar(d)} onCancelar={() => setNueva(false)} />
        </div>
      ) : (
        <div className="py-2.5">
          <button type="button" className={BOTON} onClick={() => setNueva(true)}>
            <MessageSquarePlus size={14} /> Añadir mi nota
          </button>
        </div>
      )}
    </div>
  )
}
