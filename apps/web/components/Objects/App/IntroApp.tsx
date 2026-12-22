'use client'
import { useEffect, useRef, useState } from 'react'
import { SplashScreen, splashMarino, vibrar } from '@/lib/nawar/app'

/**
 * La entrada de la app (quinta versión, 22/12/2026: el logo nuevo).
 *
 * La pantalla de carga nativa es azul noche (#160E70) con la «N» en el centro.
 * Esta la pinta encima exactamente igual, quita la nativa sin que se note y
 * sigue: la N se coloca a su izquierda, las letras de «nawar» suben una detrás
 * de otra, aparece «holandés», un brillo cruza el logo y el logo respira. Al
 * estar lista la escuela, se acerca y se desvanece. Si la escuela tarda más,
 * sigue respirando con el brillo hasta que esté (tope: 7 s).
 *
 * Para que vaya fluida (la segunda versión daba tirones): cada pieza es su
 * propia imagen (`/nawar-entrada-*.svg`, sueltas en /public a propósito: una
 * carpeta pasaría por el middleware; todas con el mismo encuadre) y solo se
 * mueven con `transform` y `opacity`, que lo hace la tarjeta gráfica aunque
 * la escuela esté ocupada. Todas se descodifican ANTES de quitar la nativa.
 *
 * El dibujo va en un lienzo de 2732 × 2732 escalado para cubrir, como la foto
 * de iOS (apps/movil/recursos/generar.cjs): si cambia el color, el tamaño de la
 * N (`N_NATIVA`) o el sitio allí, aquí también. Las apps de antes de la 2.2
 * traen la foto en azul claro y sin la N (`splashMarino`): en ellas el azul
 * claro se desvanece y la N entra.
 *
 * Una vez por arranque de la app (sessionStorage, en PuenteApp).
 */
const LADO = 2732
const ENTERA = 2700 // lo que dura la animación antes de irse
const TOPE = 7000
const SALIDA = 600
// El ancho del logo entero y el de la N de la foto nativa, en el lienzo.
const LOGO = 780
const N_NATIVA = 320
// Dónde está la N dentro del logo (encuadre de 830,09 × 220).
const N_CENTRO = (114.2 / 830.09) * 100
const N_ALTO = (109.5 / 220) * 100
const N_ESCALA = N_NATIVA / ((216.5 / 830.09) * LOGO)
// El centro de abajo de cada letra de «nawar», en % del logo (salta desde su base).
const LETRAS = [38.3, 51.9, 68.3, 83.9, 96.0]
const BASE = 98.2

