'use client'
/**
 * Panel → Usuarios: todas las cuentas de la escuela (rehecha el 25/12/2026).
 *
 * La de antes era la de fábrica de LearnHouse: medio en inglés, «Eliminar» se
 * salía de la pantalla y cada fila llevaba un botón rojo de «Reiniciar
 * progreso», que borra lo que ha hecho el alumno, al lado de «Ficha». Ahora la
 * fila entera abre la ficha, y lo que pesa (reiniciar, sacar de la escuela) va
 * en «⋯» con su «¿seguro?». Cambiar el rol también pregunta: con un toque de
 * más se hacía administrador a cualquiera.
 *
 * El servidor es el de siempre (`orgs/{id}/users`), con el buscador arreglado
 * (`busca_persona`: nombre y apellidos juntos, sin tildes).
 */
import React, { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Download, MoreHorizontal, Search, X } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import Toast from '@components/Objects/StyledElements/Toast/Toast'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { FichaDeAlumno } from '@components/Dashboard/Pages/Panel/Ficha'
import { BOTON, BOTON_PELIGRO, BOTON_TEXTO, Estado, SUB, TABLA, TD, TH, type Tono } from '@components/Dashboard/Pages/Panel/ui'
import { NivelPildora } from '@components/Pages/Puntos/NivelEnFoto'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@components/ui/dropdown-menu'
import { confirmar } from '@/lib/nawar/confirmar'
import { fechaCorta, NOMBRE_ROL, nombreDeRol } from '@/lib/nawar/usuarios'
import { queryKeys } from '@/lib/query/keys'
import { getAPIUrl } from '@services/config/config'
import { getUserAvatarMediaDirectory } from '@services/media/media'
import { removeUserFromOrg, removeUsersFromOrg, updateUserRole } from '@services/organizations/orgs'
import { getAlumnosProgreso, type AlumnoProgreso } from '@services/panel/panel'
import { apiFetch } from '@services/utils/ts/requests'

const POR_PAGINA = 25
const TONO: Record<string, Tono> = { descolgado: 'rojo', nunca: 'rojo', enfriando: 'ambar', activo: 'verde' }
const CAMPO =
  'h-9 rounded-lg border border-[#E6E8EE] bg-white px-2.5 text-[13.5px] text-[#0B1020] outline-none hover:border-[#D3D8E2] focus:border-[#1F3FD0]'

