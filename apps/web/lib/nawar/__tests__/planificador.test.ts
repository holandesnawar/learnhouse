import { describe, expect, test } from 'bun:test'
import { colorCampana, cuandoEs, diasEntre, estadoDe, loQueFalta, lunesDe, nombreMes, otroMes, porSemanas, semanasDelMes, sumar, tituloCorto } from '../planificador'

const p = (x: any = {}) => ({ estado: 'idea', listo: false, fecha: '', formato: 'reel', texto: '', archivos: [], enlaces: [], hora: '', ...x })

describe('el Planificador', () => {
  test('días y meses, también al cambiar de año y de hora', () => {
    expect(sumar('2026-12-31', 1)).toBe('2027-01-01')
    expect(diasEntre('2027-03-01', '2027-04-01')).toBe(31)
    expect(lunesDe('2027-01-03')).toBe('2026-12-28')
    expect(otroMes('2026-12', 1)).toBe('2027-01')
    expect(otroMes('2027-01', -1)).toBe('2026-12')
    expect(nombreMes('2027-01')).toBe('enero 2027')
    expect(cuandoEs('2026-12-26', '2026-12-25')).toBe('Mañana')
    expect(cuandoEs('2027-01-06', '2026-12-25')).toBe('miércoles 6 de enero')
  })

  test('el mes sale en semanas enteras de lunes a domingo', () => {
    const s = semanasDelMes('2027-01')
    expect(s[0][0]).toBe('2026-12-28')
    expect(s[s.length - 1][6]).toBe('2027-01-31')
    expect(s.every((x) => x.length === 7)).toBe(true)
    // Febrero de 2027 empieza en lunes y tiene 28 días: cuatro semanas justas.
    expect(semanasDelMes('2027-02').length).toBe(4)
  })

  test('en qué está cada pieza y qué le falta', () => {
    const hoy = '2027-01-10'
    expect(estadoDe(p({ fecha: '2027-01-09' }), hoy)).toBe('tarde')
    expect(estadoDe(p({ fecha: '2027-01-09', estado: 'hecho' }), hoy)).toBe('publicada')
    expect(estadoDe(p({ fecha: '2027-01-10', listo: true }), hoy)).toBe('lista')
    expect(loQueFalta(p())).toBe('Faltan el texto y el vídeo')
    expect(loQueFalta(p({ formato: 'carrusel', texto: 'hola' }))).toBe('Faltan las imágenes')
    expect(loQueFalta(p({ formato: 'correo', texto: 'hola' }))).toBe('Solo falta marcarla como lista')
    expect(loQueFalta(p({ formato: 'tarea' }))).toBe('')
    expect(loQueFalta(p({ listo: true }))).toBe('')
  })

  test('la lista: primero lo que se quedó atrás; lo publicado de otras semanas, fuera', () => {
    const hoy = '2027-01-13'
    const s = porSemanas(
      [p({ fecha: '2027-01-20' }), p({ fecha: '2027-01-12' }), p({ fecha: '2027-01-05', estado: 'hecho' }), p({ fecha: '2027-01-11', estado: 'hecho' }), p({ fecha: '2027-01-14', hora: '18:00' }), p({ fecha: '2027-01-14', hora: '09:00' }), p()],
      hoy
    )
    expect(s.map((x) => x.titulo)).toEqual(['Se quedó atrás', 'Esta semana', 'La semana que viene'])
    expect(s[1].dias.map((d) => d.dia)).toEqual(['2027-01-11', '2027-01-14'])
    expect(s[1].dias[1].piezas.map((x) => x.hora)).toEqual(['09:00', '18:00'])
  })

  test('en el mes no se repite el formato, que ya lo dice el icono', () => {
    expect(tituloCorto('Reel · un error frecuente', 'reel')).toBe('Un error frecuente')
    expect(tituloCorto('Correo 3 · ya está abierto', 'correo')).toBe('Correo 3 · ya está abierto')
    expect(tituloCorto('Reel · ', 'reel')).toBe('Reel · ')
    expect(tituloCorto('Encender los anuncios', 'anuncio')).toBe('Encender los anuncios')
  })

  test('cada campaña conserva su color', () => {
    expect(colorCampana(5, [9, 5, 7])).toBe(colorCampana(5, [5]))
    expect(colorCampana(99, [5])).toBe('#8A93A3')
  })
})
