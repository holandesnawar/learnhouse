'use client'
import { useEsApp } from '@/lib/nawar/app'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { getCommunities, Community } from '@services/communities/communities'
import { getUriWithOrg } from '@services/config/config'
import { splitChannelEmoji } from '@/lib/communities/channelEmoji'
import { IconoCanal } from './IconoCanal'
import { MessagesSquare, ChevronRight } from 'lucide-react'

const channelId = (uuid: string) => uuid.replace('community_', '')

interface Props {
  orgslug: string
  title?: string
  /** Stack the channels in a single vertical column (one row each) instead of
   *  the responsive 2-3 column grid. Used in the narrow right rail. */
  singleColumn?: boolean
}

// Quick-access cards for the community channels: pick one and go straight to its
// chat. Used on the home and at the bottom of a course page.
export default function CommunityChannelsCards({ orgslug, title = 'Comunidad', singleColumn = false }: Props) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const orgId = org?.id as number | undefined
  const [channels, setChannels] = useState<Community[]>([])
  const enApp = useEsApp()

  useEffect(() => {
    if (!orgId) return
    let active = true
    getCommunities(orgId, 1, 100, null, session?.data?.tokens?.access_token)
      .then((res: any) => {
        if (active && Array.isArray(res)) setChannels(res)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [orgId, session?.data?.tokens?.access_token])

  if (!channels.length) return null
  // En la app (19/12/2026), también la lista limpia: las tarjetas con sombra
  // se veían de web.
  const lista = singleColumn || enApp

  // En la columna estrecha de la derecha (la página de una clase en directo):
  // una lista limpia en una sola caja, sin tarjetas con sombra ni la
  // descripción cortada (04/12/2026, usuario: "el tema comunidades en la
  // derecha no quedaba bien"). Al pasar el ratón, la letra se oscurece.
  if (lista)
    return (
      <div className={`rounded-2xl border border-[#E6E8EE] bg-white ${enApp && !singleColumn ? 'mb-8' : ''}`}>
        <p className="px-4 pb-1.5 pt-4 text-[15px] font-semibold text-[#0B1033]" style={{ fontFamily: "var(--font-poppins), system-ui, sans-serif" }}>{title}</p>
        <ul className="pb-2">
          {channels.map((c) => {
            const { text } = splitChannelEmoji(c.name)
            return (
              <li key={c.community_uuid}>
                <Link
                  href={getUriWithOrg(orgslug, `/community/${channelId(c.community_uuid)}`)}
                  className={`group flex items-center gap-3 px-4 font-medium text-[#3B4256] transition-colors duration-100 hover:text-[#0B1033] ${enApp ? 'py-3 text-[15.5px] active:opacity-60' : 'py-2 text-[14px]'}`}
                >
                  <IconoCanal nombre={text} size={enApp ? 22 : 18} className="shrink-0 text-[#0b2da0]" />
                  <span className="min-w-0 flex-1 truncate">{text}</span>
                  <ChevronRight size={15} className="shrink-0 text-[#C3C8D6] transition-colors group-hover:text-[#0b2da0]" />
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    )

  return (
    <div className="mb-10">
      <div className="flex items-center gap-2 mb-4">
        <MessagesSquare size={20} className="text-[#0b2da0]" />
        <h2 className="text-lg font-bold text-gray-900">{title}</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {channels.map((c) => {
          const { text } = splitChannelEmoji(c.name)
          return (
            <Link
              key={c.community_uuid}
              href={getUriWithOrg(orgslug, `/community/${channelId(c.community_uuid)}`)}
              className="group flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-white dark:bg-white/5 nice-shadow border border-transparent dark:border-white/10 hover:border-[#0b2da0]/40 transition-all"
            >
              <div className="w-11 h-11 flex items-center justify-center shrink-0">
                <IconoCanal nombre={text} size={24} className="text-[#0b2da0]" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-bold text-gray-900 leading-tight truncate">{text}</p>
                {c.description && (
                  <p className="text-[13px] text-gray-500 leading-snug line-clamp-1">{c.description}</p>
                )}
              </div>
              <ChevronRight
                size={18}
                className="text-gray-300 group-hover:text-[#0b2da0] group-hover:translate-x-0.5 transition-all shrink-0"
              />
            </Link>
          )
        })}
      </div>
    </div>
  )
}
