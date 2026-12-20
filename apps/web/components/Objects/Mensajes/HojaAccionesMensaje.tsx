'use client'
/**
 * Las acciones de un mensaje en el móvil (y en la app): se mantiene pulsado el
 * mensaje y sube una hoja con las reacciones y lo que se puede hacer con él,
 * como en WhatsApp (20/12/2026).
 *
 * Antes, en Mensajes, responder, editar y borrar solo salían al pasar el
 * ratón: en el móvil no existían. La usan Mensajes y el chat de la comunidad.
 */
import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export const EMOJIS_RAPIDOS = ['👍', '❤️', '😂', '😮', '🙏', '🎉']

export type AccionMensaje = {
  clave: string
  texto: string
  icono?: React.ReactNode
  peligro?: boolean
  /** Línea pequeña debajo (p. ej. «Puedes hasta las 21:40»). */
  detalle?: string
  onClick: () => void
}

/** Mantener pulsado (450 ms sin mover el dedo) → `onMantener`. Solo táctil. */
export function useMantenerPulsado(onMantener: () => void, ms = 450) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inicio = useRef<{ x: number; y: number } | null>(null)
  const disparado = useRef(false)
  const cancelar = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => cancelar, [])
  return {
    /** true justo después de un mantener: sirve para ignorar el clic que le sigue. */
    acabaDeMantener: () => {
      const v = disparado.current
      disparado.current = false
      return v
    },
    handlers: {
      onTouchStart: (e: React.TouchEvent) => {
        const t = e.touches[0]
        inicio.current = { x: t.clientX, y: t.clientY }
        disparado.current = false
        cancelar()
        timer.current = setTimeout(() => {
          disparado.current = true
          try { navigator.vibrate?.(12) } catch {}
          onMantener()
        }, ms)
      },
      onTouchMove: (e: React.TouchEvent) => {
        const t = e.touches[0]
        const i = inicio.current
        if (i && (Math.abs(t.clientX - i.x) > 10 || Math.abs(t.clientY - i.y) > 10)) cancelar()
      },
      onTouchEnd: cancelar,
      onTouchCancel: cancelar,
      // En Android el mantener abre el menú del navegador: lo sustituimos.
      onContextMenu: (e: React.MouseEvent) => {
        if (window.matchMedia?.('(pointer: coarse)').matches) e.preventDefault()
      },
    },
  }
}

