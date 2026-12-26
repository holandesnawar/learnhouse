'use client'

/**
 * Un reto, para el alumno (23/12/2026, EN PRUEBAS). Tres momentos en la misma
 * página: 1) qué es y qué tiene que decir, 2) grabarlo —una conversación, turno
 * a turno; lo demás, de un tirón— y 3) el chat con su profe.
 * La lógica, en apps/api/src/services/opdracht/opdracht.py.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowCounterClockwise, Check, Ear, PaperPlaneTilt, SpeakerHigh } from '@phosphor-icons/react'
import NoCargo from '@components/Objects/NoCargo'
import Cargando from './Cargando'
import { decirNl, parar } from '@components/Objects/Grabar/DiloTu'
import { confirmar } from '@lib/nawar/confirmar'
import { vibrar } from '@/lib/nawar/app'
import { loQueDices, nivelDeSerie, pasosDe, queHaMejorado, semanaCorta, cuantoQueda, type DatosReto, type NivelReto } from '@/lib/nawar/reto'
import {
  CLAVE_RETO, entregarReto, escribirReto, palabraHecha, useMisRetos, useReto, useSesionReto, vistaReto, type DetalleReto, type EntregaReto, type Grabado,
} from '@services/opdracht/opdracht'
import { BotonMicro, NotaVoz } from './Audio'
import { CajaChat, FraseOtra, LoEntregado, Mensaje, vozDe } from './ChatReto'
import RepetirPalabra from './RepetirPalabra'

const TITULO = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }
export const BOTON = 'inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b2da0] px-5 py-3.5 text-[16px] font-semibold text-white transition-colors hover:bg-[#0a2690] disabled:opacity-50'

export default function RetoDetalle({ semanaId }: { semanaId: string }) {
  const { data, error, isLoading, refetch } = useReto(semanaId)
  const { data: mios } = useMisRetos()
  const [grabando, setGrabando] = useState(false)
  const [nivel, setNivel] = useState<NivelReto | null>(null)

  if (isLoading) return <Cargando />
  if (!data) return <NoCargo className="py-20" texto={(error as any)?.message || 'No se ha podido cargar el reto'} onReintentar={() => refetch()} />

  const n: NivelReto = nivel || data.entrega?.nivel || nivelDeSerie(mios?.anteriores || [])
  return (
    <div className="mx-auto w-full max-w-[680px] px-4 py-5 sm:py-8">
      <p className="text-[13.5px] font-medium text-[#3D4560]">
        Reto del {semanaCorta(data.lunes)}
        {!data.entrega && mios?.hoy ? ` · ${cuantoQueda(mios.hoy, data.hasta)}` : ''}
      </p>
      <h1 className="mt-1 text-[26px] font-bold leading-tight text-[#0B1020] sm:text-[30px]" style={TITULO}>{data.reto.titulo}</h1>
      {grabando ? (
        <Grabar d={data} nivel={n} onListo={() => setGrabando(false)} />
      ) : data.entrega ? (
        <Entregado d={data} entrega={data.entrega} onCambiar={() => setGrabando(true)} mejora={queHaMejorado(mios?.progreso.find((p) => p.semana_id === data.semana_id)?.cambios || {}, mios?.criterios || [])} />
      ) : (
        <Presentacion d={data} nivel={n} onNivel={setNivel} onEmpezar={() => setGrabando(true)} />
      )}
    </div>
  )
}

/** Las frases de ayuda: tocar una la dice. */
function Frases({ r }: { r: DatosReto }) {
  return (
    <ul className="divide-y divide-[#EDF0F6] rounded-2xl border border-[#E4E8F2] bg-white">
      {r.frases.map((f) => (
        <li key={f.nl}>
          <button type="button" onClick={() => decirNl(f.nl.replace(/…/g, ''))} className="flex w-full items-start gap-3 px-4 py-3 text-left">
            <SpeakerHigh size={20} weight="fill" className="mt-0.5 shrink-0 text-[#0b2da0]" />
            <span className="min-w-0">
              <span lang="nl" className="block text-[16px] font-medium leading-snug text-[#0B1020]">{f.nl}</span>
              <span className="block text-[14px] text-[#3D4560]">{f.es}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/** Un ejemplo entero: la conversación con las dos voces, o el texto. */
function Ejemplo({ r, nivel }: { r: DatosReto; nivel: NivelReto }) {
  const [suena, setSuena] = useState(false)
  const vivo = useRef(true)
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
      parar()
    }
  }, [])
  async function oir() {
    if (suena) return parar()
    setSuena(true)
    const lineas = r.tipo === 'conversacion' ? pasosDe(r, nivel).flatMap((p) => [[p.nl, vozDe(r)], [p.ejemplo, '']]) : [[r.ejemplo, '']]
    for (const [texto, voz] of lineas) {
      if (!vivo.current || !(await decirNl(texto, 1, voz))) break
      await new Promise((ok) => setTimeout(ok, 250))
    }
    if (vivo.current) setSuena(false)
  }
  return (
    <button type="button" onClick={oir} className="inline-flex items-center gap-2 text-[15px] font-semibold text-[#0b2da0]">
      <Ear size={21} weight="fill" /> {suena ? 'Parar el ejemplo' : 'Escuchar un ejemplo'}
    </button>
  )
}

function Apartado({ titulo, children, extra }: { titulo: string; children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <section className="mt-7">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[17px] font-semibold text-[#0B1020]" style={TITULO}>{titulo}</h2>
        {extra}
      </div>
      {children}
    </section>
  )
}

// ── 1. Qué es ───────────────────────────────────────────────────────────────

function Presentacion({ d, nivel, onNivel, onEmpezar }: { d: DetalleReto; nivel: NivelReto; onNivel: (n: NivelReto) => void; onEmpezar: () => void }) {
  const r = d.reto
  return (
    <>
      <p className="mt-3 text-[16.5px] leading-relaxed text-[#0B1020]">{r.situacion}</p>
      {r.datos_inventados ? <p className="mt-1.5 text-[14.5px] text-[#3D4560]">Puedes inventarte los datos: no hace falta que pongas los tuyos.</p> : null}

      <div className="mt-6 grid grid-cols-2 gap-1 rounded-2xl bg-[#EEF1F7] p-1" role="tablist" aria-label="Versión del reto">
        {(['facil', 'completa'] as const).map((k) => (
          <button key={k} type="button" role="tab" aria-selected={nivel === k} onClick={() => onNivel(k)} className={`rounded-xl px-3 py-2.5 text-center transition-colors ${nivel === k ? 'bg-white shadow-sm' : ''}`}>
            <span className={`block text-[15.5px] font-semibold ${nivel === k ? 'text-[#0b2da0]' : 'text-[#3D4560]'}`}>{k === 'facil' ? 'Fácil' : 'Completa'}</span>
            <span className="block text-[13px] text-[#3D4560]">{r.duracion[k]}</span>
          </button>
        ))}
      </div>

      <Apartado titulo="Lo que vas a decir">
        <ol className="space-y-2">
          {loQueDices(r, nivel).map((x, i) => (
            <li key={x} className="flex gap-3 text-[16px] leading-snug text-[#0B1020]">
              <span className="w-5 shrink-0 text-right font-semibold tabular-nums text-[#0b2da0]">{i + 1}</span>
              {x}
            </li>
          ))}
        </ol>
      </Apartado>

      <Apartado titulo="Frases que te ayudan" extra={<Ejemplo r={r} nivel={nivel} />}>
        <Frases r={r} />
      </Apartado>

      <Apartado titulo="Qué pasa después">
        <p className="text-[15.5px] leading-relaxed text-[#0B1020]">
          Un profe nativo te escucha y te contesta con una nota de voz en 2 días laborables: qué has dicho bien, qué mejorar y qué palabras repetir.
        </p>
      </Apartado>

      <div className="pegado-abajo-app sticky bottom-0 -mx-4 mt-8 bg-gradient-to-t from-[#F5F7FB] via-[#F5F7FB] to-[#F5F7FB]/0 px-4 pb-4 pt-6">
        {d.se_puede ? (
          <button type="button" onClick={onEmpezar} className={`${BOTON} w-full`}>{r.tipo === 'escrito' ? 'Escribir mi mensaje' : 'Empezar a grabar'}</button>
        ) : (
          <p className="text-center text-[15px] font-medium text-[#3D4560]">Este reto ya está cerrado. El de esta semana está en tu Inicio.</p>
        )}
      </div>
    </>
  )
}

// ── 2. Grabarlo ─────────────────────────────────────────────────────────────

function Grabar({ d, nivel, onListo }: { d: DetalleReto; nivel: NivelReto; onListo: () => void }) {
  const r = d.reto
  const { token, orgId } = useSesionReto()
  const qc = useQueryClient()
  const pasos = useMemo(() => pasosDe(r, nivel), [r, nivel])
  // Al cambiar una entrega, lo que ya grabó se queda hasta que lo vuelva a grabar.
  const antes = useMemo(() => new Map((d.entrega?.clips || []).map((c) => [c.turno, c.seg])), [d.entrega?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const [clips, setClips] = useState<Record<number, Grabado>>({})
  const [rehacer, setRehacer] = useState<number | null>(null)
  const [texto, setTexto] = useState(d.entrega?.texto || '')
  const [ayuda, setAyuda] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const fin = useRef<HTMLDivElement>(null)

  const hecho = (t: number) => t !== rehacer && (!!clips[t] || antes.has(t))
  const actual = pasos.findIndex((p) => !hecho(p.turno))
  const todo = actual === -1
  const palabras = texto.trim() ? texto.trim().split(/\s+/).length : 0

  // Al llegar un turno nuevo, la otra persona habla sola.
  const turno = actual >= 0 ? pasos[actual] : null
  useEffect(() => {
    fin.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    if (turno?.nl) void decirNl(turno.nl, 1, vozDe(r))
  }, [turno?.turno]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => parar(), [])

  async function enviar() {
    setEnviando(true)
    parar()
    try {
      const quedan = pasos.map((p) => p.turno).filter((t) => !clips[t] && antes.has(t))
      await entregarReto(orgId, d.semana_id, { nivel, texto, clips, quedan }, token)
      vibrar(true)
      await qc.invalidateQueries({ queryKey: CLAVE_RETO })
      toast.success('¡Reto entregado!')
      onListo()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido entregar')
    } finally {
      setEnviando(false)
    }
  }

  async function dejarlo() {
    if (Object.keys(clips).length && !(await confirmar('¿Dejarlo ahora? Lo que has grabado no se guarda.', { boton: 'Dejarlo' }))) return
    onListo()
  }

  const guardar = (t: number) => (g: Grabado) => {
    setClips((c) => ({ ...c, [t]: g }))
    setRehacer(null)
    setAyuda(false)
  }

  return (
    <div className="mt-5">
      <button type="button" onClick={dejarlo} className="text-[14.5px] font-medium text-[#3D4560] underline underline-offset-2">Volver a las instrucciones</button>

      {r.tipo === 'escrito' ? (
        <div className="mt-5">
          <label htmlFor="reto-texto" className="text-[16px] font-semibold text-[#0B1020]">1. Escribe tu mensaje</label>
          <Puntos r={r} nivel={nivel} />
          <textarea
            id="reto-texto" lang="nl" value={texto} onChange={(e) => setTexto(e.target.value)} rows={7} placeholder="Escribe aquí en neerlandés…"
            className="mt-3 w-full rounded-2xl border border-[#D9DFEA] px-4 py-3 text-[16.5px] leading-relaxed text-[#0B1020] outline-none focus:border-[#0b2da0] focus:ring-[3px] focus:ring-[#0b2da0]/15"
          />
          <p className="mt-1 text-[13.5px] text-[#3D4560]">{palabras} {palabras === 1 ? 'palabra' : 'palabras'} · objetivo: {r.duracion[nivel]}</p>
          <p className="mt-6 text-[16px] font-semibold text-[#0B1020]">2. Léelo en voz alta</p>
        </div>
      ) : null}

      {r.tipo === 'conversacion' ? (
        <div className="mt-5 space-y-4">
          {pasos.map((p, i) =>
            i <= (todo ? pasos.length : actual) ? (
              <React.Fragment key={p.turno}>
                <FraseOtra nl={p.nl} es={p.es} quien={r.quien} voz={vozDe(r)} />
                {hecho(p.turno) ? (
                  <Mia t={p.turno} clip={clips[p.turno]} antes={antes.get(p.turno)} entregaId={d.entrega?.id} token={token} onRehacer={() => setRehacer(p.turno)} />
                ) : null}
              </React.Fragment>
            ) : null
          )}
          {turno ? (
            <div className="rounded-2xl border border-[#DCE4F8] bg-[#F7F9FE] px-4 py-5 text-center">
              <p className="text-[13.5px] font-medium text-[#3D4560]">Te toca · {actual + 1} de {pasos.length}</p>
              <p className="mt-1 text-[18px] font-semibold leading-snug text-[#0B1020]">{turno.pide}</p>
              <div className="mt-5"><BotonMicro key={turno.turno} onGrabado={guardar(turno.turno)} tope={60} /></div>
              {ayuda ? (
                <button type="button" onClick={() => decirNl(turno.ejemplo)} className="mt-4 inline-flex items-start gap-2 text-left text-[16px] text-[#0B1020]">
                  <SpeakerHigh size={20} weight="fill" className="mt-0.5 shrink-0 text-[#0b2da0]" /> <span lang="nl">{turno.ejemplo}</span>
                </button>
              ) : (
                <button type="button" onClick={() => setAyuda(true)} className="mt-4 text-[14.5px] font-medium text-[#0b2da0] underline underline-offset-2">No sé qué decir, dame un ejemplo</button>
              )}
            </div>
          ) : null}
        </div>
      ) : hecho(0) ? (
        <div className="mt-5"><Mia t={0} clip={clips[0]} antes={antes.get(0)} entregaId={d.entrega?.id} token={token} onRehacer={() => setRehacer(0)} /></div>
      ) : (
        <div className="mt-5 rounded-2xl border border-[#DCE4F8] bg-[#F7F9FE] px-4 py-5">
          {r.tipo === 'solo' ? (
            <>
              <p className="text-center text-[18px] font-semibold text-[#0B1020]">Cuéntalo de un tirón</p>
              <p className="text-center text-[14.5px] text-[#3D4560]">{r.duracion[nivel]}. Si te equivocas, sigue: no pasa nada.</p>
              <Puntos r={r} nivel={nivel} />
            </>
          ) : null}
          <div className={r.tipo === 'solo' ? 'mt-5' : ''}><BotonMicro onGrabado={guardar(0)} /></div>
        </div>
      )}

      {r.tipo !== 'conversacion' ? <details className="mt-5"><summary className="cursor-pointer text-[15px] font-semibold text-[#0b2da0]">Frases que te ayudan</summary><div className="mt-3"><Frases r={r} /></div></details> : null}

      {todo ? (
        <div className="mt-7">
          <button type="button" onClick={enviar} disabled={enviando || (r.tipo === 'escrito' && !texto.trim())} className={`${BOTON} w-full`}>
            <PaperPlaneTilt size={20} weight="fill" /> {enviando ? 'Enviando…' : d.entrega ? 'Guardar los cambios' : 'Enviar a mi profe'}
          </button>
          <p className="mt-2 text-center text-[14px] text-[#3D4560]">Escúchate antes: puedes repetir lo que quieras.</p>
        </div>
      ) : null}
      <div ref={fin} className="h-6" />
    </div>
  )
}

function Puntos({ r, nivel }: { r: DatosReto; nivel: NivelReto }) {
  return (
    <ul className="mt-3 space-y-1.5">
      {loQueDices(r, nivel).map((x) => (
        <li key={x} className="flex items-start gap-2 text-[15.5px] leading-snug text-[#0B1020]"><Check size={17} weight="bold" className="mt-0.5 shrink-0 text-[#0b2da0]" /> {x}</li>
      ))}
    </ul>
  )
}

function Mia({ t, clip, antes, entregaId, token, onRehacer }: { t: number; clip?: Grabado; antes?: number; entregaId?: number; token: string; onRehacer: () => void }) {
  return (
    <div className="flex items-center justify-end gap-3">
      <button type="button" onClick={onRehacer} className="inline-flex items-center gap-1 text-[14px] font-medium text-[#3D4560] hover:text-[#0b2da0]"><ArrowCounterClockwise size={16} /> Repetir</button>
      <div className="rounded-2xl rounded-br-md bg-[#0b2da0] px-3.5 py-2.5">
        {clip ? <NotaVoz claro fuente={{ blob: clip.blob }} seg={clip.seg} etiqueta="tu respuesta" /> : entregaId ? <NotaVoz claro fuente={{ entrega: entregaId, donde: 'clip', n: t, token }} seg={antes || 0} etiqueta="tu respuesta" /> : null}
      </div>
    </div>
  )
}

// ── 3. El chat con su profe ─────────────────────────────────────────────────

function Entregado({ d, entrega: e, onCambiar, mejora }: { d: DetalleReto; entrega: EntregaReto; onCambiar: () => void; mejora: string }) {
  const { token } = useSesionReto()
  const qc = useQueryClient()
  const corregida = e.estado === 'corregida'
  const profe = e.corregida_por.split(' ')[0] || 'Tu profe'
  const nuevos = e.chat.filter((m) => m.lado === 'equipo').length

  // Al ver lo del profe se apaga el aviso.
  useEffect(() => {
    if (!nuevos) return
    vistaReto(e.id, token)
      .then(() => qc.invalidateQueries({ queryKey: [...CLAVE_RETO, 'mio'] }))
      .then(() => qc.invalidateQueries({ queryKey: ['community', 'notifications'] }))
      .catch(() => {})
  }, [nuevos, e.id, token, qc])

  async function escribir(x: { texto?: string; audio?: Grabado }) {
    await escribirReto(e.id, x, token)
    await qc.invalidateQueries({ queryKey: [...CLAVE_RETO, 'detalle'] })
  }

  return (
    <div className="mt-5">
      {corregida ? (
        <details className="rounded-2xl border border-[#E4E8F2] bg-white px-4 py-3">
          <summary className="cursor-pointer text-[15px] font-semibold text-[#0B1020]">Lo que grabaste</summary>
          <div className="mt-4"><LoEntregado reto={d.reto} entrega={e} token={token} mio /></div>
        </details>
      ) : (
        <LoEntregado reto={d.reto} entrega={e} token={token} mio />
      )}

      {!corregida ? (
        <div className="mt-6 rounded-2xl bg-[#F0FAF3] px-4 py-4">
          <p className="flex items-center gap-2 text-[16px] font-semibold text-[#0B1020]"><Check size={20} weight="bold" className="text-[#16A34A]" /> Entregado</p>
          <p className="mt-1 text-[15px] leading-relaxed text-[#0B1020]">Tu profe te contesta aquí mismo en 2 días laborables. Te avisamos en cuanto lo haga.</p>
          <button type="button" onClick={onCambiar} className="mt-2 text-[14.5px] font-semibold text-[#0b2da0] underline underline-offset-2">Cambiar algo</button>
        </div>
      ) : null}

      <div className="mt-6 space-y-5">
        {e.chat.map((m) => (
          <React.Fragment key={m.id}>
            <Mensaje m={m} entregaId={e.id} token={token} mio={m.lado === 'alumno'} />
            {m.tipo === 'correccion' ? (
              <>
                {e.palabras.length ? <Repetir e={e} token={token} profe={profe} /> : null}
                <Nota e={e} d={d} mejora={mejora} />
              </>
            ) : null}
          </React.Fragment>
        ))}
      </div>

      <div className="mt-6">
        <CajaChat placeholder={corregida ? `Contesta a ${profe}…` : 'Escribe algo a tu profe…'} onEnviar={escribir} />
      </div>
    </div>
  )
}

function Repetir({ e, token, profe }: { e: EntregaReto; token: string; profe: string }) {
  const qc = useQueryClient()
  const hechas = e.palabras.filter((p) => p.hecha).length
  return (
    <div className="rounded-2xl border border-[#E4E8F2] bg-white px-4 py-4">
      <p className="text-[16px] font-semibold text-[#0B1020]" style={TITULO}>{e.palabras.length === 1 ? 'Repite esta palabra' : 'Repite estas palabras'}</p>
      <p className="text-[14.5px] text-[#3D4560]">{hechas === e.palabras.length ? '¡Hechas! Repítelas cuando quieras.' : `Escucha a ${profe}, grábate y compárate. Tu grabación no se envía.`}</p>
      <div className="mt-3 divide-y divide-[#EDF0F6]">
        {e.palabras.map((p, i) => (
          <RepetirPalabra
            key={`${p.nl}-${i}`} nl={p.nl} hecha={p.hecha} voz={p.tiene_audio ? { entrega: e.id, donde: 'palabra', n: i, token } : null}
            onHecha={() => palabraHecha(e.id, i, token).then(() => qc.invalidateQueries({ queryKey: [...CLAVE_RETO, 'detalle'] })).catch(() => {})}
          />
        ))}
      </div>
    </div>
  )
}

function Nota({ e, d, mejora }: { e: EntregaReto; d: DetalleReto; mejora: string }) {
  if (e.puntos.total == null) return null
  return (
    <div className="rounded-2xl border border-[#E4E8F2] bg-white px-4 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[16px] font-semibold text-[#0B1020]" style={TITULO}>{d.niveles[e.puntos.nivel ?? 0]}</p>
        <p className="text-[15px] font-semibold tabular-nums text-[#0B1020]">{e.puntos.total} de 12</p>
      </div>
      {mejora ? <p className="mt-0.5 text-[15px] font-medium text-[#15803D]">{mejora}</p> : null}
      <ul className="mt-3 space-y-3">
        {d.criterios.map((c) => {
          const v = e.puntos[c.id] ?? 0
          return (
            <li key={c.id}>
              <div className="flex items-center gap-3">
                <span className="w-[112px] shrink-0 text-[14.5px] font-medium text-[#0B1020]">{c.nombre}</span>
                <span className="grid flex-1 grid-cols-3 gap-1" aria-label={`${v} de 3`}>
                  {[1, 2, 3].map((k) => <span key={k} className={`h-2 rounded-full ${v >= k ? 'bg-[#0b2da0]' : 'bg-[#E3E8F2]'}`} />)}
                </span>
              </div>
              <p className="mt-0.5 text-[13.5px] text-[#3D4560]">{c.niveles[v]}</p>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

