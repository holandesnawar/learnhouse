'use client'
/**
 * Lo que se mueve con lo que haces: la calle de los años (una casa por año, una
 * ventana encendida por mes; al bajar la rueda, las casas se caen) y la onda de la
 * voz mientras suena.
 */
import React, { useEffect, useRef } from 'react'
import { calle, quieto } from '@/lib/nawar/casa/efectos'
import type { SonidoCasa } from '@/lib/nawar/casa/sonido'

type Casa = { i: number; x: number; y: number; s: number; v: number; luces: number; cae: boolean; vy: number; giro: number }
const LADRILLO = ['#26344f', '#2d3047', '#20405a', '#332c40']
const LUZ = ['#ffca7d', '#ffd99a', '#ffb866']

function pintar(c: CanvasRenderingContext2D, k: Casa, pocas: boolean) {
  const { s } = k
  const a = s * 0.88
  const h = s * 1.5
  const t = s * 0.36
  c.save()
  c.translate(k.x + s / 2, k.y + h / 2)
  c.rotate(k.giro)
  c.translate(-a / 2, -h / 2)
  c.globalAlpha = k.v
  // La fachada, con uno de tres remates: escalones, campana o cuello.
  c.fillStyle = LADRILLO[(k.i * 7) % 4]
  c.beginPath()
  c.moveTo(0, h)
  c.lineTo(0, t)
  const tipo = k.i % 3
  if (tipo === 0) {
    const e = a / 7
    const y = t / 3
    for (let j = 0; j < 3; j++) {
      c.lineTo(e * (j + 0.2), t - y * j)
      c.lineTo(e * (j + 0.2), t - y * (j + 1))
    }
    for (let j = 2; j >= 0; j--) {
      c.lineTo(a - e * (j + 0.2), t - y * (j + 1))
      c.lineTo(a - e * (j + 0.2), t - y * j)
    }
  } else if (tipo === 1) c.bezierCurveTo(a * 0.3, t, a * 0.18, 0, a / 2, 0), c.bezierCurveTo(a * 0.82, 0, a * 0.7, t, a, t)
  else {
    c.lineTo(a * 0.24, t)
    c.lineTo(a * 0.24, t * 0.3)
    c.lineTo(a / 2, 0)
    c.lineTo(a * 0.76, t * 0.3)
    c.lineTo(a * 0.76, t)
  }
  c.lineTo(a, t)
  c.lineTo(a, h)
  c.closePath()
  c.fill()
  c.strokeStyle = '#c9d8f2'
  c.globalAlpha = k.v * 0.55
  c.lineWidth = Math.max(0.6, s * 0.016)
  c.stroke()
  // Doce ventanas: tres por planta.
  const vw = a * 0.19
  const vh = h * 0.115
  for (let j = 0; j < 12; j++) {
    const x = a * (0.125 + (j % 3) * 0.28)
    const y = t + h * 0.035 + (3 - Math.floor(j / 3)) * h * 0.178
    const si = j < k.luces && (!pocas || j < 4)
    c.globalAlpha = k.v * (si ? 0.2 : 0)
    c.fillStyle = '#ffb14d'
    c.fillRect(x - vw * 0.3, y - vh * 0.2, vw * 1.6, vh * 1.4)
    c.globalAlpha = k.v
    c.fillStyle = si ? LUZ[(j * 5 + k.i) % 3] : '#0a1122'
    c.fillRect(x, y, vw, vh)
  }
  c.restore()
}

export function CalleAnos({ anos }: { anos: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const poner = useRef<((n: number) => void) | null>(null)
  useEffect(() => {
    const l = ref.current
    const c = l?.getContext('2d')
    if (!l || !c) return
    let casas: Casa[] = []
    let sitio: ReturnType<typeof calle> = []
    let pocas = false
    let raf = 0
    let antes = 0
    let n = -1
    let W = 0
    let H = 0
    const medir = () => {
      const d = Math.min(2, window.devicePixelRatio || 1)
      W = l.clientWidth
      H = l.clientHeight
      l.width = Math.round(W * d)
      l.height = Math.round(H * d)
      c.setTransform(d, 0, 0, d, 0, 0)
      if (n >= 0) ir(n)
    }
    const cuadro = (t: number) => {
      const dt = antes ? Math.min(0.05, (t - antes) / 1000) : 0.016
      antes = t
      const k = quieto() ? 1 : 1 - Math.exp(-11 * dt)
      let vivo = false
      for (const h of casas) {
        if (h.cae) {
          h.vy += 1500 * dt
          h.y += h.vy * dt
          h.giro += (h.i % 2 ? 1 : -1) * 2.1 * dt
          h.v -= 1.7 * dt
          vivo = true
          continue
        }
        const p = sitio[h.i]
        h.x += (p.x - h.x) * k
        h.y += (p.y - h.y) * k
        h.s += (p.s - h.s) * k
        h.v += (1 - h.v) * k
        h.luces = quieto() ? 12 : Math.min(12, h.luces + dt * 26)
        if (Math.abs(p.x - h.x) + Math.abs(p.y - h.y) + Math.abs(p.s - h.s) > 0.3 || h.v < 0.99 || h.luces < 12) vivo = true
      }
      casas = casas.filter((h) => h.v > 0.02 && (!h.cae || !quieto()))
      c.clearRect(0, 0, W, H)
      for (const h of casas) pintar(c, h, pocas)
      raf = vivo ? requestAnimationFrame(cuadro) : 0
    }
    function ir(cuantos: number) {
      n = cuantos
      pocas = cuantos === 0
      sitio = calle(cuantos, W, H)
      casas.forEach((h) => {
        if (h.i >= sitio.length && !h.cae) Object.assign(h, { cae: true, vy: -90 - (h.i % 3) * 50 })
      })
      sitio.forEach((p, i) => {
        if (!casas.some((h) => h.i === i && !h.cae)) casas.push({ i, x: p.x, y: p.y + p.s * 0.7, s: p.s * 0.8, v: 0, luces: 0, cae: false, vy: 0, giro: 0 })
      })
      if (!raf) {
        antes = 0
        raf = requestAnimationFrame(cuadro)
      }
    }
    poner.current = ir
    medir()
    window.addEventListener('resize', medir)
    return () => {
      poner.current = null
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', medir)
    }
  }, [])
  useEffect(() => poner.current?.(anos), [anos])
  return <canvas ref={ref} className="cs-calle" aria-hidden />
}

/** La onda: se mueve con lo que está sonando de verdad (la voz o la frase). */
export function Onda({ sonido }: { sonido: SonidoCasa }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0
    const v = new Array(25).fill(0)
    const pinta = () => {
      const l = sonido.niveles()
      ref.current?.childNodes.forEach((e, i) => {
        // Lo fuerte, en el centro.
        const d = Math.abs(i - 12)
        const n = l ? (l[2 + d] / 255) * (1 - d * 0.045) : 0
        v[i] += (n - v[i]) * (n > v[i] ? 0.5 : 0.16)
        ;(e as HTMLElement).style.transform = `scaleY(${0.05 + v[i] * 0.95})`
      })
      raf = requestAnimationFrame(pinta)
    }
    raf = requestAnimationFrame(pinta)
    return () => cancelAnimationFrame(raf)
  }, [sonido])
  return (
    <div ref={ref} className="cs-onda" aria-hidden>
      {Array.from({ length: 25 }, (_, i) => (
        <i key={i} />
      ))}
    </div>
  )
}
