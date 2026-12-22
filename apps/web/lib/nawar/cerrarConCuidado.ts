import { confirmar } from './confirmar'

/**
 * Cerrar una ventana en la que se está escribiendo (22/12/2026: tocar fuera
 * para esconder el teclado cerraba la ventana y se perdía todo).
 *
 * - Con algo escrito, se pregunta antes de cerrar.
 * - En el móvil, el primer toque fuera con el teclado abierto solo lo esconde.
 */
export async function cerrarConCuidado(hayAlgo: boolean, cerrar: () => void): Promise<void> {
  if (hayAlgo && !(await confirmar('¿Cerrar sin guardar? Se perderá lo que has escrito.', { boton: 'Cerrar' }))) return
  cerrar()
}

// Al llegar el «clic» el campo ya puede haber perdido el foco: se mira antes.
let escribiendo = false

/** Para el fondo oscuro de la ventana: `<div {...fondoConCuidado(hayAlgo, cerrar)}>`. */
export function fondoConCuidado(hayAlgo: boolean, cerrar: () => void) {
  return {
    onPointerDown: () => {
      const el = document.activeElement as HTMLElement | null
      escribiendo = !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)
    },
    onClick: () => {
      if (hayAlgo && escribiendo && window.matchMedia?.('(pointer: coarse)').matches) {
        ;(document.activeElement as HTMLElement | null)?.blur?.()
        return
      }
      void cerrarConCuidado(hayAlgo, cerrar)
    },
  }
}
