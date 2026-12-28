import { expect, test } from 'bun:test'
import { cuandoToca, enDias, enElFiltro, porUrgencia } from '../seguimiento'

const a = (nombre: string, estado: string, pasos: any[] = []) => ({ nombre, como_va: { estado, por_que: '' }, pasos }) as any

test('lo vencido primero y luego quien peor va', () => {
  const lista = [a('Ana', 'bien'), a('Zoe', 'bien', [{ vencido: true, dia: '2026-12-27' }]), a('Leo', 'atencion'), a('Bea', 'atencion'), a('Pau', 'pausa'), a('Nil', 'nuevo')]
  expect(lista.sort(porUrgencia).map((x) => x.nombre)).toEqual(['Zoe', 'Bea', 'Leo', 'Nil', 'Ana', 'Pau'])
})
test('pasos para hoy: los de hoy y los que se pasaron', () => {
  const con = (dia: string) => a('Ana', 'bien', [{ dia, vencido: false }])
  expect(enElFiltro(con('2026-12-28'), 'hoy', '2026-12-28')).toBe(true)
  expect(enElFiltro(con('2026-12-20'), 'hoy', '2026-12-28')).toBe(true)
  expect(enElFiltro(con('2026-12-29'), 'hoy', '2026-12-28')).toBe(false)
  expect(enElFiltro(a('Ana', 'nuevo'), 'todos', '')).toBe(true)
})
test('cómo se dice el día', () => {
  const c = (d: string) => cuandoToca(d, '2026-12-28')
  expect([c('2026-12-28'), c('2026-12-29'), c('2027-01-01'), c('2027-01-04'), c('2026-12-27'), c('2026-12-20')]).toEqual(['Hoy', 'Mañana', 'Viernes', '4 ene', 'Era para ayer', 'Era para el 20 dic'])
  expect(enDias('2026-12-28', 7)).toBe('2027-01-04')
})
