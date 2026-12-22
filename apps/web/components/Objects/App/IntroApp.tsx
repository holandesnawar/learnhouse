'use client'
import { useEffect, useRef, useState } from 'react'
import { SplashScreen, splashMarino, vibrar } from '@/lib/nawar/app'
import { girar, montar3d, VUELTA } from '@/lib/nawar/carga3d'

/**
 * La entrada de la app (sexta versión, 22/12/2026): la «N» del logo nuevo en
 * 3D que da una vuelta mientras el pétalo salta («me encantó», el usuario, que
 * pasó el efecto). Al estar lista la escuela, se acerca y se desvanece; si
 * tarda más, sigue girando (tope: 8 s).
 *
 * Empieza JUSTO en la pantalla de carga nativa: azul noche (#160E70) con la N
 * plana en el centro (apps/movil/recursos/generar.cjs: si allí cambia el color
 * o el tamaño de la N, cambiarlo aquí). Encima aparece la de 3D y empieza a
 * girar. Las apps de antes de la 2.2 traen la foto en azul claro y sin la N
 * (`splashMarino`): en ellas el azul claro se desvanece.
 *
 * El 3D va en un hilo aparte (lib/nawar/carga3d.worker.ts): en el principal,
 * que es el que monta la escuela, daría tirones. Un móvil sin eso lo dibuja
 * en el principal, y uno que no puede con el 3D (o tarda más de 1,5 s en
 * prepararlo) hace girar la N plana, que lo mueve la tarjeta gráfica sola.
 *
 * Una vez por arranque de la app (sessionStorage, en PuenteApp).
 */
const LADO = 2732 // el lienzo de la foto nativa, escalado para cubrir la pantalla
const N_NATIVA = 320 // el ancho de la N en ese lienzo
const N_EN_3D = 0.53 // lo que ocupa la N, de frente, en el cuadro del 3D
const MINIMO = VUELTA * 1000 // una vuelta entera
const TOPE = 8000
const SALIDA = 500

export default function IntroApp({ alTerminar }: { alTerminar: () => void }) {
  const [n, setN] = useState(() => (typeof window === 'undefined' ? 99 : anchoDeLaN()))
  const [fase, setFase] = useState<'quieta' | 'entra' | 'sale'>('quieta')
  const [modo, setModo] = useState<'' | '3d' | 'plana'>('')
  const [marino] = useState(() => (typeof navigator === 'undefined' ? true : splashMarino(navigator.userAgent)))
  const caja = useRef<HTMLDivElement>(null)
  const cuadro = useRef<HTMLDivElement>(null)
  const terminado = useRef(false)

  useEffect(() => {
    const medir = () => setN(anchoDeLaN())
    medir()
    window.addEventListener('resize', medir)
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const relojes: number[] = []
    const limpiar: (() => void)[] = []
    let raf = 0
    let vivo = true
    let empezo = 0
    let elegido = false

    const salir = () => {
      if (!vivo) return
      cancelAnimationFrame(raf)
      setFase('sale')
      relojes.push(
        window.setTimeout(() => {
          if (terminado.current) return
          terminado.current = true
          alTerminar()
        }, reducido ? 300 : SALIDA)
      )
    }

    // Se va cuando ha dado su vuelta y la escuela está de verdad: cargada, sin
    // nada con `data-cargando` y seis fotogramas seguidos sin tirones.
    const vigilar = () => {
      let seguidos = 0
      let antes = performance.now()
      const paso = (ahora: number) => {
        if (!vivo) return
        seguidos = ahora - antes < 40 ? seguidos + 1 : 0
        antes = ahora
        const pasado = Date.now() - empezo
        const lista = document.readyState === 'complete' && !document.querySelector('[data-cargando]') && seguidos >= 6
        if ((pasado >= (reducido ? 300 : MINIMO) && lista) || pasado >= TOPE) return salir()
        raf = requestAnimationFrame(paso)
      }
      raf = requestAnimationFrame(paso)
    }

    const empezar = (como: '3d' | 'plana') => {
      if (elegido || !vivo) return false
      elegido = true
      empezo = Date.now()
      setModo(como)
      if (!reducido) relojes.push(window.setTimeout(() => vibrar(), MINIMO - 150)) // el pétalo aterriza
      relojes.push(window.setTimeout(vigilar, reducido ? 0 : MINIMO - 500))
      return true
    }

    const preparar3d = () => {
      const sitio = cuadro.current
      if (!sitio || reducido) return empezar('plana')
      const lado = Math.min(560, Math.round(sitio.offsetWidth * Math.max(2, Math.min(window.devicePixelRatio || 1, 2.5))))
      // El lienzo se crea aquí y no en el JSX: solo se puede ceder una vez a otro hilo.
      const nuevo = () => {
        const c = document.createElement('canvas')
        c.className = 'intro-3d'
        sitio.appendChild(c)
        limpiar.push(() => c.remove())
        return c
      }
      const aqui = () => {
        if (elegido || !vivo) return
        const c = nuevo()
        let dibujo = null
        try {
          dibujo = montar3d(c, lado, true)
        } catch {}
        if (!dibujo) {
          c.remove()
          return empezar('plana')
        }
        dibujo.pintar(0)
        limpiar.push(dibujo.soltar)
        if (empezar('3d')) limpiar.push(girar(dibujo, lado))
      }
      const c = nuevo()
      if (typeof Worker === 'undefined' || !('transferControlToOffscreen' in c)) {
        c.remove()
        return aqui()
      }
      try {
        const hilo = new Worker(new URL('../../../lib/nawar/carga3d.worker.ts', import.meta.url), { type: 'module' })
        limpiar.push(() => hilo.terminate())
        hilo.onmessage = (e) => {
          if (e.data === 'lista' && empezar('3d')) hilo.postMessage({ tipo: 'girar' })
          else if (e.data === 'no') {
            c.remove()
            aqui()
          }
        }
        hilo.onerror = () => empezar('plana')
        const suelto = c.transferControlToOffscreen()
        hilo.postMessage({ tipo: 'montar', lienzo: suelto, lado }, [suelto])
      } catch {
        c.remove()
        empezar('plana')
      }
    }

    // Quita la foto nativa en cuanto la N plana está pintada en su sitio.
    let arrancado = false
    const arrancar = () => {
      if (arrancado || !vivo) return
      arrancado = true
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!vivo) return
          SplashScreen.hide({ fadeOutDuration: 0 }).catch(() => {})
          setFase('entra')
        })
      )
      preparar3d()
      relojes.push(window.setTimeout(() => empezar('plana'), 1500))
    }
    const img = caja.current?.querySelector('img')
    if (img && typeof img.decode === 'function') img.decode().then(arrancar, arrancar)
    else arrancar()
    relojes.push(window.setTimeout(arrancar, 3000))

    return () => {
      vivo = false
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', medir)
      relojes.forEach((r) => window.clearTimeout(r))
      limpiar.forEach((f) => f())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div aria-hidden ref={caja} className={`intro-app intro-${fase} ${modo ? `intro-modo-${modo}` : ''} ${marino ? '' : 'intro-de-claro'}`}>
      <style>{CSS}</style>
      <div className="intro-luz" />
      {marino ? null : <div className="intro-claro" />}
      <div ref={cuadro} className="intro-cuadro" style={{ width: n / N_EN_3D, height: n / N_EN_3D }}>
        {/* El dibujo ocupa 216,5 de los 232,24 de ancho del encuadre. */}
        <img className="intro-plana" src="/nawar-n.svg" alt="" style={{ width: (n * 232.24) / 216.5 }} />
      </div>
    </div>
  )
}

