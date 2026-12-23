/**
 * Los dos espacios del equipo, «Trabajo» y «Escuela» (22/12/2026, EN PRUEBAS).
 *
 * Mismo inicio de sesión: un profe (o un administrador) cambia de uno a otro
 * con el botón de arriba de la barra. Trabajo = hoy, clases, alumnos, chat del
 * equipo, tareas, tableros y procesos; Escuela = lo que ve un alumno. Quién los
 * tiene lo dice el servidor (apps/api/src/services/equipo/espacios.py); a los
 * alumnos y closers no les cambia nada.
 *
 * Aquí, lo puro (con test): de qué espacio es cada página. El estado vive en
 * `espacioStore.ts` y lo mueve OrgSidebar.
 */
import { CURSO_FORMACION_UUID } from './cursos'

export type Espacio = 'trabajo' | 'escuela'

const DE_TRABAJO = ['/equipo', '/tableros', '/seguimiento', '/responder-consultas', '/grabaciones', '/organizar', '/mis-clases', '/pizarra']
const DE_ESCUELA = [
  '/empieza-aqui', '/communities', '/community', '/clasificacion', '/logros', '/ejercicios', '/mis-palabras', '/mis-notas', '/repaso', '/reto', '/recursos', '/consultas', '/clases',
]

/**
 * El espacio de una página, o null si vale en los dos (Mensajes, el
 * Calendario, la página de una clase, la sala, Mi cuenta…): entonces se queda
 * en el que estaba, y volver a la barra de antes no se pierde.
 */
export function espacioDeRuta(ruta: string): Espacio | null {
  const r = (ruta || '/').split(/[?#]/)[0].replace(/\/+$/, '') || '/'
  const es = (base: string) => r === base || r.startsWith(base + '/')
  if (r === '/') return 'escuela'
  if (DE_TRABAJO.some(es)) return 'trabajo'
  if (DE_ESCUELA.some(es) || es(`/course/${CURSO_FORMACION_UUID}`)) return 'escuela'
  return null
}

/** Al entrar en la escuela (la primera página, si es el Inicio): el profe
 *  empieza en Trabajo; el administrador, donde lo dejó (su Inicio es el de
 *  todos si nunca ha elegido). */
export function espacioAlEntrar(guardado: string | null, esProfe: boolean): Espacio {
  if (guardado === 'trabajo' || guardado === 'escuela') return esProfe ? 'trabajo' : guardado
  return esProfe ? 'trabajo' : 'escuela'
}

export const INICIO_DE: Record<Espacio, string> = { trabajo: '/equipo', escuela: '/' }
