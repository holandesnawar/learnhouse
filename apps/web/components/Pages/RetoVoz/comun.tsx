'use client'
/**
 * Lo común del reto de 7 días (26/12/2026): tipos, llamadas, sonido y las
 * piezas que se repiten (Rida, botones, altavoz).
 *
 * El reto entero vive en esta carpeta y en `app/auth/primera-semana`. Los
 * textos y ejercicios los manda el servidor
 * (`apps/api/src/services/reto/contenido.py`); la voz, `services/reto/voz.py`.
 */
import React, { useEffect, useState } from 'react'
import { SpeakerHigh } from '@phosphor-icons/react'
import { getAPIUrl } from '@services/config/config'

export const POPPINS = { fontFamily: 'var(--font-poppins), Poppins, system-ui, sans-serif' } as const
export const BOTON =
  'inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0b2da0] px-5 py-4 text-[16px] font-semibold text-white transition-colors hover:bg-[#0a2690] disabled:opacity-40'
export const BOTON_2 =
  'inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D9DFEA] bg-white px-4 py-2.5 text-[14.5px] font-medium text-[#0B1020] transition-colors hover:border-[#8FA6E8] disabled:opacity-40'
export const TITULO = 'text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[#0B1020] sm:text-[28px]'
export const FOTO = '/rida-profe-cara.webp'

export type Frase = { nl: string; es: string; practica?: boolean; oyes?: boolean }
export type Ejercicio = {
  tipo: 'oido' | 'hueco' | 'responde' | 'ordenar'
  nl: string
  es?: string
  frase?: string
  opciones?: string[]
  fichas?: string[]
  oyes?: string
  oyes_es?: string
  pasa?: string
  porque: string
}
export type Turno = { oyes: string; oyes_es: string; di: string; nl: string }
export type Charla = { quien: string; donde: string; voz: 'a' | 'b'; turnos: Turno[] }
export type Dia = {
  n: number
  nl: string
  titulo: string
  abierto: boolean
  hecho: boolean
  se_abre: string
  aprendes?: string
  rida?: string
  video?: string
  intro?: string
  frases?: Frase[]
  ojo?: string
  reto?: string
  extra?: { titulo: string; palabras: string[] }
  presentacion?: { nl: string; es: string }
  ejercicios?: Ejercicio[]
  decir?: Frase[]
  charla?: Charla | null
}
export type Grabada = { at: string; segundos: number } | null
export type Voz = {
  texto: { nl: string; es: string }
  inicio: Grabada
  fin: Grabada
  comparacion: null | {
    mensaje: string
    palabras: null | { antes: number; ahora: number; total: number }
    segundos: null | { antes: number; ahora: number }
  }
}
export type Plan = {
  nombre: string
  dias: Dia[]
  hechos: number
  toca: number
  frases: number
  llamada: string
  todo_abierto: boolean
  hoy: string
  empieza: string
  meta: string
  sin_preguntas?: boolean
  // De la casa (`RetoCasa`): su sitio, si falta decir de dónde es y si ha confirmado el correo.
  motivo?: string
  vive?: string
  trabajo?: string
  sin_origen?: boolean
  por_confirmar?: boolean
  email?: string
  /** A qué hora se le recuerda cada día (null = nunca) y si ya tiene su PDF. */
  recuerda?: number | null
  pdf?: boolean
  voz: Voz
}
export type Correccion = {
  transcripcion: string
  nota: 'bien' | 'casi' | 'otra_vez'
  mensaje: string
  errores: { dijiste: string; correcto: string; explicacion: string }[]
  consejo: string
}

/* ── El servidor ─────────────────────────────────────────────────────── */

export const base = () => `${getAPIUrl()}reto`

