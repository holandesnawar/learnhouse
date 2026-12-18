'use client'
import { useEffect, useRef, useState } from 'react'
import { SplashScreen, vibrar } from '@/lib/nawar/app'

/**
 * La entrada de la app (tercera versión, 18/12/2026: «se corta, no es fluido»).
 *
 * La pantalla de carga nativa (apps/movil/recursos/generar.cjs) es una foto
 * quieta. Esto pinta ENCIMA exactamente lo mismo (el degradado azul y el logo
 * de 1000 px en el centro de un lienzo de 2732 × 2732, escalado para cubrir
 * como hace iOS), quita la foto sin fundido y anima hasta que la escuela está
 * lista de verdad. Si se cambia el dibujo en generar.cjs, cambiarlo aquí.
 *
 * Lo que la hacía saltar antes, y cómo se evita ahora:
 * - El logo llegaba por fetch y se cambiaba de imagen a SVG en mitad de la
 *   animación. Ahora es UNA imagen, descodificada antes de quitar la foto
 *   nativa (`img.decode()`); hasta entonces se ve la foto, que es igual.
 * - Las letras saltaban moviendo el interior del SVG, que el iPhone dibuja en
 *   el hilo principal: mientras la escuela cargaba (lo que más pesa), se
 *   paraba a tirones. Ahora solo se mueven capas enteras con `transform` y
 *   `opacity` (las lleva la tarjeta gráfica): el logo respira y un brillo lo
 *   cruza, recortado a la forma del logo con una máscara.
 * - Se iba con el `load` de la página, cuando la escuela aún se estaba
 *   montando y pidiendo datos: el fundido salía a tirones y detrás quedaban
 *   huecos grises. Ahora espera a que no quede nada cargando
 *   (`[data-cargando]`: el circulito de carga y los bloques grises) y a que
 *   el navegador vaya suelto (unos fotogramas seguidos sin tirones). Tope: 7 s.
 * - Al salir, el respirar seguía en otra capa: el acercamiento no salta.
 *
 * Una vez por arranque de la app (sessionStorage, en PuenteApp).
 */
const LADO = 2732
const LOGO = '/nawar-logo.svg'
const MINIMO = 1400
const TOPE = 7000
const SALIDA = 560

export default function IntroApp({ alTerminar }: { alTerminar: () => void }) {
  const [escala, setEscala] = useState(() => (typeof window === 'undefined' ? 0.3 : Math.max(window.innerWidth, window.innerHeight) / LADO))
  const [fase, setFase] = useState<'quieta' | 'vida' | 'sale'>('quieta')
  const terminado = useRef(false)

  useEffect(() => {
    const medir = () => setEscala(Math.max(window.innerWidth, window.innerHeight) / LADO)
    medir()
    window.addEventListener('resize', medir)
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const relojes: number[] = []
    let raf = 0
    let vivo = true
    let empezo = 0
    let saliendo = false

    const salir = () => {
      if (saliendo || !vivo) return
      saliendo = true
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

    // Se va cuando: ha dado su vuelta mínima, la página ha cargado, no queda
    // nada con `data-cargando` y los últimos fotogramas han ido sueltos.
    const vigilar = () => {
      let seguidos = 0
      let antes = performance.now()
      const paso = (ahora: number) => {
        if (!vivo || saliendo) return
        const suelto = ahora - antes < 40
        antes = ahora
        seguidos = suelto ? seguidos + 1 : 0
        const listo =
          Date.now() - empezo >= (reducido ? 300 : MINIMO) &&
          document.readyState === 'complete' &&
          !document.querySelector('[data-cargando]') &&
          seguidos >= 6
        if (listo || Date.now() - empezo >= TOPE) return salir()
        raf = requestAnimationFrame(paso)
      }
      raf = requestAnimationFrame(paso)
    }

    let arrancado = false
    const arrancar = () => {
      if (arrancado || !vivo) return
      arrancado = true
      // Dos fotogramas: así la capa ya está pintada cuando se quita la foto.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!vivo) return
          SplashScreen.hide({ fadeOutDuration: 0 }).catch(() => {})
          empezo = Date.now()
          setFase('vida')
          relojes.push(window.setTimeout(() => vibrar(), 450))
          vigilar()
        })
      )
    }
    const img = new Image()
    img.src = LOGO
    const decodificada = typeof img.decode === 'function' ? img.decode() : Promise.resolve()
    decodificada.then(arrancar, arrancar)
    relojes.push(window.setTimeout(arrancar, 1500))

    return () => {
      vivo = false
      cancelAnimationFrame(raf)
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
          <div className="intro-respira">
            <img className="intro-logo" src={LOGO} alt="" decoding="sync" />
            <div className="intro-brillo">
              <div className="intro-barra" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Las mismas capas que la foto (generar.cjs): el degradado y el logo de
// 1000 px en el centro del lienzo. Todo lo que se mueve, con transform u
// opacity: va en la tarjeta gráfica y no se para cuando la escuela trabaja.
const CSS = `
.intro-app { position: fixed; inset: 0; z-index: 2147483000; overflow: hidden; background: #1c9cf2; pointer-events: none; will-change: opacity; }
.intro-lienzo { position: absolute; left: 50%; top: 50%; width: ${LADO}px; height: ${LADO}px; transform-origin: 50% 50%; }
.intro-fondo { position: absolute; inset: 0; background: radial-gradient(120% 80% at 50% 45%, #2fd0ff 0%, #1c9cf2 38%, #1663d6 100%); }
.intro-escena { position: absolute; left: 50%; top: 50%; width: 1000px; transform: translate(-50%, -50%); will-change: transform; }
.intro-respira { position: relative; will-change: transform; }
.intro-logo { display: block; width: 100%; height: auto; }
.intro-brillo { position: absolute; inset: 0; overflow: hidden; opacity: 0;
  -webkit-mask-image: url(${LOGO}); mask-image: url(${LOGO});
  -webkit-mask-size: 100% 100%; mask-size: 100% 100%; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; }
.intro-barra { position: absolute; top: -20%; bottom: -20%; left: 0; width: 34%;
  background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,.7) 50%, rgba(255,255,255,0) 100%);
  transform: translateX(-120%) skewX(-18deg); will-change: transform; }

.intro-vida .intro-respira { animation: intro-respira 2400ms ease-in-out infinite; }
.intro-vida .intro-brillo { opacity: 1; }
.intro-vida .intro-barra { animation: intro-brillo 2400ms cubic-bezier(.45,0,.2,1) 150ms infinite; }
.intro-sale .intro-brillo { opacity: 1; }
.intro-sale .intro-respira { animation: intro-respira 2400ms ease-in-out infinite; }

.intro-sale { animation: intro-fuera ${SALIDA}ms cubic-bezier(.4,0,.2,1) forwards; }
.intro-sale .intro-escena { animation: intro-acerca ${SALIDA}ms cubic-bezier(.5,0,.75,0) forwards; }

@keyframes intro-respira { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.04); } }
@keyframes intro-brillo { 0% { transform: translateX(-120%) skewX(-18deg); } 55%, 100% { transform: translateX(400%) skewX(-18deg); } }
@keyframes intro-acerca { from { transform: translate(-50%, -50%) scale(1); } to { transform: translate(-50%, -50%) scale(1.12); } }
@keyframes intro-fuera { 0% { opacity: 1; } 35% { opacity: 1; } 100% { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .intro-vida .intro-respira, .intro-sale .intro-respira, .intro-vida .intro-barra, .intro-sale .intro-escena { animation: none; }
  .intro-brillo { display: none; }
  .intro-sale { animation: intro-fuera 300ms ease forwards; }
}
`
