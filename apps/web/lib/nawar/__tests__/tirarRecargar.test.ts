import { describe, expect, test } from 'bun:test'
import { avanceTirar, UMBRAL_TIRAR } from '../tirarRecargar'
import { versionApp } from '../app'

describe('tirar para recargar', () => {
  test('hacia arriba o quieto, nada', () => {
    expect(avanceTirar(0)).toBe(0)
    expect(avanceTirar(-40)).toBe(0)
    expect(avanceTirar(NaN)).toBe(0)
  })
  test('cada vez cuesta más y nunca pasa de 120', () => {
    expect(avanceTirar(40)).toBeLessThan(40)
    expect(avanceTirar(400)).toBeLessThan(120)
    expect(avanceTirar(80)).toBeGreaterThan(avanceTirar(40))
  })
  test('un tirón normal (unos 150 px de dedo) llega a recargar; uno corto, no', () => {
    expect(avanceTirar(150)).toBeGreaterThanOrEqual(UMBRAL_TIRAR)
    expect(avanceTirar(60)).toBeLessThan(UMBRAL_TIRAR)
  })
})

describe('versión de la app', () => {
  test('lee la versión del navegador de la app', () => {
    expect(versionApp('Mozilla/5.0 (iPhone) AppleWebKit Mobile/15E148 NawarApp/2.0')).toBe(2)
    expect(versionApp('Mozilla/5.0 NawarApp/1.0')).toBe(1)
    expect(versionApp('Mozilla/5.0 (iPhone) Safari')).toBe(0)
    expect(versionApp('')).toBe(0)
  })
})
