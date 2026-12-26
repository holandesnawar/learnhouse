'use client'

/**
 * Grabar y escuchar en el reto de la semana (23/12/2026).
 * - `useGrabadora`: el micrófono. Un toque graba, otro para. Al salir, se apaga.
 * - `BotonMicro`: el botón redondo de grabar, siempre el mismo.
 * - `NotaVoz`: una nota de voz como en un chat (reproducir, avance y duración).
 *   Todo suena por `sonar()` de «Dilo tú»: nunca suenan dos cosas a la vez.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { Microphone, Pause, Play, Stop } from '@phosphor-icons/react'
import { parar, sonar } from '@components/Objects/Grabar/DiloTu'
import { mmss } from '@/lib/nawar/reto'
import { vibrar } from '@/lib/nawar/app'
import { audioReto, type Grabado } from '@services/opdracht/opdracht'

export function useGrabadora(alTerminar: (g: Grabado) => void, tope = 180) {
  const [grabando, setGrabando] = useState(false)
  const [seg, setSeg] = useState(0)
  const rec = useRef<MediaRecorder | null>(null)
  const flujo = useRef<MediaStream | null>(null)
  const reloj = useRef<any>(null)
  const desde = useRef(0)
  const vivo = useRef(true)
  const abriendo = useRef(false)
  const fin = useRef(alTerminar)
  fin.current = alTerminar

  const soltar = useCallback(() => {
    if (reloj.current) clearInterval(reloj.current)
    reloj.current = null
    flujo.current?.getTracks().forEach((t) => t.stop())
    flujo.current = null
  }, [])

  const terminar = useCallback(() => {
    if (rec.current?.state === 'recording') rec.current.stop()
  }, [])

  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
      terminar()
      soltar()
    }
  }, [soltar, terminar])

  const empezar = useCallback(async () => {
    parar()
    if (abriendo.current || rec.current?.state === 'recording') return
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast.error('Este navegador no deja grabar. Prueba con el móvil.')
      return
    }
    abriendo.current = true
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!vivo.current) {
        s.getTracks().forEach((t) => t.stop())
        return
      }
      flujo.current = s
      const r = new MediaRecorder(s)
      const trozos: BlobPart[] = []
      r.ondataavailable = (e) => e.data.size > 0 && trozos.push(e.data)
      r.onstop = () => {
        const dur = Math.max(1, Math.round((Date.now() - desde.current) / 1000))
        soltar()
        if (!vivo.current) return
        setGrabando(false)
        const blob = new Blob(trozos, { type: r.mimeType || 'audio/mp4' })
        if (!blob.size) toast.error('No se ha grabado nada. Inténtalo otra vez.')
        else fin.current({ blob, seg: dur })
      }
      r.start()
      rec.current = r
      desde.current = Date.now()
      vibrar()
      setSeg(0)
      setGrabando(true)
      reloj.current = setInterval(() => {
        const s2 = Math.floor((Date.now() - desde.current) / 1000)
        setSeg(s2)
        if (s2 >= tope) terminar()
      }, 250)
    } catch (e: any) {
      soltar()
      toast.error(
        e?.name === 'NotAllowedError' || e?.name === 'SecurityError'
          ? 'Tu móvil no nos deja usar el micrófono. Dale permiso en los ajustes y vuelve a probar.'
          : e?.name === 'NotFoundError'
            ? 'No encontramos ningún micrófono.'
            : 'No hemos podido usar el micrófono. Inténtalo otra vez.'
      )
    } finally {
      abriendo.current = false
    }
  }, [soltar, terminar, tope])

  return { grabando, seg, empezar, terminar }
}

/** El micro grande: azul para grabar, rojo mientras graba. */
export function BotonMicro({ onGrabado, tope, texto = 'Toca para grabar', chico }: { onGrabado: (g: Grabado) => void; tope?: number; texto?: string; chico?: boolean }) {
  const { grabando, seg, empezar, terminar } = useGrabadora(onGrabado, tope)
  const lado = chico ? 'h-14 w-14' : 'h-20 w-20'
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={grabando ? terminar : empezar}
        aria-label={grabando ? 'Parar de grabar' : texto}
        className={`relative flex ${lado} items-center justify-center rounded-full text-white transition-transform active:scale-95 ${grabando ? 'bg-[#DC2626]' : 'bg-[#0b2da0]'}`}
      >
        {grabando ? <span className="absolute inset-0 animate-ping rounded-full bg-[#DC2626]/30" /> : null}
        {grabando ? <Stop size={chico ? 22 : 30} weight="fill" className="relative" /> : <Microphone size={chico ? 24 : 34} weight="fill" />}
      </button>
      <p className={`text-[15px] ${grabando ? 'font-semibold text-[#DC2626]' : 'text-[#3D4560]'}`} aria-live="polite">
        {grabando ? `Grabando ${mmss(seg)} · toca para parar` : texto}
      </p>
    </div>
  )
}

