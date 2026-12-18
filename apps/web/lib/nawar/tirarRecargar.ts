/** Tirar para recargar en la app (18/12/2026): cuánto se tira y cuándo recarga. */

/** A partir de aquí (en píxeles ya frenados) se recarga al soltar. */
export const UMBRAL_TIRAR = 72

/**
 * Lo que se mueve el círculo según lo que baja el dedo: cada vez cuesta más
 * (como en las apps del móvil) y nunca pasa de 120 px. Hacia arriba, nada.
 */
export function avanceTirar(dedo: number): number {
  if (!(dedo > 0)) return 0
  const frenado = 120 * (1 - Math.exp(-dedo / 160))
  return Math.round(frenado * 10) / 10
}
