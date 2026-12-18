import { describe, expect, test } from 'bun:test'
import { esRaiz, padre, tituloDeRuta, tituloLimpio } from '../cabeceraApp'

const RAICES = ['/', '/course/abc', '/communities', '/course/clase1']

describe('cabecera de la app', () => {
  test('las pestañas no llevan flecha', () => {
    expect(esRaiz('/', RAICES)).toBe(true)
    expect(esRaiz('/course/abc/', RAICES)).toBe(true)
    expect(esRaiz('/communities?x=1', RAICES)).toBe(true)
  })
  test('las páginas de dentro sí', () => {
    expect(esRaiz('/course/abc/activity/xyz', RAICES)).toBe(false)
    expect(esRaiz('/mensajes', RAICES)).toBe(false)
    expect(esRaiz('/community/c1', RAICES)).toBe(false)
  })
  test('el título sin el nombre de la escuela', () => {
    expect(tituloLimpio('Collections — Holandés Nawar', 'Holandés Nawar', '/x')).toBe('Collections')
    expect(tituloLimpio('Mi progreso | Holandés Nawar', 'Holandés Nawar', '/x')).toBe('Mi progreso')
    expect(tituloLimpio('Holandés Nawar', 'Holandés Nawar', '/mensajes')).toBe('Mensajes')
    expect(tituloLimpio('', 'X', '/course/a/activity/b')).toBe('Lección')
    expect(tituloLimpio('❓ Dudas de neerlandés', 'X', '/community/a')).toBe('Dudas de neerlandés')
    expect(tituloLimpio('¿Qué tal?', 'X', '/a')).toBe('¿Qué tal?')
  })
  test('sin página anterior, vuelve a la de arriba', () => {
    expect(padre('/course/a/activity/b')).toBe('/course/a')
    expect(padre('/community/c/discussion/d')).toBe('/community/c')
    expect(padre('/community/c')).toBe('/communities')
    expect(padre('/mensajes')).toBe('/')
    expect(tituloDeRuta('/nada')).toBe('')
  })
})
