'use client'

/**
 * «Parar acceso» en la ficha del alumno (17/12/2026; solo administradores).
 * Le cierra la formación y las clases en directo (la comunidad y los mensajes
 * siguen abiertos) y se elige si se le avisa por correo o no. Se deshace con
 * «Volver a abrir». Lo explica `apps/api/src/services/panel/acceso_cerrado.py`.
 */

import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { abrirAcceso, getAccesoParado, pararAcceso, type AccesoParado } from '@services/panel/panel'
import { confirmar } from '@lib/nawar/confirmar'
import { BOTON, BOTON_TEXTO } from './ui'

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

function dia(iso?: string): string {
  const d = iso ? new Date(iso) : null
  if (!d || isNaN(d.getTime())) return ''
  return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`
}

export default function PararAcceso({
  orgId,
  userId,
  token,
  nombre,
}: {
  orgId?: number
  userId: number
  token: string
  nombre: string
}) {
  const [v, setV] = useState<AccesoParado | null>(null)
  const [abierto, setAbierto] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [avisar, setAvisar] = useState(false)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!orgId || !userId) return
    getAccesoParado(orgId, userId, token).then((r) => r.ok && r.datos && setV(r.datos))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, userId])

  if (!orgId || !v) return null

  async function parar() {
    if (!orgId) return
    setGuardando(true)
    const r = await pararAcceso(orgId, userId, { motivo, avisar }, token)
    setGuardando(false)
    if (!r.ok || !r.datos) {
      toast.error(r.error || 'No se ha podido parar el acceso')
      return
    }
    setV(r.datos)
    setAbierto(false)
    if (avisar && !r.datos.avisado) toast.error('Acceso parado, pero el correo no ha salido')
    else toast.success(avisar ? 'Acceso parado y aviso enviado' : 'Acceso parado, sin avisarle')
  }

  async function reabrir() {
    if (!orgId) return
    const ok = await confirmar(`¿Volver a abrir el acceso de ${nombre}? Vuelve a ver la formación y las clases en directo.`, {
      boton: 'Volver a abrir',
      peligro: false,
    })
    if (!ok) return
    const r = await abrirAcceso(orgId, userId, token)
    if (!r.ok || !r.datos) {
      toast.error(r.error || 'No se ha podido abrir')
      return
    }
    setV(r.datos)
    toast.success('Acceso abierto otra vez')
  }

  if (v.cerrado) {
    return (
      <div className="space-y-1.5">
        <p className="text-[13.5px] font-semibold text-[#B42318]">Acceso parado</p>
        <p className="text-[12.5px] leading-relaxed text-[#4B5565]">
          Desde el {dia(v.at)}
          {v.por ? `, por ${v.por}` : ''}. {v.avisado ? 'Se le avisó por correo.' : 'Sin avisarle.'}
          {v.motivo ? ` Motivo: ${v.motivo}.` : ''} No ve la formación ni las clases en directo; la comunidad y los mensajes, sí.
        </p>
        <button onClick={reabrir} className={BOTON_TEXTO}>
          Volver a abrir el acceso
        </button>
      </div>
    )
  }

  if (!abierto) {
    return (
      <button onClick={() => setAbierto(true)} className={`${BOTON} !text-[#B42318]`}>
        Parar acceso
      </button>
    )
  }

  return (
    <div className="space-y-2.5 rounded-lg border border-[#E6E8EE] p-3">
      <p className="text-[12.5px] leading-relaxed text-[#4B5565]">
        {nombre} deja de ver la formación y las clases en directo. La comunidad y los mensajes siguen abiertos. Se puede deshacer.
      </p>
      <input
        value={motivo}
        onChange={(e) => setMotivo(e.target.value)}
        placeholder="Motivo (opcional): devolución, impago…"
        className="w-full rounded-lg border border-[#E6E8EE] bg-white px-3 py-2 text-[13.5px] text-[#0B1020] focus:outline-none focus:ring-2 focus:ring-[#1D0084]/15"
      />
      <label className="flex items-start gap-2 text-[13px] text-[#0B1020]">
        <input type="checkbox" checked={avisar} onChange={(e) => setAvisar(e.target.checked)} className="mt-0.5" />
        <span>
          Avisarle por correo
          <span className="block text-[12px] text-[#8A93A3]">
            {avisar ? 'Le llega «Tu acceso a la formación se ha cerrado», con el motivo si lo pones.' : 'No le llega nada: lo verá al entrar.'}
          </span>
        </span>
      </label>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={parar}
          disabled={guardando}
          className="inline-flex items-center rounded-lg bg-[#B42318] px-3 py-2 text-[13px] font-semibold text-white hover:bg-[#9a1e14] disabled:opacity-60"
        >
          {guardando ? 'Parando…' : avisar ? 'Parar y avisarle' : 'Parar sin avisar'}
        </button>
        <button onClick={() => setAbierto(false)} className={BOTON_TEXTO}>
          Cancelar
        </button>
      </div>
    </div>
  )
}
