import { describe, expect, it } from 'bun:test'
import { ESCENA, LUGARES, OFICIOS, RESPETO, TRAJO, eco, retrato } from '../casa/preguntas'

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
})
