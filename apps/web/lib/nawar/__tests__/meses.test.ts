import { describe, expect, test } from 'bun:test'
import { cuentaEnMes, delMes, moverMes } from '../meses'

const fijo = (id: number, desde: string, hasta = '') => ({ id, concepto: `f${id}`, categoria: 'software', importe_cents: 1000, desde, hasta, nota: '', activo: true })
const gasto = (id: number, fecha: string, extra = {}) => ({ id, fecha, categoria: 'otros', concepto: '', importe_cents: 500, nota: '', ...extra })

describe('meses de Dinero', () => {
  test('mover de mes pasa de año', () => {
    expect(moverMes('2026-12', 1)).toBe('2027-01')
    expect(moverMes('2027-01', -1)).toBe('2026-12')
  })
  test('un fijo cuenta desde que empieza y hasta su baja, incluida', () => {
    expect(cuentaEnMes(fijo(1, '2026-11'), '2026-10')).toBe(false)
    expect(cuentaEnMes(fijo(1, '2026-11', '2026-12'), '2026-12')).toBe(true)
    expect(cuentaEnMes(fijo(1, '2026-11', '2026-12'), '2027-01')).toBe(false)
  })
  test('el papel de un fijo no suma y deja de faltar', () => {
    const d = delMes(
      [gasto(1, '2026-12-03'), gasto(2, '2026-12-05', { fijo_id: 1, tiene_archivo: true }), gasto(3, '2026-11-05', { fijo_id: 2, tiene_archivo: true })] as any,
      [fijo(1, '2026-10'), fijo(2, '2026-10')] as any,
      '2026-12'
    )
    expect(d.total).toBe(2500)
    expect(d.sueltos.map((g) => g.id)).toEqual([1])
    expect(d.fijos.map((x) => x.papel?.id ?? null)).toEqual([2, null])
    expect(d.sinPapel).toBe(2)
  })
})
