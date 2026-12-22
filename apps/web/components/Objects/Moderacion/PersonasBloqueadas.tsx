'use client'
/** Mi cuenta → «Personas bloqueadas» (22/12/2026). Solo sale si hay alguna. */
import React from 'react'
import toast from 'react-hot-toast'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { desbloquear, misBloqueos } from '@services/moderacion/moderacion'

export default function PersonasBloqueadas() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const queryClient = useQueryClient()
  const { data } = useQuery({
    queryKey: ['moderacion', 'bloqueos', org?.id],
    queryFn: () => misBloqueos(org.id, token),
    enabled: !!org?.id && !!token,
  })
  if (!data?.length) return null
  return (
    <section className="mt-6 rounded-xl bg-white p-5 nice-shadow sm:p-6">
      <h2 className="text-[15px] font-semibold text-[#0B1020]">Personas bloqueadas</h2>
      <p className="mt-1 text-[13.5px] leading-relaxed text-[#4B5565]">No ves lo que escriben en la comunidad y no pueden escribirte.</p>
      <ul className="mt-2 divide-y divide-[#F0F1F5]">
        {data.map((b) => (
          <li key={b.user_id} className="flex items-center justify-between gap-3 py-3">
            <span className="min-w-0 truncate text-[15px] text-[#0B1020]">{b.nombre}</span>
            <button
              type="button"
              onClick={async () => {
                try {
                  await desbloquear(org.id, b.user_id, token)
                  toast.success(`Vuelves a ver lo de ${b.nombre}`)
                  queryClient.invalidateQueries()
                } catch (e: any) {
                  toast.error(e?.message || 'No se ha podido')
                }
              }}
              className="shrink-0 text-[14px] font-semibold text-[#0b2da0] hover:underline"
            >
              Desbloquear
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
