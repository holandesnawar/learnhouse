import { expect, test } from 'bun:test'
import { yaTermino } from '../claseTermino'

test('la clase de hoy termina 2 horas después de empezar', () => {
  expect(yaTermino('19:00', '20:59')).toBe(false)
  expect(yaTermino('19:00', '21:00')).toBe(true)
  expect(yaTermino('de 17:30 a 18:30', '19:31')).toBe(true)
  expect(yaTermino('', '23:00')).toBe(false)
})
