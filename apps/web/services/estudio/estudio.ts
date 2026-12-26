/**
 * El Estudio (10/11/2026): la pizarra del negocio y el banco de ideas.
 * La API está en apps/api/src/routers/estudio.py y la explicación entera en
 * apps/api/src/services/estudio/estudio.py.
 */
import { getAPIUrl } from '@services/config/config'

export interface ItemEstudio {
  id: number
  tipo: 'nota' | 'idea' | 'diario'
  area: string
  titulo: string
  texto: string
  formato: string
  objetivo: string
  estado: 'idea' | 'en-curso' | 'hecho'
  /** Dónde se publicó y qué día: {instagram: "2026-11-10"}. */
  canales: Record<string, string>
  fijada: boolean
  fecha: string
  /** Del Planificador (25/12/2026). */
  hora: string
  campana_id: number
  /** El material está preparado: solo falta subirlo. */
  listo: boolean
  responsable: string
  archivos: ArchivoPieza[]
  enlaces: { url: string; titulo: string }[]
  autor_id: number
  autor: string
  created_at: string
  updated_at: string
}

export interface ArchivoPieza {
  id: string
  nombre: string
  ext: string
  tamano: number
  subido: string
  por: string
}

export interface Opcion {
  id: string
  nombre: string
}

export interface EstudioDatos {
  items: ItemEstudio[]
  admin: boolean
  yo: number
  areas: Opcion[]
  formatos: Opcion[]
  objetivos: Opcion[]
  canales: Opcion[]
  estados: string[]
}

export type CambioItem = Partial<Pick<ItemEstudio, 'tipo' | 'area' | 'titulo' | 'texto' | 'formato' | 'objetivo' | 'estado' | 'fijada' | 'fecha' | 'hora' | 'campana_id' | 'listo' | 'responsable' | 'enlaces'>> & {
  /** true = publicado hoy; false = se quita. */
  canales?: Record<string, boolean | string>
}

const base = () => `${getAPIUrl()}estudio`

async function pedir<T>(url: string, token: string, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    credentials: 'include',
    cache: 'no-store',
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  })
  const datos = await res.json().catch(() => null)
  if (!res.ok) throw new Error(datos && typeof datos.detail === 'string' ? datos.detail : `Error ${res.status}`)
  return datos as T
}

export const getEstudio = (orgId: number, token: string) => pedir<EstudioDatos>(`${base()}/org/${orgId}`, token)
export const crearItem = (orgId: number, datos: CambioItem, token: string) => pedir<ItemEstudio>(`${base()}/org/${orgId}/items`, token, 'POST', datos)
export const crearVarias = (orgId: number, datos: { texto: string; area?: string; formato?: string; objetivo?: string }, token: string) =>
  pedir<{ items: ItemEstudio[] }>(`${base()}/org/${orgId}/items/varias`, token, 'POST', datos)
export const cambiarItem = (orgId: number, id: number, datos: CambioItem, token: string) =>
  pedir<ItemEstudio>(`${base()}/org/${orgId}/items/${id}`, token, 'PUT', datos)
export const borrarItem = (orgId: number, id: number, token: string) => pedir<{ ok: boolean }>(`${base()}/org/${orgId}/items/${id}`, token, 'DELETE')

/* ── El Planificador (25/12/2026): el calendario de campañas y contenido.
      Servidor: apps/api/src/services/estudio/planificador.py ───────────── */

export interface CampanaPlan {
  id: number
  nombre: string
  tipo: string
  tipo_nombre: string
  inicio: string
  fin: string
  objetivo: string
  utm: string
  cerrada_at: string
  resumen: { total: number; hechas: number; listas: number; por_preparar: number; tarde: number }
}

export interface PlanDatos {
  hoy: string
  piezas: ItemEstudio[]
  diario: ItemEstudio[]
  campanas: CampanaPlan[]
  tipos_campana: Record<string, string>
  formatos: Opcion[]
  objetivos: Opcion[]
  canales: Opcion[]
  plantillas: { id: string; nombre: string; explica: string; tipo: string; n: number }[]
  clases: { fecha: string; nombre: string; tema: string }[]
  /** El tema de clase de cada semana, por su lunes. */
  temas: Record<string, string>
}

export const getPlan = (orgId: number, token: string) => pedir<PlanDatos>(`${base()}/org/${orgId}/plan`, token)
export const ponerPlantilla = (orgId: number, datos: { campana_id?: number; plantilla: string; lunes?: string; semanas?: number }, token: string) =>
  pedir<{ creadas: number }>(`${base()}/org/${orgId}/plan/plantilla`, token, 'POST', datos)
export const repetirCampana = (orgId: number, datos: { de: number; a: number }, token: string) =>
  pedir<{ creadas: number }>(`${base()}/org/${orgId}/plan/repetir`, token, 'POST', datos)
export const moverCampana = (orgId: number, campanaId: number, dias: number, token: string) =>
  pedir<{ movidas: number }>(`${base()}/org/${orgId}/plan/campana/${campanaId}/mover`, token, 'POST', { dias })

export async function subirArchivo(orgId: number, id: number, archivo: File, token: string): Promise<ItemEstudio> {
  const cuerpo = new FormData()
  cuerpo.append('archivo', archivo)
  const res = await fetch(`${base()}/org/${orgId}/items/${id}/archivos`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, credentials: 'include', body: cuerpo })
  const datos = await res.json().catch(() => null)
  if (!res.ok) throw new Error(datos && typeof datos.detail === 'string' ? datos.detail : `No se ha podido subir (${res.status})`)
  return datos as ItemEstudio
}
export const quitarArchivo = (orgId: number, id: number, archivoId: string, token: string) =>
  pedir<ItemEstudio>(`${base()}/org/${orgId}/items/${id}/archivos/${archivoId}`, token, 'DELETE')

/** El archivo es privado: se pide con la sesión y se abre o se descarga. */
export async function bajarArchivo(orgId: number, id: number, a: ArchivoPieza, token: string): Promise<void> {
  const res = await fetch(`${base()}/org/${orgId}/items/${id}/archivos/${a.id}`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' })
  if (!res.ok) throw new Error('No se ha podido bajar el archivo')
  const url = URL.createObjectURL(await res.blob())
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = a.nombre
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
