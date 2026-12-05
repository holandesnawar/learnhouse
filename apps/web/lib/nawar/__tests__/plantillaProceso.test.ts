import { describe, expect, test } from 'bun:test'
import { PLANTILLA_PROCESO, PARTES_PROCESO, mismaArea, ramasDelMapa, repartir, yaEscrito } from '../plantillaProceso'

describe('plantilla de proceso', () => {
  test('lleva las cinco partes', () => {
    for (const p of PARTES_PROCESO) expect(PLANTILLA_PROCESO).toContain(p)
  })
})

describe('mapa del manual', () => {
  test('áreas parecidas son la misma', () => {
    expect(mismaArea('Ventas', 'ventas')).toBe(true)
    expect(mismaArea('Ventas y llamadas', 'Ventas')).toBe(true)
    expect(mismaArea('Formación', 'formacion')).toBe(true)
    expect(mismaArea('Clases', 'Alumnos')).toBe(false)
  })

  test('un propuesto ya escrito no sale dos veces', () => {
    expect(yaEscrito('Después de cada llamada', ['Despues de cada llamada'])).toBe(true)
    expect(yaEscrito('Corregir tareas', ['Corregir tareas de los alumnos'])).toBe(true)
    expect(yaEscrito('Corregir tareas', ['Pedir un testimonio'])).toBe(false)
  })

  test('sin propuestos solo salen las áreas escritas', () => {
    const r = ramasDelMapa([{ id: 1, titulo: 'Corregir tareas', seccion: 'clases' }], false)
    expect(r.map((x) => x.area)).toEqual(['clases'])
    expect(r[0].hojas[0].id).toBe(1)
  })

  test('con propuestos, lo escrito va en su área y no se repite', () => {
    const r = ramasDelMapa(
      [
        { id: 1, titulo: 'Corregir tareas', seccion: 'clases' },
        { id: 2, titulo: 'Algo raro', seccion: '' },
      ],
      true
    )
    const clases = r.find((x) => x.area === 'Clases')!
    expect(clases.escritos).toBe(1)
    expect(clases.hojas.filter((h) => h.titulo === 'Corregir tareas').length).toBe(1)
    expect(r[r.length - 1].area).toBe('Otros')
  })

  test('repartir equilibra los lados', () => {
    const { izquierda, derecha } = repartir([{ hojas: [1, 2, 3, 4] }, { hojas: [1] }, { hojas: [1, 2] }, { hojas: [1] }])
    expect(izquierda.length + derecha.length).toBe(4)
    expect(izquierda.length).toBeGreaterThan(0)
  })
})
