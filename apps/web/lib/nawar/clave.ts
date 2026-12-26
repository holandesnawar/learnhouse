/**
 * Lo que pide la escuela a una contraseña. Las mismas cinco reglas que comprueba
 * el servidor (`services/security/password_validation.py` en la API): si cambian allí, aquí.
 */
export const REGLAS_CLAVE: { id: string; texto: string; vale: (c: string) => boolean }[] = [
  { id: 'largo', texto: '8 caracteres', vale: (c) => c.length >= 8 },
  { id: 'mayus', texto: 'Una mayúscula', vale: (c) => /[A-Z]/.test(c) },
  { id: 'minus', texto: 'Una minúscula', vale: (c) => /[a-z]/.test(c) },
  { id: 'num', texto: 'Un número', vale: (c) => /[0-9]/.test(c) },
  { id: 'simb', texto: 'Un símbolo (! ? # %)', vale: (c) => /[!@#$%^&*()_+\-=\[\]{}|;':",./<>?]/.test(c) },
]

export const claveVale = (c: string) => REGLAS_CLAVE.every((r) => r.vale(c || ''))

const CORREO = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i

/** Qué le pasa a un correo, o nada. */
export function falloCorreo(correo: string): string {
  if (!correo) return 'Escribe tu correo.'
  return CORREO.test(correo) ? '' : 'Revisa el correo: parece que falta algo.'
}

/** Qué le falta a la contraseña nueva y a su repetición, o nada. */
export function fallosClave(clave: string, repetida: string): { new_password?: string; confirm_password?: string } {
  const f: { new_password?: string; confirm_password?: string } = {}
  if (!clave) f.new_password = 'Escribe una contraseña.'
  else if (!claveVale(clave)) f.new_password = 'A la contraseña le falta algo. Mira la lista.'
  if (!repetida) f.confirm_password = 'Escríbela otra vez.'
  else if (clave !== repetida) f.confirm_password = 'Las dos contraseñas no son iguales.'
  return f
}
