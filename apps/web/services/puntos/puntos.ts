'use client'
import { getAPIUrl } from '@services/config/config'

/** Puntos y sorteo del mes (29/11/2026, en pruebas). Servidor: services/puntos/puntos.py. */

export type Evento = { tipo: string; puntos: number; cuando: string; texto: string }
export type Nivel = { nombre: string; significa: string; numero: number; siguiente: string | null; faltan: number; desde: number; hasta: number | null }
export type NivelDeLaLista = { numero: number; desde: number; nombre: string; significa: string }
export type MisPuntos =
  | { ve: false }
  | {
      ve: true
      pruebas: boolean
      premio: string
      como: { tipo: string; puntos: number; texto: string }[]
      por_papeleta: number
      niveles: NivelDeLaLista[]
      mes: string
      mes_nombre: string
      puntos_mes: number
      puntos_total: number
      papeletas: number
      para_la_siguiente: number
      nivel: Nivel
      historial: Evento[]
      sorteo_el: string
      puntos_semana: number
      sorteo: { mes: string; mes_nombre: string; el: string; empieza: string; puntos: number; papeletas: number; para_la_siguiente: number }
      ultimo_nivel: { numero: number; nombre: string; significa: string; cuando: string } | null
      racha?: number
    }

export type Persona = { user_id: number; nombre: string; email: string; pruebas?: boolean; fuera?: boolean; alumno?: boolean; puntos_mes: number; puntos_total: number; papeletas: number; nivel: string }
export type Sorteo = { id: number; mes: string; mes_nombre: string; ganador: string; ganador_id: number; papeletas: number; participantes: number; premio: string; hecho_at: string; por: string; pruebas: boolean }
export type PanelPuntos = {
  anuncio?: { mes: string; mes_nombre: string; texto: string } | null
  puntos_mes_nombre?: string
  mes: string
  mes_nombre: string
  sorteo_el: string
  ajuste: { para: 'pruebas' | 'alumnos'; pruebas: number[]; fuera?: number[]; premio: string; pruebas_personas: { user_id: number; nombre: string; email: string }[] }
  personas: Persona[]
  sorteos: Sorteo[]
  como: { tipo: string; puntos: number; texto: string }[]
}

async function pedir<T>(ruta: string, metodo: string, cuerpo: unknown, t: string): Promise<{ ok: boolean; datos?: T; error?: string }> {
  try {
    const res = await fetch(`${getAPIUrl()}${ruta}`, {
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

export type FilaRanking = {
  posicion: number
  user_id: number
  nombre: string
  user_uuid: string
  avatar: string
  puntos: number
  nivel: number
  nivel_nombre: string
  yo: boolean
}
export type TablaRanking = { top: FilaRanking[]; con_puntos: number; yo: FilaRanking | null; subir: { puesto: number; faltan: number } | null }
export type PremioMes = {
  clave: 'puntos' | 'dias' | 'directos'
  titulo: string
  texto: string
  unidad: [string, string]
  lideres: FilaRanking[]
  yo: { posicion: number; valor: number } | null
  subir: { puesto: number; faltan: number } | null
  tabla?: TablaRanking
}
export type MesDeFama = { mes: string; mes_nombre: string; ganadores: Record<string, FilaRanking[]> }
export type Ranking =
  | { ve: false }
  | {
      ve: true
      participantes: number
      mes_nombre: string
      reinicia: string
      empieza?: string
      semana: TablaRanking
      mes: TablaRanking
      siempre: TablaRanking
      premios?: PremioMes[]
      fama?: MesDeFama[]
    }

export const rankingPuntos = (org: number, t: string) => pedir<Ranking>(`puntos/org/${org}/ranking`, 'GET', null, t)
export const nivelesPuntos = (org: number, t: string) =>
  pedir<{ ve: boolean; niveles: Record<string, number>; puntos?: Record<string, number>; nombres?: Record<string, string> }>(`puntos/org/${org}/niveles`, 'GET', null, t)
export const misPuntos = (org: number, t: string) => pedir<MisPuntos>(`puntos/org/${org}/mios`, 'GET', null, t)
export const panelPuntos = (org: number, t: string) => pedir<PanelPuntos>(`puntos/org/${org}/panel`, 'GET', null, t)
export const buscarCuentas = (org: number, q: string, t: string) =>
  pedir<{ cuentas: { user_id: number; nombre: string; email: string }[] }>(`puntos/org/${org}/buscar?q=${encodeURIComponent(q)}`, 'GET', null, t)
export const guardarAjustePuntos = (org: number, datos: { pruebas?: number[]; fuera?: number[]; premio?: string; para?: 'pruebas' | 'alumnos' }, t: string) =>
  pedir<any>(`puntos/org/${org}/ajuste`, 'PUT', datos, t)
export const hacerSorteo = (org: number, mes: string, t: string) => pedir<Sorteo>(`puntos/org/${org}/sorteo`, 'POST', { mes }, t)

/** «31 de diciembre». */
export function diaLargo(iso: string): string {
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
  const [, m, d] = (iso || '').split('-').map((x) => parseInt(x, 10))
  return m && d ? `${d} de ${meses[m - 1]}` : iso
}
