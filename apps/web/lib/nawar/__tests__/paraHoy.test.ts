import { describe, expect, test } from 'bun:test'
import { bandejaDe, diaConNombre, enLaborable, enlaceLlamar, haceDias, masDias, rango, textoContacto } from '../paraHoy'

const c = (x: any) => ({ id: 1, motivo: 'sin-entrar', canal: 'whatsapp', resultado: 'enviado', nota: '', volver_el: '', por: '', por_id: 0, at: '', dia: '', ...x })

describe('Para hoy', () => {
  test('días y semanas', () => {
    expect(haceDias('2026-12-15T10:00:00Z', '2026-12-24')).toBe('hace 9 días')
    expect(haceDias('2026-12-23', '2026-12-24')).toBe('ayer')
    expect(haceDias('', '2026-12-24')).toBe('')
    expect(rango('2026-12-21')).toBe('21 – 27 dic')
    expect(rango('2026-12-28')).toBe('28 dic – 3 ene')
    expect(masDias('2026-12-31', 1)).toBe('2027-01-01')
    expect(enLaborable('2026-12-27')).toBe('2026-12-28')
    expect(enLaborable('2026-12-24')).toBe('2026-12-24')
    expect(diaConNombre('2026-12-24')).toBe('jueves 24 dic')
  })
  test('en qué lista va cada uno', () => {
    const a = (estado: string) => ({ recomendacion: { estado } }) as any
    expect(['hoy', 'esperando', 'direccion', 'pausa', 'bien'].map((e) => bandejaDe(a(e)))).toEqual(['hoy', 'esperando', 'esperando', 'bien', 'bien'])
  })
  test('qué se hizo', () => {
    expect(textoContacto(c({}))).toBe('WhatsApp enviado')
    expect(textoContacto(c({ canal: 'llamada', resultado: 'no-contesta' }))).toBe('Llamada: no contesta')
    expect(textoContacto(c({ canal: 'llamada', resultado: 'hablado' }))).toBe('Hablaron')
    expect(textoContacto(c({ resultado: 'pospuesto', volver_el: '2027-01-04' }))).toBe('Escribirle otra vez el 4 ene')
    expect(enlaceLlamar('+31 6 12-34')).toBe('tel:+3161234')
  })
})
