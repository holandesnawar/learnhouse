/** «Mis palabras» (20/12/2026): `/student/palabras`. Las que el alumno marca
 *  «No la domino» en las flashcards y vuelven otro día (repetición espaciada).
 *  Ver apps/api/src/services/palabras/palabras.py. */
import useSWR, { mutate as mutateGlobal } from 'swr'
import { getAPIUrl } from '@services/config/config'
import { RequestBodyWithAuthHeader } from '@services/utils/ts/requests'
import { useLHSession } from '@components/Contexts/LHSessionContext'

export interface MiPalabra {
  id: string
  nl: string
  es: string
  leccion: string
  nivel: number
  proxima: string
  alta: string
  fallos?: number
  aciertos?: number
}

export interface EstadoPalabras {
  hoy: string
  tocan_hoy: number
  manana: number
  total: number
  aprendidas: number
  intervalos: number[]
  items: MiPalabra[]
}

const CLAVE = ['mis-palabras']

export function usePalabras() {
  const session = useLHSession() as any
  const token: string | undefined = session?.data?.tokens?.access_token
  const { data, mutate, isLoading, error } = useSWR(token ? CLAVE : null, async () => {
    const r = await fetch(`${getAPIUrl()}student/palabras`, RequestBodyWithAuthHeader('GET', null, null, token))
    if (!r.ok) throw new Error(String(r.status))
    return (await r.json()) as EstadoPalabras
  }, { revalidateOnFocus: true, dedupingInterval: 20_000 })
  return { palabras: data, mutate, cargando: isLoading, fallo: !data && !!error, token }
}

export async function cambiarPalabras(
  token: string,
  cuerpo: { anadir?: { id: string; nl: string; es: string; leccion?: string }[]; resultados?: { id: string; ok: boolean }[]; quitar?: string[] },
): Promise<EstadoPalabras | null> {
  try {
    const r = await fetch(`${getAPIUrl()}student/palabras`, RequestBodyWithAuthHeader('POST', cuerpo, null, token))
    if (!r.ok) return null
    const datos = (await r.json()) as EstadoPalabras
    mutateGlobal(CLAVE, datos, false)
    return datos
  } catch {
    return null
  }
}
