import { describe, expect, test } from 'bun:test'
import { bloquesTexto, parrafos, portadaDe, videoIncrustado, youtubeId } from '../../../services/lecturas/lecturas'

describe('lectura semanal', () => {
  test('el id de YouTube', () => {
    expect(youtubeId('https://www.youtube.com/watch?v=abcDEF12345')).toBe('abcDEF12345')
    expect(youtubeId('https://youtu.be/abcDEF12345?t=3')).toBe('abcDEF12345')
    expect(youtubeId('https://www.youtube.com/shorts/abcDEF12345')).toBe('abcDEF12345')
    expect(youtubeId('https://nos.nl/jeugdjournaal/video/123')).toBe('')
  })
  test('el vídeo se ve dentro: Bunny, YouTube y Vimeo', () => {
    const g = 'f05ad0a5-e742-4dc1-bd3d-64c0574d0271'
    expect(videoIncrustado(`https://iframe.mediadelivery.net/embed/327691/${g}`)).toBe(
      `https://iframe.mediadelivery.net/embed/327691/${g}?autoplay=false&responsive=true&preload=true`,
    )
    expect(videoIncrustado(`https://player.mediadelivery.net/play/327691/${g}`)).toContain(`/embed/327691/${g}`)
    expect(videoIncrustado('https://youtu.be/abcDEF12345')).toBe('https://www.youtube-nocookie.com/embed/abcDEF12345?rel=0')
    expect(videoIncrustado('https://vimeo.com/123456')).toBe('https://player.vimeo.com/video/123456')
    expect(videoIncrustado('https://nos.nl/jeugdjournaal/video/123')).toBe('')
  })
  test('párrafos para escuchar', () => {
    expect(parrafos('Hallo.\nIk ben Ana.\n\n  Ik woon in Utrecht. ')).toEqual(['Hallo. Ik ben Ana.', 'Ik woon in Utrecht.'])
    const largo = Array.from({ length: 40 }, (_, i) => `Dit is zin nummer ${i}.`).join(' ')
    const trozos = parrafos(largo, 200)
    expect(trozos.length).toBeGreaterThan(1)
    expect(trozos.every((t) => t.length <= 200)).toBe(true)
    expect(trozos.join(' ')).toBe(largo)
  })
  test('la portada: la foto subida, si no la de YouTube, si no nada', () => {
    expect(portadaDe({ portada: { url: '/content/x.jpg', name: 'x.jpg' }, video: 'https://youtu.be/abcDEF12345' })).toBe('/content/x.jpg')
    expect(portadaDe({ video: 'https://youtu.be/abcDEF12345' })).toBe('https://i.ytimg.com/vi/abcDEF12345/hqdefault.jpg')
    expect(portadaDe({ video: 'https://youtu.be/abcDEF12345', video_equipo: true })).toBe('')
    expect(portadaDe({ video: 'https://nos.nl/jeugdjournaal/video/123' })).toBe('')
    expect(portadaDe({})).toBe('')
  })
})

describe('bloquesTexto', () => {
  test('título, subtítulos y párrafos por separado', () => {
    const t = 'Sinterklaas, het feest\n\nHet is half november. Waarom?\n\nUit Spanje\nSinterklaas is een oude man.\nHij komt uit Spanje.'
    expect(bloquesTexto(t)).toEqual([
      { tipo: 'titulo', texto: 'Sinterklaas, het feest' },
      { tipo: 'parrafo', texto: 'Het is half november. Waarom?' },
      { tipo: 'subtitulo', texto: 'Uit Spanje' },
      { tipo: 'parrafo', texto: 'Sinterklaas is een oude man. Hij komt uit Spanje.' },
    ])
  })
  test('una frase corta con punto no es subtítulo', () => {
    expect(bloquesTexto('Hallo.\nIk ben Ana.')).toEqual([{ tipo: 'parrafo', texto: 'Hallo. Ik ben Ana.' }])
  })
  test('una pregunta encima de su párrafo es subtítulo; sola, no', () => {
    expect(bloquesTexto('Intro.\n\nEn in jouw land?\nVeel mensen.')[1]).toEqual({ tipo: 'subtitulo', texto: 'En in jouw land?' })
    expect(bloquesTexto('Intro.\n\nWaarom?')[1]).toEqual({ tipo: 'parrafo', texto: 'Waarom?' })
  })
})
