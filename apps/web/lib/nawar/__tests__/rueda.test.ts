import { describe, expect, test } from 'bun:test'
import { semanasDeLaRueda } from '../rueda'

describe('la rueda de temas', () => {
  test('empieza en lunes y se salta las vacaciones', () => {
    expect(semanasDeLaRueda('2027-01-06', 3)).toEqual(['2027-01-04', '2027-01-11', '2027-01-18'])
    expect(semanasDeLaRueda('2027-01-04', 3, ['2027-01-11'])).toEqual(['2027-01-04', '2027-01-18', '2027-01-25'])
  })
})
