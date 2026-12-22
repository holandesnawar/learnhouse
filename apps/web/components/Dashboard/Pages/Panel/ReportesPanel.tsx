'use client'
/**
 * Panel → Comunidad → «Reportes» (22/12/2026): lo que alguien ha reportado en
 * los canales, los comentarios, Mensajes o Consultas. Se quita de la escuela o se
 * descarta. Apple y Google piden revisarlo pronto (24 h). Solo administradores.
 * El servidor, en apps/api/src/services/moderacion/moderacion.py.
 */
import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { getUriWithOrg } from '@services/config/config'
import { listarReportes, resolverReporte, type ListaReportes, type Reporte } from '@services/moderacion/moderacion'
import { confirmar } from '@/lib/nawar/confirmar'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import { BOTON, BOTON_PELIGRO, BOTON_TEXTO, Estado, Meta, Plegable } from './ui'

const QUE: Record<string, string> = { publicacion: 'Publicación o mensaje', comentario: 'Comentario', mensaje: 'Mensaje privado', consulta: 'Del tablón' }

function Uno({ r, orgslug, ocupado, onResolver }: { r: Reporte; orgslug: string; ocupado: boolean; onResolver: (r: Reporte, a: 'quitar' | 'descartar') => void }) {
  const pendiente = r.estado === 'pendiente'
  return (
    <article className="border-b border-[#F0F1F5] py-5 last:border-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-[#0B1020]">{r.motivo}</h3>
          <Meta className="mt-1" partes={[`Lo escribió ${r.autor}`, `Lo reporta ${r.por}`, `${r.donde} · ${QUE[r.tipo] || ''}`, haceCuanto(r.created_at)]} />
        </div>
        {pendiente ? (
          <Estado tono="ambar">Sin revisar</Estado>
        ) : (
          <Estado tono={r.estado === 'quitado' ? 'verde' : 'gris'}>
            {r.estado === 'quitado' ? 'Quitado' : 'Descartado'}
            {r.resuelto_por ? ` · ${r.resuelto_por}` : ''}
          </Estado>
        )}
      </div>
      <p className="mt-3 whitespace-pre-line break-words border-l-2 border-[#D3D8E2] pl-3 text-[14px] leading-relaxed text-[#0B1020]">{r.texto}</p>
      {r.detalle ? <p className="mt-2 text-[13.5px] text-[#4B5565]">{r.por} dice: «{r.detalle}»</p> : null}
      {pendiente ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {r.sigue ? (
            <button className={BOTON_PELIGRO} disabled={ocupado} onClick={() => onResolver(r, 'quitar')}>Quitar de la escuela</button>
          ) : (
            <span className="text-[13px] text-[#4B5565]">Ya no está en la escuela.</span>
          )}
          <button className={BOTON} disabled={ocupado} onClick={() => onResolver(r, 'descartar')}>{r.sigue ? 'Está bien, descartar' : 'Cerrar'}</button>
          {r.sigue && r.tipo !== 'mensaje' ? (
            <Link href={getUriWithOrg(orgslug, r.url)} className={BOTON_TEXTO}>{r.tipo === 'consulta' ? 'Ver la consulta' : 'Verlo en la comunidad'}</Link>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}

export default function ReportesPanel() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const [datos, setDatos] = useState<ListaReportes | null>(null)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const cargar = useCallback(async () => {
    if (!org?.id || !token) return
    try {
      setDatos(await listarReportes(org.id, token))
      setError('')
    } catch (e: any) {
      setError(e?.message || 'No se han podido cargar')
    }
  }, [org?.id, token])
  useEffect(() => { cargar() }, [cargar])

  const resolver = async (r: Reporte, accion: 'quitar' | 'descartar') => {
    if (accion === 'quitar' && !(await confirmar('¿Quitarlo de la escuela?\n\nSe borra para todos y no se puede deshacer.', { boton: 'Sí, quitarlo' }))) return
    setOcupado(true)
    try {
      setDatos(await resolverReporte(org.id, r.id, accion, token))
      toast.success(accion === 'quitar' ? 'Quitado de la escuela' : 'Reporte cerrado')
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido')
    } finally {
      setOcupado(false)
    }
  }

  if (error) return <p className="text-[14px] text-[#4B5565]">{error}</p>
  if (!datos) return <div className="flex justify-center py-20" data-cargando><Loader2 className="animate-spin text-gray-400" size={28} /></div>
  const pendientes = datos.reportes.filter((r) => r.estado === 'pendiente')
  const cerrados = datos.reportes.filter((r) => r.estado !== 'pendiente')
  const uno = (r: Reporte) => <Uno key={r.id} r={r} orgslug={org?.slug} ocupado={ocupado} onResolver={resolver} />
  return (
    <div className="max-w-3xl space-y-8">
      {pendientes.length ? <div>{pendientes.map(uno)}</div> : <p className="text-[14px] text-[#4B5565]">No hay ningún reporte sin revisar.</p>}
      {cerrados.length ? (
        <Plegable titulo="Ya revisados" recordarComo="reportes-cerrados" cifra={cerrados.length}>{cerrados.map(uno)}</Plegable>
      ) : null}
    </div>
  )
}
