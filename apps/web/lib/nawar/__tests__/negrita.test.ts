import { describe, expect, test } from 'bun:test'
import { docConNegrita, partirNegrita } from '../negrita'

describe('negrita como en WhatsApp', () => {
  test('pone en negrita lo de entre asteriscos', () => {
    expect(partirNegrita('Hola *a todos* y *ya*.')).toEqual([
      { texto: 'Hola ', negrita: false },
      { texto: 'a todos', negrita: true },
      { texto: ' y ', negrita: false },
      { texto: 'ya', negrita: true },
      { texto: '.', negrita: false },
    ])
    expect(partirNegrita('*Clase* mañana')[0]).toEqual({ texto: 'Clase', negrita: true })
    expect(partirNegrita('¡*Ánimo*!')[1]).toEqual({ texto: 'Ánimo', negrita: true })
  })
  test('no toca lo que no es negrita', () => {
    for (const t of ['2*3*4', 'un * suelto', '* con espacios *', 'a*b', '**', '*dos\nlíneas*']) {
      expect(partirNegrita(t).some((x) => x.negrita)).toBe(false)
    }
  })
  test('en un documento del editor', () => {
    const doc = { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Mira *esto* ya' }] }] }
    const r = docConNegrita(doc)
    expect(r.content[0].content).toEqual([
      { type: 'text', text: 'Mira ' },
      { type: 'text', text: 'esto', marks: [{ type: 'bold' }] },
      { type: 'text', text: ' ya' },
    ])
  })
})
