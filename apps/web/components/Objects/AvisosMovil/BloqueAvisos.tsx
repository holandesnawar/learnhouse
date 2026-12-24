'use client'
import React, { useState } from 'react'
import Link from 'next/link'
import { BellRinging, CheckCircle } from '@phosphor-icons/react'
import { getUriWithOrg } from '@services/config/config'
import { VentanaInstalar } from '@components/PWA/InstallAppPrompt'
import { useEsApp } from '@/lib/nawar/app'
import type { useAvisosMovil } from './useAvisosMovil'

const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }

/** Lo de dentro de la ventana corta de los avisos. */
export default function BloqueAvisos({
  a,
  onCerrar,
  slug,
  titulo = '¿Te avisamos en el móvil?',
  frase = 'Tu clase, tu tarea corregida y tu rato de neerlandés. Nada de publicidad.',
  textoNo = 'Ahora no',
}: {
  a: ReturnType<typeof useAvisosMovil>
  onCerrar: () => void
  slug: string
  titulo?: string
  frase?: string
  textoNo?: string
}) {
  const [instalar, setInstalar] = useState(false)
  const enApp = useEsApp()
  const sinInstalar = a.motivo === 'iphone-sin-instalar'

  if (a.activo) {
    return (
      <div className="text-center">
        <CheckCircle size={48} weight="fill" className={`mx-auto ${a.fallo ? 'text-[#8A93A3]' : 'text-[#16A34A]'}`} />
        <h2 className="mt-3 text-[20px] font-bold leading-snug text-[#0B1033]" style={POPPINS}>
          Avisos activados
        </h2>
        <p className="mt-2 text-[14.5px] leading-relaxed text-[#4B5565]">
          {a.fallo ? a.aviso : 'Te acabamos de mandar uno de prueba.'}{' '}
          {!a.fallo ? (
            <>
              Elige cuáles en{' '}
              <Link href={getUriWithOrg(slug, '/account/general')} className="font-semibold text-[#0b2da0]" onClick={onCerrar}>
                Mi cuenta
              </Link>
              .
            </>
          ) : null}
        </p>
        <button type="button" onClick={onCerrar} className="mt-5 h-12 w-full rounded-xl bg-[#0b2da0] text-[15.5px] font-semibold text-white">
          {a.fallo ? 'Entendido' : 'Perfecto'}
        </button>
      </div>
    )
  }

  return (
    <div className="text-center">
      <BellRinging size={48} weight="fill" className="mx-auto text-[#0b2da0]" />
      <h2 className="mt-3 text-[20px] font-bold leading-snug text-[#0B1033]" style={POPPINS}>
        {titulo}
      </h2>
      <p className="mt-2 text-[14.5px] leading-relaxed text-[#4B5565]">
        {sinInstalar ? 'En el iPhone, primero pon la escuela en tu pantalla de inicio y ábrela desde su icono.' : frase}
      </p>
      {a.aviso && !a.activo ? <p className="mt-3 text-[13.5px] leading-relaxed text-[#8A2B2B]">{a.aviso}</p> : null}
      {sinInstalar ? (
        <button type="button" onClick={() => setInstalar(true)} className="mt-5 h-12 w-full rounded-xl bg-[#0b2da0] text-[15.5px] font-semibold text-white">
          Ver cómo se hace
        </button>
      ) : (
        <button
          type="button"
          onClick={() => a.activar()}
          disabled={a.ocupado}
          className="mt-5 h-12 w-full rounded-xl bg-[#0b2da0] text-[15.5px] font-semibold text-white disabled:opacity-60"
        >
          {/* En la app dice «Continuar» (24/12/2026): Apple no quiere que el botón
              de antes de su pregunta parezca que ya da el permiso (5.1.1 iv). */}
          {a.ocupado ? 'Activando…' : enApp ? 'Continuar' : 'Activar avisos'}
        </button>
      )}
      <button type="button" onClick={onCerrar} className="mt-2 h-11 w-full text-[14.5px] font-medium text-[#6B7393]">
        {textoNo}
      </button>
      {instalar ? <VentanaInstalar onCerrar={() => setInstalar(false)} /> : null}
    </div>
  )
}
