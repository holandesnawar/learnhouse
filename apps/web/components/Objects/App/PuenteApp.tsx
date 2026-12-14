'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  AppNativa,
  FirebaseMessaging,
  capturarBlobs,
  SplashScreen,
  StatusBar,
  abrirFuera,
  descargarEnApp,
  esApp,
  esDeOtraApp,
  pareceDescarga,
  plataformaApp,
} from '@/lib/nawar/app'

/**
 * Lo que la escuela hace solo cuando se abre DENTRO de la app (14/12/2026;
 * `lib/nawar/app.ts`). Va una vez en el layout raíz. Fuera de la app no hace
 * nada y no pinta nada.
 *
 * - Quita la pantalla de carga nativa en cuanto la escuela ha pintado.
 * - Al tocar un aviso del móvil, va a su página.
 * - Un enlace a la escuela que abre la app («universal link») va a su página.
 * - Los enlaces y las descargas: ver `lib/nawar/app.ts`.
 */
export default function PuenteApp() {
  const router = useRouter()

  useEffect(() => {
    if (!esApp()) return
    const html = document.documentElement
    html.classList.add('en-app', `app-${plataformaApp()}`)
    SplashScreen.hide({ fadeOutDuration: 300 }).catch(() => {})
    StatusBar.setStyle({ style: 'DARK' }).catch(() => {})
    if (plataformaApp() === 'android') StatusBar.setBackgroundColor({ color: '#1D0084' }).catch(() => {})

    capturarBlobs()
    const origen = window.location.origin
    const ir = (destino: string) => {
      if (!destino) return
      try {
        const u = new URL(destino, origen)
        if (u.origin === origen) router.push(u.pathname + u.search + u.hash)
        else abrirFuera(u.href)
      } catch {
        /* nada */
      }
    }

    // Si un complemento no está (una versión vieja de la app), no pasa nada.
    const escuchar = (f: () => Promise<{ remove: () => Promise<void> }>) => {
      try {
        return f().catch(() => null)
      } catch {
        return Promise.resolve(null)
      }
    }
    const escuchas = [
      escuchar(() => FirebaseMessaging.addListener('notificationActionPerformed', (e) => ir(String(e?.notification?.data?.url || '')))),
      escuchar(() => AppNativa.addListener('appUrlOpen', (e) => ir(e?.url || ''))),
    ]

    // Los enlaces: los de fuera, al navegador del móvil o a su app; los de la
    // escuela con target=_blank, en la misma app; las descargas, a compartir.
    const alTocar = (ev: MouseEvent) => {
      if (ev.defaultPrevented || ev.button !== 0) return
      const a = (ev.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a) return
      const href = a.getAttribute('href') || ''
      if (!href || href.startsWith('#') || href.startsWith('javascript:')) return
      const url = a.href
      const descarga = a.hasAttribute('download')
      if (pareceDescarga(url, descarga)) {
        ev.preventDefault()
        descargarEnApp(url, a.getAttribute('download') || '').then((ok) => {
          if (!ok) window.location.href = url
        })
        return
      }
      if (esDeOtraApp(url)) {
        ev.preventDefault()
        abrirFuera(url)
        return
      }
      let u: URL
      try {
        u = new URL(url)
      } catch {
        return
      }
      if (u.origin !== origen) {
        ev.preventDefault()
        abrirFuera(u.href)
      } else if (a.target === '_blank') {
        ev.preventDefault()
        router.push(u.pathname + u.search + u.hash)
      }
    }
    document.addEventListener('click', alTocar, true)

    // Un `a.click()` sobre un enlace que no está en la página no llega al
    // documento: se mira aquí.
    const clicOriginal = HTMLAnchorElement.prototype.click
    HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
      if (!this.isConnected && this.href && pareceDescarga(this.href, this.hasAttribute('download'))) {
        const url = this.href
        descargarEnApp(url, this.getAttribute('download') || '').then((ok) => {
          if (!ok) window.location.href = url
        })
        return
      }
      return clicOriginal.call(this)
    }

    // window.open (WhatsApp, enlaces de pago del panel, PDF…): lo mismo.
    const abrirOriginal = window.open
    window.open = function (url?: string | URL, objetivo?: string, ...resto: any[]) {
      const texto = url ? String(url) : ''
      if (!texto) return abrirOriginal.call(window, url as any, objetivo, ...resto)
      try {
        const u = new URL(texto, origen)
        if (pareceDescarga(u.href, false)) {
          descargarEnApp(u.href).then((ok) => {
            if (!ok) abrirFuera(u.href)
          })
        } else if (esDeOtraApp(u.href) || u.origin !== origen) abrirFuera(u.href)
        else router.push(u.pathname + u.search + u.hash)
      } catch {
        return abrirOriginal.call(window, url as any, objetivo, ...resto)
      }
      return null
    } as typeof window.open

    return () => {
      document.removeEventListener('click', alTocar, true)
      window.open = abrirOriginal
      HTMLAnchorElement.prototype.click = clicOriginal
      escuchas.forEach((p) => p.then((x) => x?.remove()).catch(() => {}))
    }
  }, [router])

  return null
}
