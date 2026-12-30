import { NextRequest } from 'next/server'
import { createHash } from 'crypto'
import { existsSync } from 'fs'
import { mkdir, readFile, rename, writeFile } from 'fs/promises'
import path from 'path'
import { VOCES, VOCES_POSIBLES, type IdVoz } from '@/lib/nawar/casa/voces'

/**
 * La voz de la casa del reto (30/12/2026), en español, con ElevenLabs.
 * `?id=<cuál>&v=<voz>`. Solo dice los textos de `lib/nawar/casa/voces.ts`.
 *
 * Con el mejor modelo que tenga la cuenta: eleven_v4 (solo entiende stability y
 * similarity_boost), si no eleven_v3 y si no eleven_multilingual_v2; `X-Voz-Modelo`
 * dice cuál ha sido cuando se acaba de generar. Cada audio se guarda en el disco del
 * volumen (como `/api/tts`): se le pide a ElevenLabs una sola vez.
 * `RETO_VOZ_ID` (Railway) cambia la voz 1 por cualquier otra de ElevenLabs.
 */
const API_KEY = process.env.ELEVENLABS_API_KEY || process.env.LEARNHOUSE_ELEVENLABS_API_KEY || ''
const DIR = process.env.TTS_CACHE_DIR || (existsSync('/app/api/content') ? '/app/api/content/cache/tts' : '')
const CABECERAS = { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=86400' }
const memoria = new Map<string, Buffer>()
const pidiendo = new Map<string, ReturnType<typeof pedir>>()

const MODELOS = [
  ['eleven_v4', { stability: 0.5, similarity_boost: 0.8 }],
  ['eleven_v3', { stability: 0.5, similarity_boost: 0.8 }],
  ['eleven_multilingual_v2', { stability: 0.45, similarity_boost: 0.8, speed: 1.08 }],
] as const

async function pedir(voz: string, texto: string): Promise<{ audio: Buffer; modelo: string }> {
  let fallo = ''
  for (const [modelo, ajustes] of MODELOS) {
    const una = () =>
      fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': API_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: texto, model_id: modelo, voice_settings: ajustes }),
      })
    let r = await una()
    // Demasiadas a la vez: se espera. Si se pasara al modelo siguiente, una misma voz
    // sonaría distinta de una frase a otra.
    for (let i = 0; i < 8 && (r.status === 429 || r.status >= 500); i++) {
      await new Promise((ok) => setTimeout(ok, 1200 + i * 600 + Math.random() * 600))
      r = await una()
    }
    if (r.status === 429 || r.status >= 500) throw new Error(`${modelo} ${r.status}`)
    if (r.ok) return { audio: Buffer.from(await r.arrayBuffer()), modelo }
    fallo += `${modelo} ${r.status}: ${(await r.text().catch(() => '')).slice(0, 160)} · `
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
  const clave = `casa-${createHash('sha256').update(`${voz}:3:${texto}`).digest('hex').slice(0, 40)}`
  const archivo = DIR ? path.join(DIR, `${clave}.mp3`) : ''
  let audio = memoria.get(clave)
  let modelo = ''
  if (!audio && archivo) audio = await readFile(archivo).catch(() => undefined)
  if (!audio?.length) {
    try {
      let p = pidiendo.get(clave)
      if (!p) {
        p = pedir(voz, texto).finally(() => pidiendo.delete(clave))
        pidiendo.set(clave, p)
      }
      ;({ audio, modelo } = await p)
    } catch (e: any) {
      return new Response(`voz: ${String(e?.message || e).slice(0, 600)}`, { status: 502, headers: { 'Cache-Control': 'no-store' } })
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
  return new Response(new Uint8Array(audio), { status: 200, headers: modelo ? { ...CABECERAS, 'X-Voz-Modelo': modelo } : CABECERAS })
}
