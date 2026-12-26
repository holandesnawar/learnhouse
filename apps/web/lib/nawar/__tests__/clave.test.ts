import { describe, expect, test } from 'bun:test'
import { claveVale, falloCorreo, fallosClave } from '../clave'

describe('la contraseña y el correo al entrar', () => {
  test('pide las cinco cosas', () => {
    expect(claveVale('Tulpen-2026')).toBe(true)
    for (const c of ['', 'Tu-1', 'tulpen-2026', 'TULPEN-2026', 'Tulpen-abc', 'Tulpen2026']) expect(claveVale(c)).toBe(false)
  })
  test('dice qué falla en cada campo, y nada si todo está bien', () => {
    expect(fallosClave('Tulpen-2026', 'Tulpen-2026')).toEqual({})
    expect(fallosClave('Tulpen-2026', 'Tulpen-2027').confirm_password).toContain('no son iguales')
    expect(Object.keys(fallosClave('', ''))).toEqual(['new_password', 'confirm_password'])
  })
  test('el correo', () => {
    expect(falloCorreo('ana@ejemplo.com')).toBe('')
    expect(falloCorreo('')).toBe('Escribe tu correo.')
    expect(falloCorreo('ana@ejemplo')).toContain('Revisa')
  })
})