export async function pedir<T>(ruta: string, op: { metodo?: string; cuerpo?: unknown; form?: FormData; sesion?: string } = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${base()}${ruta}`, {
      method: op.metodo || 'GET',
      headers: { ...(op.form ? {} : { 'Content-Type': 'application/json' }), ...(op.sesion ? { Authorization: `Bearer ${op.sesion}` } : {}) },
      credentials: 'include',
      cache: 'no-store',
      body: op.form || (op.cuerpo === undefined ? undefined : JSON.stringify(op.cuerpo)),
    })
  } catch {
    throw new Error('Parece que no hay conexión. Prueba otra vez.')
  }
  const datos = await res.json().catch(() => null)
  if (!res.ok) throw new Error(datos && typeof datos.detail === 'string' ? datos.detail : 'Algo no ha ido bien. Prueba otra vez.')
  return datos as T
}

export function conAudio(blob: Blob, campos: Record<string, string>): FormData {
  const f = new FormData()
  for (const [k, v] of Object.entries(campos)) f.append(k, v)
  const t = blob.type || 'audio/mp4'
  f.append('audio', blob, `voz.${t.includes('webm') ? 'webm' : t.includes('ogg') ? 'ogg' : 'm4a'}`)
  return f
}

/* ── El sonido ───────────────────────────────────────────────────────────
 * UN solo reproductor: en el iPhone, uno nuevo puede quedarse mudo; el que ya
 * ha sonado una vez vuelve a sonar siempre. */

const VOCES = { a: '5zhopMftSdRGaPYVcwKK', b: 'yO6w2xlECAQRFP6pX7Hw' } as const
let altavoz: HTMLAudioElement | null = null
let turno = 0
let suena = ''
let avisar: (() => void) | null = null
const oyentes = new Set<() => void>()
const listos = new Map<string, string>()

function poner(clave: string) {
  suena = clave
  oyentes.forEach((f) => f())
}
/** Lo que está sonando ahora ('' = nada). */
export function useSuena(): string {
  const [v, setV] = useState(suena)
  useEffect(() => {
    const f = () => setV(suena)
    oyentes.add(f)
    f()
    return () => {
      oyentes.delete(f)
    }
  }, [])
  return v
}
export function callar() {
  turno += 1
  try {
    altavoz?.pause()
  } catch {}
  poner('')
  const f = avisar
  avisar = null
  f?.()
}
/** Suena una dirección. Se resuelve al acabar (o al pararlo). */
export function sonar(url: string, clave: string, ritmo = 1): Promise<boolean> {
  callar()
  const mio = turno
  return new Promise((ok) => {
    const a = (altavoz ??= new Audio())
    poner(clave)
    avisar = () => ok(false)
    const fin = () => {
      if (mio !== turno) return
      avisar = null
      poner('')
      ok(true)
    }
    a.onended = fin
    a.onerror = fin
    a.src = url
    a.defaultPlaybackRate = ritmo
    a.playbackRate = ritmo
    a.play().catch(fin)
  })
}
const direccion = (texto: string, voz: 'a' | 'b' | '') => `/api/tts?text=${encodeURIComponent(texto)}${voz ? `&voice=${VOCES[voz]}` : ''}`

/** Baja un audio por adelantado: al tocarlo, suena al momento. */
export async function preparar(texto: string, voz: 'a' | 'b' | '' = ''): Promise<string> {
  const d = direccion(texto, voz)
  const ya = listos.get(d)
  if (ya) return ya
  try {
    const r = await fetch(d)
    if (!r.ok) return d
    const url = URL.createObjectURL(await r.blob())
    listos.set(d, url)
    return url
  } catch {
    return d
  }
}
/** Dice una frase en neerlandés. */
export async function decir(texto: string, ritmo = 1, voz: 'a' | 'b' | '' = ''): Promise<boolean> {
  const ya = listos.get(direccion(texto, voz))
  if (ya) return sonar(ya, texto, ritmo)
  callar()
  const mio = turno
  poner(texto)
  const url = await preparar(texto, voz)
  if (mio !== turno) return false
  return sonar(url, texto, ritmo)
}

export function Ondas({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex h-[18px] items-end gap-[3px] ${className}`} aria-hidden>
      <style>{`@keyframes rv-onda{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}`}</style>
      {[0, 180, 90].map((d) => (
        <span key={d} className="block h-full w-[3px] origin-bottom rounded-full bg-current" style={{ animation: `rv-onda .8s ease-in-out ${d}ms infinite` }} />
      ))}
    </span>
  )
}

/** El altavoz: icono suelto, sin fondo; con ondas mientras suena esa frase. */
export function Altavoz({ texto, voz = '', ritmo = 1, tam = 24, className = '' }: { texto: string; voz?: 'a' | 'b' | ''; ritmo?: number; tam?: number; className?: string }) {
  const ahora = useSuena()
  return (
    <button type="button" onClick={() => void decir(texto, ritmo, voz)} aria-label={`Escuchar: ${texto}`} className={`flex shrink-0 items-center justify-center p-1.5 text-[#0b2da0] ${className}`} style={{ minWidth: tam + 14, minHeight: tam + 14 }}>
      {ahora === texto ? <Ondas /> : <SpeakerHigh size={tam} weight="fill" />}
    </button>
  )
}

/* ── Rida ────────────────────────────────────────────────────────────── */

export function Rida({ children, nota }: { children: React.ReactNode; nota?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <img src={FOTO} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold text-[#0B1020]">Rida</p>
        <div className="mt-1 inline-block max-w-full rounded-2xl rounded-tl-md bg-[#EFF3FB] px-4 py-3 text-[16px] leading-relaxed text-[#0B1020]">{children}</div>
        {nota ? <p className="mt-1.5 text-[12.5px] leading-snug text-[#5A6480]">{nota}</p> : null}
      </div>
    </div>
  )
}

export function Escribiendo() {
  return (
    <span className="flex h-6 items-center gap-1" aria-label="Escuchando tu audio">
      {[0, 150, 300].map((d) => (
        <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-[#7C8AA8]" style={{ animationDelay: `${d}ms` }} />
      ))}
    </span>
  )
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export function diaLargo(iso: string): string {
  const d = new Date(`${iso}T12:00:00`)
  return isNaN(d.getTime()) ? iso : `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`
}
