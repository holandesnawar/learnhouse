'use client'

/**
 * «Mis palabras» (20/12/2026). Lo pidió una alumna: en las flashcards, «No la
 * domino» solo mandaba la palabra al final del montón y se perdía al cerrar
 * la lección. Ahora se guarda y vuelve otro día: mañana, a los 3, 7 y 14 días.
 * Acertada en las cuatro, está aprendida. Un fallo la devuelve a mañana.
 *
 * Arriba, el repaso de hoy en tarjetas (con su audio); debajo, la lista
 * entera por lección. El emoji y el ejemplo salen de courseData por el id.
 */
import { useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Check, SpeakerHigh, X } from '@phosphor-icons/react'
import { LESSONS, MODULES } from '@/lib/exercises-app/courseData'
import type { VocabularyItem } from '@/lib/exercises-app/types'
import { cambiarPalabras, usePalabras, type MiPalabra } from '@services/student/palabras'
import { decirNl } from '@components/Objects/Grabar/DiloTu'
import { cuandoVuelve, pasosHechos } from '@/lib/nawar/misPalabras'
import { confirmar } from '@/lib/nawar/confirmar'
import NoCargo from '@components/Objects/NoCargo'
import { RUTA_FORMACION } from '@/lib/nawar/cursos'

interface Ficha {
  item?: VocabularyItem
  leccion?: string
}

function useFichas(): Map<string, Ficha> {
  return useMemo(() => {
    const mapa = new Map<string, Ficha>()
    const ordenModulo = new Map(MODULES.map((m) => [m.id, m.order]))
    for (const l of LESSONS) {
      const n = ordenModulo.get(l.moduleId)
      const nombre = `${n ? `Módulo ${n} · ` : ''}${l.title}`
      for (const b of l.blocks) {
        if (b.type !== 'vocabulary') continue
        for (const it of b.items) mapa.set(it.id, { item: it, leccion: nombre })
      }
    }
    return mapa
  }, [])
}

function TarjetaRepaso({
  palabras,
  fichas,
  practica,
  onResultado,
  onFin,
}: {
  palabras: MiPalabra[]
  fichas: Map<string, Ficha>
  practica: boolean
  onResultado: (id: string, ok: boolean) => void
  onFin: (bien: number, mal: number) => void
}) {
  const [i, setI] = useState(0)
  const [girada, setGirada] = useState(false)
  const [bien, setBien] = useState(0)
  const [mal, setMal] = useState(0)
  const p = palabras[i]
  const f = fichas.get(p.id)
  const nl = p.nl || f?.item?.dutch || ''

  function responder(ok: boolean) {
    if (!practica) onResultado(p.id, ok)
    const b = bien + (ok ? 1 : 0)
    const m = mal + (ok ? 0 : 1)
    setBien(b)
    setMal(m)
    if (i + 1 >= palabras.length) {
      onFin(b, m)
      return
    }
    setGirada(false)
    setI(i + 1)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-[13px] text-[#5A6480]">
        <span>
          {i + 1} de {palabras.length}
          {practica ? ' · práctica, no cuenta' : ''}
        </span>
        <span className="h-1.5 w-40 overflow-hidden rounded-full bg-[#E8ECF5]">
          <span className="block h-full rounded-full bg-[#0b2da0]" style={{ width: `${(i / palabras.length) * 100}%` }} />
        </span>
      </div>
      <button
        type="button"
        onClick={() => setGirada((g) => !g)}
        className="flex min-h-[220px] w-full flex-col items-center justify-center gap-3 rounded-2xl border border-[#E4E8F2] bg-white px-6 py-8 text-center"
      >
        {f?.item?.emoji && <span className="text-[40px] leading-none">{f.item.emoji}</span>}
        <span className="font-[Poppins] text-[26px] font-semibold text-[#0B1020]">{nl}</span>
        {girada ? (
          <>
            <span className="text-[18px] text-[#0b2da0]">{p.es || f?.item?.spanish}</span>
            {f?.item?.exampleNl && (
              <span className="mt-1 max-w-md text-[14px] leading-relaxed text-[#5A6480]">
                {f.item.exampleNl}
                <br />
                <span className="text-[#8A93A3]">{f.item.exampleEs}</span>
              </span>
            )}
          </>
        ) : (
          <span className="text-[13px] text-[#8A93A3]">¿Qué significa? Toca para darle la vuelta</span>
        )}
      </button>
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => decirNl(nl)}
          className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#0b2da0]"
        >
          <SpeakerHigh size={20} weight="fill" /> Escuchar
        </button>
      </div>
      <div className="grid min-h-[52px] grid-cols-2 gap-3">
        {girada ? (
          <>
            <button
              type="button"
              onClick={() => responder(false)}
              className="rounded-xl border border-[#E4E8F2] bg-white py-3.5 text-[15px] font-semibold text-[#B4413C]"
            >
              Aún no
            </button>
            <button
              type="button"
              onClick={() => responder(true)}
              className="rounded-xl bg-[#0b2da0] py-3.5 text-[15px] font-semibold text-white"
            >
              La sé
            </button>
          </>
        ) : (
          <p className="col-span-2 self-center text-center text-[13px] text-[#8A93A3]">Primero intenta recordarla, luego gira la tarjeta</p>
        )}
      </div>
    </div>
  )
}

