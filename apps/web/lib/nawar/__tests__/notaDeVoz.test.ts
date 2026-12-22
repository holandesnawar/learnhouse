import { expect, test } from 'bun:test'
import { archivoDeVoz, extensionAudio } from '../notaDeVoz'

test('cada formato con su extensión', () => {
  expect(extensionAudio('audio/mp4;codecs=mp4a.40.2')).toBe('m4a')
  expect(extensionAudio('audio/webm;codecs=opus')).toBe('webm')
  expect(extensionAudio('audio/ogg')).toBe('ogg')
  expect(extensionAudio('')).toBe('webm')
  expect(archivoDeVoz(new Blob(['x'], { type: 'audio/mp4' }), 12).name).toBe('nota-de-voz-12s.m4a')
})
