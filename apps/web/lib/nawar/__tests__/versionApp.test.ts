import { describe, expect, test } from 'bun:test'
import { versionApp } from '../app'

describe('versión de la app', () => {
  test('se lee del navegador', () => {
    expect(versionApp('Mozilla/5.0 (iPhone) AppleWebKit Mobile/15E148 NawarApp/2.0')).toBe(2)
    expect(versionApp('Mozilla/5.0 NawarApp/1.0')).toBe(1)
    expect(versionApp('Mozilla/5.0 (iPhone) Safari')).toBe(0)
  })
})
