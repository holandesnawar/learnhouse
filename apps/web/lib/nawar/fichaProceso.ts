/**
 * La ficha de un proceso y su buscador (30/12/2026; servidor:
 * apps/api/src/services/equipo/procesos_fichas.py, cabecera: LEERLA).
 *
 * - `situacionesDe(texto)`: las dudas de siempre («No contesta», «Le falla la tarjeta»)
 *   con su respuesta. Salen del propio texto: los puntos de «## Si pasa esto» que empiezan
 *   en negrita y los apartados que se llaman «Si …». Quien cambia el texto cambia esto.
 * - `buscarEnProcesos`: se busca como se pregunta («¿qué hago si no paga?»): se quitan las
 *   palabras vacías y vale el principio de cada palabra (pagar, paga, pagado).
 *
 * Puro, con test.
 */
import type { DocManual } from '@services/equipo/equipo'
import { sinTildes } from './buscar'
import { bloquesDeTexto } from './salaProfes'
import { esJson, textoPlano } from './textoProceso'

export type PasoFicha = { titulo: string; detalle: string; boton: string; href: string; ver: string }
export type FichaProceso = { quien: string; cuando: string; pasos: PasoFicha[] }

/** `respuesta`: con `**negrita**`. Con `ver`, la cuenta entera ese apartado del texto y
 *  aquí va solo su primera línea. */
export type Situacion = { pregunta: string; respuesta: string; ver?: string }

type Pieza = { tipo: string; texto: string }

/** El texto en líneas con su tipo (h2, h3, li, p), venga del editor o del formato sencillo. */
function piezasDe(texto: string): Pieza[] {
  if (!esJson(texto))
    return bloquesDeTexto(texto).flatMap((b) =>
      b.tipo === 'ul' || b.tipo === 'ol' ? b.items.map((t) => ({ tipo: 'li', texto: t })) : [{ tipo: b.tipo, texto: 'texto' in b ? b.texto : '' }]
    )
  const linea = (n: any): string =>
    typeof n?.text === 'string'
      ? n.marks?.some((m: any) => m.type === 'bold')
        ? `**${n.text}**`
        : n.text
      : (n?.content || []).map(linea).join('')
  const piezas: Pieza[] = []
  for (const n of JSON.parse(texto).content || []) {
    if (n.type === 'heading') piezas.push({ tipo: `h${n.attrs?.level || 2}`, texto: linea(n) })
    else if (n.type === 'bulletList' || n.type === 'orderedList') for (const li of n.content || []) piezas.push({ tipo: 'li', texto: linea(li) })
    else piezas.push({ tipo: 'p', texto: linea(n) })
  }
  return piezas.map((p) => ({ ...p, texto: p.texto.replace(/\*{4}/g, '').trim() }))
}

const sinNegrita = (t: string) => t.replace(/\*\*/g, '').trim()

/** Todos los apartados del texto (h2 y h3), para «Ver cómo». */
export const apartadosDe = (texto: string): string[] =>
  piezasDe(texto || '')
    .filter((p) => p.tipo === 'h2' || p.tipo === 'h3')
    .map((p) => sinNegrita(p.texto))
    .filter(Boolean)

export function situacionesDe(texto: string): Situacion[] {
  const dudas: Situacion[] = []
  const apartados: Situacion[] = []
  let dentro = false
  let abierto: Situacion | null = null
  for (const p of piezasDe(texto || '')) {
    if (p.tipo === 'h2' || p.tipo === 'h3') {
      const t = sinNegrita(p.texto)
      const esLaLista = /^si pasa esto/i.test(t)
      if (p.tipo === 'h2') dentro = esLaLista
      const duda = t.replace(/^\d+\.\s*/, '')
      abierto = !esLaLista && /^si /i.test(duda) ? { pregunta: duda, respuesta: '', ver: t } : null
      if (abierto) apartados.push(abierto)
      continue
    }
    // Su primera línea, sin un «Luego:» que se queda colgado.
    if (abierto && p.tipo === 'p' && !abierto.respuesta) abierto.respuesta = p.texto.replace(/(^|[.!?»]\s+)[^.!?»]*:$/, '$1').trim()
    if (!dentro || p.tipo !== 'li') continue
    const m = p.texto.match(/^\*\*(.+?)\*\*\s*([\s\S]*)$/)
    if (!m) continue
    const resto = m[2].replace(/^[:.]\s*/, '')
    dudas.push({ pregunta: m[1].replace(/:$/, '').trim(), respuesta: resto.charAt(0).toUpperCase() + resto.slice(1) })
  }
  return [...dudas, ...apartados]
}

