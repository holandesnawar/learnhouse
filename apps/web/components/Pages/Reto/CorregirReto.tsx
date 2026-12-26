'use client'

/**
 * Corregir un reto (23/12/2026, EN PRUEBAS). Siempre los mismos cuatro pasos,
 * para que el profe no tenga que pensar qué hacer: escuchar, puntuar, marcar
 * palabras y dejar una nota de voz. Ya corregido, es el chat con el alumno.
 */
import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, Microphone, Plus, SpeakerHigh, Stop, X } from '@phosphor-icons/react'
import NoCargo from '@components/Objects/NoCargo'
import { decirNl } from '@components/Objects/Grabar/DiloTu'
import { confirmar } from '@lib/nawar/confirmar'
import { loQueDices, palabrasPropuestas, semanaCorta } from '@/lib/nawar/reto'
import { CLAVE_RETO, corregirReto, escribirReto, useParaCorregir, useSesionReto, vistaReto, type Grabado, type ParaCorregir } from '@services/opdracht/opdracht'
import { BotonMicro, NotaVoz, useGrabadora } from './Audio'
import { CajaChat, LoEntregado, Mensaje } from './ChatReto'
import Cargando from './Cargando'

const TITULO = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }

export default function CorregirReto({ entregaId, onVolver }: { entregaId: number; onVolver: () => void }) {
  const { data, error, refetch } = useParaCorregir(entregaId)
  if (!data) return error ? <NoCargo texto={(error as any)?.message || undefined} onReintentar={() => refetch()} /> : <Cargando />
  return (
    <div>
      <button type="button" onClick={onVolver} className="solo-web inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#3D4560] hover:text-[#0b2da0]"><ArrowLeft size={16} /> Todos los retos</button>
      <h1 className="mt-2 text-[25px] font-bold leading-tight text-[#0B1020]" style={TITULO}>{data.nombre}</h1>
      <p className="mt-0.5 text-[15px] text-[#3D4560]">{data.reto.titulo} · versión {data.entrega.nivel === 'completa' ? 'completa' : 'fácil'} · {semanaCorta(data.lunes)}</p>
      {data.antes.length ? <p className="mt-0.5 text-[14.5px] text-[#3D4560]">Sus notas de antes: {data.antes.map((p) => `${p.puntos.total}`).join(', ')} de 12</p> : <p className="mt-0.5 text-[14.5px] text-[#3D4560]">Es su primer reto.</p>}
      {data.entrega.estado === 'corregida' ? <Conversacion d={data} /> : <Corrector key={entregaId} d={data} onHecho={onVolver} />}
    </div>
  )
}

