'use client'
import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { BellRinging, Check, X } from '@phosphor-icons/react'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import { useOrg } from '@components/Contexts/OrgContext'
import { getUriWithOrg } from '@services/config/config'
import { usePlan } from '@components/Pages/Plan/PlanEstudio'
import { CLAVE_VENTANA, conPrimera, leerEstado, tocaVentana, trasEnsenarla } from '@/lib/nawar/ventanaAvisos'
import PasosAvisos, { esMovil } from './PasosAvisos'
import { useAvisosMovil } from './useAvisosMovil'

/**
 * «¿Te avisamos en el móvil?», la ventana del Inicio (30/11/2026). Sustituye a
 * la tarjeta de antes.
 *
 * A quién: solo a ALUMNOS, solo en el MÓVIL, si ese móvil aún no los tiene y
 * no los ha bloqueado. Cuándo (01/12/2026): al entrar por primera vez
 * NO (ese día se abre la ventana de «Tu plan»); cuando vuelve a entrar
 * pasadas unas horas, y como mucho otras dos veces (a los 3 días y a la
 * semana; `lib/nawar/ventanaAvisos.ts`). Nunca en la misma visita que la
 * del plan.
 *
 * Para probarla (el administrador): abrir el Inicio con `?avisos=1`.
 */
const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }

const LO_QUE_AVISAMOS: [string, string][] = [
  ['Tu rato de neerlandés', ', los días y a la hora que elegiste'],
  ['Tu clase en directo', ', una hora antes'],
  ['Tu tarea corregida', ' y la respuesta a tus consultas'],
  ['Cada módulo nuevo', ' en cuanto se te abre'],
]

function leer(clave: string): string | null {
  try {
    return localStorage.getItem(clave)
  } catch {
    return null
  }
}

export default function VentanaAvisos() {
  const a = useAvisosMovil()
  const org = useOrg() as any
  const [abierta, setAbierta] = useState(false)
  const { data: plan } = usePlan()
  const alEntrar = useRef<{ forzada: boolean; planVisto: boolean } | null>(null)
  if (alEntrar.current === null && typeof window !== 'undefined') {
    alEntrar.current = {
      forzada: new URLSearchParams(window.location.search).get('avisos') === '1',
      planVisto: !!leer('nawar.plan.ventana'),
    }
  }

  useEffect(() => {
    const ini = alEntrar.current
    if (!ini || abierta) return
    if (a.motivo !== '' && a.motivo !== 'iphone-sin-instalar') return
    if (a.activo || a.permisoBloqueado) return
    if (!ini.forzada) {
      if (!a.alumno || !esMovil()) return
      // La primera vez que se le ve en este móvil solo se apunta (sale cuando
      // vuelva pasadas unas horas).
      const estado = conPrimera(leerEstado(leer(CLAVE_VENTANA)), Date.now())
      try {
        localStorage.setItem(CLAVE_VENTANA, JSON.stringify(estado))
      } catch {}
      if (!tocaVentana(estado, Date.now())) return
      // Nunca en la misma visita en la que se abre la ventana del plan (sale a
      // quien aún no lo ha hecho y no la ha visto en este móvil).
      if (!plan) return
      if (!plan.rellenado && !ini.planVisto) return
    }
    const t = setTimeout(() => {
      if (!ini.forzada) {
        try {
          localStorage.setItem(CLAVE_VENTANA, JSON.stringify(trasEnsenarla(leerEstado(leer(CLAVE_VENTANA)), Date.now())))
        } catch {}
      }
      setAbierta(true)
    }, 1800)
    return () => clearTimeout(t)
  }, [a.motivo, a.activo, a.permisoBloqueado, a.alumno, plan, abierta])

  if (!abierta) return null
  const cerrar = () => setAbierta(false)

  return (
    <EnElCuerpo>
      <div className="ventana-app fixed inset-0 z-[998] flex items-end justify-center bg-[#0B1033]/45 sm:items-center sm:p-4" onClick={cerrar}>
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Avisos en el móvil"
          onClick={(e) => e.stopPropagation()}
          className="max-h-[92dvh] w-full max-w-[460px] overflow-y-auto rounded-t-2xl bg-white px-5 pb-6 pt-5 sm:rounded-2xl"
        >
          <div className="flex items-start gap-3">
            <BellRinging size={30} weight="fill" className="mt-0.5 shrink-0 text-[#0b2da0]" />
            <h2 className="min-w-0 flex-1 text-[20px] font-bold leading-snug text-[#0B1033]" style={POPPINS}>
              {a.activo ? '¡Listo! Ya te avisamos en el móvil' : '¿Te avisamos en el móvil?'}
            </h2>
            <button type="button" onClick={cerrar} aria-label="Cerrar" className="-mr-1.5 shrink-0 p-1.5 text-[#6B7393] hover:text-[#0B1033]">
              <X size={20} />
            </button>
          </div>

          {a.activo ? (
            <>
              <p className="mt-3 text-[14.5px] leading-relaxed text-[#374151]">
                {a.aviso && !a.aviso.startsWith('Listo') ? a.aviso : 'Te acabamos de mandar un aviso de prueba.'} Elige cuáles quieres cuando quieras en{' '}
                <Link href={getUriWithOrg(org?.slug || '', '/account/general')} className="font-semibold text-[#0b2da0]" onClick={cerrar}>
                  Mi cuenta
                </Link>
                .
              </p>
              <button type="button" onClick={cerrar} className="mt-5 h-11 w-full rounded-lg bg-[#0b2da0] text-[15px] font-semibold text-white">
                Perfecto
              </button>
            </>
          ) : (
            <>
              <p className="mt-3 text-[14.5px] leading-relaxed text-[#374151]">
                La escuela te recuerda lo importante, sin que tengas que entrar a mirar:
              </p>
              <ul className="mt-3 space-y-2.5">
                {LO_QUE_AVISAMOS.map(([que, cuando]) => (
                  <li key={que} className="flex items-start gap-2.5 text-[14.5px] leading-snug text-[#374151]">
                    <Check size={18} weight="bold" className="mt-0.5 shrink-0 text-[#16A34A]" />
                    <span>
                      <strong className="font-semibold text-[#0B1033]">{que}</strong>
                      {cuando}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[13px] leading-relaxed text-[#6B7393]">
                Nada de publicidad. Eliges cuáles o los quitas cuando quieras en Mi cuenta.
              </p>
              <div className="mt-3 border-t border-[#EEF1F7]">
                <PasosAvisos a={a} />
              </div>
              <button type="button" onClick={cerrar} className="mt-1 text-[14px] font-medium text-[#6B7393]">
                Ahora no
              </button>
            </>
          )}
        </div>
      </div>
    </EnElCuerpo>
  )
}