const VACIAS = new Set(
  'a al algo alguien ante como con cual cuando de del donde e el ella en es esa ese esta este esto ha hace hacer hacemos hago han hay he la las le les lo los me mi necesito no nos o para pasa pero persona por porque puedo que quien quiero se si sin sobre su sus te tengo un una uno y ya yo'.split(' ')
)
/** Lo que comparten «paga», «pagos» y «pagado». */
const raiz = (p: string) => {
  const r = p.replace(/(ando|iendo|ad[oa]s?|id[oa]s?|[aei]r|[aeo]s?|s)$/, '')
  return p.length > 3 && r.length >= 3 ? r : p
}

/** Las palabras que de verdad se buscan. Si todas son vacías, valen todas. */
export function clavesDe(q: string): string[] {
  const todas = sinTildes(q).split(/[^a-z0-9€]+/).filter(Boolean)
  const utiles = todas.filter((p) => !VACIAS.has(p))
  return (utiles.length ? utiles : todas).map(raiz)
}

const tiene = (texto: string, clave: string) => new RegExp(`(^|[^a-z0-9])${clave}(?!in)`).test(texto) // (?!in): «paga» no es «página»

export type Respuesta = Situacion & { doc: DocManual }

export function buscarEnProcesos(q: string, docs: DocManual[]): { respuestas: Respuesta[]; docs: DocManual[] } {
  const claves = clavesDe(q)
  if (!claves.length) return { respuestas: [], docs: [] }
  // «no paga» no es lo mismo que «paga»: si se pregunta en negativo, eso va primero.
  const enNo = /(^|\s)no\s/.test(sinTildes(q))
  const negada = (t: string) => claves.some((c) => new RegExp(`(^|\\s)no( \\S+)? ${c}`).test(sinTildes(t)))
  const puntuar = (principal: string, resto: string) => {
    const [a, b] = [sinTildes(principal), sinTildes(resto)]
    let n = 0
    for (const c of claves) {
      if (tiene(a, c)) n += 3
      else if (tiene(b, c)) n += 1
      else return 0
    }
    return n
  }
  const todas = docs
    .flatMap((doc) => situacionesDe(doc.texto).map((s) => ({ s: { ...s, doc }, n: puntuar(s.pregunta, s.respuesta) })))
    .filter((x) => x.n >= 3)
    .sort((x, y) => y.n - x.n || x.s.pregunta.length - y.s.pregunta.length)
    .map((x) => x.s)
  const enNegativo = enNo ? todas.filter((s) => negada(s.pregunta)) : []
  const respuestas = enNegativo.length ? enNegativo : todas
  const encontrados = docs
    .map((d) => ({ d, n: puntuar(d.titulo, [d.seccion, d.resumen, textoPlano(d.texto)].join('  ')) }))
    .filter((x) => x.n)
    .sort((x, y) => y.n - x.n)
    .map((x) => x.d)
  return { respuestas, docs: encontrados }
}

export const PROCESO = 'proceso:'
/** El proceso al que lleva un paso, si lleva a uno y existe. */
export const procesoDe = (href: string, docs: DocManual[]) =>
  href.startsWith(PROCESO) ? docs.find((d) => sinTildes(d.titulo).trim() === sinTildes(href.slice(PROCESO.length)).trim()) : undefined
