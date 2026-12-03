import { describe, expect, test } from 'bun:test'
import { rutaDeClaseEnDirecto } from '../acceso'
import { CURSO_FORMACION_UUID } from '@/lib/nawar/cursos'

describe('rutaDeClaseEnDirecto (la formación en pausa)', () => {
  const config = { salas: { 'abc123': { activo: true } } }
  test('la sala, grabaciones y presentaciones son de clase en directo', () => {
    expect(rutaDeClaseEnDirecto(['sala', 'abc123'], config)).toBe(true)
    expect(rutaDeClaseEnDirecto(['grabacion', 'abc123', 'x'], config)).toBe(true)
    expect(rutaDeClaseEnDirecto(['presentacion', '12'], config)).toBe(true)
  })
  test('el curso en directo sí; la formación y el Inicio no', () => {
    expect(rutaDeClaseEnDirecto(['course', 'abc123'], config)).toBe(true)
    expect(rutaDeClaseEnDirecto(['course', CURSO_FORMACION_UUID, 'activity', 'x'], config)).toBe(false)
    expect(rutaDeClaseEnDirecto(['leccion', 'les-1'], config)).toBe(false)
    expect(rutaDeClaseEnDirecto([], config)).toBe(false)
  })
})
