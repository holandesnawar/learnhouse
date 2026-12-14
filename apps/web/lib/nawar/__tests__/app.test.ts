import { describe, expect, test } from 'bun:test'
import { esDeOtraApp, nombreDeArchivo, pareceDescarga } from '../app'

describe('la app de la escuela: enlaces y descargas', () => {
  test('qué se abre en su propia app', () => {
    expect(esDeOtraApp('https://wa.me/31612345678?text=hola')).toBe(true)
    expect(esDeOtraApp('mailto:info@holandesnawar.com')).toBe(true)
    expect(esDeOtraApp('tel:+31612345678')).toBe(true)
    expect(esDeOtraApp('https://calendly.com/x')).toBe(false)
  })
  test('qué es una descarga', () => {
    expect(pareceDescarga('https://app.holandesnawar.com/content/werkboek.pdf', false)).toBe(true)
    expect(pareceDescarga('blob:https://app.holandesnawar.com/abc', false)).toBe(true)
    expect(pareceDescarga('https://app.holandesnawar.com/presentacion/9', false)).toBe(false)
    // Una página que luego monta el PDF no es una descarga: el PDF sale con un blob.
    expect(pareceDescarga('https://app.holandesnawar.com/pizarra/9?descargar=1', false)).toBe(false)
    expect(pareceDescarga('https://app.holandesnawar.com/api/v1/tareas/audio/3/alumno', false)).toBe(true)
    expect(pareceDescarga('https://app.holandesnawar.com/curso', true)).toBe(true)
  })
  test('el nombre del archivo', () => {
    expect(nombreDeArchivo('https://x/a/Werkboek%20M1.pdf')).toBe('Werkboek M1.pdf')
    expect(nombreDeArchivo('https://x/a', 'notas.csv')).toBe('notas.csv')
    expect(nombreDeArchivo('https://x/a', '', 'attachment; filename="Factura NAWAR-1.pdf"')).toBe('Factura NAWAR-1.pdf')
    expect(nombreDeArchivo('blob:https://x/123')).toBe('archivo')
  })
})
