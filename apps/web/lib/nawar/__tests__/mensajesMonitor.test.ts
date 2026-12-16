import { describe, expect, test } from 'bun:test'
import { MENSAJES_MONITOR, enlaceWhatsApp, faltaPrefijo, rellenar } from '../mensajesMonitor'

describe('mensajes del monitor', () => {
  test('rellena el nombre de pila del alumno y del monitor', () => {
    const t = rellenar(MENSAJES_MONITOR[0].texto, { nombre: 'Ana García', yo: 'Miguel Pérez' })
    expect(t.startsWith('¡Holaa Ana! 👋 Soy Miguel, el monitor')).toBe(true)
    expect(t).not.toContain('{')
  })
  test('sin nombre no deja huecos raros', () => {
    expect(rellenar('¡Hola {nombre}! Soy {yo}, el monitor.', { nombre: '', yo: '' })).toBe('¡Hola! Soy el monitor.')
  })
  test('todos los mensajes llevan {yo} y ninguno se repite', () => {
    for (const m of MENSAJES_MONITOR) expect(m.texto).toContain('{yo}')
    expect(new Set(MENSAJES_MONITOR.map((m) => m.id)).size).toBe(MENSAJES_MONITOR.length)
  })
  test('el enlace de WhatsApp lleva solo cifras', () => {
    expect(enlaceWhatsApp('+31 6 1234 5678', 'Hola')).toBe('https://wa.me/31612345678?text=Hola')
    expect(enlaceWhatsApp('0034 600 11 22 33', 'a b')).toBe('https://wa.me/34600112233?text=a%20b')
    expect(enlaceWhatsApp('', 'x')).toBe('https://wa.me/?text=x')
  })
  test('avisa si falta el prefijo del país', () => {
    expect(faltaPrefijo('0612345678')).toBe(true)
    expect(faltaPrefijo('+31612345678')).toBe(false)
    expect(faltaPrefijo('')).toBe(false)
  })
})
