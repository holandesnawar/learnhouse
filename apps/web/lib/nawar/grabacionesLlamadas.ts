/**
 * Grabaciones de llamadas (13/12/2026): los filtros de la página, puros.
 * Las fechas se cuentan en hora de Países Bajos, de lunes a domingo.
 */

export type Periodo = 'semana' | 'pasada' | 'mes' | 'todo' | 'fechas'

export interface Filtros {
  periodo: Periodo
  desde: string // AAAA-MM-DD (solo con 'fechas')
  hasta: string
  q: string
  closer: number // 0 = todos
  grabacion: 'todas' | 'sin' | 'con'
}

export const FILTROS_DE_SERIE: Filtros = { periodo: 'semana', desde: '', hasta: '', q: '', closer: 0, grabacion: 'todas' }

const ZONA = 'Europe/Amsterdam'

/** AAAA-MM-DD de un instante, en hora de Países Bajos. */
export function diaNL(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d)
}

function sumarDias(dia: string, n: number): string {
  const [a, m, d] = dia.split('-').map(Number)
  const f = new Date(Date.UTC(a, m - 1, d + n))
  return f.toISOString().slice(0, 10)
}

function lunesDe(dia: string): string {
  const [a, m, d] = dia.split('-').map(Number)
  const semana = new Date(Date.UTC(a, m - 1, d)).getUTCDay() // 0 = domingo
  return sumarDias(dia, -((semana + 6) % 7))
}

/** [desde, hasta] (los dos incluidos) del periodo; '' = sin límite. */
export function rango(f: Filtros, hoy: Date = new Date()): [string, string] {
  const d = diaNL(hoy)
  if (f.periodo === 'semana') {
    const l = lunesDe(d)
    return [l, sumarDias(l, 6)]
  }
  if (f.periodo === 'pasada') {
    const l = sumarDias(lunesDe(d), -7)
    return [l, sumarDias(l, 6)]
  }
  if (f.periodo === 'mes') return [d.slice(0, 8) + '01', d]
  if (f.periodo === 'fechas') return [f.desde || '', f.hasta || '']
  return ['', '']
}

function sinAcentos(t: string): string {
  return (t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export function filtrar<T extends { inicio: string; nombre: string; email: string; closer_id: number; url: string }>(
  llamadas: T[],
  f: Filtros,
  hoy: Date = new Date()
): T[] {
  const [desde, hasta] = rango(f, hoy)
  const q = sinAcentos(f.q.trim())
  return llamadas.filter((l) => {
    const dia = diaNL(l.inicio)
    if (desde && dia < desde) return false
    if (hasta && dia > hasta) return false
    if (f.closer && l.closer_id !== f.closer) return false
    if (f.grabacion === 'sin' && l.url) return false
    if (f.grabacion === 'con' && !l.url) return false
    if (q && !sinAcentos(`${l.nombre} ${l.email}`).includes(q)) return false
    return true
  })
}

/** Por día, el más reciente arriba: [[AAAA-MM-DD, llamadas]]. */
export function porDia<T extends { inicio: string }>(llamadas: T[]): [string, T[]][] {
  const grupos = new Map<string, T[]>()
  for (const l of [...llamadas].sort((a, b) => (a.inicio < b.inicio ? 1 : -1))) {
    const d = diaNL(l.inicio)
    if (!grupos.has(d)) grupos.set(d, [])
    grupos.get(d)!.push(l)
  }
  return Array.from(grupos.entries())
}

/** «Hoy», «Ayer» o «Jueves 11 de diciembre». */
export function nombreDelDia(dia: string, hoy: Date = new Date()): string {
  const d = diaNL(hoy)
  if (dia === d) return 'Hoy'
  if (dia === sumarDias(d, -1)) return 'Ayer'
  const [a, m, dd] = dia.split('-').map(Number)
  const t = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(a, m - 1, dd, 12))
  )
  return t.charAt(0).toUpperCase() + t.slice(1)
}

export function horaNL(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('es-ES', { timeZone: ZONA, hour: '2-digit', minute: '2-digit' }).format(d)
}
