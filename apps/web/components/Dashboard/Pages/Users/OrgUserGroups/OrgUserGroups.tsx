'use client'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import AddUserGroup from '@components/Objects/Modals/Dash/OrgUserGroups/AddUserGroup'
import EditUserGroup from '@components/Objects/Modals/Dash/OrgUserGroups/EditUserGroup'
import ManageUsers from '@components/Objects/Modals/Dash/OrgUserGroups/ManageUsers'
import Modal from '@components/Objects/StyledElements/Modal/Modal'
import FeatureGate from '@components/Dashboard/Shared/FeatureGate/FeatureGate'
import { getAPIUrl } from '@services/config/config'
import { searchMatchesAny } from '@/lib/search/normalize'
import { deleteUserGroup } from '@services/usergroups/usergroups'
import { apiFetch } from '@services/utils/ts/requests'
import { Plus, Search } from 'lucide-react'
import React, { useState, useMemo } from 'react'
import toast from 'react-hot-toast'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { queryKeys } from '@/lib/query/keys'
import { useTranslation } from 'react-i18next'
import Link from 'next/link'
import { BOTON, BOTON_PRINCIPAL, BOTON_TEXTO } from '@components/Dashboard/Pages/Panel/ui'
import { confirmar } from '@/lib/nawar/confirmar'
import { fechaCorta } from '@/lib/nawar/usuarios'

