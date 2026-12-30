/**
 * Lo que vuela por delante de la casa del reto (30/12/2026): la nieve de año nuevo,
 * la chispa que va del botón al cuarto que enciende y los fuegos artificiales.
 * Un solo lienzo, dibujado a mano; se para cuando no hay nada que mover. Con
 * «reducir movimiento», no pinta nada y la chispa llega al momento.
 */
type Copo = { x: number; y: number; r: number; v: number; f: number }
type Chispa = { x: number; y: number; vx: number; vy: number; vida: number; de: number; c: string; g: number; r: number }
type Vuelo = { de: [number, number]; a: [number, number]; t: number; ms: number; fin: () => void; cohete?: string }

export const quieto = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
const azar = (a: number, b: number) => a + Math.random() * (b - a)
const COLORES = ['#ffca7d', '#fff3df', '#4da3ff', '#8cc4ff', '#ff9d5c']

export class EfectosCasa {
  private ctx: CanvasRenderingContext2D | null
  private w = 0
  private h = 0
  private copos: Copo[] = []
  private nieva = 0
  private nevar = 0
  private trozos: Chispa[] = []
  private vuelos: Vuelo[] = []
  private raf = 0
  private antes = 0
  private relojes = new Set<number>()
  private dedo: [number, number] | null = null
  /** Cada vez que estalla un cohete, para que suene. */
  alEstallar: (() => void) | null = null

  constructor(private lienzo: HTMLCanvasElement) {
    this.ctx = lienzo.getContext('2d')
    this.medir()
    window.addEventListener('resize', this.medir)
    window.addEventListener('pointerdown', this.apuntar, true)
  }
  quitar() {
    window.removeEventListener('resize', this.medir)
    window.removeEventListener('pointerdown', this.apuntar, true)
    cancelAnimationFrame(this.raf)
    this.relojes.forEach((r) => window.clearTimeout(r))
  }
  private apuntar = (e: PointerEvent) => {
    this.dedo = [e.clientX, e.clientY]
  }
  private medir = () => {
    const d = Math.min(2, window.devicePixelRatio || 1)
    this.w = this.lienzo.clientWidth
    this.h = this.lienzo.clientHeight
    this.lienzo.width = Math.round(this.w * d)
    this.lienzo.height = Math.round(this.h * d)
    this.ctx?.setTransform(d, 0, 0, d, 0, 0)
  }
  private mover() {
    if (!this.raf && this.ctx) {
      this.antes = 0
      this.raf = requestAnimationFrame(this.cuadro)
    }
  }

  /** Nieva sobre la casa. En un cuarto por dentro, no. */
  nieve(si: boolean) {
    if (quieto()) return
    this.nevar = si ? 1 : 0
    if (si && !this.copos.length)
      this.copos = Array.from({ length: 54 }, () => {
        const lejos = Math.random()
        return { x: Math.random(), y: Math.random(), r: 0.7 + lejos * 1.7, v: 0.022 + lejos * 0.045, f: azar(0, 6.3) }
      })
    this.mover()
  }

  /** De donde ha tocado al centro de `destino`; al llegar, `fin`. */
  chispa(destino: Element | null, fin: () => void) {
    const caja = this.lienzo.getBoundingClientRect()
    const a = destino?.getBoundingClientRect()
    if (quieto() || !this.ctx || !a?.width || !this.dedo) return fin()
    const fx = Math.max(20, Math.min(this.w - 20, a.left + a.width / 2 - caja.left))
    const fy = Math.max(60, Math.min(this.h * 0.7, a.top + a.height * 0.36 - caja.top))
    this.vuelos.push({ de: [this.dedo[0] - caja.left, this.dedo[1] - caja.top], a: [fx, fy], t: 0, ms: 430, fin })
    this.mover()
  }

  /** Fuegos artificiales en el cielo de la casa. */
  fuegos(n = 7) {
    if (quieto() || !this.ctx) return
    for (let i = 0; i < n; i++) {
      const r = window.setTimeout(() => {
        this.relojes.delete(r)
        const x = this.w * azar(0.14, 0.86)
        const y = this.h * azar(0.1, 0.32)
        const c = COLORES[i % COLORES.length]
        this.vuelos.push({ de: [x + azar(-30, 30), this.h * 0.62], a: [x, y], t: 0, ms: 520, cohete: c, fin: () => this.estallar(x, y, c) })
        this.mover()
      }, i * 260 + azar(0, 130))
      this.relojes.add(r)
    }
  }
  private estallar(x: number, y: number, c: string) {
    this.alEstallar?.()
    const fuerza = azar(200, 330)
    for (let i = 0; i < 54; i++) {
      const an = (i / 54) * Math.PI * 2 + azar(-0.05, 0.05)
      const v = fuerza * (i % 3 ? azar(0.85, 1) : azar(0.3, 0.6))
      const de = azar(1, 1.7)
      this.trozos.push({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, vida: de, de, c: i % 5 ? c : '#fff', g: 95, r: azar(1, 1.9) })
    }
  }

