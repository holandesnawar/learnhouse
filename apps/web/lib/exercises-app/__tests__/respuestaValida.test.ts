import { describe, expect, test } from 'bun:test'
import { respuestaValida } from '../answerCheck'

describe('respuestaValida', () => {
  test('acepta alsoAccept (la barra ya no pinta en rojo una respuesta buena)', () => {
    const hueco = { type: 'fill_blank', correctAnswer: 'alsjeblieft', alsoAccept: ['alstublieft'] }
    expect(respuestaValida(hueco, 'alstublieft')).toBe(true)
    expect(respuestaValida(hueco, 'dank je')).toBe(false)
    const escribir = { type: 'write_answer', correctAnswer: 'Ik ga in juli op vakantie', alsoAccept: ['Ik ga op vakantie in juli'] }
    expect(respuestaValida(escribir, 'Ik ga op vakantie in juli.')).toBe(true)
  })
})
