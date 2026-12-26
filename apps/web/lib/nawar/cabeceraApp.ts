/**
 * La cabecera de la app en las páginas «de dentro» (18/12/2026, «más app y
 * menos web»): en las secciones de las pestañas (Inicio, Formación, Clases,
 * Comunidad) la cabecera es la de siempre, con el logo; en cualquier otra
 * página (una lección, un canal, Mensajes, Mi progreso…) lleva una flecha para
 * volver y el título de la página, como en las apps del iPhone.
 *
 * Todo puro: lo usa OrgSidebar y lo prueba `__tests__/cabeceraApp.test.ts`.
 */

/** Quita la barra final y lo de después de «?» o «#». */
function limpia(ruta: string): string {
  const r = (ruta || '/').split(/[?#]/)[0].replace(/\/+$/, '')
  return r || '/'
}

/** ¿Es una de las páginas de las pestañas (sin flecha)? */
export function esRaiz(actual: string, raices: string[]): boolean {
  const a = limpia(actual)
  return raices.some((r) => limpia(r) === a)
}

/**
 * El título de la página para la cabecera: el del navegador sin el nombre de
 * la escuela detrás («Mensajes — Holandés Nawar» → «Mensajes»). Si no dice
 * nada útil, el de la ruta.
 */
export function tituloLimpio(titulo: string, nombreEscuela: string, actual: string): string {
  let t = (titulo || '').trim()
  for (const sep of [' | ', ' — ', ' – ', ' - ']) {
    const i = t.indexOf(sep)
    if (i > 0) t = t.slice(0, i).trim()
  }
  // Sin el emoji del principio (los canales lo llevan en el nombre y la
  // escuela no los pinta: 09/11/2026).
  t = t.replace(/^[^\p{L}\p{N}¿¡«"]+/u, '').trim()
  const escuela = (nombreEscuela || '').trim().toLowerCase()
  const inutil = !t || t.toLowerCase() === escuela || /^(learnhouse|holandés nawar|nawar)$/i.test(t)
  return inutil ? tituloDeRuta(actual) : t
}

const NOMBRES: [RegExp, string][] = [
  [/^\/equipo\/chat/, 'Chat del equipo'],
  [/^\/equipo\/retos/, 'Retos'],
  [/^\/reto/, 'Tu reto'],
  [/^\/mensajes/, 'Mensajes'],
  [/^\/community\/[^/]+\/discussion\//, 'Publicación'],
  [/^\/community\//, 'Canal'],
  [/^\/course\/[^/]+\/activity\//, 'Lección'],
  [/^\/ejercicios\/progreso/, 'Mi progreso'],
  [/^\/mis-notas/, 'Mis notas'],
  [/^\/logros/, 'Mis puntos'],
  [/^\/clasificacion/, 'Clasificación'],
  [/^\/consultas/, 'Consultas'],
  [/^\/recursos/, 'Recursos'],
  [/^\/novedades/, 'Novedades'],
  [/^\/perfil/, 'Mi perfil'],
  [/^\/account/, 'Mi cuenta'],
  [/^\/events|^\/calendario/, 'Calendario'],
  [/^\/presentacion\//, 'Presentación'],
  [/^\/grabacion\//, 'Grabación'],
  [/^\/sesion\//, 'Clase'],
  [/^\/tarea\//, 'Tarea'],
  [/^\/empieza-aqui/, 'Empieza aquí'],
]

export function tituloDeRuta(actual: string): string {
  const a = limpia(actual)
  for (const [re, n] of NOMBRES) if (re.test(a)) return n
  return ''
}

/**
 * Adónde vuelve la flecha si no hay página anterior dentro de la app (se
 * entró desde un aviso o un enlace): la página de arriba de esta.
 */
export function padre(actual: string): string {
  const a = limpia(actual)
  let m = a.match(/^(\/course\/[^/]+)\/activity\//)
  if (m) return m[1]
  m = a.match(/^(\/community\/[^/]+)\/discussion\//)
  if (m) return m[1]
  if (/^\/community\//.test(a)) return '/communities'
  if (/^\/equipo\/chat\/./.test(a)) return '/equipo/chat'
  if (/^\/reto\/./.test(a)) return '/reto'
  if (/^\/equipo\/retos/.test(a)) return '/equipo'
  if (/^\/(?:tableros|responder-consultas|grabaciones|organizar|pizarra)/.test(a)) return '/equipo'
  m = a.match(/^\/(?:sesion|grabacion)\/([^/]+)\//)
  if (m) return `/course/${m[1]}`
  if (/^\/dash\/courses\/./.test(a)) return '/dash/courses'
  if (/^\/dash\/./.test(a)) return '/dash'
  if (/^\/novedades\/.+/.test(a)) return '/novedades'
  // Mi cuenta no tiene página de arriba (`/account` solo redirige a General:
  // volver ahí era volver a la misma, o un 404): vuelve al Inicio.
  return '/'
}
