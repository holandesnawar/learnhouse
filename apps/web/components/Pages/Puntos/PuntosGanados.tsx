'use client'
/**
 * «+5 puntos» (02/12/2026): cuando el alumno gana puntos, sale abajo una
 * tarjeta con lo que los ha dado, la barra hacia su siguiente papeleta que se
 * llena y, si toca, la papeleta nueva o el nivel nuevo. Lleva a /logros.
 *
 * Solo a quien ve los puntos (`/puntos/mios` → ve). La cuenta la hace
 * lib/nawar/puntosGanados.ts (con test). Para verla sin ganar nada:
 * `?puntos=demo` (o `?puntos=demo2`, con papeleta y nivel nuevos).
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Star, Ticket, X } from 'lucide-react'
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
      if (g) setAviso(g)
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
  const grande = !!(g.papeletaNueva || g.nivelNuevo)
  // 0: entra · 1: la barra se llena · 2: papeleta nueva (vuelve a empezar)
  const [fase, setFase] = useState(0)
  const [fuera, setFuera] = useState(false)

  useEffect(() => {
    const t1 = setTimeout(() => setFase(1), 450)
    const t2 = g.papeletaNueva ? setTimeout(() => setFase(2), 1400) : undefined
    const t3 = setTimeout(() => setFuera(true), grande ? 9000 : 6500)
    return () => {
      clearTimeout(t1)
      if (t2) clearTimeout(t2)
      clearTimeout(t3)
    }
  }, [g, grande])

  useEffect(() => {
    if (!fuera) return
    const t = setTimeout(onCerrar, 350)
    return () => clearTimeout(t)
  }, [fuera, onCerrar])

  // Cuántas casillas se ven llenas en cada fase.
  const llenas = fase === 0 ? g.antes : g.papeletaNueva ? (fase === 1 ? g.por_papeleta : g.ahora) : g.ahora
  const recien = (i: number) => fase >= 1 && i >= (fase === 2 ? 0 : g.antes) && i < llenas

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[1200] flex justify-center px-4"
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 20px)' }}
      role="status"
      aria-live="polite"
    >
      <style>{`
        @keyframes pg-entra { from { opacity: 0; transform: translateY(24px) scale(.96) } to { opacity: 1; transform: none } }
        @keyframes pg-sale { to { opacity: 0; transform: translateY(16px) scale(.98) } }
        @keyframes pg-latido { 0% { transform: scale(.4) rotate(-20deg) } 60% { transform: scale(1.18) rotate(6deg) } 100% { transform: scale(1) rotate(0) } }
        @keyframes pg-chispa { 0% { opacity: 0; transform: translate(0,0) scale(.4) } 25% { opacity: 1 } 100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(1) } }
        @keyframes pg-cifra { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
        @keyframes pg-casilla { 0% { transform: scaleY(.4) } 60% { transform: scaleY(1.35) } 100% { transform: scaleY(1) } }
        @keyframes pg-papeleta { 0% { opacity: 0; transform: translateY(8px) rotate(-8deg) scale(.8) } 70% { transform: rotate(3deg) scale(1.06) } 100% { opacity: 1; transform: none } }
        @media (prefers-reduced-motion: reduce) { .pg-anim, .pg-anim * { animation: none !important; transition: none !important } }
      `}</style>
      <Link
        href="/logros"
        onClick={onCerrar}
        className="pg-anim pointer-events-auto relative w-full max-w-[400px] overflow-hidden rounded-2xl bg-white text-left shadow-[0_18px_50px_-12px_rgba(29,0,132,0.35),0_0_0_1px_rgba(29,0,132,0.08)]"
        style={{ animation: fuera ? 'pg-sale .35s ease forwards' : 'pg-entra .45s cubic-bezier(.2,.9,.3,1.2)' }}
      >
        {/* Franja de arriba, con la luz de la marca */}
        <div
          className="relative flex items-center gap-3.5 px-4 pb-3 pt-4"
          style={{
            background:
              'radial-gradient(circle at 12% 0%, rgba(77,163,255,0.22), transparent 60%), linear-gradient(180deg, #F3F7FF, #FFFFFF)',
          }}
        >
          <div className="relative h-14 w-14 shrink-0">
            {[...Array(8)].map((_, i) => {
              const a = (i / 8) * Math.PI * 2
              return (
                <span
                  key={i}
                  className="absolute left-1/2 top-1/2 -ml-[3px] -mt-[3px] h-[6px] w-[6px] rounded-full"
                  style={
                    {
                      background: i % 2 ? '#4da3ff' : '#F58220',
                      '--dx': `${Math.cos(a) * 34}px`,
                      '--dy': `${Math.sin(a) * 34}px`,
                      animation: `pg-chispa .9s ease-out ${0.25 + i * 0.02}s both`,
                    } as React.CSSProperties
                  }
                />
              )
            })}
            <div
              className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#1D0084]"
              style={{ animation: 'pg-latido .6s cubic-bezier(.2,.9,.3,1.3) .15s both' }}
            >
              <Star size={26} className="text-[#F58220]" fill="#F58220" strokeWidth={1.5} />
            </div>
          </div>
          <div className="min-w-0 flex-1">
            <p
              className="font-[Poppins] text-[26px] font-bold leading-none text-[#1D0084]"
              style={{ animation: 'pg-cifra .4s ease .3s both' }}
            >
              +{g.puntos} {g.puntos === 1 ? 'punto' : 'puntos'}
            </p>
            <p className="mt-1.5 truncate text-[13.5px] text-[#4B5565]">{g.motivos[0] || '¡Sigue así!'}</p>
            {g.motivos.length > 1 ? <p className="truncate text-[12px] text-[#8A93A3]">y {g.motivos.slice(1).join(' · ')}</p> : null}
          </div>
          <button
            type="button"
            aria-label="Cerrar"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              setFuera(true)
            }}
            className="-mr-1 -mt-6 self-start rounded-full p-1.5 text-[#8A93A3] hover:text-[#0B1020]"
          >
            <X size={16} />
          </button>
        </div>

        {g.nivelNuevo ? (
          <div className="mx-4 mb-1 mt-1 flex items-center gap-3 rounded-xl bg-[#1D0084] px-3.5 py-2.5 text-white" style={{ animation: 'pg-papeleta .5s ease 1.6s both' }}>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 font-[Poppins] text-[15px] font-bold">
              {g.nivelNuevo.numero}
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-semibold">¡Nivel nuevo: {g.nivelNuevo.nombre}!</span>
              {g.nivelNuevo.significa ? <span className="block truncate text-[12px] text-white/75">{g.nivelNuevo.significa}</span> : null}
            </span>
          </div>
        ) : null}

        {/* Hacia la siguiente papeleta */}
        <div className="px-4 pb-4 pt-2.5">
          <div className="flex items-baseline justify-between text-[12.5px]">
            <span className="font-medium text-[#0B1020]">
              {fase === 2 ? '¡Papeleta nueva!' : 'Tu siguiente papeleta'}
            </span>
            <span className="tabular-nums text-[#4B5565]">
              {Math.min(llenas, g.por_papeleta)}/{g.por_papeleta} pts
            </span>
          </div>
          <div className="mt-2 flex gap-[3px]">
            {[...Array(g.por_papeleta)].map((_, i) => (
              <span
                key={`${fase}-${i}`}
                className="h-2 flex-1 rounded-full transition-colors duration-300"
                style={{
                  background: i < llenas ? '#1D0084' : '#E6EBF5',
                  animation: recien(i) ? `pg-casilla .35s ease ${(i - (fase === 2 ? 0 : g.antes)) * 0.07}s both` : undefined,
                }}
              />
            ))}
          </div>
          {g.papeletaNueva && fase === 2 ? (
            <p className="mt-2.5 flex items-center gap-2 text-[13px] text-[#0B1020]" style={{ animation: 'pg-papeleta .5s ease both' }}>
              <Ticket size={18} className="shrink-0 -rotate-12 text-[#1D0084]" />
              <span>
                Ya tienes <strong className="font-semibold">{g.papeletas}</strong> {g.papeletas === 1 ? 'papeleta' : 'papeletas'} para el sorteo de {g.mes_nombre}
              </span>
            </p>
          ) : (
            <p className="mt-2 text-[12px] text-[#8A93A3]">
              {g.por_papeleta - g.ahora <= 3
                ? g.por_papeleta - g.ahora === 1
                  ? '¡Solo te falta 1 punto para otra papeleta!'
                  : `¡Solo te faltan ${g.por_papeleta - g.ahora} puntos para otra papeleta!`
                : `Cada ${g.por_papeleta} puntos, una papeleta para el sorteo de ${g.mes_nombre}.`}
            </p>
          )}
        </div>
      </Link>
    </div>
  )
}
