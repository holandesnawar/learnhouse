import { describe, expect, test } from 'bun:test'
import { CURSO_FORMACION_UUID } from '../cursos'
import { espacioAlEntrar, espacioDeRuta, inicioDe } from '../espacios'

describe('los dos espacios del equipo', () => {
  test('cada página en su espacio', () => {
    expect(espacioDeRuta('/equipo?vista=calendario')).toBe('trabajo')
    expect(espacioDeRuta('/equipo/chat/abc')).toBe('trabajo')
    expect(espacioDeRuta('/tableros/')).toBe('trabajo')
    expect(espacioDeRuta('/dash/estadisticas?tab=clientes')).toBe('trabajo')
    expect(espacioDeRuta('/')).toBe('escuela')
    expect(espacioDeRuta('/community/abc/discussion/x')).toBe('escuela')
    expect(espacioDeRuta(`/course/${CURSO_FORMACION_UUID}/activity/1`)).toBe('escuela')
  })
  test('lo que vale en los dos no cambia de espacio', () => {
    for (const r of ['/mensajes', '/course/otra-clase', '/sala/x', '/calendario', '/account/general', '/equipoX']) expect(espacioDeRuta(r)).toBeNull()
  })
  test('al entrar: el profe, al Panel; el administrador, donde lo dejó', () => {
    expect(espacioAlEntrar(null, true)).toBe('trabajo')
    expect(espacioAlEntrar('escuela', true)).toBe('trabajo')
    expect(espacioAlEntrar(null, false)).toBe('escuela')
    expect(espacioAlEntrar('trabajo', false)).toBe('trabajo')
  })
  test('la portada de cada sitio', () => {
    expect(inicioDe('trabajo', true)).toBe('/dash')
    expect(inicioDe('trabajo', false)).toBe('/equipo')
    expect(inicioDe('escuela', true)).toBe('/')
  })
})
