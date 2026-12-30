'use client'
import React, { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { equipoSinEntrar } from '@/lib/nawar/espacioStore'
import { useOrg } from '@components/Contexts/OrgContext'
import LandingCustom from '@components/Landings/LandingCustom'
import StudentHome from '@components/Pages/Home/StudentHome'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import { JsonLd } from '@components/SEO/JsonLd'
import { getSchoolUrl, getUriWithOrg } from '@services/config/config'
import { BRAND } from '@/lib/brand'
import AlReto from '@components/Pages/RetoCasa/AlReto'
import GeneralWrapperStyled from '@components/Objects/StyledElements/Wrappers/GeneralWrapper'

export default function HomeClient({ orgslug }: { orgslug: string }) {
  const org = useOrg() as any
  // Un solo Inicio, el de los alumnos, para todos: el administrador desde el
  // 06/12/2026 y los profes y el monitor desde el 30/12/2026 («¿por qué el
  // equipo no ve el Inicio de alumnos también?»). Su sala es /equipo («Hoy» en
  // el Panel), y ahí empiezan al entrar en la escuela: solo la primera página
  // de la visita les lleva allí.
  const { isStaff, isAdmin } = useAdminStatus() as any
  const enrutador = useRouter()
  const aSuSala = !!org && isStaff && !isAdmin && equipoSinEntrar()
  useEffect(() => {
    if (aSuSala) enrutador.replace(getUriWithOrg(orgslug, '/equipo'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aSuSala, orgslug])

  const landingConfig = org?.config?.config?.customization?.landing || org?.config?.config?.landing
  const hasCustomLanding = landingConfig?.enabled

  const orgJsonLd = org
    ? {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: org.name,
        description: org.description,
        url: getUriWithOrg(orgslug, '/'),
        logo: getSchoolUrl(BRAND.icono.grande),
      }
    : null

  // Antes esta pantalla esperaba a que llegaran cursos y colecciones y
  // mientras tanto pintaba una rejilla de tarjetas de curso: la forma del
  // Inicio ANTIGUO. Al llegar los datos se sustituía de golpe por el Inicio
  // actual, y se veía como si la página cargara dos veces. Ahora solo se
  // espera a la organización (hace falta para saber qué portada toca) y el
  // hueco reservado tiene ya la forma del Inicio de verdad; cada sección
  // resuelve su propia carga por dentro.
  if (!org || aSuSala) {
    return (
      <GeneralWrapperStyled>
        <div className="animate-pulse pt-2">
          <div className="pb-6 space-y-2">
            <div className="h-8 bg-gray-200 rounded-lg w-56" />
            <div className="h-4 bg-gray-200 rounded w-72" />
          </div>
          <div className="h-[188px] bg-gray-200 rounded-2xl mb-8" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
            <div className="h-[164px] bg-gray-200 rounded-2xl" />
            <div className="h-[164px] bg-gray-200 rounded-2xl" />
          </div>
          <div className="h-[168px] bg-gray-200 rounded-2xl" />
        </div>
      </GeneralWrapperStyled>
    )
  }

  return (
    <div className="w-full">
      <AlReto />
      {orgJsonLd && <JsonLd data={orgJsonLd} />}
      {hasCustomLanding ? (
        <LandingCustom landing={landingConfig} orgslug={orgslug} />
      ) : (
        <StudentHome orgslug={orgslug} />
      )}
    </div>
  )
}
