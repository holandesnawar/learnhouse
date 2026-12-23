/**
 * El reto de la semana (23/12/2026, EN PRUEBAS). La API está en
 * apps/api/src/routers/opdracht.py y la explicación entera en
 * apps/api/src/services/opdracht/opdracht.py.
 */
import { useQuery } from '@tanstack/react-query'
import { getAPIUrl } from '@services/config/config'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { extensionAudio } from '@/lib/nawar/notaDeVoz'
import type { DatosReto, NivelReto } from '@/lib/nawar/reto'

export interface Criterio { id: string; nombre: string; niveles: string[] }
export type Puntos = Record<string, number> & { total?: number | null; nivel?: number | null }

export interface Acceso { alumno: boolean; equipo: boolean; corrige: boolean; admin: boolean; abierto: boolean }

export interface MensajeReto {
  id: number
  lado: 'alumno' | 'equipo'
  tipo: 'correccion' | 'mensaje'
  autor: string
  avatar: string
  texto: string
  tiene_audio: boolean
  seg: number
  at: string
}

export interface EntregaReto {
  id: number
  semana_id: number
  user_id: number
  nivel: NivelReto
  texto: string
  clips: { turno: number; seg: number }[]
  estado: 'entregada' | 'corregida'
  entregada_at: string
  actualizada_at: string
  corregida_at: string
  corregida_por: string
  puntos: Puntos
  palabras: { nl: string; tiene_audio: boolean; seg: number; hecha: boolean }[]
  profe_avatar: string
  chat: MensajeReto[]
}

export type RetoBanco = DatosReto & { id: number; orden: number; clave: string; revisado_por: string; revisado_at: string }

export interface PasoProgreso { semana_id: number; lunes: string; titulo: string; nivel: NivelReto; puntos: Puntos; cambios: Record<string, number> }

export interface RetoResumen { semana_id: number; lunes: string; titulo: string; nivel: NivelReto; estado: string; corregida_por: string; puntos: Puntos; sin_ver: boolean }

export interface MisRetos {
  ve: boolean
  hoy: string
  actual: null | {
    semana_id: number; lunes: string; hasta: string; titulo: string; situacion: string; tipo: string; duracion: Record<NivelReto, string>
    estado: 'sin-empezar' | 'entregada' | 'corregida'; sin_ver: boolean; corregida_por: string; puntos: Puntos
  }
  anteriores: RetoResumen[]
  progreso: PasoProgreso[]
  criterios: { id: string; nombre: string }[]
  niveles: string[]
  seguidas: number
}

export interface DetalleReto {
  semana_id: number
  lunes: string
  hasta: string
  se_puede: boolean
  reto: RetoBanco
  entrega: EntregaReto | null
  criterios: Criterio[]
  niveles: string[]
  estandares: { n: number; texto: string }[]
}

export interface Pendiente { entrega_id: number; semana_id: number; lunes: string; titulo: string; user_id: number; nombre: string; nivel: NivelReto; que: 'corregir' | 'contesta'; at: string; segundos: number }

export interface PanelRetos {
  puede: Acceso
  lunes: string
  pendientes: Pendiente[]
  semanas: { id: number; lunes: string; opdracht_id: number; titulo: string; entregadas: number }[]
  alumnos: { user_id: number; nombre: string; semanas: Record<string, string> }[]
  banco: RetoBanco[]
}

export interface ParaCorregir { semana_id: number; lunes: string; reto: RetoBanco; entrega: EntregaReto; nombre: string; antes: PasoProgreso[]; criterios: Criterio[]; niveles: string[] }

const base = () => `${getAPIUrl()}opdracht`

