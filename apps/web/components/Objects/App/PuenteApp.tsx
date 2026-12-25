'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AppNativa,
  FirebaseMessaging,
  capturarBlobs,
  SplashScreen,
  StatusBar,
  abrirFuera,
  appConBorde,
  escuelaHastaArriba,
  barraEstado,
  descargarEnApp,
  esApp,
  esDeOtraApp,
  pareceDescarga,
  plataformaApp,
  Teclado,
} from '@/lib/nawar/app'
import toast from 'react-hot-toast'
import { esDeComprar, esDelPanel, queHaceAtras } from '@/lib/nawar/tiendas'
import IntroApp from './IntroApp'
import CargandoApp from './CargandoApp'

/**
 * Lo que la escuela hace solo cuando se abre DENTRO de la app (14/12/2026;
 * `lib/nawar/app.ts`). Va una vez en el layout raíz. Fuera de la app no hace
 * nada y no pinta nada.
 *
 * - Quita la pantalla de carga nativa en cuanto la escuela ha pintado.
 * - Al tocar un aviso del móvil, va a su página.
 * - Un enlace a la escuela que abre la app («universal link») va a su página.
 * - Los enlaces y las descargas: ver `lib/nawar/app.ts`.
 * - (24/12/2026) El botón atrás de Android y nada que lleve a comprar: ver
 *   `lib/nawar/tiendas.ts`.
 * - (18/12/2026) La entrada animada (IntroApp), la escuela hasta el borde de
 *   arriba del iPhone
 *   (`app-borde`, solo la app 2.0) y las pestañas de abajo sin el teclado.
 */
