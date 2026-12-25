import { describe, expect, test } from 'bun:test'
import { coincide } from '../buscar'

describe('buscar', () => {
  test('sin tildes, en cualquier orden y a medias', () => {
    expect(coincide('lucia', 'Lucía Prieto')).toBe(true)
    expect(coincide('ruiz oscar', 'Óscar Ruiz', 'x@y.com')).toBe(true)
    expect(coincide('  ', 'Ana')).toBe(true)
    expect(coincide('lucia gil', 'Lucía Prieto')).toBe(false)
  })
  test('el teléfono, se escriba como se escriba', () => {
    for (const q of ['+31 6 1234 5678', '0612345678', '0031612345678', '06 12 34 56 78', '1234 5678']) expect(coincide(q, 'Ana', '+31612345678')).toBe(true)
    expect(coincide('0699', 'Ana', '+31612345678')).toBe(false)
    // Tres cifras sueltas no son un teléfono.
    expect(coincide('9 9', 'Ana', '+31612345678')).toBe(false)
  })
  test('campos vacíos', () => expect(coincide('ana', null, undefined, 'Ana')).toBe(true))
})
