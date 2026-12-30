import { NextRequest } from 'next/server'
import { createHash } from 'crypto'
import { existsSync } from 'fs'
import { mkdir, readFile, rename, writeFile } from 'fs/promises'
import path from 'path'
import { VOCES, VOCES_POSIBLES, sinIndicaciones, type IdVoz } from '@/lib/nawar/casa/voces'

/**
 * La voz de la casa del reto (30/12/2026), en español y susurrando, con ElevenLabs.
 * `?id=<cuál>&v=1|2|3`. Solo dice los textos de `lib/nawar/casa/voces.ts`.
 *
 * Primero con eleven_v3, que entiende [whispers]; si la cuenta no lo tiene, con
 * eleven_multilingual_v2 y sin las indicaciones. Cada audio se guarda en el disco del
 * volumen (como `/api/tts`): se le pide a ElevenLabs una sola vez.
 * `RETO_VOZ_ID` (Railway) cambia la voz 1 por cualquier otra de ElevenLabs.
 */
const API_KEY = process.env.ELEVENLABS_API_KEY || process.env.LEARNHOUSE_ELEVENLABS_API_KEY || ''
const DIR = process.env.TTS_CACHE_DIR || (existsSync('/app/api/content') ? '/app/api/content/cache/tts' : '')
const CABECERAS = { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=86400' }
const memoria = new Map<string, Buffer>()
const pidiendo = new Map<string, Promise<Buffer>>()

async function pedir(voz: string, texto: string): Promise<Buffer> {
  let fallo = ''
  for (const modelo of ['eleven_v3', 'eleven_multilingual_v2']) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: modelo === 'eleven_v3' ? texto : sinIndicaciones(texto),
        model_id: modelo,
        voice_settings: modelo === 'eleven_v3' ? { stability: 0.5, similarity_boost: 0.8 } : { stability: 0.35, similarity_boost: 0.85, style: 0.25, speed: 0.9 },
      }),
    })
    if (r.ok) return Buffer.from(await r.arrayBuffer())
    fallo = `${modelo} ${r.status}: ${(await r.text().catch(() => '')).slice(0, 200)}`
  }
  throw new Error(fallo)
}

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id') || ''
  const texto = Object.prototype.hasOwnProperty.call(VOCES, id) ? VOCES[id as IdVoz] : ''
  if (!texto) return new Response('no existe', { status: 404 })
  if (!API_KEY) return new Response('voz sin configurar', { status: 503 })
  const n = Math.min(VOCES_POSIBLES.length, Math.max(1, Number(req.nextUrl.searchParams.get('v')) || 1))
  const voz = (n === 1 && process.env.RETO_VOZ_ID) || VOCES_POSIBLES[n - 1].id
  const clave = `casa-${createHash('sha256').update(`${voz}:1:${texto}`).digest('hex').slice(0, 40)}`
  const archivo = DIR ? path.join(DIR, `${clave}.mp3`) : ''
  let audio = memoria.get(clave)
  if (!audio && archivo) audio = await readFile(archivo).catch(() => undefined)
  if (!audio?.length) {
    try {
      let p = pidiendo.get(clave)
      if (!p) {
        p = pedir(voz, texto).finally(() => pidiendo.delete(clave))
        pidiendo.set(clave, p)
      }
      audio = await p
    } catch (e: any) {
      return new Response(`voz: ${String(e?.message || e).slice(0, 300)}`, { status: 502, headers: { 'Cache-Control': 'no-store' } })
    }
    if (archivo) {
      try {
        await mkdir(DIR, { recursive: true })
        const tmp = `${archivo}.${process.pid}.${Date.now()}.tmp`
        await writeFile(tmp, audio)
        await rename(tmp, archivo)
      } catch {
        /* sin disco: queda la memoria */
      }
    }
  }
  memoria.set(clave, audio)
  return new Response(new Uint8Array(audio), { status: 200, headers: CABECERAS })
}