function Paso({ n, titulo, ayuda, hecho, children }: { n: number; titulo: string; ayuda?: string; hecho: boolean; children: React.ReactNode }) {
  return (
    <section className="border-t border-[#E6E8EE] py-6">
      <div className="flex items-start gap-3">
        <span className={`w-6 shrink-0 pt-px text-[17px] font-semibold tabular-nums ${hecho ? 'text-[#16A34A]' : 'text-[#0b2da0]'}`}>{hecho ? <Check size={20} weight="bold" className="mt-1" /> : n}</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[17.5px] font-semibold text-[#0B1020]" style={TITULO}>{titulo}</h2>
          {ayuda ? <p className="text-[14.5px] text-[#3D4560]">{ayuda}</p> : null}
          <div className="mt-4">{children}</div>
        </div>
      </div>
    </section>
  )
}

function Corrector({ d, onHecho }: { d: ParaCorregir; onHecho: () => void }) {
  const { token } = useSesionReto()
  const qc = useQueryClient()
  const e = d.entrega
  const [oidos, setOidos] = useState<Set<number>>(new Set())
  const [puntos, setPuntos] = useState<Record<string, number>>({})
  const [palabras, setPalabras] = useState<{ nl: string; audio: Grabado | null }[]>([])
  const [otra, setOtra] = useState('')
  const [voz, setVoz] = useState<Grabado | null>(null)
  const [texto, setTexto] = useState('')
  const [enviando, setEnviando] = useState(false)
  const nombre = d.nombre.split(' ')[0] || 'el alumno'
  const puntuado = d.criterios.every((c) => typeof puntos[c.id] === 'number')
  const total = d.criterios.reduce((s, c) => s + (puntos[c.id] ?? 0), 0)
  const listo = puntuado && (!!voz || !!texto.trim())

  function poner(nl: string) {
    const p = nl.trim()
    if (!p || palabras.length >= 5 || palabras.some((x) => x.nl.toLowerCase() === p.toLowerCase())) return
    setPalabras((l) => [...l, { nl: p, audio: null }])
    setOtra('')
  }

  async function enviar() {
    if (oidos.size < e.clips.length && !(await confirmar(`No has escuchado todas las respuestas de ${nombre}. ¿Enviar la corrección igual?`, { boton: 'Enviar igual' }))) return
    setEnviando(true)
    try {
      await corregirReto(e.id, { puntos, palabras, texto, audio: voz }, token)
      await qc.invalidateQueries({ queryKey: CLAVE_RETO })
      toast.success(`Corrección enviada a ${nombre}`)
      onHecho()
    } catch (x: any) {
      toast.error(x?.message || 'No se ha podido enviar')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="mt-6">
      <Paso n={1} titulo="Escucha" ayuda={`Lo que tenía que decir: ${loQueDices(d.reto, e.nivel).join(' · ')}`} hecho={oidos.size >= e.clips.length}>
        <LoEntregado reto={d.reto} entrega={e} token={token} mio={false} onOida={(t) => setOidos((s) => new Set(s).add(t))} />
      </Paso>

      <Paso n={2} titulo="Puntúa" ayuda={puntuado ? `${total} de 12${total >= 7 && puntos.tarea !== 0 ? ' · logrado' : ''}` : 'Cuatro cosas, de 0 a 3. El 2 es lo normal en A1.'} hecho={puntuado}>
        <div className="space-y-5">
          {d.criterios.map((c) => (
            <fieldset key={c.id}>
              <legend className="mb-1.5 text-[15px] font-semibold text-[#0B1020]">{c.id === 'comunicacion' ? 'Comunicación (pronunciación y fluidez)' : c.nombre}</legend>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-4">
                {c.niveles.map((t, i) => (
                  <button
                    key={t} type="button" aria-pressed={puntos[c.id] === i} onClick={() => setPuntos((p) => ({ ...p, [c.id]: i }))}
                    className={`flex gap-2 rounded-xl border px-3 py-2.5 text-left text-[14px] leading-snug sm:flex-col sm:gap-0 ${puntos[c.id] === i ? 'border-[#0b2da0] bg-[#EEF3FF] text-[#0B1020]' : 'border-[#D9DFEA] text-[#3D4560] hover:border-[#B9C3D6]'}`}
                  >
                    <b className={`text-[15px] ${puntos[c.id] === i ? 'text-[#0b2da0]' : 'text-[#0B1020]'}`}>{i}</b> {t}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      </Paso>

      <Paso n={3} titulo="Palabras para repetir" ayuda={`Dos o tres que ${nombre} pronuncie mal. Di cada una despacio: es lo que va a imitar.`} hecho={palabras.length > 0}>
        {palabras.length ? (
          <ul className="mb-3 divide-y divide-[#EDF0F6] rounded-2xl border border-[#E4E8F2]">
            {palabras.map((p, i) => (
              <Palabra key={p.nl} nl={p.nl} audio={p.audio} onAudio={(a) => setPalabras((l) => l.map((x, k) => (k === i ? { ...x, audio: a } : x)))} onQuitar={() => setPalabras((l) => l.filter((_, k) => k !== i))} />
            ))}
          </ul>
        ) : null}
        {palabras.length < 5 ? (
          <>
            <form onSubmit={(x) => { x.preventDefault(); poner(otra) }} className="flex gap-2">
              <input value={otra} onChange={(x) => setOtra(x.target.value)} lang="nl" placeholder="Escribe una palabra o una frase corta" aria-label="Palabra para repetir" className="min-w-0 flex-1 rounded-xl border border-[#D9DFEA] px-3.5 py-2.5 text-[15.5px] text-[#0B1020] outline-none focus:border-[#0b2da0]" />
              <button type="submit" disabled={!otra.trim()} className="rounded-xl border border-[#D9DFEA] px-4 text-[15px] font-semibold text-[#0b2da0] disabled:text-[#8A93A3]">Añadir</button>
            </form>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {palabrasPropuestas(d.reto).filter((x) => !palabras.some((p) => p.nl === x)).map((x) => (
                <button key={x} type="button" lang="nl" onClick={() => poner(x)} className="inline-flex items-center gap-1 rounded-full border border-[#D9DFEA] px-3 py-1.5 text-[14px] text-[#0B1020] hover:border-[#0b2da0]"><Plus size={13} className="text-[#0b2da0]" /> {x}</button>
              ))}
            </div>
          </>
        ) : null}
      </Paso>

      <Paso n={4} titulo={`Tu nota de voz para ${nombre}`} ayuda="Un minuto, como si se lo dijeras a la cara. Tres cosas:" hecho={!!voz || !!texto.trim()}>
        <ol className="mb-5 space-y-1 text-[15.5px] text-[#0B1020]">
          <li>1. Una cosa que ha dicho bien.</li>
          <li>2. Una cosa que mejorar, solo una.</li>
          <li>3. Esa frase, dicha como la diría un holandés.</li>
        </ol>
        {voz ? (
          <div className="flex items-center gap-3 rounded-2xl bg-[#E9EFFE] px-4 py-3">
            <NotaVoz fuente={{ blob: voz.blob }} seg={voz.seg} />
            <button type="button" onClick={() => setVoz(null)} className="ml-auto text-[14px] font-semibold text-[#3D4560] hover:text-[#0b2da0]">Repetir</button>
          </div>
        ) : (
          <BotonMicro onGrabado={setVoz} />
        )}
        <textarea value={texto} onChange={(x) => setTexto(x.target.value)} rows={2} placeholder="Si quieres, escríbele algo también" aria-label="Comentario por escrito" className="mt-4 w-full rounded-xl border border-[#D9DFEA] px-3.5 py-2.5 text-[15.5px] text-[#0B1020] outline-none focus:border-[#0b2da0]" />
      </Paso>

      <button type="button" onClick={enviar} disabled={!listo || enviando} className="w-full rounded-xl bg-[#0b2da0] px-5 py-3.5 text-[16px] font-semibold text-white hover:bg-[#0a2690] disabled:opacity-50 sm:w-auto">{enviando ? 'Enviando…' : `Enviar a ${nombre}`}</button>
      {!listo ? <p className="mt-2 text-[14px] text-[#3D4560]">{!puntuado ? 'Te falta puntuar los cuatro criterios.' : 'Te falta la nota de voz (o un comentario).'}</p> : null}
    </div>
  )
}

function Palabra({ nl, audio, onAudio, onQuitar }: { nl: string; audio: Grabado | null; onAudio: (a: Grabado | null) => void; onQuitar: () => void }) {
  const { grabando, empezar, terminar } = useGrabadora(onAudio, 10)
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
      <span lang="nl" className="min-w-0 flex-1 text-[17px] font-semibold text-[#0B1020]">{nl}</span>
      {audio ? (
        <NotaVoz fuente={{ blob: audio.blob }} seg={audio.seg} etiqueta={nl} />
      ) : (
        <button type="button" onClick={() => decirNl(nl)} title="Así la oirá si no la grabas" aria-label={`Escuchar ${nl} con la voz de la escuela`} className="text-[#3D4560] hover:text-[#0b2da0]"><SpeakerHigh size={21} /></button>
      )}
      <button type="button" onClick={grabando ? terminar : empezar} className={`inline-flex items-center gap-1.5 text-[14.5px] font-semibold ${grabando ? 'text-[#DC2626]' : 'text-[#0b2da0]'}`}>
        {grabando ? <><Stop size={18} weight="fill" /> Parar</> : <><Microphone size={18} weight="fill" /> {audio ? 'Repetir' : 'Decirla yo'}</>}
      </button>
      <button type="button" onClick={onQuitar} aria-label={`Quitar ${nl}`} className="text-[#5A6480] hover:text-[#0B1020]"><X size={18} /></button>
    </li>
  )
}

/** Ya corregido: lo que se han dicho y contestarle. */
function Conversacion({ d }: { d: ParaCorregir }) {
  const { token } = useSesionReto()
  const qc = useQueryClient()
  const e = d.entrega
  const suyos = e.chat.filter((m) => m.lado === 'alumno').length
  useEffect(() => {
    if (!suyos) return
    vistaReto(e.id, token, true)
      .then(() => qc.invalidateQueries({ queryKey: [...CLAVE_RETO, 'equipo'] }))
      .catch(() => {})
  }, [suyos, e.id, token, qc])
  return (
    <div className="mt-6 max-w-[680px]">
      <LoEntregado reto={d.reto} entrega={e} token={token} mio={false} />
      <p className="mt-6 border-t border-[#E6E8EE] pt-5 text-[14.5px] text-[#3D4560]">
        Corregido por {e.corregida_por || 'el equipo'} · {e.puntos.total} de 12
        {e.palabras.length ? ` · ha repetido ${e.palabras.filter((p) => p.hecha).length} de ${e.palabras.length} palabras` : ''}
      </p>
      <div className="mt-4 space-y-5">{e.chat.map((m) => <Mensaje key={m.id} m={m} entregaId={e.id} token={token} mio={m.lado === 'equipo'} />)}</div>
      <div className="mt-6">
        <CajaChat
          placeholder={`Contesta a ${d.nombre.split(' ')[0]}…`}
          onEnviar={async (x) => {
            await escribirReto(e.id, { ...x, comoProfe: true }, token)
            await qc.invalidateQueries({ queryKey: CLAVE_RETO })
          }}
        />
      </div>
    </div>
  )
}
