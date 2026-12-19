'use client'

import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import AuthenticatedClientElement from '@components/Security/AuthenticatedClientElement'
import GeneralWrapperStyled from '@components/Objects/StyledElements/Wrappers/GeneralWrapper'
import { CreateCommunityModal } from '@components/Objects/Modals/Communities/CreateCommunityModal'
import ContentPlaceHolderIfUserIsNotAdmin from '@components/Objects/ContentPlaceHolder'
import { getUriWithOrg } from '@services/config/config'
import { Plus, ChevronRight, ChevronDown, MessagesSquare, ShieldCheck } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { getUltimos, type UltimoDeCanal } from '@services/communities/engagement'
import { horaDeLista, msDeFecha } from '@/lib/nawar/haceCuanto'
import Link from 'next/link'
import { Community } from '@services/communities/communities'
import FeatureGate from '@components/Dashboard/Shared/FeatureGate/FeatureGate'
import { splitChannelEmoji } from '@/lib/communities/channelEmoji'
import { IconoCanal } from '@components/Objects/Communities/IconoCanal'
import CommunityInfoPanel from '@components/Objects/Communities/CommunityInfoPanel'
import { useUnreadCommunity } from '@/hooks/queries/useUnreadCommunity'
import { useEsApp } from '@/lib/nawar/app'

interface CommunitiesClientProps {
  communities: Community[]
  orgslug: string
  org_id: number
}

const channelId = (uuid: string) => uuid.replace('community_', '')

