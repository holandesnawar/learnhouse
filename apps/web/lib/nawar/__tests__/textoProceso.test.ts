import { describe, expect, test } from 'bun:test'
import { esJson, htmlDeSencillo, paraElEditor, textoPlano, titulosDe } from '../textoProceso'

const JSON_DOC = JSON.stringify({
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Antes de la llamada' }] },
    { type: 'paragraph', content: [{ type: 'text', text: 'Mira su ficha.' }] },
  ],
})

describe('texto de un proceso', () => {
  test('lo viejo pasa a HTML con títulos, listas, negrita y enlaces', () => {
    const h = htmlDeSencillo('## Antes\n- Mira **su ficha**\n1. Llama\nVer https://loom.com/x <b>')
    expect(h).toContain('<h2>Antes</h2>')
    expect(h).toContain('<ul><li><p>Mira <strong>su ficha</strong></p></li></ul>')
    expect(h).toContain('<ol><li><p>Llama</p></li></ol>')
    expect(h).toContain('<a href="https://loom.com/x">')
    expect(h).toContain('&lt;b&gt;')
  })

  test('el JSON del editor se reconoce y se da tal cual', () => {
    expect(esJson(JSON_DOC)).toBe(true)
    expect(esJson('{no')).toBe(false)
    expect(esJson('## hola')).toBe(false)
    expect(paraElEditor(JSON_DOC)).toBe(JSON_DOC)
  })

  test('texto plano y títulos en los dos formatos', () => {
    expect(textoPlano(JSON_DOC)).toBe('Antes de la llamada Mira su ficha.')
    expect(textoPlano('## Hola\n- **uno**')).toBe('Hola\nuno')
    expect(titulosDe(JSON_DOC)).toEqual(['Antes de la llamada'])
    expect(titulosDe('## Uno\ntexto\n## Dos')).toEqual(['Uno', 'Dos'])
  })
})
