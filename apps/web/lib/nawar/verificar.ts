/**
 * Comprobar si un certificado es nuestro (28/12/2026). La página es pública:
 * `/verificar`, que `proxy.ts` lleva a `app/auth/verificar`. Es la dirección que va
 * impresa en el certificado y dentro de su QR: **no cambiarla**.
 */
import { getSchoolUrl } from '@services/config/config'

export const RUTA_VERIFICAR = '/verificar'

export const urlVerificar = (codigo?: string) =>
  getSchoolUrl(codigo ? `${RUTA_VERIFICAR}?c=${encodeURIComponent(codigo)}` : RUTA_VERIFICAR)

/** Para imprimirla: «app.holandesnawar.com/verificar». */
export const verificarParaLeer = () => urlVerificar().replace(/^https?:\/\//, '')

/** Lo que alguien pega: el código suelto o el enlace entero. */
export function codigoDe(texto: string): string {
  const t = (texto || '').trim()
  const enlace = /[?&]c=([^&\s]+)/.exec(t) || /\/certificates\/([^/?\s]+)/.exec(t)
  return (enlace ? decodeURIComponent(enlace[1]) : t).replace(/\s+/g, '')
}

export type Idioma = 'nl' | 'es'

/** «28 april 2027» / «28 de abril de 2027». */
export function diaLargo(fecha: string, idioma: Idioma): string {
  const [a, m, d] = (fecha || '').slice(0, 10).split('-').map(Number)
  if (!a || !m || !d) return ''
  return new Date(Date.UTC(a, m - 1, d)).toLocaleDateString(idioma === 'nl' ? 'nl-NL' : 'es-ES', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  })
}
