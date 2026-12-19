import { describe, expect, test } from 'bun:test'
import { LESSONS } from '@/lib/exercises-app/courseData'
import { armarRepaso, frasesParaDecir, leccionesVistas, nucleo, palabraNl } from '../repasoDiario'

const ordenadas = [...LESSONS]

describe('repaso diario', () => {
  test('sin nada hecho, la primera lección', () => {
    expect(leccionesVistas(ordenadas, []).map((l) => l.id)).toEqual([ordenadas[0].id])
  })

  test('diez preguntas, las dos últimas para decir, y el mismo día sale lo mismo', () => {
    const vistas = ordenadas.slice(0, 3)
    const a = armarRepaso({ lecciones: ordenadas, vistas, fallados: [], memoria: {}, semilla: '2026-12-20:7' })
    const b = armarRepaso({ lecciones: ordenadas, vistas, fallados: [], memoria: {}, semilla: '2026-12-20:7' })
    expect(a).toEqual(b)
    expect(a.length).toBe(10)
    expect(a.slice(-2).every((p) => p.tipo === 'decir')).toBe(true)
    for (const p of a) {
      if (p.tipo !== 'decir') {
        expect(p.opciones).toContain(p.correcta)
        expect(new Set(p.opciones.map((o) => o.toLowerCase())).size).toBe(p.opciones.length)
        if (p.id.startsWith('v:')) expect(new Set(p.opciones.map(nucleo)).size).toBe(p.opciones.length)
      }
    }
    expect(new Set(a.map((p) => p.id)).size).toBe(a.length)
  })

  test('lo fallado en la práctica vuelve', () => {
    const l = ordenadas[0]
    const ej = l.blocks.flatMap((b) => (b.type === 'practice' ? b.exercises : [])).find((e) => e.type === 'multiple_choice' && e.options?.includes(e.correctAnswer))
    expect(ej).toBeTruthy()
    const a = armarRepaso({ lecciones: ordenadas, vistas: [l], fallados: [ej!.prompt], memoria: {}, semilla: 'x' })
    expect(a.some((p) => p.id === `e:${ej!.id}`)).toBe(true)
  })

  test('una palabra fallada en el repaso vuelve al día siguiente', () => {
    const l = ordenadas[0]
    const v = l.blocks.flatMap((b) => (b.type === 'vocabulary' ? b.items : []))[5]
    const a = armarRepaso({ lecciones: ordenadas, vistas: ordenadas.slice(0, 6), fallados: [], memoria: { [`v:${v.id}`]: { mal: 2 } }, semilla: 'y' })
    expect(a.some((p) => p.id === `v:${v.id}`)).toBe(true)
  })

  test('el núcleo de una opción', () => {
    expect(nucleo('buenas noches (para dormir)')).toBe(nucleo('Buenas noches (desde las 18:00)'))
    expect(nucleo('la edad')).not.toBe(nucleo('el nombre'))
  })

  test('el artículo una sola vez', () => {
    expect(palabraNl({ article: 'de', dutch: 'fles' })).toBe('de fles')
    expect(palabraNl({ article: 'de', dutch: 'de fles' })).toBe('de fles')
    expect(palabraNl({ article: null, dutch: 'hallo' })).toBe('hallo')
  })

  test('frases para decir al final de la lección', () => {
    const frases = ordenadas[0].blocks.flatMap((b) => (b.type === 'phrases' ? b.items : []))
    const dos = frasesParaDecir(frases, 2, 'les')
    expect(dos.length).toBe(2)
    expect(frasesParaDecir(frases, 2, 'les')).toEqual(dos)
  })
})
