/**
 * El sonido de la casa del reto (30/12/2026), hecho en el navegador: sin archivos,
 * salvo la voz (`/api/voz-casa`) y las frases en neerlandés (`/api/tts`).
 *
 * - Fondo: un zumbido grave en re y la, oscuro, con un latido lento y alguna nota
 *   suelta muy lejos. `tension(0-1)` lo aprieta; al encender la casa entera se
 *   resuelve en mayor (`resolver`).
 * - Efectos: `clic` (cada botón), `carraca` (la rueda), `interruptor` (una luz),
 *   `paso` (cambiar de pantalla), `subir`/`soltar` (mantener pulsado).
 *
 * ⚠️ El navegador solo deja sonar tras un toque: `empezar()` va en el clic de
 * «Entrar». `audioSession = playback` hace que en el iPhone suene aunque el
 * interruptor lateral esté en silencio.
 */
import type { IdVoz } from './voces'


export class SonidoCasa {
  private ac: AudioContext | null = null
  private maestro!: GainNode
  private musica!: GainNode
  private efectos!: GainNode
  private habla!: GainNode
  private oye: AnalyserNode | null = null
  private medida = new Uint8Array(64)
  private eco!: ConvolverNode
  private filtro!: BiquadFilterNode
  private pulso = 0
  private notas = 0
  private apretar = 0.2
  private subida: { o: OscillatorNode; o2: OscillatorNode; g: GainNode } | null = null
  private sonando: AudioBufferSourceNode | null = null
  private turno = 0
  private listos = new Map<string, Promise<AudioBuffer | null>>()
  mudo = false
  voz = 1

  get vivo() {
    return !!this.ac
  }

  empezar() {
    if (this.ac) {
      void this.ac.resume()
      return
    }
    const A: typeof AudioContext | undefined = window.AudioContext || (window as any).webkitAudioContext
    if (!A) return
    try {
      ;(navigator as any).audioSession.type = 'playback'
    } catch {}
    const ac = (this.ac = new A())
    void ac.resume()
    const compresor = ac.createDynamicsCompressor()
    compresor.threshold.value = -14
    compresor.ratio.value = 4
    compresor.connect(ac.destination)
    this.maestro = this.gana(this.mudo ? 0 : 1, compresor)
    this.eco = ac.createConvolver()
    this.eco.buffer = this.sala(2.8)
    this.eco.connect(this.gana(0.9, this.maestro))
    this.musica = this.gana(0, this.maestro)
    this.efectos = this.gana(0.9, this.maestro)
    this.efectos.connect(this.gana(0.12, this.eco))
    this.habla = this.gana(1.25, this.maestro)
    this.oye = ac.createAnalyser()
    this.oye.fftSize = 128
    this.oye.smoothingTimeConstant = 0.7
    this.habla.connect(this.oye)
    this.fondo()
    document.addEventListener('visibilitychange', this.visible)
  }

  private visible = () => {
    if (!this.ac) return
    if (document.hidden) void this.ac.suspend()
    else void this.ac.resume()
  }

  cerrar() {
    window.clearTimeout(this.pulso)
    window.clearTimeout(this.notas)
    document.removeEventListener('visibilitychange', this.visible)
    const ac = this.ac
    this.ac = null
    this.turno++
    if (!ac) return
    this.maestro.gain.setTargetAtTime(0, ac.currentTime, 0.25)
    window.setTimeout(() => void ac.close().catch(() => {}), 1200)
  }

  /** Lo que está sonando ahora mismo (voz o frase), por frecuencias; `null` en silencio. */
  niveles(): Uint8Array | null {
    if (!this.oye || !this.sonando) return null
    this.oye.getByteFrequencyData(this.medida)
    return this.medida
  }

  /** Mientras hace un día (otra pantalla, con su propio audio), la casa se calla. */
  dormir(si: boolean) {
    if (!this.ac) return
    this.callar()
    this.maestro.gain.setTargetAtTime(si || this.mudo ? 0 : 1, this.ac.currentTime, si ? 0.15 : 0.8)
  }

