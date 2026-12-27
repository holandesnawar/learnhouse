import { describe, expect, test } from 'bun:test'
import { fechaPropuesta, filtrosDeNivel, lineaMasAdelante, mesesQueVienen, nombreMes } from '../masAdelante'

const HOY = '2026-12-24'

describe('Más adelante', () => {
  test('los 12 meses que vienen, cambiando de año', () => {
    const m = mesesQueVienen(HOY)
    expect(m.length).toBe(12)
    expect(m[0]).toEqual({ id: '2027-01', nombre: 'enero de 2027' })
    expect(m[11].id).toBe('2027-12')
    expect(mesesQueVienen('2026-05-10')[0]).toEqual({ id: '2026-06', nombre: 'junio' })
  })
  test('se propone tres semanas antes del mes, y nunca antes de una semana', () => {
    expect(fechaPropuesta('2027-03', HOY)).toBe('2027-02-08')
    expect(fechaPropuesta('2027-01', HOY)).toBe('2026-12-31')
    expect(fechaPropuesta('', HOY)).toBe('2027-02-22')
  })
  test('lo que dice la tarjeta', () => {
    expect(lineaMasAdelante({ empieza_mes: '2027-03', nivel_interes: 'a1-a2' }, HOY)).toBe('Quiere empezar en marzo de 2027 · A1-A2')
    expect(lineaMasAdelante({ nivel_interes: 'a1-a2' }, HOY)).toBe('Quiere empezar más adelante · A1-A2')
    expect(lineaMasAdelante({}, HOY)).toBe('')
    expect(nombreMes('2027-13')).toBe('')
  })
})

test('la lista de espera de intermedio, por su nombre y en su filtro', () => {
  expect(lineaMasAdelante({ nivel_interes: 'a1-a2', en_lista_intermedio: true }, HOY)).toBe('En la lista de espera de Holandés intermedio')
  expect(filtrosDeNivel([{ nivel_interes: 'a1-a2' }, { nivel_interes: '' }]).map((f) => `${f.nombre} ${f.n}`)).toEqual(['Todos 2', 'Nivel intermedio 1'])
  expect(filtrosDeNivel([]).map((f) => f.id)).toEqual(['', 'a1-a2'])
})
