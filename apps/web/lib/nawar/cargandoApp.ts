/**
 * La pantalla de carga entre secciones dentro de la app (18/12/2026), como la
 * de Duolingo («Cargando el curso de inglés…» y un consejo). Puro, con test.
 */

/** Qué se está cargando, por la dirección. */
export function textoCargando(ruta: string): string {
  const r = ruta || ''
  if (/\/(course|leccion|ejercicios)\b/.test(r)) return 'Cargando tu formación…'
  if (/\/(communit|community)/.test(r)) return 'Cargando la comunidad…'
  if (/\/(sala|clases|grabacion|presentacion)\b/.test(r)) return 'Cargando tu clase…'
  if (/\/mensajes\b/.test(r)) return 'Cargando tus mensajes…'
  if (/\/(logros|clasificacion|perfil)\b/.test(r)) return 'Cargando tus puntos…'
  return 'Cargando tu escuela…'
}

/** Consejos cortos de neerlandés: verdaderos y del nivel A0-A1. */
export const CONSEJOS = [
  '«Doei» es adiós entre amigos; con alguien que no conoces, «Tot ziens».',
  '«Alsjeblieft» es «por favor», y también «aquí tienes».',
  'Se dice «Ik ben dertig jaar», no «Ik heb dertig jaar».',
  '«Je» es tú; «u» es usted.',
  '«Hoe gaat het?» es «¿qué tal?». Se contesta «Goed, en met jou?».',
  '«Lekker» no es solo para la comida: «lekker weer» es buen tiempo.',
  'La «g» neerlandesa sale de la garganta, como una jota suave.',
]

/** Un consejo distinto cada vez, sin repetir el de antes. */
export function consejo(antes: number, azar: number): number {
  if (CONSEJOS.length < 2) return 0
  const n = Math.floor(azar * (CONSEJOS.length - 1))
  return n >= antes ? n + 1 : n
}
