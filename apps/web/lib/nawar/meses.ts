/** Meses «AAAA-MM» para las páginas de Dinero (28/12/2026). Puro, con test. */
import type { Gasto, GastoFijo } from '@services/stats/school'

export const mesDe = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`

export function moverMes(mes: string, n: number): string {
  const [y, m] = mes.split('-').map(Number)
  return mesDe(new Date(y, m - 1 + n, 1, 12))
}

/** «diciembre de 2026». */
export const nombreMes = (mes: string) => new Date(`${mes}-01T12:00:00`).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
export const mesCorto = (mes: string) => new Date(`${mes}-01T12:00:00`).toLocaleDateString('es-ES', { month: 'short' }).replace('.', '')

/** El gasto fijo cuenta en ese mes (la misma regla que `fijo_activo` en la API). */
export const cuentaEnMes = (f: Pick<GastoFijo, 'desde' | 'hasta'>, mes: string) => !!f.desde && f.desde.slice(0, 7) <= mes && (!f.hasta || f.hasta.slice(0, 7) >= mes)

/** Lo de un mes: los fijos, cada uno con su papel si lo tiene, y los sueltos. El
 *  papel de un fijo no suma: el fijo ya cuenta solo. */
export function delMes(gastos: Gasto[], fijos: GastoFijo[], mes: string) {
  const suyos = gastos.filter((g) => (g.fecha || '').startsWith(mes))
  const lista = fijos.filter((f) => cuentaEnMes(f, mes)).map((f) => ({ fijo: f, papel: suyos.find((g) => g.fijo_id === f.id && g.tiene_archivo) || suyos.find((g) => g.fijo_id === f.id) || null }))
  const sueltos = suyos.filter((g) => !g.fijo_id)
  return {
    fijos: lista,
    sueltos,
    papeles: suyos.filter((g) => g.fijo_id),
    total: lista.reduce((t, x) => t + x.fijo.importe_cents, 0) + sueltos.reduce((t, g) => t + g.importe_cents, 0),
    sinPapel: lista.filter((x) => !x.papel?.tiene_archivo).length + sueltos.filter((g) => g.id && !g.tiene_archivo).length,
  }
}
