'use client'

/**
 * El chat de un reto (23/12/2026): lo que grabó el alumno, la corrección del
 * profe y lo que se digan después. La misma pieza en los dos lados: `lado`
 * dice quién mira (lo suyo sale a la derecha).
 */
import React, { useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { ArrowUp, Microphone, SpeakerHigh, Stop, Translate, X } from '@phosphor-icons/react'
import { decirNl } from '@components/Objects/Grabar/DiloTu'
import { mmss, pasosDe, type DatosReto } from '@/lib/nawar/reto'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import { mediaSrc } from '@services/messages/direct'
import type { EntregaReto, Grabado, MensajeReto } from '@services/opdracht/opdracht'
import { NotaVoz, useGrabadora } from './Audio'

/** La voz de la otra persona: la de chico si el reto habla con un hombre. */
export const vozDe = (r: Pick<DatosReto, 'quien'>) => (/^(Tu amigo|El )/.test(r.quien || '') ? '5zhopMftSdRGaPYVcwKK' : 'yO6w2xlECAQRFP6pX7Hw')

export function Cara({ src, nombre, lado = 36 }: { src?: string; nombre: string; lado?: number }) {
  const [fallo, setFallo] = useState(false)
  const url = src && !fallo ? mediaSrc(src) : ''
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" onError={() => setFallo(true)} className="shrink-0 rounded-full object-cover" style={{ width: lado, height: lado }} />
  ) : (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-[#E4EAF8] text-[13px] font-semibold text-[#0b2da0]" style={{ width: lado, height: lado }} aria-hidden>
      {(nombre || '?').slice(0, 1).toUpperCase()}
    </span>
  )
}

/** Lo que dice la otra persona: se oye, se lee y se traduce si hace falta. */
export function FraseOtra({ nl, es, quien, voz }: { nl: string; es: string; quien: string; voz: string }) {
  const [ver, setVer] = useState(false)
  return (
    <div className="max-w-[88%]">
      <p className="mb-1 text-[12.5px] font-medium text-[#5A6480]">{quien}</p>
      <div className="rounded-2xl rounded-tl-md border border-[#E4E8F2] bg-white px-3.5 py-2.5">
        <button type="button" onClick={() => decirNl(nl, 1, voz)} className="flex items-start gap-2.5 text-left" aria-label={`Escuchar: ${nl}`}>
          <SpeakerHigh size={20} weight="fill" className="mt-[3px] shrink-0 text-[#0b2da0]" />
          <span lang="nl" className="text-[16.5px] leading-snug text-[#0B1020]">{nl}</span>
        </button>
        {ver ? (
          <p className="mt-1 pl-[30px] text-[14px] text-[#3D4560]">{es}</p>
        ) : (
          <button type="button" onClick={() => setVer(true)} className="mt-1 inline-flex items-center gap-1 pl-[30px] text-[13px] font-medium text-[#5A6480] hover:text-[#0b2da0]">
            <Translate size={14} /> Ver en español
          </button>
        )}
      </div>
    </div>
  )
}

/** Lo que entregó: la conversación con sus respuestas, o su grabación. */
export function LoEntregado({ reto, entrega, token, mio, onOida }: { reto: DatosReto; entrega: EntregaReto; token: string; mio: boolean; onOida?: (turno: number) => void }) {
  const voz = vozDe(reto)
  const pasos = pasosDe(reto, entrega.nivel)
  return (
    <div className="space-y-3">
      {entrega.texto ? (
        <div className={`flex ${mio ? 'justify-end' : ''}`}>
          <p lang="nl" className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[15.5px] leading-relaxed text-[#0B1020] ${mio ? 'rounded-br-md bg-[#E9EFFE]' : 'rounded-tl-md border border-[#E4E8F2] bg-white'}`}>{entrega.texto}</p>
        </div>
      ) : null}
      {pasos.map((p) => {
        const c = entrega.clips.find((x) => x.turno === p.turno)
        return (
          <React.Fragment key={p.turno}>
            {p.nl ? <FraseOtra nl={p.nl} es={p.es} quien={reto.quien} voz={voz} /> : null}
            {c ? (
              <div className={`flex ${mio || p.nl ? 'justify-end' : ''}`}>
                <div className="rounded-2xl rounded-br-md bg-[#0b2da0] px-3.5 py-2.5">
                  <NotaVoz claro fuente={{ entrega: entrega.id, donde: 'clip', n: p.turno, token }} seg={c.seg} etiqueta={p.pide || 'la grabación'} onOida={() => onOida?.(p.turno)} />
                </div>
              </div>
            ) : null}
          </React.Fragment>
        )
      })}
    </div>
  )
}

export function Mensaje({ m, entregaId, token, mio }: { m: MensajeReto; entregaId: number; token: string; mio: boolean }) {
  return (
    <div className={`flex items-end gap-2.5 ${mio ? 'justify-end' : ''}`}>
      {!mio ? <Cara src={m.avatar} nombre={m.autor} /> : null}
      <div className="min-w-0 max-w-[84%]">
        {!mio && m.autor ? <p className="mb-1 text-[13px] font-semibold text-[#0B1020]">{m.autor.split(' ')[0]}</p> : null}
        <div className={`space-y-2 rounded-2xl px-3.5 py-2.5 ${mio ? 'rounded-br-md bg-[#E9EFFE]' : 'rounded-bl-md border border-[#E4E8F2] bg-white'}`}>
          {m.tiene_audio ? <NotaVoz fuente={{ entrega: entregaId, donde: 'mensaje', n: m.id, token }} seg={m.seg} /> : null}
          {m.texto ? <p className="whitespace-pre-wrap text-[15.5px] leading-relaxed text-[#0B1020]">{m.texto}</p> : null}
        </div>
        <p className={`mt-1 text-[12px] text-[#5A6480] ${mio ? 'text-right' : ''}`}>{haceCuanto(m.at)}</p>
      </div>
    </div>
  )
}

/** Escribir o mandar una nota de voz. */
export function CajaChat({ placeholder, onEnviar }: { placeholder: string; onEnviar: (d: { texto?: string; audio?: Grabado }) => Promise<void> }) {
  const [texto, setTexto] = useState('')
  const [voz, setVoz] = useState<Grabado | null>(null)
  const [enviando, setEnviando] = useState(false)
  const caja = useRef<HTMLTextAreaElement>(null)
  const { grabando, seg, empezar, terminar } = useGrabadora(setVoz)

  async function enviar() {
    if (enviando || (!texto.trim() && !voz)) return
    setEnviando(true)
    try {
      await onEnviar({ texto: texto.trim(), audio: voz || undefined })
      setTexto('')
      setVoz(null)
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido enviar')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="rounded-3xl border border-[#D9DFEA] bg-white px-3.5 py-2.5" data-asomar>
      {voz ? (
        <div className="mb-2 flex items-center gap-2 rounded-2xl bg-[#E9EFFE] px-3 py-2">
          <NotaVoz fuente={{ blob: voz.blob }} seg={voz.seg} />
          <button type="button" onClick={() => setVoz(null)} aria-label="Quitar la nota de voz" className="ml-auto text-[#5A6480] hover:text-[#0B1020]"><X size={18} /></button>
        </div>
      ) : null}
      <div className="flex items-end gap-2">
        {grabando ? (
          <p className="flex-1 py-1.5 text-[15px] font-semibold text-[#DC2626]">Grabando {mmss(seg)}</p>
        ) : (
          <textarea ref={caja} value={texto} onChange={(e) => setTexto(e.target.value)} rows={1} placeholder={placeholder} className="min-w-0 flex-1 resize-none bg-transparent py-1.5 text-[16px] text-[#0B1020] outline-none placeholder:text-[#6B7393]" />
        )}
        {!voz ? (
          <button type="button" onClick={grabando ? terminar : empezar} aria-label={grabando ? 'Parar de grabar' : 'Grabar una nota de voz'} className={`flex h-9 w-9 shrink-0 items-center justify-center ${grabando ? 'text-[#DC2626]' : 'text-[#3D4560] hover:text-[#0b2da0]'}`}>
            {grabando ? <Stop size={24} weight="fill" /> : <Microphone size={24} />}
          </button>
        ) : null}
        <button type="button" onClick={enviar} disabled={enviando || grabando || (!texto.trim() && !voz)} aria-label="Enviar" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0b2da0] text-white disabled:bg-[#C6CDDC]">
          <ArrowUp size={18} weight="bold" />
        </button>
      </div>
    </div>
  )
}
