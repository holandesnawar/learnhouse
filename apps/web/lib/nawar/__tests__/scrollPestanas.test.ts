import { describe, expect, test } from 'bun:test'
import { destinoSiCabe, guardarPosicion, limpiarRuta, posicionDe } from '../scrollPestanas'

describe('scroll de las pestañas', () => {
  test('guarda por ruta, sin barra final ni parámetros', () => {
    guardarPosicion('/communities/', 420.4)
    expect(posicionDe('/communities?x=1')).toBe(420)
    expect(posicionDe('/otra')).toBe(0)
    expect(limpiarRuta('')).toBe('/')
  })
  test('espera a que la página sea larga', () => {
    expect(destinoSiCabe(800, 1000, 700)).toBeNull()
    expect(destinoSiCabe(800, 2000, 700)).toBe(800)
    expect(destinoSiCabe(0, 100, 700)).toBe(0)
  })
})
