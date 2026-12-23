'use client'

/**
 * Los retos, para el equipo (23/12/2026, EN PRUEBAS). `?vista=` falta ·
 * semanas · banco; `?e=<entrega>` abre una para corregirla.
 * - Por corregir: lo más antiguo primero, y a quien ha contestado.
 * - Quién falta: quién lo ha entregado cada semana (lo mira el monitor).
 * - Semanas: qué reto toca cada lunes (administradores).
 * - Banco: los 15 retos; un nativo los marca como revisados.
 */
import React, { useEffect, useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { CaretDown, CaretRight, Check, SpeakerHigh } from '@phosphor-icons/react'
import NoCargo from '@components/Objects/NoCargo'
import { decirNl } from '@components/Objects/Grabar/DiloTu'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import { mmss, semanaCorta, type DatosReto } from '@/lib/nawar/reto'
import { CLAVE_RETO, guardarReto, programarReto, rellenarRetos, usePanelRetos, useSesionReto, type PanelRetos, type RetoBanco } from '@services/opdracht/opdracht'
import Cargando from './Cargando'
import CorregirReto from './CorregirReto'
import { vozDe } from './ChatReto'

const TITULO = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }
type Vista = '' | 'falta' | 'semanas' | 'banco'

export default function RetosEquipo() {
  const { data, error, refetch } = usePanelRetos()
  const router = useRouter()
  const ruta = usePathname()
  const q = useSearchParams()
  const abierta = Number(q.get('e')) || null
  const pedida = (q.get('vista') || '') as Vista

  if (error && !data) return <NoCargo className="py-20" texto={(error as any)?.message || undefined} onReintentar={() => refetch()} />
  if (!data) return <Cargando />
  const marco = 'mx-auto w-full max-w-[920px] px-4 py-6 sm:px-6 sm:py-8'
  if (abierta && data.puede.corrige) return <div className={marco}><CorregirReto entregaId={abierta} onVolver={() => router.push(ruta)} /></div>

  const pestanas: { k: Vista; t: string; n?: number; si: boolean }[] = [
    { k: '', t: 'Por corregir', n: data.pendientes.length, si: data.puede.corrige },
    { k: 'falta', t: 'Quién falta', si: true },
    { k: 'semanas', t: 'Semanas', si: data.puede.admin },
    { k: 'banco', t: 'Banco de retos', si: true },
  ]
  const vista: Vista = pestanas.some((p) => p.si && p.k === pedida) ? pedida : 'falta'
  return (
    <div className={marco}>
      <h1 className="text-[26px] font-bold tracking-tight text-[#0B1020] sm:text-[30px]" style={TITULO}>Retos</h1>
      <p className="mt-1 text-[15.5px] text-[#3D4560]">Cada alumno graba su reto y un profe nativo le contesta en 2 días laborables.</p>
      {!data.puede.abierto ? <p className="mt-2 text-[14.5px] font-medium text-[#8A6A2A]">En pruebas: solo lo ven los administradores y la lista de pruebas de Novedades.</p> : null}
      <div className="sin-barra mt-5 flex gap-6 overflow-x-auto border-b border-[#E6E8EE]" role="tablist">
        {pestanas.filter((p) => p.si).map((p) => (
          <button key={p.k} type="button" role="tab" aria-selected={vista === p.k} onClick={() => router.replace(p.k ? `${ruta}?vista=${p.k}` : ruta, { scroll: false })} className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 text-[15.5px] font-semibold ${vista === p.k ? 'border-[#0b2da0] text-[#0b2da0]' : 'border-transparent text-[#3D4560] hover:text-[#0B1020]'}`}>
            {p.t}{p.n ? ` · ${p.n}` : ''}
          </button>
        ))}
      </div>
      <div className="pt-5">
        {vista === '' ? <PorCorregir d={data} onAbrir={(id) => router.push(`${ruta}?e=${id}`)} /> : vista === 'falta' ? <QuienFalta d={data} /> : vista === 'semanas' ? <Semanas d={data} /> : <Banco d={data} />}
      </div>
    </div>
  )
}

function PorCorregir({ d, onAbrir }: { d: PanelRetos; onAbrir: (id: number) => void }) {
  if (!d.pendientes.length) return <p className="py-12 text-center text-[16px] text-[#3D4560]">Nada por corregir. Todo al día.</p>
  return (
    <ul className="divide-y divide-[#EDF0F6]">
      {d.pendientes.map((p) => (
        <li key={p.entrega_id}>
          <button type="button" onClick={() => onAbrir(p.entrega_id)} className="group flex w-full items-center gap-4 py-4 text-left">
            <span className="min-w-0 flex-1">
              <span className="block text-[16.5px] font-semibold text-[#0B1020] group-hover:text-[#0b2da0]">{p.nombre}</span>
              <span className="block text-[14.5px] text-[#3D4560]">{p.titulo} · {p.nivel === 'completa' ? 'completa' : 'fácil'}{p.que === 'corregir' ? ` · ${mmss(p.segundos)} de audio` : ''}</span>
            </span>
            <span className="shrink-0 text-right">
              <span className={`block text-[14.5px] font-semibold ${p.que === 'contesta' ? 'text-[#0b2da0]' : 'text-[#0B1020]'}`}>{p.que === 'contesta' ? 'Te ha contestado' : 'Por corregir'}</span>
              <span className="block text-[13.5px] text-[#3D4560]">{haceCuanto(p.at)}</span>
            </span>
            <CaretRight size={18} className="shrink-0 text-[#8A93A3]" />
          </button>
        </li>
      ))}
    </ul>
  )
}

function QuienFalta({ d }: { d: PanelRetos }) {
  const pasadas = useMemo(() => d.semanas.filter((s) => s.lunes <= d.lunes).slice(-5), [d])
  const [sel, setSel] = useState<number | null>(null)
  const s = pasadas.find((x) => x.id === sel) || pasadas[pasadas.length - 1]
  if (!s) return <p className="py-12 text-center text-[16px] text-[#3D4560]">Aún no hay ningún reto programado{d.puede.admin ? ': ponlos en «Semanas».' : '.'}</p>
  const de = (id: number) => d.alumnos.filter((a) => a.semanas[String(id)]).length
  const estado = (a: PanelRetos['alumnos'][number]) => a.semanas[String(s.id)]
  const orden = [...d.alumnos].sort((a, b) => Number(!!estado(a)) - Number(!!estado(b)) || a.nombre.localeCompare(b.nombre))
  const pct = d.alumnos.length ? Math.round((de(s.id) / d.alumnos.length) * 100) : 0
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[19px] font-semibold text-[#0B1020]" style={TITULO}>{s.titulo}</p>
          <p className="text-[15px] text-[#3D4560]">Lo han entregado {de(s.id)} de {d.alumnos.length} ({pct} %)</p>
        </div>
        <select value={s.id} onChange={(e) => setSel(Number(e.target.value))} aria-label="Semana" className="rounded-xl border border-[#D9DFEA] bg-white px-3 py-2 text-[15px] text-[#0B1020]">
          {[...pasadas].reverse().map((x) => <option key={x.id} value={x.id}>{semanaCorta(x.lunes)} · {de(x.id)} {de(x.id) === 1 ? 'entregado' : 'entregados'}</option>)}
        </select>
      </div>
      <ul className="mt-4 divide-y divide-[#EDF0F6] border-t border-[#EDF0F6]">
        {orden.map((a) => {
          const e = estado(a)
          return (
            <li key={a.user_id} className="flex items-center justify-between gap-3 py-3">
              <span className="text-[16px] font-medium text-[#0B1020]">{a.nombre}</span>
              <span className={`text-[14.5px] font-semibold ${e ? 'text-[#15803D]' : 'text-[#B4413C]'}`}>{e === 'corregida' ? 'Corregido' : e ? 'Entregado' : 'Falta'}</span>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function sumar(lunes: string, semanas: number): string {
  const d = new Date(`${lunes}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 7 * semanas)
  return d.toISOString().slice(0, 10)
}

function Semanas({ d }: { d: PanelRetos }) {
  const { token, orgId } = useSesionReto()
  const qc = useQueryClient()
  const [ocupado, setOcupado] = useState('')
  const filas = Array.from({ length: 16 }, (_, i) => sumar(d.lunes, i))
  const de = (l: string) => d.semanas.find((s) => s.lunes === l)
  const vacias = filas.slice(0, 15).filter((l) => !de(l)).length

  async function hacer(k: string, f: () => Promise<any>, ok: string) {
    setOcupado(k)
    try {
      await f()
      toast.success(ok)
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido guardar')
    } finally {
      await qc.invalidateQueries({ queryKey: CLAVE_RETO })
      setOcupado('')
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[560px] text-[15px] text-[#3D4560]">El mismo reto para todos cada semana. Úsalo también como tema de la Masterclass y del Spreek Club.</p>
        {vacias ? (
          <button type="button" disabled={!!ocupado} onClick={() => hacer('todo', () => rellenarRetos(orgId, token), 'Semanas programadas')} className="rounded-xl bg-[#0b2da0] px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-[#0a2690] disabled:opacity-50">Programar las {vacias} que faltan</button>
        ) : null}
      </div>
      <ul className="mt-4 divide-y divide-[#EDF0F6] border-t border-[#EDF0F6]">
        {filas.map((l, i) => {
          const s = de(l)
          return (
            <li key={l} className="grid grid-cols-1 items-center gap-2 py-3 sm:grid-cols-[170px_1fr]">
              <span className="text-[15.5px] font-medium text-[#0B1020]">{semanaCorta(l)}{i === 0 ? <span className="ml-2 text-[14px] font-semibold text-[#0b2da0]">Esta semana</span> : null}</span>
              {s?.entregadas ? (
                <span className="text-[15.5px] text-[#0B1020]">{s.titulo} <span className="text-[#3D4560]">· ya hay {s.entregadas} {s.entregadas === 1 ? 'entregado' : 'entregados'}</span></span>
              ) : (
                <select value={s?.opdracht_id || ''} disabled={ocupado === l} aria-label={`Reto del ${semanaCorta(l)}`} onChange={(e) => hacer(l, () => programarReto(orgId, l, Number(e.target.value) || null, token), 'Guardado')} className="w-full rounded-xl border border-[#D9DFEA] bg-white px-3 py-2.5 text-[15.5px] text-[#0B1020]">
                  <option value="">Sin reto</option>
                  {d.banco.map((b) => <option key={b.id} value={b.id}>{b.orden}. {b.titulo} (módulo {b.modulo})</option>)}
                </select>
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}

const TIPO = { conversacion: 'Conversación', solo: 'Lo cuenta', escrito: 'Escribe y lee' } as const

function Banco({ d }: { d: PanelRetos }) {
  const [abierto, setAbierto] = useState<number | null>(null)
  const sin = d.banco.filter((b) => !b.revisado_at).length
  return (
    <>
      <p className="text-[15px] text-[#3D4560]">{sin ? `A ${sin === 1 ? 'un reto le' : `${sin} retos les`} falta que un profe nativo lea sus frases.` : 'Un profe nativo ha revisado todos los retos.'}</p>
      <ul className="mt-3 divide-y divide-[#EDF0F6] border-t border-[#EDF0F6]">
        {d.banco.map((b) => (
          <li key={b.id}>
            <button type="button" onClick={() => setAbierto(abierto === b.id ? null : b.id)} aria-expanded={abierto === b.id} className="group flex w-full items-center gap-3 py-3.5 text-left">
              <span className="w-6 shrink-0 text-[15.5px] font-semibold tabular-nums text-[#0b2da0]">{b.orden}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-medium text-[#0B1020] group-hover:text-[#0b2da0]">{b.titulo}</span>
                <span className="block text-[14px] text-[#3D4560]">Módulo {b.modulo} · {TIPO[b.tipo]}</span>
              </span>
              {b.revisado_at ? <span className="inline-flex shrink-0 items-center gap-1 text-[14px] text-[#15803D]"><Check size={15} weight="bold" /> Revisado</span> : <span className="shrink-0 text-[14px] text-[#8A6A2A]">Sin revisar</span>}
              <CaretDown size={17} className={`shrink-0 text-[#8A93A3] transition-transform ${abierto === b.id ? 'rotate-180' : ''}`} />
            </button>
            {abierto === b.id ? <Ficha b={b} puede={d.puede.corrige} /> : null}
          </li>
        ))}
      </ul>
    </>
  )
}

/** Un reto del banco: se lee entero, se corrige el neerlandés y se da por bueno. */
function Ficha({ b, puede }: { b: RetoBanco; puede: boolean }) {
  const { token, orgId } = useSesionReto()
  const qc = useQueryClient()
  const [r, setR] = useState<DatosReto>(b)
  const [editando, setEditando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  useEffect(() => setR(b), [b])

  async function guardar(x: Parameters<typeof guardarReto>[2], ok: string) {
    setGuardando(true)
    try {
      await guardarReto(orgId, b.id, x, token)
      await qc.invalidateQueries({ queryKey: CLAVE_RETO })
      toast.success(ok)
      setEditando(false)
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido guardar')
    } finally {
      setGuardando(false)
    }
  }
  const campo = 'w-full rounded-lg border border-[#D9DFEA] px-3 py-2 text-[15px] text-[#0B1020] outline-none focus:border-[#0b2da0]'
  const Linea = ({ nl, es, voz }: { nl: string; es?: string; voz?: string }) => (
    <button type="button" onClick={() => decirNl(nl, 1, voz)} className="flex items-start gap-2.5 text-left">
      <SpeakerHigh size={18} weight="fill" className="mt-0.5 shrink-0 text-[#0b2da0]" />
      <span><span lang="nl" className="whitespace-pre-wrap text-[15.5px] text-[#0B1020]">{nl}</span>{es ? <span className="block text-[14px] text-[#3D4560]">{es}</span> : null}</span>
    </button>
  )

  return (
    <div className="pb-6 pl-0 sm:pl-9">
      {editando ? <textarea aria-label="La situación" className={campo} rows={3} value={r.situacion} onChange={(e) => setR({ ...r, situacion: e.target.value })} /> : <p className="text-[15.5px] leading-relaxed text-[#0B1020]">{r.situacion}</p>}

      {r.turnos.length ? (
        <ol className="mt-4 space-y-4">
          {r.turnos.map((t, i) => {
            const poner = (c: Partial<typeof t>) => setR({ ...r, turnos: r.turnos.map((x, k) => (k === i ? { ...x, ...c } : x)) })
            return (
              <li key={i} className="border-l-2 border-[#DCE4F8] pl-4">
                {editando ? (
                  <div className="space-y-2">
                    <input aria-label={`Turno ${i + 1}: lo que dice ${r.quien}`} lang="nl" className={campo} value={t.nl} onChange={(e) => poner({ nl: e.target.value })} />
                    <input aria-label={`Turno ${i + 1}: en español`} className={campo} value={t.es} onChange={(e) => poner({ es: e.target.value })} />
                    <input aria-label={`Turno ${i + 1}: qué tiene que decir`} className={campo} value={t.pide} onChange={(e) => poner({ pide: e.target.value })} />
                    <input aria-label={`Turno ${i + 1}: un ejemplo`} lang="nl" className={campo} value={t.ejemplo} onChange={(e) => poner({ ejemplo: e.target.value })} />
                    {t.nl_facil ? <input aria-label={`Turno ${i + 1}: en la versión fácil`} lang="nl" className={campo} value={t.nl_facil} onChange={(e) => poner({ nl_facil: e.target.value })} /> : null}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Linea nl={t.nl} es={t.es} voz={vozDe(r)} />
                    {t.nl_facil ? <p className="text-[14px] text-[#3D4560]">En la fácil dice: <span lang="nl">{t.nl_facil}</span></p> : null}
                    <p className="text-[15px] font-medium text-[#0B1020]">{t.pide}{t.facil ? '' : ' · solo en la completa'}</p>
                    <Linea nl={t.ejemplo} />
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      ) : (
        <ul className="mt-4 space-y-1 text-[15px] text-[#0B1020]">{r.puntos.map((p) => <li key={p.texto}>– {p.texto}{p.facil ? '' : ' · solo en la completa'}</li>)}</ul>
      )}

      {r.ejemplo || (editando && !r.turnos.length) ? (
        <div className="mt-5">
          <p className="mb-1.5 text-[14.5px] font-semibold text-[#0B1020]">Ejemplo</p>
          {editando ? <textarea aria-label="Ejemplo" lang="nl" className={campo} rows={4} value={r.ejemplo} onChange={(e) => setR({ ...r, ejemplo: e.target.value })} /> : <Linea nl={r.ejemplo} />}
        </div>
      ) : null}

      <p className="mb-1.5 mt-5 text-[14.5px] font-semibold text-[#0B1020]">Frases que ayudan</p>
      <div className="space-y-2">
        {r.frases.map((f, i) =>
          editando ? (
            <div key={i} className="grid gap-2 sm:grid-cols-2">
              <input aria-label={`Frase ${i + 1} en neerlandés`} lang="nl" className={campo} value={f.nl} onChange={(e) => setR({ ...r, frases: r.frases.map((x, k) => (k === i ? { ...x, nl: e.target.value } : x)) })} />
              <input aria-label={`Frase ${i + 1} en español`} className={campo} value={f.es} onChange={(e) => setR({ ...r, frases: r.frases.map((x, k) => (k === i ? { ...x, es: e.target.value } : x)) })} />
            </div>
          ) : (
            <Linea key={i} nl={f.nl} es={f.es} />
          )
        )}
      </div>

      {puede ? (
        <div className="mt-5 flex flex-wrap items-center gap-4 text-[15px] font-semibold">
          {editando ? (
            <>
              <button type="button" disabled={guardando} onClick={() => guardar({ datos: r }, 'Reto guardado')} className="rounded-xl bg-[#0b2da0] px-4 py-2.5 text-white disabled:opacity-50">Guardar</button>
              <button type="button" onClick={() => { setR(b); setEditando(false) }} className="text-[#3D4560]">Cancelar</button>
            </>
          ) : (
            <>
              <button type="button" disabled={guardando} onClick={() => guardar({ revisado: !b.revisado_at }, b.revisado_at ? 'Vuelve a estar sin revisar' : 'Marcado como revisado')} className="rounded-xl bg-[#0b2da0] px-4 py-2.5 text-white disabled:opacity-50">{b.revisado_at ? 'Quitar «revisado»' : 'Está bien, lo he revisado'}</button>
              <button type="button" onClick={() => setEditando(true)} className="text-[#0b2da0]">Corregir algo</button>
              {b.revisado_at ? <span className="text-[14px] font-normal text-[#3D4560]">Lo revisó {b.revisado_por}</span> : null}
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}
