'use client'
/**
 * El panel que se abre bajo un icono de la barra de arriba (04/12/2026, estilo
 * Circle): mensajes, notificaciones y guardado. Se cuelga del <body> y se
 * coloca a mano (como la campana de siempre): dentro de la barra, que tiene
 * su propio apilado, quedaba por detrás de las tarjetas.
 *
 * `alPasar`: en el ordenador se abre también al pasar el ratón por encima del
 * icono y se cierra al salir del icono y del panel.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

// Solo uno abierto a la vez (04/12/2026): al pasar de Mensajes a la campana,
// el de Mensajes se cierra en el mismo instante en que se abre el otro.
let cerrarElAbierto: (() => void) | null = null

/** La barra de arriba en la que vive el icono: el primer padre fijo o pegado. */
function barraDe(el: HTMLElement): HTMLElement | null {
  let n: HTMLElement | null = el.parentElement
  while (n && n !== document.body) {
    const p = getComputedStyle(n).position
    if (p === 'fixed' || p === 'sticky') return n
    n = n.parentElement
  }
  return null
}

export function useDesplegable({
  ancho = 380,
  alPasar = false,
  alAbrir,
}: { ancho?: number; alPasar?: boolean; alAbrir?: () => void } = {}) {
  const [abierto, setAbierto] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number; width: number; maxHeight: number; movil: boolean; barra: number; flecha: number } | null>(null)
  const cierre = useRef<ReturnType<typeof setTimeout> | null>(null)

  const colocar = useCallback(() => {
    const b = btnRef.current
    if (!b) return
    const r = b.getBoundingClientRect()
    const alto = window.visualViewport?.height || window.innerHeight
    // En el móvil (05/12/2026, segunda vuelta; usuario: "no pantalla
    // completa, sino como Circle… que encaje con la barra de arriba"): una
    // tarjeta que cuelga de la barra, con 8 px a los lados, una flechita que
    // apunta al icono, el alto de lo que lleve dentro y la página oscurecida
    // por debajo de la barra (la barra se queda como está).
    if (window.innerWidth < 640) {
      const barra = Math.round(barraDe(b)?.getBoundingClientRect().bottom ?? r.bottom + 4)
      const top = barra + 8
      const left = 8
      const width = (document.documentElement.clientWidth || window.innerWidth) - 16
      const flecha = Math.min(width - 22, Math.max(22, r.left + r.width / 2 - left))
      setPos({ top, left, width, maxHeight: Math.max(220, Math.min(alto * 0.74, alto - top - 12)), movil: true, barra, flecha })
      return
    }
    const m = 12
    const width = Math.min(ancho, window.innerWidth - m * 2)
    const left = Math.min(Math.max(m, r.right - width), window.innerWidth - width - m)
    setPos({ top: r.bottom + 8, left, width, maxHeight: Math.max(200, Math.min(560, alto - (r.bottom + 8) - 16)), movil: false, barra: 0, flecha: 0 })
  }, [ancho])

  const yo = useRef<() => void>(() => setAbierto(false))
  const alAbrirRef = useRef(alAbrir)
  alAbrirRef.current = alAbrir
  const abrir = useCallback(() => {
    if (cierre.current) clearTimeout(cierre.current)
    if (cerrarElAbierto && cerrarElAbierto !== yo.current) cerrarElAbierto()
    cerrarElAbierto = yo.current
    colocar()
    setAbierto(true)
    alAbrirRef.current?.()
  }, [colocar])
  const cerrar = useCallback(() => {
    if (cierre.current) clearTimeout(cierre.current)
    if (cerrarElAbierto === yo.current) cerrarElAbierto = null
    setAbierto(false)
  }, [])
  useEffect(() => () => {
    if (cerrarElAbierto === yo.current) cerrarElAbierto = null
  }, [])
  const alternar = useCallback(() => (abierto ? cerrar() : abrir()), [abierto, abrir, cerrar])

  // En el móvil la página se oscurece debajo: no se mueve mientras.
  useEffect(() => {
    if (!abierto || !pos?.movil) return
    const antes = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = antes
    }
  }, [abierto, pos?.movil])

  useEffect(() => {
    if (!abierto) return
    const fuera = (e: PointerEvent) => {
      const t = e.target as Node
      if (btnRef.current?.contains(t) || panelRef.current?.contains(t)) return
      cerrar()
    }
    const mover = (e?: Event) => {
      if (e && panelRef.current && e.target instanceof Node && panelRef.current.contains(e.target)) return
      colocar()
    }
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && cerrar()
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', tecla)
    window.addEventListener('resize', mover)
    window.addEventListener('scroll', mover, true)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', tecla)
      window.removeEventListener('resize', mover)
      window.removeEventListener('scroll', mover, true)
    }
  }, [abierto, colocar, cerrar])

  // Al pasar el ratón (solo con ratón de verdad, no en el móvil). Abre al
  // instante y, al salir del icono y del panel, se cierra casi al instante
  // (lo justo para cruzar el hueco de 8 px entre los dos).
  const conRaton = () => typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
  const entrar = () => {
    if (!alPasar || !conRaton()) return
    if (cierre.current) clearTimeout(cierre.current)
    if (!abierto) abrir()
  }
  const salir = () => {
    if (!alPasar || !conRaton()) return
    if (cierre.current) clearTimeout(cierre.current)
    cierre.current = setTimeout(cerrar, 90)
  }

  return { abierto, abrir, cerrar, alternar, btnRef, panelRef, pos, entrar, salir }
}

