'use client'
/** Pinta su contenido en el lateral del Panel nuevo si lo hay; si no, en su
 *  sitio (`fuera`). Ver `lib/nawar/lateral.ts`. */
import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { type Atras, ponerTituloLateral, useHuecoLateral } from '@/lib/nawar/lateral'

export default function EnLateral({ titulo, atras, children, fuera = null }: { titulo: string; atras?: Atras; children: React.ReactNode; fuera?: React.ReactNode }) {
  const hueco = useHuecoLateral()
  const volver = useRef(atras?.volver)
  volver.current = atras?.volver
  const etiqueta = atras?.label
  useEffect(() => {
    if (!hueco) return
    ponerTituloLateral(titulo, etiqueta ? { label: etiqueta, volver: () => volver.current?.() } : null)
    return () => ponerTituloLateral('')
  }, [hueco, titulo, etiqueta])
  return hueco ? createPortal(children, hueco) : <>{fuera}</>
}
