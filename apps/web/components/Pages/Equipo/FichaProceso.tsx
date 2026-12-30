'use client'
/**
 * La ficha de un proceso, en una pantalla (30/12/2026; servidor:
 * apps/api/src/services/equipo/procesos_fichas.py). Usuario: «el tema de procesos, no me
 * convence». Quién lo hace, cuándo, los pasos con un botón a la página exacta y las dudas
 * de siempre con su respuesta. El texto entero va plegado debajo (`ManualEquipo.tsx`).
 */
import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUp, ChevronDown, Plus, Trash2 } from 'lucide-react'
import type { DocManual } from '@services/equipo/equipo'
import { apartadosDe, procesoDe, PROCESO, situacionesDe, type FichaProceso as Ficha, type PasoFicha, type Respuesta, type Situacion } from '@/lib/nawar/fichaProceso'
import { hojas, seccionesDe } from '@/lib/nawar/panel'
import { Linea } from './LineaTexto'
import { POPPINS } from './estilo'

const ENLACE = 'inline-flex items-center gap-1 text-[14px] font-semibold text-[#0b2da0] transition-colors hover:text-[#1D0084]'
const BOTON = 'inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C9D4EC] bg-white px-3.5 text-[14px] font-semibold text-[#0b2da0] transition-colors hover:border-[#0b2da0]'
const DE_ENTRADA = 5

/** Una duda: se toca y sale la respuesta. */
function Duda({ s, abierta, onAlternar, onVer }: { s: Situacion; abierta: boolean; onAlternar: () => void; onVer: (apartado: string) => void }) {
  return (
    <li className="border-b border-[#EEF1F7]">
      <button onClick={() => (s.ver ? onVer(s.ver) : onAlternar())} aria-expanded={s.ver ? undefined : abierta} className="group flex w-full items-center gap-3 py-3 text-left">
        <span className="min-w-0 flex-1 text-[15.5px] font-medium leading-snug text-[#0B1033] transition-colors group-hover:text-[#0b2da0]">{s.pregunta}</span>
        {!s.ver ? <ChevronDown size={17} className={`shrink-0 text-[#5B6382] transition-transform ${abierta ? 'rotate-180' : ''}`} /> : <ArrowRight size={16} className="shrink-0 text-[#5B6382]" />}
      </button>
      {!s.ver && abierta ? (
        <p className="pb-4 pr-8 text-[15.5px] leading-relaxed text-[#1F2440]">
          <Linea texto={s.respuesta} />
        </p>
      ) : null}
    </li>
  )
}

