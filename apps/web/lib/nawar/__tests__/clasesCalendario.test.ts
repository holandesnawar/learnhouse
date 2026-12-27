import { describe, expect, test } from 'bun:test'
import { esLaMisma, eventosDeClases, horaLimpia } from '../clasesCalendario'
import { nextBroadcastLabel, proximaFecha } from '@/lib/course/weeklyClass'

const viernes = new Date('2026-12-25T10:00:00')
const master = {
  uuid: 'course_m1',
  nombre: 'Masterclass',
  recuadro: { next_weekday: '2', schedule: '19:00', teacher: 'Luna' },
  semanas: [{ id: 7, fecha: '2026-12-22', tema: 'Eten' }],
}
const navidad = { date: '2026-12-21', hasta: '2027-01-03', tipo: 'vacaciones', title: 'Vacaciones' }

describe('las clases en el calendario', () => {
  test('salen las creadas y la próxima, con hora, profe y su página', () => {
    expect(eventosDeClases([master], [], viernes)).toEqual([
      { id: 'clase-m1-7', title: 'Masterclass: Eten', date: '2026-12-22', time: '19:00', description: 'Con Luna', clase: '/course/m1', semana: 7 },
      { id: 'clase-m1-proxima', title: 'Masterclass', date: '2026-12-29', time: '19:00', description: 'Con Luna', clase: '/course/m1' },
    ])
  })
  test('en vacaciones, la próxima es la primera de después', () => {
    expect(eventosDeClases([master], [navidad], viernes).map((e) => e.date)).toEqual(['2026-12-22', '2027-01-05'])
  })
  test('si ya estaba escrita a mano ese día, no se repite', () => {
    expect(eventosDeClases([master], [{ title: 'Masterclass: el orden de la frase', date: '2026-12-29' }], viernes)).toHaveLength(1)
    expect(esLaMisma({ title: 'Spreekclub: practica', date: '2026-12-29' }, 'Spreek Club')).toBe(true)
    expect(esLaMisma({ title: 'Café en Utrecht', date: '2026-12-29' }, 'Conversatieles')).toBe(false)
  })
  test('la hora escrita de cualquier forma', () => {
    expect(['19:00', '9.30 h', '18:00 - 21:00', ''].map(horaLimpia)).toEqual(['19:00', '09:30', '18:00', ''])
  })
})

describe('al equipo no le salen dobles', () => {
  test('un evento a mano tapa la clase aunque lleve su grupo detrás', () => {
    const c = { uuid: 'c1', nombre: 'Conversatieles · Groep blauw', recuadro: null, semanas: [{ id: 3, fecha: '2026-12-07', tema: '' }] }
    expect(eventosDeClases([c], [{ title: 'Conversatieles', date: '2026-12-07' } as any], new Date('2026-12-01T10:00:00'))).toEqual([])
    expect(eventosDeClases([c], [], new Date('2026-12-01T10:00:00'))[0]?.semana).toBe(3)
  })
})

describe('próxima clase y vacaciones', () => {
  const cerrado = (d: string) => d >= '2026-12-21' && d <= '2027-01-03'
  test('la que se repite se salta las vacaciones; una sesión creada, no', () => {
    expect(proximaFecha('1,5', '', viernes, [], '18:00', cerrado)).toBe('2027-01-04')
    expect(proximaFecha('1,5', '', viernes, ['2026-12-28'], '18:00', cerrado)).toBe('2026-12-28')
    expect(proximaFecha('', '2026-12-30', viernes, [], '18:00', cerrado)).toBe('2026-12-30')
    expect(nextBroadcastLabel('2', '', '—', viernes, [], '19:00', () => true)).toBe('—')
  })
})