export default function OrgUsers() {
  const org = useOrg() as any
  const token = (useLHSession() as any)?.data?.tokens?.access_token
  const cache = useQueryClient()
  const { isAdmin } = useAdminStatus()

  const [pagina, setPagina] = useState(1)
  const [q, setQ] = useState('')
  const [rol, setRol] = useState('')
  const [grupo, setGrupo] = useState('')
  const [sinConfirmar, setSinConfirmar] = useState(false)
  const [orden, setOrden] = useState<'desc' | 'asc'>('desc')
  const [elegidos, setElegidos] = useState<Set<number>>(new Set())
  const [ficha, setFicha] = useState<{ id: number; nombre: string } | null>(null)
  const [bajando, setBajando] = useState(false)

  const filtros = useMemo(() => {
    const p = new URLSearchParams({ sort_order: orden })
    if (q.trim()) p.set('search', q.trim())
    if (rol) p.set('role_id', rol)
    if (sinConfirmar) p.set('status', 'unverified')
    if (grupo) (p.set('usergroup_id', grupo), p.set('usergroup_filter', 'in_group'))
    return p.toString()
  }, [orden, q, rol, sinConfirmar, grupo])

  const activa = !!org?.id && !!token
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: [...queryKeys.org.users(org?.id ?? 0), pagina, filtros],
    queryFn: () => apiFetch(`${getAPIUrl()}orgs/${org.id}/users?page=${pagina}&limit=${POR_PAGINA}&${filtros}`, token),
    enabled: activa,
    staleTime: 60_000,
    placeholderData: (antes: any) => antes,
  })
  const { data: roles } = useQuery({
    queryKey: queryKeys.org.roles(org?.id),
    queryFn: () => apiFetch(`${getAPIUrl()}roles/org/${org.id}`, token),
    enabled: activa,
    staleTime: 60_000,
  })
  const { data: grupos } = useQuery({
    queryKey: queryKeys.usergroups.list(org?.id),
    queryFn: () => apiFetch(`${getAPIUrl()}usergroups/org/${org.id}?org_id=${org.id}`, token),
    enabled: activa,
    staleTime: 60_000,
  })
  // Cuántos días lleva cada alumno sin entrar: la misma lista que Progreso.
  const { data: progreso } = useQuery<AlumnoProgreso[]>({
    queryKey: ['nawar', 'alumnos-progreso', org?.id],
    queryFn: async () => {
      const r = await getAlumnosProgreso(org.id, token)
      return r.ok && r.datos ? r.datos.alumnos : []
    },
    enabled: activa && !!isAdmin,
    staleTime: 60_000,
  })
  const progresoDe = useMemo(() => new Map((progreso || []).map((a) => [a.user_id, a])), [progreso])

  const personas: any[] = data?.items || []
  const total: number = data?.total || 0
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))
  const todosALaVista = personas.length > 0 && personas.every((p) => elegidos.has(p.user.id))

  const cambiar = (fn: () => void) => {
    fn()
    setPagina(1)
    setElegidos(new Set())
  }
  const refrescar = () => cache.invalidateQueries({ queryKey: queryKeys.org.users(org.id) })
  const nombreDe = (u: any) => `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.username

  const ponerRol = async (p: any, uuid: string) => {
    const nuevo = (roles || []).find((r: any) => r.role_uuid === uuid)
    if (!nuevo || uuid === p.role.role_uuid) return
    const n = nombreDe(p.user)
    const info = NOMBRE_ROL[nuevo.name]
    const ok = await confirmar(`${n} pasará a ser ${nombreDeRol(nuevo.name)}. ${info?.que ?? ''}`, { boton: 'Cambiar el rol' })
    if (!ok) return
    const aviso = toast.loading('Cambiando el rol…')
    const res = await updateUserRole(org.id, p.user.id, uuid, token)
    if (res.status === 200) {
      refrescar()
      toast.success(`${n} ya es ${nombreDeRol(nuevo.name)}`, { id: aviso })
    } else toast.error('No se ha podido cambiar el rol', { id: aviso })
  }

  const reiniciar = async (p: any) => {
    const n = nombreDe(p.user)
    const ok = await confirmar(
      `¿Reiniciar el progreso de ${n}? Se borra TODO lo que ha hecho: las clases terminadas, la racha y los ejercicios. Sus notas se quedan. No se puede deshacer.`,
      { boton: 'Sí, borrarlo', peligro: true }
    )
    if (!ok) return
    const aviso = toast.loading('Reiniciando…')
    const res = await fetch(`${getAPIUrl()}student/admin/reset/${p.user.id}?org_id=${org.id}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => null)
    if (res?.ok) {
      refrescar()
      cache.invalidateQueries({ queryKey: ['nawar', 'alumnos-progreso', org.id] })
      toast.success('Progreso reiniciado', { id: aviso })
    } else toast.error('No se ha podido reiniciar', { id: aviso })
  }

  const sacar = async (ids: number[], quien: string) => {
    const ok = await confirmar(`¿Sacar de la escuela? ${quien} no podrá entrar más. Sus pagos y facturas no se tocan.`, { boton: 'Sacar', peligro: true })
    if (!ok) return
    const aviso = toast.loading('Sacando…')
    const res = ids.length === 1 ? await removeUserFromOrg(org.id, ids[0], token) : await removeUsersFromOrg(org.id, ids, token)
    if (res.status === 200) {
      setElegidos(new Set())
      refrescar()
      toast.success('Hecho', { id: aviso })
    } else toast.error('No se ha podido', { id: aviso })
  }

  const bajarLista = async () => {
    setBajando(true)
    try {
      const res = await fetch(`${getAPIUrl()}orgs/${org.id}/users/export?${filtros}`, { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error()
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement('a')
      a.href = url
      a.download = `usuarios-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('No se ha podido descargar la lista')
    } finally {
      setBajando(false)
    }
  }

  const conFiltros = !!(q || rol || grupo || sinConfirmar)

  const menu = (p: any) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`Más acciones de ${nombreDe(p.user)}`} className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[#6B7384] hover:text-[#0B1020]">
          <MoreHorizontal size={18} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[210px]">
        {isAdmin ? <DropdownMenuItem onSelect={() => setFicha({ id: p.user.id, nombre: nombreDe(p.user) })}>Ver su ficha</DropdownMenuItem> : null}
        <DropdownMenuItem onSelect={() => reiniciar(p)} className="text-[#C8322B] focus:text-[#A32620]">
          Reiniciar su progreso
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => sacar([p.user.id], nombreDe(p.user))} className="text-[#C8322B] focus:text-[#A32620]">
          Sacar de la escuela
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
  const quien = (p: any) => (
    <span className="flex items-center gap-3 min-w-0">
      <AvatarPersona nombre={nombreDe(p.user)} src={p.user.avatar_image ? getUserAvatarMediaDirectory(p.user.user_uuid, p.user.avatar_image) : null} size={34} />
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 text-[14px] font-medium text-[#0B1020]">
          <span className="truncate">{nombreDe(p.user)}</span>
          <NivelPildora userId={p.user.id} corto />
        </span>
        <span className={`${SUB} truncate`}>{p.user.email}</span>
      </span>
    </span>
  )
  const enLaEscuela = (p: any) => {
    const a = progresoDe.get(p.user.id)
    return (
      <>
        {a ? <Estado tono={TONO[a.estado.id] ?? 'gris'}>{a.estado.texto}</Estado> : p.user.last_login_at ? <span className="text-[13px] text-[#4B5565]">Entró el {fechaCorta(p.user.last_login_at)}</span> : <span className="text-[13px] text-[#8A93A3]">—</span>}
        {!p.user.email_verified ? <span className={SUB}>Correo sin confirmar</span> : null}
      </>
    )
  }
  const selRol = (p: any) => (
    <select value={p.role.role_uuid} onChange={(e) => ponerRol(p, e.target.value)} disabled={!roles} aria-label={`Rol de ${nombreDe(p.user)}`} className={`${CAMPO} h-8 max-w-[150px]`}>
      {(roles || [p.role]).map((r: any) => (
        <option key={r.role_uuid} value={r.role_uuid}>
          {nombreDeRol(r.name)}
        </option>
      ))}
    </select>
  )

  return (
    <div>
      <Toast></Toast>
      <div className="flex flex-wrap items-center gap-2">
        <label className={`${CAMPO} flex items-center gap-2 w-full sm:w-[300px]`}>
          <Search size={15} className="text-[#8A93A3] shrink-0" />
          <input value={q} onChange={(e) => cambiar(() => setQ(e.target.value))} placeholder="Buscar por nombre o correo" aria-label="Buscar por nombre o correo" className="min-w-0 flex-1 bg-transparent outline-none" />
          {q ? (
            <button type="button" aria-label="Borrar" onClick={() => cambiar(() => setQ(''))}>
              <X size={14} className="text-[#8A93A3]" />
            </button>
          ) : null}
        </label>
        <select value={rol} onChange={(e) => cambiar(() => setRol(e.target.value))} aria-label="Rol" className={CAMPO}>
          <option value="">Todos los roles</option>
          {(roles || []).map((r: any) => (
            <option key={r.id} value={r.id}>
              {nombreDeRol(r.name)}
            </option>
          ))}
        </select>
        <select value={grupo} onChange={(e) => cambiar(() => setGrupo(e.target.value))} aria-label="Grupo" className={`${CAMPO} max-w-[190px]`}>
          <option value="">Todos los grupos</option>
          {(grupos || []).map((g: any) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 h-9 px-1 text-[13.5px] text-[#4B5565] cursor-pointer">
          <input type="checkbox" checked={sinConfirmar} onChange={(e) => cambiar(() => setSinConfirmar(e.target.checked))} className="w-4 h-4 accent-[#0B1020]" />
          Correo sin confirmar
        </label>
        <span className="ml-auto text-[13px] text-[#6B7384] tabular-nums">{data ? `${total} ${total === 1 ? 'persona' : 'personas'}` : ''}</span>
        <button type="button" onClick={bajarLista} disabled={bajando || !total} className={BOTON}>
          <Download size={14} />
          Descargar lista
        </button>
      </div>

      {elegidos.size ? (
        <div className="mt-3 flex items-center gap-3 border-y border-[#E6E8EE] py-2">
          <span className="text-[13.5px] text-[#0B1020]">{elegidos.size === 1 ? 'Una persona elegida' : `${elegidos.size} personas elegidas`}</span>
          <button type="button" onClick={() => setElegidos(new Set())} className={BOTON_TEXTO}>
            Quitar la selección
          </button>
          <button type="button" onClick={() => sacar(Array.from(elegidos), elegidos.size === 1 ? 'Esta persona' : `${elegidos.size} personas`)} className={`${BOTON_PELIGRO} ml-auto`}>
            Sacar de la escuela
          </button>
        </div>
      ) : null}

      {!data ? (
        isError ? (
          <p className="mt-8 text-[14px] text-[#4B5565]">
            No se han podido cargar los usuarios.{' '}
            <button type="button" onClick={() => refetch()} className="font-medium text-[#1F3FD0] hover:underline">
              Reintentar
            </button>
          </p>
        ) : (
          <div data-cargando className="mt-4 animate-pulse">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 border-t border-[#F0F1F5] py-3">
                <span className="h-[34px] w-[34px] rounded-full bg-[#EEF0F4]" />
                <span className="h-3 w-44 rounded bg-[#EEF0F4]" />
              </div>
            ))}
          </div>
        )
      ) : !personas.length ? (
        <p className="mt-8 text-[14px] text-[#4B5565]">
          Nadie encaja con eso.{' '}
          {conFiltros ? (
            <button type="button" onClick={() => cambiar(() => (setQ(''), setRol(''), setGrupo(''), setSinConfirmar(false)))} className="font-medium text-[#1F3FD0] hover:underline">
              Quitar los filtros
            </button>
          ) : null}
        </p>
      ) : (
        <div className={`mt-4 transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
          {/* Ordenador */}
          <table className={`${TABLA} hidden lg:table`}>
            <thead>
              <tr>
                <th className={`${TH} w-9`}>
                  <input
                    type="checkbox"
                    aria-label="Elegir a todos los de esta página"
                    checked={todosALaVista}
                    onChange={() => setElegidos(todosALaVista ? new Set() : new Set(personas.map((p) => p.user.id)))}
                    className="w-4 h-4 accent-[#0B1020] align-middle"
                  />
                </th>
                <th className={TH}>Persona</th>
                <th className={TH}>Rol</th>
                <th className={TH}>Grupos</th>
                <th className={TH}>
                  <button type="button" onClick={() => cambiar(() => setOrden(orden === 'desc' ? 'asc' : 'desc'))} className="inline-flex items-center gap-1 hover:text-[#0B1020]">
                    Alta {orden === 'desc' ? <ArrowDown size={12} /> : <ArrowUp size={12} />}
                  </button>
                </th>
                <th className={TH}>En la escuela</th>
                <th className={TH} aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {personas.map((p) => (
                <tr key={p.user.id}>
                  <td className={TD}>
                    <input
                      type="checkbox"
                      aria-label={`Elegir a ${nombreDe(p.user)}`}
                      checked={elegidos.has(p.user.id)}
                      onChange={() => {
                        const s = new Set(elegidos)
                        if (!s.delete(p.user.id)) s.add(p.user.id)
                        setElegidos(s)
                      }}
                      className="w-4 h-4 accent-[#0B1020] align-middle"
                    />
                  </td>
                  <td className={`${TD} max-w-[300px]`}>
                    {isAdmin ? (
                      <button type="button" onClick={() => setFicha({ id: p.user.id, nombre: nombreDe(p.user) })} className="block max-w-full text-left hover:opacity-75 transition-opacity">
                        {quien(p)}
                      </button>
                    ) : (
                      quien(p)
                    )}
                  </td>
                  <td className={TD}>{selRol(p)}</td>
                  <td className={`${TD} max-w-[220px] text-[13px] text-[#4B5565]`}>{(p.usergroups || []).map((g: any) => g.name).join(' · ') || <span className="text-[#8A93A3]">Ninguno</span>}</td>
                  <td className={`${TD} text-[13px] text-[#4B5565] whitespace-nowrap`}>{fechaCorta(p.joined_at)}</td>
                  <td className={TD}>{enLaEscuela(p)}</td>
                  <td className={`${TD} pr-0 text-right`}>{menu(p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {/* Móvil y tableta */}
          <ul className="lg:hidden border-t border-[#E6E8EE]">
            {personas.map((p) => (
              <li key={p.user.id} className="border-b border-[#F0F1F5] py-3">
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => isAdmin && setFicha({ id: p.user.id, nombre: nombreDe(p.user) })} className="min-w-0 flex-1 text-left">
                    {quien(p)}
                  </button>
                  {menu(p)}
                </div>
                <div className="mt-2 pl-[46px] flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  {selRol(p)}
                  <span>{enLaEscuela(p)}</span>
                </div>
                {(p.usergroups || []).length ? <p className={`${SUB} mt-1.5 pl-[46px]`}>{p.usergroups.map((g: any) => g.name).join(' · ')}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      )}

      {total > POR_PAGINA ? (
        <div className="mt-4 flex items-center justify-end gap-2 text-[13px] text-[#4B5565]">
          <span className="mr-1 tabular-nums">
            Página {pagina} de {paginas}
          </span>
          <button type="button" onClick={() => (setPagina(pagina - 1), setElegidos(new Set()))} disabled={pagina === 1} className={BOTON}>
            Anterior
          </button>
          <button type="button" onClick={() => (setPagina(pagina + 1), setElegidos(new Set()))} disabled={pagina >= paginas} className={BOTON}>
            Siguiente
          </button>
        </div>
      ) : null}
      {ficha ? <FichaDeAlumno userId={ficha.id} nombre={ficha.nombre} onClose={() => setFicha(null)} /> : null}
    </div>
  )
}
