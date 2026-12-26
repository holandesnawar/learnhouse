/**
 * Buscar como espera una persona (25/12/2026). Hasta hoy cada lista buscaba a
 * su manera: «Lucia» no encontraba a «Lucía», «ruiz oscar» no encontraba a
 * «Óscar Ruiz» y un teléfono con espacios no salía nunca.
 *
 * `coincide(q, …campos)`: sin tildes ni mayúsculas, las palabras en cualquier
 * orden, y un número se compara solo por sus cifras (06…, 0031… y +31… son el
 * mismo). **Toda lista nueva con buscador usa esto.** Test en
 * `__tests__/buscar.test.ts`; el servidor hace lo mismo en `contactos.coincide`.
 */
export const sinTildes = (t: string) =>
  (t || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/** Las cifras de un teléfono, sin el 00, el + ni el 0 de delante. */
const cifras = (t: string) => (t || '').replace(/\D/g, '').replace(/^0+/, '')

export function coincide(q: string, ...campos: (string | null | undefined)[]): boolean {
  const limpio = sinTildes(q).trim()
  if (!limpio) return true
  const texto = sinTildes(campos.filter(Boolean).join('  '))
  if (limpio.split(/\s+/).every((p) => texto.includes(p))) return true
  // Un teléfono escrito de otra forma.
  if (/^[\d\s+().-]+$/.test(limpio)) {
    const n = cifras(limpio)
    return n.length >= 4 && campos.some((c) => !!c && /^[\d\s+().-]+$/.test(c.trim()) && c.replace(/\D/g, '').includes(n))
  }
  return false
}
