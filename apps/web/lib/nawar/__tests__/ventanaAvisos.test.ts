import { describe, expect, test } from 'bun:test'
import { leerEstado, tocaVentana, trasEnsenarla, MAX_VECES } from '../ventanaAvisos'

const DIA = 24 * 3600 * 1000

describe('la ventana de los avisos', () => {
  test('sale al entrar, a los 3 días, a la semana y ya no más', () => {
    let e = leerEstado(null)
    let t = 1_000_000
    expect(tocaVentana(e, t)).toBe(true)
    e = trasEnsenarla(e, t)
    expect(tocaVentana(e, t + 2 * DIA)).toBe(false)
    t += 3 * DIA
    expect(tocaVentana(e, t)).toBe(true)
    e = trasEnsenarla(e, t)
    expect(tocaVentana(e, t + 6 * DIA)).toBe(false)
    t += 7 * DIA
    expect(tocaVentana(e, t)).toBe(true)
    e = trasEnsenarla(e, t)
    expect(e.veces).toBe(MAX_VECES)
    expect(tocaVentana(e, t + 365 * DIA)).toBe(false)
  })

  test('lo guardado roto vale como nunca vista', () => {
    expect(leerEstado('{roto')).toEqual({ veces: 0, siguiente: 0 })
    expect(leerEstado(JSON.stringify({ veces: 2, siguiente: 5 }))).toEqual({ veces: 2, siguiente: 5 })
  })
})