export type FuenteVoz = { blob: Blob } | { entrega: number; donde: 'clip' | 'palabra' | 'mensaje'; n: number; token: string }

/** La grabación como dirección local: se pide la primera vez que se pulsa y se guarda. */
export function useVoz(fuente: FuenteVoz) {
  const url = useRef('')
  const clave = 'blob' in fuente ? fuente.blob : `${fuente.entrega}:${fuente.donde}:${fuente.n}`
  useEffect(() => {
    return () => {
      if (url.current) URL.revokeObjectURL(url.current)
      url.current = ''
    }
  }, [clave])
  return useCallback(async () => {
    if (!url.current) {
      url.current = 'blob' in fuente ? URL.createObjectURL(fuente.blob) : await audioReto(fuente.entrega, fuente.donde, fuente.n, fuente.token)
    }
    return url.current
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave])
}

/** Unas barras fijas por nota: se rellenan según suena. */
const BARRAS = [5, 9, 14, 8, 12, 18, 10, 7, 15, 20, 12, 8, 16, 11, 6, 13, 19, 9, 14, 7, 11, 5]

export function NotaVoz({ fuente, seg, claro, onOida, etiqueta }: { fuente: FuenteVoz; seg: number; claro?: boolean; onOida?: () => void; etiqueta?: string }) {
  const pedir = useVoz(fuente)
  const [suena, setSuena] = useState(false)
  const [avance, setAvance] = useState(0)
  const vivo = useRef(true)
  const inicio = useRef(0)
  useEffect(() => {
    vivo.current = true
    return () => {
      vivo.current = false
    }
  }, [])
  useEffect(() => {
    if (!suena) return
    const id = setInterval(() => setAvance(Math.min(1, (Date.now() - inicio.current) / 1000 / Math.max(1, seg))), 120)
    return () => clearInterval(id)
  }, [suena, seg])

  async function tocar() {
    if (suena) return parar()
    let url = ''
    try {
      url = await pedir()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido cargar la grabación')
      return
    }
    if (!vivo.current) return
    inicio.current = Date.now()
    setAvance(0)
    setSuena(true)
    const p = sonar(url)
    onOida?.()
    await p
    if (vivo.current) {
      setSuena(false)
      setAvance(0)
    }
  }

  const color = claro ? 'text-white' : 'text-[#0b2da0]'
  return (
    <button type="button" onClick={tocar} aria-label={`${suena ? 'Parar' : 'Escuchar'} ${etiqueta || 'la nota de voz'}`} className={`flex min-w-[190px] items-center gap-2.5 ${color}`}>
      {suena ? <Pause size={24} weight="fill" className="shrink-0" /> : <Play size={24} weight="fill" className="shrink-0" />}
      <span className="flex h-6 flex-1 items-center gap-[2.5px]" aria-hidden>
        {BARRAS.map((h, i) => (
          <span key={i} className="w-[3px] rounded-full bg-current transition-opacity" style={{ height: h, opacity: suena && i / BARRAS.length > avance ? 0.35 : suena ? 1 : 0.55 }} />
        ))}
      </span>
      <span className={`shrink-0 text-[12.5px] font-medium tabular-nums ${claro ? 'text-white/90' : 'text-[#3D4560]'}`}>{mmss(suena ? seg * avance : seg)}</span>
    </button>
  )
}
