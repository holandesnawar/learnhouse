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
