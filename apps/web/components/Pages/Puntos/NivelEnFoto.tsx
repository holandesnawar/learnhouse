'use client'
/**
 * El número del nivel sobre la foto en la comunidad, como en Circle
 * (29/11/2026, en pruebas). Solo lo ve quien ve los puntos: a los demás el
 * servidor les contesta `ve: false` y la foto sale como siempre.
 */
import React from 'react'
import useSWR from 'swr'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { nivelesPuntos } from '@services/puntos/puntos'

export function useNiveles(): Record<string, number> {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const { data } = useSWR(
    org?.id && token ? ['puntos-niveles', org.id] : null,
    async () => {
      const r = await nivelesPuntos(org.id, token)
      return r.ok && r.datos?.ve ? r.datos.niveles : {}
    },
    { revalidateOnFocus: false, dedupingInterval: 120_000 }
  )
  return data || {}
}

export default function NivelEnFoto({ userId, size, children }: { userId?: number | string | null; size: number; children: React.ReactNode }) {
  const niveles = useNiveles()
  const nivel = userId != null ? niveles[String(userId)] : undefined
  if (!nivel) return <>{children}</>
  const b = Math.max(15, Math.round(size * 0.42))
  return (
    <span className="relative inline-flex shrink-0">
      {children}
      <span
        className="absolute -right-1 -bottom-1 flex items-center justify-center rounded-full border-2 border-white bg-[#0b2da0] font-bold text-white tabular-nums"
        style={{ width: b, height: b, fontSize: Math.round(b * 0.55), lineHeight: 1 }}
        title={`Nivel ${nivel}`}
      >
        {nivel}
      </span>
    </span>
  )
}
