/**
 * Cuándo es la próxima clase semanal, dicho como lo diría una persona.
 *
 * Vive aparte del banner para poder probarlo: es aritmética de fechas y ahí es
 * donde se cuelan los fallos tontos (el "hoy mismo", el cambio de mes).
 */

import { yaTermino } from '@/lib/nawar/claseTermino'

export const WEEKDAYS = [
  { value: '1', label: 'Lunes' },
  { value: '2', label: 'Martes' },
  { value: '3', label: 'Miércoles' },
  { value: '4', label: 'Jueves' },
  { value: '5', label: 'Viernes' },
  { value: '6', label: 'Sábado' },
  { value: '0', label: 'Domingo' },
]

/** "Jueves 7 de agosto" (sin la coma que mete el formato del navegador). */
export function humanDate(d: Date): string {
  const text = d
    .toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
    .replace(',', '')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** AAAA-MM-DD de un día, en hora local. */
function isoLocal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Los días de la semana del recuadro: «4» (jueves) o «1,5» (lunes y
 *  viernes). Números del 0 (domingo) al 6, sin repetir. */
export function diasDelRecuadro(weekday: string | null | undefined): number[] {
  const dias = String(weekday ?? '')
    .split(/[,\s]+/)
    .filter((x) => /^[0-6]$/.test(x))
    .map(Number)
  return Array.from(new Set(dias))
}

/** «Lunes», «Lunes y viernes», «Lunes, miércoles y viernes». */
export function nombreDeDias(weekday: string | null | undefined): string {
  const orden = (d: number) => (d + 6) % 7
  const nombres = diasDelRecuadro(weekday)
    .sort((a, b) => orden(a) - orden(b))
    .map((d) => WEEKDAYS.find((w) => w.value === String(d))!.label)
  if (nombres.length <= 1) return nombres[0] || ''
  const ultimo = nombres.pop()!.toLowerCase()
  return `${nombres.map((n, i) => (i ? n.toLowerCase() : n)).join(', ')} y ${ultimo}`
}

function sumarDias(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00`)
  d.setDate(d.getDate() + n)
  return isoLocal(d)
}

const esFecha = (f: string) => /^\d{4}-\d{2}-\d{2}$/.test(f || '')

/**
 * Los días en que se da la clase, sacados de las sesiones ya creadas
 * (13/12/2026, Spreek Club: "cuando se termina la del lunes sale que la
 * siguiente es el lunes que viene, cuando debería ser el viernes… sin yo
 * tener que cambiarlo"). Solo cuenta si la clase se da MÁS de un día a la
 * semana: un día que sale 2 veces o más en las últimas 5 semanas y alguna en
 * las 2 últimas. Una clase de un día a la semana no aprende nada (así un
 * cambio de día no deja la franja diciendo el día viejo).
 */
export function diasAprendidos(semanas: string[], desde: string): number[] {
  const hace35 = sumarDias(desde, -35)
  const hace14 = sumarDias(desde, -14)
  const cuenta = new Map<number, { n: number; reciente: boolean }>()
  for (const f of semanas) {
    if (!esFecha(f) || f < hace35 || f >= desde) continue
    const dia = new Date(`${f}T12:00:00`).getDay()
    const c = cuenta.get(dia) || { n: 0, reciente: false }
    c.n += 1
    if (f >= hace14) c.reciente = true
    cuenta.set(dia, c)
  }
  const dias = Array.from(cuenta.entries())
    .filter(([, c]) => c.n >= 2 && c.reciente)
    .map(([d]) => d)
  return dias.length >= 2 ? dias : []
}

/** La próxima vez (AAAA-MM-DD) que cae alguno de esos días, desde `desde`. */
function proximoDia(dias: number[], desde: string): string {
  if (!dias.length) return ''
  const base = new Date(`${desde}T12:00:00`).getDay()
  const salto = Math.min(...dias.map((d) => (d - base + 7) % 7))
  return sumarDias(desde, salto)
}

function horaLocal(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())}`
}

/**
 * La fecha (AAAA-MM-DD) de la próxima clase, o '' si no se sabe.
 * - Si la de hoy ya ha terminado (2 h después de su hora, `horario`), se
 *   cuenta desde mañana: al acabar la del lunes ya sale la siguiente.
 * - Una fecha concreta puesta a mano (y no pasada) manda sobre los días de la
 *   semana; una sesión creada antes que ella, también.
 * - Si no, la más cercana entre las sesiones creadas y los días de la clase:
 *   los que se ven en las sesiones de las últimas semanas (`diasAprendidos`)
 *   y, si no hay ninguna sesión creada por delante, los del recuadro («1,5»).
 */
export function proximaFecha(
  weekday: string,
  exactDate: string,
  today: Date = new Date(),
  semanas: string[] = [],
  horario: string = '',
  /** Días sin clase (vacaciones). Solo saltan los días que se REPITEN: una
   *  fecha escrita a mano o una sesión creada se dan aunque caigan dentro. */
  cerrado: (dia: string) => boolean = () => false
): string {
  const hoy = isoLocal(today)
  const desde = horario && yaTermino(horario, horaLocal(today)) ? sumarDias(hoy, 1) : hoy
  const siguienteSesion = semanas.filter((f) => esFecha(f) && f >= desde).sort()[0] || ''
  const exacta = exactDate ? exactDate.slice(0, 10) : ''
  // Una fecha concreta escrita en el recuadro manda (19/12/2026, «pongo la
  // fecha, guardo y se queda la antigua»): antes ganaba una sesión creada
  // antes y la fecha que se acababa de poner no salía.
  if (esFecha(exacta) && exacta >= desde) return exacta
  // Con sesiones creadas por delante, el día del recuadro no cuenta (16/11:
  // decía un día distinto del de las sesiones); los aprendidos, sí.
  const delRecuadro = siguienteSesion ? [] : diasDelRecuadro(weekday)
  const dias = Array.from(new Set([...delRecuadro, ...diasAprendidos(semanas, desde)]))
  let repetida = proximoDia(dias, desde)
  for (let i = 0; repetida && cerrado(repetida) && i < 60; i++) repetida = proximoDia(dias, sumarDias(repetida, 1))
  if (repetida && cerrado(repetida)) repetida = ''
  return [siguienteSesion, repetida].filter(Boolean).sort()[0] || ''
}

/** Cuándo es la próxima clase, dicho como una persona («Viernes 18 de
 *  diciembre»), o `fallback` si no se sabe. Ver `proximaFecha`. */
export function nextBroadcastLabel(
  weekday: string,
  exactDate: string,
  fallback: string,
  today: Date = new Date(),
  semanas: string[] = [],
  horario: string = '',
  cerrado?: (dia: string) => boolean
): string {
  const f = proximaFecha(weekday, exactDate, today, semanas, horario, cerrado)
  return f ? humanDate(new Date(`${f}T12:00:00`)) : fallback
}

const MESES: Record<string, number> = {
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8,
  septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
}

/** "SEPTIEMBRE - 2026" → { anio: 2026, mes: 9 }. null si el nombre no es un mes con su año. */
export function mesDelCapitulo(nombre: string | null | undefined): { anio: number; mes: number } | null {
  const texto = (nombre || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const m = texto.match(/([a-z]+)\s*[-–—·/,]?\s*(\d{4})/)
  if (!m || !MESES[m[1]]) return null
  return { anio: Number(m[2]), mes: MESES[m[1]] }
}

/**
 * Las sesiones grabadas de la clase semanal van en un capítulo por mes
 * ("SEPTIEMBRE - 2026"). Un mes que ya ha pasado y se quedó SIN ninguna
 * grabación no se enseña (usuario, 11/10/2026: "quita septiembre, ya
 * pasó"): es una caja vacía que dice "0 actividades". El capítulo sigue en
 * el editor del curso; solo deja de verse aquí. El mes en curso, los que
 * vienen y cualquier capítulo que no sea un mes se enseñan siempre.
 */
export function sesionesVisibles<T extends { name?: string | null; activities?: unknown[] | null }>(
  capitulos: T[],
  hoy: Date = new Date()
): T[] {
  const ahora = hoy.getFullYear() * 12 + hoy.getMonth() + 1
  return capitulos.filter((c) => {
    if ((c.activities?.length || 0) > 0) return true
    const mes = mesDelCapitulo(c.name)
    return !mes || mes.anio * 12 + mes.mes >= ahora
  })
}
