'use client'
/**
 * La ventanita de la llamada (10/12/2026, ver lib/nawar/llamadaViva.ts): fuera
 * de la página de la sala, la clase sigue en una esquina. «Volver a la clase»
 * la pone otra vez en grande, «Salir» la corta y la flecha la pliega (se sigue
 * oyendo). Vive en el layout de la escuela, así no se desmonta al navegar.
 */
import React, { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronUp, Maximize2, PhoneOff } from 'lucide-react'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { getUriWithOrg } from '@services/config/config'
import { confirmar } from '@/lib/nawar/confirmar'
import * as LV from '@/lib/nawar/llamadaViva'

export default function LlamadaFlotante() {
  useSyncExternalStore(LV.suscribir, LV.versionActual, () => 0)
  const viva = LV.actual()
  const org = useOrg() as any
  const session = useLHSession() as any
  LV.ponerToken(session?.data?.tokens?.access_token || '')
  const hueco = useRef<HTMLDivElement>(null)
  const [plegada, setPlegada] = useState(false)
  const visible = !!viva && !viva.enPagina

  useLayoutEffect(() => {
    if (!visible) return
    const el = hueco.current
    if (plegada || !el) {
      LV.ponerEn(null, false)
      return
    }
    LV.ponerEn(el, false)
    return () => LV.quitarDe(el)
  }, [visible, plegada])

  if (!visible || !viva) return null
  const ruta = getUriWithOrg(org?.slug || '', `/sala/${viva.curso}`)

  const salir = async () => {
    const ok = await confirmar('¿Salir de la clase?\nSe corta tu llamada.', { boton: 'Sí, salir', peligro: true })
    if (ok) LV.salir()
  }

  return (
    <div
      className="abajo-app fixed right-3 bottom-3 sm:right-5 sm:bottom-5 z-[950] w-[240px] sm:w-[360px] overflow-hidden rounded-2xl border border-[#2B3A8F] bg-[#0D1452] text-white shadow-[0_18px_50px_rgba(7,11,51,0.45)]"
      role="region"
      aria-label="Tu clase en directo"
    >
      <div className="flex items-center gap-2 px-3 py-2">
        <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#4ADE80]" />
        <p className="min-w-0 flex-1 truncate text-[12.5px] font-semibold">{viva.nombre || 'Clase en directo'}</p>
        <button
          onClick={() => setPlegada((p) => !p)}
          className="shrink-0 rounded-md p-1 text-[#B8C4E6] hover:text-white"
          title={plegada ? 'Ver el vídeo' : 'Esconder el vídeo (se sigue oyendo)'}
          aria-label={plegada ? 'Ver el vídeo' : 'Esconder el vídeo'}
        >
          {plegada ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>
      {!plegada ? <div ref={hueco} className="aspect-[16/10] w-full bg-[#070B33]" /> : null}
      <div className="flex items-center gap-1.5 px-2.5 py-2">
        <Link
          href={ruta}
          className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#4DA3FF] text-[12.5px] font-semibold text-[#0A1656] hover:bg-[#5EB4FF]"
        >
          <Maximize2 size={13} /> Volver a la clase
        </Link>
        <button
          onClick={salir}
          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#DC2626] px-3 text-[12.5px] font-semibold text-white hover:bg-[#B91C1C]"
        >
          <PhoneOff size={13} /> Salir
        </button>
      </div>
    </div>
  )
}
