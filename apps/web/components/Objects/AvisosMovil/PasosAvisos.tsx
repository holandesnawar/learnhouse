'use client'
import React, { useState } from 'react'
import { Check } from 'lucide-react'
import { VentanaInstalar } from '@components/PWA/InstallAppPrompt'
import type { useAvisosMovil } from './useAvisosMovil'

/**
 * Los dos pasos para recibir avisos en el móvil, explicados (30/11/2026).
 * Usuario: «muchos no sabrán cómo… primero ponla en la pantalla de inicio y
 * luego lo de las notificaciones». Lo usan la ventana de «Tu plan» (justo
 * después de elegir sus días y su hora) y la tarjeta del Inicio.
 *
 * 1. Poner la escuela en la pantalla de inicio. En el iPhone es obligatorio
 *    (los avisos solo llegan abriéndola desde su icono); en Android, mejor.
 * 2. Activar los avisos: el móvil pregunta y hay que pulsar «Permitir».
 *
 * Sin iconos con fondo (regla del usuario): número o check sueltos.
 */
type Avisos = ReturnType<typeof useAvisosMovil>

export function estaInstalada(): boolean {
  if (typeof window === 'undefined') return false
  if ((window as any).Capacitor?.isNativePlatform?.()) return true
  return !!(window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true)
}

function enLaApp(): boolean {
  return typeof window !== 'undefined' && !!(window as any).Capacitor?.isNativePlatform?.()
}

export function esIphone(): boolean {
  if (typeof navigator === 'undefined') return false
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function esMovil(): boolean {
  if (typeof navigator === 'undefined') return false
  return /Android/i.test(navigator.userAgent) || esIphone()
}

/** ¿Tiene sentido enseñar los pasos a esta persona, en este aparato? */
export function tocaExplicarAvisos(a: Avisos): boolean {
  return esMovil() && !a.activo && (a.motivo === '' || a.motivo === 'iphone-sin-instalar')
}

function Paso({ n, hecho, titulo, children }: { n: number; hecho: boolean; titulo: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3.5 py-3.5">
      <span className="flex w-6 shrink-0 justify-center pt-0.5">
        {hecho ? (
          <Check size={22} strokeWidth={3} className="text-[#16A34A]" />
        ) : (
          <span className="text-[19px] font-bold leading-none text-[#0b2da0]" style={{ fontFamily: 'var(--font-poppins), system-ui, sans-serif' }}>
            {n}
          </span>
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className={`text-[15px] font-semibold leading-snug ${hecho ? 'text-[#4B5563]' : 'text-[#0B1033]'}`}>{titulo}</p>
        <div className="mt-1 text-[13.5px] leading-relaxed text-[#374151]">{children}</div>
      </div>
    </li>
  )
}

export default function PasosAvisos({ a }: { a: Avisos }) {
  const [instalar, setInstalar] = useState(false)
  const iphone = esIphone()
  const instalada = estaInstalada()
  const falta1 = a.motivo === 'iphone-sin-instalar'

  return (
    <>
      <ol className="divide-y divide-[#EEF1F7]">
        <Paso n={1} hecho={instalada} titulo={instalada ? (enLaApp() ? 'Ya tienes la app de la escuela' : 'Ya la tienes en tu pantalla de inicio') : 'Pon la escuela en tu pantalla de inicio'}>
          {instalada ? (
            'Así se abre como una app, sin buscarla en el navegador.'
          ) : (
            <>
              {iphone
                ? 'En el iPhone es obligatorio: los avisos solo llegan si abres la escuela desde su icono.'
                : 'Así se abre como una app y los avisos llegan mejor.'}{' '}
              Son dos toques.
              <button
                type="button"
                onClick={() => setInstalar(true)}
                className="mt-2.5 flex h-10 items-center rounded-lg border border-[#C9D4EE] px-3.5 text-[14px] font-semibold text-[#0b2da0] hover:bg-[#F3F6FD]"
              >
                Ver cómo se hace
              </button>
            </>
          )}
        </Paso>
        <Paso n={2} hecho={a.activo} titulo={a.activo ? 'Avisos activados' : 'Activa los avisos'}>
          {a.activo ? (
            a.aviso || 'Listo. Te llegarán a este móvil.'
          ) : falta1 ? (
            'Cuando la añadas, ábrela desde su icono: ahí te saldrá el botón para activarlos (en el Inicio y en Mi cuenta).'
          ) : (
            <>
              Tu móvil te preguntará si permites avisos: pulsa <strong className="font-semibold text-[#0B1033]">Permitir</strong>.
              {a.aviso ? <span className="mt-1.5 block text-[#0B1033]">{a.aviso}</span> : null}
              <button
                type="button"
                onClick={() => a.activar()}
                disabled={a.ocupado}
                className="mt-2.5 flex h-10 items-center rounded-lg bg-[#0b2da0] px-4 text-[14px] font-semibold text-white hover:bg-[#0a2690] disabled:opacity-60"
              >
                {a.ocupado ? 'Activando…' : 'Activar avisos'}
              </button>
            </>
          )}
        </Paso>
      </ol>
      {instalar ? <VentanaInstalar onCerrar={() => setInstalar(false)} /> : null}
    </>
  )
}
