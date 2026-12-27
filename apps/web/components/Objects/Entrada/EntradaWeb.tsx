'use client'
import { useEffect } from 'react'
import { BRAND } from '@/lib/brand'
import { seQuita } from '@/lib/nawar/entradaWeb'

/**
 * La pantalla de entrada en el navegador. Leer la cabecera de
 * lib/nawar/entradaWeb.ts: ahí se decide cuándo sale (clase `entrada` en
 * <html>); aquí se pinta y se quita. Si esto no llegara a arrancar, se quita
 * sola a los 6 s (globals.css). Solo el logo, SIN texto (lo pidió el usuario).
 */
export default function EntradaWeb() {
  useEffect(() => {
    const html = document.documentElement
    if (!html.classList.contains('entrada')) return
    let fin = 0
    const reloj = window.setInterval(() => {
      if (!seQuita(performance.now(), !!document.querySelector('[data-cargando]'))) return
      window.clearInterval(reloj)
      html.classList.add('entrada-sale')
      fin = window.setTimeout(() => html.classList.remove('entrada', 'entrada-sale'), 400)
    }, 80)
    return () => {
      window.clearInterval(reloj)
      window.clearTimeout(fin)
      html.classList.remove('entrada', 'entrada-sale')
    }
  }, [])
  return (
    <div className="entrada-web" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={BRAND.n.oscuro} alt="" width={88} height={83} loading="lazy" />
    </div>
  )
}
