import { describe, expect, test } from 'bun:test'
import { conPrimera, leerEstado, tocaVentana, trasEnsenarla, MAX_VECES } from '../ventanaAvisos'

const DIA = 24 * 3600 * 1000
const HORA = 3600 * 1000

describe('la ventana de los avisos', () => {
  test('al entrar no sale; al volver pasadas unas horas, a los 3 días, a la semana y ya no más', () => {
    let t = 1_000_000
    let e = conPrimera(leerEstado(null), t)
    expect(tocaVentana(e, t)).toBe(false)
    expect(tocaVentana(e, t + 5 * HORA)).toBe(false)
    t += 6 * HORA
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

  test('sin la primera vez apuntada, no sale', () => {
    expect(tocaVentana(leerEstado(null), 10 * DIA)).toBe(false)
    expect(conPrimera({ veces: 0, siguiente: 0, primera: 5 }, 99).primera).toBe(5)
  })

  test('lo guardado roto vale como nunca vista', () => {
    expect(leerEstado('{roto')).toEqual({ veces: 0, siguiente: 0 })
    expect(leerEstado(JSON.stringify({ veces: 2, siguiente: 5, primera: 3 }))).toEqual({ veces: 2, siguiente: 5, primera: 3 })
  })
})