  silencio(si: boolean) {
    this.mudo = si
    if (this.ac) this.maestro.gain.setTargetAtTime(si ? 0 : 1, this.ac.currentTime, 0.12)
  }

  private gana(v: number, a: AudioNode) {
    const g = this.ac!.createGain()
    g.gain.value = v
    g.connect(a)
    return g
  }
  private ruido(seg: number, forma: (t: number) => number) {
    const ac = this.ac!
    const b = ac.createBuffer(1, Math.max(1, Math.floor(ac.sampleRate * seg)), ac.sampleRate)
    const d = b.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * forma(i / ac.sampleRate)
    return b
  }
  /** El eco de una habitación grande y vacía. */
  private sala(seg: number) {
    const ac = this.ac!
    const b = ac.createBuffer(2, ac.sampleRate * seg, ac.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c)
      let y = 0
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length
        y += ((Math.random() * 2 - 1) - y) * (0.55 - 0.42 * t)
        d[i] = y * Math.pow(1 - t, 2.6) * 0.5
      }
    }
    return b
  }

  /* ── El fondo ─────────────────────────────────────────────────────── */

  private fondo() {
    const ac = this.ac!
    const t = ac.currentTime
    this.musica.gain.linearRampToValueAtTime(0.5, t + 5)
    const f = (this.filtro = ac.createBiquadFilter())
    f.type = 'lowpass'
    f.frequency.value = 260
    f.Q.value = 1.1
    f.connect(this.musica)
    f.connect(this.gana(0.35, this.eco))
    // Re y la: graves con armónicos (el altavoz de un móvil no da 73 Hz solo).
    for (const [hz, v, tipo] of [
      [36.7, 0.2, 'sawtooth'],
      [73.4, 0.24, 'sawtooth'],
      [110, 0.12, 'sawtooth'],
      [146.8, 0.09, 'triangle'],
      [220, 0.05, 'triangle'],
    ] as [number, number, OscillatorType][])
      for (const d of [-5, 6]) {
        const o = ac.createOscillator()
        o.type = tipo
        o.frequency.value = hz
        o.detune.value = d
        o.connect(this.gana(v / 2, f))
        o.start()
      }
    // Respira: el filtro sube y baja despacio.
    const l = ac.createOscillator()
    l.frequency.value = 0.07
    l.connect(this.gana(90, f.frequency as unknown as AudioNode))
    l.start()
    // Aire de casa vacía.
    const aire = ac.createBufferSource()
    aire.buffer = this.ruido(4, () => 1)
    aire.loop = true
    const banda = ac.createBiquadFilter()
    banda.type = 'bandpass'
    banda.frequency.value = 420
    banda.Q.value = 0.5
    aire.connect(banda)
    banda.connect(this.gana(0.012, this.musica))
    aire.start()
    const latir = () => {
      if (!this.ac) return
      this.golpe(0, 0.32 + this.apretar * 0.3)
      this.golpe(0.24, 0.18 + this.apretar * 0.2)
      this.pulso = window.setTimeout(latir, 3100 - this.apretar * 1500)
    }
    this.pulso = window.setTimeout(latir, 3500)
    const sonar = () => {
      if (!this.ac) return
      this.lejos([587.3, 440, 698.5, 349.2, 466.2][Math.floor(Math.random() * 5)], 0.05)
      this.notas = window.setTimeout(sonar, 7000 + Math.random() * 7000)
    }
    this.notas = window.setTimeout(sonar, 6000)
  }
  private golpe(en: number, v: number) {
    const ac = this.ac!
    const t = ac.currentTime + en
    const o = ac.createOscillator()
    const g = ac.createGain()
    o.frequency.setValueAtTime(92, t)
    o.frequency.exponentialRampToValueAtTime(42, t + 0.16)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(v, t + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34)
    o.connect(g)
    g.connect(this.musica)
    o.start(t)
    o.stop(t + 0.4)
  }
  private lejos(hz: number, v: number, en = 0) {
    const ac = this.ac!
    const t = ac.currentTime + en
    for (const [m, k] of [
      [1, 1],
      [2.01, 0.35],
      [3.02, 0.12],
    ]) {
      const o = ac.createOscillator()
      const g = ac.createGain()
      o.frequency.value = hz * m
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(v * k, t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4 / m)
      o.connect(g)
      g.connect(this.eco)
      g.connect(this.gana(0.3, this.musica))
      o.start(t)
      o.stop(t + 2.6)
    }
  }
  tension(v: number) {
    this.apretar = Math.max(0, Math.min(1, v))
    if (this.ac) this.filtro.frequency.setTargetAtTime(230 + this.apretar * 520, this.ac.currentTime, 1.2)
  }
  /** La casa entera encendida: el zumbido se abre en un acorde mayor. */
  resolver() {
    if (!this.ac) return
    this.golpe(0, 0.9)
    ;[146.8, 220, 293.7, 370, 440, 587.3, 740].forEach((hz, i) => this.lejos(hz, 0.11, i * 0.07))
    this.tension(0.05)
  }

  /* ── Los efectos ──────────────────────────────────────────────────── */

  private chasquido(hz: number, q: number, dur: number, v: number, en = 0) {
    if (!this.ac) return
    const ac = this.ac
    const s = ac.createBufferSource()
    s.buffer = this.ruido(dur * 5, (t) => Math.exp(-t / dur))
    const f = ac.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = hz
    f.Q.value = q
    s.connect(f)
    f.connect(this.gana(v, this.efectos))
    s.start(ac.currentTime + en)
  }
  /** Un botón: tecla seca, con algo de madera. */
  clic() {
    if (!this.ac) return
    this.chasquido(2600, 1.2, 0.0035, 1.3)
    this.chasquido(420, 2.5, 0.014, 1.5, 0.004)
    this.chasquido(3400, 1.6, 0.0025, 0.6, 0.055)
  }
  /** Un diente de la rueda. */
  carraca() {
    try {
      navigator.vibrate?.(5)
    } catch {}
    this.chasquido(3100 + Math.random() * 700, 3, 0.0022, 1.15)
    this.chasquido(900, 4, 0.004, 0.5)
  }
  /** Un cohete que estalla lejos: golpe sordo y chisporroteo. */
  cohete() {
    if (!this.ac) return
    this.golpe(0, 0.55)
    this.chasquido(700, 0.7, 0.09, 0.5)
    for (let i = 0; i < 9; i++) this.chasquido(2400 + Math.random() * 2600, 2, 0.003, 0.35, 0.16 + Math.random() * 0.6)
  }
  /** Una luz: el interruptor y el zumbido de la bombilla. */
  interruptor(encender = true) {
    if (!this.ac) return
    const ac = this.ac
    this.chasquido(1700, 1.4, 0.005, 1.5)
    this.chasquido(300, 2, 0.02, 1.3, 0.006)
    if (!encender) return
    const t = ac.currentTime
    const o = ac.createOscillator()
    const g = ac.createGain()
    const f = ac.createBiquadFilter()
    o.type = 'sawtooth'
    o.frequency.value = 100
    f.type = 'highpass'
    f.frequency.value = 500
    for (const [en, v] of [
      [0, 0.0001],
      [0.03, 0.05],
      [0.07, 0.004],
      [0.12, 0.06],
      [0.19, 0.01],
      [0.24, 0.035],
      [0.9, 0.0001],
    ])
      g.gain.linearRampToValueAtTime(v, t + en)
    o.connect(f)
    f.connect(g)
    g.connect(this.efectos)
    o.start(t)
    o.stop(t + 1)
  }
  /** Cambiar de cuarto: aire que pasa. */
  paso() {
    if (!this.ac) return
    const ac = this.ac
    const t = ac.currentTime
    const s = ac.createBufferSource()
    s.buffer = this.ruido(1.1, (x) => Math.sin(Math.min(1, x / 1.1) * Math.PI) ** 2)
    const f = ac.createBiquadFilter()
    f.type = 'bandpass'
    f.Q.value = 0.8
    f.frequency.setValueAtTime(260, t)
    f.frequency.exponentialRampToValueAtTime(900, t + 0.5)
    f.frequency.exponentialRampToValueAtTime(240, t + 1.1)
    s.connect(f)
    f.connect(this.gana(0.14, this.efectos))
    s.start()
  }
  /** Mantener pulsado: algo que sube. */
  subir() {
    if (!this.ac || this.subida) return
    const ac = this.ac
    const t = ac.currentTime
    const g = this.gana(0.0001, this.efectos)
    g.gain.exponentialRampToValueAtTime(0.16, t + 1.7)
    const [o, o2] = [73.4, 110].map((hz) => {
      const x = ac.createOscillator()
      x.type = 'sawtooth'
      x.frequency.setValueAtTime(hz, t)
      x.frequency.exponentialRampToValueAtTime(hz * 4, t + 1.8)
      const f = ac.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.setValueAtTime(200, t)
      f.frequency.exponentialRampToValueAtTime(2400, t + 1.8)
      x.connect(f)
      f.connect(g)
      x.start()
      return x
    })
    this.subida = { o, o2, g }
  }
  soltar() {
    const s = this.subida
    this.subida = null
    if (!s || !this.ac) return
    const t = this.ac.currentTime
    s.g.gain.cancelScheduledValues(t)
    s.g.gain.setTargetAtTime(0.0001, t, 0.06)
    s.o.stop(t + 0.4)
    s.o2.stop(t + 0.4)
  }

  /* ── La voz ───────────────────────────────────────────────────────── */

  private bajar(url: string): Promise<AudioBuffer | null> {
    let p = this.listos.get(url)
    if (!p) {
      p = (async () => {
        try {
          const r = await fetch(url)
          if (!r.ok || !this.ac) return null
          return await this.ac.decodeAudioData(await r.arrayBuffer())
        } catch {
          return null
        }
      })()
      this.listos.set(url, p)
      void p.then((b) => b || this.listos.delete(url))
    }
    return p
  }
  private urlVoz(id: IdVoz) {
    return `/api/voz-casa?id=${encodeURIComponent(id)}&v=${this.voz}&t=4`
  }
  private urlNl(texto: string, otra = false) {
    return `/api/tts?text=${encodeURIComponent(texto)}${otra ? '&voice=5zhopMftSdRGaPYVcwKK' : ''}`
  }
  /** Se baja antes de que haga falta: al llegar, suena al momento. */
  preparar(...ids: IdVoz[]) {
    if (this.ac) for (const id of ids) void this.bajar(this.urlVoz(id))
  }
  prepararNl(texto: string, otra = false) {
    if (this.ac) void this.bajar(this.urlNl(texto, otra))
  }
  callar() {
    this.turno++
    try {
      this.sonando?.stop()
    } catch {}
    this.sonando = null
  }
  private async sonar(url: string, espera = 0): Promise<boolean> {
    this.callar()
    const mio = this.turno
    if (!this.ac) return false
    const b = await Promise.race([this.bajar(url), new Promise<null>((r) => setTimeout(() => r(null), 6000))])
    if (espera) await new Promise((r) => setTimeout(r, espera))
    const ac = this.ac
    if (!b || !ac || mio !== this.turno) return false
    const s = ac.createBufferSource()
    s.buffer = b
    s.connect(this.habla)
    this.sonando = s
    this.musica.gain.cancelScheduledValues(ac.currentTime)
    this.musica.gain.setTargetAtTime(0.15, ac.currentTime, 0.15)
    return new Promise((ok) => {
      s.onended = () => {
        if (this.sonando === s) {
          this.sonando = null
          if (this.ac) this.musica.gain.setTargetAtTime(0.5, this.ac.currentTime, 0.6)
        }
        ok(mio === this.turno)
      }
      s.start()
    })
  }
  /** Lo que dice la casa. Falso si se ha cortado o no hay voz. */
  dice(id: IdVoz, espera = 120) {
    return this.sonar(this.urlVoz(id), espera)
  }
  /** Una frase en neerlandés. */
  nl(texto: string, otra = false) {
    return this.sonar(this.urlNl(texto, otra))
  }
}
