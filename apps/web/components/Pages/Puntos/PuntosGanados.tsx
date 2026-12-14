'use client'
/**
 * «+5 puntos» (02/12/2026; desde el 03/12 una pastilla pequeña arriba a la
 * derecha, no una tarjeta): cuando el alumno gana puntos, «+5 puntos» y, si
 * toca, «· Papeleta nueva» o «· Nivel 3». Se va sola. Lleva a /logros.
 *
 * Solo a quien ve los puntos (`/puntos/mios` → ve). La cuenta la hace
 * lib/nawar/puntosGanados.ts (con test). Para verla sin ganar nada:
 * `?puntos=demo` (o `?puntos=demo2`, con papeleta y nivel nuevos).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { vibrar } from '@/lib/nawar/app'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { misPuntos } from '@services/puntos/puntos'
import { EJEMPLO, EJEMPLO_GRANDE, fotoDe, ganado, type Foto, type Ganado } from '@/lib/nawar/puntosGanados'

const CADA_MS = 15_000

function leerFoto(clave: string): Foto | null {
  try {
    const t = localStorage.getItem(clave)
    return t ? (JSON.parse(t) as Foto) : null
  } catch {
    return null
  }
}

function guardarFoto(clave: string, f: Foto) {
  try {
    localStorage.setItem(clave, JSON.stringify(f))
  } catch {
    /* sin almacenamiento: se enseñará de nuevo la próxima vez, sin más */
  }
}

export default function PuntosGanados() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const pathname = usePathname()
  const token = session?.data?.tokens?.access_token
  const uid = session?.data?.user?.id
  const [aviso, setAviso] = useState<Ganado | null>(null)
  const ultima = useRef(0)
  const noLoVe = useRef(false)
  const pidiendo = useRef(false)

  const mirar = useCallback(
    async (forzar = false) => {
      if (!org?.id || !token || !uid || noLoVe.current || pidiendo.current) return
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
      const ahora = Date.now()
      if (!forzar && ahora - ultima.current < CADA_MS) return
      ultima.current = ahora
      pidiendo.current = true
      const r = await misPuntos(org.id, token)
      pidiendo.current = false
      if (!r.ok || !r.datos) return
      if (!r.datos.ve) {
        noLoVe.current = true
        return
      }
      const d = r.datos as any
      const clave = `nawar.puntos.foto.${uid}`
      const g = ganado(leerFoto(clave), d)
      guardarFoto(clave, fotoDe(d))
      if (g) {
        setAviso(g)
        // En la app, una vibración corta al ganar puntos.
        vibrar()
      }
    },
    [org?.id, token, uid]
  )

  // Al cambiar de página (terminar una clase lleva a la siguiente), un poco después.
  useEffect(() => {
    const t = setTimeout(() => mirar(), 1500)
    return () => clearTimeout(t)
  }, [pathname, mirar])

  // Tras entregar algo (la pantalla lo avisa) y al volver a la pestaña.
  useEffect(() => {
    const alAvisar = () => setTimeout(() => mirar(true), 1200)
    const alVolver = () => document.visibilityState === 'visible' && mirar()
    window.addEventListener('nawar-puntos', alAvisar)
    document.addEventListener('visibilitychange', alVolver)
    return () => {
      window.removeEventListener('nawar-puntos', alAvisar)
      document.removeEventListener('visibilitychange', alVolver)
    }
  }, [mirar])

  // ?puntos=demo para verlo sin ganar nada.
  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search).get('puntos')
      if (p === 'demo') setAviso(EJEMPLO)
      if (p === 'demo2') setAviso(EJEMPLO_GRANDE)
    } catch {
      /* nada */
    }
  }, [])

  if (!aviso) return null
  return <Tarjeta g={aviso} onCerrar={() => setAviso(null)} />
}

function Tarjeta({ g, onCerrar }: { g: Ganado; onCerrar: () => void }) {
  // 03/12/2026: una pastilla pequeña arriba a la derecha que se va sola
  // («no me gusta el popup, algo más simple en un ladito»).
  const [fuera, setFuera] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setFuera(true), g.nivelNuevo || g.papeletaNueva ? 4500 : 3200)
    return () => clearTimeout(t)
  }, [g])
  useEffect(() => {
    if (!fuera) return
    const t = setTimeout(onCerrar, 300)
    return () => clearTimeout(t)
  }, [fuera, onCerrar])

  const extra = g.nivelNuevo ? `Nivel ${g.nivelNuevo.numero}` : g.papeletaNueva ? 'Papeleta nueva' : ''
  return (
    <div className="pointer-events-none fixed right-4 top-[72px] z-[1200] sm:right-6" role="status" aria-live="polite">
      <style>{`
        @keyframes pg-entra { from { opacity: 0; transform: translateX(16px) } to { opacity: 1; transform: none } }
        @keyframes pg-sale { to { opacity: 0; transform: translateY(-6px) } }
        @keyframes pg-star { 0% { transform: scale(.5) rotate(-30deg) } 60% { transform: scale(1.25) rotate(8deg) } 100% { transform: none } }
        @media (prefers-reduced-motion: reduce) { .pg-anim, .pg-anim * { animation: none !important } }
      `}</style>
      <Link
        href="/logros"
        onClick={onCerrar}
        title={g.motivos[0] || ''}
        className="pg-anim pointer-events-auto inline-flex items-center gap-1 rounded-full border border-[#E2E7F0] bg-white py-1 pl-1.5 pr-2.5 text-[12.5px] font-semibold text-[#1D0084]"
        style={{ animation: fuera ? 'pg-sale .3s ease forwards' : 'pg-entra .3s ease-out' }}
      >
        <span aria-hidden className="inline-block text-[13px] leading-none" style={{ animation: 'pg-star .5s ease .1s both' }}>⭐</span>
        +{g.puntos} {g.puntos === 1 ? 'punto' : 'puntos'}
        {extra ? <span className="font-medium text-[#4B5565]">· {extra}</span> : null}
      </Link>
    </div>
  )
}
