'use client'
import React from 'react'
import { BellRinging, BellSlash } from '@phosphor-icons/react'
import { useAvisosMovil } from '@components/Objects/AvisosMovil/useAvisosMovil'
import { BOTON, BOTON_PRINCIPAL, BOTON_TEXTO } from './ui'

/**
 * «Avisos en este móvil» (29/11/2026, en pruebas: solo administradores). Una
 * línea en el Inicio del panel: activarlos, mandar uno de prueba y quitarlos.
 * Los interruptores por tipo y los ejemplos, en Mi cuenta.
 */
export default function AvisosMovil() {
  const a = useAvisosMovil()
  if (a.motivo === 'cargando' || a.motivo === 'sin-acceso') return null

  return (
    <div className="mt-8 flex flex-col gap-2 border-t border-[#E6E8EE] pt-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        {a.activo ? <BellRinging size={20} className="mt-0.5 shrink-0 text-[#0E8A4F]" /> : <BellSlash size={20} className="mt-0.5 shrink-0 text-[#8A93A3]" />}
        <div>
          <p className="text-[14px] font-medium text-[#0B1020]">
            {a.activo ? 'Avisos activados en este móvil' : 'Avisos en este móvil'}
            <span className="ml-2 text-[12px] font-normal text-[#8A93A3]">en pruebas</span>
          </p>
          <p className="text-[13px] text-[#4B5565]">
            {a.motivo === 'iphone-sin-instalar'
              ? 'Para recibirlos en el iPhone, abre la escuela desde su icono en la pantalla de inicio y vuelve aquí.'
              : a.motivo === 'no-soporta'
                ? 'Este navegador no puede recibir avisos.'
                : 'Llamada reservada, matrícula nueva y pago: te llega al momento. Qué recibes y los ejemplos de los alumnos, en Mi cuenta.'}
          </p>
          {a.aviso && <p className="mt-1 text-[13px] text-[#0B1020]">{a.aviso}</p>}
        </div>
      </div>
      {!a.motivo && (
        <div className="flex shrink-0 gap-2">
          {a.activo ? (
            <>
              <button className={BOTON} disabled={a.ocupado} onClick={() => a.probar()}>
                Mandar uno de prueba
              </button>
              <a className={BOTON_TEXTO} href="/account/general">
                Elegir avisos
              </a>
              <button className={BOTON_TEXTO} disabled={a.ocupado} onClick={a.desactivar}>
                Quitar
              </button>
            </>
          ) : (
            <button className={BOTON_PRINCIPAL} disabled={a.ocupado} onClick={() => a.activar()}>
              {a.ocupado ? 'Activando…' : 'Activar avisos'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
