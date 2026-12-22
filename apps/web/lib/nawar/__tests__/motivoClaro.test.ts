import { expect, test } from 'bun:test'
import { motivoClaro } from '../motivoClaro'

test('lo de la escuela tal cual; lo de la red, en claro', () => {
  expect(motivoClaro(new Error('No tienes acceso a esta clase'), 'x')).toBe('No tienes acceso a esta clase')
  for (const m of ['Load failed', 'Failed to fetch', 'Error 503', '']) expect(motivoClaro(new Error(m), 'No se ha podido cargar')).toBe('No se ha podido cargar')
  expect(motivoClaro(null, 'x')).toBe('x')
})
