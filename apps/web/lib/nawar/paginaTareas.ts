/** Lo puro de la página «Tareas» (24/12/2026), con test. */
import type { FilaProgresoTareas } from '@services/tareas/tareas'

const dia = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00Z`)
const iso = (d: Date) => d.toISOString().slice(0, 10)

export function lunesDe(fecha: string): string {
  const d = dia(fecha)
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7))
  return iso(d)
}

export function sumarDias(fecha: string, n: number): string {
  const d = dia(fecha)
  d.setUTCDate(d.getUTCDate() + n)
  return iso(d)
}

export function nombreSemana(lunes: string, hoy: string): string {
  const este = lunesDe(hoy)
  if (lunes === este) return 'Esta semana'
  if (lunes === sumarDias(este, 7)) return 'La semana que viene'
  if (lunes === sumarDias(este, -7)) return 'La semana pasada'
  return ''
}

const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
/** El día propuesto para crear la sesión: el de siempre, dentro de esa semana. */
export function diaPropuesto(lunes: string, habitual: string): string {
  return sumarDias(lunes, Math.max(0, DIAS.indexOf(habitual)))
}

/** Los estándares que menos alumnos tienen logrados, para elegir la próxima tarea. */
export function losMasFlojos(alumnos: Pick<FilaProgresoTareas, 'estandares'>[], cuantos = 3): { n: number; logrado: number }[] {
  if (!alumnos.length) return []
  return Array.from({ length: 8 }, (_, i) => i + 5) // del 5 al 12: los que se trabajan con las tareas
    .map((n) => ({ n, logrado: alumnos.filter((a) => a.estandares[String(n)] === 'logrado').length }))
    .sort((a, b) => a.logrado - b.logrado || a.n - b.n)
    .slice(0, cuantos)
}
