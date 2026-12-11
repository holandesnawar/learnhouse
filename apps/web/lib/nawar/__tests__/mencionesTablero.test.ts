import { describe, expect, test } from 'bun:test'
import { idsMencionados, mencionEnCurso, ponerMencion, sugerir, trozos } from '../mencionesTablero'

const P = [
  { id: 1, nombre: 'Rida Nawar' },
  { id: 2, nombre: 'Luna Zegers' },
  { id: 3, nombre: 'Paul Plaat' },
]

describe('menciones en los tableros', () => {
  test('la @ que se escribe', () => {
    expect(mencionEnCurso('hola @Lu')).toBe('Lu')
    expect(mencionEnCurso('@')).toBe('')
    expect(mencionEnCurso('correo@ejemplo')).toBeNull()
    expect(mencionEnCurso('hola')).toBeNull()
  })
  test('sugerencias por cualquier palabra, sin mí', () => {
    expect(sugerir('ze', P, 1).map((p) => p.id)).toEqual([2])
    expect(sugerir('', P, 1).map((p) => p.id)).toEqual([2, 3])
  })
  test('poner la mención y leer los ids', () => {
    const r = ponerMencion('Mira @Lu', 8, 'Luna Zegers')
    expect(r.texto).toBe('Mira @Luna Zegers ')
    expect(idsMencionados(r.texto + 'y @paul plaat', P)).toEqual([2, 3])
    expect(trozos('Hola @Luna Zegers, ¿vale?', ['Luna Zegers'])).toEqual([
      { texto: 'Hola ', mencion: false },
      { texto: '@Luna Zegers', mencion: true },
      { texto: ', ¿vale?', mencion: false },
    ])
  })
})
