import { describe, expect, test } from 'bun:test'
import { inicial, juntarCuenta, leerLista, MAX_CUENTAS, nombreDePila, quitarCuenta } from '../cuentasApp'

describe('cuentas recordadas en la app', () => {
  test('la última usada va arriba y no se repite', () => {
    let l = juntarCuenta([], { email: 'Ana@X.nl', nombre: 'Ana López', ultima: 1 })
    l = juntarCuenta(l, { email: 'rida@x.nl', nombre: 'Rida', ultima: 2 })
    l = juntarCuenta(l, { email: 'ana@x.nl', nombre: 'Ana López', ultima: 3 })
    expect(l.map((c) => c.email)).toEqual(['ana@x.nl', 'rida@x.nl'])
  })
  test('como mucho cinco y nada sin correo', () => {
    let l: ReturnType<typeof juntarCuenta> = []
    for (let i = 0; i < 8; i++) l = juntarCuenta(l, { email: `a${i}@x.nl`, nombre: '', ultima: i + 1 })
    expect(l.length).toBe(MAX_CUENTAS)
    expect(l[0].email).toBe('a7@x.nl')
    expect(l[0].nombre).toBe('a7')
    expect(juntarCuenta(l, { email: 'sin-arroba', nombre: 'x', ultima: 9 })).toBe(l)
  })
  test('leer no se fía de lo guardado', () => {
    expect(leerLista(null)).toEqual([])
    expect(leerLista('no es json')).toEqual([])
    const l = leerLista(JSON.stringify([{ email: 'A@x.nl', nombre: 'A', foto: 'javascript:alert(1)', ultima: 1 }, { nombre: 'sin' }]))
    expect(l).toEqual([{ email: 'a@x.nl', nombre: 'A', foto: undefined, ultima: 1 }])
  })
  test('quitar, nombre de pila e inicial', () => {
    expect(quitarCuenta([{ email: 'a@x.nl', nombre: 'A', ultima: 1 }], 'A@X.NL')).toEqual([])
    expect(nombreDePila('Rida Boulaich Nawar')).toBe('Rida')
    expect(inicial({ nombre: '', email: 'zoe@x.nl' })).toBe('Z')
  })
})
