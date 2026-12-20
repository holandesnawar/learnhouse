import { describe, expect, test } from 'bun:test'
import { finDeLeccion, numeroDe } from '../finLeccion'

const caps = [
  {
    name: 'MODULE 6 - THUIS & WONEN',
    activities: [
      { id: 1, name: '1 - Video | Het huis' },
      { id: 2, name: '1.1 Samenvatting' },
      { id: 3, name: '1.2 Flashcards' },
      { id: 4, name: '1.3 Lezen' },
      { id: 5, name: '1.4 Werkboek', activity_type: 'TYPE_DOCUMENT' },
      { id: 6, name: '2 - Video | Niet en geen' },
      { id: 7, name: '2.1 Samenvatting' },
    ],
  },
]

describe('finDeLeccion', () => {
  test('a mitad de lección no hay fin', () => {
    expect(finDeLeccion(caps, 3, new Set())).toBeNull()
    expect(finDeLeccion(caps, 1, new Set())).toBeNull()
  })
  test('la última de la lección cierra la lección, sin contar el Werkboek', () => {
    const f = finDeLeccion(caps, 5, new Set([1, 2, 3]))!
    expect(f.numero).toBe('1')
    expect(f.titulo).toBe('Het huis')
    expect(f.modulo).toBe('Módulo 6 · Thuis & Wonen')
    expect(f.partes).toBe(4)
    expect(f.hechas).toBe(3)
    expect(f.faltan).toEqual(['Lezen'])
    expect(f.siguiente).toBe('Lección 2')
  })
  test('la última del capítulo también', () => {
    const f = finDeLeccion(caps, 7, new Set())!
    expect(f.numero).toBe('2')
    expect(f.siguiente).toBe('')
  })
  test('numeroDe', () => {
    expect(numeroDe('3 - Video | Bij de dokter')).toBe('3')
    expect(numeroDe('3.4 Lezen')).toBe('3')
    expect(numeroDe('Bienvenida')).toBe('')
  })
})
