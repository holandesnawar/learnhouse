'use client'
import { useEffect, useRef, useState } from 'react'
import { SplashScreen, vibrar } from '@/lib/nawar/app'

/**
 * La entrada de la app (18/12/2026, segunda versión: la animación que pasó el
 * usuario, con el logo en vectores).
 *
 * La pantalla de carga nativa (apps/movil/recursos/generar.cjs) es una foto
 * quieta: Apple no deja animarla. En cuanto la escuela ha cargado, esto pinta
 * ENCIMA exactamente lo mismo (azul claro con luz en el centro y el logo, en
 * el mismo sitio y al mismo tamaño), quita la foto nativa sin que se note y lo
 * anima EN BUCLE mientras la escuela termina de cargar: las letras saltan una
 * detrás de otra, un brillo cruza el logo y el logo respira. Cuando la página
 * está lista (y como poco una vuelta entera), el logo se acerca y se
 * desvanece. Tope: 7 segundos.
 *
 * El dibujo va en un lienzo de 2732 × 2732, como la foto, escalado para
 * cubrir la pantalla (como hace iOS con la foto). Si se cambia el dibujo en
 * generar.cjs, cambiarlo también aquí. El logo es /nawar-logo.svg (cada letra
 * en su grupo `nw-letter`, la bandera en `nw-swoosh`, el brillo `nw-shine`).
 *
 * Una vez por arranque de la app (sessionStorage): al recargar no sale.
 */
const LADO = 2732
const VUELTA = 1800
const TOPE = 7000
const SALIDA = 600

export default function IntroApp({ alTerminar }: { alTerminar: () => void }) {
  const [escala, setEscala] = useState(() => (typeof window === 'undefined' ? 0.3 : Math.max(window.innerWidth, window.innerHeight) / LADO))
  const [fase, setFase] = useState<'quieta' | 'vida' | 'sale'>('quieta')
  const [svg, setSvg] = useState<string | null>(null)
  const terminado = useRef(false)

  useEffect(() => {
    const medir = () => setEscala(Math.max(window.innerWidth, window.innerHeight) / LADO)
    medir()
    window.addEventListener('resize', medir)
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const relojes: number[] = []
    let empezo = 0
    let arrancado = false

    const acabar = () => {
      if (terminado.current) return
      terminado.current = true
      alTerminar()
    }
    const salir = () => {
      if (terminado.current) return
      setFase('sale')
      relojes.push(window.setTimeout(acabar, reducido ? 300 : SALIDA))
    }
    // Se va cuando la página ha cargado y el logo ha dado, como poco, una vuelta.
    const cuandoEsteLista = () => {
      const minimo = reducido ? 300 : VUELTA
      const listo = () => {
        const falta = Math.max(0, empezo + minimo - Date.now())
        relojes.push(window.setTimeout(salir, falta))
      }
      if (document.readyState === 'complete') listo()
      else window.addEventListener('load', listo, { once: true })
      relojes.push(window.setTimeout(salir, TOPE))
    }
    // Primero se pinta igual que la foto nativa; luego se quita la foto (sin
    // fundido: debajo está lo mismo) y empieza el bucle.
    const arrancar = () => {
      if (arrancado) return
      arrancado = true
      SplashScreen.hide({ fadeOutDuration: 0 }).catch(() => {})
      empezo = Date.now()
      relojes.push(window.setTimeout(() => setFase('vida'), 60))
      relojes.push(window.setTimeout(() => vibrar(), 500))
      cuandoEsteLista()
    }

    // El logo en vectores, metido en la página para poder mover cada letra.
    let vivo = true
    const tope = window.setTimeout(() => requestAnimationFrame(arrancar), 900)
    relojes.push(tope)
    fetch('/nawar-logo.svg')
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((t) => {
        if (!vivo || !t.includes('<svg')) return
        setSvg(t)
        window.clearTimeout(tope)
        requestAnimationFrame(() => requestAnimationFrame(arrancar))
      })
      .catch(() => {
        /* sin el archivo: arranca con el tope, con el logo como imagen */
      })
    return () => {
      vivo = false
      window.removeEventListener('resize', medir)
      relojes.forEach((r) => window.clearTimeout(r))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div aria-hidden className={`intro-app intro-${fase}`}>
      <style>{CSS}</style>
      <div className="intro-lienzo" style={{ transform: `translate(-50%, -50%) scale(${escala})` }}>
        <div className="intro-fondo" />
        <div className="intro-escena">
          {svg ? (
            <div className="intro-logo" dangerouslySetInnerHTML={{ __html: svg }} />
          ) : (
            <img className="intro-logo" src="/nawar-logo.svg" alt="" />
          )}
        </div>
      </div>
    </div>
  )
}

// Las mismas capas que la foto (generar.cjs): el degradado y el logo de
// 1000 px en el centro del lienzo.
const CSS = `
.intro-app { position: fixed; inset: 0; z-index: 2147483000; overflow: hidden; background: #1c9cf2; pointer-events: none; }
.intro-lienzo { position: absolute; left: 50%; top: 50%; width: ${LADO}px; height: ${LADO}px; transform-origin: 50% 50%; }
.intro-fondo { position: absolute; inset: 0; background: radial-gradient(120% 80% at 50% 45%, #2fd0ff 0%, #1c9cf2 38%, #1663d6 100%); }
.intro-escena { position: absolute; left: 50%; top: 50%; width: 1000px; transform: translate(-50%, -50%); }
.intro-logo { display: block; width: 100%; }
.intro-logo svg { display: block; width: 100%; height: auto; overflow: visible; }
.intro-logo .nw-letter { transform-box: fill-box; transform-origin: 50% 100%; }

.intro-vida .intro-escena { animation: intro-respira ${VUELTA}ms ease-in-out infinite; }
.intro-vida .nw-letter { animation: intro-salto ${VUELTA}ms cubic-bezier(.34,1.56,.64,1) calc(var(--i) * 90ms) infinite; }
.intro-vida .nw-shine { opacity: 1; animation: intro-brillo ${VUELTA}ms cubic-bezier(.45,0,.2,1) 200ms infinite; transform: translateX(-900px) skewX(-20deg); }

.intro-sale { animation: intro-fuera ${SALIDA}ms cubic-bezier(.7,0,.84,0) forwards; }
.intro-sale .intro-escena { animation: intro-acerca ${SALIDA}ms cubic-bezier(.7,0,.84,0) forwards; }

@keyframes intro-respira { 0%, 100% { transform: translate(-50%, -50%) scale(1); } 50% { transform: translate(-50%, -50%) scale(1.035); } }
@keyframes intro-salto { 0%, 34%, 100% { transform: none; } 14% { transform: translateY(-9%) scale(1.04); } 24% { transform: translateY(1.5%) scale(0.99); } }
@keyframes intro-brillo { 0% { transform: translateX(-900px) skewX(-20deg); } 60%, 100% { transform: translateX(3700px) skewX(-20deg); } }
@keyframes intro-acerca { to { transform: translate(-50%, -50%) scale(1.14); } }
@keyframes intro-fuera { to { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .intro-vida .intro-escena, .intro-vida .nw-letter, .intro-vida .nw-shine, .intro-sale .intro-escena { animation: none; }
  .intro-vida .nw-shine { opacity: 0; }
  .intro-sale { animation: intro-fuera 300ms ease forwards; }
}
`
