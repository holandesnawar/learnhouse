import { describe, expect, test } from 'bun:test'
import { GUION_ENTRADA, seQuita } from '../entradaWeb'

/** Corre el guion del <head> en un navegador de mentira. */
function abrir(ruta: string, { guardado = {} as Record<string, string>, desde = '', app = false } = {}) {
  const clases: string[] = []
  const window: any = {
    location: { pathname: ruta, origin: 'https://app.test' },
    navigator: { userAgent: app ? 'Safari NawarApp/2.2' : 'Safari' },
    sessionStorage: {
      getItem: (k: string) => guardado[k] ?? null,
      setItem: (k: string, v: string) => void (guardado[k] = v),
      removeItem: (k: string) => void delete guardado[k],
    },
    document: { referrer: desde, documentElement: { classList: { add: (c: string) => clases.push(c) } } },
  }
  window.top = window
  new Function('window', GUION_ENTRADA)(window)
  return clases.includes('entrada')
}

describe('la pantalla de entrada en el navegador', () => {
  test('sale en la primera página de la pestaña y no en las siguientes', () => {
    const guardado = {}
    expect(abrir('/', { guardado })).toBe(true)
    expect(abrir('/mis-puntos', { guardado })).toBe(false)
  })
  test('sale al llegar al inicio de sesión y otra vez después de entrar', () => {
    const guardado = {}
    expect(abrir('/', { guardado })).toBe(true)
    expect(abrir('/login', { guardado })).toBe(true)
    expect(abrir('/', { guardado, desde: 'https://app.test/login' })).toBe(true)
    expect(abrir('/', { guardado })).toBe(false)
  })
  test('recargar el inicio de sesión no la repite, llegar desde la web sí', () => {
    const guardado = {}
    expect(abrir('/login', { guardado })).toBe(true)
    expect(abrir('/login', { guardado, desde: 'https://app.test/forgot' })).toBe(false)
    expect(abrir('/login', { guardado, desde: 'https://www.holandesnawar.com/' })).toBe(true)
  })
  test('nunca en la app, el Panel ni las páginas de fuera', () => {
    expect(abrir('/', { app: true })).toBe(false)
    for (const r of ['/dash', '/dash/estadisticas', '/auth/crear-cuenta', '/auth/matricula-formacion-nawar-a0-a1', '/forgot'])
      expect(abrir(r)).toBe(false)
  })
  test('se quita al estar lista, sin parpadear y con tope', () => {
    expect(seQuita(200, false)).toBe(false)
    expect(seQuita(700, false)).toBe(true)
    expect(seQuita(700, true)).toBe(false)
    expect(seQuita(4100, true)).toBe(true)
  })
})
