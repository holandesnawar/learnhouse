'use client'
/** En qué espacio está la persona (ver `espacios.ts`). Una sola fuente para la
 *  barra, la campana, la sala de profesores y el Inicio. */
import { useSyncExternalStore } from 'react'
import type { Espacio } from './espacios'

/** `activo`: las páginas del Panel están en su barra (todo el equipo). `dos`:
 *  además cambia de sitio entre Panel y Escuela (solo administradores; el botón del
 *  equipo solo cambia lo que enseña su barra, ver OrgSidebar). */
type Estado = { activo: boolean; dos: boolean; espacio: Espacio }
const NADA: Estado = { activo: false, dos: false, espacio: 'escuela' }
let estado: Estado = NADA
const oyentes = new Set<() => void>()

export function ponerEspacios(cambio: Partial<Estado>) {
  const n = { ...estado, ...cambio }
  if (n.activo === estado.activo && n.dos === estado.dos && n.espacio === estado.espacio) return
  estado = n
  oyentes.forEach((f) => f())
}

const ENTRADA = 'nawar.espacio.entrada'

/** ¿Es la primera página del profe en esta visita? Entonces el Inicio le lleva
 *  a su sala (30/12/2026: el Inicio de los alumnos lo ve también el equipo,
 *  pero al entrar cada uno empieza en su trabajo). */
export function equipoSinEntrar(): boolean {
  try {
    return typeof window !== 'undefined' && !sessionStorage.getItem(ENTRADA)
  } catch {
    return false
  }
}
export function marcarEntrada() {
  try {
    sessionStorage.setItem(ENTRADA, '1')
  } catch {}
}
/** Al volver a iniciar sesión se empieza otra vez por lo de cada uno. */
export function olvidarEntrada() {
  try {
    sessionStorage.removeItem(ENTRADA)
  } catch {}
}

export function useEspacio(): Estado {
  return useSyncExternalStore(
    (f) => {
      oyentes.add(f)
      return () => oyentes.delete(f)
    },
    () => estado,
    () => NADA,
  )
}
