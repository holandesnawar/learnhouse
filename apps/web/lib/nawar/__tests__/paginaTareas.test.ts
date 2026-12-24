import { describe, expect, test } from 'bun:test'
import { diaPropuesto, losMasFlojos, lunesDe, nombreSemana } from '../paginaTareas'

describe('página Tareas', () => {
  test('semanas', () => {
    expect(lunesDe('2027-01-03')).toBe('2026-12-28')
    expect(nombreSemana('2027-01-04', '2026-12-30')).toBe('La semana que viene')
    expect(nombreSemana('2026-12-28', '2026-12-30')).toBe('Esta semana')
    expect(nombreSemana('2026-11-02', '2026-12-30')).toBe('')
    expect(diaPropuesto('2027-01-04', 'jueves')).toBe('2027-01-07')
    expect(diaPropuesto('2027-01-04', '')).toBe('2027-01-04')
  })
  test('los que más flojean, solo del 5 al 12', () => {
    const a = (logrados: number[]) => ({ estandares: Object.fromEntries(logrados.map((n) => [String(n), 'logrado' as const])) as any })
    expect(losMasFlojos([a([5, 6, 7]), a([5, 8, 9, 10, 11, 12])], 2)).toEqual([{ n: 6, logrado: 1 }, { n: 7, logrado: 1 }])
    expect(losMasFlojos([])).toEqual([])
  })
})
