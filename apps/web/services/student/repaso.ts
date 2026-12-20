/** El repaso diario (20/12/2026): `/student/repaso`. Ver lib/nawar/repasoDiario.ts. */
import useSWR from 'swr'
import { getAPIUrl } from '@services/config/config'
import { RequestBodyWithAuthHeader } from '@services/utils/ts/requests'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import type { MemoriaRepaso } from '@/lib/nawar/repasoDiario'

export interface EstadoRepaso {
  hoy: string
  hecho_hoy: boolean
  racha: number
  dias_total: number
  hablados: number
  palabras: MemoriaRepaso
}

export function useRepaso() {
  const session = useLHSession() as any
  const token: string | undefined = session?.data?.tokens?.access_token
  const { data, mutate, isLoading } = useSWR(token ? ['repaso-diario'] : null, async () => {
    const r = await fetch(`${getAPIUrl()}student/repaso`, RequestBodyWithAuthHeader('GET', null, null, token))
    if (!r.ok) throw new Error(String(r.status))
    return (await r.json()) as EstadoRepaso
  }, { revalidateOnFocus: true, dedupingInterval: 30_000 })
  return { repaso: data, mutate, cargando: isLoading, token }
}

export async function guardarRepaso(
  token: string,
  resultados: { id: string; ok: boolean }[],
  hablados: number,
): Promise<EstadoRepaso | null> {
  try {
    const r = await fetch(`${getAPIUrl()}student/repaso`, RequestBodyWithAuthHeader('POST', { resultados, hablados }, null, token))
    return r.ok ? ((await r.json()) as EstadoRepaso) : null
  } catch {
    return null
  }
}

/** Corrección de la voz con IA (EN PRUEBAS, 20/12/2026): `/student/voz/corregir`.
 *  Ver apps/api/src/services/voz/correccion.py. */
export interface CorreccionVoz {
  transcripcion: string
  nota: 'bien' | 'casi' | 'otra_vez'
  mensaje: string
  errores: { dijiste: string; correcto: string; explicacion: string }[]
  consejo: string
}

export async function corregirVoz(
  token: string,
  orgId: number,
  audio: Blob,
  es: string,
  nl: string,
): Promise<{ ok: true; datos: CorreccionVoz } | { ok: false; motivo: string }> {
  const form = new FormData()
  form.append('org_id', String(orgId))
  form.append('es', es)
  form.append('nl', nl)
  const tipo = audio.type || 'audio/mp4'
  const ext = tipo.includes('webm') ? 'webm' : tipo.includes('ogg') ? 'ogg' : 'm4a'
  form.append('audio', audio, `voz.${ext}`)
  try {
    const r = await fetch(`${getAPIUrl()}student/voz/corregir`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      credentials: 'include',
      body: form,
    })
    if (!r.ok) {
      let motivo = 'No se ha podido corregir ahora.'
      try {
        const j = await r.json()
        if (typeof j?.detail === 'string') motivo = j.detail
      } catch {}
      return { ok: false, motivo }
    }
    return { ok: true, datos: (await r.json()) as CorreccionVoz }
  } catch {
    return { ok: false, motivo: 'Sin conexión. Prueba otra vez.' }
  }
}