export default function PuenteApp() {
  const router = useRouter()
  const [enApp, setEnApp] = useState(false)
  // La entrada animada: una vez por arranque de la app (al recargar, no).
  const [intro, setIntro] = useState(false)

  useEffect(() => {
    if (!esApp()) return
    setEnApp(true)
    const html = document.documentElement
    html.classList.add('en-app', `app-${plataformaApp()}`)
    const conBorde = appConBorde()
    if (conBorde) {
      html.classList.add('app-borde')
      escuelaHastaArriba()
    }
    ponerViewport(conBorde)
    if (plataformaApp() === 'ios') sinPantallaCompletaDeElemento()
    // En el iPhone, el teclado sin la barra de «‹ › OK» de encima: eso es de
    // web (18/12/2026). En Android no existe.
    if (plataformaApp() === 'ios') Teclado.setAccessoryBarVisible({ isVisible: false }).catch(() => {})
    let conIntro = false
    try {
      conIntro = sessionStorage.getItem('nawar.app.intro') !== 'si'
      sessionStorage.setItem('nawar.app.intro', 'si')
    } catch {
      /* sin sessionStorage: sin entrada */
    }
    if (conIntro) setIntro(true)
    else SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => {})
    barraEstado(false)
    if (plataformaApp() === 'android') StatusBar.setBackgroundColor({ color: '#1D0084' }).catch(() => {})

    // Con el teclado abierto se esconden las pestañas de abajo (subirían
    // pegadas al teclado y quitarían sitio a lo que se escribe).
    const escribe = (el: Element | null) => {
      if (!el) return false
      if ((el as HTMLElement).isContentEditable) return true
      if (el.tagName === 'TEXTAREA') return true
      if (el.tagName !== 'INPUT') return false
      const t = ((el as HTMLInputElement).type || 'text').toLowerCase()
      return !['checkbox', 'radio', 'button', 'submit', 'range', 'file', 'color', 'reset', 'image'].includes(t)
    }
    // Lo que tapa el teclado (19/12/2026, «en el chat el teclado tapa la caja
    // de escribir»): la parte de la página que queda por debajo de lo que se
    // ve. Va a `--teclado` y, con el teclado abierto, sustituye al hueco de
    // abajo (`--abajo-total`): la caja de escribir del chat y de Mensajes sube
    // justo encima del teclado. Si el marco ya encoge la página (el teclado
    // nativo de Capacitor), sale 0 y no se resta dos veces.
    // En el iPhone (19/12/2026, «sigo sin poder escribir»): el plugin del
    // teclado quita a WKWebView su manera de apartarse del teclado y su modo
    // «native» encoge el marco a destiempo (o nada, dentro del marco SwiftUI):
    // el teclado tapaba la caja de escribir y `visualViewport` no se enteraba.
    // Ahora el marco NO cambia (`setResizeMode none`) y la escuela se aparta
    // sola con lo que mide el teclado, que avisa el propio plugin
    // (`keyboardWillShow` trae su alto). Luego, si lo que se escribe queda
    // debajo, se sube (`asomar`).
    const ios = plataformaApp() === 'ios'
    let alto = 0
    const asomar = () => {
      const el = document.activeElement as HTMLElement | null
      if (!el || !alto || !escribe(el)) return
      const limite = window.innerHeight - alto - 12
      const arriba = 120
      const falta = (r: DOMRect) => Math.min(r.bottom - limite, r.top - arriba)
      // Lo que se sube no es solo la caja: también su botón de enviar, que va
      // debajo (19/12/2026: «al responder a un post, el teclado tapa el botón»).
      // Se sube el formulario entero (o lo marcado `data-asomar`) si cabe.
      const conBoton = el.closest('[data-asomar], form') as HTMLElement | null
      const objetivo =
        conBoton && conBoton.getBoundingClientRect().height < (window.innerHeight - alto) * 0.6 ? conBoton : el
      const medir = () => objetivo.getBoundingClientRect()
      let r = medir()
      if (r.bottom <= limite) return
      let p = el.parentElement
      while (p && p !== document.body && falta(r) > 0) {
        const oy = getComputedStyle(p).overflowY
        if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) {
          p.scrollTop += falta(r)
          r = medir()
        }
        p = p.parentElement
      }
      if (falta(r) > 0) window.scrollBy(0, falta(r))
    }
    // Las listas que estaban abajo del todo (un chat) se quedan abajo del
    // todo al encoger: si no, el último mensaje se esconde detrás de la caja.
    const pegadasAbajo = () =>
      Array.from(document.querySelectorAll<HTMLElement>('.overflow-y-auto, .overflow-auto, .overflow-y-scroll')).filter(
        (el) => el.scrollHeight > el.clientHeight + 4 && el.scrollHeight - el.scrollTop - el.clientHeight < 48,
      )
    const tecladoSale = (e: Event) => {
      const abajo = pegadasAbajo()
      requestAnimationFrame(() => requestAnimationFrame(() => abajo.forEach((el) => (el.scrollTop = el.scrollHeight))))
      alto = Math.max(0, Math.round(Number((e as any).keyboardHeight) || 0))
      if (alto > 0) html.classList.add('teclado-abierto')
      html.style.setProperty('--teclado', `${alto}px`)
      ;[40, 260, 520].forEach((ms) => window.setTimeout(asomar, ms))
    }
    const tecladoSeVa = () => {
      alto = 0
      html.style.setProperty('--teclado', '0px')
      html.classList.remove('teclado-abierto')
    }
    if (ios) {
      Teclado.setResizeMode({ mode: 'none' }).catch(() => {})
      window.addEventListener('keyboardWillShow', tecladoSale)
      window.addEventListener('keyboardDidShow', tecladoSale)
      window.addEventListener('keyboardWillHide', tecladoSeVa)
    }
    const medirTeclado = () => {
      if (ios) return
      const vv = window.visualViewport
      if (!vv) return
      const abierto = html.classList.contains('teclado-abierto')
      const tapa = abierto ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0
      html.style.setProperty('--teclado', `${tapa}px`)
      // En una página que no se desplaza (el chat), iOS corre la vista hacia
      // arriba para enseñar la caja y la cabecera se va fuera: se devuelve.
      const doc = document.scrollingElement
      if (abierto && vv.offsetTop > 0 && doc && doc.scrollHeight <= window.innerHeight + 2) window.scrollTo(0, 0)
    }
    const remedir = () => {
      medirTeclado()
      // El teclado sube en unos 300 ms: se vuelve a medir al terminar.
      ;[120, 320, 600].forEach((ms) => window.setTimeout(medirTeclado, ms))
    }
    const alEnfocar = (e: FocusEvent) => {
      if (escribe(e.target as Element)) {
        html.classList.add('teclado-abierto')
        remedir()
      }
    }
    const alDesenfocar = () => {
      window.setTimeout(() => {
        if (!escribe(document.activeElement) && !(ios && alto > 0)) {
          html.classList.remove('teclado-abierto')
          medirTeclado()
        }
      }, 80)
    }
    document.addEventListener('focusin', alEnfocar)
    document.addEventListener('focusout', alDesenfocar)
    window.visualViewport?.addEventListener('resize', medirTeclado)
    window.visualViewport?.addEventListener('scroll', medirTeclado)

    // La web que vende y los pagos no se abren desde la app (Apple y Google),
    // salvo en el Panel, que es para trabajar.
    const deComprar = (url: string) => {
      if (!esDeComprar(url) || esDelPanel(window.location.pathname)) return false
      toast('Este enlace no se puede abrir desde la app.')
      return true
    }
    capturarBlobs()
    const origen = window.location.origin
    const ir = (destino: string) => {
      if (!destino) return
      try {
        const u = new URL(destino, origen)
        // Lo de pagar, nunca dentro de la app (Apple y Google).
        const pagar = /^\/(api\/v1\/payments|auth\/matricula|auth\/primera-semana|store)/.test(u.pathname)
        if (u.origin === origen && !pagar) router.push(u.pathname + u.search + u.hash)
        else if (!deComprar(u.href)) abrirFuera(u.href)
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
    if (plataformaApp() === 'android')
      escuchas.push(
        escuchar(() =>
          AppNativa.addListener('backButton', (e) => {
            const ventana = ventanaAbierta()
            const que = queHaceAtras({ hayVentana: !!ventana, ruta: window.location.pathname, puedeVolver: !!e?.canGoBack })
            if (que === 'cerrar') cerrarVentana(ventana as HTMLElement)
            else if (que === 'salir') AppNativa.minimizeApp().catch(() => {})
            else if (que === 'volver') window.history.back()
            else router.push('/')
          }),
        ),
      )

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
        if (!deComprar(u.href)) abrirFuera(u.href)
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
        } else if (deComprar(u.href)) return null
        else if (esDeOtraApp(u.href) || u.origin !== origen) abrirFuera(u.href)
        else router.push(u.pathname + u.search + u.hash)
      } catch {
        return abrirOriginal.call(window, url as any, objetivo, ...resto)
      }
      return null
    } as typeof window.open

    return () => {
      window.removeEventListener('keyboardWillShow', tecladoSale)
      window.removeEventListener('keyboardDidShow', tecladoSale)
      window.removeEventListener('keyboardWillHide', tecladoSeVa)
      window.visualViewport?.removeEventListener('resize', medirTeclado)
      window.visualViewport?.removeEventListener('scroll', medirTeclado)
      document.removeEventListener('focusin', alEnfocar)
      document.removeEventListener('focusout', alDesenfocar)
      document.removeEventListener('click', alTocar, true)
      window.open = abrirOriginal
      HTMLAnchorElement.prototype.click = clicOriginal
      escuchas.forEach((p) => p.then((x) => x?.remove()).catch(() => {}))
    }
  }, [router])

  if (!enApp) return null
  return (
    <>
      {intro ? <IntroApp alTerminar={() => setIntro(false)} /> : null}
      <CargandoApp />
    </>
  )
}

