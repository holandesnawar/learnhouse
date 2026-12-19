/**
 * El repaso diario de 5 minutos (20/12/2026).
 *
 * Diez preguntas cada día, sacadas SOLO de lo que el alumno ya ha visto en la
 * formación (`courseData.ts`), sin inventar nada:
 * - hasta 3 ejercicios de la práctica (Oefening) que falló la última vez;
 * - palabras de sus lecciones, unas de español → neerlandés («¿Cómo se
 *   dice…?») y otras de oído (suena la palabra y elige qué significa). Las que
 *   falla en el propio repaso vuelven antes (`memoria`, la guarda el servidor);
 * - 2 frases para decir en voz alta: se graba, se escucha y la compara con la
 *   versión correcta.
 *
 * El mismo día salen las mismas preguntas (semilla = día + alumno): recargar
 * no cambia el repaso.
 */
import type { ExerciseItem, Lesson, PhraseItem, VocabularyItem } from '@/lib/exercises-app/types'

export type PreguntaRepaso =
  | { tipo: 'elegir'; id: string; enunciado: string; opciones: string[]; correcta: string; nl?: string; leccion: string; explicacion?: string }
  | { tipo: 'oir'; id: string; nl: string; opciones: string[]; correcta: string; leccion: string }
  | { tipo: 'decir'; id: string; es: string; nl: string; leccion: string }

export type MemoriaRepaso = Record<string, { mal?: number; bien?: number; ultima?: string }>

export const TOTAL_PREGUNTAS = 10
const DECIR = 2
const EJERCICIOS = 3

/* ── Azar con semilla ─────────────────────────────────────────────────────── */

