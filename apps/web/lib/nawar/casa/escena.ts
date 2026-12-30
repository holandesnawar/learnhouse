/**
 * La casa del reto (30/12/2026): una foto de noche con todo apagado y otra con
 * todo encendido, recortada cuarto a cuarto, más cada cuarto en grande para
 * cuando la cámara se acerca. Las imágenes (`public/reto-*.webp`) salen de una
 * escena propia en 3D (Blender); la escena está en `scripts/reto-casa.py`.
 */
export type Cuarto = 'super' | 'trabajo' | 'medico' | 'colegio' | 'familia' | 'amigos' | 'cartas'
export const CUARTOS: Cuarto[] = ['super', 'trabajo', 'medico', 'colegio', 'familia', 'amigos', 'cartas']

/** Dónde está cada uno en la foto entera: izquierda, abajo, derecha, arriba (0-1). */
const R: Record<Cuarto, [number, number, number, number]> = {
  super: [0.14047, 0.21365, 0.49736, 0.37202],
  trabajo: [0.50264, 0.21365, 0.85953, 0.37202],
  medico: [0.14047, 0.37053, 0.49736, 0.5289],
  colegio: [0.50264, 0.37053, 0.85953, 0.5289],
  familia: [0.14047, 0.52741, 0.49736, 0.68578],
  amigos: [0.50264, 0.52741, 0.85953, 0.68578],
  cartas: [0.3546, 0.69024, 0.6454, 0.80326],
}

/** En qué cuarto pasa cada situación del reto. */
export const CUARTO_DE: Record<string, Cuarto> = {
  trabajo: 'trabajo',
  medico: 'medico',
  colegio: 'colegio',
  familia: 'familia',
  pareja: 'familia',
  amigos: 'amigos',
  dia: 'super',
  tramites: 'cartas',
}

/** El cuarto que enciende cada día. El suyo, siempre el 4; los demás se reparten. Pura. */
export function cuartosDeLaSemana(motivo: string): Cuarto[] {
  const suyo = CUARTO_DE[motivo] || 'super'
  // Lo que más pega: 1 conocer gente, 3 tu trabajo, 5 quedar, 7 arriba del todo.
  const orden: Cuarto[] = ['amigos', 'super', 'trabajo', 'medico', 'colegio', 'familia', 'cartas'].filter((c) => c !== suyo) as Cuarto[]
  return [...orden.slice(0, 3), suyo, ...orden.slice(3)]
}

const caja = (c: Cuarto) => {
  const [a, b, d, e] = R[c]
  return { x: a, y: 1 - e, w: d - a, h: e - b }
}

import type { EfectosCasa } from './efectos'

export type Foco = Cuarto | 'casa' | 'lejos' | 'alto' | 'arriba'

export class EscenaCasa {
  private nivel: Partial<Record<Cuarto, number>> = {}
  private foco: Foco = 'casa'
  private esc: HTMLDivElement
  private relojes = new Set<number>()
  /** Se llama con cada chispazo, para que suene. */
  alEncender: (() => void) | null = null
  /** Lo que vuela por delante: nieve, chispas y fuegos. */
  efectos: EfectosCasa | null = null

