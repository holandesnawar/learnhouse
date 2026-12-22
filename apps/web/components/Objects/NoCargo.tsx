'use client'
import React from 'react'

/**
 * «No se han podido cargar · Reintentar» (22/12/2026). Para cuando falla una
 * petición: sin esto salía un hueco gris sin fin o un «no hay nada» que no era
 * verdad.
 */
export default function NoCargo({
  texto = 'No se ha podido cargar',
  onReintentar,
  className = 'py-10',
}: {
  texto?: string
  onReintentar: () => void
  className?: string
}) {
  return (
    <p role="alert" className={`px-4 text-center text-[14px] text-[#5A6480] ${className}`}>
      {texto} ·{' '}
      <button type="button" onClick={() => onReintentar()} className="font-semibold text-[#0b2da0] hover:underline">
        Reintentar
      </button>
    </p>
  )
}