const CommunitiesClient = ({ communities, orgslug, org_id }: CommunitiesClientProps) => {
  const { t } = useTranslation()
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  // Sin leer por canal: el alumno ve de un vistazo dónde hay conversación nueva.
  const { data: unreadRows } = useUnreadCommunity()
  const unreadOf = (uuid: string) =>
    (unreadRows || []).find((r) => r.community_uuid === uuid)
  const enApp = useEsApp()
  const [normas, setNormas] = useState(false)
  const session = useLHSession() as any
  const token = session?.data?.tokens?.access_token as string | undefined
  const { data: ultimos } = useQuery<UltimoDeCanal[]>({
    queryKey: ['community', 'ultimos'],
    queryFn: () => getUltimos(token),
    enabled: enApp && !!token,
    staleTime: 20_000,
    refetchInterval: enApp ? 30_000 : false,
    refetchOnWindowFocus: true,
  })

  // En la app (19/12/2026, segunda vuelta: «no me gusta mucho así»): como la
  // lista de una app de chats. Cada canal con quién escribió lo último, qué y
  // cuándo, ordenados por lo más reciente; lo que tiene algo nuevo, en negrita
  // con su número. Las normas, plegadas abajo.
  if (enApp) {
    const ultimoDe = (uuid: string) => (ultimos || []).find((u) => u.community_uuid === uuid)
    const ordenados = [...communities].sort((x, y) => {
      const ax = msDeFecha(ultimoDe(x.community_uuid)?.at)
      const ay = msDeFecha(ultimoDe(y.community_uuid)?.at)
      return (Number.isNaN(ay) ? 0 : ay) - (Number.isNaN(ax) ? 0 : ax)
    })
    return (
      <FeatureGate feature="communities" orgslug={orgslug} context="public">
        <div className="pt-4 pb-8 max-w-xl mx-auto">
          <div className="px-4 flex items-center justify-between gap-3 mb-3">
            <h1 className="text-[30px] font-bold leading-tight text-[#0B1033] tracking-[-0.02em]" style={{ fontFamily: 'var(--font-poppins), Poppins, sans-serif' }}>
              Comunidad
            </h1>
            <AuthenticatedClientElement ressourceType="communities" action="create" checkMethod="roles" orgId={org_id}>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                aria-label="Nuevo canal"
                className="w-9 h-9 rounded-full text-[#0b2da0] flex items-center justify-center active:opacity-50"
              >
                <Plus size={24} strokeWidth={2.2} />
              </button>
            </AuthenticatedClientElement>
          </div>
          {communities.length === 0 ? (
            <p className="py-12 text-center text-[14px] text-[#6B7393]">{t('communities.no_communities')}</p>
          ) : (
            <div className="px-4 space-y-2.5">
              {ordenados.map((community) => {
                const { text } = splitChannelEmoji(community.name)
                const u = unreadOf(community.community_uuid)
                const nuevos = u && u.unread > 0 ? u : null
                const ult = ultimoDe(community.community_uuid)
                const linea = ult && ult.texto ? `${ult.autor ? `${ult.autor}: ` : ''}${ult.texto}` : community.description || ''
                return (
                  <Link
                    key={community.community_uuid}
                    href={getUriWithOrg(orgslug, `/community/${channelId(community.community_uuid)}`)}
                    className="flex items-center gap-3.5 px-4 py-3.5 rounded-2xl bg-white border border-[#E9ECF3] shadow-[0_1px_2px_rgba(11,16,51,0.04)] transition-transform duration-150 active:scale-[0.985]"
                  >
                    <IconoCanal nombre={text} size={26} className="shrink-0 text-[#0b2da0]" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2">
                        <p className="flex-1 min-w-0 text-[16px] leading-tight truncate text-[#0B1033] font-semibold">{text}</p>
                        {ult?.at ? (
                          <span className={`shrink-0 text-[12.5px] ${nuevos ? 'text-[#0b2da0] font-semibold' : 'text-[#8A91AD]'}`}>{horaDeLista(ult.at)}</span>
                        ) : null}
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <p className={`flex-1 min-w-0 text-[14px] leading-snug truncate ${nuevos ? 'text-[#3B4260] font-medium' : 'text-[#7A8199]'}`}>
                          {linea || 'Aún no ha escrito nadie'}
                        </p>
                        {nuevos ? (
                          <span
                            className={`shrink-0 min-w-[20px] h-[20px] px-1.5 rounded-full text-[11.5px] font-bold flex items-center justify-center text-white ${nuevos.mentions > 0 ? 'bg-[#E5484D]' : 'bg-[#0b2da0]'}`}
                          >
                            <i className="cifra-centrada">{nuevos.mentions > 0 ? '@' : nuevos.unread > 99 ? '99+' : nuevos.unread}</i>
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
          <div className="mt-5 mx-4 rounded-2xl bg-white border border-[#E9ECF3] overflow-hidden">
            <button
              type="button"
              onClick={() => setNormas((v) => !v)}
              aria-expanded={normas}
              className="w-full flex items-center gap-3.5 px-4 py-3.5 text-left active:bg-[#F2F4F9]"
            >
              <ShieldCheck size={24} className="shrink-0 text-[#0b2da0]" />
              <span className="flex-1 min-w-0 text-[16px] font-semibold text-[#0B1033]">Normas de la comunidad</span>
              <ChevronDown size={18} className={`shrink-0 text-[#A3AAC0] transition-transform ${normas ? 'rotate-180' : ''}`} />
            </button>
            {normas ? (
              <div className="pb-3">
                <CommunityInfoPanel org_id={org_id} plano />
              </div>
            ) : null}
          </div>
        </div>
        <CreateCommunityModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} orgId={org_id} orgSlug={orgslug} />
      </FeatureGate>
    )
  }

  return (
    <FeatureGate feature="communities" orgslug={orgslug} context="public">
      <GeneralWrapperStyled>
       <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-6 items-start">
        <div className="min-w-0">
        {/* Header + intro */}
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <MessagesSquare size={24} className="text-[#025dc7]" />
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Comunidad</h1>
            </div>
            <p className="text-sm text-gray-500 mt-1 max-w-lg">
              Estos son nuestros canales. Entra en uno para escribir y charlar con el resto
              de la comunidad.
            </p>
          </div>
          <AuthenticatedClientElement
            ressourceType="communities"
            action="create"
            checkMethod="roles"
            orgId={org_id}
          >
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#4da3ff] text-[#1D0084] font-semibold text-sm hover:bg-[#6cb5ff] transition-colors"
            >
              <Plus size={16} />
              Nuevo canal
            </button>
          </AuthenticatedClientElement>
        </div>

        {/* Channel list */}
        {communities.length === 0 ? (
          <div className="flex flex-col justify-center items-center py-12 px-4 border-2 border-dashed border-gray-100 rounded-2xl bg-gray-50/30">
            <div className="p-4 bg-white rounded-full nice-shadow mb-4">
              <MessagesSquare className="w-8 h-8 text-gray-300" strokeWidth={1.5} />
            </div>
            <h2 className="text-lg font-bold text-gray-600 mb-2">{t('communities.no_communities')}</h2>
            <p className="text-sm text-gray-400 text-center max-w-xs">
              <ContentPlaceHolderIfUserIsNotAdmin text={t('communities.no_communities_description')} />
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {communities.map((community) => {
              const { text } = splitChannelEmoji(community.name)
              return (
              <Link
                key={community.community_uuid}
                href={getUriWithOrg(orgslug, `/community/${channelId(community.community_uuid)}`)}
                className="group flex items-center gap-4 px-4 py-3.5 rounded-2xl bg-white nice-shadow border border-transparent hover:border-[#4da3ff]/40 transition-all"
              >
                <div className="w-11 h-11 flex items-center justify-center shrink-0">
                  <IconoCanal nombre={text} size={22} className="text-[#0b2da0]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-bold text-gray-900 leading-tight truncate flex items-center gap-2">
                    {text}
                    {(() => {
                      const u = unreadOf(community.community_uuid)
                      if (!u || u.unread === 0) return null
                      return (
                        <span
                          className={`shrink-0 min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                            u.mentions > 0 ? 'bg-rose-500 text-white' : 'bg-[#4da3ff] text-[#0a1656]'
                          }`}
                          title={u.mentions > 0 ? `${u.mentions} te mencionan` : `${u.unread} sin leer`}
                        >
                          {u.unread > 99 ? '99+' : u.unread}
                        </span>
                      )
                    })()}
                  </p>
                  {community.description && (
                    <p className="text-[13px] text-gray-500 leading-snug line-clamp-1">
                      {community.description}
                    </p>
                  )}
                </div>
                <ChevronRight
                  size={18}
                  className="text-gray-300 group-hover:text-[#025dc7] group-hover:translate-x-0.5 transition-all shrink-0"
                />
              </Link>
              )
            })}
          </div>
        )}
        </div>

        <CommunityInfoPanel org_id={org_id} />
       </div>
      </GeneralWrapperStyled>

      <CreateCommunityModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        orgId={org_id}
        orgSlug={orgslug}
      />
    </FeatureGate>
  )
}

export default CommunitiesClient
