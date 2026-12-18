/**
 * Las cuentas recordadas en ESTE móvil (18/12/2026, solo en la app).
 *
 * Como Duolingo: al abrir la app sin sesión sale «Iniciar sesión» con las
 * cuentas con las que ya se entró aquí (foto, nombre y correo) y se elige una.
 * Se guarda en el navegador de la app: correo, nombre y foto, NUNCA la
 * contraseña. La contraseña la rellena el llavero del iPhone (Face ID) si la
 * guardó, porque el campo dice que es la contraseña de ese correo.
 *
 * Se apunta la cuenta cuando hay una sesión abierta dentro de la app
 * (`RecordarCuenta`), así entran también las que ya tenían la sesión abierta
 * antes de esto. Como mucho 5, la última usada primero.
 */

export interface CuentaApp {
  email: string
  nombre: string
  foto?: string
  ultima: number
}

export const CLAVE_CUENTAS = 'nawar.app.cuentas'
export const MAX_CUENTAS = 5

/** Pone (o pone al día) una cuenta y la sube arriba. Puro, con test. */
export function juntarCuenta(lista: CuentaApp[], c: CuentaApp): CuentaApp[] {
  const email = (c.email || '').trim().toLowerCase()
  if (!email || !email.includes('@')) return lista
  const nueva: CuentaApp = {
    email,
    nombre: (c.nombre || '').trim() || email.split('@')[0],
    foto: c.foto || undefined,
    ultima: c.ultima || Date.now(),
  }
  const resto = lista.filter((x) => x.email !== email)
  return [nueva, ...resto].sort((a, b) => b.ultima - a.ultima).slice(0, MAX_CUENTAS)
}

/** Quita una cuenta. Puro. */
export function quitarCuenta(lista: CuentaApp[], email: string): CuentaApp[] {
  const e = (email || '').trim().toLowerCase()
  return lista.filter((x) => x.email !== e)
}

/** Lee lo guardado sin fiarse: lo que no tenga forma de cuenta se tira. Puro. */
export function leerLista(crudo: string | null): CuentaApp[] {
  if (!crudo) return []
  try {
    const v = JSON.parse(crudo)
    if (!Array.isArray(v)) return []
    return v
      .filter((x) => x && typeof x.email === 'string' && x.email.includes('@'))
      .map((x) => ({
        email: String(x.email).toLowerCase(),
        nombre: typeof x.nombre === 'string' ? x.nombre : '',
        foto: typeof x.foto === 'string' && /^https?:\/\//.test(x.foto) ? x.foto : undefined,
        ultima: Number(x.ultima) || 0,
      }))
      .slice(0, MAX_CUENTAS)
  } catch {
    return []
  }
}

/** «Rida Boulaich Nawar» → «Rida». Puro. */
export function nombreDePila(nombre: string): string {
  return (nombre || '').trim().split(/\s+/)[0] || ''
}

/** La letra del círculo cuando no hay foto. Puro. */
export function inicial(c: Pick<CuentaApp, 'nombre' | 'email'>): string {
  const s = (c.nombre || c.email || '?').trim()
  return (s[0] || '?').toUpperCase()
}

export function cuentasGuardadas(): CuentaApp[] {
  try {
    return leerLista(window.localStorage.getItem(CLAVE_CUENTAS))
  } catch {
    return []
  }
}

function guardar(lista: CuentaApp[]) {
  try {
    window.localStorage.setItem(CLAVE_CUENTAS, JSON.stringify(lista))
  } catch {
    /* sin almacén: no se recuerda, se entra igual */
  }
}

export function recordarCuenta(c: CuentaApp) {
  guardar(juntarCuenta(cuentasGuardadas(), c))
}

export function olvidarCuenta(email: string): CuentaApp[] {
  const lista = quitarCuenta(cuentasGuardadas(), email)
  guardar(lista)
  return lista
}
