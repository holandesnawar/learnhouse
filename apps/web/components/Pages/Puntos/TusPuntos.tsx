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
export function usePuntos() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const { data } = useSWR(org?.id && token ? ['puntos', org.id] : null, async () => {
    const r = await misPuntos(org.id, token)
    return r.ok ? (r.datos as MisPuntos) : ({ ve: false } as MisPuntos)
  })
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
    <a href="/ejercicios/progreso#puntos" className="block rounded-2xl border border-[#E4E8F2] bg-white p-4 hover:border-[#C9D3EA]">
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

function cuando(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Amsterdam' })
}

export function SeccionPuntos() {
  const p = usePuntos()
  if (!p) return null
  return (
    <section id="puntos" className="scroll-mt-20">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[18px] font-semibold text-gray-900" style={POPPINS}>
          Tus puntos
        </h2>
        {p.pruebas ? <span className="text-[12px] text-[#9CA3AF]">en pruebas: solo lo ves tú</span> : null}
      </div>
      <div className="mt-3 grid grid-cols-3 divide-x divide-[#E6E8EE] rounded-2xl border border-[#E4E8F2] bg-white">
        <div className="p-4">
          <p className="text-[12.5px] text-[#6B7280]">Este mes</p>
          <p className="text-[24px] font-semibold text-[#0B1033]">{p.puntos_mes}</p>
        </div>
        <div className="p-4">
          <p className="text-[12.5px] text-[#6B7280]">Papeletas</p>
          <p className="text-[24px] font-semibold text-[#0B1033]">{p.papeletas}</p>
        </div>
        <div className="p-4">
          <p className="text-[12.5px] text-[#6B7280]">Desde el inicio</p>
          <p className="text-[24px] font-semibold text-[#0B1033]">{p.puntos_total}</p>
        </div>
      </div>
      <div className="mt-4 rounded-2xl border border-[#E4E8F2] bg-white p-4">
        <BarraNivel p={p} />
        <p className="mt-3 text-[13.5px] leading-relaxed text-[#4B5563]">
          Cada {p.por_papeleta} puntos del mes son una papeleta. El {diaLargo(p.sorteo_el)} sorteamos entre todas: <strong className="font-semibold text-[#0B1033]">{p.premio}</strong>. Te faltan {p.para_la_siguiente} puntos para la siguiente.
        </p>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#E4E8F2] bg-white p-4">
          <p className="text-[14px] font-semibold text-[#0B1033]">Cómo se ganan</p>
          <ul className="mt-2 space-y-1.5">
            {p.como.map((c) => (
              <li key={c.tipo} className="flex items-baseline justify-between gap-3 text-[13.5px] text-[#374151]">
                <span>{c.texto}</span>
                <span className="shrink-0 font-semibold text-[#0b2da0]">+{c.puntos}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border border-[#E4E8F2] bg-white p-4">
          <p className="text-[14px] font-semibold text-[#0B1033]">Este mes</p>
          {p.historial.length ? (
            <ul className="mt-2 max-h-64 space-y-1.5 overflow-y-auto pr-1">
              {p.historial.map((e, i) => (
                <li key={i} className="flex items-baseline justify-between gap-3 text-[13.5px] text-[#374151]">
                  <span className="min-w-0 truncate">
                    <span className="text-[#9CA3AF]">{cuando(e.cuando)} · </span>
                    {e.texto}
                  </span>
                  <span className="shrink-0 font-semibold text-[#0E8A4F]">+{e.puntos}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[13.5px] text-[#6B7280]">Aún nada este mes. Una clase de la formación ya suma.</p>
          )}
        </div>
      </div>
    </section>
  )
}
