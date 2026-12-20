'use client'
/**
 * Fin de lección en la app (20/12/2026, usuario: «el final que celebre de la
 * lección con los puntos ganados»). Al pulsar «Siguiente» en la última clase de
 * una lección de la formación sale esta pantalla: «Lección 1 terminada», las
 * partes hechas, los puntos de esa lección (1 por clase, si ve los puntos) y
 * «Siguiente: Lección 2». Lo que falta se dice sin reñir. La cuenta, en
 * `lib/nawar/finLeccion.ts`. Solo en la app.
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Star, ArrowRight } from '@phosphor-icons/react'
import type { FinLeccion } from '@/lib/nawar/finLeccion'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { misPuntos } from '@services/puntos/puntos'
import { pedirValoracionSiToca } from '@/lib/nawar/app'

const COLORES = ['#4da3ff', '#0b2da0', '#16A34A', '#F5C451', '#9CC8FF']

export default function FinLeccionApp({
  fin,
  onSeguir,
  onQuedarme,
}: {
  fin: FinLeccion
  onSeguir: () => void
  onQuedarme: () => void
}) {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const [vePuntos, setVePuntos] = useState(false)
  useEffect(() => {
    if (!org?.id || !token) return
    misPuntos(org.id, token)
      .then((r: any) => setVePuntos(Boolean(r?.ok && r?.datos?.ve)))
      .catch(() => {})
  }, [org?.id, token])
  const completa = fin.partes > 0 && fin.hechas >= fin.partes
  // Un buen momento para pedir que valoren la app (solo si toca, 20/12/2026).
  useEffect(() => {
    if (completa) pedirValoracionSiToca()
  }, [completa])
  if (typeof document === 'undefined') return null
  return createPortal(
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-white px-6 fin-leccion-app" style={{ zIndex: 1000 }}>
      <style>{`
        @keyframes fl-cae{0%{transform:translateY(-20vh) rotate(0)}100%{transform:translateY(110vh) rotate(540deg)}}
        @keyframes fl-entra{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1)}}
        @keyframes fl-sube{0%{transform:translateY(10px);opacity:0}100%{transform:none;opacity:1}}
        @media (prefers-reduced-motion: reduce){.fin-leccion-app *{animation:none!important}}
      `}</style>
      {completa && (
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {Array.from({ length: 26 }).map((_, i) => (
            <span
              key={i}
              className="absolute top-0 block rounded-[2px]"
              style={{
                left: `${(i * 37) % 100}%`,
                width: 7,
                height: i % 2 ? 12 : 7,
                background: COLORES[i % COLORES.length],
                animation: `fl-cae ${2.2 + (i % 5) * 0.35}s linear ${(i % 7) * 0.12}s 1 both`,
              }}
            />
          ))}
        </div>
      )}
      <div className="relative flex w-full max-w-[360px] flex-col items-center text-center">
        <div
          className="flex h-24 w-24 items-center justify-center rounded-full border-[3px] border-[#16A34A] text-[#16A34A]"
          style={{ animation: 'fl-entra .55s cubic-bezier(.2,.8,.2,1) both' }}
        >
          <Check size={46} weight="bold" />
        </div>
        <p className="mt-6 text-[13px] font-semibold text-[#5A6480]" style={{ animation: 'fl-sube .4s .15s both' }}>
          {fin.modulo}
        </p>
        <h1
          className="mt-1 text-[28px] font-bold leading-tight text-[#0b1020]"
          style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif', animation: 'fl-sube .4s .2s both' }}
        >
          ¡Lección {fin.numero} terminada!
        </h1>
        {fin.titulo && (
          <p className="mt-1 text-[17px] font-medium text-[#0b2da0]" style={{ animation: 'fl-sube .4s .25s both' }}>
            {fin.titulo}
          </p>
        )}
        <div className="mt-7 flex w-full gap-3" style={{ animation: 'fl-sube .4s .35s both' }}>
          <div className="flex-1 rounded-2xl border border-[#E4E8F2] px-3 py-4">
            <p className="text-[26px] font-semibold text-[#0b1020] tabular-nums">
              {fin.hechas}
              <span className="text-[16px] text-[#8A93A3]"> / {fin.partes}</span>
            </p>
            <p className="mt-0.5 text-[13px] text-[#5A6480]">partes hechas</p>
          </div>
          {vePuntos && fin.hechas > 0 && (
            <div className="flex-1 rounded-2xl border border-[#E4E8F2] px-3 py-4">
              <p className="flex items-center justify-center gap-1.5 text-[26px] font-semibold text-[#0b1020] tabular-nums">
                <Star size={22} weight="fill" className="text-[#F5A524]" />+{fin.hechas}
              </p>
              <p className="mt-0.5 text-[13px] text-[#5A6480]">puntos en esta lección</p>
            </div>
          )}
        </div>
        {!completa && fin.faltan.length > 0 && (
          <p className="mt-4 text-[14px] leading-snug text-[#5A6480]" style={{ animation: 'fl-sube .4s .45s both' }}>
            Te queda: <span className="font-semibold text-[#0b1020]">{fin.faltan.join(', ')}</span>. Puedes volver cuando quieras.
          </p>
        )}
      </div>
      <div
        className="absolute inset-x-0 bottom-0 flex flex-col gap-2 px-6"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 20px)', animation: 'fl-sube .4s .5s both' }}
      >
        <button
          type="button"
          onClick={onSeguir}
          className="flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0b2da0] text-[16px] font-semibold text-white active:scale-[0.98]"
        >
          {fin.siguiente ? `Seguir: ${fin.siguiente}` : 'Seguir'}
          <ArrowRight size={18} weight="bold" />
        </button>
        <button type="button" onClick={onQuedarme} className="h-11 text-[15px] font-medium text-[#5A6480]">
          Quedarme aquí
        </button>
      </div>
    </div>,
    document.body,
  )
}
