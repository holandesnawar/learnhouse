import { describe, expect, test } from 'bun:test'
import { FILTROS_DE_SERIE, filtrar, nombreDelDia, porDia, rango } from '../grabacionesLlamadas'

const hoy = new Date('2026-12-13T10:00:00Z') // domingo
const l = (inicio: string, nombre: string, extra: Partial<{ closer_id: number; url: string }> = {}) => ({
  inicio, nombre, email: nombre.toLowerCase() + '@x.com', closer_id: 1, url: '', ...extra,
})

describe('grabaciones de llamadas', () => {
  test('la semana va de lunes a domingo', () => {
    expect(rango(FILTROS_DE_SERIE, hoy)).toEqual(['2026-12-07', '2026-12-13'])
    expect(rango({ ...FILTROS_DE_SERIE, periodo: 'pasada' }, hoy)).toEqual(['2026-11-30', '2026-12-06'])
    expect(rango({ ...FILTROS_DE_SERIE, periodo: 'mes' }, hoy)).toEqual(['2026-12-01', '2026-12-13'])
  })
  test('filtra por fechas, nombre sin tildes, closer y grabación', () => {
    const todas = [
      l('2026-12-08T17:00:00Z', 'Ángela'),
      l('2026-12-01T17:00:00Z', 'Bea', { closer_id: 2, url: 'https://x' }),
      l('2026-12-12T23:30:00Z', 'Cris'), // domingo 13 en hora NL
    ]
    expect(filtrar(todas, FILTROS_DE_SERIE, hoy).map((x) => x.nombre)).toEqual(['Ángela', 'Cris'])
    expect(filtrar(todas, { ...FILTROS_DE_SERIE, periodo: 'todo', q: 'angela' }, hoy).map((x) => x.nombre)).toEqual(['Ángela'])
    expect(filtrar(todas, { ...FILTROS_DE_SERIE, periodo: 'todo', closer: 2 }, hoy).map((x) => x.nombre)).toEqual(['Bea'])
    expect(filtrar(todas, { ...FILTROS_DE_SERIE, periodo: 'todo', grabacion: 'sin' }, hoy).length).toBe(2)
    const grupos = porDia(todas)
    expect(grupos[0][0]).toBe('2026-12-13')
    expect(nombreDelDia('2026-12-13', hoy)).toBe('Hoy')
    expect(nombreDelDia('2026-12-08', hoy)).toBe('Martes, 8 de diciembre')
  })
})
