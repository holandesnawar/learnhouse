import { expect, test } from 'bun:test'
import { aCentimos, aNumero } from '../importe'

test('importes escritos a mano', () => {
  const casos: [string, number][] = [
    ['597', 597], ['50,5', 50.5], ['12.5', 12.5], ['165.67', 165.67], ['1.250', 1250], ['1.250,50', 1250.5], ['1.250.000', 1250000], [' 1 250 € ', 1250], ['0', 0],
  ]
  for (const [t, n] of casos) expect(aNumero(t)).toBe(n)
  for (const t of ['', 'abc', '12,3,4', '5 euros']) expect(aNumero(t)).toBeNaN()
  expect(aCentimos('165,67')).toBe(16567)
  expect(aCentimos('')).toBeNaN()
})
