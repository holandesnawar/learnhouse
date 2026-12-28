'use client'
/**
 * El lateral propio (28/12/2026, Panel nuevo). Usuario: «el lateral como en
 * Nextcloud: cuando abres un proceso y vas dentro, el lateral se queda para
 * subsecciones». Una página con su propia lista (un cuaderno de Procesos, los
 * canales del chat, los tableros) la pone en el lateral del Panel con
 * `<EnLateral titulo="…">`, y mientras tanto ahí no salen las páginas de la
 * sección. En el móvil, o fuera del Panel nuevo, se queda donde estaba.
 *
 * OrgSidebar registra el hueco (`ponerHuecoLateral`); `useHuecoLateral()` dice a
 * la página si lo hay, para que no deje libre su propia columna.
 */
import { useSyncExternalStore } from 'react'

/** Lo que hace el botón de volver del lateral; sin él, enseña las páginas de la sección. */
export type Atras = { label: string; volver: () => void }
type Estado = { hueco: HTMLElement | null; titulo: string; atras: Atras | null }
const VACIO: Estado = { hueco: null, titulo: '', atras: null }
let estado = VACIO
const oyentes = new Set<() => void>()

function cambiar(nuevo: Partial<Estado>) {
  const e = { ...estado, ...nuevo }
  if (e.hueco === estado.hueco && e.titulo === estado.titulo && e.atras === estado.atras) return
  estado = e
  oyentes.forEach((f) => f())
}
const suscribir = (f: () => void) => {
  oyentes.add(f)
  return () => void oyentes.delete(f)
}
const useEstado = () => useSyncExternalStore(suscribir, () => estado, () => VACIO)

export const ponerHuecoLateral = (hueco: HTMLElement | null) => cambiar({ hueco })
/** Quién ocupa el lateral ('' = las páginas de la sección). */
export const ponerTituloLateral = (titulo: string, atras: Atras | null = null) => cambiar({ titulo, atras })
export const useHuecoLateral = () => useEstado().hueco
export const useTituloLateral = () => useEstado().titulo
export const useAtrasLateral = () => useEstado().atras
