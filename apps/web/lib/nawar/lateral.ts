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

type Estado = { hueco: HTMLElement | null; titulo: string }
let estado: Estado = { hueco: null, titulo: '' }
const oyentes = new Set<() => void>()
const VACIO: Estado = { hueco: null, titulo: '' }

function cambiar(nuevo: Partial<Estado>) {
  const e = { ...estado, ...nuevo }
  if (e.hueco === estado.hueco && e.titulo === estado.titulo) return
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
export const ponerTituloLateral = (titulo: string) => cambiar({ titulo })
export const useHuecoLateral = () => useEstado().hueco
export const useTituloLateral = () => useEstado().titulo