export default function IntroApp({ alTerminar }: { alTerminar: () => void }) {
  const [escala, setEscala] = useState(() => (typeof window === 'undefined' ? 0.3 : Math.max(window.innerWidth, window.innerHeight) / LADO))
  const [fase, setFase] = useState<'quieta' | 'entra' | 'espera' | 'sale'>('quieta')
  const [marino] = useState(() => (typeof navigator === 'undefined' ? true : splashMarino(navigator.userAgent)))
  const caja = useRef<HTMLDivElement>(null)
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

    const lista = (seguidos: number) =>
      document.readyState === 'complete' && !document.querySelector('[data-cargando]') && seguidos >= 6

    // Pasada la animación entera: si la escuela está lista, se va; si no,
    // sigue respirando hasta que lo esté (y como mucho hasta el tope).
    const vigilar = () => {
      let seguidos = 0
      let antes = performance.now()
      let enEspera = false
      const paso = (ahora: number) => {
        if (!vivo || saliendo) return
        seguidos = ahora - antes < 40 ? seguidos + 1 : 0
        antes = ahora
        const pasado = Date.now() - empezo
        if (pasado >= (reducido ? 300 : ENTERA)) {
          if (lista(seguidos) || pasado >= TOPE) return salir()
          if (!enEspera) {
            enEspera = true
            setFase('espera')
          }
        }
        raf = requestAnimationFrame(paso)
      }
      raf = requestAnimationFrame(paso)
    }

    let arrancado = false
    const arrancar = () => {
      if (arrancado || !vivo) return
      arrancado = true
      // Dos fotogramas: así las capas ya están pintadas cuando se quita la foto.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!vivo) return
          SplashScreen.hide({ fadeOutDuration: 0 }).catch(() => {})
          empezo = Date.now()
          setFase('entra')
          relojes.push(window.setTimeout(() => vibrar(), 1150))
          // El vigilante empieza tarde: mientras entran las letras no hace falta.
          relojes.push(window.setTimeout(vigilar, reducido ? 0 : ENTERA - 500))
        })
      )
    }
    const imgs = Array.from(caja.current?.querySelectorAll('img') || [])
    Promise.all(imgs.map((i) => (typeof i.decode === 'function' ? i.decode().catch(() => {}) : Promise.resolve()))).then(arrancar, arrancar)
    // Hasta 4 s esperando a que lleguen las imágenes: mientras, se ve la foto
    // nativa (el mismo fondo). Antes, a los 1,5 s arrancaba sin ellas y salía
    // solo el fondo («a veces el logo no fluye»).
    relojes.push(window.setTimeout(arrancar, 4000))

    return () => {
      vivo = false
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', medir)
      relojes.forEach((r) => window.clearTimeout(r))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div aria-hidden ref={caja} className={`intro-app intro-${fase}${marino ? '' : ' intro-de-claro'}`}>
      <style>{CSS}</style>
      <div className="intro-lienzo" style={{ transform: `translate(-50%, -50%) scale(${escala})` }}>
        <div className="intro-luz" />
        {marino ? null : <div className="intro-claro" />}
        <div className="intro-escena">
          <div className="intro-respira">
            <img className="intro-capa intro-n" src="/nawar-entrada-n.svg" alt="" />
            <img className="intro-capa intro-holandes" src="/nawar-entrada-holandes.svg" alt="" />
            {LETRAS.map((x, i) => (
              <img
                key={i}
                className="intro-capa intro-letra"
                src={`/nawar-entrada-letra${i}.svg`}
                alt=""
                style={{ ['--i' as string]: i, transformOrigin: `${x}% ${BASE}%` }}
              />
            ))}
            <div className="intro-brillo">
              <div className="intro-barra" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// Todo lo que se mueve, con transform u opacity (la tarjeta gráfica).
const CSS = `
.intro-app { position: fixed; inset: 0; z-index: 2147483000; overflow: hidden; background: #160E70; pointer-events: none; will-change: opacity; }
.intro-lienzo { position: absolute; left: 50%; top: 50%; width: ${LADO}px; height: ${LADO}px; transform-origin: 50% 50%; }
.intro-luz { position: absolute; inset: 0; opacity: 0; will-change: opacity; background: radial-gradient(34% 26% at 50% 50%, rgba(36,116,229,.62) 0%, rgba(36,116,229,.2) 52%, rgba(36,116,229,0) 100%); }
.intro-claro { position: absolute; inset: 0; will-change: opacity; background: radial-gradient(120% 80% at 50% 45%, #2fd0ff 0%, #1c9cf2 38%, #1663d6 100%); }
.intro-escena { position: absolute; left: 50%; top: 50%; width: ${LOGO}px; aspect-ratio: 830.09 / 220; transform: translate(-50%, -50%); will-change: transform; }
.intro-respira { position: absolute; inset: 0; will-change: transform; }
.intro-capa { position: absolute; inset: 0; width: 100%; height: 100%; display: block; will-change: transform, opacity; }
.intro-n { transform-origin: ${N_CENTRO.toFixed(3)}% ${N_ALTO.toFixed(3)}%; transform: translateX(${(50 - N_CENTRO).toFixed(3)}%) scale(${N_ESCALA.toFixed(4)}); }
.intro-de-claro.intro-quieta .intro-n { opacity: 0; }
.intro-holandes, .intro-letra { opacity: 0; }
.intro-brillo { position: absolute; inset: 0; overflow: hidden; opacity: 0;
  -webkit-mask-image: url(/nawar-marca-oscuro.svg); mask-image: url(/nawar-marca-oscuro.svg);
  -webkit-mask-size: 100% 100%; mask-size: 100% 100%; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; }
.intro-barra { position: absolute; top: -20%; bottom: -20%; left: 0; width: 30%;
  background: linear-gradient(90deg, rgba(77,163,255,0) 0%, rgba(77,163,255,.75) 50%, rgba(77,163,255,0) 100%);
  transform: translateX(-120%) skewX(-18deg); will-change: transform; }

.intro-entra .intro-claro { animation: intro-se-va 420ms ease-out both; }
.intro-entra .intro-luz { animation: intro-aparece 1100ms ease-out 200ms both; }
.intro-entra .intro-n { animation: intro-n 900ms cubic-bezier(.3,1.25,.5,1) 260ms both; }
.intro-de-claro.intro-entra .intro-n { animation: intro-aparece 260ms ease-out both, intro-n 900ms cubic-bezier(.3,1.25,.5,1) 260ms both; }
.intro-entra .intro-letra { animation: intro-pop 650ms cubic-bezier(.34,1.56,.64,1) calc(620ms + var(--i) * 85ms) both; }
.intro-entra .intro-holandes { animation: intro-sube 520ms cubic-bezier(.22,1,.36,1) 1150ms both; }
.intro-entra .intro-brillo { opacity: 1; }
.intro-entra .intro-barra { animation: intro-brillo-una 950ms cubic-bezier(.45,0,.2,1) 1600ms both; }
.intro-entra .intro-respira { animation: intro-respira 1300ms ease-in-out 1400ms both; }

/* Si la escuela tarda: el logo quieto respira y el brillo vuelve a pasar. */
.intro-espera .intro-capa, .intro-sale .intro-capa { opacity: 1; transform: none; }
.intro-espera .intro-luz, .intro-sale .intro-luz { opacity: 1; }
.intro-espera .intro-claro, .intro-sale .intro-claro { opacity: 0; }
.intro-espera .intro-brillo { opacity: 1; }
.intro-espera .intro-barra { animation: intro-brillo 2400ms cubic-bezier(.45,0,.2,1) 300ms infinite; }
.intro-espera .intro-respira { animation: intro-respira 2400ms ease-in-out infinite; }

.intro-sale { animation: intro-fuera ${SALIDA}ms cubic-bezier(.7,0,.84,0) forwards; }
.intro-sale .intro-escena { animation: intro-acerca ${SALIDA}ms cubic-bezier(.7,0,.84,0) forwards; }

@keyframes intro-n { to { transform: none; } }
@keyframes intro-pop {
  0% { opacity: 0; transform: translateY(25%) scale(.5) rotate(-6deg); }
  45% { opacity: 1; }
  100% { opacity: 1; transform: none; }
}
@keyframes intro-sube { from { opacity: 0; transform: translateY(12%); } to { opacity: 1; transform: none; } }
@keyframes intro-respira { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.03); } }
@keyframes intro-brillo { 0% { transform: translateX(-120%) skewX(-18deg); } 42%, 100% { transform: translateX(450%) skewX(-18deg); } }
@keyframes intro-brillo-una { from { transform: translateX(-120%) skewX(-18deg); } to { transform: translateX(450%) skewX(-18deg); } }
@keyframes intro-aparece { from { opacity: 0; } to { opacity: 1; } }
@keyframes intro-se-va { from { opacity: 1; } to { opacity: 0; } }
@keyframes intro-acerca { from { transform: translate(-50%, -50%) scale(1); } to { transform: translate(-50%, -50%) scale(1.12); } }
@keyframes intro-fuera { 0% { opacity: 1; } 30% { opacity: 1; } 100% { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .intro-app * { animation: none !important; }
  .intro-capa { opacity: 1 !important; transform: none; }
  .intro-claro, .intro-brillo { opacity: 0 !important; }
  .intro-sale { animation: intro-fuera 300ms ease forwards; }
}
`
