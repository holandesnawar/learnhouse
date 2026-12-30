'use client'
/** Las piezas de la casa del reto: el título en una línea, las respuestas, la rueda y el botón de mantener pulsado. */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { SonidoCasa } from '@/lib/nawar/casa/sonido'

/** Título en UNA línea: la letra se ajusta al ancho. Sale palabra a palabra. */
export function Titulo({ children, max = 40 }: { children: string; max?: number }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    const e = ref.current
    if (!e) return
    const medir = () => {
      e.style.fontSize = `${max}px`
      const cabe = e.clientWidth
      const pide = e.scrollWidth
      if (pide > cabe) e.style.fontSize = `${Math.max(17, Math.floor(((max * cabe) / pide) * 10) / 10 - 0.2)}px`
    }
    medir()
    void document.fonts?.ready.then(medir)
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [children, max])
  return (
    <h1 ref={ref} aria-label={children}>
      {children.split(' ').map((p, i, l) => (
        <b key={`${p}${i}`} aria-hidden style={{ animationDelay: `${i * 85}ms` }}>
          {p + (i < l.length - 1 ? ' ' : '')}
        </b>
      ))}
    </h1>
  )
}

export function Opciones({ ops, dos, puesta, onElegir, desde = 500 }: { ops: { id: string; t: string }[]; dos?: boolean; puesta?: string; onElegir: (id: string, t: string) => void; desde?: number }) {
  const [ya, setYa] = useState('')
  return (
    <div className={`cs-ops${dos ? ' dos' : ''}${ya ? ' ya' : ''}`}>
      {ops.map((o, i) => (
        <button
          key={o.id}
          type="button"
          className={`cs-op${ya === o.id || (!ya && puesta === o.id) ? ' si' : ''}`}
          style={{ animationDelay: `${desde + i * 70}ms` }}
          onClick={() => {
            if (ya) return
            setYa(o.id)
            onElegir(o.id, o.t)
          }}
        >
          {o.t}
        </button>
      ))}
    </div>
  )
}

/** La rueda: se arrastra y suena un diente en cada marca. */
export function Rueda({ total, valor, grande, nombre, onCambio, sonido, textoDe }: { total: number; valor: number; grande: (i: number) => boolean; nombre: string; onCambio: (i: number) => void; sonido: SonidoCasa; textoDe: (i: number) => string }) {
  const ref = useRef<HTMLDivElement>(null)
  const ultimo = useRef(valor)
  const PASO = 16
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollLeft = valor * PASO
    // Solo al salir: luego manda el dedo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // Con ratón también se arrastra.
  useEffect(() => {
    const e = ref.current
    if (!e) return
    let desde: { x: number; s: number } | null = null
    const abajo = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') return
      desde = { x: ev.clientX, s: e.scrollLeft }
      e.setPointerCapture(ev.pointerId)
      e.style.scrollSnapType = 'none'
    }
    const mover = (ev: PointerEvent) => {
      if (desde) e.scrollLeft = desde.s - (ev.clientX - desde.x)
    }
    const arriba = () => {
      if (!desde) return
      desde = null
      e.style.scrollSnapType = ''
    }
    e.addEventListener('pointerdown', abajo)
    e.addEventListener('pointermove', mover)
    e.addEventListener('pointerup', arriba)
    e.addEventListener('pointercancel', arriba)
    return () => {
      e.removeEventListener('pointerdown', abajo)
      e.removeEventListener('pointermove', mover)
      e.removeEventListener('pointerup', arriba)
      e.removeEventListener('pointercancel', arriba)
    }
  }, [])
  const poner = (i: number) => ref.current?.scrollTo({ left: Math.max(0, Math.min(total - 1, i)) * PASO, behavior: 'smooth' })
  return (
    <div className="cs-dw">
      <div
        ref={ref}
        className="cs-dial"
        role="slider"
        tabIndex={0}
        aria-label={nombre}
        aria-valuemin={0}
        aria-valuemax={total - 1}
        aria-valuenow={valor}
        aria-valuetext={textoDe(valor)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault()
            poner(ultimo.current + (e.key === 'ArrowRight' ? 1 : -1))
          }
        }}
        onScroll={(e) => {
          const i = Math.max(0, Math.min(total - 1, Math.round(e.currentTarget.scrollLeft / PASO)))
          if (i === ultimo.current) return
          ultimo.current = i
          sonido.carraca()
          onCambio(i)
        }}
      >
        <div>
          {Array.from({ length: total }, (_, i) => (
            <i key={i} className={grande(i) ? 'g' : ''} />
          ))}
        </div>
      </div>
    </div>
  )
}

/** Mantener pulsado para comprometerse. Con el teclado, basta Intro. */
export function Pacto({ onAvance, onHecho, sonido }: { onAvance: (v: number) => void; onHecho: () => void; sonido: SonidoCasa }) {
  const [v, setV] = useState(0)
  const [hecho, setHecho] = useState(false)
  const st = useRef({ pulsa: false, v: 0, t: 0, raf: 0, fin: false })
  const DURA = 1900
  useEffect(() => () => cancelAnimationFrame(st.current.raf), [])
  const bucle = (t: number) => {
    const s = st.current
    const dt = s.t ? t - s.t : 16
    s.t = t
    s.v = Math.max(0, Math.min(1, s.v + (s.pulsa ? dt / DURA : -dt / 500)))
    setV(s.v)
    onAvance(s.v)
    if (s.v >= 1 && !s.fin) {
      s.fin = true
      sonido.soltar()
      setHecho(true)
      onHecho()
      return
    }
    if (s.pulsa || s.v > 0) s.raf = requestAnimationFrame(bucle)
    else s.t = 0
  }
  const pulsar = (si: boolean) => {
    const s = st.current
    if (s.fin || s.pulsa === si) return
    s.pulsa = si
    if (si) sonido.subir()
    else sonido.soltar()
    cancelAnimationFrame(s.raf)
    s.t = 0
    s.raf = requestAnimationFrame(bucle)
  }
  const largo = 2 * Math.PI * 84
  return (
    <button
      type="button"
      className={`cs-pacto${v > 0 || hecho ? ' ya' : ''}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        pulsar(true)
      }}
      onPointerUp={() => pulsar(false)}
      onPointerCancel={() => pulsar(false)}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
          e.preventDefault()
          pulsar(true)
        }
      }}
      aria-label="Me comprometo: siete días, diez minutos al día"
    >
      <svg viewBox="0 0 178 178" aria-hidden>
        <circle cx="89" cy="89" r="84" stroke="#ffffff33" />
        <circle className="p" cx="89" cy="89" r="84" strokeDasharray={largo} strokeDashoffset={largo * (1 - v)} />
      </svg>
      <span>{hecho ? 'Hecho' : v > 0 ? 'Aguanta…' : 'Mantén pulsado'}</span>
    </button>
  )
}
