'use client'
/**
 * Panel → Ajustes → La escuela (25/12/2026). La cabecera es la del resto del
 * panel y solo quedan las pestañas que hacen algo AQUÍ. Las demás (IA, dominios,
 * «Automations», SSO, uso del plan) son de la edición de pago de LearnHouse: en
 * esta escuela no hacen nada y estaban medio en inglés. Sus direcciones siguen
 * abriendo si alguien las tiene guardadas.
 */
import React, { use } from 'react'
import dynamic from 'next/dynamic'
import { getUriWithOrg } from '@services/config/config'
import CabeceraPagina from '@components/Dashboard/Pages/Panel/Cabecera'

export type OrgParams = { subpage: string; orgslug: string }

type Parte = { id: string; label: string; que: string; Pagina: React.ComponentType; escondida?: boolean }

const PARTES: Parte[] = [
  { id: 'general', label: 'General', que: 'El nombre de la escuela y su descripción.', Pagina: dynamic(() => import('@components/Dashboard/Pages/Org/OrgEditGeneral/OrgEditGeneral')) },
  { id: 'branding', label: 'Marca', que: 'Imágenes de la escuela. El logo y los iconos ya no salen de aquí: van con la escuela.', Pagina: dynamic(() => import('@components/Dashboard/Pages/Org/OrgEditBranding/OrgEditBranding')) },
  { id: 'features', label: 'Funciones', que: 'Qué partes de la escuela están encendidas. Apagar una la quita para todos.', Pagina: dynamic(() => import('@components/Dashboard/Pages/Org/OrgEditFeatures/OrgEditFeatures')) },
  { id: 'seo', label: 'Google', que: 'Cómo sale la escuela en los buscadores.', Pagina: dynamic(() => import('@components/Dashboard/Pages/Org/OrgEditSEO/OrgEditSEO')) },
  { id: 'api', label: 'Claves de acceso', que: 'Para conectar programas de fuera. Una clave da acceso a datos: no la compartas.', Pagina: dynamic(() => import('@components/Dashboard/Pages/Org/OrgEditAPIAccess/OrgEditAPIAccess')) },
  { id: 'other', label: 'Otros', que: 'Código para medir visitas y demás.', Pagina: dynamic(() => import('@components/Dashboard/Pages/Org/OrgEditOther/OrgEditOther')) },
  { id: 'landing', label: 'Portada', que: '', escondida: true, Pagina: dynamic(() => import('@components/Dashboard/Pages/Org/OrgEditLanding/OrgEditLanding')) },
  { id: 'ai', label: 'IA', que: '', escondida: true, Pagina: dynamic(() => import('@components/Dashboard/Pages/Org/OrgEditAI/OrgEditAI')) },
  { id: 'domains', label: 'Dominios', que: '', escondida: true, Pagina: dynamic(() => import('@components/Dashboard/Pages/Org/OrgEditDomains/OrgEditDomains')) },
  { id: 'automations', label: 'Conexiones', que: '', escondida: true, Pagina: dynamic(() => import('@components/Dashboard/Pages/Org/OrgEditAutomations/OrgEditAutomations')) },
  { id: 'sso', label: 'SSO', que: '', escondida: true, Pagina: dynamic(() => import('@components/Dashboard/Pages/Org/OrgEditSSO/OrgEditSSO')) },
  { id: 'usage', label: 'Uso', que: '', escondida: true, Pagina: dynamic(() => import('@components/Dashboard/Pages/Org/OrgEditUsage/OrgEditUsage')) },
]

export default function AjustesEscuelaPage(props: { params: Promise<OrgParams> }) {
  const { subpage, orgslug } = use(props.params)
  const parte = PARTES.find((p) => p.id === subpage) ?? PARTES[0]
  const { Pagina } = parte
  return (
    <div className="hoja-panel h-full w-full bg-white px-4 sm:px-9 py-6 sm:py-9 pb-10">
      <CabeceraPagina
        titulo="La escuela"
        descripcion={parte.que || undefined}
        pestanas={PARTES.filter((p) => !p.escondida || p.id === parte.id).map((p) => ({
          href: `${getUriWithOrg(orgslug, '')}/dash/org/settings/${p.id}`,
          label: p.label,
          activa: p.id === parte.id,
        }))}
      />
      <div className="mt-6 -mx-4 sm:-mx-10">
        <Pagina />
      </div>
    </div>
  )
}
