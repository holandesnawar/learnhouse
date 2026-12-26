'use client'
/** Grabarse en el reto: el micrófono y el botón grande. El audio se queda en el móvil hasta que la pantalla lo manda. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Microphone, Stop } from '@phosphor-icons/react'
import { callar } from './comun'

export type Toma = { blob: Blob; url: string; segundos: number }

export function useGrabadora(onToma: (t: Toma) => void, tope = 20) {
  const [estado, setEstado] = useState<'listo' | 'grabando' | 'sinmicro'>('listo')
  const [seg, setSeg] = useState(0)
  const rec = useRef<MediaRecorder | null>(null)
  const reloj = useRef<ReturnType<typeof setInterval> | null>(null)
  const vivo = useRef(true)
  const abriendo = useRef(false)
  const alTomar = useRef(onToma)
  alTomar.current = onToma

  const parar = useCallback(() => {
    if (reloj.current) clearInterval(reloj.current)
    reloj.current = null
    try {
      if (rec.current?.state === 'recording') rec.current.stop()
    } catch {}
  }, [])
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
      parar()
    }
  }, [parar])

  const empezar = useCallback(async () => {
    callar()
    if (abriendo.current || rec.current?.state === 'recording') return
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return setEstado('sinmicro')
    abriendo.current = true
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!vivo.current) return stream.getTracks().forEach((t) => t.stop())
      const r = new MediaRecorder(stream)
      const trozos: BlobPart[] = []
      const desde = Date.now()
      r.ondataavailable = (e) => e.data.size > 0 && trozos.push(e.data)
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        if (!vivo.current) return
        setEstado('listo')
        const blob = new Blob(trozos, { type: r.mimeType || 'audio/mp4' })
        if (blob.size) alTomar.current({ blob, url: URL.createObjectURL(blob), segundos: (Date.now() - desde) / 1000 })
      }
      r.start()
      rec.current = r
      setSeg(0)
      setEstado('grabando')
      reloj.current = setInterval(() => {
        const s = Math.floor((Date.now() - desde) / 1000)
        setSeg(s)
        if (s >= tope) parar()
      }, 250)
    } catch {
      if (vivo.current) setEstado('sinmicro')
    } finally {
      abriendo.current = false
    }
  }, [parar, tope])

  return { estado, seg, empezar, parar }
}

export function BotonGrabar({ g, texto = 'Toca y habla', disabled }: { g: ReturnType<typeof useGrabadora>; texto?: string; disabled?: boolean }) {
  const grabando = g.estado === 'grabando'
  return (
    <div className="flex flex-col items-center gap-2.5">
      <button
        type="button"
        disabled={disabled}
        onClick={grabando ? g.parar : g.empezar}
        aria-label={grabando ? 'Parar' : 'Grabar'}
        className={`relative flex h-20 w-20 items-center justify-center rounded-full text-white transition-transform active:scale-95 disabled:opacity-40 ${grabando ? 'bg-[#DC2626]' : 'bg-[#0b2da0]'}`}
      >
        {grabando ? <span className="absolute inset-0 animate-ping rounded-full bg-[#DC2626]/30" /> : null}
        {grabando ? <Stop size={30} weight="fill" className="relative" /> : <Microphone size={34} weight="fill" />}
      </button>
      <p className={`text-[15px] ${grabando ? 'font-medium text-[#DC2626]' : 'text-[#3D4560]'}`}>{grabando ? `Grabando · ${g.seg} s · toca al terminar` : texto}</p>
      {g.estado === 'sinmicro' ? (
        <p className="max-w-xs text-center text-[14px] leading-snug text-[#8A6A2A]">No tengo permiso para usar el micrófono. Actívalo en los ajustes del navegador y prueba otra vez.</p>
      ) : null}
    </div>
  )
}
