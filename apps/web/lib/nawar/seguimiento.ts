/**
 * Seguimiento (28/12/2026): en qué orden sale cada alumno, qué entra en cada filtro
 * y cómo se dice el día de un paso. Puras, con test.
 */
import type { AlumnoMesa, EstadoComoVa } from '@services/equipo/equipo'

export type FiltroMesa = 'todos' | 'atencion' | 'regular' | 'bien' | 'hoy'
const ORDEN: Record<EstadoComoVa, number> = { atencion: 0, regular: 1, nuevo: 2, bien: 3, pausa: 4, terminado: 5 }
type Uno = Pick<AlumnoMesa, 'nombre' | 'como_va' | 'pasos'>

/** Primero lo vencido; luego, quien peor va; dentro, por nombre. */
export const porUrgencia = (a: Uno, b: Uno) =>
  Number(b.pasos.some((p) => p.vencido)) - Number(a.pasos.some((p) => p.vencido)) ||
  ORDEN[a.como_va.estado] - ORDEN[b.como_va.estado] ||
  a.nombre.localeCompare(b.nombre, 'es')

export const enElFiltro = (a: Uno, f: FiltroMesa, hoy: string) => (f === 'todos' ? true : f === 'hoy' ? a.pasos.some((p) => p.dia <= hoy) : a.como_va.estado === f)

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic']
const dia = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}
/** «Hoy», «Mañana», «Viernes», «12 ene»; si se pasó, «Era para ayer». */
export function cuandoToca(iso: string, hoy: string): string {
  const n = Math.round((dia(iso) - dia(hoy)) / 86400000)
  const f = new Date(dia(iso))
  const corto = `${f.getUTCDate()} ${MESES[f.getUTCMonth()]}`
  if (n < 0) return n === -1 ? 'Era para ayer' : `Era para el ${corto}`
  if (n === 0) return 'Hoy'
  if (n === 1) return 'Mañana'
  const nombre = DIAS[f.getUTCDay()]
  return n < 7 ? nombre[0].toUpperCase() + nombre.slice(1) : corto
}
/** El mismo día dentro de `n` días. */
export const enDias = (hoy: string, n: number) => new Date(dia(hoy) + n * 86400000).toISOString().slice(0, 10)