export default function MisPalabras() {
  const { palabras, token, cargando, fallo, mutate } = usePalabras()
  const fichas = useFichas()
  const [modo, setModo] = useState<'' | 'hoy' | 'practica'>('')
  const [fin, setFin] = useState<{ bien: number; mal: number; practica: boolean } | null>(null)
  const [quitando, setQuitando] = useState<string>('')
  // Lo contestado que no se ha podido guardar (sin cobertura): se reintenta.
  const pendientes = useRef<{ id: string; ok: boolean }[]>([])
  const [sinGuardar, setSinGuardar] = useState(0)

  async function guardar(lote: { id: string; ok: boolean }[]) {
    if (!lote.length) return
    const r = token ? await cambiarPalabras(token, { resultados: lote }) : null
    if (!r) pendientes.current.push(...lote)
    setSinGuardar(pendientes.current.length)
  }
  const guardarResultado = (id: string, ok: boolean) => void guardar([{ id, ok }])

  const hoy = palabras?.hoy || ''
  const items = palabras?.items || []
  const deHoy = items.filter((p) => !p.proxima || p.proxima <= hoy)
  const [listaRepaso, setListaRepaso] = useState<MiPalabra[]>([])

  const porLeccion = useMemo(() => {
    const g = new Map<string, MiPalabra[]>()
    for (const p of items) {
      const nombre = fichas.get(p.id)?.leccion || 'Otras'
      g.set(nombre, [...(g.get(nombre) || []), p])
    }
    return [...g.entries()]
  }, [items, fichas])

  async function quitar(p: MiPalabra) {
    if (!token) return
    const ok = await confirmar(`¿Quitar «${p.nl}» de tus palabras? Ya no te volverá a salir en el repaso.`, { boton: 'Quitar', peligro: true })
    if (!ok) return
    setQuitando(p.id)
    if (!(await cambiarPalabras(token, { quitar: [p.id] }))) toast.error('No se ha podido quitar. Inténtalo otra vez.')
    setQuitando('')
  }

  function empezar(m: 'hoy' | 'practica') {
    setFin(null)
    setListaRepaso(m === 'hoy' ? deHoy : [...items].sort(() => 0.5 - Math.random()).slice(0, 20))
    setModo(m)
  }

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-8 sm:px-6">
      <h1 className="font-[Poppins] text-2xl font-semibold text-[#0B1020] sm:text-3xl">Mis palabras</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-[#5A6480]">
        Las que marcaste «No la domino» en las flashcards. Vuelven mañana, a los 3, a los 7 y a los 14 días, hasta que se quedan.
      </p>

      {sinGuardar > 0 && (
        <NoCargo
          texto={sinGuardar === 1 ? 'No se ha podido guardar 1 palabra del repaso' : `No se han podido guardar ${sinGuardar} palabras del repaso`}
          onReintentar={() => guardar(pendientes.current.splice(0))}
          className="mt-6 rounded-2xl border border-[#F0DFBF] bg-[#FFFBF2] py-3"
        />
      )}

      {fallo ? (
        <NoCargo texto="No se han podido cargar tus palabras" onReintentar={() => mutate()} className="py-16" />
      ) : cargando && !palabras ? (
        <div data-cargando className="mt-8 h-40 animate-pulse rounded-2xl bg-[#F0F2F7]" />
      ) : modo && token && listaRepaso.length > 0 ? (
        <div className="mt-8">
          <button
            type="button"
            onClick={() => setModo('')}
            className="mb-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#5A6480]"
          >
            <ArrowLeft size={16} /> Volver
          </button>
          <TarjetaRepaso
            palabras={listaRepaso}
            fichas={fichas}
            onResultado={guardarResultado}
            practica={modo === 'practica'}
            onFin={(bien, mal) => {
              setFin({ bien, mal, practica: modo === 'practica' })
              setModo('')
            }}
          />
        </div>
      ) : (
        <>
          {fin && (
            <div className="mt-6 rounded-2xl border border-[#CFE8D7] bg-[#F3FBF5] px-5 py-4 text-[15px] text-[#0B1020]">
              <span className="font-semibold">Repaso hecho.</span> {fin.bien} {fin.bien === 1 ? 'la sabías' : 'las sabías'}
              {fin.mal ? ` y ${fin.mal} ${fin.mal === 1 ? 'vuelve' : 'vuelven'} mañana` : ''}.
              {fin.practica ? ' (Era práctica: no cambia cuándo vuelven.)' : ''}
            </div>
          )}

          <div className="mt-6 grid grid-cols-3 divide-x divide-[#E6E8EE] rounded-2xl border border-[#E4E8F2] bg-white">
            {[
              ['Para hoy', palabras?.tocan_hoy ?? 0],
              ['Mañana', palabras?.manana ?? 0],
              ['Aprendidas', palabras?.aprendidas ?? 0],
            ].map(([t, n]) => (
              <div key={t as string} className="px-4 py-4 text-center">
                <div className="text-[26px] font-semibold tabular-nums text-[#0B1020]">{n}</div>
                <div className="text-[13px] text-[#5A6480]">{t}</div>
              </div>
            ))}
          </div>

          {items.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-[#D6DCE8] px-6 py-10 text-center">
              <p className="text-[16px] font-semibold text-[#0B1020]">Aún no tienes palabras guardadas</p>
              <p className="mx-auto mt-2 max-w-sm text-[14px] leading-relaxed text-[#5A6480]">
                En las flashcards de cada lección, cuando una palabra te cueste, pulsa «No la domino» y aparecerá aquí.
              </p>
            </div>
          ) : deHoy.length > 0 ? (
            <button
              type="button"
              onClick={() => empezar('hoy')}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b2da0] py-4 text-[16px] font-semibold text-white"
            >
              Repasar las {deHoy.length} de hoy <ArrowRight size={18} weight="bold" />
            </button>
          ) : (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E4E8F2] bg-white px-5 py-4">
              <span className="flex items-center gap-2 text-[15px] text-[#0B1020]">
                <Check size={20} weight="bold" className="text-[#16A34A]" />
                Hoy no te toca ninguna.
              </span>
              <button type="button" onClick={() => empezar('practica')} className="text-[14px] font-semibold text-[#0b2da0]">
                Practicarlas igual
              </button>
            </div>
          )}

          {porLeccion.map(([nombre, lista]) => (
            <section key={nombre} className="mt-8">
              <h2 className="mb-2 text-[13px] font-semibold text-[#5A6480]">{nombre}</h2>
              <ul className="divide-y divide-[#EEF0F5] rounded-2xl border border-[#E4E8F2] bg-white">
                {lista.map((p) => {
                  const f = fichas.get(p.id)
                  const vuelve = cuandoVuelve(p.proxima, hoy)
                  const hechos = pasosHechos(p.nivel, palabras?.intervalos?.length || 4)
                  return (
                    <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="w-8 shrink-0 text-center text-[22px]">{f?.item?.emoji || ''}</span>
                      <button
                        type="button"
                        onClick={() => decirNl(p.nl)}
                        className="min-w-0 flex-1 text-left"
                        title="Escuchar"
                      >
                        <span className="block truncate text-[15.5px] font-semibold text-[#0B1020]">{p.nl}</span>
                        <span className="block truncate text-[14px] text-[#5A6480]">{p.es}</span>
                      </button>
                      <span className="hidden shrink-0 gap-1 sm:flex" aria-label={`${hechos} de 4 repasos`}>
                        {Array.from({ length: palabras?.intervalos?.length || 4 }).map((_, k) => (
                          <span key={k} className={`h-1.5 w-3 rounded-full ${k < hechos ? 'bg-[#16A34A]' : 'bg-[#E3E7EF]'}`} />
                        ))}
                      </span>
                      <span className={`w-20 shrink-0 text-right text-[13px] ${vuelve === 'Hoy' ? 'font-semibold text-[#0b2da0]' : 'text-[#8A93A3]'}`}>
                        {vuelve}
                      </span>
                      <button
                        type="button"
                        onClick={() => quitar(p)}
                        disabled={quitando === p.id}
                        aria-label="Quitar"
                        className="shrink-0 text-[#B5BDD0] hover:text-[#B4413C]"
                      >
                        <X size={16} weight="bold" />
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}

          <p className="mt-8 text-center text-[13px] text-[#8A93A3]">
            Para añadir más, en las <Link href={RUTA_FORMACION} className="underline">flashcards de cada lección</Link> pulsa «No la domino».
          </p>
        </>
      )}
    </div>
  )
}
