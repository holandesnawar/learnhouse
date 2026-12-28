import { describe, expect, test } from 'bun:test'
import type { Reunion } from '@services/reuniones/reuniones'
import { ahoraNL, cuandoEs, diaCercano, eventosDeReuniones, franjaHoras, listas, minutosDe, nombreSemana, porDia, repartir, seEntraYa, semanaDe, semanasDelMes, sumaMeses, terminada, type EventoEquipo } from '../reuniones'

const r = (x: Partial<Reunion>): Reunion => ({ id: 1, titulo: 'Enero', notas: '', lugar: '', duracion: 30, estado: 'confirmada', inicio: '2027-01-05T18:00', opciones: [], personas: [], creado_por: '', creado_por_id: 1, created_at: '', puedo: false, mia: false, mi_clave: '', me_toca: false, google: '', ...x })
const op = (id: string, inicio: string) => ({ id, inicio, si: 0, quizas: 0, no: 0, mejor: false })

describe('el calendario del equipo', () => {
  test('el mes, en semanas enteras de lunes a domingo', () => {
    const s = semanasDelMes('2026-12')
    expect(s[0][0]).toBe('2026-11-30')
    expect(s.at(-1)![6]).toBe('2027-01-03')
    expect(semanasDelMes('2027-02').length).toBe(4)
    expect(sumaMeses('2026-12', 1)).toBe('2027-01')
    expect(sumaMeses('2027-01', -1)).toBe('2026-12')
  })
  test('la hora es la escrita, sea cual sea la zona de quien mira', () => {
    expect(cuandoEs('2027-01-05T18:45', 30)).toBe('martes 5 de enero, de 18:45 a 19:15')
    expect(ahoraNL(new Date('2027-01-05T17:30:00Z'))).toBe('2027-01-05T18:30')
  })
  test('una propuesta sale en cada una de sus horas; dentro del día, por orden', () => {
    const e = porDia(eventosDeReuniones([r({}), r({ id: 2, estado: 'propuesta', inicio: '', opciones: [op('1', '2027-01-05T09:00'), op('2', '2027-01-06T09:00')] })]))
    expect(e['2027-01-05'].map((x) => x.id)).toEqual(['r2-1', 'r1'])
    expect(e['2027-01-06'][0].tipo).toBe('propuesta')
  })
  test('lo que me toca va aparte y lo terminado no sale', () => {
    const todas = [r({ id: 1, inicio: '2027-01-04T10:00' }), r({ id: 2, me_toca: true }), r({ id: 3, estado: 'propuesta', inicio: '' })]
    const l = listas(todas, '2027-01-05T08:00')
    expect([l.teToca, l.propuestas, l.proximas].map((x) => x.map((y) => y.id))).toEqual([[2], [3], []])
    expect(terminada(r({}), '2027-01-05T18:29')).toBe(false)
    expect(terminada(r({}), '2027-01-05T18:30')).toBe(true)
    const p = r({ estado: 'propuesta', inicio: '', opciones: [op('1', '2027-01-05T09:00')] })
    expect([terminada(p, '2027-01-05T08:00'), terminada(p, '2027-01-05T09:00')]).toEqual([false, true])
  })
  test('«Entrar» sale 15 minutos antes, si hay enlace', () => {
    const x = r({ lugar: 'https://meet.google.com/a' })
    expect(['17:44', '17:45', '18:29', '18:30'].map((h) => seEntraYa(x, `2027-01-05T${h}`))).toEqual([false, true, true, false])
    expect(seEntraYa(r({ lugar: 'La oficina' }), '2027-01-05T18:00')).toBe(false)
  })
  test('la semana, de lunes a domingo, y su nombre', () => {
    const s = semanaDe('2027-01-03')
    expect([s[0], s[6]]).toEqual(['2026-12-28', '2027-01-03'])
    expect(semanaDe('2026-12-28')[0]).toBe('2026-12-28')
    expect(nombreSemana(s)).toBe('28 dic – 3 ene 2027')
    expect(nombreSemana(semanaDe('2027-01-05'))).toBe('4 – 10 ene 2027')
    expect(['2026-12-28', '2026-12-29', '2026-12-30'].map((d) => diaCercano(d, '2026-12-28'))).toEqual(['Hoy', 'Mañana', 'miércoles 30 de diciembre'])
  })
  test('lo que se pisa va uno al lado del otro; lo demás, a todo lo ancho', () => {
    const e = (id: string, hora: string, duracion: number): EventoEquipo => ({ id, tipo: 'reunion', fecha: '2027-01-05', hora, duracion, titulo: id })
    const x = repartir([e('c', '11:00', 30), e('a', '09:00', 60), e('b', '09:30', 60), e('d', '10:15', 15)])
    expect(x.map((y) => [y.e.id, y.col, y.cols])).toEqual([['a', 0, 2], ['b', 1, 2], ['d', 0, 2], ['c', 0, 1]])
    expect(franjaHoras([e('a', '09:00', 60)])).toEqual([8, 20])
    expect(franjaHoras([e('a', '07:30', 60), e('b', '18:00', 180)])).toEqual([7, 21])
  })
  test('la duración escrita en una clase', () => {
    expect(['60 min', '3 h', '1,5 horas', '', '90', '2'].map(minutosDe)).toEqual([60, 180, 90, 60, 90, 120])
  })
})
