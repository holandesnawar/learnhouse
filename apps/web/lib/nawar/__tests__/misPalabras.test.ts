import { describe, expect, test } from 'bun:test'
import { cuandoVuelve, pasosHechos } from '../misPalabras'

describe('mis palabras', () => {
  test('cuándo vuelve', () => {
    expect(cuandoVuelve('2026-12-20', '2026-12-20')).toBe('Hoy')
    expect(cuandoVuelve('2026-12-19', '2026-12-20')).toBe('Hoy')
    expect(cuandoVuelve('2026-12-21', '2026-12-20')).toBe('Mañana')
    expect(cuandoVuelve('2026-12-23', '2026-12-20')).toBe('En 3 días')
  })
  test('pasos', () => {
    expect(pasosHechos(2)).toBe(2)
    expect(pasosHechos(9)).toBe(4)
  })
})
