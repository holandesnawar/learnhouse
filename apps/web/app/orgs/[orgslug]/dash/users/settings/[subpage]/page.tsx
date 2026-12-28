'use client'
/**
 * Panel → Usuarios, con sus pestañas (25/12/2026). La cabecera es la del resto
 * del panel. «Registros de auditoría» era de la edición de pago de LearnHouse:
 * aquí daba error y se ha quitado.
 */
import React, { use } from 'react'
import { getUriWithOrg } from '@services/config/config'
import CabeceraPagina from '@components/Dashboard/Pages/Panel/Cabecera'
import OrgUsers from '@components/Dashboard/Pages/Users/OrgUsers/OrgUsers'
import OrgAccess from '@components/Dashboard/Pages/Users/OrgAccess/OrgAccess'
import OrgUsersAdd from '@components/Dashboard/Pages/Users/OrgUsersAdd/OrgUsersAdd'
import OrgUserGroups from '@components/Dashboard/Pages/Users/OrgUserGroups/OrgUserGroups'
import OrgRoles from '@components/Dashboard/Pages/Users/OrgRoles/OrgRoles'

export type SettingsParams = { subpage: string; orgslug: string }

const PARTES: { id: string; label: string; que: string; Pagina: React.ComponentType }[] = [
  { id: 'users', label: 'Personas', que: 'Todas las cuentas de la escuela: su rol, su grupo y cuándo entraron. Toca a una para abrir su ficha.', Pagina: OrgUsers },
  { id: 'usergroups', label: 'Grupos', que: 'Los grupos deciden qué clases y qué canales ve cada persona.', Pagina: OrgUserGroups },
  { id: 'add', label: 'Invitar', que: 'Manda una invitación por correo a quien no entra pagando: profes, monitores o closers.', Pagina: OrgUsersAdd },
  { id: 'signups', label: 'Enlaces de invitación', que: 'Códigos para que alguien cree su cuenta sin que le invites uno a uno.', Pagina: OrgAccess },
  { id: 'roles', label: 'Permisos', que: 'Lo que puede hacer cada rol. Cambia algo solo si sabes para qué es.', Pagina: OrgRoles },
]

export default function UsuariosPage(props: { params: Promise<SettingsParams> }) {
  const { subpage, orgslug } = use(props.params)
  const parte = PARTES.find((p) => p.id === subpage) ?? PARTES[0]
  const { Pagina } = parte
  return (
    <div className="hoja-panel h-full w-full bg-white px-4 sm:px-9 py-6 sm:py-9 pb-10">
      <CabeceraPagina
        titulo="Usuarios"
        descripcion={parte.que}
        pestanas={PARTES.map((p) => ({ href: `${getUriWithOrg(orgslug, '')}/dash/users/settings/${p.id}`, label: p.label, activa: p.id === parte.id }))}
      />
      <div className={parte.id === 'users' || parte.id === 'usergroups' ? 'mt-6' : 'mt-2 -mx-4 sm:-mx-10'}>
        <Pagina />
      </div>
    </div>
  )
}
