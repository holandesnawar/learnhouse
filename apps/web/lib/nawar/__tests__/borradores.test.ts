import { beforeEach, describe, expect, test } from 'bun:test'
import { borrarBorrador, claveBorrador, guardarBorrador, leerBorrador } from '../borradores'

const caja = new Map<string, string>()
beforeEach(() => {
  caja.clear()
  ;(globalThis as any).localStorage = {
    getItem: (k: string) => caja.get(k) ?? null,
    setItem: (k: string, v: string) => void caja.set(k, v),
    removeItem: (k: string) => void caja.delete(k),
  }
})

describe('borradores', () => {
  test('sin alguno de los datos no hay clave', () => {
    expect(claveBorrador('tarea', 3, 12)).toBe('tarea.3.12')
    expect(claveBorrador('tarea', undefined, 12)).toBe('')
  })
  test('guarda, lee y se borra al vaciarlo', () => {
    guardarBorrador('tarea.3.12', 'Ik woon in Utrecht\n')
    expect(leerBorrador('tarea.3.12')).toBe('Ik woon in Utrecht\n')
    expect(leerBorrador('tarea.3.13')).toBe('')
    borrarBorrador('tarea.3.12')
    expect(caja.size).toBe(0)
  })
  test('caduca a los 30 días y no revienta con basura', () => {
    caja.set('nawar.borrador.a', JSON.stringify({ t: 'viejo', at: Date.now() - 31 * 86400_000 }))
    caja.set('nawar.borrador.b', '{roto')
    expect(leerBorrador('a')).toBe('')
    expect(leerBorrador('b')).toBe('')
  })
  test('sin almacenamiento, no lanza', () => {
    ;(globalThis as any).localStorage = {
      getItem: () => { throw new Error('no') },
      setItem: () => { throw new Error('no') },
      removeItem: () => { throw new Error('no') },
    }
    guardarBorrador('a', 'x')
    expect(leerBorrador('a')).toBe('')
  })
})
