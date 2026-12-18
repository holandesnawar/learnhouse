import { describe, expect, test } from 'bun:test'
import { CONSEJOS, consejo, textoCargando } from '../cargandoApp'

describe('pantalla de carga de la app', () => {
  test('el texto según la sección', () => {
    expect(textoCargando('/course/abc')).toBe('Cargando tu formación…')
    expect(textoCargando('/community/x')).toBe('Cargando la comunidad…')
    expect(textoCargando('/sala/x')).toBe('Cargando tu clase…')
    expect(textoCargando('/')).toBe('Cargando tu escuela…')
  })
  test('nunca repite el consejo de antes', () => {
    for (let a = 0; a < CONSEJOS.length; a++) for (const z of [0, 0.3, 0.99]) {
      const n = consejo(a, z)
      expect(n).not.toBe(a)
      expect(n).toBeGreaterThanOrEqual(0)
      expect(n).toBeLessThan(CONSEJOS.length)
    }
  })
})
