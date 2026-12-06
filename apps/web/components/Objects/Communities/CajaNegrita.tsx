'use client'
import React, { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { partirNegrita } from '@/lib/nawar/negrita'

/**
 * Una caja de escribir que enseña la negrita MIENTRAS se escribe, como
 * WhatsApp (06/12/2026, usuario: "pon mientras en negrita"): `*hola*` se ve
 * con «hola» en negrita y los asteriscos a la vista.
 *
 * Un <textarea> no sabe pintar trozos en negrita, así que detrás va una copia
 * del texto con las mismas medidas, y la letra del textarea se vuelve
 * transparente (el cursor y la selección siguen siendo los suyos). La negrita
 * se hace con un trazo alrededor de la letra, no con `font-weight`: así cada
 * letra mide lo mismo y el cursor no se descoloca.
 *
 * Solo se enciende cuando hay algo en negrita: sin asteriscos, es un textarea
 * normal y corriente.
 */
type Props = React.TextareaHTMLAttributes<HTMLTextAreaElement>

const CajaNegrita = React.forwardRef<HTMLTextAreaElement, Props>(function CajaNegrita(
  { className = '', value, onScroll, style, ...resto },
  ref
) {
  const caja = useRef<HTMLTextAreaElement | null>(null)
  const fondo = useRef<HTMLDivElement | null>(null)
  const [derecha, setDerecha] = useState<number | null>(null)
  const texto = String(value ?? '')
  const trozos = partirNegrita(texto)
  const conNegrita = trozos.some((t) => t.negrita)

  const ponerRef = useCallback(
    (el: HTMLTextAreaElement | null) => {
      caja.current = el
      if (typeof ref === 'function') ref(el)
      else if (ref) (ref as React.MutableRefObject<HTMLTextAreaElement | null>).current = el
    },
    [ref]
  )

  // La copia de detrás tiene que cortar las líneas donde el textarea: si este
  // enseña barra de desplazamiento, la copia deja ese mismo hueco a la derecha.
  useLayoutEffect(() => {
    const el = caja.current
    if (!el || !conNegrita) return
    const cs = window.getComputedStyle(el)
    const bordes = parseFloat(cs.borderLeftWidth || '0') + parseFloat(cs.borderRightWidth || '0')
    const barra = Math.max(0, el.offsetWidth - el.clientWidth - bordes)
    const pr = parseFloat(cs.paddingRight || '0') + barra
    if (pr !== derecha) setDerecha(pr)
    if (fondo.current) fondo.current.scrollTop = el.scrollTop
  })

  // Siempre la misma forma (la copia en el primer hueco, vacío si no hace
  // falta, y el textarea en el segundo): así React no vuelve a montar el
  // textarea al aparecer la negrita y no se pierde el cursor al escribir.
  return (
    <div className="relative">
      {conNegrita ? (
        <div
          ref={fondo}
          aria-hidden
          className={`${className} pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap break-words`}
          style={{ ...style, height: undefined, overflowY: 'hidden', ...(derecha != null ? { paddingRight: derecha } : {}) }}
        >
          {trozos.map((t, i) =>
            t.negrita ? (
              <span key={i}>
                *<span style={{ WebkitTextStroke: '0.55px currentColor' }}>{t.texto}</span>*
              </span>
            ) : (
              <React.Fragment key={i}>{t.texto}</React.Fragment>
            )
          )}
          {'\u200b'}
        </div>
      ) : null}
      <textarea
        ref={ponerRef}
        value={value}
        onScroll={(e) => {
          if (fondo.current) fondo.current.scrollTop = e.currentTarget.scrollTop
          onScroll?.(e)
        }}
        className={`${className} relative`}
        style={conNegrita ? { ...style, color: 'transparent', caretColor: '#111827' } : style}
        {...resto}
      />
    </div>
  )
})

export default CajaNegrita
