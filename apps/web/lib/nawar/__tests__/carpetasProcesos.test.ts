import { describe, expect, test } from 'bun:test'
import { arbol, cuadernoDe, limpiarCarpeta, rutaDe, rutasHasta, todasLasCarpetas } from '../carpetasProcesos'

describe('carpetas de Procesos', () => {
  test('la ruta se lee y se limpia', () => {
    expect(rutaDe('Alumnos /  Atención ')).toEqual(['Alumnos', 'Atención'])
    expect(rutaDe('')).toEqual([])
    expect(limpiarCarpeta(' Alumnos//Consultas / ')).toBe('Alumnos / Consultas')
  })

  test('árbol con números y subcarpetas', () => {
    const docs = [
      { id: 1, seccion: 'Alumnos / Consultas' },
      { id: 2, seccion: 'Alumnos' },
      { id: 3, seccion: 'alumnos / consultas' },
      { id: 4, seccion: 'Ventas' },
      { id: 5, seccion: '' },
      { id: 6, seccion: 'Administración / Devoluciones / Stripe' },
    ]
    const a = arbol(docs)
    expect(a.map((c) => c.nombre)).toEqual(['Administración', 'Alumnos', 'Ventas', 'Otros'])
    const alumnos = a[1]
    expect(alumnos.total).toBe(3)
    expect(alumnos.docs.map((d) => d.id)).toEqual([2])
    expect(alumnos.carpetas[0].nombre).toBe('Consultas')
    expect(alumnos.carpetas[0].docs.map((d) => d.id)).toEqual([1, 3])
    expect(a[0].carpetas[0].carpetas[0].ruta).toBe('Administración / Devoluciones / Stripe')
    expect(a[3].docs.map((d) => d.id)).toEqual([5])
  })

  test('rutas de encima y todas las carpetas', () => {
    expect(rutasHasta('A / B / C')).toEqual(['A', 'A / B', 'A / B / C'])
    expect(rutasHasta('')).toEqual(['Otros'])
    expect(todasLasCarpetas(['Ventas / Llamadas', 'Alumnos', null])).toEqual([
      'Alumnos',
      'Ventas',
      'Ventas / Llamadas',
    ])
  })
})

import { dentroDe, nombreDe, padreDe } from '../carpetasProcesos'

test('las carpetas vacías salen en el árbol', () => {
  const a = arbol([{ seccion: 'Alumnos / Entrada' }], ['Alumnos / Vacía', 'Ventas'])
  expect(a.map((c) => c.nombre)).toEqual(['Alumnos', 'Ventas'])
  expect(a[0].carpetas.map((c) => c.nombre)).toEqual(['Entrada', 'Vacía'])
  expect(a[0].carpetas[1].total).toBe(0)
  expect(a[1].total).toBe(0)
})

test('dentro, nombre y padre de una ruta', () => {
  expect(dentroDe('Alumnos / Consultas', 'alumnos')).toBe(true)
  expect(dentroDe('Alumnado', 'Alumnos')).toBe(false)
  expect(nombreDe('Alumnos / Consultas')).toBe('Consultas')
  expect(padreDe('Alumnos / Consultas')).toBe('Alumnos')
  expect(padreDe('Alumnos')).toBe('')
})

test('el cuaderno de un proceso es su carpeta de primer nivel', () => {
  expect(cuadernoDe('Ventas / Llamadas')).toBe('Ventas')
  expect(cuadernoDe('')).toBe('Otros')
})
