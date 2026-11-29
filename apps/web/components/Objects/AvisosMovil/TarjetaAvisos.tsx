'use client'
import React, { useEffect, useState } from 'react'
import { BellRinging, X } from '@phosphor-icons/react'
import { VentanaInstalar } from '@components/PWA/InstallAppPrompt'
import { useAvisosMovil } from './useAvisosMovil'

/**
 * La tarjeta del Inicio para activar los avisos en el móvil (29/11/2026).
 *
 * Cuándo sale: solo a quien puede activarlos (de momento, administradores),
 * en el MÓVIL (o tableta), si este móvil aún no los tiene, y a partir de su
 * segunda visita (el primer día ya ve la visita guiada y su plan). Al
 * administrador le sale desde el primer día, para poder probarla.
 * «Ahora no» la esconde dos semanas (en este navegador).
 *
 * En un iPhone abierto desde Safari, primero explica cómo añadir la escuela a
 * la pantalla de inicio (el iPhone solo deja avisos así).
 */
const CLAVE_ESCONDIDA = 'nawar.avisos.tarjeta-hasta'
const CLAVE_DIAS = 'nawar.avisos.dias'
const DOS_SEMANAS = 14 * 24 * 3600 * 1000

function leer(clave: string): string {
  try {
    return localStorage.getItem(clave) || ''
  } catch {
    return ''
  }
}
function escribir(clave: string, valor: string) {
  try {
    localStorage.setItem(clave, valor)
  } catch {}
}

/** Cuenta los días distintos en que ha abierto el Inicio en este navegador. */
function diasDeVisita(): number {
  const hoy = new Date().toISOString().slice(0, 10)
  const dias = leer(CLAVE_DIAS).split(',').filter(Boolean)
  if (!dias.includes(hoy)) {
    dias.push(hoy)
    escribir(CLAVE_DIAS, dias.slice(-10).join(','))
  }
  return dias.length
}

function esMovil(): boolean {
  if (typeof window === 'undefined') return false
  return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export default function TarjetaAvisos() {
  const a = useAvisosMovil()
  const [lista, setLista] = useState(false)
  const [escondida, setEscondida] = useState(true)
  const [instalar, setInstalar] = useState(false)

  useEffect(() => {
    const hasta = Number(leer(CLAVE_ESCONDIDA) || 0)
    setEscondida(Date.now() < hasta)
    setLista(esMovil() ? diasDeVisita() >= 2 : false)
  }, [])

  if (a.motivo === 'cargando' || a.motivo === 'sin-acceso' || a.motivo === 'no-soporta') return null
  if (escondida || !esMovil() || (!lista && !a.admin)) return null
  // Recién activados: se queda con el «listo» hasta que salga de la página.
  if (a.activo && !a.aviso) return null

  function ahoraNo() {
    escribir(CLAVE_ESCONDIDA, String(Date.now() + DOS_SEMANAS))
    setEscondida(true)
  }

  const sinInstalar = a.motivo === 'iphone-sin-instalar'

  return (
    <div className="relative rounded-2xl border border-[#DDE6F5] bg-white p-5">
      {!a.activo && (
        <button aria-label="Ahora no" onClick={ahoraNo} className="absolute right-3 top-3 p-1 text-gray-400 hover:text-gray-700">
          <X size={18} />
        </button>
      )}
      <div className="flex items-start gap-3 pr-6">
        <BellRinging size={26} weight="fill" className="mt-0.5 shrink-0 text-[#0b2da0]" />
        <div className="min-w-0">
          <h3 className="font-[Poppins] text-[17px] font-semibold text-gray-900">
            {a.activo ? 'Avisos activados' : '¿Te avisamos en el móvil?'}
          </h3>
          {a.activo ? (
            <p className="mt-1 text-[14px] leading-relaxed text-gray-700">{a.aviso}</p>
          ) : (
            <>
              <p className="mt-1 text-[14px] leading-relaxed text-gray-700">
                Solo de lo importante: tu tarea corregida, la respuesta a tu consulta y tu clase del día. Nada de spam.
              </p>
              {sinInstalar && (
                <p className="mt-2 text-[13px] leading-relaxed text-gray-600">
                  En el iPhone, primero añade la escuela a tu pantalla de inicio y ábrela desde su icono.
                </p>
              )}
              {a.aviso && <p className="mt-2 text-[13px] text-gray-800">{a.aviso}</p>}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {sinInstalar ? (
                  <button onClick={() => setInstalar(true)} className="rounded-lg bg-[#0b2da0] px-4 py-2.5 text-[14px] font-semibold text-white">
                    Ver cómo añadirla
                  </button>
                ) : (
                  <button
                    onClick={() => a.activar()}
                    disabled={a.ocupado}
                    className="rounded-lg bg-[#0b2da0] px-4 py-2.5 text-[14px] font-semibold text-white disabled:opacity-60"
                  >
                    {a.ocupado ? 'Activando…' : 'Activar avisos'}
                  </button>
                )}
                <button onClick={ahoraNo} className="text-[14px] font-medium text-gray-500">
                  Ahora no
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      {instalar ? <VentanaInstalar onCerrar={() => setInstalar(false)} /> : null}
    </div>
  )
}
