/** Lo que se calcula en la pantalla «Para hoy» (24/12/2026). Puro, con test. */
import type { AlumnoHoy, ContactoAlumno } from '@services/equipo/equipo'

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic']
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

const partes = (iso: string) => {
  const [a, m, d] = (iso || '').slice(0, 10).split('-').map(Number)
  return a && m && d ? { a, m, d } : null
}
export const diaCorto = (iso: string) => {
  const p = partes(iso)
  return p ? `${p.d} ${MESES[p.m - 1]}` : ''
}
export const diaConNombre = (iso: string) => {
  const p = partes(iso)
  return p ? `${DIAS[new Date(Date.UTC(p.a, p.m - 1, p.d)).getUTCDay()]} ${diaCorto(iso)}` : ''
}
export const masDias = (iso: string, n: number) => {
  const p = partes(iso)
  return p ? new Date(Date.UTC(p.a, p.m - 1, p.d + n)).toISOString().slice(0, 10) : ''
}
/** El mismo día o, si cae en fin de semana, el lunes. */
export const enLaborable = (iso: string) => {
  const p = partes(iso)
  const d = p ? new Date(Date.UTC(p.a, p.m - 1, p.d)).getUTCDay() : 1
  return d === 6 ? masDias(iso, 2) : d === 0 ? masDias(iso, 1) : iso
}
/** «hoy», «ayer», «hace 9 días». */
export const haceDias = (iso: string, hoy: string) => {
  const a = partes(iso)
  const b = partes(hoy)
  if (!a || !b) return ''
  const n = Math.round((Date.UTC(b.a, b.m - 1, b.d) - Date.UTC(a.a, a.m - 1, a.d)) / 86400000)
  return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : `hace ${n} días`
}
/** «21 – 27 dic» */
export const rango = (lunes: string) => {
  const fin = masDias(lunes, 6)
  return lunes.slice(5, 7) === fin.slice(5, 7) ? `${Number(lunes.slice(8))} – ${diaCorto(fin)}` : `${diaCorto(lunes)} – ${diaCorto(fin)}`
}

export type Bandeja = 'hoy' | 'esperando' | 'bien'
/** En qué lista va. Al administrador le sale todo; al monitor, lo suyo. */
export const bandejaDe = (a: AlumnoHoy): Bandeja =>
  a.recomendacion.estado === 'hoy' ? 'hoy' : a.recomendacion.estado === 'esperando' || a.recomendacion.estado === 'direccion' ? 'esperando' : 'bien'

const CANAL: Record<string, string> = { whatsapp: 'WhatsApp', llamada: 'Llamada', correo: 'Correo' }
/** «WhatsApp enviado», «Llamada: no contesta», «Hablasteis»… */
export function textoContacto(c: ContactoAlumno): string {
  if (c.resultado === 'hablado') return 'Hablaron'
  if (c.resultado === 'no-contesta') return `${CANAL[c.canal] || 'Contacto'}: no contesta`
  if (c.resultado === 'pospuesto') return `Escribirle otra vez el ${diaCorto(c.volver_el)}`
  if (c.resultado === 'descartado') return 'No hacía falta'
  return `${CANAL[c.canal] || 'Mensaje'} enviado`
}
export const enlaceLlamar = (tel: string) => `tel:${(tel || '').replace(/[^\d+]/g, '')}`
