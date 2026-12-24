import { describe, expect, test } from 'bun:test'
import { diaYHoraPara, plazoPasado } from '../confirmarLlamada'
import { mensajeRecordatorio } from '../recordatorioLlamada'

const AHORA = new Date('2027-01-14T12:00:00Z')
const cita = (x: object) => ({ inicio: '2027-01-14T17:00:00Z', estado: 'activa', confirmar_antes: '2027-01-14T08:00:00Z', ...x })

describe('confirmar la llamada', () => {
  test('la hora de quien mira, y si no es la de Países Bajos', () => {
    expect(diaYHoraPara('2027-01-14T17:00:00Z', 'Europe/Madrid')).toEqual({ dia: 'jueves 14 de enero', hora: '18:00', otraZona: false })
    expect(diaYHoraPara('2027-01-14T17:00:00Z', 'America/Bogota')).toEqual({ dia: 'jueves 14 de enero', hora: '12:00', otraZona: true })
    expect(diaYHoraPara('')).toBeNull()
  })
  test('solo las que vienen, sin confirmar y con el plazo pasado', () => {
    const si = cita({ id: 1 })
    const antes = cita({ id: 2, inicio: '2027-01-14T14:00:00Z' })
    const lista = [
      si,
      antes,
      cita({ confirmada: { autor: '' } }),
      cita({ estado: 'cancelada' }),
      cita({ confirmar_antes: '2027-01-14T13:00:00Z' }),
      cita({ inicio: '2027-01-14T10:00:00Z' }),
      cita({ confirmar_antes: '' }),
    ]
    expect(plazoPasado(lista, AHORA)).toEqual([antes, si])
  })
  test('el enlace en el WhatsApp, y sin él desaparece su línea', () => {
    const p = '¿Me confirmas?\n\nAquí: {confirmar}'
    const d = { nombre: 'Ana', inicio: '2027-01-14T17:00:00Z' }
    expect(mensajeRecordatorio(p, { ...d, confirmar: 'https://x/y' }, AHORA)).toBe('¿Me confirmas?\n\nAquí: https://x/y')
    expect(mensajeRecordatorio(p, d, AHORA)).toBe('¿Me confirmas?')
  })
})
