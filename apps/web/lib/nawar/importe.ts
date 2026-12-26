/**
 * Leer un importe como lo escribe una persona (25/12/2026). Hasta hoy cada
 * pantalla hacía `replace(',', '.')`: «1.250» se guardaba como 1,25 € y
 * «1.250,50» no se podía guardar. Test en `__tests__/importe.test.ts`.
 *
 * - Con coma, la coma son los céntimos y los puntos, los miles.
 * - Solo puntos: «1.250» y «1.250.000» son miles; «12.5» y «165.67», decimales.
 */
export function aNumero(texto: string | number | null | undefined): number {
  const t = String(texto ?? '').replace(/[€\s\u00a0]/g, '')
  if (!t) return NaN
  const limpio = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, '') : t
  return /^-?\d*\.?\d+$|^-?\d+\.$/.test(limpio) ? Number(limpio) : NaN
}

/** Lo mismo, en céntimos. NaN si no es un número. */
export const aCentimos = (texto: string | number | null | undefined): number => Math.round(aNumero(texto) * 100)
