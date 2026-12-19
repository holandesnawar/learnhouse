'use client'
import InsigniaNivel from './InsigniaNivel'
import React from 'react'
import useSWR from 'swr'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { diaLargo, misPuntos, rankingPuntos, type MisPuntos, type Ranking } from '@services/puntos/puntos'
import { ArrowRight, Ticket } from 'lucide-react'
import { useLoNuevo } from '@services/novedades/novedades'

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

export function useRanking() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const { data, isLoading } = useSWR(org?.id && token ? ['puntos-ranking', org.id] : null, async () => {
    const r = await rankingPuntos(org.id, token)
    return r.ok ? (r.datos as Ranking) : ({ ve: false } as Ranking)
  })
  return { r: data && data.ve ? data : null, cargando: isLoading }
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

/** La tarjeta del Inicio (29/11/2026, segunda vuelta: «más alegre»). */
export function TarjetaPuntos({ orgslug }: { orgslug?: string }) {
  const loNuevo = useLoNuevo()
  const p = usePuntos()
  const { r } = useRanking()
  if (!p) return null
  const n = p.nivel
  const pct = n.hasta ? Math.min(100, Math.max(4, Math.round(((p.puntos_total - n.desde) / (n.hasta - n.desde)) * 100))) : 100
  const yo = r?.mes?.yo
  const subir = r?.mes?.subir
  const s = p.sorteo
  // 07/12/2026: en blanco, como el resto de la columna («todo azul tan fuerte
  // no me gusta que destaque tanto»). El color solo en la insignia y la barra.
  const mes = (r?.mes_nombre || p.mes_nombre).split(' ')[0]
  return (
    <a href="/logros" className="group block rounded-2xl border border-[#E4E8F2] bg-white px-4 pt-3.5 pb-3 hover:border-[#C9D4EC]">
      <span className="flex items-center gap-3">
        <InsigniaNivel nivel={n.numero} size={38} />
        <span className="min-w-0 flex-1">
          <span className="block text-[12px] text-[#6B7393]">Nivel {n.numero}</span>
          <span className="block truncate text-[14.5px] font-semibold leading-tight text-[#0B1033]">{n.nombre}</span>
        </span>
        {p.puntos_semana > 0 ? (
          <span className="shrink-0 text-[12.5px] font-semibold text-[#0b2da0]">+{p.puntos_semana} esta semana</span>
        ) : null}
      </span>
      <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-[#EEF2FA]">
        <span className="block h-full rounded-full bg-[#0b2da0]" style={{ width: `${pct}%` }} />
      </span>
      <span className="mt-1.5 block text-[12.5px] text-[#6B7393]">
        {n.siguiente ? `${n.faltan} ${n.faltan === 1 ? 'punto' : 'puntos'} para ${n.siguiente}` : 'Nivel más alto'}
      </span>
      <span className="mt-2.5 block border-t border-[#EEF1F7] pt-2.5 text-[13px] leading-snug text-[#3B4256]">
        {r?.empieza ? (
          <>La clasificación de {mes} empieza el {diaLargo(r.empieza)}.</>
        ) : yo ? (
          yo.posicion === 1 ? (
            <>Vas en el puesto 1 de {mes}</>
          ) : (
            <>
              Puesto {yo.posicion} de {mes}
              {subir ? <span className="text-[#6B7393]"> · a {subir.faltan} {subir.faltan === 1 ? 'punto' : 'puntos'} de subir</span> : null}
            </>
          )
        ) : (
          <>Haz una clase de la formación y entras en la clasificación de {mes}.</>
        )}
      </span>
      <span className="mt-1 flex items-center gap-1.5 text-[12.5px] text-[#6B7393]">
        <Ticket size={13} className="shrink-0" />
        <span className="min-w-0 truncate">
          Sorteo de {s.mes_nombre.split(' ')[0]}: {s.empieza ? `empieza el ${diaLargo(s.empieza)}` : `${s.papeletas} ${s.papeletas === 1 ? 'papeleta' : 'papeletas'}`}
        </span>
      </span>
      <span className="mt-2.5 inline-flex items-center gap-1 text-[13px] font-semibold text-[#0b2da0] group-hover:text-[#0B1033]">
        {loNuevo ? 'Ver mis puntos' : 'Ver mis logros'} <ArrowRight size={14} />
      </span>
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
      <InsigniaNivel nivel={n.numero} size={48} borde={false} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-[#0B1033]">
          Nivel {n.numero} · {n.nombre} <span className="whitespace-nowrap font-normal text-[#8A91AD]">· {p.puntos_total} puntos</span>
        </span>
        <span className="mt-1.5 block h-1.5 max-w-[320px] overflow-hidden rounded-full bg-[#EEF2FA]">
          <span className="block h-full rounded-full bg-[#0b2da0]" style={{ width: `${pct}%` }} />
        </span>
        <span className="mt-1.5 block text-[13px] text-[#5B6382]">
          {n.siguiente ? `${n.faltan} para ${n.siguiente}` : 'El nivel más alto'} · {p.sorteo.empieza ? `sorteo de ${p.sorteo.mes_nombre.split(' ')[0]}` : `${p.sorteo.papeletas} ${p.sorteo.papeletas === 1 ? 'papeleta' : 'papeletas'} para el sorteo`}
        </span>
      </span>
      {/* En el móvil, solo la flecha: el texto apretaba la tarjeta (19/12/2026). */}
      <span className="hidden shrink-0 text-[13.5px] font-semibold text-[#0b2da0] group-hover:underline sm:inline">Ver tus logros →</span>
      <ArrowRight size={18} className="shrink-0 text-[#9AA3BD] sm:hidden" />
    </a>
  )
}
