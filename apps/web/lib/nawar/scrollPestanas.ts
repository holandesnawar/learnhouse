/**
 * Dónde se quedó cada pestaña de la app (19/12/2026): al volver a una pestaña
 * se vuelve al mismo punto, como en las apps del iPhone (antes cada pestaña
 * empezaba arriba del todo y se notaba que era una web).
 *
 * Se guarda la posición de la página que se deja JUSTO antes de navegar (al
 * tocar cualquier enlace o una pestaña) y se pone otra vez solo al volver
 * tocando su pestaña. Solo en memoria: al cerrar la app se olvida.
 */
const posiciones = new Map<string, number>()

export function limpiarRuta(ruta: string): string {
  const r = (ruta || '/').split(/[?#]/)[0].replace(/\/+$/, '')
  return r || '/'
}

export function guardarPosicion(ruta: string, y: number): void {
  if (!Number.isFinite(y)) return
  posiciones.set(limpiarRuta(ruta), Math.max(0, Math.round(y)))
}

export function posicionDe(ruta: string): number {
  return posiciones.get(limpiarRuta(ruta)) || 0
}

/** Cuánto hay que esperar a que la página sea lo bastante larga para volver
 * a su sitio: `null` = aún no se puede (sigue cargando), un número = ya. */
export function destinoSiCabe(objetivo: number, altoPagina: number, altoVentana: number): number | null {
  if (objetivo <= 0) return 0
  if (altoPagina - altoVentana >= objetivo) return objetivo
  return null
}
