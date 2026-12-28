import { describe, expect, it } from 'bun:test'
import { repartir, textoPlan } from '../plazosNuestros'

describe('los plazos con nosotros', () => {
  it('el primero más alto y los demás iguales', () => {
    expect(repartir(79700, 4, 30000)).toEqual([30000, 16567, 16567, 16566])
    expect(textoPlan(repartir(79700, 4, 30000))).toBe('300 € hoy y 3 pagos de 165,67 € (797 €)')
    expect(textoPlan(repartir(79700, 2, 40000))).toBe('400 € hoy y 1 pago de 397 € (797 €)')
  })
  it('sin primero, todos iguales, y nunca se pierde un céntimo', () => {
    expect(textoPlan(repartir(79700, 3))).toBe('3 pagos de 265,67 € (797 €)')
    for (const [t, n, p] of [[79700, 5, 30000], [49700, 3, 0], [79700, 5, 40000]]) expect(repartir(t, n, p).reduce((a, b) => a + b, 0)).toBe(t)
  })
})
