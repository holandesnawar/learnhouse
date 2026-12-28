import { describe, expect, test } from 'bun:test'
import { codigoDe, diaLargo } from '../verificar'

describe('verificar', () => {
  test('vale el código, con espacios, o el enlace entero', () => {
    expect(codigoDe('  AB-20270428-1a2b- 0f3c9d1e ')).toBe('AB-20270428-1a2b-0f3c9d1e')
    expect(codigoDe('https://app.holandesnawar.com/verificar?c=AB-1')).toBe('AB-1')
    expect(codigoDe('https://app.holandesnawar.com/certificates/AB-1/verify')).toBe('AB-1')
  })
  test('la fecha, en su idioma', () => {
    expect(diaLargo('2027-04-28', 'nl')).toBe('28 april 2027')
    expect(diaLargo('2027-04-28', 'es')).toBe('28 de abril de 2027')
    expect(diaLargo('', 'nl')).toBe('')
  })
})
