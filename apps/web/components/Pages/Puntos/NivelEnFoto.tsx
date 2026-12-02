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

/** El nivel, el nombre del nivel y los puntos de una persona (02/12/2026), para
 *  que el equipo lo vea junto al nombre en Usuarios y en la ficha. */
export function useNivelDe(userId?: number | string | null): { numero: number; nombre: string; puntos: number } | null {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const { data } = useSWR(
    org?.id && token ? ['puntos-niveles-detalle', org.id] : null,
    async () => {
      const r = await nivelesPuntos(org.id, token)
      return r.ok && r.datos?.ve ? r.datos : null
    },
    { revalidateOnFocus: false, dedupingInterval: 120_000 }
  )
  if (!data || userId == null) return null
  const numero = data.niveles[String(userId)]
  if (!numero) return null
  return { numero, nombre: data.nombres?.[String(numero)] || '', puntos: data.puntos?.[String(userId)] || 0 }
}

/** «Nv 3 · Doorzetter» junto al nombre. Sin puntos visibles, nada. */
export function NivelPildora({ userId, corto = false }: { userId?: number | string | null; corto?: boolean }) {
  const n = useNivelDe(userId)
  if (!n) return null
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[11.5px] font-semibold text-[#1D0084]"
      title={`Nivel ${n.numero}${n.nombre ? ` · ${n.nombre}` : ''} · ${n.puntos} puntos`}
    >
      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#1D0084] text-[10px] text-white tabular-nums">{n.numero}</span>
      {corto ? null : n.nombre}
    </span>
  )
}
