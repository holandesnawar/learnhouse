'use client'
import { useEffect, useRef, useState } from 'react'
import { SplashScreen, splashSinLogo, vibrar } from '@/lib/nawar/app'

/**
 * La entrada de la app (cuarta versión, 19/12/2026: «el vídeo no sale
 * entero… solo el efecto de deslizar una luz, no el de las letras
 * flotantes… más estable»).
 *
 * Es la animación que pasó el usuario, ENTERA y cada vez que se abre la app:
 * las letras de «Nawar» suben una detrás de otra, la bandera se dibuja de
 * izquierda a derecha, un brillo cruza el logo, el logo respira y, cuando la
 * escuela está lista, se acerca y se desvanece. Si la escuela tarda más, el
 * logo sigue respirando con el brillo hasta que esté (tope: 7 s).
 *
 * Por qué ahora va fluida (la segunda versión daba tirones y la tercera quitó
 * las letras por eso): antes cada letra se movía DENTRO de un SVG, y el
 * iPhone pinta eso en el hilo principal, el mismo que monta la escuela. Ahora
 * cada letra y la bandera son su propia imagen (`/nawar-intro-letraN.svg`,
 * `/nawar-intro-bandera.svg`, sueltas en /public a propósito: una carpeta pasaría
 * por el middleware; recortadas de `/nawar-logo.svg`, mismo encuadre) y
 * solo se mueven con `transform` y `opacity`: eso lo hace la tarjeta gráfica
 * aunque la escuela esté ocupada. La bandera no se recorta con clip-path (que
 * también es del hilo principal): una ventana que se mueve hacia la derecha
 * mientras la imagen de dentro se mueve lo mismo hacia la izquierda. Todas las
 * imágenes se descodifican ANTES de quitar la foto nativa.
 *
 * La foto nativa (apps/movil/recursos/generar.cjs): desde la app 2.1 es solo
 * el degradado (las letras entran luego); en la 2.0 trae el logo entero, así
 * que se pinta el logo entero encima y se desvanece mientras entran las
 * letras (`splashSinLogo`). El dibujo va en un lienzo de 2732 × 2732 escalado
 * para cubrir, como la foto de iOS: si se cambia en generar.cjs, aquí también.
 *
 * Una vez por arranque de la app (sessionStorage, en PuenteApp).
 */
const LADO = 2732
const ENTERA = 2900 // lo que dura la animación del usuario antes de irse
const TOPE = 7000
const SALIDA = 600
// El ancho del logo en el lienzo (19/12/2026: «algo grande»; antes 1000, el
// de la foto nativa). En la app 2.0 la foto trae el logo a 1000: ese se pinta
// aparte a su tamaño y se desvanece mientras entran las letras, más pequeñas.
const LOGO = 720
const LETRAS = [
  // centro de abajo de cada letra, en % del logo (para que salte desde su base)
  { x: 13.6, y: 82.1 },
  { x: 31.9, y: 82.0 },
  { x: 54.6, y: 82.2 },
  { x: 75.0, y: 82.2 },
  { x: 90.9, y: 81.8 },
]
// La bandera ocupa del 43,1 % al 90,8 % del ancho del logo.
const BANDERA_IZQ = 43.14
const BANDERA_ANCHO = 47.71

