'use client'
/** En qué espacio está la persona (ver `espacios.ts`). Una sola fuente para la
 *  barra, la campana, la sala de profesores y el Inicio. */
import { useSyncExternalStore } from 'react'
import type { Espacio } from './espacios'

type Estado = { activo: boolean; espacio: Espacio }
const NADA: Estado = { activo: false, espacio: 'escuela' }
let estado: Estado = NADA
const oyentes = new Set<() => void>()

export function ponerEspacios(cambio: Partial<Estado>) {
  const n = { ...estado, ...cambio }
  if (n.activo === estado.activo && n.espacio === estado.espacio) return
  estado = n
  oyentes.forEach((f) => f())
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