function hash(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function azar(semilla: string): () => number {
  let a = hash(semilla)
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Lo de fuera del paréntesis, sin mayúsculas ni signos: dos opciones con el
 *  mismo «núcleo» («buenas noches (desde las 18:00)» y «buenas noches (para
 *  dormir)») confunden, así que nunca salen juntas. */
export function nucleo(t: string): string {
  return t
    .replace(/\(.*?\)/g, ' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9ñ ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function mezclar<T>(lista: T[], r: () => number): T[] {
  const a = [...lista]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/* ── Lo que hay en cada lección ───────────────────────────────────────────── */

/** «de fles» una sola vez, aunque el artículo venga también dentro de `dutch`. */
export function palabraNl(v: Pick<VocabularyItem, 'article' | 'dutch'>): string {
  const d = (v.dutch || '').trim()
  const a = (v.article || '').trim()
  if (!a || d.toLowerCase().startsWith(a.toLowerCase() + ' ') || d.toLowerCase() === a.toLowerCase()) return d
  return `${a} ${d}`
}

function vocabDe(l: Lesson): VocabularyItem[] {
  const out: VocabularyItem[] = []
  for (const b of l.blocks) if (b.type === 'vocabulary') out.push(...b.items)
  return out.filter((v) => v.dutch && v.spanish)
}

function frasesDe(l: Lesson): PhraseItem[] {
  const out: PhraseItem[] = []
  for (const b of l.blocks) if (b.type === 'phrases') out.push(...b.items)
  // Frases cortas: para decirlas de memoria en voz alta.
  return out.filter((p) => p.dutch && p.spanish && p.dutch.split(/\s+/).length <= 9)
}

function practicaDe(l: Lesson): ExerciseItem[] {
  const out: ExerciseItem[] = []
  for (const b of l.blocks) if (b.type === 'practice') out.push(...b.exercises)
  return out
}

/** Las lecciones que ha tocado: alguna sección con intento guardado
 *  (`${lessonId}-${seccion}`) o la lección terminada. Sin nada, la primera. */
export function leccionesVistas(lecciones: Lesson[], claves: string[]): Lesson[] {
  const vistas = lecciones.filter((l) => claves.some((k) => k === l.id || k.startsWith(l.id + '-')))
  if (vistas.length) return vistas
  return lecciones.length ? [lecciones[0]] : []
}

/** Un ejercicio de la práctica que se puede hacer tocando una opción. */
function comoPregunta(e: ExerciseItem, leccion: string): PreguntaRepaso | null {
  if (e.type === 'true_false') {
    const c = String(e.correctAnswer || '').toLowerCase()
    if (c !== 'verdadero' && c !== 'falso') return null
    return {
      tipo: 'elegir',
      id: `e:${e.id}`,
      enunciado: e.prompt,
      opciones: ['Verdadero', 'Falso'],
      correcta: c === 'verdadero' ? 'Verdadero' : 'Falso',
      leccion,
      explicacion: e.explanation,
    }
  }
  if ((e.type === 'multiple_choice' || e.type === 'fill_blank') && e.options?.length && e.options.includes(e.correctAnswer)) {
    return { tipo: 'elegir', id: `e:${e.id}`, enunciado: e.prompt, opciones: e.options, correcta: e.correctAnswer, leccion, explicacion: e.explanation }
  }
  return null
}

/** Cuánto le toca volver a una pregunta: lo fallado primero, lo nuevo
 *  después y lo que ya sabe (acertado varias veces), al final. */
function prioridad(id: string, memoria: MemoriaRepaso): number {
  const m = memoria[id]
  if (!m) return 1
  const mal = m.mal || 0
  const bien = m.bien || 0
  if (mal > bien) return 3 + (mal - bien)
  if (bien >= 3 && bien > mal * 2) return 0
  return 0.5
}

export function armarRepaso(opts: {
  lecciones: Lesson[]
  vistas: Lesson[]
  /** Los enunciados de los ejercicios que falló la última vez. */
  fallados: string[]
  memoria: MemoriaRepaso
  semilla: string
}): PreguntaRepaso[] {
  const r = azar(opts.semilla)
  const { vistas, memoria } = opts
  if (!vistas.length) return []

  // 1) Ejercicios de la práctica que falló.
  const falladosSet = new Set(opts.fallados)
  const ejercicios: PreguntaRepaso[] = []
  for (const l of vistas) {
    for (const e of practicaDe(l)) {
      if (!falladosSet.has(e.prompt)) continue
      const p = comoPregunta(e, l.title)
      if (p) ejercicios.push(p)
    }
  }
  const elegidosEj = mezclar(ejercicios, r)
    .sort((a, b) => prioridad(b.id, memoria) - prioridad(a.id, memoria))
    .slice(0, EJERCICIOS)

  // 2) Palabras de sus lecciones (las últimas pesan un poco más).
  const todas: { v: VocabularyItem; leccion: string; peso: number }[] = []
  vistas.forEach((l, i) => {
    for (const v of vocabDe(l)) todas.push({ v, leccion: l.title, peso: i / Math.max(1, vistas.length) })
  })
  const vistasIds = new Set<string>()
  const unicas = todas.filter((x) => {
    const k = palabraNl(x.v).toLowerCase()
    if (vistasIds.has(k)) return false
    vistasIds.add(k)
    return true
  })
  const nPalabras = TOTAL_PREGUNTAS - DECIR - elegidosEj.length
  const ordenadas = mezclar(unicas, r).sort(
    (a, b) => prioridad(`v:${b.v.id}`, memoria) + b.peso * 0.4 - (prioridad(`v:${a.v.id}`, memoria) + a.peso * 0.4),
  )
  const palabras: PreguntaRepaso[] = []
  for (const x of ordenadas) {
    if (palabras.length >= nPalabras) break
    const nl = palabraNl(x.v)
    // Opciones de las mismas lecciones; ninguna que se escriba igual.
    const otras = mezclar(
      unicas.filter((o) => o.v.id !== x.v.id),
      r,
    )
    const deOir = palabras.length % 2 === 1
    if (deOir) {
      const opciones = [x.v.spanish]
      for (const o of otras) {
        if (opciones.length >= 4) break
        if (!opciones.some((s) => nucleo(s) === nucleo(o.v.spanish))) opciones.push(o.v.spanish)
      }
      if (opciones.length < 3) continue
      palabras.push({ tipo: 'oir', id: `v:${x.v.id}`, nl, opciones: mezclar(opciones, r), correcta: x.v.spanish, leccion: x.leccion })
    } else {
      const opciones = [nl]
      for (const o of otras) {
        if (opciones.length >= 4) break
        const on = palabraNl(o.v)
        if (!opciones.some((s) => nucleo(s) === nucleo(on))) opciones.push(on)
      }
      if (opciones.length < 3) continue
      palabras.push({
        tipo: 'elegir',
        id: `v:${x.v.id}`,
        enunciado: `¿Cómo se dice «${x.v.spanish}»?`,
        opciones: mezclar(opciones, r),
        correcta: nl,
        nl,
        leccion: x.leccion,
      })
    }
  }

  // 3) Dos frases para decir en voz alta.
  const frases: { p: PhraseItem; leccion: string }[] = []
  for (const l of vistas) for (const p of frasesDe(l)) frases.push({ p, leccion: l.title })
  const decir: PreguntaRepaso[] = mezclar(frases, r)
    .sort((a, b) => prioridad(`f:${b.p.id}`, memoria) - prioridad(`f:${a.p.id}`, memoria))
    .slice(0, DECIR)
    .map((x) => ({ tipo: 'decir', id: `f:${x.p.id}`, es: x.p.spanish, nl: x.p.dutch, leccion: x.leccion }))

  // Ejercicios y palabras mezclados; las frases para decir, al final.
  return [...mezclar([...elegidosEj, ...palabras], r), ...decir]
}

/** Las frases para decir en voz alta al final de una lección: las primeras
 *  cortas de la lección, siempre las mismas para esa lección. */
export function frasesParaDecir(frases: PhraseItem[], cuantas = 2, semilla = ''): PhraseItem[] {
  const cortas = frases.filter((p) => p.dutch && p.spanish && p.dutch.split(/\s+/).length <= 9)
  return mezclar(cortas, azar(semilla || cortas.map((p) => p.id).join())).slice(0, cuantas)
}
