'use client'
/** Pinta su contenido en el lateral del Panel nuevo si lo hay; si no, en su
 *  sitio (`fuera`). Ver `lib/nawar/lateral.ts`. */
import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { ponerTituloLateral, useHuecoLateral } from '@/lib/nawar/lateral'

export default function EnLateral({ titulo, children, fuera = null }: { titulo: string; children: React.ReactNode; fuera?: React.ReactNode }) {
  const hueco = useHuecoLateral()
  useEffect(() => {
    if (!hueco) return
    ponerTituloLateral(titulo)
    return () => ponerTituloLateral('')
  }, [hueco, titulo])
  return hueco ? createPortal(children, hueco) : <>{fuera}</>
}
