import { describe, expect, test } from 'bun:test'
import { splashMarino, versionApp } from '../app'

describe('versión de la app', () => {
  test('se lee del navegador', () => {
    expect(versionApp('Mozilla/5.0 (iPhone) AppleWebKit Mobile/15E148 NawarApp/2.0')).toBe(2)
    expect(versionApp('Mozilla/5.0 NawarApp/1.0')).toBe(1)
    expect(versionApp('Mozilla/5.0 (iPhone) Safari')).toBe(0)
  })
})

describe('pantalla de carga con el logo nuevo', () => {
  test('desde la 2.2', () => {
    expect(splashMarino('Mozilla/5.0 Mobile/15E148 NawarApp/2.2')).toBe(true)
    expect(splashMarino('Mozilla/5.0 NawarApp/2.10')).toBe(true)
    expect(splashMarino('Mozilla/5.0 NawarApp/3.0')).toBe(true)
    expect(splashMarino('Mozilla/5.0 NawarApp/2.1')).toBe(false)
    expect(splashMarino('Mozilla/5.0 NawarApp/1.0')).toBe(false)
    expect(splashMarino('Mozilla/5.0 Safari')).toBe(false)
  })
})
