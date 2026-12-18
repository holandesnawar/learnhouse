'use client'
import { useEffect, useState } from 'react'

/**
 * El logo de la escuela con vida (18/12/2026, para la app): el mismo SVG de la
 * pantalla de carga (/nawar-logo.svg), metido en la página para mover cada
 * letra. Las letras saltan una tras otra al aparecer y luego, cada pocos
 * segundos, como la mascota de Duolingo que saluda. Con «reducir movimiento»,
 * quieto. Si el archivo no llega, el logo como imagen.
 */
let copia: string | null = null

export default function LogoVivo({ ancho = 190, className = '' }: { ancho?: number; className?: string }) {
  const [svg, setSvg] = useState<string | null>(copia)
  useEffect(() => {
    if (copia) return
    let vivo = true
    fetch('/nawar-logo.svg')
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((t) => {
        if (!t.includes('<svg')) return
        copia = t
        if (vivo) setSvg(t)
      })
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [])
  return (
    <div className={`logo-vivo ${className}`} style={{ width: ancho }} aria-label="Holandés Nawar" role="img">
      <style>{CSS}</style>
      {svg ? <div dangerouslySetInnerHTML={{ __html: svg }} /> : <img src="/nawar-logo.svg" alt="" className="w-full" />}
    </div>
  )
}

const CSS = `
.logo-vivo svg { display: block; width: 100%; height: auto; overflow: visible; }
.logo-vivo .nw-letter { transform-box: fill-box; transform-origin: 50% 100%; animation: logo-vivo-salto 4200ms cubic-bezier(.34,1.56,.64,1) calc(300ms + var(--i) * 90ms) infinite; }
.logo-vivo .nw-shine { opacity: 1; transform: translateX(-900px) skewX(-20deg); animation: logo-vivo-brillo 4200ms cubic-bezier(.45,0,.2,1) 500ms infinite; }
@keyframes logo-vivo-salto { 0%, 22%, 100% { transform: none; } 9% { transform: translateY(-11%) scale(1.05); } 16% { transform: translateY(2%) scale(.99); } }
@keyframes logo-vivo-brillo { 0% { transform: translateX(-900px) skewX(-20deg); } 45%, 100% { transform: translateX(3700px) skewX(-20deg); } }
@media (prefers-reduced-motion: reduce) { .logo-vivo .nw-letter, .logo-vivo .nw-shine { animation: none; } .logo-vivo .nw-shine { opacity: 0; } }
`
