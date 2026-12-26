'use client'
/**
 * Los ejercicios de un día: uno por pantalla, se contesta con un toque y
 * siempre sale por qué. Los fallados vuelven UNA vez al final.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { Check, X } from '@phosphor-icons/react'
import { barajar } from '@/lib/exercises-app/barajar'
import { vibrar } from '@/lib/nawar/app'
import { Altavoz, BOTON, POPPINS, decir, preparar, type Ejercicio } from './comun'

const QUE = { oido: 'Escucha: ¿qué significa?', hueco: 'Completa la frase', responde: '¿Qué contestas?', ordenar: 'Ordena la frase' } as const

export default function Ejercicios({ lista, onAvance, onFin }: { lista: Ejercicio[]; onAvance?: (hecho: number, total: number) => void; onFin: () => void }) {
  const [cola, setCola] = useState<{ e: Ejercicio; repite: boolean }[]>(() => lista.map((e) => ({ e, repite: false })))
  const [i, setI] = useState(0)
  const actual = cola[i]

  useEffect(() => {
    onAvance?.(i, cola.length)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, cola.length])
  useEffect(() => {
    // El de ahora y el siguiente, bajados antes de que hagan falta.
    for (const x of cola.slice(i, i + 2)) void preparar(x.e.tipo === 'responde' && x.e.oyes ? x.e.oyes : x.e.nl, x.e.tipo === 'responde' && x.e.oyes ? 'a' : '')
  }, [i, cola])

  if (!actual) return null
  return (
    <Uno
      key={i}
      e={actual.e}
      repite={actual.repite}
      onSeguir={(bien) => {
        const mas = !bien && !actual.repite ? [...cola, { e: actual.e, repite: true }] : cola
        if (mas !== cola) setCola(mas)
        if (i + 1 >= mas.length) onFin()
        else setI(i + 1)
      }}
    />
  )
}

function Uno({ e, repite, onSeguir }: { e: Ejercicio; repite: boolean; onSeguir: (bien: boolean) => void }) {
  const opciones = useMemo(() => barajar(e.opciones || []), [e])
  const fichas = useMemo(() => {
    const a = barajar(e.fichas || [])
    return a.join(' ') === (e.fichas || []).join(' ') ? [...a].reverse() : a
  }, [e])
  const [elegida, setElegida] = useState<string | null>(null)
  const [puestas, setPuestas] = useState<number[]>([])
  const [hecho, setHecho] = useState(false)
  const buena = e.tipo === 'ordenar' ? (e.fichas || []).join(' ') : (e.opciones || [])[0]
  const mia = e.tipo === 'ordenar' ? puestas.map((k) => fichas[k]).join(' ') : elegida
  const bien = mia === buena

  useEffect(() => {
    if (e.tipo === 'oido') void decir(e.nl)
    if (e.tipo === 'responde' && e.oyes) void decir(e.oyes, 1, 'a')
  }, [e])

  function contestar(op: string) {
    if (hecho) return
    setElegida(op)
    setHecho(true)
    vibrar(op !== buena)
    if (e.tipo !== 'oido') void decir(e.nl)
  }
  function ficha(k: number) {
    if (hecho) return
    const x = [...puestas, k]
    setPuestas(x)
    if (x.length === fichas.length) {
      setHecho(true)
      vibrar(x.map((j) => fichas[j]).join(' ') !== buena)
      void decir(e.nl)
    }
  }

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex-1">
        <p className="text-[14.5px] font-medium text-[#3D4560]">
          {repite ? 'Otra vez esta. ' : ''}
          {QUE[e.tipo]}
        </p>

        {e.tipo === 'oido' ? (
          <div className="mt-5 flex items-center gap-2">
            <Altavoz texto={e.nl} tam={44} className="-ml-2" />
            <p className="text-[20px] font-semibold text-[#0B1020]" style={POPPINS}>
              {hecho ? e.nl : 'Toca para oírla otra vez'}
            </p>
          </div>
        ) : e.tipo === 'hueco' ? (
          <div className="mt-4">
            <p className="text-[24px] font-semibold leading-snug text-[#0B1020]" style={POPPINS}>
              {(e.frase || '').split('___').map((t, j) => (
                <React.Fragment key={j}>
                  {j ? <span className={`mx-0.5 inline-block min-w-[74px] border-b-2 px-1 text-center ${hecho ? 'border-[#16A34A] text-[#15803D]' : 'border-[#0b2da0]'}`}>{hecho ? buena : '\u00a0'}</span> : null}
                  {t}
                </React.Fragment>
              ))}
            </p>
            <p className="mt-2 text-[16px] text-[#3D4560]">{e.es}</p>
          </div>
        ) : e.tipo === 'responde' ? (
          e.oyes ? (
            <div className="mt-4 flex items-start gap-1.5">
              <Altavoz texto={e.oyes} voz="a" className="-ml-2 mt-0.5" />
              <div className="rounded-2xl rounded-tl-md bg-[#F3F5F9] px-4 py-3">
                <p className="text-[19px] font-semibold leading-snug text-[#0B1020]">{e.oyes}</p>
                {hecho ? <p className="mt-0.5 text-[15px] text-[#3D4560]">{e.oyes_es}</p> : null}
              </div>
            </div>
          ) : (
            <p className="mt-3 text-[21px] font-semibold leading-snug text-[#0B1020]" style={POPPINS}>
              {e.pasa}
            </p>
          )
        ) : (
          <div className="mt-3">
            <p className="text-[21px] font-semibold leading-snug text-[#0B1020]" style={POPPINS}>
              {e.es}
            </p>
            <div className={`mt-5 flex min-h-[58px] flex-wrap content-start gap-2 border-b-2 pb-3 ${hecho ? (bien ? 'border-[#16A34A]' : 'border-[#DC2626]') : 'border-[#D9DFEA]'}`}>
              {puestas.map((k, pos) => (
                <button key={k} type="button" disabled={hecho} onClick={() => setPuestas((x) => x.filter((_, j) => j !== pos))} className="rounded-xl bg-[#0b2da0] px-3.5 py-2 text-[16.5px] font-medium text-white">
                  {fichas[k]}
                </button>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {fichas.map((f, k) =>
                puestas.includes(k) ? null : (
                  <button key={k} type="button" onClick={() => ficha(k)} className="rounded-xl border border-[#D9DFEA] bg-white px-3.5 py-2 text-[16.5px] font-medium text-[#0B1020]">
                    {f}
                  </button>
                )
              )}
            </div>
          </div>
        )}

        {opciones.length ? (
          <div className="mt-6 space-y-2.5">
            {opciones.map((o) => {
              const esBuena = o === buena
              const estilo = !hecho ? 'border-[#D9DFEA] hover:border-[#8FA6E8]' : esBuena ? 'border-[#16A34A] text-[#14532D]' : elegida === o ? 'border-[#DC2626] text-[#7F1D1D]' : 'border-[#EDF0F6] text-[#8A93A8]'
              return (
                <button key={o} type="button" disabled={hecho} onClick={() => contestar(o)} className={`flex w-full items-center gap-3 rounded-2xl border bg-white px-4 py-3.5 text-left text-[16.5px] font-medium text-[#0B1020] transition-colors ${estilo}`}>
                  <span className="flex-1">{o}</span>
                  {hecho && esBuena ? <Check size={20} weight="bold" className="text-[#16A34A]" /> : null}
                  {hecho && !esBuena && elegida === o ? <X size={20} weight="bold" className="text-[#DC2626]" /> : null}
                </button>
              )
            })}
          </div>
        ) : null}
      </div>

      <div className="sticky bottom-0 -mx-1 bg-white px-1 pb-1 pt-4">
        {hecho ? (
          <>
            <div className="mb-3 flex items-start gap-2">
              <Altavoz texto={e.nl} tam={22} className="-ml-1.5 -mt-1" />
              <p className="text-[15.5px] leading-relaxed text-[#0B1020]">
                <b className={bien ? 'text-[#15803D]' : 'text-[#B91C1C]'}>{bien ? '¡Bien! ' : e.tipo === 'ordenar' ? `Se dice «${e.nl}» ` : 'Casi. '}</b>
                {e.porque}
              </p>
            </div>
            <button type="button" onClick={() => onSeguir(bien)} className={BOTON}>
              Seguir
            </button>
          </>
        ) : null}
      </div>
    </div>
  )
}
