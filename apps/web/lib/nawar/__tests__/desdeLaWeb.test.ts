import { describe, expect, test } from 'bun:test'
import { normalizar, origenDe } from '../casa/desdeLaWeb'

const p = (q: string) => new URLSearchParams(q)

describe('el reto desde la web', () => {
  test('guarda el anuncio, las páginas y la web de la que venía', () => {
    const o = origenDe(p('utm_source=facebook&utm_medium=paid&utm_content=A&r=home,reto&de=instagram.com&v=abc'), 'https://www.holandesnawar.com/reto')
    expect(o).toMatchObject({ utm_source: 'facebook', utm_medium: 'paid', utm_content: 'A', utm_term: '', recorrido: 'home,reto', referrer: 'instagram.com' })
  })
  test('nuestra propia web no es «de dónde viene»', () => {
    expect(origenDe(p('r=reto'), 'https://www.holandesnawar.com/').referrer).toBe('')
    expect(origenDe(p(''), 'https://www.holandesnawar.com/').referrer).toBe('')
    expect(origenDe(p(''), 'https://l.instagram.com/x').referrer).toBe('l.instagram.com')
    expect(origenDe(p(''), '').referrer).toBe('')
  })
  test('normaliza como lo pide Meta', () => {
    expect(normalizar(' Ana@Ejemplo.com ', '+31 6 12 34 56 78', 'Ana-María  Pérez')).toEqual({ em: 'ana@ejemplo.com', ph: '31612345678', fn: 'anamaría pérez' })
    expect(normalizar('ana', '12', '')).toEqual({ em: '', ph: '', fn: '' })
  })
})