/** La ventana, hoja o menú que está encima de todo, si hay alguno abierto. */
function ventanaAbierta(): HTMLElement | null {
  const todas = Array.from(
    document.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"], [role="menu"], .ventana-app, .confirmar-app'),
  ).filter((el) => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'
  })
  return todas.pop() || null
}

/** La cierra como lo haría la persona: con su botón de cerrar o con Esc. */
function cerrarVentana(el: HTMLElement) {
  const boton =
    el.querySelector<HTMLElement>('button[aria-label^="Cerrar"], button[aria-label="Close"], [data-cerrar]') ||
    Array.from(el.querySelectorAll<HTMLElement>('button')).find((b) => /^(cancelar|cerrar|ahora no|no)$/i.test((b.textContent || '').trim()))
  if (boton) boton.click()
  else (document.activeElement && el.contains(document.activeElement) ? document.activeElement : el).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
}

/**
 * `viewport-fit=cover`: sin esto el iPhone no da la zona segura
 * (env(safe-area-inset-*) vale 0). Solo dentro de la app 2.0: en la web
 * normal, la página se metería debajo de la muesca al girar el móvil.
 */
/**
 * La etiqueta viewport de la app: `maximum-scale=1` para que el iPhone no
 * acerque la página al tocar un campo de texto (en una app nativa no pasa) y,
 * con la app 2.0, `viewport-fit=cover` para llegar hasta el borde. Si Next
 * vuelve a escribir la etiqueta al cambiar de página, se vuelve a poner.
 */
