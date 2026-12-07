import { describe, expect, test } from 'bun:test'
import { markdownAHtml, pareceMarkdown } from '../markdownPegado'

describe('pegar Markdown', () => {
  test('## es Título (nivel 2) y ### Subtítulo (nivel 3)', () => {
    expect(markdownAHtml('## Uno\n### Dos\n# Tres')).toBe('<h2>Uno</h2><h3>Dos</h3><h2>Tres</h2>')
  })
  test('listas, negrita y párrafos', () => {
    const h = markdownAHtml('Hola **tú**\notra línea\n\n- a\n- b\n\n1. uno\n2. dos')
    expect(h).toBe('<p>Hola <strong>tú</strong><br>otra línea</p><ul><li><p>a</p></li><li><p>b</p></li></ul><ol><li><p>uno</p></li><li><p>dos</p></li></ol>')
  })
  test('no deja pasar HTML', () => {
    expect(markdownAHtml('<script>x</script>')).toBe('<p>&lt;script&gt;x&lt;/script&gt;</p>')
  })
  test('reconoce cuándo es Markdown', () => {
    expect(pareceMarkdown('## Título')).toBe(true)
    expect(pareceMarkdown('- punto')).toBe(true)
    expect(pareceMarkdown('Un texto normal.')).toBe(false)
  })
})
