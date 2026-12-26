import { describe, expect, test } from 'bun:test'
import { cuantoQueda, loQueDices, mmss, nivelDeSerie, palabrasPropuestas, pasosDe, queHaMejorado, semanaCorta, type DatosReto } from '../reto'

const T = (nl: string, facil = true, nl_facil = '') => ({ nl, es: '', pide: `pide ${nl}`, ejemplo: '', facil, nl_facil })
const r = { tipo: 'conversacion', turnos: [T('A'), T('B', false), T('C', true, 'C fácil')], puntos: [], frases: [{ nl: 'Ik heb keelpijn.', es: '' }, { nl: 'Bij Laura in Utrecht, keelpijn', es: '' }] } as unknown as DatosReto

describe('reto de la semana', () => {
  test('la versión fácil salta turnos y cambia la frase, sin mover los números', () => {
    expect(pasosDe(r, 'facil').map((p) => [p.turno, p.nl])).toEqual([[0, 'A'], [2, 'C fácil']])
    expect(pasosDe(r, 'completa').map((p) => p.nl)).toEqual(['A', 'B', 'C'])
    expect(loQueDices(r, 'facil')).toEqual(['pide A', 'pide C'])
  })
  test('de un tirón: una sola grabación y sus puntos', () => {
    const s = { ...r, tipo: 'solo', ejemplo: 'x', puntos: [{ texto: 'a', facil: true }, { texto: 'b', facil: false }] } as DatosReto
    expect(pasosDe(s, 'completa')).toHaveLength(1)
    expect(loQueDices(s, 'facil')).toEqual(['a'])
  })
  test('fechas y textos', () => {
    expect(mmss(72)).toBe('1:12')
    expect(semanaCorta('2026-12-21')).toBe('21 – 27 dic')
    expect(semanaCorta('2026-12-28')).toBe('28 dic – 3 ene')
    expect(cuantoQueda('2026-12-27', '2026-12-27')).toBe('Hoy es el último día')
    expect(nivelDeSerie([{ lunes: '2026-12-07', nivel: 'completa' }, { lunes: '2026-12-14', nivel: 'facil' }])).toBe('facil')
  })
  test('solo dice lo que sube', () => {
    const c = [{ id: 'a', nombre: 'Gramática' }, { id: 'b', nombre: 'Vocabulario' }]
    expect(queHaMejorado({ a: 1, b: 1 }, c)).toBe('Has subido en gramática y vocabulario')
    expect(queHaMejorado({ a: -1 }, c)).toBe('')
  })
  test('propone palabras largas, sin nombres propios ni repetidas', () => {
    expect(palabrasPropuestas(r)).toEqual(['keelpijn'])
  })
})
