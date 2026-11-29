'use client'
import React from 'react'
import Link from 'next/link'
import { Lock, Settings } from 'lucide-react'
import { getUriWithOrg } from '@services/config/config'
import { useTranslation } from 'react-i18next'

interface AccountActionsMobileProps {
  orgslug: string
  currentSubpage: string
}

const NAV_ITEMS = [
  { id: 'general', icon: Settings, labelKey: 'account.general' },
  // 'profile' (Constructor de perfil, BETA) oculto de momento.
  { id: 'security', icon: Lock, labelKey: 'account.security' },
]

/**
 * Las pestañas de Mi cuenta en el móvil (29/11/2026). Antes era una barra
 * FIJA abajo y en el iPhone (la escuela instalada) se quedaba a media pantalla
 * y se movía al bajar, tapando lo de debajo. Ahora son dos pestañas arriba,
 * dentro de la página: no flotan encima de nada.
 */
export function AccountActionsMobile({ orgslug, currentSubpage }: AccountActionsMobileProps) {
  const { t } = useTranslation()

  return (
    <nav aria-label="Secciones de la cuenta" className="mb-4 md:hidden">
      <div className="flex gap-1 rounded-xl bg-gray-100 p-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = currentSubpage === item.id || (item.id === 'general' && currentSubpage === 'profile')
          return (
            <Link
              key={item.id}
              href={getUriWithOrg(orgslug, `/account/${item.id}`)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-[14px] font-medium transition-colors ${
                isActive ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'
              }`}
            >
              <Icon size={16} />
              {t(item.labelKey)}
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

export default AccountActionsMobile
