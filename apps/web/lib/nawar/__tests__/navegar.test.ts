import { describe, expect, test } from 'bun:test'
import { esAlMomento } from '../navegar'

const AQUI = 'https://app.holandesnawar.com/dash/estadisticas?tab=matriculas'
describe('esAlMomento', () => {
  test('otra pestaña de la misma página del Panel no va al servidor', () => {
    expect(esAlMomento('/dash/estadisticas?tab=llamadas', AQUI)).toBe(true)
    expect(esAlMomento('https://app.holandesnawar.com/dash/estadisticas', AQUI)).toBe(true)
    expect(esAlMomento('/equipo?vista=manual', 'https://app.holandesnawar.com/equipo/?vista=tareas')).toBe(true)
  })
  test('otra página, otra web o una página que no lee la dirección, sí', () => {
    expect(esAlMomento('/equipo?vista=manual', AQUI)).toBe(false)
    expect(esAlMomento('https://www.holandesnawar.com/dash/estadisticas', AQUI)).toBe(false)
    expect(esAlMomento('/dash/avisos?tab=campana', 'https://app.holandesnawar.com/dash/avisos')).toBe(false)
    expect(esAlMomento('/dash/estadisticas?tab=x#abajo', AQUI)).toBe(false)
  })
})
