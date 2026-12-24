import { describe, expect, test } from 'bun:test'
import { fechaPropuesta, lineaMasAdelante, mesesQueVienen, nombreMes } from '../masAdelante'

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
