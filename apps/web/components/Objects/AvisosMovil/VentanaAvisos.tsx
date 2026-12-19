'use client'
import React, { useEffect, useRef, useState } from 'react'
import { X } from '@phosphor-icons/react'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import { useOrg } from '@components/Contexts/OrgContext'
import { usePlan } from '@components/Pages/Plan/PlanEstudio'
import { CLAVE_VENTANA, conPrimera, leerEstado, tocaVentana, trasEnsenarla } from '@/lib/nawar/ventanaAvisos'
import BloqueAvisos from './BloqueAvisos'
import { esMovil } from './PasosAvisos'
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
 *
 * Desde el 19/12/2026, CORTA (usuario: «da muchas explicaciones y es un popup
 * enorme… sube las posibilidades de que la gente lo rechace por no leerlo»):
 * un icono, el título, una frase, «Activar avisos» y «Ahora no». Lo que se
 * avisa y cómo quitarlos está en Mi cuenta. `BloqueAvisos` es lo de dentro;
 * lo usa también «Tu plan» tras guardar.
 */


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
          className="relative max-h-[92dvh] w-full max-w-[400px] overflow-y-auto rounded-t-2xl bg-white px-6 pb-6 pt-7 sm:rounded-2xl"
        >
          <button type="button" onClick={cerrar} aria-label="Cerrar" className="absolute right-3 top-3 p-1.5 text-[#8A93A3] hover:text-[#0B1033]">
            <X size={20} />
          </button>
          <BloqueAvisos a={a} onCerrar={cerrar} slug={org?.slug || ''} />
        </div>
      </div>
    </EnElCuerpo>
  )
}