async function pedir<T>(url: string, token: string, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  const esForm = typeof FormData !== 'undefined' && cuerpo instanceof FormData
  const res = await fetch(url, {
    method: metodo,
    headers: esForm ? { Authorization: `Bearer ${token}` } : { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    credentials: 'include',
    cache: 'no-store',
    body: cuerpo === undefined ? undefined : esForm ? (cuerpo as FormData) : JSON.stringify(cuerpo),
  })
  const datos = await res.json().catch(() => null)
  if (!res.ok) throw new Error(datos && typeof datos.detail === 'string' ? datos.detail : `No se ha podido (error ${res.status})`)
  return datos as T
}

export function useSesionReto() {
  const session = useLHSession() as any
  const org = useOrg() as any
  return { token: (session?.data?.tokens?.access_token as string) || '', orgId: (org?.id as number) || 0 }
}

/** Todo lo del reto cuelga de esta clave: invalidarla lo pone todo al día. */
export const CLAVE_RETO = ['reto-semanal'] as const

export function useAccesoReto(): Acceso | null {
  const { token, orgId } = useSesionReto()
  const { data } = useQuery<Acceso>({
    queryKey: [...CLAVE_RETO, 'yo', orgId],
    queryFn: () => pedir(`${base()}/org/${orgId}/yo`, token),
    enabled: !!token && !!orgId,
    staleTime: 5 * 60_000,
    retry: 1,
  })
  return data || null
}

export function useMisRetos() {
  const { token, orgId } = useSesionReto()
  const acceso = useAccesoReto()
  return useQuery<MisRetos>({
    queryKey: [...CLAVE_RETO, 'mio', orgId],
    queryFn: () => pedir(`${base()}/org/${orgId}/mio`, token),
    enabled: !!token && !!orgId && !!acceso?.alumno,
    staleTime: 20_000,
    retry: 1,
  })
}

export function useReto(semanaId: string) {
  const { token, orgId } = useSesionReto()
  return useQuery<DetalleReto>({
    queryKey: [...CLAVE_RETO, 'detalle', orgId, String(semanaId)],
    queryFn: () => pedir(`${base()}/org/${orgId}/semana/${encodeURIComponent(semanaId)}`, token),
    enabled: !!token && !!orgId && !!semanaId,
    // Con el chat abierto, lo del profe llega solo.
    refetchInterval: (q) => (q.state.data?.entrega ? 20_000 : false),
    retry: 1,
  })
}

export function usePanelRetos() {
  const { token, orgId } = useSesionReto()
  return useQuery<PanelRetos>({
    queryKey: [...CLAVE_RETO, 'equipo', orgId],
    queryFn: () => pedir(`${base()}/org/${orgId}/equipo`, token),
    enabled: !!token && !!orgId,
    retry: 1,
  })
}

export function useParaCorregir(entregaId: number | null) {
  const { token } = useSesionReto()
  return useQuery<ParaCorregir>({
    queryKey: [...CLAVE_RETO, 'corregir', entregaId],
    queryFn: () => pedir(`${base()}/entrega/${entregaId}`, token),
    enabled: !!token && !!entregaId,
    retry: 1,
  })
}

const archivo = (b: Blob, nombre: string) => `${nombre}.${extensionAudio(b.type)}`

export interface Grabado { blob: Blob; seg: number }

export function entregarReto(orgId: number, semanaId: number, d: { nivel: NivelReto; texto: string; clips: Record<number, Grabado>; quedan: number[] }, token: string) {
  const f = new FormData()
  f.append('nivel', d.nivel)
  f.append('texto', d.texto)
  const turnos = Object.keys(d.clips).map(Number).sort((a, b) => a - b)
  f.append('turnos', JSON.stringify(turnos.map((t) => ({ turno: t, seg: d.clips[t].seg }))))
  f.append('quedan', JSON.stringify(d.quedan))
  turnos.forEach((t) => f.append('audios', d.clips[t].blob, archivo(d.clips[t].blob, `turno-${t}`)))
  return pedir<{ ok: boolean; entrega: EntregaReto }>(`${base()}/org/${orgId}/semana/${semanaId}/entregar`, token, 'POST', f)
}

export function escribirReto(entregaId: number, d: { texto?: string; audio?: Grabado | null; comoProfe?: boolean }, token: string) {
  const f = new FormData()
  f.append('texto', d.texto || '')
  f.append('como_profe', d.comoProfe ? 'true' : 'false')
  if (d.audio) {
    f.append('audio_seg', String(d.audio.seg))
    f.append('audio', d.audio.blob, archivo(d.audio.blob, 'nota'))
  }
  return pedir<{ ok: boolean; entrega: EntregaReto }>(`${base()}/entrega/${entregaId}/mensaje`, token, 'POST', f)
}

export const vistaReto = (entregaId: number, token: string, comoProfe = false) =>
  pedir<{ ok: boolean }>(`${base()}/entrega/${entregaId}/vista${comoProfe ? '?como_profe=true' : ''}`, token, 'POST')

export const palabraHecha = (entregaId: number, n: number, token: string) => pedir<{ ok: boolean }>(`${base()}/entrega/${entregaId}/palabra/${n}`, token, 'POST')

export function corregirReto(
  entregaId: number,
  d: { puntos: Record<string, number>; palabras: { nl: string; audio?: Grabado | null }[]; texto: string; audio: Grabado | null },
  token: string,
) {
  const f = new FormData()
  f.append('puntos', JSON.stringify(d.puntos))
  f.append('texto', d.texto)
  let n = 0
  f.append('palabras', JSON.stringify(d.palabras.map((p) => ({ nl: p.nl, seg: p.audio?.seg || 0, audio: p.audio ? n++ : null }))))
  d.palabras.forEach((p, i) => p.audio && f.append('palabras_audio', p.audio.blob, archivo(p.audio.blob, `palabra-${i}`)))
  if (d.audio) {
    f.append('audio_seg', String(d.audio.seg))
    f.append('audio', d.audio.blob, archivo(d.audio.blob, 'correccion'))
  }
  return pedir<{ ok: boolean; entrega: EntregaReto }>(`${base()}/entrega/${entregaId}/corregir`, token, 'POST', f)
}

/** Una grabación privada, como dirección local del navegador. */
export async function audioReto(entregaId: number, donde: 'clip' | 'palabra' | 'mensaje', n: number, token: string): Promise<string> {
  const res = await fetch(`${base()}/audio/${entregaId}/${donde}/${n}`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' })
  if (!res.ok) throw new Error('No se ha podido cargar la grabación')
  return URL.createObjectURL(await res.blob())
}

export const programarReto = (orgId: number, lunes: string, opdrachtId: number | null, token: string) =>
  pedir<{ ok: boolean }>(`${base()}/org/${orgId}/semana`, token, 'PUT', { lunes, opdracht_id: opdrachtId })
export const rellenarRetos = (orgId: number, token: string) => pedir<{ ok: boolean; puestas: number }>(`${base()}/org/${orgId}/rellenar`, token, 'POST')
export const guardarReto = (orgId: number, id: number, d: { datos?: Partial<DatosReto>; revisado?: boolean }, token: string) =>
  pedir<RetoBanco>(`${base()}/org/${orgId}/reto/${id}`, token, 'PUT', d)
