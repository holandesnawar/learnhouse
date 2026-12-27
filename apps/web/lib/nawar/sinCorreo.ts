/**
 * Quien pidió un asesor en la web solo dejó su teléfono (27/12/2026). La escuela
 * le da un correo provisional para poder tener ficha y tarjeta: aquí se
 * reconoce, para no enseñarlo. Explicado en `services/contactos/asesor.py`.
 */
const DOMINIO = '@sin-correo.holandesnawar.com'

export function sinCorreo(email?: string | null): boolean {
  return (email || '').trim().toLowerCase().endsWith(DOMINIO)
}

/** Lo que se lee donde iría su correo. */
export function correoVisible(email?: string | null): string {
  return sinCorreo(email) ? 'Sin correo todavía' : email || ''
}