function OrgUserGroups() {
    const { t } = useTranslation()
    const org = useOrg() as any
    const session = useLHSession() as any
    const access_token = session?.data?.tokens?.access_token;
    const queryClient = useQueryClient()
    const [userGroupManagementModal, setUserGroupManagementModal] = React.useState(false)
    const [createUserGroupModal, setCreateUserGroupModal] = React.useState(false)
    const [editUserGroupModal, setEditUserGroupModal] = React.useState(false)
    const [selectedUserGroup, setSelectedUserGroup] = React.useState(null) as any
    const [searchValue, setSearchValue] = useState('')

    const { data: usergroups, isLoading: isUsergroupsLoading } = useQuery({
        queryKey: queryKeys.usergroups.list(org?.id),
        queryFn: () => apiFetch(`${getAPIUrl()}usergroups/org/${org.id}?org_id=${org.id}`, access_token),
        enabled: !!org?.id && !!access_token,
        staleTime: 60_000,
    })
    const isInitialLoading = isUsergroupsLoading && !usergroups

    // Filter usergroups based on search
    const filteredUsergroups = useMemo(() => {
        if (!usergroups) return []
        if (!searchValue.trim()) return usergroups
        return usergroups.filter((group: any) =>
            searchMatchesAny([group.name, group.description], searchValue)
        )
    }, [usergroups, searchValue])

    const deleteUserGroupUI = async (usergroup_id: any) => {
        const toastId = toast.loading(t('dashboard.users.usergroups.toasts.deleting'));
        const res = await deleteUserGroup(usergroup_id, org.id, access_token)
        if (res.status == 200) {
            queryClient.invalidateQueries({ queryKey: queryKeys.usergroups.list(org.id) })
            toast.success(t('dashboard.users.usergroups.toasts.delete_success'), {id:toastId})
        }
        else {
            toast.error(t('dashboard.users.usergroups.toasts.delete_error'), {id:toastId})
        }

    }

    const handleUserGroupManagementModal = (usergroup_id: any) => {
        setSelectedUserGroup(usergroup_id)
        setUserGroupManagementModal(!userGroupManagementModal)
    }

    const eliminar = async (usergroup: any) => {
        const n = await apiFetch(`${getAPIUrl()}usergroups/${usergroup.id}/users?org_id=${org.id}`, access_token).then((l: any) => l?.length ?? 0).catch(() => null)
        const quien = n === null ? 'Sus personas dejarán' : n === 0 ? 'Ahora no tiene a nadie. Si alguna clase o canal está solo para este grupo, dejará' : n === 1 ? 'Su persona dejará' : `Sus ${n} personas dejarán`
        const ok = await confirmar(`¿Eliminar el grupo «${usergroup.name}»? ${quien} de ver lo que está abierto solo para este grupo. Las cuentas no se borran. No se puede deshacer.`, { boton: 'Eliminar el grupo', peligro: true })
        if (ok) deleteUserGroupUI(usergroup.id)
    }

    return (
        <FeatureGate feature="usergroups">
            <div className="space-y-3">
                <p className="text-[13.5px] text-[#4B5565] max-w-3xl">
                    Un grupo decide qué clases, canales y recursos ve cada persona. Para ver quién ve qué,{' '}
                    <Link href="/organizar" className="font-medium text-[#1F3FD0] hover:underline">Clases y grupos</Link>.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                    <div className="relative w-full sm:w-[260px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8A93A3]" />
                        <input
                            aria-label="Buscar un grupo"
                            placeholder="Buscar un grupo"
                            className="h-9 w-full rounded-lg border border-[#E6E8EE] bg-white pl-9 pr-3 text-[14px] text-[#0B1020] outline-none focus:border-[#0B1020]"
                            value={searchValue}
                            onChange={(e) => setSearchValue(e.target.value)}
                        />
                    </div>
                    <span className="sm:ml-auto text-[13px] text-[#6B7384] tabular-nums">
                        {usergroups?.length ? `${filteredUsergroups.length} ${filteredUsergroups.length === 1 ? 'grupo' : 'grupos'}` : ''}
                    </span>
                    <Modal
                        isDialogOpen={createUserGroupModal}
                        onOpenChange={() => setCreateUserGroupModal(!createUserGroupModal)}
                        minHeight="no-min"
                        dialogContent={<AddUserGroup setCreateUserGroupModal={setCreateUserGroupModal} />}
                        dialogTitle={t('dashboard.users.usergroups.modals.create.title')}
                        dialogDescription={t('dashboard.users.usergroups.modals.create.description')}
                        dialogTrigger={<button className={BOTON_PRINCIPAL}><Plus className="w-4 h-4" /> Crear un grupo</button>}
                    />
                </div>

                {isInitialLoading ? (
                    <div className="animate-pulse divide-y divide-[#F0F1F5] border-t border-[#E6E8EE]">
                        {[1, 2, 3].map((i) => <div key={i} className="py-5"><div className="h-4 w-40 rounded bg-gray-100" /></div>)}
                    </div>
                ) : filteredUsergroups.length === 0 ? (
                    <p className="border-t border-[#E6E8EE] py-10 text-center text-[14px] text-[#4B5565]">
                        {searchValue ? 'Ningún grupo se llama así.' : 'Aún no hay grupos.'}
                    </p>
                ) : (
                    <ul className="divide-y divide-[#F0F1F5] border-t border-b border-[#E6E8EE]">
                        {filteredUsergroups.map((usergroup: any) => (
                            <li key={usergroup.id} className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center">
                                <div className="min-w-0 flex-1">
                                    <p className="text-[14.5px] font-semibold text-[#0B1020]">
                                        {usergroup.name}
                                        <Personas usergroup_id={usergroup.id} org_id={org.id} access_token={access_token} />
                                    </p>
                                    <p className="text-[13px] text-[#6B7384]">
                                        {[usergroup.description, usergroup.creation_date ? `creado el ${fechaCorta(usergroup.creation_date)}` : ''].filter(Boolean).join(' · ')}
                                    </p>
                                </div>
                                <div className="flex shrink-0 flex-wrap items-center gap-2">
                                    <Modal
                                        isDialogOpen={userGroupManagementModal && selectedUserGroup === usergroup.id}
                                        onOpenChange={() => handleUserGroupManagementModal(usergroup.id)}
                                        minHeight="lg"
                                        minWidth="lg"
                                        dialogContent={<ManageUsers usergroup_id={usergroup.id} />}
                                        dialogTitle={`Personas de «${usergroup.name}»`}
                                        dialogDescription="Añade o quita personas de este grupo."
                                        dialogTrigger={<button className={BOTON}>Personas</button>}
                                    />
                                    <Modal
                                        isDialogOpen={editUserGroupModal && selectedUserGroup === usergroup.id}
                                        dialogTrigger={<button onClick={() => setSelectedUserGroup(usergroup.id)} className={BOTON_TEXTO}>Editar</button>}
                                        minHeight="sm"
                                        minWidth="sm"
                                        onOpenChange={() => setEditUserGroupModal(!editUserGroupModal)}
                                        dialogTitle="Editar el grupo"
                                        dialogContent={<EditUserGroup usergroup={usergroup} />}
                                    />
                                    <button onClick={() => eliminar(usergroup)} className={BOTON_TEXTO}>Eliminar</button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </FeatureGate>
    )
}

// Cuántas personas tiene el grupo.
function Personas({ usergroup_id, org_id, access_token }: { usergroup_id: number, org_id: number, access_token: string }) {
    const { data: users } = useQuery({
        queryKey: ['usergroup', usergroup_id, 'users', org_id],
        queryFn: () => apiFetch(`${getAPIUrl()}usergroups/${usergroup_id}/users?org_id=${org_id}`, access_token),
        enabled: !!access_token,
        staleTime: 60_000,
    })

    if (!users) return null
    return <span className="ml-2 text-[13px] font-normal text-[#4B5565] tabular-nums">{users.length} {users.length === 1 ? 'persona' : 'personas'}</span>
}

export default OrgUserGroups
