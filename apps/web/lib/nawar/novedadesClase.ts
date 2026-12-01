/**
 * El número junto a cada clase en la barra lateral (01/12/2026). Usuario:
 * "cuando se le envíe la notificación de presentación subida o grabación, que
 * les salga en la barra lateral el 1, para que entren: es algo nuevo".
 *
 * Sale de los MISMOS avisos de la campana (presentación nueva y grabación
 * nueva), que el servidor quita en cuanto el alumno abre esa presentación o
 * esa grabación. Pura.
 */

export const KINDS_DE_CLASE = ['semana', 'grabacion'] as const

/** «course_abc» y «abc» son la misma clase. */
export function claveClase(uuid: string): string {
  return String(uuid || '').replace(/^course_/, '')
}

export interface AvisoDeClase {
  kind: string
  url: string
  course_uuid?: string
}

/**
 * Cuántas novedades tiene cada clase. Lo que ya está abierto en pantalla
 * (`rutaActual`) no cuenta: el servidor lo quita en cuanto se ve, y así el
 * número se va al momento, sin esperar a la siguiente consulta.
 */
export function novedadesPorClase(items: AvisoDeClase[] | undefined, rutaActual = ''): Record<string, number> {
  const salida: Record<string, number> = {}
  for (const it of items || []) {
    if (!(KINDS_DE_CLASE as readonly string[]).includes(it.kind)) continue
    const clave = claveClase(it.course_uuid || '')
    if (!clave) continue
    if (rutaActual && it.url && rutaActual.endsWith(it.url)) continue
    salida[clave] = (salida[clave] || 0) + 1
  }
  return salida
}
