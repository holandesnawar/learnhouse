'use client'

/**
 * La pausa de la formación, en la ficha del alumno (03/12/2026; solo
 * administradores). Una vez por alumno y 61 días como mucho: mientras dura,
 * las clases en directo se le cierran (también la sala) y la formación sigue
 * abierta; su camino de 16 semanas y sus 6 meses se alargan lo que dure.
 * Lo explica `apps/api/src/services/panel/pausa_formacion.py`.
 */

import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { confirmar } from '@lib/nawar/confirmar'
import {
  getPausa,
  guardarWhatsappPausa,
  ponerPausa,
  terminarPausa,
  type VerPausa,
} from '@services/panel/panel'
import { BOTON, BOTON_PRINCIPAL, BOTON_TEXTO, ENLACE } from './ui'

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

function dia(iso: string): string {
  const [y, m, d] = (iso || '').split('-').map(Number)
  if (!y || !m || !d) return '—'
  return `${d} ${MESES[m - 1]} ${y}`
}

function masDias(iso: string, n: number): string {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

function diasEntre(desde: string, hasta: string): number {
  if (!desde || !hasta) return 0
  const a = new Date(`${desde}T12:00:00Z`).getTime()
  const b = new Date(`${hasta}T12:00:00Z`).getTime()
  return b < a ? 0 : Math.round((b - a) / 86400000) + 1
}

const CAMPO = 'w-full rounded-lg border border-[#E6E8EE] bg-white px-3 py-2 text-[13.5px] text-[#0B1020] focus:outline-none focus:ring-2 focus:ring-[#1D0084]/15'

export default function PausaFormacionFicha({
  orgId,
  userId,
  token,
  nombre,
  onCambio,
}: {
  orgId?: number
  userId: number
  token: string
  nombre: string
  /** Tras ponerla o terminarla: que la ficha relea el camino. */
  onCambio?: () => void
}) {
  const [v, setV] = useState<VerPausa | null>(null)
  const [error, setError] = useState('')
  const [editando, setEditando] = useState(false)
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [motivo, setMotivo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [wa, setWa] = useState<string | null>(null)

  async function leer() {
    if (!orgId || !userId) return
    const r = await getPausa(orgId, userId, token)
    if (r.ok && r.datos) setV(r.datos)
    else setError(r.error || 'No se ha podido leer')
  }
  useEffect(() => {
    leer()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, userId])

  if (!orgId) return null
  if (!v) return <p className="text-[12.5px] text-[#8A93A3]">{error || 'Cargando…'}</p>

  const p = v.pausa
  const dias = diasEntre(desde, hasta)

  function abrir() {
    if (p && (p.estado === 'activa' || p.estado === 'programada')) {
      setDesde(p.desde)
      setHasta(p.hasta)
      setMotivo(p.motivo)
    } else {
      setDesde(v!.hoy)
      setHasta(masDias(v!.hoy, 29))
      setMotivo('')
    }
    setEditando(true)
  }

  async function guardar() {
    if (!orgId) return
    setGuardando(true)
    const r = await ponerPausa(orgId, userId, { desde, hasta, motivo }, token)
    setGuardando(false)
    if (!r.ok || !r.datos) {
      toast.error(r.error || 'No se ha podido guardar')
      return
    }
    setV(r.datos)
    setEditando(false)
    toast.success('Pausa guardada')
    onCambio?.()
  }

  async function terminar() {
    if (!orgId || !p) return
    const aun = p.estado === 'programada' || p.desde === v!.hoy
    const ok = await confirmar(
      aun
        ? `¿Quitar la pausa de ${nombre}? Como aún no la ha usado, podrá pausar otra vez más adelante.`
        : `¿Terminar ya la pausa de ${nombre}? Vuelve a tener las clases en directo desde hoy. Ya no podrá pausar otra vez.`,
      { boton: aun ? 'Quitar la pausa' : 'Terminar la pausa' },
    )
    if (!ok) return
    const r = await terminarPausa(orgId, userId, token)
    if (!r.ok || !r.datos) {
      toast.error(r.error || 'No se ha podido hacer')
      return
    }
    setV(r.datos)
    toast.success(aun ? 'Pausa quitada' : 'Pausa terminada')
    onCambio?.()
  }

  async function guardarWa() {
    if (!orgId || wa === null) return
    const r = await guardarWhatsappPausa(orgId, wa, token)
    if (!r.ok || !r.datos) {
      toast.error(r.error || 'No se ha podido guardar')
      return
    }
    setV({ ...v!, whatsapp: r.datos.whatsapp })
    setWa(null)
    toast.success('WhatsApp guardado')
  }

  return (
    <div className="space-y-2.5 text-[13.5px] text-[#0B1020]">
      {editando ? (
        <div className="space-y-2.5 rounded-[10px] border border-[#E6E8EE] bg-[#F7F8FA] p-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="block text-[12px] text-[#4B5565] mb-1">Primer día</span>
              <input
                type="date"
                value={desde}
                disabled={p?.estado === 'activa'}
                onChange={(e) => setDesde(e.target.value)}
                className={`${CAMPO} disabled:opacity-60`}
              />
            </label>
            <label className="block">
              <span className="block text-[12px] text-[#4B5565] mb-1">Último día</span>
              <input type="date" value={hasta} min={desde} onChange={(e) => setHasta(e.target.value)} className={CAMPO} />
            </label>
          </div>
          <p className={`text-[12.5px] ${dias > v.max_dias ? 'text-[#C8322B]' : 'text-[#4B5565]'}`}>
            {dias ? `${dias} ${dias === 1 ? 'día' : 'días'}` : 'Elige las dos fechas'} · como mucho {v.max_dias} (2 meses)
          </p>
          <label className="block">
            <span className="block text-[12px] text-[#4B5565] mb-1">Motivo (solo lo ve el equipo)</span>
            <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Viaje, trabajo, salud…" className={CAMPO} />
          </label>
          <p className="text-[12.5px] leading-relaxed text-[#4B5565]">
            Mientras dure no podrá entrar a las clases en directo ni a la sala (la formación sigue abierta). Su camino de 16
            semanas y sus 6 meses se alargan lo que dure. Las cuotas de un pago a plazos se siguen cobrando.
          </p>
          <div className="flex flex-wrap gap-2">
            <button onClick={guardar} disabled={guardando || !dias || dias > v.max_dias} className={`${BOTON_PRINCIPAL} disabled:opacity-50`}>
              {guardando ? 'Guardando…' : 'Guardar la pausa'}
            </button>
            <button onClick={() => setEditando(false)} className={BOTON_TEXTO}>
              Cancelar
            </button>
          </div>
        </div>
      ) : p && p.estado === 'activa' ? (
        <div className="space-y-2">
          <p>
            <span className="font-medium">En pausa</span> hasta el {dia(p.hasta)}
            <span className="text-[#8A93A3]"> · desde el {dia(p.desde)}, {p.dias} días</span>
          </p>
          {p.motivo ? <p className="text-[#4B5565]">{p.motivo}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button onClick={abrir} className={BOTON}>
              Cambiar el final
            </button>
            <button onClick={terminar} className={BOTON_TEXTO}>
              Terminar ya
            </button>
          </div>
        </div>
      ) : p && p.estado === 'programada' ? (
        <div className="space-y-2">
          <p>
            <span className="font-medium">Pausa programada</span> del {dia(p.desde)} al {dia(p.hasta)}
            <span className="text-[#8A93A3]"> · {p.dias} días</span>
          </p>
          {p.motivo ? <p className="text-[#4B5565]">{p.motivo}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button onClick={abrir} className={BOTON}>
              Cambiar
            </button>
            <button onClick={terminar} className={BOTON_TEXTO}>
              Quitar
            </button>
          </div>
        </div>
      ) : p ? (
        <p className="text-[#4B5565]">
          Ya tuvo su pausa: del {dia(p.desde)} al {dia(p.hasta)} ({p.dias} días). Solo se puede pausar una vez.
        </p>
      ) : (
        <div className="space-y-1.5">
          <button onClick={abrir} className={BOTON}>
            Pausar la formación
          </button>
          <p className="text-[12.5px] text-[#8A93A3]">Una vez y como mucho 2 meses. Se le cierran las clases en directo.</p>
        </div>
      )}

      <div className="pt-1 text-[12.5px] text-[#4B5565]">
        {wa === null ? (
          <p>
            WhatsApp del aviso al alumno:{' '}
            {v.whatsapp ? <span className="tabular-nums text-[#0B1020]">+{v.whatsapp}</span> : <span className="text-[#C8322B]">sin poner</span>}{' '}
            ·{' '}
            <button onClick={() => setWa(v.whatsapp ? `+${v.whatsapp}` : '')} className={ENLACE}>
              Cambiar
            </button>
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={wa}
              onChange={(e) => setWa(e.target.value)}
              placeholder="+31 6 12345678"
              className={`${CAMPO} max-w-[200px]`}
            />
            <button onClick={guardarWa} className={BOTON}>
              Guardar
            </button>
            <button onClick={() => setWa(null)} className={BOTON_TEXTO}>
              Cancelar
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
