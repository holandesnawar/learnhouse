'use client'
/**
 * La ficha de un tema (25/12/2026): cómo se trabaja en cada clase, el material,
 * las notas del equipo y cuándo se ha visto. La dirección la cambia (se guarda
 * sola); los profes y el monitor la leen, dejan notas y, los profes, marcan que
 * está preparado.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { CalendarPlus, Check, Link2, Trash2, X } from 'lucide-react'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import { confirmar } from '@/lib/nawar/confirmar'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import { fechaCorta } from '@/lib/nawar/planificador'
import { crearItem } from '@services/estudio/estudio'
import { aportarTema, borrarTema, cambiarTema, crearTema, quitarAporte, type CambioTema, type PaginaTemas, type SemanaTema, type Tema } from '@services/temas/temas'
import { POPPINS } from '../estilo'
import { rangoSemana } from '../TemaSemana'

export const CAMPO = 'w-full rounded-lg border border-[#DDE3EF] bg-white px-3 h-10 text-[14.5px] text-[#0B1033] placeholder:text-[#8C93AD] outline-none focus:border-[#0b2da0]'
const CAJA = 'w-full rounded-lg border border-[#DDE3EF] bg-white px-3 py-2.5 text-[14.5px] leading-relaxed text-[#0B1033] placeholder:text-[#8C93AD] outline-none focus:border-[#0b2da0]'
const ETIQUETA = 'block text-[13px] font-semibold text-[#0B1033] mb-1'
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sept', 'Oct', 'Nov', 'Dic']

const PARTES: { id: 'masterclass' | 'spreek' | 'conversacion' | 'contenido'; nombre: string; pista: string }[] = [
  { id: 'masterclass', nombre: 'En la Masterclass, qué se explica', pista: 'La gramática que el tema pide sola.' },
  { id: 'spreek', nombre: 'En el Spreek Club, preguntas para hablar', pista: 'Una por línea, en neerlandés.' },
  { id: 'conversacion', nombre: 'En las Conversatieles, la situación', pista: 'Una escena para representar.' },
  { id: 'contenido', nombre: 'Para redes, la misma idea', pista: 'Un reel o un carrusel con el mismo tema.' },
]

export default function FichaTema({
  tema,
  datos,
  orgId,
  token,
  yo,
  onCerrar,
  onPuesto,
  onFuera,
  onProgramar,
}: {
  tema: Tema | null
  datos: PaginaTemas
  orgId: number
  token: string
  yo: number
  onCerrar: () => void
  onPuesto: (t: Tema) => void
  onFuera: (id: number) => void
  onProgramar: (semana: string, temaId: number) => Promise<void>
}) {
  const { admin, puede_preparar } = datos
  const nuevo = !tema
  const edita = admin || nuevo
  const [v, setV] = useState({
    titulo: tema?.titulo || '',
    titulo_nl: tema?.titulo_nl || '',
    modulo: tema?.modulo || 0,
    meses: tema?.meses || '',
    masterclass: tema?.masterclass || '',
    spreek: tema?.spreek || '',
    conversacion: tema?.conversacion || '',
    contenido: tema?.contenido || '',
  })
  const [nota, setNota] = useState('')
  const [enlace, setEnlace] = useState('')
  const [guardando, setGuardando] = useState(false)
  const espera = useRef<{ id: ReturnType<typeof setTimeout> | null; cambio: CambioTema }>({ id: null, cambio: {} })

  const guardar = useCallback(
    async (cambio: CambioTema) => {
      if (!tema) return
      setGuardando(true)
      try {
        onPuesto({ ...(await cambiarTema(orgId, tema.id, cambio, token)), visto: tema.visto })
      } catch (e: any) {
        toast.error(e?.message || 'No se ha podido guardar')
      }
      setGuardando(false)
    },
    [tema, orgId, token, onPuesto]
  )
  const soltar = useCallback(async () => {
    if (espera.current.id) clearTimeout(espera.current.id)
    const cambio = espera.current.cambio
    espera.current = { id: null, cambio: {} }
    if (Object.keys(cambio).length) await guardar(cambio)
  }, [guardar])
  const soltarRef = useRef(soltar)
  soltarRef.current = soltar
  useEffect(() => () => void soltarRef.current(), [])
  const poner = (cambio: Partial<typeof v>) => {
    setV((x) => ({ ...x, ...cambio }))
    if (nuevo) return
    espera.current.cambio = { ...espera.current.cambio, ...cambio }
    if (espera.current.id) clearTimeout(espera.current.id)
    espera.current.id = setTimeout(() => void soltarRef.current(), 700)
  }
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [onCerrar])

  const crear = async () => {
    if (!v.titulo.trim() && !v.titulo_nl.trim()) return toast.error('Ponle un título')
    setGuardando(true)
    try {
      const t = await crearTema(orgId, v, token)
      onPuesto({ ...t, visto: { clases: {}, ultima: '', previsto: '' } })
      toast.success(admin ? 'Tema guardado' : 'Propuesto. La dirección lo verá en el banco.')
      if (!admin) onCerrar()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido guardar')
    }
    setGuardando(false)
  }
  const aportar = async () => {
    if (!tema || !nota.trim()) return
    try {
      onPuesto({ ...(await aportarTema(orgId, tema.id, nota, token)), visto: tema.visto })
      setNota('')
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido guardar')
    }
  }
  const alPlanificador = async () => {
    const titulo = v.contenido.split('\n')[0].trim()
    try {
      await crearItem(orgId, { tipo: 'idea', area: 'contenido', titulo, texto: v.contenido.includes('\n') ? v.contenido : '' }, token)
      toast.success('Está en «Ideas sin fecha» del Planificador')
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido')
    }
  }
  const semanaLibre = (s: SemanaTema) => `${rangoSemana(s.semana)}${s.vacaciones ? ' · vacaciones' : s.tema ? ` · ahora: ${s.tema.split(' · ')[0]}` : ''}`

  return (
    <EnElCuerpo>
      <div className="fixed inset-0 flex justify-end">
        <button aria-label="Cerrar" onClick={onCerrar} className="absolute inset-0 bg-[#0B1033]/35" />
        <aside role="dialog" aria-label={v.titulo || 'Tema nuevo'} className="relative h-full w-full max-w-[640px] bg-white shadow-2xl flex flex-col">
          <header className="flex items-center gap-3 px-5 h-14 border-b border-[#E4E8F2]">
            <span className="text-[13.5px] text-[#5B6382]">
              {nuevo ? (admin ? 'Tema nuevo' : 'Proponer un tema') : tema.estado === 'propuesto' ? `Lo propone ${tema.autor}` : tema.modulo ? `Módulo ${tema.modulo}` : 'Para todo el año'}
              {guardando ? ' · guardando…' : ''}
            </span>
            <span className="flex-1" />
            {tema && admin ? (
              <button
                onClick={async () => {
                  if (!(await confirmar(`¿Borrar «${tema.titulo || tema.titulo_nl}» del banco? Si ya se ha dado, mejor archivarlo: así sigue contando como visto.`))) return
                  try {
                    await borrarTema(orgId, tema.id, token)
                    onFuera(tema.id)
                  } catch (e: any) {
                    toast.error(e?.message || 'No se ha podido borrar')
                  }
                }}
                title="Borrar"
                className="p-1.5 text-[#6B7393] hover:text-red-700"
              >
                <Trash2 size={17} />
              </button>
            ) : null}
            <button onClick={onCerrar} title="Cerrar" className="p-1.5 text-[#6B7393] hover:text-[#0B1033]">
              <X size={19} />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
            {edita ? (
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className={ETIQUETA}>En neerlandés</label>
                  <input value={v.titulo_nl} onChange={(e) => poner({ titulo_nl: e.target.value })} placeholder="Bij de huisarts" className={CAMPO} />
                </div>
                <div>
                  <label className={ETIQUETA}>En español</label>
                  <input value={v.titulo} onChange={(e) => poner({ titulo: e.target.value })} placeholder="En el médico" className={CAMPO} />
                </div>
                <div>
                  <label className={ETIQUETA}>Va con el módulo</label>
                  <select value={v.modulo} onChange={(e) => poner({ modulo: Number(e.target.value) })} className={CAMPO}>
                    <option value={0}>Ninguno, vale siempre</option>
                    {Array.from({ length: 10 }, (_, i) => (
                      <option key={i} value={i + 1}>
                        Módulo {i + 1}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={ETIQUETA}>
                    Solo en estos meses <span className="font-normal text-[#6B7393]">(si es de temporada)</span>
                  </label>
                  <div className="flex flex-wrap gap-x-2 gap-y-1">
                    {MESES.map((m, i) => {
                      const hay = v.meses.split(',').filter(Boolean)
                      const n = String(i + 1)
                      const si = hay.includes(n)
                      return (
                        <button key={m} type="button" onClick={() => poner({ meses: (si ? hay.filter((x) => x !== n) : [...hay, n]).join(',') })} className={`text-[13px] ${si ? 'font-bold text-[#0b2da0] underline underline-offset-4' : 'text-[#5B6382] hover:text-[#0B1033]'}`}>
                          {m}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <h2 className="text-[24px] font-bold leading-tight text-[#0B1033]" style={POPPINS}>
                  {v.titulo_nl || v.titulo}
                </h2>
                {v.titulo_nl && v.titulo ? <p className="text-[15px] text-[#5B6382]">{v.titulo}</p> : null}
              </div>
            )}

            {tema ? (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px]">
                {(['preparado', 'revisado'] as const).map((k) => (
                  <label key={k} className={`inline-flex items-center gap-2 text-[#0B1033] ${puede_preparar ? 'cursor-pointer' : ''}`}>
                    <input type="checkbox" checked={tema[k]} disabled={!puede_preparar} onChange={(e) => guardar({ [k]: e.target.checked })} className="accent-[#0b2da0]" />
                    {k === 'preparado' ? 'Preparado para darlo' : 'Neerlandés revisado por un nativo'}
                  </label>
                ))}
              </div>
            ) : null}

            {tema ? (
              <div>
                <p className={ETIQUETA}>Cuándo se ha visto</p>
                <div className="grid grid-cols-3 gap-3 text-[13.5px]">
                  {datos.tipos.map((t) => {
                    const dias = tema.visto.clases[t.id] || []
                    return (
                      <div key={t.id}>
                        <p className="text-[#5B6382]">{t.nombre}</p>
                        <p className="font-semibold text-[#0B1033]">{dias.length ? dias.slice(-3).reverse().map(fechaCorta).join(', ') : 'Todavía no'}</p>
                      </div>
                    )
                  })}
                </div>
                {tema.visto.previsto ? <p className="mt-2 text-[13.5px] font-semibold text-[#0b2da0]">Previsto para la semana del {fechaCorta(tema.visto.previsto)}</p> : null}
                {admin && !tema.estado ? (
                  <select value="" onChange={(e) => e.target.value && void onProgramar(e.target.value, tema.id)} className={`${CAMPO} mt-2`}>
                    <option value="">{tema.visto.previsto ? 'Ponerlo también en otra semana…' : 'Ponerlo en una semana…'}</option>
                    {datos.semanas.map((s) => (
                      <option key={s.semana} value={s.semana}>
                        {semanaLibre(s)}
                      </option>
                    ))}
                  </select>
                ) : null}
              </div>
            ) : null}

            {PARTES.map((p) =>
              edita ? (
                <div key={p.id}>
                  <label className={ETIQUETA}>
                    {p.nombre} <span className="font-normal text-[#6B7393]">· {p.pista}</span>
                  </label>
                  <textarea value={v[p.id]} onChange={(e) => poner({ [p.id]: e.target.value })} rows={p.id === 'spreek' ? 5 : 2} className={CAJA} />
                  {p.id === 'contenido' && admin && !nuevo && v.contenido.trim() ? (
                    <button onClick={alPlanificador} className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0b2da0] hover:underline">
                      <CalendarPlus size={14} /> Pasarla al Planificador
                    </button>
                  ) : null}
                </div>
              ) : v[p.id].trim() ? (
                <div key={p.id}>
                  <p className={ETIQUETA}>{p.nombre}</p>
                  {p.id === 'spreek' ? (
                    <ul className="space-y-1.5 text-[15.5px] leading-snug text-[#0B1033]">
                      {v.spreek.split('\n').filter(Boolean).map((q) => (
                        <li key={q}>{q}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[15px] leading-relaxed text-[#0B1033] whitespace-pre-wrap">{v[p.id]}</p>
                  )}
                </div>
              ) : null
            )}

            {tema && (admin || tema.enlaces.length) ? (
              <div>
                <p className={ETIQUETA}>Material</p>
                {tema.enlaces.map((e, i) => (
                  <div key={e.url + i} className="flex items-center gap-2 py-1 text-[14px]">
                    <a href={e.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 inline-flex items-center gap-2 text-[#0b2da0] hover:underline">
                      <Link2 size={15} className="shrink-0" /> <span className="truncate">{e.titulo || e.url.replace(/^https?:\/\/(www\.)?/, '')}</span>
                    </a>
                    {admin ? (
                      <button onClick={() => guardar({ enlaces: tema.enlaces.filter((_, j) => j !== i) })} title="Quitar" className="p-1 text-[#8C93AD] hover:text-red-700">
                        <X size={15} />
                      </button>
                    ) : null}
                  </div>
                ))}
                {admin ? (
                  <input
                    value={enlace}
                    onChange={(e) => setEnlace(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter' || !enlace.trim()) return
                      void guardar({ enlaces: [...tema.enlaces, { url: enlace.trim(), titulo: '' }] })
                      setEnlace('')
                    }}
                    placeholder="Pega un enlace de Drive o Canva y pulsa Intro"
                    className={CAMPO}
                  />
                ) : null}
              </div>
            ) : null}

            {tema ? (
              <div>
                <p className={ETIQUETA}>Notas del equipo</p>
                {tema.aportes.map((a) => (
                  <div key={a.id} className="flex items-start gap-2 py-2 border-b border-[#F0F2F8]">
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] text-[#6B7393]">
                        <span className="font-semibold text-[#0B1033]">{a.por}</span> · {haceCuanto(a.at)}
                      </p>
                      <p className="text-[14.5px] text-[#0B1033] whitespace-pre-wrap">{a.texto}</p>
                    </div>
                    {admin || a.por_id === yo ? (
                      <button onClick={() => quitarAporte(orgId, tema.id, a.id, token).then((t) => onPuesto({ ...t, visto: tema.visto })).catch((e) => toast.error(e.message))} title="Quitar" className="p-1 text-[#8C93AD] hover:text-red-700">
                        <X size={15} />
                      </button>
                    ) : null}
                  </div>
                ))}
                <textarea value={nota} onChange={(e) => setNota(e.target.value)} rows={2} placeholder="Qué funcionó, qué cambiarías, un juego para esta clase…" className={`${CAJA} mt-2`} />
                {nota.trim() ? (
                  <button onClick={aportar} className="mt-2 h-9 px-4 rounded-lg bg-[#0b2da0] text-white text-[13.5px] font-semibold hover:bg-[#0a2690]">
                    Dejar la nota
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          {nuevo || (tema && admin) ? (
            <footer className="flex flex-wrap items-center gap-2 px-5 py-3 border-t border-[#E4E8F2]">
              {nuevo ? (
                <button onClick={crear} disabled={guardando} className="h-9 px-4 rounded-lg bg-[#0b2da0] text-white text-[13.5px] font-semibold hover:bg-[#0a2690] disabled:opacity-60">
                  {admin ? 'Guardar el tema' : 'Proponerlo'}
                </button>
              ) : tema?.estado === 'propuesto' ? (
                <button onClick={() => guardar({ estado: '' })} className="h-9 px-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0b2da0] text-white text-[13.5px] font-semibold hover:bg-[#0a2690]">
                  <Check size={15} /> Meterlo en el banco
                </button>
              ) : (
                <button onClick={() => guardar({ estado: tema?.estado === 'archivado' ? '' : 'archivado' })} className="h-9 px-3 text-[13.5px] font-semibold text-[#5B6382] hover:text-[#0B1033]">
                  {tema?.estado === 'archivado' ? 'Volver a usarlo' : 'Archivarlo: no proponerlo más'}
                </button>
              )}
            </footer>
          ) : null}
        </aside>
      </div>
    </EnElCuerpo>
  )
}
