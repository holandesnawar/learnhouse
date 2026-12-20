'use client'

/**
 * Lo nativo de la app 1.3 (20/12/2026), solo dentro de la app del iPhone:
 * - el número rojo del icono = avisos sin ver + mensajes sin leer (como
 *   WhatsApp). Se pone al cambiar y al salir de la app;
 * - apunta los días de uso (la valoración solo se pide tras 5 días);
 * - si la app es más vieja que `VERSION_MINIMA_APP`, una franja para
 *   actualizarla desde la App Store.
 * En una app sin el complemento nativo (1.2 y antes) no hace nada.
 */
import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { getNotifications } from '@services/communities/engagement'
import { getUnreadMessages } from '@services/messages/direct'
import { AppNativa, apuntarUsoApp, esApp, numeroEnIcono, plataformaApp } from '@/lib/nawar/app'
import { versionVieja } from '@/lib/nawar/valoracion'

/** Súbela cuando una versión vieja de la app ya no deba usarse (p. ej. '1.3'). */
export const VERSION_MINIMA_APP = ''
/** La ficha de la app en la App Store (cuando esté publicada: apps.apple.com/app/idNNN). */
export const URL_APP_STORE = 'https://apps.apple.com/search?term=Holand%C3%A9s%20Nawar'

export default function NativoApp() {
  const session = useLHSession() as any
  const token: string | undefined = session?.data?.tokens?.access_token
  const [ios, setIos] = useState(false)
  const [vieja, setVieja] = useState(false)
  useEffect(() => {
    if (!esApp() || plataformaApp() !== 'ios') return
    setIos(true)
    apuntarUsoApp()
    AppNativa.getInfo()
      .then((i) => {
        if (!versionVieja(i.version, VERSION_MINIMA_APP)) return
        try {
          if (sessionStorage.getItem('nawar.app.actualizar') === 'no') return
        } catch {}
        setVieja(true)
      })
      .catch(() => {})
  }, [])

  const activo = ios && !!token
  const { data: avisos } = useQuery<any>({
    queryKey: ['community', 'notifications'],
    queryFn: () => getNotifications(token),
    enabled: activo,
    staleTime: 20_000,
    refetchInterval: 60_000,
  })
  const { data: mensajes } = useQuery<number>({
    queryKey: ['messages', 'unread'],
    queryFn: () => getUnreadMessages(token),
    enabled: activo,
    staleTime: 20_000,
    refetchInterval: 60_000,
  })
  const total = activo ? (avisos?.unseen || 0) + (mensajes || 0) : 0

  useEffect(() => {
    if (!activo) return
    numeroEnIcono(total)
    const alSalir = () => {
      if (document.visibilityState === 'hidden') numeroEnIcono(total)
    }
    document.addEventListener('visibilitychange', alSalir)
    return () => document.removeEventListener('visibilitychange', alSalir)
  }, [activo, total])

  if (!vieja) return null
  return (
    <div className="fixed inset-x-3 z-[1001] flex items-center gap-3 rounded-2xl bg-[#0B1020] px-4 py-3 text-white shadow-lg" style={{ top: 'calc(env(safe-area-inset-top) + 64px)' }}>
      <span className="flex-1 text-[14px] leading-snug">Hay una versión nueva de la app. Actualízala para que todo funcione bien.</span>
      <a href={URL_APP_STORE} className="shrink-0 rounded-xl bg-white px-3 py-2 text-[14px] font-semibold text-[#0B1020]">
        Actualizar
      </a>
      <button
        type="button"
        aria-label="Ahora no"
        onClick={() => {
          setVieja(false)
          try {
            sessionStorage.setItem('nawar.app.actualizar', 'no')
          } catch {}
        }}
        className="shrink-0 text-white/70"
      >
        ✕
      </button>
    </div>
  )
}
