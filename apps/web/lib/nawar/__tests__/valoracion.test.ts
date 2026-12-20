import { describe, expect, test } from 'bun:test'
import { apuntarDia, leerEstado, tocaPedir, versionVieja } from '../valoracion'

describe('valoración y versión de la app', () => {
  test('solo tras 5 días de uso y una vez cada 60', () => {
    let e = leerEstado(null)
    for (const d of ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']) e = apuntarDia(e, d)
    expect(tocaPedir(e, '2026-12-04')).toBe(false)
    e = apuntarDia(e, '2026-12-05')
    e = apuntarDia(e, '2026-12-05')
    expect(e.dias.length).toBe(5)
    expect(tocaPedir(e, '2026-12-05')).toBe(true)
    e = { ...e, ultima: '2026-12-05' }
    expect(tocaPedir(e, '2027-01-10')).toBe(false)
    expect(tocaPedir(e, '2027-02-04')).toBe(true)
    expect(leerEstado('nada').dias).toEqual([])
  })
  test('versión vieja', () => {
    expect(versionVieja('1.2', '1.3')).toBe(true)
    expect(versionVieja('1.3', '1.3')).toBe(false)
    expect(versionVieja('1.10', '1.9')).toBe(false)
    expect(versionVieja('1.2', '')).toBe(false)
  })
})
