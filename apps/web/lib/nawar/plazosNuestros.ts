/**
 * Los plazos con nosotros (28/12/2026): un primer pago hoy, más alto, y los demás
 * iguales cada mes. Las mismas cuentas que `reparto` en
 * apps/api/src/services/payments/plazos.py: los céntimos que sobran van en los primeros.
 */
export function repartir(total: number, n: number, primero = 0): number[] {
  if (primero > 0 && n > 1 && primero < total) return [primero, ...repartir(total - primero, n - 1)]
  const base = Math.floor(total / n)
  const resto = total - base * n
  return Array.from({ length: n }, (_, i) => (i < resto ? base + 1 : base))
}

/** El mismo día, `n` meses después (segundos); si ese mes no llega, su último día. Como `mas_meses` en plazos.py. */
export function masMeses(ts: number, n: number): number {
  const d = new Date(ts * 1000)
  const fin = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0)).getUTCDate()
  const dia = Math.min(d.getUTCDate(), fin)
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, dia, d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()) / 1000
}

export const euros = (c: number) => `${(c / 100).toLocaleString('es-ES', { maximumFractionDigits: 2 })} €`

/** «300 € hoy y 3 pagos de 165,67 € (797 €)», o «3 pagos de 199 € (597 €)» si son iguales. */
export function textoPlan(pagos: number[]): string {
  const total = euros(pagos.reduce((a, b) => a + b, 0))
  const [primero, ...demas] = pagos
  if (!demas.length) return total
  // Un céntimo de más no es otra cifra: es el reparto.
  if (Math.abs(primero - demas[0]) <= 1) return `${pagos.length} pagos de ${euros(primero)} (${total})`
  return `${euros(primero)} hoy y ${demas.length === 1 ? '1 pago' : `${demas.length} pagos`} de ${euros(demas[0])} (${total})`
}