export function FichaDeProceso({
  doc,
  docs,
  duda,
  onVer,
  onProceso,
}: {
  doc: DocManual
  docs: DocManual[]
  /** La duda con la que se llega desde el buscador: sale ya abierta. */
  duda?: string
  onVer: (apartado: string) => void
  onProceso: (id: number) => void
}) {
  const ficha = doc.ficha as Ficha
  const dudas = useMemo(() => situacionesDe(doc.texto), [doc.texto])
  const apartados = useMemo(() => new Set(apartadosDe(doc.texto)), [doc.texto])
  const [abierta, setAbierta] = useState(duda || '')
  const [todas, setTodas] = useState(false)
  useEffect(() => setAbierta(duda || ''), [duda, doc.id])
  const ver = todas || dudas.findIndex((s) => s.pregunta === abierta) >= DE_ENTRADA ? dudas : dudas.slice(0, DE_ENTRADA)
  return (
    <div className="space-y-9">
      <div className="rounded-2xl border border-[#E1E6F1] bg-white">
        {ficha.quien || ficha.cuando ? (
          <dl className="grid gap-x-8 gap-y-3 border-b border-[#EEF1F7] px-5 py-4 sm:grid-cols-2 sm:px-6">
            {(
              [
                ['Quién', ficha.quien],
                ['Cuándo', ficha.cuando],
              ] as const
            ).map(([k, v]) =>
              v ? (
                <div key={k}>
                  <dt className="text-[13px] text-[#3B4262]">{k}</dt>
                  <dd className="text-[15px] font-semibold leading-snug text-[#0B1033]">{v}</dd>
                </div>
              ) : null
            )}
          </dl>
        ) : null}
        <ol className="divide-y divide-[#EEF1F7] px-5 sm:px-6">
          {ficha.pasos.map((p, i) => {
            const otro = procesoDe(p.href, docs)
            return (
              <li key={i} className="flex gap-4 py-4 sm:gap-5">
                <span className="w-5 shrink-0 text-[20px] font-bold leading-[1.3] text-[#0b2da0]" style={POPPINS}>
                  {i + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
                  <div className="min-w-0 flex-1">
                    <p className="text-[16.5px] font-semibold leading-snug text-[#0B1033]">{p.titulo}</p>
                    <p className="mt-0.5 text-[15px] leading-relaxed text-[#1F2440]">
                      {p.detalle}{' '}
                      {apartados.has(p.ver) ? (
                        <button onClick={() => onVer(p.ver)} className="whitespace-nowrap font-semibold text-[#0b2da0] transition-colors hover:text-[#1D0084]">
                          Ver cómo
                        </button>
                      ) : null}
                    </p>
                  </div>
                  {otro ? (
                    <button onClick={() => onProceso(otro.id)} className={`${BOTON} self-start sm:self-auto`}>
                      {p.boton} <ArrowRight size={15} />
                    </button>
                  ) : p.href.startsWith('/') ? (
                    <Link href={p.href} prefetch={false} className={`${BOTON} self-start sm:self-auto`}>
                      {p.boton} <ArrowRight size={15} />
                    </Link>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ol>
      </div>
      {dudas.length ? (
        <section>
          <h2 className="text-[18px] font-bold text-[#0B1033]" style={POPPINS}>
            Si pasa esto
          </h2>
          <ul className="mt-1">
            {ver.map((s) => (
              <Duda key={s.pregunta} s={s} abierta={abierta === s.pregunta} onAlternar={() => setAbierta(abierta === s.pregunta ? '' : s.pregunta)} onVer={onVer} />
            ))}
          </ul>
          {ver.length < dudas.length ? (
            <button onClick={() => setTodas(true)} className={`${ENLACE} mt-3`}>
              Ver las {dudas.length}
            </button>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}

/** Lo que sale al buscar una pregunta: la respuesta, sin tener que abrir el proceso. */
export function RespuestasBuscadas({ respuestas, onAbrir }: { respuestas: Respuesta[]; onAbrir: (r: Respuesta) => void }) {
  if (!respuestas.length) return null
  return (
    <ul className="mb-9 space-y-3">
      {respuestas.slice(0, 4).map((r) => (
        <li key={`${r.doc.id}-${r.pregunta}`} className="max-w-[820px] rounded-2xl border border-[#E1E6F1] bg-white px-5 py-4">
          <p className="text-[16.5px] font-semibold leading-snug text-[#0B1033]">{r.pregunta}</p>
          {r.respuesta ? (
            <p className="mt-1 text-[15.5px] leading-relaxed text-[#1F2440]">
              <Linea texto={r.respuesta} />
            </p>
          ) : null}
          <button onClick={() => onAbrir(r)} className={`${ENLACE} mt-2 text-left`}>
            {r.doc.titulo.split(':')[0]} <ArrowRight size={15} className="shrink-0" />
          </button>
        </li>
      ))}
    </ul>
  )
}

const PASO: PasoFicha = { titulo: '', detalle: '', boton: '', href: '', ver: '' }
const campo = 'w-full rounded-lg border border-[#DDE3EF] bg-white px-3 py-2 text-[14.5px] text-[#0B1033] outline-none focus:border-[#0b2da0]'

/** Las páginas a las que puede llevar un paso, por sección. */
const PAGINAS = seccionesDe({ admin: true }).map((s) => ({
  titulo: s.label,
  paginas: hojas(s).flatMap((h) =>
    h.id === 'matriculas'
      ? [
          { label: 'Matrículas · Leads', href: `${h.href}&mesa=leads` },
          { label: 'Matrículas · Ventas', href: `${h.href}&mesa=ventas` },
        ]
      : [{ label: h.label, href: h.href }]
  ),
}))

export function EditorFicha({ ficha, texto, otros, onCambio }: { ficha: Ficha | null; texto: string; otros: string[]; onCambio: (f: Ficha) => void }) {
  const f: Ficha = ficha || { quien: '', cuando: '', pasos: [] }
  const apartados = useMemo(() => Array.from(new Set(apartadosDe(texto))), [texto])
  const paso = (i: number, cambio: Partial<PasoFicha>) => onCambio({ ...f, pasos: f.pasos.map((p, j) => (j === i ? { ...p, ...cambio } : p)) })
  const mover = (i: number, a: number) => {
    const pasos = [...f.pasos]
    pasos.splice(a, 0, ...pasos.splice(i, 1))
    onCambio({ ...f, pasos })
  }
  const nombreDe = (href: string) =>
    href.startsWith(PROCESO)
      ? href.slice(PROCESO.length).split(':')[0]
      : `Abrir ${PAGINAS.flatMap((s) => s.paginas).find((x) => x.href === href)?.label.split(' · ')[0] || ''}`.trim()
  const conocida = (href: string) => PAGINAS.some((s) => s.paginas.some((x) => x.href === href)) || otros.some((t) => PROCESO + t === href)
  const icono = 'inline-flex h-9 w-9 items-center justify-center text-[#3B4262] transition-colors hover:text-[#0b2da0] disabled:opacity-30'
  return (
    <div className="rounded-xl border border-[#E1E6F1] bg-white p-4">
      <p className="text-[15px] font-semibold text-[#0B1033]">La ficha</p>
      <p className="mb-3 text-[13.5px] text-[#3B4262]">Lo que se ve al abrir el proceso: los pasos cortos, cada uno con su botón. Sin pasos, sale el texto entero.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <input className={campo} aria-label="Quién lo hace" placeholder="Quién lo hace" maxLength={160} value={f.quien} onChange={(e) => onCambio({ ...f, quien: e.target.value })} />
        <input className={campo} aria-label="Cuándo se hace" placeholder="Cuándo se hace" maxLength={160} value={f.cuando} onChange={(e) => onCambio({ ...f, cuando: e.target.value })} />
      </div>
      <ol className="mt-1 divide-y divide-[#EEF1F7]">
        {f.pasos.map((p, i) => (
          <li key={i} className="space-y-2 py-4">
            <div className="flex items-center gap-1.5">
              <span className="w-5 shrink-0 text-[16px] font-bold text-[#0b2da0]" style={POPPINS}>
                {i + 1}
              </span>
              <input className={campo} aria-label={`Paso ${i + 1}`} placeholder="Qué hay que hacer" maxLength={120} value={p.titulo} onChange={(e) => paso(i, { titulo: e.target.value })} />
              <button type="button" className={icono} aria-label="Subir el paso" disabled={!i} onClick={() => mover(i, i - 1)}>
                <ArrowUp size={16} />
              </button>
              <button type="button" className={icono} aria-label="Bajar el paso" disabled={i === f.pasos.length - 1} onClick={() => mover(i, i + 1)}>
                <ArrowDown size={16} />
              </button>
              <button type="button" className={`${icono} hover:!text-[#B42318]`} aria-label="Quitar el paso" onClick={() => onCambio({ ...f, pasos: f.pasos.filter((_, j) => j !== i) })}>
                <Trash2 size={15} />
              </button>
            </div>
            <div className="space-y-2 pl-[26px]">
              <input className={campo} aria-label="Explicación corta" placeholder="Una línea para explicarlo" maxLength={400} value={p.detalle} onChange={(e) => paso(i, { detalle: e.target.value })} />
              <div className="grid gap-2 sm:grid-cols-3">
                <select className={campo} aria-label="A dónde lleva el botón" value={p.href} onChange={(e) => paso(i, { href: e.target.value, boton: e.target.value ? nombreDe(e.target.value) : '' })}>
                  <option value="">Sin botón</option>
                  {p.href && !conocida(p.href) ? <option value={p.href}>{p.href}</option> : null}
                  {PAGINAS.map((s) => (
                    <optgroup key={s.titulo} label={s.titulo}>
                      {s.paginas.map((x) => (
                        <option key={x.href} value={x.href}>
                          {x.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                  <optgroup label="Otro proceso">
                    {otros.map((t) => (
                      <option key={t} value={PROCESO + t}>
                        {t}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <input className={campo} aria-label="Texto del botón" placeholder="Texto del botón" maxLength={40} disabled={!p.href} value={p.boton} onChange={(e) => paso(i, { boton: e.target.value })} />
                <select className={campo} aria-label="Apartado de «Ver cómo»" value={p.ver} onChange={(e) => paso(i, { ver: e.target.value })}>
                  <option value="">Sin «Ver cómo»</option>
                  {p.ver && !apartados.includes(p.ver) ? <option value={p.ver}>{p.ver} (ya no está)</option> : null}
                  {apartados.map((t) => (
                    <option key={t} value={t}>
                      Ver cómo: {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </li>
        ))}
      </ol>
      {f.pasos.length < 8 ? (
        <button type="button" onClick={() => onCambio({ ...f, pasos: [...f.pasos, { ...PASO }] })} className={`${ENLACE} mt-2`}>
          <Plus size={15} /> Añadir un paso
        </button>
      ) : null}
    </div>
  )
}
