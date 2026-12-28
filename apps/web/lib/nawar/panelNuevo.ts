'use client'
/**
 * ¿Se está viendo el Panel nuevo? (28/12/2026, en pruebas). Lo pone OrgSidebar;
 * una página lo pregunta con `usePanelNuevo()` si se dibuja distinta. En `<html>`
 * queda la clase `panel-nuevo`, de donde cuelga su estilo (final de globals.css).
 */
import { useSyncExternalStore } from 'react'

let actual = false
const oyentes = new Set<() => void>()

export function ponerPanelNuevo(si: boolean) {
  document.documentElement.classList.toggle('panel-nuevo', si)
  if (si === actual) return
  actual = si
  oyentes.forEach((f) => f())
}
export const usePanelNuevo = () =>
  useSyncExternalStore(
    (f) => {
      oyentes.add(f)
      return () => void oyentes.delete(f)
    },
    () => actual,
    () => false,
  )
