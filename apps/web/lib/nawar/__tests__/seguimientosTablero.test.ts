import { describe, expect, test } from 'bun:test'
import { contarSeguimientos, deLaEtapa, leerEtapa } from '../seguimientosTablero'

const T = [
  { id: 'a', intentos: 0 },
  { id: 'b', intentos: 1, intento_at: '2026-12-20T10:00:00+00:00' },
  { id: 'c', intentos: 3, intento_at: '2026-12-01T10:00:00+00:00' },
  { id: 'd', intentos: 1, intento_at: '2026-12-10T10:00:00+00:00' },
  { id: 'e' },
]

describe('las etapas dentro de Contactado', () => {
  test('cuenta cada una y nadie se queda fuera', () => {
    const n = contarSeguimientos(T)
    expect(n).toEqual({ todos: 5, 0: 2, 1: 2, 2: 0, 3: 1 })
    expect(n[0] + n[1] + n[2] + n[3]).toBe(n.todos)
  })
  test('en una etapa, primero quien lleva más esperando', () => {
    expect(deLaEtapa(T, 1).map((t) => t.id)).toEqual(['d', 'b'])
  })
  test('en Todos y Sin seguimiento no se cambia el orden', () => {
    expect(deLaEtapa(T, 'todos').map((t) => t.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(deLaEtapa(T, 0).map((t) => t.id)).toEqual(['a', 'e'])
  })
  test('lo guardado raro vuelve a Todos', () => {
    expect(leerEtapa('2')).toBe(2)
    expect(leerEtapa('0')).toBe(0)
    expect(leerEtapa(null)).toBe('todos')
    expect(leerEtapa('9')).toBe('todos')
  })
})