export default function IntroApp({ alTerminar }: { alTerminar: () => void }) {
  const [escala, setEscala] = useState(() => (typeof window === 'undefined' ? 0.3 : Math.max(window.innerWidth, window.innerHeight) / LADO))
  const [fase, setFase] = useState<'quieta' | 'entra' | 'espera' | 'sale'>('quieta')
  const [conLogo] = useState(() => (typeof navigator === 'undefined' ? false : !splashSinLogo(navigator.userAgent)))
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
    <div aria-hidden ref={caja} className={`intro-app intro-${fase}${conLogo ? ' intro-con-logo' : ''}`}>
      <style>{CSS}</style>
      <div className="intro-lienzo" style={{ transform: `translate(-50%, -50%) scale(${escala})` }}>
        <div className="intro-fondo" />
        {conLogo ? (
          <div className="intro-escena intro-escena-foto">
            <img className="intro-capa intro-entero" src="/nawar-logo.svg" alt="" />
          </div>
        ) : null}
        <div className="intro-escena">
          <div className="intro-respira">
            <div className="intro-ventana">
              <div className="intro-mueve">
                <img className="intro-bandera" src="/nawar-intro-bandera.svg" alt="" />
              </div>
            </div>
            {LETRAS.map((l, i) => (
              <img
                key={i}
                className="intro-capa intro-letra"
                src={`/nawar-intro-letra${i}.svg`}
                alt=""
                style={{ ['--i' as string]: i, transformOrigin: `${l.x}% ${l.y}%` }}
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
.intro-app { position: fixed; inset: 0; z-index: 2147483000; overflow: hidden; background: #1c9cf2; pointer-events: none; will-change: opacity; }
.intro-lienzo { position: absolute; left: 50%; top: 50%; width: ${LADO}px; height: ${LADO}px; transform-origin: 50% 50%; }
.intro-fondo { position: absolute; inset: 0; background: radial-gradient(120% 80% at 50% 45%, #2fd0ff 0%, #1c9cf2 38%, #1663d6 100%); }
.intro-escena { position: absolute; left: 50%; top: 50%; width: ${LOGO}px; aspect-ratio: 3060 / 1110; transform: translate(-50%, -50%); will-change: transform; }
.intro-escena-foto { width: 1000px; }
.intro-respira { position: absolute; inset: 0; will-change: transform; }
.intro-capa { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.intro-letra { opacity: 0; will-change: transform, opacity; }
.intro-ventana { position: absolute; top: 0; bottom: 0; left: ${BANDERA_IZQ}%; width: ${BANDERA_ANCHO}%; overflow: hidden; transform: translateX(-100%); will-change: transform; }
.intro-mueve { position: absolute; inset: 0; transform: translateX(100%); will-change: transform; }
.intro-bandera { position: absolute; top: 0; height: 100%; left: ${-((BANDERA_IZQ / BANDERA_ANCHO) * 100).toFixed(3)}%; width: ${((100 / BANDERA_ANCHO) * 100).toFixed(3)}%; max-width: none; display: block; }
.intro-brillo { position: absolute; inset: 0; overflow: hidden; opacity: 0;
  -webkit-mask-image: url(/nawar-logo.svg); mask-image: url(/nawar-logo.svg);
  -webkit-mask-size: 100% 100%; mask-size: 100% 100%; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; }
.intro-barra { position: absolute; top: -20%; bottom: -20%; left: 0; width: 34%;
  background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,.7) 50%, rgba(255,255,255,0) 100%);
  transform: translateX(-120%) skewX(-18deg); will-change: transform; }

/* La animación del usuario, entera. */
.intro-entra .intro-letra { animation: intro-pop 700ms cubic-bezier(.34,1.56,.64,1) calc(150ms + var(--i) * 90ms) both; }
.intro-entra .intro-ventana { animation: intro-ventana 700ms cubic-bezier(.22,1,.36,1) 750ms both; }
.intro-entra .intro-mueve { animation: intro-mueve 700ms cubic-bezier(.22,1,.36,1) 750ms both; }
.intro-entra .intro-brillo { opacity: 1; }
.intro-entra .intro-barra { animation: intro-brillo-una 1000ms cubic-bezier(.45,0,.2,1) 1450ms both; }
.intro-entra .intro-respira { animation: intro-respira 1600ms ease-in-out 1300ms both; }
.intro-entra .intro-entero { animation: intro-se-va 260ms ease-out both; }

/* Si la escuela tarda: el logo quieto respira y el brillo vuelve a pasar. */
.intro-espera .intro-letra, .intro-sale .intro-letra { opacity: 1; transform: none; }
.intro-espera .intro-ventana, .intro-espera .intro-mueve, .intro-sale .intro-ventana, .intro-sale .intro-mueve { transform: none; }
.intro-espera .intro-entero, .intro-sale .intro-entero { opacity: 0; }
.intro-espera .intro-brillo { opacity: 1; }
.intro-espera .intro-barra { animation: intro-brillo 2400ms cubic-bezier(.45,0,.2,1) 300ms infinite; }
.intro-espera .intro-respira { animation: intro-respira 2400ms ease-in-out infinite; }

.intro-sale { animation: intro-fuera ${SALIDA}ms cubic-bezier(.7,0,.84,0) forwards; }
.intro-sale .intro-escena { animation: intro-acerca ${SALIDA}ms cubic-bezier(.7,0,.84,0) forwards; }

@keyframes intro-pop {
  0% { opacity: 0; transform: translateY(25%) scale(.5) rotate(-6deg); }
  45% { opacity: 1; }
  100% { opacity: 1; transform: none; }
}
@keyframes intro-ventana { from { transform: translateX(-100%); } to { transform: none; } }
@keyframes intro-mueve { from { transform: translateX(100%); } to { transform: none; } }
@keyframes intro-respira { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.035); } }
@keyframes intro-brillo { 0% { transform: translateX(-120%) skewX(-18deg); } 42%, 100% { transform: translateX(400%) skewX(-18deg); } }
@keyframes intro-brillo-una { from { transform: translateX(-120%) skewX(-18deg); } to { transform: translateX(400%) skewX(-18deg); } }
@keyframes intro-se-va { from { opacity: 1; } to { opacity: 0; } }
@keyframes intro-acerca { from { transform: translate(-50%, -50%) scale(1); } to { transform: translate(-50%, -50%) scale(1.12); } }
@keyframes intro-fuera { 0% { opacity: 1; } 30% { opacity: 1; } 100% { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .intro-app * { animation: none !important; }
  .intro-letra { opacity: 1; transform: none; }
  .intro-ventana, .intro-mueve { transform: none; }
  .intro-entero, .intro-brillo { opacity: 0 !important; }
  .intro-sale { animation: intro-fuera 300ms ease forwards; }
}
`
