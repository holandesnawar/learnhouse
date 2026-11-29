'use client'
/**
 * «Logros» (29/11/2026, EN PRUEBAS: solo administradores y las cuentas de «Lo
 * ven en pruebas»; el servidor contesta `ve: false` a los demás).
 *
 * Al estilo del ranking de Circle: arriba, tu nivel con la barra hasta el
 * siguiente; en el centro, «Los mejores» de la semana, del mes y de siempre;
 * al lado, el sorteo del mes, cómo se ganan los puntos y la escalera de
 * niveles; debajo, las insignias y lo que has sumado este mes.
 * Servidor: apps/api/src/services/puntos/puntos.py.
 */
import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { Check, Crown, Lock, Ticket, Trophy } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { getUserAvatarMediaDirectory } from '@services/media/media'
import { diaLargo, rankingPuntos, type FilaRanking, type MisPuntos, type Ranking } from '@services/puntos/puntos'
import { TusInsignias } from '@components/Pages/Insignias/Insignias'
import { usePuntos } from './TusPuntos'

const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }
const AZUL = '#0b2da0'
type Ventana = 'semana' | 'mes' | 'siempre'
const VENTANAS: { id: Ventana; texto: string }[] = [
  { id: 'semana', texto: 'Esta semana' },
  { id: 'mes', texto: 'Este mes' },
  { id: 'siempre', texto: 'Desde el inicio' },
]

function fotoDe(f: { user_uuid?: string; avatar?: string }): string {
  if (!f.avatar) return ''
  return /^https?:\/\//.test(f.avatar) ? f.avatar : f.user_uuid ? getUserAvatarMediaDirectory(f.user_uuid, f.avatar) : ''
}

/** El número del nivel sobre la foto, como en Circle. */
export function ConNivel({ nivel, size, children }: { nivel: number; size: number; children: React.ReactNode }) {
  const b = Math.max(16, Math.round(size * 0.36))
  return (
    <span className="relative inline-flex shrink-0">
      {children}
      <span
        className="absolute -right-1 -bottom-1 inline-flex items-center justify-center rounded-full border-2 border-white font-bold text-white tabular-nums"
        style={{ width: b, height: b, background: AZUL, fontSize: Math.round(b * 0.55), lineHeight: 1 }}
        title={`Nivel ${nivel}`}
      >
        {nivel}
      </span>
    </span>
  )
}

function useRanking() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token
  const { data, isLoading } = useSWR(org?.id && token ? ['puntos-ranking', org.id] : null, async () => {
    const r = await rankingPuntos(org.id, token)
    return r.ok ? (r.datos as Ranking) : ({ ve: false } as Ranking)
  })
  return { r: data && data.ve ? data : null, cargando: isLoading }
}

function faltanDias(iso: string): string {
  const fin = new Date(`${iso}T23:59:59`)
  const hoy = new Date()
  const d = Math.ceil((fin.getTime() - hoy.getTime()) / 86_400_000)
  if (d <= 0) return 'hoy'
  return d === 1 ? 'mañana' : `en ${d} días`
}

