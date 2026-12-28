/**
 * El texto de un proceso (02/12/2026). Antes era texto con formato sencillo
 * (`## ` título, `- ` punto, `**negrita**`); desde hoy se escribe con el
 * editor de la escuela (Tiptap) y se guarda su JSON. Lo viejo se sigue
 * leyendo: al abrirlo en el editor se pasa a HTML (`htmlDeSencillo`) y se
 * guarda ya como JSON la primera vez que se cambia. Puro, con test.
 */
import { bloquesDeTexto, trozosNegrita } from './salaProfes'

export function esJson(texto: string): boolean {
  const t = (texto || '').trim()
  if (!t.startsWith('{')) return false
  try {
    const d = JSON.parse(t)
    return !!d && typeof d === 'object' && d.type === 'doc'
  } catch {
    return false
  }
}

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function linea(texto: string): string {
  return trozosNegrita(texto)
    .map((t) => {
      const conEnlaces = t.t
        .split(/(https?:\/\/[^\s<>()]+[^\s<>().,;:!?])/g)
        .map((x, i) => (i % 2 === 1 ? `<a href="${escapar(x)}">${escapar(x)}</a>` : escapar(x)))
        .join('')
      return t.negrita ? `<strong>${conEnlaces}</strong>` : conEnlaces
    })
    .join('')
}

/** El formato sencillo de antes, en HTML para el editor. */
export function htmlDeSencillo(texto: string): string {
  return bloquesDeTexto(texto)
    .map((b) => {
      if (b.tipo === 'h2') return `<h2>${linea(b.texto)}</h2>`
      if (b.tipo === 'h3') return `<h3>${linea(b.texto)}</h3>`
      if (b.tipo === 'ul') return `<ul>${b.items.map((t) => `<li><p>${linea(t)}</p></li>`).join('')}</ul>`
      if (b.tipo === 'ol') return `<ol>${b.items.map((t) => `<li><p>${linea(t)}</p></li>`).join('')}</ol>`
      return `<p>${linea('texto' in b ? b.texto : '')}</p>`
    })
    .join('')
}

/** Lo que hay que darle al editor: el JSON tal cual o lo viejo en HTML. */
export function paraElEditor(texto: string): string {
  return esJson(texto) ? texto : htmlDeSencillo(texto)
}

/** Solo las palabras (para buscar), sea cual sea el formato. */
export function textoPlano(texto: string): string {
  if (!esJson(texto)) return (texto || '').replace(/\*\*/g, '').replace(/^#+ |^[-•*] |^\d+[.)] /gm, '')
  const partes: string[] = []
  const recorrer = (n: any) => {
    if (!n || typeof n !== 'object') return
    if (typeof n.text === 'string') partes.push(n.text)
    if (Array.isArray(n.content)) {
      n.content.forEach(recorrer)
      partes.push(' ')
    }
  }
  try {
    recorrer(JSON.parse(texto))
  } catch {
    return ''
  }
  return partes.join('').replace(/\s+/g, ' ').trim()
}

/** Los títulos del proceso, para el índice de la página abierta. */
export function titulosDe(texto: string): string[] {
  if (!esJson(texto)) return bloquesDeTexto(texto).filter((b) => b.tipo === 'h2').map((b) => ('texto' in b ? b.texto.replace(/\*\*/g, '') : ''))
  try {
    const d = JSON.parse(texto)
    return (d.content || [])
      .filter((n: any) => n.type === 'heading' && n.attrs?.level === 2)
      .map((n: any) => (n.content || []).map((x: any) => x.text || '').join(''))
      .filter(Boolean)
  } catch {
    return []
  }
}

/** Cuánto se tarda en leerlo, en minutos. */
export function minutosDe(texto: string): number {
  return Math.max(1, Math.round(textoPlano(texto).split(/\s+/).filter(Boolean).length / 200))
}
