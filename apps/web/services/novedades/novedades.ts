'use client'
import useSWR from 'swr'
import { getAPIUrl } from '@services/config/config'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'

/**
 * Lo nuevo al estilo Circle (04/12/2026, EN PRUEBAS): Novedades, Guardado y el
 * perfil. Servidor: services/novedades/novedades.py.
 *
 * `useLoNuevo()` dice si quien mira ve lo nuevo (administradores y las
 * cuentas de «Lo prueban»). Mientras carga, o si no lo ve, la escuela sale
 * exactamente como antes.
 */

export type Novedad = {
  id: number
  titulo: string
  resumen: string
  portada: string
  publicada_at: string
  para: 'pruebas' | 'todos'
  autor_id: number
  autor_nombre: string
  /** Foto de quien escribe (o el logo de la escuela), ruta relativa. */
  autor_avatar?: string
  creada_at: string
  cambiada_at: string
  leida: boolean
  /** Enviada por correo a todos (06/12/2026). */
  correo_at?: string
  correo_n?: number
  correo_por?: string
  cuerpo?: string
  guardada?: boolean
  admin?: boolean
}
export type ListaNovedades = { ve: boolean; admin: boolean; novedades: Novedad[]; sin_leer: number }
export type GuardadoItem = { id: number; tipo: 'post' | 'novedad'; ref: string; titulo: string; extracto: string; url: string; at: string }
export type Perfil = {
  user_id: number
  nombre: string
  usuario: string
  email: string
  bio: string
  avatar: string
  desde: string
  ultima_visita: string
  racha: number
  publicaciones: { uuid: string; titulo: string; extracto: string; canal: string; fecha: string; me_gusta: number; url: string }[]
  comentarios: { uuid: string; texto: string; en: string; canal: string; fecha: string; url: string }[]
  cuantos: { publicaciones: number; comentarios: number; mensajes_chat: number; clases: number }
}

export async function pedir<T>(ruta: string, metodo: string, cuerpo: unknown, t: string): Promise<{ ok: boolean; datos?: T; error?: string }> {
  try {
    const res = await fetch(`${getAPIUrl()}novedades${ruta}`, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
      body: cuerpo == null ? undefined : JSON.stringify(cuerpo),
    })
    const datos = await res.json().catch(() => ({}))
    if (!res.ok) {
      const d = (datos as any)?.detail
      return { ok: false, error: typeof d === 'string' && d ? d : 'No se ha podido hacer' }
    }
    return { ok: true, datos: datos as T }
  } catch {
    return { ok: false, error: 'No se ha podido conectar' }
  }
}

export async function subirImagenNovedad(orgId: number, file: File, t: string): Promise<{ ok: boolean; url?: string; error?: string }> {
  try {
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch(`${getAPIUrl()}novedades/org/${orgId}/imagen`, { method: 'POST', headers: { Authorization: `Bearer ${t}` }, body: fd })
    const datos = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, error: typeof datos?.detail === 'string' ? datos.detail : 'No se ha podido subir la foto' }
    return { ok: true, url: datos.url }
  } catch {
    return { ok: false, error: 'No se ha podido conectar' }
  }
}

function useSesion() {
  const session = useLHSession() as any
  const org = useOrg() as any
  return { token: session?.data?.tokens?.access_token as string | undefined, orgId: org?.id as number | undefined, slug: org?.slug as string | undefined }
}

/** ¿Veo lo nuevo? `undefined` mientras carga. */
export function useLoNuevoEstado(): { ve: boolean; admin: boolean; pruebas?: boolean } | undefined {
  const { token, orgId } = useSesion()
  const { data } = useSWR(orgId && token ? ['lo-nuevo', orgId] : null, async () => {
    const r = await pedir<{ ve: boolean; admin: boolean; pruebas?: boolean }>(`/org/${orgId}/yo`, 'GET', null, token!)
    return r.ok && r.datos ? r.datos : { ve: false, admin: false, pruebas: false }
  }, { revalidateOnFocus: false, dedupingInterval: 60_000 })
  return data
}

export function useLoNuevo(): boolean {
  return !!useLoNuevoEstado()?.ve
}

/** Lo que aún se prueba solo con los administradores y la lista de pruebas,
 *  aunque lo nuevo esté abierto a todos (el repaso diario, 20/12/2026). */
export function useEnPruebas(): boolean {
  return !!useLoNuevoEstado()?.pruebas
}

export function useNovedades() {
  const { token, orgId } = useSesion()
  const { data, mutate, isLoading } = useSWR(orgId && token ? ['novedades', orgId] : null, async () => {
    const r = await pedir<ListaNovedades>(`/org/${orgId}`, 'GET', null, token!)
    return r.ok && r.datos ? r.datos : { ve: false, admin: false, novedades: [], sin_leer: 0 }
  })
  return { lista: data, mutate, cargando: isLoading }
}

export function useGuardados(activo = true) {
  const { token, orgId } = useSesion()
  const { data, mutate, isLoading } = useSWR(activo && orgId && token ? ['guardados', orgId] : null, async () => {
    const r = await pedir<{ guardados: GuardadoItem[] }>(`/org/${orgId}/guardado`, 'GET', null, token!)
    return r.ok && r.datos ? r.datos.guardados : []
  })
  return { guardados: data, mutate, cargando: isLoading }
}

export async function alternarGuardado(orgId: number, datos: { tipo: 'post' | 'novedad'; ref: string; titulo?: string; extracto?: string; url?: string }, t: string) {
  return pedir<{ guardado: boolean }>(`/org/${orgId}/guardado`, 'POST', datos, t)
}

export async function estadoGuardados(orgId: number, tipo: 'post' | 'novedad', refs: string[], t: string): Promise<string[]> {
  const r = await pedir<{ guardados: string[] }>(`/org/${orgId}/guardado/estado`, 'POST', { tipo, refs }, t)
  return r.ok && r.datos ? r.datos.guardados : []
}