function Cabecera({ p, yoMes }: { p: Extract<MisPuntos, { ve: true }>; yoMes: FilaRanking | null }) {
  const session = useLHSession() as any
  const u = session?.data?.user
  const nombre = [u?.first_name, u?.last_name].filter(Boolean).join(' ') || u?.username || ''
  const foto = fotoDe({ user_uuid: u?.user_uuid, avatar: u?.avatar_image })
  const n = p.nivel
  const pct = n.hasta ? Math.min(100, Math.round(((p.puntos_total - n.desde) / (n.hasta - n.desde)) * 100)) : 100
  return (
    <section className="relative overflow-hidden rounded-2xl bg-[#0b2da0] px-5 py-6 text-white sm:px-8 sm:py-8">
      <div
        aria-hidden
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(circle 420px at 100% 0%, rgba(77,163,255,0.35), transparent 70%), radial-gradient(circle, rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: 'auto, 26px 26px',
        }}
      />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-4 sm:gap-5">
          <span className="rounded-full p-[3px]" style={{ background: `conic-gradient(#4da3ff ${pct * 3.6}deg, rgba(255,255,255,0.18) 0)` }}>
            <span className="block rounded-full border-2 border-[#0b2da0]">
              <ConNivel nivel={n.numero} size={68}>
                <AvatarPersona nombre={nombre} src={foto} size={68} />
              </ConNivel>
            </span>
          </span>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#9CC9FF]">Nivel {n.numero}</p>
            <h1 className="mt-0.5 text-[26px] font-bold leading-tight sm:text-[30px]" style={POPPINS}>
              {n.nombre} <span className="text-[16px] font-medium text-white/75">· {n.significa}</span>
            </h1>
            <div className="mt-3 w-full max-w-[340px]">
              <div className="h-2 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-[#4da3ff]" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1.5 text-[13px] text-white/85">
                {n.siguiente ? (
                  <>
                    <strong className="font-semibold text-white">{p.puntos_total}</strong> puntos · te faltan {n.faltan} para <strong className="font-semibold text-white">{n.siguiente}</strong>
                  </>
                ) : (
                  <>
                    <strong className="font-semibold text-white">{p.puntos_total}</strong> puntos · el nivel más alto
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 divide-x divide-white/15 rounded-xl bg-white/[0.07] backdrop-blur-sm">
          {[
            { t: 'Esta semana', v: `+${p.puntos_semana}` },
            { t: 'En el ranking', v: yoMes ? `#${yoMes.posicion}` : '—', nota: 'del mes' },
            { t: 'Papeletas', v: String(p.papeletas) },
          ].map((c) => (
            <div key={c.t} className="px-4 py-3 sm:px-5">
              <p className="text-[12px] text-white/70">{c.t}</p>
              <p className="mt-0.5 text-[24px] font-semibold tabular-nums leading-none" style={POPPINS}>
                {c.v}
              </p>
              {c.nota ? <p className="mt-1 text-[11.5px] text-white/60">{c.nota}</p> : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Podio({ top }: { top: FilaRanking[] }) {
  // Orden visual: 2.º, 1.º, 3.º.
  const orden = [top[1], top[0], top[2]]
  return (
    <div className="grid grid-cols-3 items-end gap-2 px-2 pb-2 pt-4 sm:gap-4">
      {orden.map((f, i) =>
        f ? (
          <div key={f.user_id} className="flex flex-col items-center text-center">
            {f.posicion === 1 ? <Crown size={20} className="mb-1 text-[#0b2da0]" strokeWidth={2.2} /> : <span className="mb-1 h-5" />}
            <ConNivel nivel={f.nivel} size={i === 1 ? 64 : 52}>
              <span className={`rounded-full ${f.yo ? 'ring-2 ring-[#4da3ff] ring-offset-2' : ''}`}>
                <AvatarPersona nombre={f.nombre} src={fotoDe(f)} size={i === 1 ? 64 : 52} />
              </span>
            </ConNivel>
            <p className="mt-2 max-w-full truncate text-[13.5px] font-semibold text-[#0B1033]">{f.yo ? 'Tú' : f.nombre}</p>
            <p className="text-[12.5px] tabular-nums text-[#5B6382]">{f.puntos} pts</p>
            <div
              className={`mt-2 flex w-full items-start justify-center rounded-t-lg pt-2 text-[15px] font-bold tabular-nums ${
                i === 1 ? 'h-16 bg-[#0b2da0] text-white' : 'h-11 bg-[#EEF3FD] text-[#0b2da0]'
              }`}
              style={POPPINS}
            >
              {f.posicion}
            </div>
          </div>
        ) : (
          <div key={i} />
        )
      )}
    </div>
  )
}

function Fila({ f }: { f: FilaRanking }) {
  return (
    <li className={`flex items-center gap-3 px-4 py-2.5 ${f.yo ? 'bg-[#F2F6FE]' : ''}`}>
      <span className="w-7 shrink-0 text-right text-[13.5px] font-semibold tabular-nums text-[#8A91AD]">{f.posicion}</span>
      <ConNivel nivel={f.nivel} size={36}>
        <AvatarPersona nombre={f.nombre} src={fotoDe(f)} size={36} />
      </ConNivel>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-medium text-[#0B1033]">{f.yo ? `${f.nombre} (tú)` : f.nombre}</span>
        <span className="block text-[12px] text-[#8A91AD]">{f.nivel_nombre}</span>
      </span>
      <span className="shrink-0 text-[14px] font-semibold tabular-nums text-[#0B1033]">{f.puntos}</span>
    </li>
  )
}

function LosMejores({ r, cargando }: { r: Extract<Ranking, { ve: true }> | null; cargando: boolean }) {
  const [v, setV] = useState<Ventana>('mes')
  const tabla = r?.[v]
  const resto = (tabla?.top || []).slice(3)
  const yoFuera = tabla?.yo && !tabla.top.some((f) => f.yo) ? tabla.yo : null
  return (
    <section className="overflow-hidden rounded-2xl border border-[#E4E8F2] bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF1F7] px-4 py-3.5 sm:px-5">
        <h2 className="flex items-center gap-2 text-[17px] font-bold text-[#0B1033]" style={POPPINS}>
          <Trophy size={18} className="text-[#0b2da0]" /> Los mejores
        </h2>
        <div className="inline-flex rounded-lg bg-[#F1F4FA] p-0.5">
          {VENTANAS.map((x) => (
            <button
              key={x.id}
              onClick={() => setV(x.id)}
              className={`h-8 rounded-md px-3 text-[13px] font-medium transition-colors ${v === x.id ? 'bg-white text-[#0B1033] shadow-[0_1px_2px_rgba(16,24,40,0.08)]' : 'text-[#5B6382] hover:text-[#0B1033]'}`}
            >
              {x.texto}
            </button>
          ))}
        </div>
      </div>
      {cargando && !tabla ? (
        <div className="space-y-3 p-5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-lg bg-[#F3F5FA]" />
          ))}
        </div>
      ) : !tabla || !tabla.top.length ? (
        <div className="px-5 py-12 text-center">
          <p className="text-[15px] font-semibold text-[#0B1033]">{v === 'semana' ? 'La semana acaba de empezar' : 'Aún no hay puntos'}</p>
          <p className="mx-auto mt-1 max-w-xs text-[13.5px] text-[#6B7393]">Termina una clase de la formación y entras en el ranking.</p>
        </div>
      ) : (
        <>
          <Podio top={tabla.top} />
          {resto.length ? <ul className="divide-y divide-[#F1F3F8] border-t border-[#EEF1F7]">{resto.map((f) => <Fila key={f.user_id} f={f} />)}</ul> : null}
          {yoFuera ? (
            <ul className="border-t border-dashed border-[#DDE3EF]">
              <Fila f={yoFuera} />
            </ul>
          ) : null}
          <p className="border-t border-[#EEF1F7] px-5 py-2.5 text-[12px] text-[#8A91AD]">
            {tabla.con_puntos} {tabla.con_puntos === 1 ? 'persona' : 'personas'} con puntos {v === 'semana' ? 'esta semana' : v === 'mes' ? 'este mes' : 'desde el inicio'}. Se actualiza cada pocos minutos.
          </p>
        </>
      )}
    </section>
  )
}

function Sorteo({ p }: { p: Extract<MisPuntos, { ve: true }> }) {
  const pct = Math.round(((p.por_papeleta - p.para_la_siguiente) / p.por_papeleta) * 100)
  return (
    <section className="rounded-2xl border border-[#E4E8F2] bg-white p-5">
      <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0b2da0]">
        <Ticket size={15} /> Sorteo de {p.mes_nombre.split(' ')[0]}
      </p>
      <p className="mt-2 text-[16px] font-semibold leading-snug text-[#0B1033]" style={POPPINS}>
        {p.premio}
      </p>
      <p className="mt-1 text-[13px] text-[#6B7393]">
        El {diaLargo(p.sorteo_el)} · {faltanDias(p.sorteo_el)}
      </p>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-[12.5px] text-[#6B7393]">Tus papeletas</p>
          <p className="text-[32px] font-semibold leading-none tabular-nums text-[#0B1033]" style={POPPINS}>
            {p.papeletas}
          </p>
        </div>
        <p className="pb-1 text-right text-[12.5px] text-[#6B7393]">
          {p.para_la_siguiente} {p.para_la_siguiente === 1 ? 'punto' : 'puntos'}
          <br />
          para la siguiente
        </p>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EEF2FA]">
        <div className="h-full rounded-full bg-[#0b2da0]" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-3 text-[12.5px] leading-relaxed text-[#6B7393]">
        Cada {p.por_papeleta} puntos del mes, una papeleta. Más papeletas, más posibilidades.
      </p>
    </section>
  )
}

function ComoSeGanan({ p }: { p: Extract<MisPuntos, { ve: true }> }) {
  return (
    <section className="rounded-2xl border border-[#E4E8F2] bg-white p-5">
      <h3 className="text-[15px] font-semibold text-[#0B1033]" style={POPPINS}>
        Cómo se ganan
      </h3>
      <ul className="mt-3 space-y-2.5">
        {p.como.map((c) => (
          <li key={c.tipo} className="flex items-center justify-between gap-3 text-[13.5px] text-[#374151]">
            <span>{c.texto}</span>
            <span className="shrink-0 rounded-md bg-[#F2F6FE] px-2 py-0.5 text-[12.5px] font-semibold tabular-nums text-[#0b2da0]">+{c.puntos}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Escalera({ p }: { p: Extract<MisPuntos, { ve: true }> }) {
  return (
    <section className="rounded-2xl border border-[#E4E8F2] bg-white p-5">
      <h3 className="text-[15px] font-semibold text-[#0B1033]" style={POPPINS}>
        Niveles
      </h3>
      <ol className="mt-3">
        {p.niveles.map((n, i) => {
          const hecho = p.puntos_total >= n.desde
          const actual = n.numero === p.nivel.numero
          return (
            <li key={n.numero} className="relative flex items-center gap-3 py-1.5">
              {i < p.niveles.length - 1 ? (
                <span aria-hidden className="absolute left-[13px] top-[30px] h-[calc(100%-18px)] w-[2px]" style={{ background: p.puntos_total >= p.niveles[i + 1].desde ? AZUL : '#E4E8F2' }} />
              ) : null}
              <span
                className="relative z-[1] inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold tabular-nums"
                style={
                  actual
                    ? { background: AZUL, color: '#fff', boxShadow: '0 0 0 4px #E3EBFA' }
                    : hecho
                      ? { background: '#F2F6FE', color: AZUL, border: `2px solid ${AZUL}` }
                      : { background: '#fff', color: '#A3AAC2', border: '2px solid #E4E8F2' }
                }
              >
                {hecho && !actual ? <Check size={13} strokeWidth={3.2} /> : hecho ? n.numero : <Lock size={11} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-[13.5px] ${actual ? 'font-semibold text-[#0B1033]' : hecho ? 'text-[#0B1033]' : 'text-[#8A91AD]'}`}>
                  {n.nombre} <span className="text-[12px] font-normal text-[#8A91AD]">· {n.significa}</span>
                </span>
              </span>
              <span className="shrink-0 text-[12px] tabular-nums text-[#8A91AD]">{n.desde} pts</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function cuando(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Amsterdam' })
}

function Actividad({ p }: { p: Extract<MisPuntos, { ve: true }> }) {
  return (
    <section className="rounded-2xl border border-[#E4E8F2] bg-white">
      <div className="flex items-baseline justify-between gap-3 border-b border-[#EEF1F7] px-5 py-3.5">
        <h2 className="text-[17px] font-bold text-[#0B1033]" style={POPPINS}>
          Lo que has sumado en {p.mes_nombre.split(' ')[0]}
        </h2>
        <span className="shrink-0 whitespace-nowrap text-[13px] tabular-nums text-[#5B6382]">{p.puntos_mes} pts</span>
      </div>
      {p.historial.length ? (
        <ul className="max-h-[340px] divide-y divide-[#F1F3F8] overflow-y-auto">
          {p.historial.map((e, i) => (
            <li key={i} className="flex items-center justify-between gap-3 px-5 py-2.5 text-[13.5px]">
              <span className="min-w-0 truncate text-[#374151]">{e.texto}</span>
              <span className="flex shrink-0 items-center gap-3">
                <span className="text-[12.5px] text-[#9CA3AF]">{cuando(e.cuando)}</span>
                <span className="w-9 text-right font-semibold tabular-nums text-[#15803D]">+{e.puntos}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-5 py-6 text-[13.5px] text-[#6B7393]">Aún nada este mes. Una clase de la formación ya suma.</p>
      )}
    </section>
  )
}

export default function Logros() {
  const p = usePuntos()
  const { r, cargando } = useRanking()
  const yoMes = useMemo(() => r?.mes.yo ?? null, [r])
  if (!p) {
    return (
      <div className="mx-auto max-w-[1080px] px-4 py-10 sm:px-6">
        <div className="h-[180px] animate-pulse rounded-2xl bg-white" />
      </div>
    )
  }
  return (
    <div className="mx-auto max-w-[1080px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {p.pruebas ? (
        <p className="text-[12.5px] text-[#8A91AD]">
          En pruebas: solo lo ven los administradores y las cuentas de «Lo ven en pruebas». Ningún alumno ve esta página todavía.
        </p>
      ) : null}
      <Cabecera p={p} yoMes={yoMes} />
      {/* En el móvil: ranking, sorteo y lo demás, y al final lo sumado. */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <LosMejores r={r} cargando={cargando} />
        </div>
        <div className="space-y-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Sorteo p={p} />
          <ComoSeGanan p={p} />
          <Escalera p={p} />
        </div>
        <div className="min-w-0 self-start lg:col-start-1 lg:row-start-2">
          <Actividad p={p} />
        </div>
      </div>
      <TusInsignias />
      <p className="text-center text-[13px] text-[#8A91AD]">
        <Link href="/ejercicios/progreso" className="hover:text-[#0b2da0]">
          Ver tu progreso en la formación →
        </Link>
      </p>
    </div>
  )
}
