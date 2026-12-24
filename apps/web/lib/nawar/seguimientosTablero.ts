/**
 * Las etapas dentro de «Contactado» (24/12/2026; usuario: «arriba del todo solo
 * salen los que contactaste por tercera vez, para encontrar los demás es una
 * mierda… y que no sea en más columnas»). La columna lleva arriba una lista
 * corta con cada etapa y cuántos hay, siempre a la vista; al tocar una, la
 * columna enseña solo esos. Antes iban todos seguidos, del tercero al primero.
 */

/** 'todos', o cuántos seguimientos lleva apuntados (0-3). */
export type EtapaSeguimiento = 'todos' | 0 | 1 | 2 | 3

export const ETAPAS_SEGUIMIENTO: { id: EtapaSeguimiento; nombre: string }[] = [
  { id: 'todos', nombre: 'Todos' },
  { id: 0, nombre: 'Sin seguimiento' },
  { id: 1, nombre: '1.er seguimiento' },
  { id: 2, nombre: '2.º seguimiento' },
  { id: 3, nombre: '3.º y último' },
]

type ConSeguimiento = { intentos?: number; intento_at?: string }

const nivel = (t: ConSeguimiento) => Math.min(3, Math.max(0, t.intentos ?? 0)) as 0 | 1 | 2 | 3

export function contarSeguimientos(tarjetas: ConSeguimiento[]): Record<string, number> {
  const n: Record<string, number> = { todos: tarjetas.length, 0: 0, 1: 0, 2: 0, 3: 0 }
  for (const t of tarjetas) n[nivel(t)]++
  return n
}

const instante = (iso?: string) => {
  const n = Date.parse(iso || '')
  return Number.isNaN(n) ? 0 : n
}

/**
 * Las de esa etapa. En «Todos» y «Sin seguimiento», en el orden en que vienen
 * (lo más nuevo arriba). Del 1 al 3, primero quien lleva más tiempo esperando
 * desde el último seguimiento: es a quien le toca el siguiente.
 */
export function deLaEtapa<T extends ConSeguimiento>(tarjetas: T[], etapa: EtapaSeguimiento): T[] {
  if (etapa === 'todos') return tarjetas
  const suyas = tarjetas.filter((t) => nivel(t) === etapa)
  if (etapa === 0) return suyas
  return suyas.sort((a, b) => instante(a.intento_at) - instante(b.intento_at))
}

/** Lo guardado en el navegador, si vale. */
export function leerEtapa(guardada: string | null): EtapaSeguimiento {
  return ETAPAS_SEGUIMIENTO.find((e) => String(e.id) === guardada)?.id ?? 'todos'
}
