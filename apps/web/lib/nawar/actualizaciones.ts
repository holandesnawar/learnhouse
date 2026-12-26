/**
 * Actualizaciones (22/12/2026): textos de la pantalla y lo que se copia para
 * pegarlo en el chat de Claude. Puro, con test. El servidor y el porqué, en
 * apps/api/src/services/actualizaciones/actualizaciones.py.
 */
import type { Actualizaciones, CambioEscuela } from '@services/panel/panel'

export const DONDE: Record<string, string> = { escuela: 'Escuela', web: 'Web', app: 'App' }
export const TIPO: Record<string, string> = { nuevo: 'Nuevo', mejora: 'Mejora', arreglo: 'Arreglo' }

export const dondeVa = (c: Pick<CambioEscuela, 'donde'>) => c.donde.map((d) => DONDE[d]).join(' y ')

export const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
export function diaCorto(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '')
  return m && MESES[+m[2] - 1] ? `${+m[3]} ${MESES[+m[2] - 1]} ${m[1]}` : ''
}

const linea = (c: CambioEscuela) => `- ${c.titulo}${c.nota ? ` · Nota: ${c.nota}` : ''}`

/** Lo decidido en la pantalla, en un texto para pegar en el chat. */
export function paraClaude(a: Actualizaciones): string {
  const partes: string[] = ['ACTUALIZACIONES DE LA ESCUELA']
  const listos = a.semana.filter((c) => c.estado === 'listo')
  const resto = a.semana.filter((c) => c.estado !== 'listo')
  const bloque = (titulo: string, lineas: string[]) => lineas.length && partes.push(`${titulo}\n${lineas.join('\n')}`)
  bloque('Para subir en esta tanda (ya listo):', listos.map(linea))
  bloque('En esta tanda, falta hacerlo:', resto.map(linea))
  bloque('Dejar para la siguiente:', a.siguiente.map(linea))
  bloque('No hacer:', a.fuera.map(linea))
  bloque('Apuntado por mí, sin mirar todavía:', a.apuntes.map((x) => `- ${x.texto.replace(/\s*\n\s*/g, ' ')}`))
  return partes.join('\n\n')
}
