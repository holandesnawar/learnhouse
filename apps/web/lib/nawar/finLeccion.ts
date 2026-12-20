import { splitActivityName, videoDeLeccion } from '@/lib/course/formacionProgress'

/**
 * ¿Al pulsar «Siguiente» se termina una lección? (20/12/2026, usuario: «el final
 * que celebre de la lección con los puntos ganados»).
 *
 * Las clases de la formación se llaman «1.1 Samenvatting», «1.2 Flashcards»…
 * y el vídeo «1 - Video | Jezelf voorstellen». Una lección termina cuando la
 * clase de ahora lleva un número de lección («1.x») y la siguiente es de otra
 * lección, de otro capítulo, o no hay siguiente.
 *
 * Puntos: 1 por cada clase hecha de esa lección (la regla de los puntos), sin
 * el Werkboek ni los PDF (no cuentan, igual que en el servidor). Puro, con test.
 */
export interface ClaseLike {
  id: number
  name?: string
  activity_type?: string
}
export interface CapituloLike {
  name?: string
  activities?: ClaseLike[]
}
export interface FinLeccion {
  numero: string
  titulo: string
  modulo: string
  partes: number
  hechas: number
  faltan: string[]
  siguiente: string
}

export function numeroDe(nombre?: string): string {
  return splitActivityName(nombre || '').number || videoDeLeccion(nombre || '')
}

function cuenta(c: ClaseLike): boolean {
  if (/werkboek/i.test(c.name || '')) return false
  if (c.activity_type === 'TYPE_DOCUMENT') return false
  return true
}

function nombreModulo(cap?: string): string {
  const m = /module\s*(\d+)\s*[-–—:]\s*(.+)$/i.exec(cap || '')
  if (!m) return cap || ''
  const t = m[2].trim().toLowerCase().replace(/(^|[\s&])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())
  return `Módulo ${m[1]} · ${t}`
}

export function finDeLeccion(
  capitulos: CapituloLike[],
  actualId: number,
  hechas: Set<number>,
): FinLeccion | null {
  for (const cap of capitulos || []) {
    const clases = cap.activities || []
    const i = clases.findIndex((c) => c.id === actualId)
    if (i < 0) continue
    const actual = clases[i]
    const n = splitActivityName(actual.name || '').number
    if (!n) return null
    const sig = clases[i + 1]
    if (sig && numeroDe(sig.name) === n) return null
    const deLaLeccion = clases.filter((c) => numeroDe(c.name) === n)
    const cuentan = deLaLeccion.filter(cuenta)
    const hecha = (c: ClaseLike) => c.id === actualId || hechas.has(c.id)
    const video = deLaLeccion.find((c) => videoDeLeccion(c.name || ''))
    const titulo = video ? (video.name || '').split('|').slice(1).join('|').trim() : ''
    return {
      numero: n,
      titulo,
      modulo: nombreModulo(cap.name),
      partes: cuentan.length,
      hechas: cuentan.filter(hecha).length,
      faltan: cuentan
        .filter((c) => !hecha(c))
        .map((c) => (videoDeLeccion(c.name || '') ? 'Vídeo' : splitActivityName(c.name || '').label)),
      siguiente: sig ? (numeroDe(sig.name) ? `Lección ${numeroDe(sig.name)}` : sig.name || '') : '',
    }
  }
  return null
}
