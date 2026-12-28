/**
 * El calendario de las reuniones del equipo, lo puro (test en
 * `__tests__/reuniones.test.ts`). Las horas llegan escritas en hora de Países
 * Bajos y sin zona («2027-01-05T18:00»): aquí se leen por trozos, sin pasar por
 * la zona del ordenador de quien mira.
 */
import type { Reunion } from '@services/reuniones/reuniones'

export type EventoEquipo = {
  id: string
  tipo: 'reunion' | 'propuesta' | 'clase'
  fecha: string
  hora: string
  titulo: string
  detalle?: string
  color?: string
  /** La reunión, o la clase a la que lleva. */
  reunion?: Reunion
  href?: string
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

const utc = (fecha: string) => new Date(`${fecha.slice(0, 10)}T12:00:00Z`)
export const sumaDias = (fecha: string, n: number) => new Date(utc(fecha).getTime() + n * 86400000).toISOString().slice(0, 10)
export const mesDe = (fecha: string) => fecha.slice(0, 7)
export const sumaMeses = (mes: string, n: number) => {
  const [a, m] = mes.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1 + n, 15)).toISOString().slice(0, 7)
}
export const nombreMes = (mes: string) => `${MESES[Number(mes.slice(5, 7)) - 1]} ${mes.slice(0, 4)}`

/** Las semanas enteras (de lunes a domingo) que tocan ese mes. */
export function semanasDelMes(mes: string): string[][] {
  const primero = `${mes}-01`
  const lunes = sumaDias(primero, -((utc(primero).getUTCDay() + 6) % 7))
  const out: string[][] = []
  for (let d = lunes; mesDe(d) <= mes; d = sumaDias(d, 7)) out.push(Array.from({ length: 7 }, (_, i) => sumaDias(d, i)))
  return out
}

/** «martes 5 de enero». */
export const diaLargo = (inicio: string) => {
  const d = utc(inicio)
  return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`
}
export const horaDe = (inicio: string) => inicio.slice(11, 16)
export function horaFin(inicio: string, duracion: number): string {
  const [h, m] = horaDe(inicio).split(':').map(Number)
  const t = (h * 60 + m + duracion) % 1440
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}
/** «martes 5 de enero, de 18:00 a 18:30». */
export const cuandoEs = (inicio: string, duracion: number) => `${diaLargo(inicio)}, de ${horaDe(inicio)} a ${horaFin(inicio, duracion)}`

/** Ahora mismo en Países Bajos: «2027-01-05T17:42». */
export function ahoraNL(d = new Date()): string {
  const p = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam', dateStyle: 'short', timeStyle: 'short' }).format(d)
  return p.replace(' ', 'T').slice(0, 16)
}

/** Lo que va en el calendario: las confirmadas en su hora y las propuestas en cada una de las suyas. */
export function eventosDeReuniones(reuniones: Reunion[]): EventoEquipo[] {
  return reuniones.flatMap((r): EventoEquipo[] =>
    r.estado === 'confirmada'
      ? [{ id: `r${r.id}`, tipo: 'reunion', fecha: r.inicio.slice(0, 10), hora: horaDe(r.inicio), titulo: r.titulo, reunion: r }]
      : r.opciones.map((o) => ({ id: `r${r.id}-${o.id}`, tipo: 'propuesta', fecha: o.inicio.slice(0, 10), hora: horaDe(o.inicio), titulo: r.titulo, reunion: r }))
  )
}

export function porDia(eventos: EventoEquipo[]): Record<string, EventoEquipo[]> {
  const out: Record<string, EventoEquipo[]> = {}
  for (const e of eventos) (out[e.fecha] = out[e.fecha] || []).push(e)
  for (const k of Object.keys(out)) out[k].sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99') || a.titulo.localeCompare(b.titulo))
  return out
}

/** ¿Ha terminado ya? */
export const terminada = (r: Reunion, ahora: string): boolean =>
  // Una propuesta que nadie cerró: cuando han pasado todas sus horas.
  (r.estado === 'propuesta' && r.opciones.length > 0 && r.opciones.every((o) => o.inicio <= ahora)) ||
  (r.estado === 'confirmada' && (r.inicio.slice(0, 10) < ahora.slice(0, 10) || (r.inicio.slice(0, 10) === ahora.slice(0, 10) && horaFin(r.inicio, r.duracion) <= ahora.slice(11, 16))))

/** Las tres listas de al lado del calendario. */
export function listas(reuniones: Reunion[], ahora: string) {
  const vivas = reuniones.filter((r) => !terminada(r, ahora))
  return {
    teToca: vivas.filter((r) => r.me_toca),
    propuestas: vivas.filter((r) => r.estado === 'propuesta' && !r.me_toca),
    proximas: vivas.filter((r) => r.estado === 'confirmada' && !r.me_toca).sort((a, b) => a.inicio.localeCompare(b.inicio)),
  }
}

export const cuantosFaltan = (r: Reunion) => r.personas.filter((p) => !p.contestado).length

/** Se puede entrar desde 15 minutos antes hasta que termina. */
export function seEntraYa(r: Reunion, ahora: string): boolean {
  if (r.estado !== 'confirmada' || !/^https?:/.test(r.lugar) || r.inicio.slice(0, 10) !== ahora.slice(0, 10)) return false
  const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))
  const falta = min(horaDe(r.inicio)) - min(ahora.slice(11, 16))
  return falta <= 15 && falta > -r.duracion
}
