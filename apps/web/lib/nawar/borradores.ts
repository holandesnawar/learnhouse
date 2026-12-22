import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Lo que alguien está escribiendo, guardado en su navegador por si se va de la
 * página o el móvil cierra la app (22/12/2026): la tarea, un mensaje, un
 * comentario, una publicación. Cada uno con su clave (qué es + de quién + id),
 * se borra al enviarlo bien y caduca a los 30 días.
 */

const PREFIJO = 'nawar.borrador.'
const CADUCA_MS = 30 * 24 * 60 * 60 * 1000

/** «tarea», 12, 34 → «tarea.12.34»; si falta algo (aún no hay sesión), vacía = no guarda. */
export function claveBorrador(que: string, ...ids: (string | number | null | undefined)[]): string {
  return ids.every((i) => i !== null && i !== undefined && i !== '') ? [que, ...ids].join('.') : ''
}

export function leerBorrador(clave: string): string {
  if (!clave) return ''
  try {
    const d = JSON.parse(localStorage.getItem(PREFIJO + clave) || 'null')
    if (!d || typeof d.t !== 'string') return ''
    if (Date.now() - Number(d.at || 0) > CADUCA_MS) {
      localStorage.removeItem(PREFIJO + clave)
      return ''
    }
    return d.t
  } catch {
    return ''
  }
}

/** Con el texto vacío, lo borra. */
export function guardarBorrador(clave: string, texto: string): void {
  if (!clave) return
  try {
    if (texto.trim()) localStorage.setItem(PREFIJO + clave, JSON.stringify({ t: texto, at: Date.now() }))
    else localStorage.removeItem(PREFIJO + clave)
  } catch {
    /* sin almacenamiento: se escribe igual, solo no se recuerda */
  }
}

export const borrarBorrador = (clave: string) => guardarBorrador(clave, '')

/**
 * Como `useState('')`, pero lo escrito se recuerda con su clave. Al cambiar de
 * clave (otra conversación) sale el borrador de esa. Vaciarlo lo borra.
 */
export function useBorrador(clave: string): [string, (v: string | ((antes: string) => string)) => void] {
  const [texto, setTexto] = useState('')
  const actual = useRef('')
  const abierta = useRef('')
  useEffect(() => {
    // La sesión acaba de llegar y ya había algo escrito: se queda.
    if (!abierta.current && clave && actual.current) {
      guardarBorrador(clave, actual.current)
    } else {
      actual.current = leerBorrador(clave)
      setTexto(actual.current)
    }
    abierta.current = clave
  }, [clave])
  const poner = useCallback(
    (v: string | ((antes: string) => string)) => {
      const n = typeof v === 'function' ? v(actual.current) : v
      guardarBorrador(clave, n)
      // Un envío que termina cuando ya se ha abierto otra conversación no toca
      // lo que se está escribiendo ahora.
      if (abierta.current && clave !== abierta.current) return
      actual.current = n
      setTexto(n)
    },
    [clave]
  )
  return [texto, poner]
}
