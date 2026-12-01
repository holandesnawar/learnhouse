/**
 * Salas en directo dentro de la escuela (Daily). La API está en
 * apps/api/src/routers/salas.py y la explicación entera en
 * apps/api/src/services/salas/salas.py.
 */
import { getAPIUrl } from '@services/config/config'

export interface EstadoSala {
  activo: boolean
  grabar: boolean
  curso: string
  /** Hay clave de Daily en Railway. */
  con_clave: boolean
  /** Quién está dentro ahora mismo. */
  presentes: string[]
  /** Administradores, moderadores y profes: entran como anfitrión. */
  equipo: boolean
  /** Solo administradores: encienden la sala y ven las grabaciones. */
  admin: boolean
}

export interface EntradaSala {
  url: string
  token: string
  nombre: string
  anfitrion: boolean
  grabando: boolean
  /** Si Daily no dejó grabar, por qué (su texto tal cual). */
  aviso: string
  /** Con qué opciones graba Daily (el margen antes de cortar por silencio). */
  opciones?: Record<string, any>
  curso: string
  /** El curso se graba (cuando entra el profe): se avisa también al alumno. */
  grabar: boolean
}

export interface Grabacion {
  id: string
  inicio: string
  duracion_seg: number
  estado: string
  personas: number
}

const base = (curso: string) => `${getAPIUrl()}salas/course/${encodeURIComponent(curso)}`

/** Pide a la API y, si falla, lanza el motivo que da el servidor tal cual. */
async function pedir<T>(url: string, token: string, metodo = 'GET', cuerpo?: unknown): Promise<T> {
  const res = await fetch(url, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    credentials: 'include',
    cache: 'no-store',
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  })
  const datos = await res.json().catch(() => null)
  if (!res.ok) {
    const detalle = datos && typeof datos.detail === 'string' ? datos.detail : `Error ${res.status}`
    throw new Error(detalle)
  }
  return datos as T
}

export const getSala = (curso: string, token: string) => pedir<EstadoSala>(base(curso), token)

export const entrarSala = (curso: string, token: string) =>
  pedir<EntradaSala>(`${base(curso)}/entrar`, token, 'POST', {})

/** «Sigo dentro de la llamada» (19/11/2026): la sala lo avisa cada minuto y
 * con eso la escuela cuenta quién fue a la clase y quién la dio
 * (apps/api/src/services/salas/presencia.py). */
export const avisarPresencia = (curso: string, token: string) =>
  pedir<{ ok: boolean; segundos: number }>(`${base(curso)}/presencia`, token, 'POST', {})

/** La entrada de la PIZARRA del profe (12/11/2026): un participante más de
 * la llamada, «Pizarra · Paul», que solo comparte el lienzo de la pizarra. */
export const entrarPizarra = (curso: string, token: string) =>
  pedir<{ url: string; token: string; nombre: string }>(`${base(curso)}/pizarra`, token, 'POST', {})

export const guardarSala = (
  curso: string,
  cambios: { activo?: boolean; grabar?: boolean; grabadas?: boolean; etiqueta?: string; mira_tambien?: boolean },
  token: string
) => pedir<{ activo: boolean; grabar: boolean; grabadas?: boolean; etiqueta?: string }>(base(curso), token, 'PUT', cambios)

export const getGrabaciones = (curso: string, token: string) =>
  pedir<{ grabaciones: Grabacion[] }>(`${base(curso)}/grabaciones`, token)

export const enlaceGrabacion = (curso: string, id: string, token: string) =>
  pedir<{ url: string }>(`${base(curso)}/grabaciones/${encodeURIComponent(id)}/descarga`, token)

/** El recuadro de una clase en directo (día, hora, profe…), por curso. */
export const guardarRecuadro = (curso: string, recuadro: Record<string, string>, token: string) =>
  pedir<Record<string, string>>(`${base(curso)}/recuadro`, token, 'PUT', recuadro)

/** La dirección de la sala dentro de la escuela. */
export const rutaSala = (curso: string) => `/sala/${String(curso).replace(/^course_/, '')}`

// ── «Enseñar a todas las salas» (01/12/2026) ─────────────────────────────
// La página de la pizarra del profe, como foto, para que la vean también en
// las salas pequeñas (servidor: services/salas/hoja_comun.py).

export interface HojaComun {
  activo: boolean
  version: number
  por: string
}

/** El profe manda la página (o, sin foto, solo «sigo aquí»). */
export async function ponerHojaComun(curso: string, token: string, foto?: Blob): Promise<HojaComun> {
  const form = new FormData()
  if (foto) form.append('file', foto, 'hoja.jpg')
  const res = await fetch(`${base(curso)}/hoja-comun`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    credentials: 'include',
    body: form,
  })
  const datos = await res.json().catch(() => null)
  if (!res.ok) throw new Error((datos && typeof datos.detail === 'string' && datos.detail) || `Error ${res.status}`)
  return datos as HojaComun
}

export const quitarHojaComun = (curso: string, token: string) => pedir<HojaComun>(`${base(curso)}/hoja-comun`, token, 'DELETE')

export const getHojaComun = (curso: string, token: string) => pedir<HojaComun>(`${base(curso)}/hoja-comun`, token)

/** La foto, como dirección local del navegador (pedida con la sesión). */
export async function fotoHojaComun(curso: string, version: number, token: string): Promise<string> {
  const res = await fetch(`${base(curso)}/hoja-comun/${version}`, {
    headers: { Authorization: `Bearer ${token}` },
    credentials: 'include',
  })
  if (!res.ok) throw new Error(`Error ${res.status}`)
  return URL.createObjectURL(await res.blob())
}
