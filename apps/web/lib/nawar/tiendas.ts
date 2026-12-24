/**
 * Lo que la app tiene que cumplir para que Apple y Google la acepten y no
 * parezca una web metida en un marco (24/12/2026).
 *
 * - `esDeComprar`: dentro de la app no se puede llevar a nadie a comprar fuera
 *   (Apple 3.1.1 y 3.1.3). La web de la escuela vende la formación, y los
 *   enlaces de pago son de Stripe, Mollie y compañía: no se abren.
 * - `queHaceAtras`: el botón (o gesto) atrás de Android. Antes, en el Inicio no
 *   hacía nada —no se podía salir de la app— y con una ventana abierta cambiaba
 *   de página en vez de cerrarla.
 *
 * Puro, con test.
 */

const DE_VENTA = /(^|\.)(holandesnawar\.(com|nl)|stripe\.com|mollie\.com|scalapay\.com|klarna\.com|in3\.nl|riverty\.com|calendly\.com|systeme\.io)$/i
const DE_LA_ESCUELA = /^(app\.holandesnawar\.com|academia\.holandesnawar\.nl|docs\.holandesnawar\.com)$/i
/** Lo de la web que no vende: lo legal. */
const LEGAL = /^\/(politica|privacidad|terminos|condiciones|aviso-legal|cookies)/i

export function esDeComprar(url: string): boolean {
  try {
    const u = new URL(url)
    if (!/^https?:$/.test(u.protocol) || DE_LA_ESCUELA.test(u.hostname)) return false
    return DE_VENTA.test(u.hostname) && !LEGAL.test(u.pathname)
  } catch {
    return false
  }
}

/** El Panel es para trabajar (los closers mandan enlaces de pago): ahí sí se abren. */
export const esDelPanel = (ruta: string) => /^\/(dash|equipo|tableros|pizarra|grabaciones)(\/|$)/.test(ruta)

export type Atras = 'cerrar' | 'salir' | 'volver' | 'inicio'

export function queHaceAtras(o: { hayVentana: boolean; ruta: string; puedeVolver: boolean }): Atras {
  if (o.hayVentana) return 'cerrar'
  if (o.ruta === '/' || /^\/(auth\/)?login\/?$/.test(o.ruta)) return 'salir'
  return o.puedeVolver ? 'volver' : 'inicio'
}