/**
 * La app del iPhone se cerraba al poner un vídeo a pantalla completa
 * (19/12/2026, informe de TestFlight de la versión 15): la pantalla completa
 * «de elemento» de WebKit saca la página a otra ventana y, con la app hecha en
 * SwiftUI, UIKit lanza una excepción y la app muere (WKFullScreenWindowController
 * → _associatedViewControllerForwardsAppearanceCallbacks). Desde la versión
 * siguiente la app la apaga en nativo (NawarViewController); esto vale ya para
 * las versiones instaladas:
 * - `requestFullscreen` de cualquier elemento pasa a la pantalla completa del
 *   propio vídeo (`webkitEnterFullscreen`, el reproductor del iPhone, que no
 *   pasa por ahí). Sin vídeo dentro, no hace nada.
 * - Los marcos de vídeo de fuera (Bunny, YouTube, Vimeo) nacen sin el permiso
 *   de pantalla completa: su botón ya no la pide de esa forma.
 */
function sinPantallaCompletaDeElemento() {
  const proto = Element.prototype as any
  if (proto.__nawarSinPantallaCompleta) return
  proto.__nawarSinPantallaCompleta = true
  const poner = proto.setAttribute
  proto.setAttribute = function (nombre: string, valor: string) {
    if (this instanceof HTMLIFrameElement) {
      const k = String(nombre).toLowerCase()
      if (k === 'allowfullscreen') return
      if (k === 'allow') {
        valor = String(valor)
          .split(';')
          .filter((p) => p.trim().split(/\s+/)[0].toLowerCase() !== 'fullscreen')
          .join(';')
      }
    }
    return poner.call(this, nombre, valor)
  }
  const pedir = function (this: Element) {
    const v = (this instanceof HTMLVideoElement ? this : this.querySelector('video')) as any
    try {
      if (v?.webkitEnterFullscreen) {
        v.webkitEnterFullscreen()
        return Promise.resolve()
      }
    } catch {}
    return Promise.reject(new Error('Sin pantalla completa en la app'))
  }
  proto.requestFullscreen = pedir
  proto.webkitRequestFullscreen = pedir
  proto.webkitRequestFullScreen = pedir
}

function ponerViewport(conBorde: boolean) {
  const poner = () => {
    const meta = document.querySelector('meta[name="viewport"]')
    if (!meta) return
    const c = meta.getAttribute('content') || 'width=device-width, initial-scale=1'
    let n = c
    if (!/maximum-scale/.test(n)) n = `${n}, maximum-scale=1`
    if (conBorde && !/viewport-fit\s*=\s*cover/.test(n)) n = `${n}, viewport-fit=cover`
    if (n !== c) meta.setAttribute('content', n)
  }
  poner()
  new MutationObserver(poner).observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ['content'] })
}
