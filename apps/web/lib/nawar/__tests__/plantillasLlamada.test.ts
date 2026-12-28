import { describe, expect, test } from 'bun:test'
import { GRUPOS_FICHA, GRUPOS_WHATSAPP } from '../plantillasLlamada'
import { mensajeRecordatorio } from '../recordatorioLlamada'

const enFicha = GRUPOS_FICHA.flatMap((g) => g.plantillas)

describe('los WhatsApp ya escritos', () => {
  test('la ficha del lead: ocho, cuatro antes y cuatro después, ninguno a medias', () => {
    expect(GRUPOS_FICHA.map((g) => g.plantillas.length)).toEqual([4, 4])
    expect(enFicha.every((p) => (p.paso || p.texto) && !p.porConfigurar)).toBe(true)
  })

  test('los que no son de una cita salen bien sin cita, sin huecos ni precios', () => {
    for (const p of enFicha.filter((x) => !x.paso)) {
      for (const yo of ['Diego', '']) {
        const t = mensajeRecordatorio(p.texto || '', { nombre: 'Ana López', inicio: '', yo })
        expect(t.startsWith('Hola Ana')).toBe(true)
        expect(t).not.toMatch(/[{}€]|undefined|Invalid/)
        expect(t).toContain(yo || 'equipo de Holandés Nawar')
      }
    }
  })

  test('los de después son los mismos en la ventana de la llamada', () => {
    expect(GRUPOS_WHATSAPP.at(-1)).toBe(GRUPOS_FICHA.at(-1)!)
  })
})
