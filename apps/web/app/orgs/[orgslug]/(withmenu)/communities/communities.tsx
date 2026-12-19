'use client'

import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import AuthenticatedClientElement from '@components/Security/AuthenticatedClientElement'
import GeneralWrapperStyled from '@components/Objects/StyledElements/Wrappers/GeneralWrapper'
import { CreateCommunityModal } from '@components/Objects/Modals/Communities/CreateCommunityModal'
import ContentPlaceHolderIfUserIsNotAdmin from '@components/Objects/ContentPlaceHolder'
import { getUriWithOrg } from '@services/config/config'
import { Plus, ChevronRight, MessagesSquare } from 'lucide-react'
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

  // En la app (19/12/2026, «muy cutre, no como Circle»): una sola lista
  // agrupada como las de Ajustes del iPhone, sin tarjetas con sombra ni el
  // botón azul grande; «Nuevo canal» es un «+» redondo para el equipo.
  if (enApp) {
    return (
      <FeatureGate feature="communities" orgslug={orgslug} context="public">
        <div className="px-4 pt-5 pb-8 max-w-xl mx-auto">
          <div className="flex items-end justify-between gap-3 mb-1">
            <h1 className="text-[28px] font-bold leading-tight text-[#0B1033] tracking-[-0.02em]" style={{ fontFamily: 'var(--font-poppins), Poppins, sans-serif' }}>
              Comunidad
            </h1>
            <AuthenticatedClientElement ressourceType="communities" action="create" checkMethod="roles" orgId={org_id}>
              <button
                onClick={() => setIsCreateModalOpen(true)}
                aria-label="Nuevo canal"
                className="mb-1 w-9 h-9 rounded-full bg-[#0b2da0] text-white flex items-center justify-center active:scale-95 transition-transform"
              >
                <Plus size={19} strokeWidth={2.5} />
              </button>
            </AuthenticatedClientElement>
          </div>
          <p className="text-[14px] text-[#6B7393] mb-5">Entra en un canal para escribir y charlar con el resto.</p>
          {communities.length === 0 ? (
            <p className="py-12 text-center text-[14px] text-[#6B7393]">{t('communities.no_communities')}</p>
          ) : (
            <div className="rounded-2xl bg-white border border-[#E6EAF2] overflow-hidden divide-y divide-[#EEF1F6]">
              {communities.map((community) => {
                const { text } = splitChannelEmoji(community.name)
                const u = unreadOf(community.community_uuid)
                const nuevos = u && u.unread > 0 ? u : null
                return (
                  <Link
                    key={community.community_uuid}
                    href={getUriWithOrg(orgslug, `/community/${channelId(community.community_uuid)}`)}
                    className="flex items-center gap-3.5 pl-4 pr-3 py-3.5 active:bg-[#F4F6FB]"
                  >
                    <IconoCanal nombre={text} size={24} className="shrink-0 text-[#0b2da0]" />
                    <div className="flex-1 min-w-0 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <p className={`text-[16px] leading-tight truncate text-[#0B1033] ${nuevos ? 'font-bold' : 'font-semibold'}`}>{text}</p>
                        {community.description ? (
                          <p className="mt-0.5 text-[13px] text-[#6B7393] leading-snug truncate">{community.description}</p>
                        ) : null}
                      </div>
                      {nuevos ? (
                        <span
                          className={`shrink-0 min-w-[22px] h-[22px] px-1.5 rounded-full text-[12px] font-bold flex items-center justify-center text-white ${nuevos.mentions > 0 ? 'bg-[#E5484D]' : 'bg-[#0b2da0]'}`}
                        >
                          {nuevos.unread > 99 ? '99+' : nuevos.unread}
                        </span>
                      ) : null}
                      <ChevronRight size={18} className="shrink-0 text-[#C2C8D6]" />
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
          <div className="mt-6">
            <CommunityInfoPanel org_id={org_id} />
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
