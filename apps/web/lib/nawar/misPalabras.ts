/** «Mis palabras» (20/12/2026): cuentas puras para la pantalla. */

export function cuandoVuelve(proxima: string, hoy: string): string {
  if (!proxima || proxima <= hoy) return 'Hoy'
  const d = new Date(`${hoy}T12:00:00`)
  const p = new Date(`${proxima}T12:00:00`)
  const dias = Math.round((p.getTime() - d.getTime()) / 86_400_000)
  if (dias === 1) return 'Mañana'
  if (dias < 7) return `En ${dias} días`
  return p.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
}

/** Cuántas esperas le quedan para darla por aprendida (4 en total). */
export function pasosHechos(nivel: number, total = 4): number {
  return Math.max(0, Math.min(total, Math.floor(nivel || 0)))
}
