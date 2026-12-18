'use client'
import { useEffect, useRef, useState } from 'react'
import { SplashScreen, vibrar } from '@/lib/nawar/app'

/**
 * La entrada de la app (18/12/2026, «una pantalla de carga más currada»).
 *
 * La pantalla de carga nativa (apps/movil/recursos/generar.cjs) es una foto
 * quieta. En cuanto la escuela ha cargado, esto pinta ENCIMA exactamente lo
 * mismo (el mismo dibujo, en el mismo sitio y al mismo tamaño), quita la foto
 * nativa sin que se note y lo anima: un brillo que cruza el logo, una línea que
 * se llena bajo «Tu escuela de neerlandés» y la salida, con el logo que se
 * acerca mientras todo se desvanece y deja ver la escuela.
 *
 * El dibujo se monta en un lienzo de 2732 × 2732, como el de la foto, y se
 * escala para cubrir la pantalla (como hace iOS con la foto). Si se cambia el
 * dibujo en generar.cjs, cambiarlo también aquí.
 *
 * Una vez por arranque de la app (sessionStorage): al recargar no sale.
 */
const LADO = 2732
const DURACION = 1650

export default function IntroApp({ alTerminar }: { alTerminar: () => void }) {
  const [escala, setEscala] = useState(() => (typeof window === 'undefined' ? 0.3 : Math.max(window.innerWidth, window.innerHeight) / LADO))
  const [fase, setFase] = useState<'quieta' | 'anima'>('quieta')
  const terminado = useRef(false)

  useEffect(() => {
    const medir = () => setEscala(Math.max(window.innerWidth, window.innerHeight) / LADO)
    medir()
    window.addEventListener('resize', medir)
    const reducido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let t1 = 0
    let t2 = 0
    // Primero se pinta igual que la foto nativa; luego se quita la foto (sin
    // fundido: debajo está lo mismo) y empieza la animación.
    const arrancar = () => {
      SplashScreen.hide({ fadeOutDuration: 0 }).catch(() => {})
      t1 = window.setTimeout(() => setFase('anima'), 60)
      t2 = window.setTimeout(acabar, reducido ? 400 : DURACION)
    }
    const acabar = () => {
      if (terminado.current) return
      terminado.current = true
      alTerminar()
    }
    const logo = new Image()
    logo.src = '/logo-nawar.webp'
    let tope = window.setTimeout(arrancar, 700)
    logo.onload = logo.onerror = () => {
      window.clearTimeout(tope)
      tope = 0
      requestAnimationFrame(() => requestAnimationFrame(arrancar))
    }
    // Un toque pequeño cuando el logo «llega».
    const t3 = window.setTimeout(() => vibrar(), reducido ? 0 : 900)
    return () => {
      window.removeEventListener('resize', medir)
      window.clearTimeout(tope)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div aria-hidden className={`intro-app ${fase === 'anima' ? 'intro-anima' : ''}`}>
      <style>{CSS}</style>
      <div className="intro-lienzo" style={{ transform: `translate(-50%, -50%) scale(${escala})` }}>
        <div className="intro-fondo" />
        <div className="intro-arco" />
        <div className="intro-logo-caja">
          <img src="/logo-nawar.webp" alt="" className="intro-logo" />
          <div className="intro-brillo" />
        </div>
        <p className="intro-lema">Tu escuela de neerlandés</p>
        <div className="intro-linea">
          <span />
        </div>
      </div>
    </div>
  )
}

// Las mismas capas que la foto (generar.cjs): degradado, puntos con máscara y
// el arco; el logo a 980 px centrado al 46 % y el lema al 54,5 %.
const CSS = `
.intro-app { position: fixed; inset: 0; z-index: 2147483000; overflow: hidden; background: #1D0084; pointer-events: none; }
.intro-lienzo { position: absolute; left: 50%; top: 50%; width: ${LADO}px; height: ${LADO}px; transform-origin: 50% 50%; }
.intro-fondo { position: absolute; inset: 0; overflow: hidden; background: #1D0084; }
.intro-fondo::before { content: ''; position: absolute; inset: 0;
  background:
    radial-gradient(circle at 78% 12%, rgba(77,163,255,0.55) 0%, rgba(11,109,240,0.25) 30%, transparent 58%),
    radial-gradient(circle at 12% 95%, rgba(11,109,240,0.35) 0%, transparent 50%),
    linear-gradient(160deg, #2a12a8 0%, #1D0084 48%, #140062 100%); }
.intro-fondo::after { content: ''; position: absolute; inset: 0;
  background-image: radial-gradient(circle, rgba(255,255,255,0.07) 3px, transparent 3.5px);
  background-size: 56px 56px;
  -webkit-mask-image: radial-gradient(circle at 50% 45%, #000 0%, rgba(0,0,0,0.55) 55%, transparent 85%);
          mask-image: radial-gradient(circle at 50% 45%, #000 0%, rgba(0,0,0,0.55) 55%, transparent 85%); }
.intro-arco { position: absolute; width: 3600px; height: 3600px; left: -430px; top: -2700px; border-radius: 50%; border: 10px solid rgba(255,255,255,0.08); }
.intro-logo-caja { position: absolute; left: 50%; top: 46%; width: 980px; transform: translate(-50%, -50%); }
.intro-logo { display: block; width: 100%; height: auto; filter: drop-shadow(0 14px 42px rgba(5,0,40,0.45)); }
.intro-brillo { position: absolute; inset: 0; pointer-events: none;
  -webkit-mask-image: url(/logo-nawar.webp); mask-image: url(/logo-nawar.webp);
  -webkit-mask-size: 100% 100%; mask-size: 100% 100%;
  background: linear-gradient(105deg, transparent 0%, transparent 38%, rgba(255,255,255,0.85) 50%, transparent 62%, transparent 100%);
  background-size: 260% 100%; background-position: 130% 0; opacity: 0; }
.intro-lema { position: absolute; left: 0; right: 0; top: 54.5%; margin: 0; text-align: center;
  font-family: var(--font-inter), Inter, -apple-system, system-ui, sans-serif; font-weight: 500; font-size: 64px; letter-spacing: 0.01em; color: rgba(255,255,255,0.82); }
.intro-linea { position: absolute; left: 50%; top: 59.6%; width: 360px; height: 8px; margin-left: -180px; border-radius: 8px; background: rgba(255,255,255,0.12); overflow: hidden; opacity: 0; }
.intro-linea span { display: block; height: 100%; width: 100%; border-radius: 8px; background: #4da3ff; transform: scaleX(0); transform-origin: 0 50%; }

.intro-anima .intro-brillo { animation: intro-brillo 900ms 120ms cubic-bezier(.4,0,.2,1) forwards; }
.intro-anima .intro-linea { animation: intro-aparece 260ms 80ms ease-out forwards, intro-se-va 260ms 1080ms ease-in forwards; }
.intro-anima .intro-linea span { animation: intro-llena 820ms 140ms cubic-bezier(.65,0,.35,1) forwards; }
.intro-anima .intro-logo-caja { animation: intro-logo 1650ms cubic-bezier(.45,0,.2,1) forwards; }
.intro-anima .intro-lema { animation: intro-lema 1650ms ease-in-out forwards; }
.intro-anima { animation: intro-sale 520ms 1130ms cubic-bezier(.4,0,.6,1) forwards; }
.intro-anima .intro-fondo, .intro-anima .intro-arco { animation: intro-fondo 1650ms ease-in forwards; }

@keyframes intro-brillo { 0% { opacity: 1; background-position: 130% 0; } 100% { opacity: 1; background-position: -30% 0; } }
@keyframes intro-aparece { to { opacity: 1; } }
@keyframes intro-se-va { from { opacity: 1; } to { opacity: 0; } }
@keyframes intro-llena { to { transform: scaleX(1); } }
@keyframes intro-logo {
  0% { transform: translate(-50%, -50%) scale(1); }
  45% { transform: translate(-50%, -50%) scale(1.035); }
  62% { transform: translate(-50%, -50%) scale(1); }
  100% { transform: translate(-50%, -50%) scale(1.28); opacity: 0; }
}
@keyframes intro-lema { 0%, 62% { opacity: 1; transform: translateY(0); } 100% { opacity: 0; transform: translateY(28px); } }
@keyframes intro-fondo { 0%, 66% { transform: scale(1); } 100% { transform: scale(1.06); } }
@keyframes intro-sale { to { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .intro-anima .intro-brillo, .intro-anima .intro-linea, .intro-anima .intro-linea span,
  .intro-anima .intro-logo-caja, .intro-anima .intro-lema, .intro-anima .intro-fondo, .intro-anima .intro-arco { animation: none; }
  .intro-anima { animation: intro-sale 300ms ease forwards; }
}
`
