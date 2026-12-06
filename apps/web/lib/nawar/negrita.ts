/**
 * Negrita como en WhatsApp (06/12/2026, usuario: "que si pones *algo dentro
 * de las estrellitas* se ponga en negrita"). Vale en el chat, las
 * publicaciones, los comentarios, los hilos y Mensajes.
 *
 * Reglas, las de WhatsApp: el asterisco de abrir va al principio o después de
 * algo que no es letra ni número; el de cerrar, al final o antes de algo que
 * no es letra ni número; dentro no empieza ni acaba con espacio y no cambia de
 * línea. Así «2*3*4» o un asterisco suelto no se tocan.
 */

export type TrozoNegrita = { texto: string; negrita: boolean }

const NEGRITA = /(^|[^\p{L}\p{N}*])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?=$|[^\p{L}\p{N}*])/gu

export function partirNegrita(texto: string): TrozoNegrita[] {
  const out: TrozoNegrita[] = []
  if (!texto) return out
  let desde = 0
  NEGRITA.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = NEGRITA.exec(texto))) {
    const inicio = m.index + m[1].length
    if (inicio > desde) out.push({ texto: texto.slice(desde, inicio), negrita: false })
    out.push({ texto: m[2], negrita: true })
    desde = inicio + m[2].length + 2
    NEGRITA.lastIndex = desde
  }
  if (desde < texto.length) out.push({ texto: texto.slice(desde), negrita: false })
  return out
}

/** Un documento del editor (Tiptap) con la negrita de los asteriscos puesta. */
export function docConNegrita(doc: any): any {
  if (!doc || typeof doc !== 'object') return doc
  if (!Array.isArray(doc.content)) return doc
  const content: any[] = []
  for (const n of doc.content) {
    if (n && n.type === 'text' && typeof n.text === 'string' && !(n.marks || []).some((mk: any) => mk?.type === 'code')) {
      const trozos = partirNegrita(n.text)
      if (trozos.length <= 1 && !trozos[0]?.negrita) {
        content.push(n)
        continue
      }
      for (const t of trozos) {
        const marks = [...(n.marks || [])]
        if (t.negrita && !marks.some((mk: any) => mk?.type === 'bold')) marks.push({ type: 'bold' })
        content.push({ ...n, text: t.texto, ...(marks.length ? { marks } : {}) })
      }
    } else {
      content.push(docConNegrita(n))
    }
  }
  return { ...doc, content }
}