  private cuadro = (t: number) => {
    const c = this.ctx!
    const dt = this.antes ? Math.min(0.05, (t - this.antes) / 1000) : 0.016
    this.antes = t
    c.clearRect(0, 0, this.w, this.h)
    // La nieve
    this.nieva += (this.nevar - this.nieva) * Math.min(1, dt * 2.2)
    if (this.nieva > 0.01) {
      c.fillStyle = '#e8f0ff'
      for (const k of this.copos) {
        k.y += k.v * dt
        if (k.y > 1.02) {
          k.y = -0.02
          k.x = Math.random()
        }
        c.globalAlpha = this.nieva * (0.2 + k.r * 0.2)
        c.beginPath()
        c.arc((k.x + Math.sin(t / 1900 + k.f) * 0.016) * this.w, k.y * this.h, k.r, 0, 6.3)
        c.fill()
      }
    }
    c.globalCompositeOperation = 'lighter'
    // Lo que va de un sitio a otro, dejando rastro.
    for (const v of [...this.vuelos]) {
      v.t += (dt * 1000) / v.ms
      const p = Math.min(1, v.t)
      const s = v.cohete ? 1 - (1 - p) ** 2 : p * p * (3 - 2 * p)
      const lado = v.cohete ? 0 : Math.sin(p * Math.PI) * 46 * (v.de[0] < v.a[0] ? -1 : 1)
      const x = v.de[0] + (v.a[0] - v.de[0]) * s + lado
      const y = v.de[1] + (v.a[1] - v.de[1]) * s
      const color = v.cohete || '#ffca7d'
      for (let i = 0; i < 2; i++) this.trozos.push({ x: x + azar(-2, 2), y: y + azar(-2, 2), vx: azar(-14, 14), vy: azar(-6, 24), vida: 0.42, de: 0.42, c: color, g: 40, r: azar(0.7, 1.5) })
      this.brillo(x, y, v.cohete ? 9 : 20, color, 0.9)
      c.globalAlpha = 1
      c.fillStyle = '#fff'
      c.beginPath()
      c.arc(x, y, v.cohete ? 1.6 : 2.8, 0, 6.3)
      c.fill()
      if (p >= 1) {
        this.vuelos.splice(this.vuelos.indexOf(v), 1)
        if (!v.cohete) for (let i = 0; i < 20; i++) this.trozos.push({ x, y, vx: azar(-120, 120), vy: azar(-120, 90), vida: 0.55, de: 0.55, c: '#ffca7d', g: 210, r: azar(0.8, 1.7) })
        v.fin()
      }
    }
    c.lineCap = 'round'
    this.trozos = this.trozos.filter((k) => (k.vida -= dt) > 0)
    for (const k of this.trozos) {
      const f = Math.exp(-1.7 * dt)
      k.vx *= f
      k.vy = k.vy * f + k.g * dt
      k.x += k.vx * dt
      k.y += k.vy * dt
      c.globalAlpha = Math.min(1, (k.vida / k.de) * 1.5)
      c.strokeStyle = k.c
      c.lineWidth = k.r * 1.6
      c.beginPath()
      c.moveTo(k.x, k.y)
      c.lineTo(k.x - k.vx * 0.075, k.y - k.vy * 0.075)
      c.stroke()
    }
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = 1
    const sigue = this.vuelos.length || this.trozos.length || this.nevar || this.nieva > 0.01
    this.raf = sigue ? requestAnimationFrame(this.cuadro) : 0
    if (!sigue) c.clearRect(0, 0, this.w, this.h)
  }
  private brillo(x: number, y: number, r: number, color: string, v: number) {
    const c = this.ctx!
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, `${color}00`)
    c.globalAlpha = v
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
}

/** Dónde va cada una de `n` casas en una caja de `w`×`h`: filas centradas, lo más
 *  grandes que quepan (una casa es 1 de ancho por 1,5 de alto). Pura. */
export function calle(n: number, w: number, h: number, tope = 92): { x: number; y: number; s: number }[] {
  const casas = Math.max(1, n)
  let s = 0
  let cols = 1
  for (let c = 1; c <= casas; c++) {
    const k = Math.min(w / c, h / (Math.ceil(casas / c) * 1.62), tope)
    if (k > s + 0.01) [s, cols] = [k, c]
  }
  const filas = Math.ceil(casas / cols)
  const alto = filas * s * 1.62
  return Array.from({ length: casas }, (_, i) => {
    const f = Math.floor(i / cols)
    const enFila = f === filas - 1 ? casas - f * cols : cols
    return { x: w / 2 + (i - f * cols - enFila / 2) * s, y: (h - alto) / 2 + f * s * 1.62 + s * 0.12, s }
  })
}