  constructor(private marco: HTMLElement, alTocar?: (c: Cuarto) => void) {
    this.esc = document.createElement('div')
    this.esc.className = 'cs-esc'
    let h = '<img src="/reto-casa-off.webp" alt="">'
    for (const c of CUARTOS) {
      const q = caja(c)
      h += `<img class="cs-on" data-c="${c}" src="/reto-casa-on.webp" alt="" style="clip-path:inset(${q.y * 100}% ${(1 - q.x - q.w) * 100}% ${(1 - q.y - q.h) * 100}% ${q.x * 100}%)">`
    }
    h += `<img class="cs-on" data-agua src="/reto-casa-on.webp" alt="" style="clip-path:inset(${(1 - R.super[1]) * 100}% 0 0 0)">`
    for (const c of CUARTOS) {
      const q = caja(c)
      h += `<div class="cs-cu" data-t="${c}" style="left:${q.x * 100}%;top:${q.y * 100}%;width:${q.w * 100}%;height:${q.h * 100}%"><img data-g="${c}" data-s="/reto-${c}-off.webp" alt=""><img class="cs-on" data-c="${c}" data-g="${c}" data-s="/reto-${c}-on.webp" alt=""></div>`
    }
    // Detrás, el mismo cielo estirado y borroso: al alejar la cámara no se ve el borde de la foto.
    this.esc.innerHTML = `<img class="cs-cielo" src="/reto-casa-off.webp" alt=""><div class="cs-mas">${h}</div>`
    marco.appendChild(this.esc)
    if (alTocar) this.esc.querySelectorAll<HTMLElement>('[data-t]').forEach((e) => e.addEventListener('click', () => alTocar(e.dataset.t as Cuarto)))
    window.addEventListener('resize', this.recolocar)
    this.camara('casa')
  }
  quitar() {
    window.removeEventListener('resize', this.recolocar)
    this.relojes.forEach((r) => window.clearTimeout(r))
    this.relojes.clear()
    this.esc.remove()
  }
  /** Cuando las dos fotos de la casa ya se pueden pintar. */
  async lista(tope = 9000) {
    const l = [...this.esc.querySelectorAll<HTMLImageElement>('img[src]')]
    await Promise.race([Promise.all(l.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, tope))])
  }
  private luego(f: () => void, ms: number) {
    const r = window.setTimeout(() => {
      this.relojes.delete(r)
      f()
    }, ms)
    this.relojes.add(r)
  }
  luz(c: Cuarto, v: number, ms = 900) {
    this.nivel[c] = v
    this.esc.querySelectorAll<HTMLElement>(`[data-c="${c}"]`).forEach((e) => {
      e.style.transitionDuration = `${ms}ms`
      e.style.opacity = String(v)
    })
    const agua = this.esc.querySelector<HTMLElement>('[data-agua]')
    if (agua) agua.style.opacity = String(Math.min(1, Object.values(this.nivel).reduce((a, b) => a + b, 0) / 5))
  }
  /** Solo estos, a esa luz; los demás, apagados. */
  solo(luces: Partial<Record<Cuarto, number>>, ms = 700) {
    for (const c of CUARTOS) this.luz(c, luces[c] ?? 0, ms)
  }
  /** Se enciende como una bombilla vieja: dos chispazos y se queda. */
  encender(c: Cuarto, fin = 1) {
    this.alEncender?.()
    ;[
      [0.7, 0],
      [0.12, 60],
      [1, 130],
      [0.35, 200],
      [1, 260],
    ].forEach(([v, t]) => this.luego(() => this.luz(c, v, 40), t))
    this.luego(() => this.luz(c, fin, 700), 420)
  }
  /** Una chispa va de donde ha tocado al cuarto, y lo enciende. */
  prender(c: Cuarto, fin = 1) {
    if (!this.efectos) return this.encender(c, fin)
    this.efectos.chispa(this.esc.querySelector(`[data-t="${c}"]`), () => this.encender(c, fin))
  }
  /** Baja las fotos en grande de un cuarto (pesan poco, pero no todas de golpe). */
  grande(c: Cuarto) {
    this.esc.querySelectorAll<HTMLImageElement>(`[data-g="${c}"]`).forEach((i) => {
      if (!i.src && i.dataset.s) i.src = i.dataset.s
    })
  }
  private recolocar = () => this.camara(this.foco)
  camara(n: Foco) {
    this.foco = n
    this.efectos?.nieve(n === 'casa' || n === 'lejos' || n === 'alto' || n === 'arriba')
    const W = this.marco.clientWidth
    const H = this.marco.clientHeight
    const w = this.esc.offsetWidth
    const alto = (w * 16) / 9
    let s = 1
    let cx = 0.5
    let cy = 0.52
    let ay = 0.5
    if (n === 'lejos') [s, cy, ay] = [0.86, 0.47, 0.44]
    else if (n === 'alto') [s, cy, ay] = [0.74, 0.5, 0.34]
    else if (n === 'arriba') [s, cy, ay] = [0.7, 0.5, 0.31]
    else if (n !== 'casa') {
      const q = caja(n)
      s = (W * 1.02) / (q.w * w)
      cx = q.x + q.w / 2
      cy = q.y + q.h / 2
      ay = 0.4
      this.grande(n)
    }
    let ty = H * ay - cy * alto * s
    if (n !== 'lejos' && n !== 'alto' && n !== 'arriba') ty = Math.min(0, Math.max(H - alto * s, ty))
    this.esc.style.transform = `translate(${W / 2 - cx * w * s}px,${ty}px) scale(${s})`
  }
}