function anchoDeLaN(): number {
  return (Math.max(window.innerWidth, window.innerHeight) / LADO) * N_NATIVA
}

const CSS = `
.intro-app { position: fixed; inset: 0; z-index: 2147483000; overflow: hidden; background: #160E70; pointer-events: none; will-change: opacity; }
.intro-luz { position: absolute; inset: 0; opacity: 0; transition: opacity 900ms ease-out; background: radial-gradient(circle at 50% 50%, rgba(36,116,229,.5) 0, rgba(36,116,229,.16) 190px, rgba(36,116,229,0) 340px); }
.intro-modo-3d .intro-luz, .intro-modo-plana .intro-luz { opacity: 1; }
.intro-claro { position: absolute; inset: 0; transition: opacity 420ms ease-out; background: radial-gradient(120% 80% at 50% 45%, #2fd0ff 0%, #1c9cf2 38%, #1663d6 100%); }
.intro-entra .intro-claro, .intro-sale .intro-claro { opacity: 0; }
.intro-cuadro { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); will-change: transform; }
.intro-plana { position: absolute; left: 50%; top: 50%; max-width: none; height: auto; transform: translate(-50%, -50%); transition: opacity 180ms ease-out; }
.intro-de-claro.intro-quieta .intro-plana { opacity: 0; }
.intro-3d { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; transition: opacity 180ms ease-out; }
.intro-modo-3d .intro-3d { opacity: 1; }
.intro-modo-3d .intro-plana { opacity: 0; transition-delay: 90ms; }
.intro-modo-plana .intro-plana { animation: intro-gira ${VUELTA}s ease-in-out infinite; }
.intro-sale { animation: intro-fuera ${SALIDA}ms ease forwards; }
.intro-sale .intro-cuadro { transform: translate(-50%, -50%) scale(1.35); transition: transform ${SALIDA}ms cubic-bezier(.5,0,.8,.4); }
@keyframes intro-gira {
  from { transform: translate(-50%, -50%) perspective(600px) rotateY(0); }
  to { transform: translate(-50%, -50%) perspective(600px) rotateY(360deg); }
}
@keyframes intro-fuera { from { opacity: 1; } to { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .intro-modo-plana .intro-plana { animation: none; }
  .intro-sale .intro-cuadro { transform: translate(-50%, -50%); }
}
`
