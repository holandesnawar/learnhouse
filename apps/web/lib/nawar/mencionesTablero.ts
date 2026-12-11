/**
 * @menciones en los comentarios de los Tableros (11/12/2026).
 *
 * Al escribir @ salen las personas que ven el tablero; al elegir una se
 * escribe «@Nombre Apellido » y, al mandar, van sus ids (las que sigan en el
 * texto). El servidor se queda solo con las que ven el tablero y les avisa en
 * la campana y en el móvil (apps/api/src/services/produccion/compartir.py).
 */

export interface PersonaMencion {
  id: number
  nombre: string
}

/** Lo escrito tras la @ que se está tecleando (vale con espacios: «@Luna Ze»). */
const EN_CURSO = /(?:^|\s)@([^\s@][^@\n]{0,40}|)$/

const sinAcentos = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

export function mencionEnCurso(hastaElCursor: string): string | null {
  const m = EN_CURSO.exec(hastaElCursor)
  return m ? m[1] : null
}

/** Las personas que casan con lo escrito (por el principio de cualquier palabra). */
export function sugerir(consulta: string, personas: PersonaMencion[], yoId: number, max = 6): PersonaMencion[] {
  const q = sinAcentos(consulta.trim())
  return personas
    .filter((p) => p.id !== yoId)
    .filter((p) => {
      if (!q) return true
      const n = sinAcentos(p.nombre)
      return n.startsWith(q) || n.split(/\s+/).some((w) => w.startsWith(q))
    })
    .slice(0, max)
}

/** Cambia la @ a medias antes del cursor por «@Nombre ». */
export function ponerMencion(texto: string, cursor: number, nombre: string): { texto: string; cursor: number } {
  const antes = texto.slice(0, cursor)
  const m = EN_CURSO.exec(antes)
  if (!m) return { texto, cursor }
  const inicio = m.index + (m[0].startsWith('@') ? 0 : 1)
  const nuevo = `${antes.slice(0, inicio)}@${nombre} `
  return { texto: nuevo + texto.slice(cursor), cursor: nuevo.length }
}

/** Los ids de las personas cuyo «@Nombre» está en el texto. */
export function idsMencionados(texto: string, personas: PersonaMencion[]): number[] {
  const t = sinAcentos(texto)
  return personas.filter((p) => p.nombre && t.includes('@' + sinAcentos(p.nombre))).map((p) => p.id)
}

/** El texto partido para pintar en negrita las menciones de esas personas. */
export function trozos(texto: string, nombres: string[]): { texto: string; mencion: boolean }[] {
  const validos = nombres.filter(Boolean).sort((a, b) => b.length - a.length)
  if (!validos.length) return [{ texto, mencion: false }]
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`@(?:${validos.map(esc).join('|')})`, 'gi')
  const out: { texto: string; mencion: boolean }[] = []
  let desde = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(texto))) {
    if (m.index > desde) out.push({ texto: texto.slice(desde, m.index), mencion: false })
    out.push({ texto: m[0], mencion: true })
    desde = m.index + m[0].length
  }
  if (desde < texto.length) out.push({ texto: texto.slice(desde), mencion: false })
  return out
}
