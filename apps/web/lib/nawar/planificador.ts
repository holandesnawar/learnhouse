/**
 * Las cuentas del Planificador (25/12/2026): el calendario de campañas y
 * contenido (Panel → Planificador). Puras, con test. Todo va con fechas
 * AAAA-MM-DD, sin horas ni husos: un día es un día.
 */
import type { ItemEstudio } from '@services/estudio/estudio'

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic']
const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

const aFecha = (d: string) => new Date(`${d}T00:00:00Z`)
const aTexto = (f: Date) => f.toISOString().slice(0, 10)
/** 0 = lunes … 6 = domingo. */
export const diaSemana = (d: string) => (aFecha(d).getUTCDay() + 6) % 7

export function sumar(d: string, dias: number): string {
  const f = aFecha(d)
  f.setUTCDate(f.getUTCDate() + dias)
  return aTexto(f)
}
export const lunesDe = (d: string) => sumar(d, -diaSemana(d))
export const diasEntre = (a: string, b: string) => Math.round((aFecha(b).getTime() - aFecha(a).getTime()) / 86400000)

/** «2027-01» → «enero 2027» */
export const nombreMes = (mes: string) => `${MESES[Number(mes.slice(5, 7)) - 1]} ${mes.slice(0, 4)}`
/** «2027-01» + 1 → «2027-02» */
export function otroMes(mes: string, n: number): string {
  const total = Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5, 7)) - 1 + n
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`
}
/** Las semanas enteras (de lunes a domingo) que toca un mes. */
export function semanasDelMes(mes: string): string[][] {
  const salida: string[][] = []
  let lunes = lunesDe(`${mes}-01`)
  while (lunes.slice(0, 7) <= mes) {
    salida.push(Array.from({ length: 7 }, (_, i) => sumar(lunes, i)))
    lunes = sumar(lunes, 7)
  }
  return salida
}

/** «mié 6 ene» */
export const diaCorto = (d: string) => `${DIAS[diaSemana(d)].slice(0, 3)} ${Number(d.slice(8))} ${CORTOS[Number(d.slice(5, 7)) - 1]}`
/** «6 ene» */
export const fechaCorta = (d: string) => `${Number(d.slice(8))} ${CORTOS[Number(d.slice(5, 7)) - 1]}`
/** «Hoy», «Mañana», «Ayer» o «miércoles 6 de enero». */
export function cuandoEs(d: string, hoy: string): string {
  const n = diasEntre(hoy, d)
  if (n === 0) return 'Hoy'
  if (n === 1) return 'Mañana'
  if (n === -1) return 'Ayer'
  return `${DIAS[diaSemana(d)]} ${Number(d.slice(8))} de ${MESES[Number(d.slice(5, 7)) - 1]}`
}

export type EstadoPieza = 'publicada' | 'lista' | 'tarde' | 'por-preparar'
type Pieza = Pick<ItemEstudio, 'estado' | 'listo' | 'fecha' | 'formato' | 'texto' | 'archivos' | 'enlaces' | 'hora'>

export function estadoDe(p: Pieza, hoy: string): EstadoPieza {
  if (p.estado === 'hecho') return 'publicada'
  if (p.fecha && p.fecha < hoy) return 'tarde'
  return p.listo ? 'lista' : 'por-preparar'
}

/** Lo que se hace, no se publica: no pide texto ni material. */
export const esTrabajo = (formato: string) => formato === 'tarea' || formato === 'grabar'
const LLEVA_IMAGEN = new Set(['reel', 'carrusel', 'historia', 'tiktok', 'youtube', 'anuncio'])

/** Qué le falta para estar lista, en una frase corta. Vacío si ya lo está. */
export function loQueFalta(p: Pieza): string {
  if (p.estado === 'hecho' || p.listo || esTrabajo(p.formato)) return ''
  const falta: string[] = []
  if (!p.texto.trim()) falta.push('el texto')
  if (LLEVA_IMAGEN.has(p.formato) && !p.archivos.length && !p.enlaces.length) falta.push(p.formato === 'carrusel' || p.formato === 'historia' ? 'las imágenes' : 'el vídeo')
  return falta.length ? `${falta.length > 1 || falta[0].startsWith('las') ? 'Faltan' : 'Falta'} ${falta.join(' y ')}` : 'Solo falta marcarla como lista'
}

export const porHora = (a: { hora: string }, b: { hora: string }) => (a.hora || '99').localeCompare(b.hora || '99')

/** Un color para cada campaña, por su orden de creación: siempre el mismo. */
const COLORES = ['#2474E5', '#C2410C', '#0F766E', '#7C3AED', '#BE185D', '#4D7C0F', '#0369A1', '#A16207']
export function colorCampana(id: number, ids: number[]): string {
  const i = [...ids].sort((a, b) => a - b).indexOf(id)
  return i < 0 ? '#8A93A3' : COLORES[i % COLORES.length]
}

export type BloqueSemana<T> = { clave: string; titulo: string; dias: { dia: string; piezas: T[] }[]; piezas: T[] }

/** La lista: lo que se quedó atrás, esta semana, la que viene y las siguientes. */
export function porSemanas<T extends Pieza>(piezas: T[], hoy: string): BloqueSemana<T>[] {
  const lunes = lunesDe(hoy)
  const grupos = new Map<string, T[]>()
  for (const p of piezas) {
    if (!p.fecha) continue
    if (p.fecha < lunes && p.estado === 'hecho') continue
    const clave = p.fecha < hoy && p.estado !== 'hecho' ? 'atras' : lunesDe(p.fecha)
    grupos.set(clave, [...(grupos.get(clave) || []), p])
  }
  return Array.from(grupos.entries())
    .sort(([a], [b]) => (a === 'atras' ? -1 : b === 'atras' ? 1 : a.localeCompare(b)))
    .map(([clave, suyas]) => {
      const dias = new Map<string, T[]>()
      for (const p of [...suyas].sort((a, b) => a.fecha.localeCompare(b.fecha) || porHora(a, b))) dias.set(p.fecha, [...(dias.get(p.fecha) || []), p])
      const titulo =
        clave === 'atras' ? 'Se quedó atrás' : clave === lunes ? 'Esta semana' : clave === sumar(lunes, 7) ? 'La semana que viene' : `Semana del ${fechaCorta(clave)}`
      return { clave, titulo, piezas: suyas, dias: Array.from(dias.entries()).map(([dia, ps]) => ({ dia, piezas: ps })) }
    })
}

export const tamano = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

const DICE_LO_MISMO: Record<string, RegExp> = {
  reel: /^reels?\s*[·:|-]\s*/i,
  carrusel: /^carrusel\s*[·:|-]\s*/i,
  historia: /^historias?\s*[·:|-]\s*/i,
  tiktok: /^tiktok\s*[·:|-]\s*/i,
  youtube: /^youtube\s*[·:|-]\s*/i,
  correo: /^correo\s*[·:|-]\s*/i,
  directo: /^directo\s*[·:|-]\s*/i,
  comunidad: /^publicación en la comunidad\s*[·:|-]\s*/i,
}
/** En el mes hay poco sitio y el icono ya dice qué es: «Reel · un error» → «Un error». */
export function tituloCorto(titulo: string, formato: string): string {
  const t = DICE_LO_MISMO[formato] ? titulo.replace(DICE_LO_MISMO[formato], '') : titulo
  return t ? t[0].toUpperCase() + t.slice(1) : titulo
}
/** «1 lista», «3 listas» */
export const cuantas = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`
