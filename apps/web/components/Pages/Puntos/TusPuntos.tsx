'use client'
import React from 'react'
import useSWR from 'swr'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { diaLargo, misPuntos, type MisPuntos } from '@services/puntos/puntos'

/**
 * Los puntos del alumno (29/11/2026, en pruebas: solo lo ven los
 * administradores y las cuentas de «Lo ven en pruebas»; el servidor contesta
 * `ve: false` a todos los demás y aquí no se pinta nada).
 *
 * - `TarjetaPuntos`: una tarjeta pequeña en la columna derecha del Inicio.
 * - `SeccionPuntos`: en Mi progreso, el nivel, los puntos del mes, las
 *   papeletas del sorteo, cómo se ganan y lo que ya ha sumado.
 */
/** `undefined` mientras carga; `{ve:false}` si no lo ve. */
export function usePuntosEstado() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const { data } = useSWR(org?.id && token ? ['puntos', org.id] : null, async () => {
    const r = await misPuntos(org.id, token)
    return r.ok ? (r.datos as MisPuntos) : ({ ve: false } as MisPuntos)
  })
  return data
}

export function usePuntos() {
  const data = usePuntosEstado()
  return data && data.ve ? data : null
}

const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }

function BarraNivel({ p }: { p: Extract<MisPuntos, { ve: true }> }) {
  const n = p.nivel
  const tramo = n.hasta ? n.hasta - n.desde : 1
  const pct = n.hasta ? Math.min(100, Math.round(((p.puntos_total - n.desde) / tramo) * 100)) : 100
  return (
    <div>
      <div className="flex items-baseline justify-between text-[13px]">
        <span className="font-semibold text-[#0B1033]">{n.nombre}</span>
        <span className="text-[#6B7280]">{n.siguiente ? `${n.faltan} para ${n.siguiente}` : 'Nivel más alto'}</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#EEF2FA]">
        <div className="h-full rounded-full bg-[#0b2da0]" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function TarjetaPuntos({ orgslug }: { orgslug?: string }) {
  const p = usePuntos()
  if (!p) return null
  return (
    <a href="/logros" className="block rounded-2xl border border-[#E4E8F2] bg-white p-4 hover:border-[#C9D3EA]">
      <div className="flex items-baseline justify-between">
        <p className="text-[14.5px] font-semibold text-[#0B1033]">Tus puntos de {p.mes_nombre.split(' ')[0]}</p>
        {p.pruebas ? <span className="text-[11.5px] text-[#9CA3AF]">en pruebas</span> : null}
      </div>
      <p className="mt-1 text-[28px] font-semibold leading-none text-[#0B1033]" style={POPPINS}>
        {p.puntos_mes}
      </p>
      <p className="mt-2 text-[13px] leading-snug text-[#4B5563]">
        {p.papeletas === 1 ? '1 papeleta' : `${p.papeletas} papeletas`} para el sorteo del {diaLargo(p.sorteo_el)} · te faltan {p.para_la_siguiente} para la siguiente
      </p>
      <div className="mt-3">
        <BarraNivel p={p} />
      </div>
    </a>
  )
}

/** En Mi progreso (29/11/2026): ya no el bloque entero, una línea que lleva a
 * «Logros», donde está todo (ranking, sorteo, niveles). */
export function SeccionPuntos() {
  const p = usePuntos()
  if (!p) return null
  const n = p.nivel
  const pct = n.hasta ? Math.min(100, Math.round(((p.puntos_total - n.desde) / (n.hasta - n.desde)) * 100)) : 100
  return (
    <a
      id="puntos"
      href="/logros"
      className="group flex scroll-mt-20 items-center gap-4 rounded-2xl border border-[#E4E8F2] bg-white p-4 hover:border-[#C9D3EA] sm:p-5"
    >
      <span
        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[18px] font-bold text-white"
        style={{ background: '#0b2da0', boxShadow: '0 0 0 4px #E3EBFA', ...POPPINS }}
      >
        {n.numero}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-[#0B1033]">
          Nivel {n.numero} · {n.nombre} <span className="font-normal text-[#8A91AD]">· {p.puntos_total} puntos</span>
        </span>
        <span className="mt-1.5 block h-1.5 max-w-[320px] overflow-hidden rounded-full bg-[#EEF2FA]">
          <span className="block h-full rounded-full bg-[#0b2da0]" style={{ width: `${pct}%` }} />
        </span>
        <span className="mt-1.5 block text-[13px] text-[#5B6382]">
          {n.siguiente ? `${n.faltan} para ${n.siguiente}` : 'El nivel más alto'} · {p.papeletas === 1 ? '1 papeleta' : `${p.papeletas} papeletas`} para el sorteo
        </span>
      </span>
      <span className="shrink-0 text-[13.5px] font-semibold text-[#0b2da0] group-hover:underline">Ver tus logros →</span>
    </a>
  )
}