export function HojaAccionesMensaje({
  abierta,
  onCerrar,
  vistaPrevia,
  reacciones = EMOJIS_RAPIDOS,
  marcadas = [],
  onReaccionar,
  acciones,
}: {
  abierta: boolean
  onCerrar: () => void
  vistaPrevia?: string
  reacciones?: string[]
  /** Emojis con los que esta persona ya ha reaccionado (salen marcados). */
  marcadas?: string[]
  onReaccionar?: (emoji: string) => void
  acciones: AccionMensaje[]
}) {
  // Al soltar el dedo tras mantener, el móvil manda un «clic» donde estaba:
  // sin esto cerraba la hoja al momento o pulsaba el botón que quedara debajo
  // (¡«Eliminar»!). Los primeros 450 ms la hoja no recibe toques.
  const [lista, setLista] = useState(false)
  useEffect(() => {
    if (!abierta) return
    setLista(false)
    const t = setTimeout(() => setLista(true), 450)
    return () => clearTimeout(t)
  }, [abierta])
  useEffect(() => {
    if (!abierta) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [abierta, onCerrar])
  if (!abierta || typeof document === 'undefined') return null
  return createPortal(
    <div
      className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center bg-black/35"
      onClick={onCerrar}
      style={{ pointerEvents: lista ? 'auto' : 'none' }}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[380px] rounded-t-[22px] sm:rounded-[18px] bg-white px-3 pt-2 shadow-xl"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)', animation: 'hojaSube .18s ease-out' }}
      >
        <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-[#DDE1E8] sm:hidden" />
        {vistaPrevia && (
          <p className="mx-1 mb-2 line-clamp-2 text-[13.5px] text-[#4B5565]">
            {vistaPrevia.replace(/\*([^*\n]+)\*/g, '$1')}
          </p>
        )}
        {onReaccionar && (
          <div className="mb-2 flex items-center justify-between rounded-2xl bg-[#F4F6FA] px-2 py-1.5">
            {reacciones.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => { onReaccionar(e); onCerrar() }}
                aria-label={`Reaccionar con ${e}`}
                className={`flex h-11 w-11 items-center justify-center rounded-full text-[24px] leading-none transition-transform active:scale-90 ${
                  marcadas.includes(e) ? 'bg-[#DCE6FF]' : ''
                }`}
              >
                {e}
              </button>
            ))}
          </div>
        )}
        <div className="overflow-hidden rounded-2xl bg-[#F4F6FA]">
          {acciones.map((a, i) => (
            <button
              key={a.clave}
              type="button"
              onClick={() => { onCerrar(); a.onClick() }}
              className={`flex w-full items-center gap-3 px-4 py-3.5 text-left text-[16px] ${
                i > 0 ? 'border-t border-[#E6E9EF]' : ''
              } ${a.peligro ? 'text-[#D92D20]' : 'text-[#0B1020]'} active:bg-[#E9EDF4]`}
            >
              {a.icono && <span className="shrink-0 opacity-80">{a.icono}</span>}
              <span className="min-w-0">
                <span className="block">{a.texto}</span>
                {a.detalle && <span className="block text-[12.5px] text-[#8A93A3]">{a.detalle}</span>}
              </span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onCerrar}
          className="mt-2 w-full rounded-2xl bg-[#F4F6FA] py-3.5 text-[16px] font-semibold text-[#0B1020] sm:hidden"
        >
          Cancelar
        </button>
      </div>
      <style>{`@keyframes hojaSube{from{transform:translateY(24px);opacity:.6}to{transform:none;opacity:1}}`}</style>
    </div>,
    document.body,
  )
}

/** Píldoras de reacciones bajo un mensaje. */
export function PildorasReaccion({
  reacciones,
  onToggle,
  derecha = false,
}: {
  reacciones?: { emoji: string; count: number; has_reacted?: boolean }[]
  onToggle?: (emoji: string) => void
  derecha?: boolean
}) {
  if (!reacciones?.length) return null
  return (
    <div className={`mt-1 flex flex-wrap gap-1 ${derecha ? 'justify-end' : ''}`}>
      {reacciones.map((r) => (
        <button
          key={r.emoji}
          type="button"
          onClick={() => onToggle?.(r.emoji)}
          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs transition-colors ${
            r.has_reacted
              ? 'border-[#0b2da0]/40 bg-[#0b2da0]/10 text-[#0b2da0]'
              : 'border-[#E3E8EF] bg-white text-[#4B5565]'
          }`}
        >
          <span className="leading-none">{r.emoji}</span>
          {r.count > 1 && <span className="font-semibold tabular-nums">{r.count}</span>}
        </button>
      ))}
    </div>
  )
}

/**
 * Lo mismo que `useMantenerPulsado`, para una LISTA de mensajes (no se puede
 * llamar a un hook dentro de un `.map`): `props(id)` da los manejadores de ese
 * mensaje y `onMantener(id)` se llama con el suyo.
 */
export function useMantenerPulsadoLista(onMantener: (id: string) => void, ms = 450) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inicio = useRef<{ x: number; y: number } | null>(null)
  const disparado = useRef(false)
  const cancelar = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => cancelar, [])
  return {
    acabaDeMantener: () => {
      const v = disparado.current
      disparado.current = false
      return v
    },
    props: (id: string) => ({
      onTouchStart: (e: React.TouchEvent) => {
        const t = e.touches[0]
        inicio.current = { x: t.clientX, y: t.clientY }
        disparado.current = false
        cancelar()
        timer.current = setTimeout(() => {
          disparado.current = true
          try { navigator.vibrate?.(12) } catch {}
          onMantener(id)
        }, ms)
      },
      onTouchMove: (e: React.TouchEvent) => {
        const t = e.touches[0]
        const i = inicio.current
        if (i && (Math.abs(t.clientX - i.x) > 10 || Math.abs(t.clientY - i.y) > 10)) cancelar()
      },
      onTouchEnd: cancelar,
      onTouchCancel: cancelar,
      onContextMenu: (e: React.MouseEvent) => {
        if (window.matchMedia?.('(pointer: coarse)').matches) e.preventDefault()
      },
    }),
  }
}
