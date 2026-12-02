/**
 * «+5 puntos» (02/12/2026): qué ha ganado el alumno desde la última vez que la
 * escuela lo miró. Puro, con test (`__tests__/puntosGanados.test.ts`).
 *
 * El navegador guarda una «foto» (total, nivel, papeletas y la fecha del último
 * punto que ya enseñó). Cuando la escuela trae puntos nuevos, se compara con la
 * foto y sale el aviso. La primera vez (sin foto) no se enseña nada: si no,
 * quien entra por primera vez vería «+180 puntos» de golpe.
 */

export type Foto = { total: number; nivel: number; papeletas: number; ultimo: string }

export type EventoPuntos = { tipo: string; puntos: number; cuando: string; texto: string }

export type Datos = {
  puntos_total: number
  nivel: { numero: number; nombre: string; significa?: string }
  historial: EventoPuntos[]
  por_papeleta: number
  sorteo: { mes_nombre: string; papeletas: number; para_la_siguiente: number; puntos: number }
}

export type Ganado = {
  puntos: number
  /** Lo que lo ha dado, lo más nuevo primero (como mucho 3). */
  motivos: string[]
  /** Puntos que lleva hacia la siguiente papeleta, antes y ahora (de 0 a por_papeleta). */
  antes: number
  ahora: number
  por_papeleta: number
  papeletas: number
  papeletaNueva: boolean
  mes_nombre: string
  nivelNuevo: { numero: number; nombre: string; significa?: string } | null
}

export function fotoDe(d: Datos): Foto {
  const ultimo = d.historial.reduce((m, e) => (e.cuando > m ? e.cuando : m), '')
  return { total: d.puntos_total, nivel: d.nivel.numero, papeletas: d.sorteo.papeletas, ultimo }
}

/** Lo ganado entre la foto y los datos nuevos, o null si no hay nada que enseñar. */
export function ganado(foto: Foto | null, d: Datos): Ganado | null {
  if (!foto) return null
  const puntos = d.puntos_total - foto.total
  if (puntos <= 0) return null
  const nuevos = d.historial.filter((e) => e.cuando > foto.ultimo)
  const motivos: string[] = []
  for (const e of nuevos) if (!motivos.includes(e.texto)) motivos.push(e.texto)
  const por = Math.max(1, d.por_papeleta || 10)
  const ahora = por - Math.max(0, Math.min(por, d.sorteo.para_la_siguiente || por))
  const papeletaNueva = d.sorteo.papeletas > foto.papeletas
  // Si ha caído papeleta, la barra viene de atrás: se llena entera y vuelve.
  const antes = papeletaNueva ? Math.max(0, por - Math.max(0, puntos - ahora)) : Math.max(0, ahora - puntos)
  return {
    puntos,
    motivos: motivos.slice(0, 3),
    antes,
    ahora,
    por_papeleta: por,
    papeletas: d.sorteo.papeletas,
    papeletaNueva,
    mes_nombre: (d.sorteo.mes_nombre || '').split(' ')[0],
    nivelNuevo: d.nivel.numero > foto.nivel ? d.nivel : null,
  }
}

/** Un ejemplo para enseñarlo sin ganar nada (`?puntos=demo`). */
export const EJEMPLO: Ganado = {
  puntos: 5,
  motivos: ['Tarea entregada: Mijn huis'],
  antes: 4,
  ahora: 9,
  por_papeleta: 10,
  papeletas: 2,
  papeletaNueva: false,
  mes_nombre: 'diciembre',
  nivelNuevo: null,
}

export const EJEMPLO_GRANDE: Ganado = {
  puntos: 20,
  motivos: ['Módulo 2 superado', 'Clase de la formación terminada'],
  antes: 0,
  ahora: 3,
  por_papeleta: 10,
  papeletas: 3,
  papeletaNueva: true,
  mes_nombre: 'diciembre',
  nivelNuevo: { numero: 3, nombre: 'Doorzetter', significa: 'Ya no lo dejas' },
}

/** Avisa a la escuela de que puede haber puntos nuevos (tras entregar algo). */
export function avisarPuntos(): void {
  try {
    window.dispatchEvent(new Event('nawar-puntos'))
  } catch {
    /* fuera del navegador */
  }
}
