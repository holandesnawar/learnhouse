import { describe, expect, test } from 'bun:test'
import { fotoDe, ganado, type Datos } from '../puntosGanados'

const base = (total: number, extra: Partial<Datos> = {}): Datos => ({
  puntos_total: total,
  nivel: { numero: 1, nombre: 'Beginner' },
  historial: [],
  por_papeleta: 10,
  sorteo: { mes_nombre: 'diciembre de 2026', papeletas: 0, para_la_siguiente: 10, puntos: 0 },
  ...extra,
})

describe('puntos ganados', () => {
  test('sin foto no se enseña nada (la primera vez)', () => {
    expect(ganado(null, base(50))).toBeNull()
  })

  test('sin puntos nuevos, nada', () => {
    const d = base(50)
    expect(ganado(fotoDe(d), d)).toBeNull()
  })

  test('una tarea entregada', () => {
    const antes = base(10, { historial: [{ tipo: 'clase', puntos: 1, cuando: '2026-12-01T10:00:00Z', texto: 'Clase' }], sorteo: { mes_nombre: 'diciembre de 2026', papeletas: 0, para_la_siguiente: 6, puntos: 4 } })
    const despues = base(15, {
      historial: [
        { tipo: 'tarea', puntos: 5, cuando: '2026-12-02T10:00:00Z', texto: 'Tarea entregada: Mijn huis' },
        { tipo: 'clase', puntos: 1, cuando: '2026-12-01T10:00:00Z', texto: 'Clase' },
      ],
      sorteo: { mes_nombre: 'diciembre de 2026', papeletas: 0, para_la_siguiente: 1, puntos: 9 },
    })
    const g = ganado(fotoDe(antes), despues)!
    expect(g.puntos).toBe(5)
    expect(g.motivos).toEqual(['Tarea entregada: Mijn huis'])
    expect(g.antes).toBe(4)
    expect(g.ahora).toBe(9)
    expect(g.papeletaNueva).toBe(false)
    expect(g.mes_nombre).toBe('diciembre')
  })

  test('papeleta nueva y nivel nuevo', () => {
    const antes = base(38, { sorteo: { mes_nombre: 'diciembre', papeletas: 0, para_la_siguiente: 2, puntos: 8 } })
    const despues = base(43, {
      nivel: { numero: 2, nombre: 'Op weg' },
      historial: [{ tipo: 'tarea', puntos: 5, cuando: '2026-12-02T10:00:00Z', texto: 'Tarea entregada' }],
      sorteo: { mes_nombre: 'diciembre', papeletas: 1, para_la_siguiente: 7, puntos: 13 },
    })
    const g = ganado(fotoDe(antes), despues)!
    expect(g.papeletaNueva).toBe(true)
    expect(g.ahora).toBe(3)
    expect(g.antes).toBe(8)
    expect(g.nivelNuevo?.nombre).toBe('Op weg')
  })
})
