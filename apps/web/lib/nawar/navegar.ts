/**
 * Cambiar de página del Panel sin esperar (28/12/2026). Usuario: «como 3 segundos
 * entre cada página».
 *
 * Casi todo el Panel son dos páginas (`/dash/estadisticas` y `/equipo`) que se
 * pintan en el navegador según su `?tab=` o `?vista=`. Con un enlace normal, Next
 * iba al servidor a por una página que ya estaba delante. Aquí solo se cambia la
 * dirección y se avisa (`nawar-vista`): quien lee la dirección se pone al día.
 *
 * Lo usan `Objects/Menus/NavegarAlMomento.tsx` (todos los enlaces) y quien navega
 * con `router`. ⚠️ Una página solo puede ir en `AL_MOMENTO` si vuelve a leer la
 * dirección con `nawar-vista` y `popstate` (o con `useSearchParams`).
 */
export const AL_MOMENTO = ['/dash/estadisticas', '/equipo', '/dash/webs']

const limpia = (p: string) => p.replace(/\/+$/, '') || '/'

/** ¿Lleva a la misma página, cambiando solo lo que va detrás del `?`? */
export function esAlMomento(destino: string, ahora: string): boolean {
  try {
    const a = new URL(ahora)
    const d = new URL(destino, a)
    return d.origin === a.origin && !d.hash && limpia(d.pathname) === limpia(a.pathname) && AL_MOMENTO.includes(limpia(d.pathname))
  } catch {
    return false
  }
}

/** Cambia la dirección y avisa. Hay que haber mirado antes `esAlMomento`. */
export function cambiarVista(destino: string, { sustituir = false, arriba = true } = {}) {
  const u = new URL(destino, window.location.href)
  if (u.href !== window.location.href) window.history[sustituir ? 'replaceState' : 'pushState'](null, '', u)
  window.dispatchEvent(new Event('nawar-vista'))
  if (arriba) window.scrollTo(0, 0)
}

/** Como `router.push`, sin ir al servidor cuando no hace falta. */
export function navegar(router: { push: (h: string) => void }, destino: string) {
  if (esAlMomento(destino, window.location.href)) cambiarVista(destino)
  else router.push(destino)
}