export function PanelDesplegable({
  d,
  titulo,
  accion,
  children,
  pie,
}: {
  d: ReturnType<typeof useDesplegable>
  titulo: string
  accion?: React.ReactNode
  children: React.ReactNode
  pie?: React.ReactNode
}) {
  if (!d.abierto || !d.pos || typeof document === 'undefined') return null
  const movil = d.pos.movil
  return createPortal(
    <>
      {movil ? (
        <div
          aria-hidden
          className="fixed left-0 right-0 bottom-0 bg-[#0B1020]/25"
          style={{ top: d.pos.barra, zIndex: 'var(--z-modal-content, 220)' as any }}
        />
      ) : null}
      <div
        ref={d.panelRef}
        onMouseEnter={d.entrar}
        onMouseLeave={d.salir}
        className="fixed flex flex-col bg-white rounded-2xl border border-[#E6E9F0] shadow-[0_16px_48px_rgba(16,24,40,0.16)]"
        style={{
          top: d.pos.top,
          left: d.pos.left,
          width: d.pos.width,
          maxHeight: d.pos.maxHeight,
          zIndex: 'var(--z-modal-content, 220)' as any,
        }}
      >
        {/* Puente invisible sobre el hueco entre el icono y el panel: así el
            ratón no «sale» al bajar y el panel no se cierra. */}
        {movil ? null : <span aria-hidden className="absolute -top-3 left-0 right-0 h-3" />}
        {/* La flechita que apunta al icono (móvil). */}
        {movil ? (
          <span
            aria-hidden
            className="absolute -top-[6px] h-3 w-3 rotate-45 bg-white border-l border-t border-[#E6E9F0] rounded-tl-[3px]"
            style={{ left: d.pos.flecha - 6 }}
          />
        ) : null}
        <div className="relative shrink-0 flex items-center justify-between gap-3 px-4 sm:px-5 pt-4 pb-1">
          <p className="text-[16px] font-semibold text-[#0B1020]">{titulo}</p>
          {accion ? <div className="flex items-center gap-3">{accion}</div> : null}
        </div>
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden rounded-b-2xl">{children}</div>
        {pie ? <div className="shrink-0 border-t border-[#EEF0F4] px-5 py-3">{pie}</div> : null}
      </div>
    </>,
    document.body
  )
}

/** Las pestañas del panel (como las de Circle: texto con raya debajo). */
export function Pestanas<T extends string>({
  valor,
  opciones,
  onCambio,
}: {
  valor: T
  opciones: { id: T; texto: string; cifra?: number }[]
  onCambio: (v: T) => void
}) {
  return (
    <div className="shrink-0 flex items-center gap-4 sm:gap-5 px-4 sm:px-5 border-b border-[#EEF0F4] overflow-x-auto sin-barra after:block after:w-1 after:shrink-0 after:content-['']">
      {opciones.map((o) => {
        const on = o.id === valor
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onCambio(o.id)}
            className={`relative shrink-0 py-2.5 text-[13.5px] transition-colors ${on ? 'font-semibold text-[#0B1020]' : 'text-[#6B7280] hover:text-[#0B1020]'}`}
          >
            {o.texto}
            {o.cifra ? <span className="ml-1.5 inline-flex min-w-[18px] h-[18px] px-1 items-center justify-center rounded-full bg-[#0b2da0] text-white text-[10.5px] font-semibold">{o.cifra > 9 ? '9+' : o.cifra}</span> : null}
            {on ? <span className="absolute left-0 right-0 -bottom-px h-[2px] rounded-full bg-[#0B1020]" /> : null}
          </button>
        )
      })}
    </div>
  )
}

export function Vacio({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <div className="px-6 py-12 text-center">
      <p className="text-[15px] font-semibold text-[#0B1020]">{titulo}</p>
      <p className="mt-1 text-[13.5px] text-[#6B7280] leading-relaxed">{texto}</p>
    </div>
  )
}

/** El botón del icono de la barra de arriba (mismo aspecto en los tres). */
export function BotonIcono({
  d,
  etiqueta,
  claro,
  cifra,
  children,
}: {
  d: ReturnType<typeof useDesplegable>
  etiqueta: string
  claro?: boolean
  cifra?: number
  children: React.ReactNode
}) {
  return (
    <button
      ref={d.btnRef}
      type="button"
      onClick={d.alternar}
      onMouseEnter={d.entrar}
      onMouseLeave={d.salir}
      aria-label={etiqueta}
      title={etiqueta}
      aria-expanded={d.abierto}
      className={`relative p-1.5 transition-colors duration-100 inline-flex ${iconoArriba(!!claro, d.abierto)}`}
    >
      {children}
      {cifra && cifra > 0 ? (
        <span className={`absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 ring-2 ${claro ? 'ring-white' : 'ring-[#0b2da0]'} text-white text-[10px] font-bold flex items-center justify-center`}>
          <i className="cifra-centrada">{cifra > 9 ? '9+' : cifra}</i>
        </span>
      ) : null}
    </button>
  )
}

/**
 * El color de un icono de la barra de arriba (04/12/2026): sin fondo detrás.
 * Al pasar el ratón (o abierto) el icono se pone más blanco, o más oscuro en
 * la barra blanca, como el botón de cambiar el color de la barra.
 */
export function iconoArriba(claro: boolean, encendido = false): string {
  if (claro) return encendido ? 'text-[#0B1033]' : 'text-[#5B6280] hover:text-[#0B1033]'
  return encendido ? 'text-white' : 'text-white/75 hover:text-white'
}
