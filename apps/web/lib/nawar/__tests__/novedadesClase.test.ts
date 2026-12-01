import { describe, expect, test } from 'bun:test'
import { novedadesPorClase } from '../novedadesClase'

describe('novedadesPorClase', () => {
  const items = [
    { kind: 'semana', url: '/presentacion/4', course_uuid: 'course_abc' },
    { kind: 'grabacion', url: '/grabacion/abc/semana-4', course_uuid: 'abc' },
    { kind: 'grabacion', url: '/grabacion/xyz/semana-9', course_uuid: 'xyz' },
    { kind: 'mention', url: '/community/1', course_uuid: '' },
    { kind: 'semana', url: '/presentacion/8' },
  ]
  test('cuenta presentación y grabación por clase', () => {
    expect(novedadesPorClase(items)).toEqual({ abc: 2, xyz: 1 })
  })
  test('lo que está abierto en pantalla no cuenta', () => {
    expect(novedadesPorClase(items, '/orgs/x/presentacion/4')).toEqual({ abc: 1, xyz: 1 })
  })
  test('sin avisos, nada', () => {
    expect(novedadesPorClase(undefined)).toEqual({})
  })
})
