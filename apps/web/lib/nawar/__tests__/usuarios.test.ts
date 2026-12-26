import { expect, test } from 'bun:test'
import { fechaCorta, nombreDeRol } from '../usuarios'

test('roles y fechas en español', () => {
  expect(nombreDeRol('User')).toBe('Alumno')
  expect(nombreDeRol('Admin')).toBe('Administrador')
  expect(nombreDeRol('Uno hecho a mano')).toBe('Uno hecho a mano')
  expect(fechaCorta('2026-12-07 10:22:01.123')).toBe('7 dic 2026')
  expect(fechaCorta('2026-01-31T00:00:00Z')).toBe('31 ene 2026')
  expect(fechaCorta('')).toBe('—')
})
