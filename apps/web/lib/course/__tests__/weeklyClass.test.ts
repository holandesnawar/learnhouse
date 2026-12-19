import { describe, expect, test } from 'bun:test'
import { nextBroadcastLabel, humanDate, mesDelCapitulo, sesionesVisibles } from '../weeklyClass'

// Miércoles 5 de agosto de 2026, para que las cuentas sean comprobables.
const MIERCOLES = new Date('2026-08-05T10:00:00')

describe('próxima clase semanal', () => {
  test('la fecha concreta manda sobre todo lo demás', () => {
    expect(nextBroadcastLabel('4', '2026-08-20', 'Por confirmar', MIERCOLES)).toBe(
      'Jueves 20 de agosto'
    )
  })

  test('con día de la semana calcula la próxima vez que cae', () => {
    // Del miércoles 5 al jueves 6: mañana.
    expect(nextBroadcastLabel('4', '', 'Por confirmar', MIERCOLES)).toBe('Jueves 6 de agosto')
    // Del miércoles 5 al martes 11: la semana que viene.
    expect(nextBroadcastLabel('2', '', 'Por confirmar', MIERCOLES)).toBe('Martes 11 de agosto')
  })

  test('si hoy es ese día, hoy mismo', () => {
    expect(nextBroadcastLabel('3', '', 'Por confirmar', MIERCOLES)).toBe('Miércoles 5 de agosto')
  })

  test('cruza el cambio de mes sin despeinarse', () => {
    const lunes31 = new Date('2026-08-31T10:00:00')
    expect(nextBroadcastLabel('4', '', 'Por confirmar', lunes31)).toBe('Jueves 3 de septiembre')
  })

  test('una fecha puesta a mano que ya pasó no se enseña (16/11/2026)', () => {
    expect(nextBroadcastLabel('4', '2026-07-30', 'Por confirmar', MIERCOLES)).toBe('Jueves 6 de agosto')
    expect(nextBroadcastLabel('', '2026-07-30', 'Por confirmar', MIERCOLES)).toBe('Por confirmar')
  })

  test('con semanas creadas manda la próxima de ellas', () => {
    // El recuadro dice jueves, pero las semanas se crearon en martes.
    expect(nextBroadcastLabel('4', '', 'Por confirmar', MIERCOLES, ['2026-07-28', '2026-08-11', '2026-08-04'])).toBe('Martes 11 de agosto')
    // Hoy mismo cuenta.
    expect(nextBroadcastLabel('4', '', 'Por confirmar', MIERCOLES, ['2026-08-05'])).toBe('Miércoles 5 de agosto')
    // Todas pasadas: lo de siempre.
    expect(nextBroadcastLabel('4', '', 'Por confirmar', MIERCOLES, ['2026-07-28'])).toBe('Jueves 6 de agosto')
  })

  test('sin día ni fecha se queda el texto libre', () => {
    expect(nextBroadcastLabel('', '', 'Por confirmar', MIERCOLES)).toBe('Por confirmar')
  })

  test('una fecha inválida no rompe: cae al día de la semana', () => {
    expect(nextBroadcastLabel('4', 'no-es-fecha', 'Por confirmar', MIERCOLES)).toBe(
      'Jueves 6 de agosto'
    )
  })

  test('el día sale en mayúscula', () => {
    expect(humanDate(new Date('2026-08-06T12:00:00'))).toBe('Jueves 6 de agosto')
  })
})

describe('sesiones grabadas: los meses vacíos que ya pasaron no salen', () => {
  const OCTUBRE = new Date('2026-10-11T10:00:00')
  const cap = (name: string, n = 0) => ({ name, activities: Array.from({ length: n }, (_, i) => i) })

  test('lee el mes del nombre del capítulo', () => {
    expect(mesDelCapitulo('SEPTIEMBRE - 2026')).toEqual({ anio: 2026, mes: 9 })
    expect(mesDelCapitulo('Octubre 2026')).toEqual({ anio: 2026, mes: 10 })
    expect(mesDelCapitulo('Clase de bienvenida')).toBeNull()
  })

  test('septiembre vacío se va; octubre (el mes en curso) se queda', () => {
    const vistos = sesionesVisibles([cap('SEPTIEMBRE - 2026'), cap('OCTUBRE - 2026')], OCTUBRE)
    expect(vistos.map((c) => c.name)).toEqual(['OCTUBRE - 2026'])
  })

  test('un mes pasado CON grabaciones se queda, y lo que no es un mes también', () => {
    const vistos = sesionesVisibles(
      [cap('AGOSTO - 2026', 3), cap('SEPTIEMBRE - 2026'), cap('Bienvenida'), cap('NOVIEMBRE - 2026')],
      OCTUBRE
    )
    expect(vistos.map((c) => c.name)).toEqual(['AGOSTO - 2026', 'Bienvenida', 'NOVIEMBRE - 2026'])
  })

  test('diciembre del año pasado vacío también se va', () => {
    expect(sesionesVisibles([cap('DICIEMBRE - 2025')], new Date('2026-01-05T10:00:00'))).toEqual([])
  })
})

import { proximaFecha, diasAprendidos, diasDelRecuadro, nombreDeDias } from '../weeklyClass'

describe('Spreek Club: dos sesiones a la semana (13/12/2026)', () => {
  // Lunes y viernes de las últimas semanas; el próximo viernes NO está creado.
  const pasadas = ['2026-11-23', '2026-11-27', '2026-11-30', '2026-12-04', '2026-12-07', '2026-12-11', '2026-12-14']
  const MARTES = new Date('2026-12-15T10:00:00')

  test('tras la del lunes sale el viernes, no el lunes siguiente', () => {
    expect(proximaFecha('1', '', MARTES, [...pasadas, '2026-12-21'])).toBe('2026-12-18')
  })

  test('el mismo lunes, acabada la sesión, ya sale el viernes', () => {
    const lunesNoche = new Date('2026-12-14T21:30:00')
    expect(proximaFecha('1', '', lunesNoche, pasadas, '19:00')).toBe('2026-12-18')
    // Antes de acabar, hoy.
    expect(proximaFecha('1', '', new Date('2026-12-14T18:00:00'), pasadas, '19:00')).toBe('2026-12-14')
  })

  test('aprende los dos días, pero no de una clase de un día a la semana', () => {
    expect(diasAprendidos(pasadas, '2026-12-15').sort()).toEqual([1, 5])
    expect(diasAprendidos(['2026-11-26', '2026-12-03', '2026-12-10'], '2026-12-15')).toEqual([])
    // Un cambio suelto no cuenta.
    expect(diasAprendidos(['2026-11-26', '2026-12-03', '2026-12-09', '2026-12-10'], '2026-12-15')).toEqual([])
  })

  test('varios días en el recuadro', () => {
    expect(diasDelRecuadro('1,5')).toEqual([1, 5])
    expect(nombreDeDias('5,1')).toBe('Lunes y viernes')
    expect(proximaFecha('1,5', '', MARTES)).toBe('2026-12-18')
    expect(nextBroadcastLabel('1,5', '', '—', MARTES)).toBe('Viernes 18 de diciembre')
  })
})

describe('La fecha escrita en el recuadro manda (19/12/2026)', () => {
  const MARTES = new Date('2026-12-15T10:00:00')
  test('aunque haya una sesión creada antes', () => {
    expect(proximaFecha('1', '2026-12-23', MARTES, ['2026-12-21'])).toBe('2026-12-23')
  })
  test('una fecha ya pasada no cuenta', () => {
    expect(proximaFecha('1', '2026-12-01', MARTES, ['2026-12-21'])).toBe('2026-12-21')
  })
})
