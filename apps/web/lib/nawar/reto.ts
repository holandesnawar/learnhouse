/**
 * El reto de la semana (23/12/2026, EN PRUEBAS): lo puro de la pantalla.
 * La explicación entera, en apps/api/src/services/opdracht/opdracht.py.
 */

export type NivelReto = 'facil' | 'completa'
export type TipoReto = 'conversacion' | 'solo' | 'escrito'

export interface TurnoReto {
  nl: string
  es: string
  pide: string
  ejemplo: string
  facil: boolean
  nl_facil?: string
  es_facil?: string
}

export interface DatosReto {
  titulo: string
  nl: string
  modulo: number
  tipo: TipoReto
  quien: string
  situacion: string
  turnos: TurnoReto[]
  puntos: { texto: string; facil: boolean }[]
  frases: { nl: string; es: string }[]
  ejemplo: string
  duracion: Record<NivelReto, string>
  estandares: number[]
  datos_inventados: boolean
}

export interface PasoReto {
  /** El número de turno con el que se guarda la grabación. */
  turno: number
  /** Lo que dice la otra persona (vacío si lo cuenta de un tirón). */
  nl: string
  es: string
  pide: string
  ejemplo: string
}

/** Las grabaciones que pide un reto en esa versión, en orden. Igual que
 *  `turnos_de` en el servidor: una por turno, o una sola. */
export function pasosDe(r: DatosReto, nivel: NivelReto): PasoReto[] {
  if (r.tipo !== 'conversacion') return [{ turno: 0, nl: '', es: '', pide: '', ejemplo: r.ejemplo }]
  return r.turnos
    .map((t, i) => ({
      turno: i,
      nl: (nivel === 'facil' && t.nl_facil) || t.nl,
      es: (nivel === 'facil' && t.es_facil) || t.es,
      pide: t.pide,
      ejemplo: t.ejemplo,
      facil: t.facil,
    }))
    .filter((t) => nivel === 'completa' || t.facil)
    .map(({ facil: _f, ...t }) => t)
}

/** Lo que tiene que decir, para la lista de «Lo que vas a decir». */
export function loQueDices(r: DatosReto, nivel: NivelReto): string[] {
  if (r.tipo === 'conversacion') return pasosDe(r, nivel).map((p) => p.pide)
  return r.puntos.filter((p) => nivel === 'completa' || p.facil).map((p) => p.texto)
}

/** «¿Fácil o completa?»: a quien ya hizo un reto, la suya de la última vez;
 *  a los demás, la fácil. */
export function nivelDeSerie(anteriores: { lunes: string; nivel: NivelReto }[]): NivelReto {
  const ultimo = [...anteriores].sort((a, b) => b.lunes.localeCompare(a.lunes))[0]
  return ultimo?.nivel === 'completa' ? 'completa' : 'facil'
}

/** «0:07», «1:12». */
export function mmss(seg: number): string {
  const s = Math.max(0, Math.round(seg || 0))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** «21 dic» · «21 – 27 dic» · «28 dic – 3 ene», de una fecha AAAA-MM-DD. */
export function diaCorto(iso: string): string {
  const d = new Date(`${iso}T12:00:00Z`)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' }).replace('.', '')
}
export function semanaCorta(lunes: string): string {
  const a = new Date(`${lunes}T12:00:00Z`)
  if (Number.isNaN(a.getTime())) return ''
  const b = new Date(a.getTime() + 6 * 86400000)
  if (a.getUTCMonth() === b.getUTCMonth()) return `${a.getUTCDate()} – ${diaCorto(b.toISOString().slice(0, 10))}`
  return `${diaCorto(lunes)} – ${diaCorto(b.toISOString().slice(0, 10))}`
}

/** Cuánto le queda, para la tarjeta: «hasta el domingo», «hasta mañana», «hoy es el último día». */
export function cuantoQueda(hoy: string, hasta: string): string {
  const dias = Math.round((Date.parse(`${hasta}T12:00:00Z`) - Date.parse(`${hoy}T12:00:00Z`)) / 86400000)
  if (dias < 0) return 'Aún puedes entregarlo'
  if (dias === 0) return 'Hoy es el último día'
  if (dias === 1) return 'Tienes hasta mañana'
  return 'Tienes hasta el domingo'
}

/** Lo que ha mejorado desde el reto anterior, en una frase. Sin mejoras, vacío
 *  (nunca se le dice «has empeorado»: baja la nota porque el reto es otro). */
export function queHaMejorado(cambios: Record<string, number>, criterios: { id: string; nombre: string }[]): string {
  const sube = criterios.filter((c) => (cambios?.[c.id] || 0) > 0).map((c) => c.nombre.toLowerCase())
  if (!sube.length) return ''
  const lista = sube.length === 1 ? sube[0] : `${sube.slice(0, -1).join(', ')} y ${sube[sube.length - 1]}`
  return `Has subido en ${lista}`
}

/** Palabras que proponerle al profe para repetir: las de las frases de ayuda,
 *  largas y sin repetir (las cortas no suelen dar problemas). */
export function palabrasPropuestas(r: Pick<DatosReto, 'frases'>, max = 10): string[] {
  const vistas = new Set<string>()
  const out: string[] = []
  for (const f of r.frases) {
    for (const cruda of f.nl.replace(/[.,!?…«»]/g, ' ').split(/\s+/)) {
      const p = cruda.trim()
      const k = p.toLowerCase()
      // Sin nombres propios (mayúscula en mitad de frase) ni números.
      if (p.length < 5 || /\d/.test(p) || vistas.has(k) || (p !== k && !f.nl.startsWith(p))) continue
      vistas.add(k)
      out.push(k)
    }
  }
  return out.sort((a, b) => b.length - a.length).slice(0, max)
}
