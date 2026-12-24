import { describe, expect, test } from 'bun:test'
import { esDeComprar, esDelPanel, queHaceAtras } from '../tiendas'

describe('nada de comprar dentro de la app', () => {
  test('la web que vende y los pagos no se abren', () => {
    for (const u of [
      'https://www.holandesnawar.com/',
      'https://holandesnawar.com/formacion',
      'https://blackfriday.holandesnawar.com/oferta',
      'https://buy.stripe.com/abc',
      'https://invoice.stripe.com/i/x',
      'https://www.mollie.com/checkout/x',
      'https://calendly.com/d/x',
    ])
      expect(esDeComprar(u)).toBe(true)
  })
  test('la escuela, lo legal y lo de fuera, sí', () => {
    for (const u of [
      'https://app.holandesnawar.com/calendario',
      'https://docs.holandesnawar.com/img/x.png',
      'https://www.holandesnawar.com/terminos',
      'https://www.vandale.nl/',
      'https://notstripe.com.evil.nl/',
      'mailto:info@holandesnawar.com',
      'x',
    ])
      expect(esDeComprar(u)).toBe(false)
  })
  test('en el Panel se trabaja', () => {
    expect(esDelPanel('/dash/estadisticas')).toBe(true)
    expect(esDelPanel('/equipo')).toBe(true)
    expect(esDelPanel('/dashboard')).toBe(false)
    expect(esDelPanel('/recursos')).toBe(false)
  })
})

describe('el botón atrás de Android', () => {
  const q = (hayVentana: boolean, ruta: string, puedeVolver: boolean) => queHaceAtras({ hayVentana, ruta, puedeVolver })
  test('primero cierra lo que haya abierto', () => expect(q(true, '/', true)).toBe('cerrar'))
  test('en el Inicio y al entrar, sale de la app', () => {
    expect(q(false, '/', true)).toBe('salir')
    expect(q(false, '/login', false)).toBe('salir')
  })
  test('en lo demás, vuelve; y si no hay a dónde, al Inicio', () => {
    expect(q(false, '/mensajes', true)).toBe('volver')
    expect(q(false, '/mensajes', false)).toBe('inicio')
  })
})
