'use client'

/** Una palabra de la corrección para repetir (23/12/2026): se oye al profe (o
 *  la voz de la escuela si no la grabó), el alumno se graba y oye los dos
 *  seguidos. Su grabación no sale del móvil. */
import { useEffect, useRef, useState } from 'react'
import { Check, Microphone, Repeat, SpeakerHigh, Stop } from '@phosphor-icons/react'
import { decirNl, sonar } from '@components/Objects/Grabar/DiloTu'
import { useGrabadora, useVoz, type FuenteVoz } from './Audio'

const ICONO = 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#D9DFEA] bg-white text-[#0b2da0] active:bg-[#F3F5FA]'

export default function RepetirPalabra({ nl, hecha, voz, onHecha }: { nl: string; hecha: boolean; voz: FuenteVoz | null; onHecha: () => void }) {
  const pedir = useVoz(voz || { entrega: 0, donde: 'palabra', n: 0, token: '' })
  const [mia, setMia] = useState('')
  const vivo = useRef(true)
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
    }
  }, [])
  useEffect(() => () => {
    if (mia) URL.revokeObjectURL(mia)
  }, [mia])

  async function delProfe(): Promise<boolean> {
    if (!voz) return decirNl(nl)
    try {
      return await sonar(await pedir())
    } catch {
      return decirNl(nl)
    }
  }
  async function losDos(url: string) {
    if (!(await sonar(url)) || !vivo.current) return
    await new Promise((ok) => setTimeout(ok, 300))
    if (vivo.current) await delProfe()
  }
  const { grabando, empezar, terminar } = useGrabadora((g) => {
    const url = URL.createObjectURL(g.blob)
    setMia(url)
    if (!hecha) onHecha()
    void losDos(url)
  }, 10)

  return (
    <div className="flex items-center gap-2.5 py-3">
      <button type="button" onClick={delProfe} className="flex min-w-0 flex-1 items-center gap-3 text-left" aria-label={`Escuchar ${nl}`}>
        <SpeakerHigh size={22} weight="fill" className="shrink-0 text-[#0b2da0]" />
        <span lang="nl" className="min-w-0 text-[18px] font-semibold leading-snug text-[#0B1020]">{nl}</span>
        {hecha ? <Check size={18} weight="bold" className="shrink-0 text-[#16A34A]" /> : null}
      </button>
      {mia && !grabando ? <button type="button" onClick={() => losDos(mia)} className={ICONO} aria-label="Escuchar tu grabación y la del profe" title="Tú y después tu profe"><Repeat size={20} /></button> : null}
      <button type="button" onClick={grabando ? terminar : empezar} className={grabando ? 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#DC2626] text-white' : ICONO} aria-label={grabando ? 'Parar' : `Grabarte diciendo ${nl}`}>
        {grabando ? <Stop size={18} weight="fill" /> : <Microphone size={20} weight="fill" />}
      </button>
    </div>
  )
}
