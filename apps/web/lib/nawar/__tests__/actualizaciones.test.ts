import { describe, expect, test } from 'bun:test'
import { diaCorto, dondeVa, paraClaude } from '../actualizaciones'

const c = (titulo: string, estado: any, nota = '') => ({ id: titulo, titulo, que: '', donde: ['escuela', 'app'] as any, tipo: 'mejora' as const, estado, dia: '', nota })

describe('actualizaciones', () => {
  test('lo que se copia separa lo listo de lo que falta', () => {
    const t = paraClaude({ semana: [c('Logo', 'listo'), c('Botón', 'apuntado', 'más grande')], siguiente: [c('Otro', 'listo')], fuera: [], versiones: [], apuntes: [{ id: '1', texto: 'uno\n dos', por: '', at: '' }], al_dia: true })
    expect(t).toContain('(ya listo):\n- Logo')
    expect(t).toContain('- Botón · Nota: más grande')
    expect(t).toContain('siguiente:\n- Otro')
    expect(t).toContain('- uno dos')
    expect(t).not.toContain('No hacer')
  })
  test('día y dónde', () => {
    expect(diaCorto('2026-12-22')).toBe('22 dic 2026')
    expect(diaCorto('')).toBe('')
    expect(dondeVa(c('x', 'listo'))).toBe('Escuela y App')
  })
})
