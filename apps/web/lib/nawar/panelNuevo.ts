'use client'
/**
 * Qué diseño del Panel nuevo se está viendo (28/12/2026, en pruebas): 'a' (barra
 * alta azul), 'b' (carril azul) o '' (la barra de antes, o fuera del Panel). Lo
 * pone OrgSidebar; una página lo pregunta con `usePanelNuevo()` si se dibuja
 * distinta. En `<html>` quedan `panel-nuevo` y `panel-a` / `panel-b`, de donde
 * cuelga su estilo (final de globals.css).
 *
 * Los dos conviven para que el usuario elija viéndolos con sus datos. Cuando
 * diga cuál, borrar el otro y el botón «A | B».
 */
import { useSyncExternalStore } from 'react'

export type Diseno = 'a' | 'b'
const CLAVE = 'nawar.panel.diseno'
let actual: Diseno | '' = ''
const oyentes = new Set<() => void>()

export function ponerPanelNuevo(d: Diseno | '') {
  const c = document.documentElement.classList
  c.toggle('panel-nuevo', !!d)
  c.toggle('panel-a', d === 'a')
  c.toggle('panel-b', d === 'b')
  if (d === actual) return
  actual = d
  oyentes.forEach((f) => f())
}
export const usePanelNuevo = () =>
  useSyncExternalStore(
    (f) => {
      oyentes.add(f)
      return () => void oyentes.delete(f)
    },
    () => actual,
    () => '' as const,
  )

export function disenoGuardado(): Diseno {
  try {
    return localStorage.getItem(CLAVE) === 'a' ? 'a' : 'b'
  } catch {
    return 'b'
  }
}
export function guardarDiseno(d: Diseno) {
  try {
    localStorage.setItem(CLAVE, d)
  } catch {}
}
