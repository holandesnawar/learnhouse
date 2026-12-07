/**
 * Pegar texto con formato Markdown en el editor de la escuela (07/12/2026).
 * «Si pongo ### que se ponga H2 y ## que se ponga H1»: al ESCRIBIR lo hacen
 * las reglas del editor; al PEGAR un texto plano con `## `, `- `, `1. ` o
 * `**negrita**`, esto lo pasa a HTML para que el editor lo entienda.
 *
 * En el editor, «Título» (el botón H1) es el nivel 2 y «Subtítulo» (H2) el 3:
 * `#` y `##` → nivel 2, `###` (o más) → nivel 3. Pura, con test.
 */

export function pareceMarkdown(texto: string): boolean {
  return /^(#{1,6} |[-*•] |\d+[.)] |> )/m.test(texto || '') || /\*\*[^*\n]+\*\*/.test(texto || '')
}

function escapar(t: string): string {
  return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function enLinea(t: string): string {
  let s = escapar(t)
  s = s.replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, (_m, txt, url) => `<a href="${url}">${txt}</a>`)
  s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
  s = s.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>')
  return s
}

export function markdownAHtml(texto: string): string {
  const lineas = (texto || '').replace(/\r\n?/g, '\n').split('\n')
  const out: string[] = []
  let lista: 'ul' | 'ol' | null = null
  let parrafo: string[] = []
  const cerrarParrafo = () => {
    if (parrafo.length) out.push(`<p>${parrafo.map(enLinea).join('<br>')}</p>`)
    parrafo = []
  }
  const cerrarLista = () => {
    if (lista) out.push(`</${lista}>`)
    lista = null
  }
  for (const cruda of lineas) {
    const l = cruda.trimEnd()
    const t = l.trim()
    if (!t) {
      cerrarParrafo()
      cerrarLista()
      continue
    }
    let m = /^(#{1,6})\s+(.*)$/.exec(t)
    if (m) {
      cerrarParrafo()
      cerrarLista()
      const nivel = m[1].length <= 2 ? 2 : 3
      out.push(`<h${nivel}>${enLinea(m[2])}</h${nivel}>`)
      continue
    }
    m = /^[-*•]\s+(.*)$/.exec(t)
    const n = /^\d+[.)]\s+(.*)$/.exec(t)
    if (m || n) {
      cerrarParrafo()
      const tipo = m ? 'ul' : 'ol'
      if (lista !== tipo) {
        cerrarLista()
        out.push(`<${tipo}>`)
        lista = tipo
      }
      out.push(`<li><p>${enLinea((m || n)![1])}</p></li>`)
      continue
    }
    m = /^>\s?(.*)$/.exec(t)
    if (m) {
      cerrarParrafo()
      cerrarLista()
      out.push(`<blockquote><p>${enLinea(m[1])}</p></blockquote>`)
      continue
    }
    cerrarLista()
    parrafo.push(t)
  }
  cerrarParrafo()
  cerrarLista()
  return out.join('')
}
