'use client'
/**
 * «Reportar» y «Bloquear» lo que escribe otra persona (22/12/2026). Lo exigen
 * Apple y Google en una app donde la gente se escribe; vale igual en la web.
 * El servidor, en apps/api/src/services/moderacion/moderacion.py.
 *
 * - `puedeReportar(autorId)`: lo de otro. A los administradores no les sale:
 *   ya lo pueden borrar.
 * - `puedeBloquear(autorId)`: el equipo no bloquea (tiene que ver para moderar).
 * - `<MenuModeracion …/>`: el botón «⋯» para los sitios sin menú propio.
 */
import React from 'react'
import toast from 'react-hot-toast'
import { Flag, MoreHorizontal, UserX } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@components/ui/dropdown-menu'
import { bloquear as pedirBloqueo, reportar as mandarReporte, type TipoReporte } from '@services/moderacion/moderacion'
import { confirmar } from '@/lib/nawar/confirmar'
import { abrirReporte } from './VentanaReportar'

export type Persona = { id?: number | null; nombre: string }

export function useModeracion() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const queryClient = useQueryClient()
  const { isAdmin, isStaff } = (useAdminStatus() as any) || {}
  const token = session?.data?.tokens?.access_token as string | undefined
  const yo = session?.data?.user?.id as number | undefined
  const orgId = org?.id as number | undefined

  const deOtro = (id?: number | null) => !!token && !!yo && !!orgId && !!id && Number(id) !== Number(yo)
  const puedeReportar = (id?: number | null) => deOtro(id) && !isAdmin
  const puedeBloquear = (id?: number | null) => deOtro(id) && !isAdmin && !isStaff

  /** Todo lo escrito por personas se vuelve a pedir: ya no trae lo suyo. */
  const refrescar = () => { queryClient.invalidateQueries() }

  /** Devuelve true si además se ha bloqueado a la persona. */
  const reportar = async (que: { tipo: TipoReporte; objeto: string | number; texto?: string; autor: Persona; conBloquear?: boolean }): Promise<boolean> => {
    const r = await abrirReporte({
      nombre: que.autor.nombre,
      texto: (que.texto || '').slice(0, 200),
      conBloquear: que.conBloquear !== false && (que.tipo === 'consulta' ? !isAdmin && !isStaff : puedeBloquear(que.autor.id)),
    })
    if (!r || !token || !orgId) return false
    try {
      const res = await mandarReporte(orgId, { tipo: que.tipo, objeto: String(que.objeto), ...r }, token)
      toast.success(res.bloqueada ? `Gracias. Lo revisamos, y ya no verás lo de ${que.autor.nombre}.` : 'Gracias por avisar. Lo revisa el equipo.')
      if (res.aviso) toast(res.aviso)
      if (res.bloqueada) refrescar()
      return res.bloqueada
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido enviar')
      return false
    }
  }

  const bloquear = async (p: Persona): Promise<boolean> => {
    if (!p.id || !token || !orgId) return false
    const ok = await confirmar(
      `¿Bloquear a ${p.nombre}?\n\nDejarás de ver lo que escribe en la comunidad y no podrá escribirte. No se le avisa. Puedes desbloquear a la persona en Mi cuenta.`,
      { boton: 'Sí, bloquear' }
    )
    if (!ok) return false
    try {
      await pedirBloqueo(orgId, Number(p.id), token)
      toast.success(`Ya no verás lo de ${p.nombre}`)
      refrescar()
      return true
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido bloquear')
      return false
    }
  }

  /** Una consulta del tablón: el navegador no sabe de quién es, lo busca el
   *  servidor. `propia` = la hizo este navegador. */
  const puedeReportarConsulta = (propia: boolean) => !!token && !!orgId && !isAdmin && !propia

  return { puedeReportar, puedeReportarConsulta, puedeBloquear, reportar, bloquear }
}

/** El «⋯» con Reportar y Bloquear. No sale si no hay nada que ofrecer. */
export function MenuModeracion({
  tipo,
  objeto,
  texto,
  autor,
  onBloqueada,
  className = '',
}: {
  tipo: TipoReporte
  objeto: string | number
  texto?: string
  autor: Persona
  onBloqueada?: () => void
  className?: string
}) {
  const m = useModeracion()
  if (!m.puedeReportar(autor.id)) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="Más opciones" title="Más opciones" className={`shrink-0 p-1.5 text-[#A3ABBD] transition-colors hover:text-[#0B1020] ${className}`}>
          <MoreHorizontal size={18} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem className="py-2.5 text-[14.5px]" onClick={async () => { if (await m.reportar({ tipo, objeto, texto, autor })) onBloqueada?.() }}>
          <Flag className="mr-2 h-4 w-4" /> Reportar
        </DropdownMenuItem>
        {m.puedeBloquear(autor.id) ? (
          <DropdownMenuItem className="py-2.5 text-[14.5px] text-red-600 focus:text-red-700" onClick={async () => { if (await m.bloquear(autor)) onBloqueada?.() }}>
            <UserX className="mr-2 h-4 w-4 shrink-0" /> <span className="truncate">Bloquear a {autor.nombre}</span>
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
