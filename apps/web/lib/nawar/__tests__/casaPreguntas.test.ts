import { describe, expect, it } from 'bun:test'
import { calle } from '../casa/efectos'
import { ESCENA, LUGARES, OFICIOS, RESPETO, TRAJO, cuenta, eco, retrato } from '../casa/preguntas'

const r = { trajo: 'amor', anos: 4, motivo: 'medico', escena: 'Habló otra persona por mí', probado: 'app' }

describe('las preguntas de la casa', () => {
  it('le devuelve lo que acaba de contar', () => {
    expect(eco('anos', r)).toBe('Viniste por amor.')
    expect(eco('oficio', r)).toBe('Llevas 4 años aquí.')
    expect(eco('oficio', { ...r, anos: 1 })).toBe('Llevas un año aquí.')
    expect(eco('oido', r)).toContain('app')
    expect(retrato(r)).toBe('Llevas 4 años aquí y la última vez, en el médico, habló otra persona por ti. En siete días, contestas tú.')
    expect(retrato({ ...r, anos: 0, escena: '' })).toBe('Llevas menos de un año aquí. En siete días, contestas tú.')
    expect(retrato({ ...r, trajo: 'fuera' })).toStartWith('Aún no te has mudado')
  })
  it('cada sitio tiene los cuatro frenos, sin repetir', () => {
    for (const l of LUGARES) {
      const ops = ESCENA[l.id].ops
      expect(new Set(ops.map((o) => o[1])).size).toBe(4)
      for (const o of ops) expect(o[2]).toBeTruthy()
    }
    expect(new Set(RESPETO.map((o) => o[1])).size).toBe(4)
    expect(TRAJO.length + OFICIOS.length).toBe(18)
  })
  it('la calle de los años cabe siempre en su caja, sin pisarse', () => {
    for (const n of [0, 1, 2, 5, 11, 30]) {
      const l = calle(n, 349, 260)
      expect(l.length).toBe(Math.max(1, n))
      for (const c of l) {
        expect(c.x).toBeGreaterThanOrEqual(-0.5)
        expect(c.x + c.s).toBeLessThanOrEqual(349.5)
        expect(c.y).toBeGreaterThanOrEqual(-0.5)
        expect(c.y + c.s * 1.5).toBeLessThanOrEqual(260.5)
      }
      expect(new Set(l.map((c) => `${Math.round(c.x)},${Math.round(c.y)}`)).size).toBe(l.length)
    }
    expect(cuenta(4)).toContain('48 meses')
  })
})
