'use client'
/**
 * El marcador «Guardar» de una publicación (04/12/2026, EN PRUEBAS, estilo
 * Circle). Lo guardado sale en el icono de Guardado de la barra de arriba.
 * Solo sale a quien ve lo nuevo.
 */
import React, { useState } from 'react'
import toast from 'react-hot-toast'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { alternarGuardado, useGuardados, useLoNuevo } from '@services/novedades/novedades'
import { BookmarkSimple } from '@phosphor-icons/react'

export default function BotonGuardar({
  refId,
  titulo,
  extracto,
  url,
  conTexto = false,
}: {
  refId: string
  titulo: string
  extracto?: string
  /** Ruta de la escuela, sin el nombre de la escuela delante. */
  url: string
  conTexto?: boolean
}) {
  const nuevo = useLoNuevo()
  if (!nuevo) return null
  return <Boton refId={refId} titulo={titulo} extracto={extracto} url={url} conTexto={conTexto} />
}

function Boton({ refId, titulo, extracto, url, conTexto }: { refId: string; titulo: string; extracto?: string; url: string; conTexto?: boolean }) {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token as string | undefined
  const { guardados, mutate } = useGuardados()
  const [ocupado, setOcupado] = useState(false)
  const guardado = !!(guardados || []).find((g) => g.tipo === 'post' && g.ref === refId)

  const alternar = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!token || !org?.id || ocupado) return
    setOcupado(true)
    const r = await alternarGuardado(org.id, { tipo: 'post', ref: refId, titulo, extracto: (extracto || '').slice(0, 280), url }, token)
    setOcupado(false)
    if (!r.ok) return toast.error(r.error || 'No se ha podido guardar')
    toast.success(r.datos?.guardado ? 'Guardada en Guardado' : 'Quitada de Guardado')
    mutate()
  }

  return (
    <button
      type="button"
      onClick={alternar}
      title={guardado ? 'Quitar de Guardado' : 'Guardar'}
      aria-label={guardado ? 'Quitar de Guardado' : 'Guardar'}
      aria-pressed={guardado}
      className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium transition-colors ${
        guardado ? 'text-[#0B1020]' : 'text-[#5A6480] hover:text-[#0B1020] hover:bg-[#F3F5F9]'
      }`}
    >
      <BookmarkSimple size={16} weight={guardado ? 'fill' : 'regular'} />
      {conTexto ? (guardado ? 'Guardada' : 'Guardar') : null}
    </button>
  )
}
