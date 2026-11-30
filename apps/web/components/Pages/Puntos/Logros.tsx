'use client'
/**
 * «Logros» (29/11/2026, segunda vuelta; EN PRUEBAS: solo administradores y las
 * cuentas de «Lo ven en pruebas»; el servidor contesta `ve: false` a los demás).
 *
 * Pensada para ANIMAR, no para que quien va abajo se desanime (usuario: «quita
 * "los mejores", desanima a otros… mejora para incitar»):
 *  - Arriba, tu nivel y lo que te falta para el siguiente.
 *  - La clasificación es SOLO del mes y se reinicia cada mes: todos empiezan de
 *    cero. Salen los 10 primeros; los demás ven su puesto y cuántos puntos les
 *    faltan para subir uno, no una lista larga en la que están al final.
 *  - «Cómo sumar puntos» lleva a cada sitio donde se suman.
 *  - El sorteo, con sus papeletas dibujadas.
 * Servidor: apps/api/src/services/puntos/puntos.py.
 */
import React, { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, BookOpen, Check, ChevronRight, Crown, Flame, GraduationCap, Lock, Mic, Sparkles, Ticket, Trophy, Video } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { getUserAvatarMediaDirectory } from '@services/media/media'
import { diaLargo, type FilaRanking, type MisPuntos, type Ranking, type TablaRanking } from '@services/puntos/puntos'
import { CURSO_FORMACION_UUID } from '@/lib/nawar/cursos'
import { TusInsignias } from '@components/Pages/Insignias/Insignias'
import { usePuntos, useRanking } from './TusPuntos'

const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }
const AZUL = '#0b2da0'
type P = Extract<MisPuntos, { ve: true }>
type R = Extract<Ranking, { ve: true }>

export function fotoDe(f: { user_uuid?: string; avatar?: string }): string {
  if (!f.avatar) return ''
  return /^https?:\/\//.test(f.avatar) ? f.avatar : f.user_uuid ? getUserAvatarMediaDirectory(f.user_uuid, f.avatar) : ''
}

/** El número del nivel sobre la foto, como en Circle. */
export function ConNivel({ nivel, size, children }: { nivel: number; size: number; children: React.ReactNode }) {
  const b = Math.max(16, Math.round(size * 0.36))
  return (
    <span className="relative flex shrink-0 items-center justify-center leading-none" style={{ width: size, height: size }}>
      {children}
      <span
        className="absolute -right-0.5 -bottom-0.5 flex items-center justify-center rounded-full border-2 border-white font-bold text-white tabular-nums"
        style={{ width: b, height: b, background: AZUL, fontSize: Math.round(b * 0.55), lineHeight: 1 }}
        title={`Nivel ${nivel}`}
      >
        {nivel}
      </span>
    </span>
  )
}

/** La foto con el anillo que se llena hacia el siguiente nivel. */
function FotoConAnillo({ foto, nombre, nivel, pct, size = 84 }: { foto: string; nombre: string; nivel: number; pct: number; size?: number }) {
  const total = size + 16
  const r = total / 2 - 3
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: total, height: total }}>
      <svg className="absolute inset-0 -rotate-90" width={total} height={total} aria-hidden>
        <circle cx={total / 2} cy={total / 2} r={r} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth={4} />
        <circle
          cx={total / 2}
          cy={total / 2}
          r={r}
          fill="none"
          stroke="#7FC0FF"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={`${(c * pct) / 100} ${c}`}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <AvatarPersona nombre={nombre} src={foto} size={size} />
      </div>
      <span
        className="absolute flex items-center justify-center rounded-full border-[3px] border-[#0b2da0] bg-white font-bold text-[#0b2da0] tabular-nums"
        style={{ width: 30, height: 30, right: 2, bottom: 2, fontSize: 14, ...POPPINS }}
        title={`Nivel ${nivel}`}
      >
        {nivel}
      </span>
    </div>
  )
}


function pctNivel(p: P): number {
  const n = p.nivel
  return n.hasta ? Math.min(100, Math.max(3, Math.round(((p.puntos_total - n.desde) / (n.hasta - n.desde)) * 100))) : 100
}

function mesCorto(nombre: string): string {
  return (nombre || '').split(' ')[0]
}

function enDias(iso: string): string {
  if (!iso) return ''
  const d = Math.ceil((new Date(`${iso}T23:59:59`).getTime() - Date.now()) / 86_400_000)
  if (d <= 0) return 'hoy'
  return d === 1 ? 'mañana' : `en ${d} días`
}

// ── Arriba: tu nivel ────────────────────────────────────────────────────────

function Cabecera({ p }: { p: P }) {
  const session = useLHSession() as any
  const u = session?.data?.user
  const nombre = [u?.first_name, u?.last_name].filter(Boolean).join(' ') || u?.username || ''
  const foto = fotoDe({ user_uuid: u?.user_uuid, avatar: u?.avatar_image })
  const n = p.nivel
  const pct = pctNivel(p)
  const siguiente = p.niveles.find((x) => x.numero === n.numero + 1)
  return (
    <section className="relative overflow-hidden rounded-3xl bg-[#0b2da0] px-5 py-7 text-white sm:px-9 sm:py-9">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle 460px at 100% 0%, rgba(77,163,255,0.42), transparent 70%), radial-gradient(circle 380px at 0% 120%, rgba(29,0,132,0.55), transparent 70%), radial-gradient(circle, rgba(255,255,255,0.07) 1px, transparent 1px)',
          backgroundSize: 'auto, auto, 24px 24px',
        }}
      />
      <div className="relative flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 items-center gap-5">
          <FotoConAnillo foto={foto} nombre={nombre} nivel={n.numero} pct={pct} />
          <div className="min-w-0">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#9CC9FF]">Nivel {n.numero}</p>
            <h1 className="mt-1 text-[30px] font-bold leading-none sm:text-[34px]" style={POPPINS}>
              {n.nombre}
            </h1>
            <p className="mt-2 text-[14px] text-white/80">«{n.significa}» · {p.puntos_total} puntos en total</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13.5px]">
              {p.puntos_semana > 0 ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                  <Sparkles size={16} className="text-[#9CC9FF]" /> +{p.puntos_semana} esta semana
                </span>
              ) : (
                <span className="text-white/80">Esta semana aún nada: una clase ya suma.</span>
              )}
              {p.racha ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-white" title="Semanas seguidas con algún punto">
                  <Flame size={17} className="text-[#FFB648]" /> {p.racha} {p.racha === 1 ? 'semana' : 'semanas'} seguidas
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {siguiente ? (
          <div className="w-full max-w-[340px] md:border-l md:border-white/15 md:pl-8">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#9CC9FF]">Tu próximo nivel</p>
            <div className="mt-2.5 flex items-center gap-3">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-white/50 text-[17px] font-bold"
                style={POPPINS}
              >
                {siguiente.numero}
              </span>
              <div className="min-w-0">
                <p className="text-[17px] font-semibold leading-tight" style={POPPINS}>
                  {siguiente.nombre}
                </p>
                <p className="text-[13px] text-white/75">«{siguiente.significa}»</p>
              </div>
            </div>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-gradient-to-r from-[#4da3ff] to-[#9CC9FF]" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-2 text-[13.5px] text-white/85">
              Te {n.faltan === 1 ? 'falta' : 'faltan'} <strong className="font-semibold text-white">{n.faltan} {n.faltan === 1 ? 'punto' : 'puntos'}</strong>
            </p>
          </div>
        ) : (
          <div className="max-w-[320px] md:border-l md:border-white/15 md:pl-8">
            <p className="text-[18px] font-semibold" style={POPPINS}>
              Has llegado al nivel más alto
            </p>
            <p className="mt-1 text-[13.5px] text-white/80">Sigue sumando: cuentan para el sorteo de cada mes.</p>
          </div>
        )}
      </div>
    </section>
  )
}

function NivelNuevo({ p }: { p: P }) {
  const n = p.ultimo_nivel
  if (!n?.cuando) return null
  const dias = (Date.now() - new Date(n.cuando).getTime()) / 86_400_000
  if (!(dias >= 0 && dias <= 14)) return null
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-[#ECFDF3] px-4 py-3 text-[#14532D]">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[15px] font-bold text-[#16A34A]" style={POPPINS}>
        {n.numero}
      </span>
      <p className="text-[14px] leading-snug">
        <strong className="font-semibold">¡Nivel nuevo!</strong> Has llegado a {n.nombre}, «{n.significa}». Sigue así.
      </p>
    </div>
  )
}

// ── La clasificación: una pestaña por premio y «Hasta ahora» ──────────────
//
// 30/11/2026: antes eran tres tarjetas de premios aparte y una clasificación
// solo de puntos («se ve feo»). Ahora es UNA clasificación con una pestaña por
// premio (Más puntos · Constancia · En directo) y «Hasta ahora». Cada pestaña
// enseña su podio con su unidad (puntos, días, clases).

const ICONO_PREMIO: Record<string, React.ReactNode> = {
  puntos: <Trophy size={20} strokeWidth={1.9} />,
  dias: <Flame size={20} strokeWidth={1.9} />,
  directos: <Video size={20} strokeWidth={1.9} />,
  siempre: <Sparkles size={20} strokeWidth={1.9} />,
}

type Unidad = [string, string]
const PUNTOS: Unidad = ['punto', 'puntos']

function unidad(u: Unidad, n: number): string {
  return `${n} ${n === 1 ? u[0] : u[1]}`
}

function Escalon({ f, lugar, u }: { f: FilaRanking | undefined; lugar: 1 | 2 | 3; u: Unidad }) {
  const primero = lugar === 1
  const alto = primero ? 'h-[92px] sm:h-[104px]' : lugar === 2 ? 'h-[68px] sm:h-[76px]' : 'h-[52px] sm:h-[58px]'
  const size = primero ? 76 : 60
  if (!f) {
    return (
      <div className="flex flex-col items-center justify-end">
        <div className="mb-2 flex h-[60px] w-[60px] items-center justify-center rounded-full border-2 border-dashed border-[#D5DDEE] text-[12px] text-[#A3AAC2]">
          ?
        </div>
        <p className="mb-2 text-[12.5px] text-[#8A91AD]">Libre</p>
        <div className={`w-full rounded-t-2xl bg-[#F1F4FB] ${alto}`} />
      </div>
    )
  }
  return (
    <div className="flex min-w-0 flex-col items-center justify-end">
      {primero ? <Crown size={22} className="mb-1 text-[#0b2da0]" strokeWidth={2.2} /> : null}
      {/* Medidas fijas y `flex`: con cajas normales, la línea de texto metía
          unos píxeles debajo de la foto y salía descentrada en el aro. */}
      <div
        className={`flex shrink-0 items-center justify-center rounded-full ${primero ? 'bg-gradient-to-b from-[#4da3ff] to-[#0b2da0]' : f.yo ? 'bg-[#4da3ff]' : 'bg-[#DCE6FB]'}`}
        style={{ width: size + 10, height: size + 10 }}
      >
        <div className="flex items-center justify-center rounded-full bg-white" style={{ width: size + 4, height: size + 4 }}>
          <ConNivel nivel={f.nivel} size={size}>
            <AvatarPersona nombre={f.nombre} src={fotoDe(f)} size={size} />
          </ConNivel>
        </div>
      </div>
      <p className={`mt-2 max-w-full truncate px-1 text-[13.5px] font-semibold ${f.yo ? 'text-[#0b2da0]' : 'text-[#0B1033]'}`}>{f.yo ? 'Tú' : f.nombre}</p>
      <p className="mb-2 text-[12.5px] tabular-nums text-[#4B5563]">{unidad(u, f.puntos)}</p>
      <div
        className={`relative flex w-full items-start justify-center overflow-hidden rounded-t-2xl pt-2.5 ${alto} ${
          primero ? 'bg-gradient-to-b from-[#1f47c9] to-[#0b2da0] text-white' : 'bg-gradient-to-b from-[#E6EEFD] to-[#F3F6FD] text-[#0b2da0]'
        }`}
      >
        <span aria-hidden className="absolute inset-x-0 top-0 h-px bg-white/40" />
        <span className="text-[26px] font-bold leading-none tabular-nums" style={POPPINS}>
          {lugar}
        </span>
      </div>
    </div>
  )
}

function FilaPuesto({ f, u }: { f: FilaRanking; u: Unidad }) {
  return (
    <li className={`flex items-center gap-3 px-4 py-2.5 sm:px-6 ${f.yo ? 'bg-[#F2F6FE]' : ''}`}>
      <span className="w-6 shrink-0 text-right text-[13.5px] font-semibold tabular-nums text-[#6B7280]">{f.posicion}</span>
      <ConNivel nivel={f.nivel} size={36}>
        <AvatarPersona nombre={f.nombre} src={fotoDe(f)} size={36} />
      </ConNivel>
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[14px] font-medium ${f.yo ? 'text-[#0b2da0]' : 'text-[#0B1033]'}`}>{f.yo ? `${f.nombre} (tú)` : f.nombre}</span>
        <span className="block text-[12px] text-[#6B7280]">{f.nivel_nombre}</span>
      </span>
      <span className="shrink-0 text-[14px] font-semibold tabular-nums text-[#0B1033]">{unidad(u, f.puntos)}</span>
    </li>
  )
}

/** Una línea, sin caja: dónde vas tú en esta pestaña. */
function TuPuesto({ t, u, como }: { t: TablaRanking; u: Unidad; como: string }) {
  const yo = t.yo
  let texto: React.ReactNode
  if (!yo) texto = <>Aún no estás en esta clasificación. {como}</>
  else if (yo.posicion === 1)
    texto = (
      <>
        <strong className="font-semibold text-[#15803D]">¡Vas primero</strong> con {unidad(u, yo.puntos)}!
      </>
    )
  else
    texto = (
      <>
        Vas <strong className="font-semibold text-[#0B1033]">{yo.posicion}.º</strong> con {unidad(u, yo.puntos)}
        {t.subir ? (
          <>
            . Te {t.subir.faltan === 1 ? 'falta' : 'faltan'} <strong className="font-semibold text-[#0B1033]">{unidad(u, t.subir.faltan)}</strong> para el {t.subir.puesto}.º
          </>
        ) : null}
        .
      </>
    )
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-[#EEF1F7] px-4 py-3 sm:px-6">
      <p className="text-[14px] text-[#374151]">{texto}</p>
      <a href="#sumar" className="inline-flex shrink-0 items-center gap-1 text-[13.5px] font-semibold text-[#0b2da0] hover:underline">
        Cómo sumar <ArrowRight size={14} />
      </a>
    </div>
  )
}

type Pestana = { clave: string; titulo: string; texto: string; u: Unidad; tabla: TablaRanking | undefined; como: string }

function Clasificacion({ r, cargando, p }: { r: R | null; cargando: boolean; p: P }) {
  const mes = mesCorto(r?.mes_nombre || p.mes_nombre)
  const comos: Record<string, string> = {
    puntos: 'Una clase de la formación ya suma.',
    dias: 'Cada día que estudies algo, cuenta.',
    directos: 'Ven a una clase en directo y entras.',
  }
  const pestanas: Pestana[] = [
    ...(r?.premios || []).map((pr) => ({
      clave: pr.clave,
      titulo: pr.titulo,
      texto: `${pr.texto.replace(' en el mes', '')} en ${mes}`,
      u: (pr.unidad as Unidad) || PUNTOS,
      tabla: pr.tabla,
      como: comos[pr.clave] || '',
    })),
    {
      clave: 'siempre',
      titulo: 'Hasta ahora',
      texto: 'Todos los puntos desde que empezaste: son los que marcan tu nivel.',
      u: PUNTOS,
      tabla: r?.siempre,
      como: comos.puntos,
    },
  ]
  const [elegida, setElegida] = useState('puntos')
  const pe = pestanas.find((x) => x.clave === elegida) || pestanas[0]
  const t = pe?.tabla
  const top = (t?.top || []).slice(0, 10)
  const [a, b, c] = [top[0], top[1], top[2]]
  const resto = top.slice(3)
  const yoFuera = t?.yo && !top.some((f) => f.yo) ? t.yo : null
  const sinEmpezar = pe?.clave !== 'siempre' && !!r?.empieza

  return (
    <section className="overflow-hidden rounded-3xl border border-[#E4E8F2] bg-white">
      <div className="px-4 pt-5 sm:px-6 sm:pt-6">
        <h2 className="text-[19px] font-bold text-[#0B1033]" style={POPPINS}>
          Clasificación de {mes}
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[#4B5563]">
          {r?.empieza
            ? `Empieza el ${diaLargo(r.empieza)}. Tres formas de ganar: no hace falta ser quien más puntos tiene.`
            : `Tres formas de ganar este mes. ${r?.reinicia ? `El ${diaLargo(r.reinicia)} empezamos todos de cero.` : ''}`}
        </p>
      </div>
      <div className="mt-4 flex gap-1 overflow-x-auto border-b border-[#EEF1F7] px-2 scrollbar-hide sm:px-4" role="tablist">
        {pestanas.map((x) => {
          const on = x.clave === pe?.clave
          return (
            <button
              key={x.clave}
              role="tab"
              aria-selected={on}
              onClick={() => setElegida(x.clave)}
              className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-3 pb-3 pt-1 text-[14px] font-semibold transition-colors ${
                on ? 'border-[#0b2da0] text-[#0b2da0]' : 'border-transparent text-[#6B7280] hover:text-[#0B1033]'
              }`}
            >
              <span className={on ? 'text-[#0b2da0]' : 'text-[#9AA3B8]'}>{ICONO_PREMIO[x.clave]}</span>
              {x.titulo}
            </button>
          )
        })}
      </div>
      <p className="px-4 pt-3 text-[13px] text-[#4B5563] sm:px-6">{pe?.texto}</p>

      {cargando && !t ? (
        <div className="m-5 h-[240px] animate-pulse rounded-2xl bg-[#F3F5FA]" />
      ) : sinEmpezar ? (
        <div className="px-6 pb-10 pt-8 text-center">
          <Crown size={30} className="mx-auto text-[#0b2da0]" strokeWidth={1.8} />
          <p className="mt-2 text-[17px] font-semibold text-[#0B1033]" style={POPPINS}>
            El podio de {mes} está libre
          </p>
          <p className="mx-auto mt-1 max-w-md text-[14px] text-[#374151]">
            Empieza el {diaLargo(r!.empieza!)}. {pe?.como} Los primeros del mes se ponen arriba del todo.
          </p>
        </div>
      ) : (
        <>
          {t ? <TuPuesto t={t} u={pe.u} como={pe.como} /> : null}
          {!top.length ? (
            <div className="px-6 py-12 text-center">
              <p className="text-[15px] font-semibold text-[#0B1033]">Aún no hay nadie</p>
              <p className="mx-auto mt-1 max-w-xs text-[13.5px] text-[#4B5563]">{pe?.como} Lo primero que hagas te pone arriba del todo.</p>
            </div>
          ) : (
            <>
              <div className="mx-auto mt-6 grid max-w-[560px] grid-cols-3 items-end gap-2 px-4 sm:gap-4">
                <Escalon f={b} lugar={2} u={pe.u} />
                <Escalon f={a} lugar={1} u={pe.u} />
                <Escalon f={c} lugar={3} u={pe.u} />
              </div>
              {resto.length || yoFuera ? (
                <ul className="divide-y divide-[#F1F3F8] border-t border-[#EEF1F7]">
                  {resto.map((f) => (
                    <FilaPuesto key={f.user_id} f={f} u={pe.u} />
                  ))}
                  {yoFuera ? <FilaPuesto f={yoFuera} u={pe.u} /> : null}
                </ul>
              ) : null}
            </>
          )}
        </>
      )}
    </section>
  )
}

function SalonDeLaFama({ r }: { r: R | null }) {
  const fama = r?.fama || []
  if (!fama.length) return null
  const titulos: Record<string, string> = Object.fromEntries((r?.premios || []).map((x) => [x.clave, x.titulo]))
  return (
    <section className="rounded-3xl border border-[#E4E8F2] bg-white p-4 sm:p-6">
      <h2 className="flex items-center gap-2 text-[17px] font-bold text-[#0B1033]" style={POPPINS}>
        <Crown size={22} className="text-[#0b2da0]" strokeWidth={1.8} /> Salón de la fama
      </h2>
      <ul className="mt-3 divide-y divide-[#F1F3F8]">
        {fama.map((m) => (
          <li key={m.mes} className="grid gap-2 py-3 sm:grid-cols-[120px_minmax(0,1fr)] sm:items-center">
            <p className="text-[14px] font-semibold capitalize text-[#0B1033]">{mesCorto(m.mes_nombre)}</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {Object.entries(m.ganadores).map(([k, lista]) => (
                <div key={k} className="flex min-w-0 items-center gap-2">
                  <span className="shrink-0 text-[#0b2da0]">{React.cloneElement(ICONO_PREMIO[k] as React.ReactElement<any>, { size: 18 })}</span>
                  <span className="min-w-0 truncate text-[13px] text-[#0B1033]">
                    <span className="text-[#4B5563]">{titulos[k] || k}: </span>
                    {lista.length ? lista.map((f) => (f.yo ? 'Tú' : f.nombre)).join(', ') : '—'}
                  </span>
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

// ── Al lado: el sorteo, cómo sumar y los niveles ───────────────────────────

function Sorteo({ p }: { p: P }) {
  const s = p.sorteo
  const mes = mesCorto(s.mes_nombre)
  const llenas = Math.min(s.papeletas, 10)
  const pct = Math.round(((p.por_papeleta - s.para_la_siguiente) / p.por_papeleta) * 100)
  return (
    <section className="rounded-3xl border border-[#E4E8F2] bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-[13.5px] font-semibold text-[#0b2da0]">
          <Ticket size={22} strokeWidth={1.8} /> Sorteo de {mes}
        </p>
        <span className="text-[12.5px] font-medium text-[#4B5563]">{s.empieza ? `Empieza el ${diaLargo(s.empieza)}` : enDias(s.el)}</span>
      </div>
      <p className="mt-3 text-[19px] font-semibold leading-snug text-[#0B1033]" style={POPPINS}>
        {p.premio}
      </p>
      <p className="mt-1 text-[13.5px] text-[#374151]">Se sortea el {diaLargo(s.el)} entre todas las papeletas del mes.</p>

      <div className="mt-5 border-t border-[#EEF1F7] pt-4">
        <div className="flex items-baseline justify-between">
          <p className="text-[14px] font-semibold text-[#0B1033]">Tus papeletas</p>
          <p className="text-[22px] font-bold tabular-nums text-[#0b2da0]" style={POPPINS}>
            {s.papeletas}
          </p>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {Array.from({ length: Math.max(5, llenas) }).map((_, i) => (
            <Ticket key={i} size={26} strokeWidth={1.6} className={i < llenas ? 'text-[#0b2da0]' : 'text-[#CBD5EA]'} fill={i < llenas ? '#DCE7FD' : 'none'} />
          ))}
          {s.papeletas > 10 ? <span className="self-center text-[13px] font-semibold text-[#0B1033]">+{s.papeletas - 10}</span> : null}
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#EEF2FA]">
          <div className="h-full rounded-full bg-[#0b2da0]" style={{ width: `${s.empieza ? 0 : pct}%` }} />
        </div>
        <p className="mt-2 text-[13px] text-[#374151]">
          {s.empieza ? `Desde el ${diaLargo(s.empieza)}, cada ${p.por_papeleta} puntos son una papeleta.` : `Te ${s.para_la_siguiente === 1 ? 'falta' : 'faltan'} ${s.para_la_siguiente} ${s.para_la_siguiente === 1 ? 'punto' : 'puntos'} para la siguiente.`}
        </p>
      </div>
      <p className="mt-4 flex items-start gap-2 text-[13px] text-[#0B1033]">
        <Check size={18} className="mt-px shrink-0 text-[#16A34A]" strokeWidth={2.4} />
        Más papeletas, más posibilidades. No hace falta ir primero para ganar.
      </p>
    </section>
  )
}

const ICONOS: Record<string, React.ReactNode> = {
  clase: <GraduationCap size={22} strokeWidth={1.8} />,
  modulo: <Check size={22} strokeWidth={2} />,
  directo: <Video size={22} strokeWidth={1.8} />,
  tarea: <Mic size={22} strokeWidth={1.8} />,
  lectura: <BookOpen size={22} strokeWidth={1.8} />,
}
const ENLACES: Record<string, string> = {
  clase: `/course/${CURSO_FORMACION_UUID}`,
  modulo: '/ejercicios/progreso',
  directo: '/clases',
  tarea: '/clases',
  lectura: '/recursos?ver=lecturas',
}

function ComoSumar({ p }: { p: P }) {
  return (
    <section id="sumar" className="scroll-mt-24 rounded-3xl border border-[#E4E8F2] bg-white p-5">
      <h3 className="text-[16px] font-bold text-[#0B1033]" style={POPPINS}>
        Cómo sumar puntos
      </h3>
      <ul className="mt-2 divide-y divide-[#F1F3F8]">
        {p.como.map((c) => (
          <li key={c.tipo}>
            <Link href={ENLACES[c.tipo] || '/'} className="group flex items-center gap-3.5 py-3">
              <span className="shrink-0 text-[#0b2da0]">{ICONOS[c.tipo]}</span>
              <span className="min-w-0 flex-1 text-[14px] leading-snug text-[#0B1033] group-hover:text-[#0b2da0]">{c.texto}</span>
              <span className="shrink-0 text-[14px] font-bold tabular-nums text-[#0b2da0]">+{c.puntos}</span>
              <ChevronRight size={16} className="shrink-0 text-[#A3AAC2] group-hover:text-[#0b2da0]" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Niveles({ p }: { p: P }) {
  return (
    <section className="rounded-3xl border border-[#E4E8F2] bg-white p-5">
      <h3 className="text-[16px] font-bold text-[#0B1033]" style={POPPINS}>
        Los niveles
      </h3>
      <ol className="mt-2 divide-y divide-[#F1F3F8]">
        {p.niveles.map((n) => {
          const hecho = p.puntos_total >= n.desde
          const actual = n.numero === p.nivel.numero
          return (
            <li key={n.numero} className="flex items-center gap-3.5 py-2.5">
              <span className="flex w-6 shrink-0 justify-center">
                {actual ? (
                  <span className="text-[18px] font-bold tabular-nums text-[#0b2da0]" style={POPPINS}>
                    {n.numero}
                  </span>
                ) : hecho ? (
                  <Check size={20} strokeWidth={2.6} className="text-[#16A34A]" />
                ) : (
                  <Lock size={18} strokeWidth={1.8} className="text-[#A3AAC2]" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-[14px] leading-tight ${actual ? 'font-semibold text-[#0b2da0]' : hecho ? 'text-[#0B1033]' : 'text-[#4B5563]'}`}>{n.nombre}</span>
                <span className="block text-[12.5px] text-[#6B7280]">{n.significa}</span>
              </span>
              <span className={`shrink-0 text-[12.5px] tabular-nums ${actual ? 'font-semibold text-[#0b2da0]' : 'text-[#6B7280]'}`}>{actual ? 'Tú' : `${n.desde} pts`}</span>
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

function Actividad({ p }: { p: P }) {
  const [todo, setTodo] = useState(false)
  const lista = todo ? p.historial : p.historial.slice(0, 8)
  return (
    <section className="rounded-3xl border border-[#E4E8F2] bg-white p-4 sm:p-6">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[17px] font-bold text-[#0B1033]" style={POPPINS}>
          Lo que has sumado en {mesCorto(p.mes_nombre)}
        </h2>
        <span className="shrink-0 whitespace-nowrap text-[14px] font-semibold tabular-nums text-[#0b2da0]">{p.puntos_mes} pts</span>
      </div>
      {p.historial.length ? (
        <>
          <ul className="mt-3 divide-y divide-[#F1F3F8]">
            {lista.map((e, i) => (
              <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="shrink-0 text-[#0b2da0]">{ICONOS[e.tipo] || <Sparkles size={20} />}</span>
                  <span className="min-w-0 truncate text-[#374151]">{e.texto}</span>
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  <span className="text-[12.5px] text-[#9CA3AF]">{cuando(e.cuando)}</span>
                  <span className="w-9 text-right font-semibold tabular-nums text-[#15803D]">+{e.puntos}</span>
                </span>
              </li>
            ))}
          </ul>
          {p.historial.length > 8 ? (
            <button onClick={() => setTodo((x) => !x)} className="mt-2 text-[13px] font-semibold text-[#0b2da0] hover:underline">
              {todo ? 'Ver menos' : `Ver todo (${p.historial.length})`}
            </button>
          ) : null}
        </>
      ) : (
        <p className="mt-3 text-[13.5px] text-[#6B7393]">Aún nada este mes. Una clase de la formación ya suma.</p>
      )}
    </section>
  )
}

export default function Logros() {
  const p = usePuntos()
  const { r, cargando } = useRanking()
  if (!p) {
    return (
      <div className="mx-auto w-full max-w-[1600px] space-y-6 px-4 py-8 sm:px-6 lg:px-10">
        <div className="h-[200px] animate-pulse rounded-3xl bg-white" />
        <div className="h-[360px] animate-pulse rounded-3xl bg-white" />
      </div>
    )
  }
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
      {p.pruebas ? (
        <p className="text-[12.5px] text-[#8A91AD]">En pruebas: solo lo ven los administradores y las cuentas de «Lo ven en pruebas».</p>
      ) : null}
      <NivelNuevo p={p} />
      <Cabecera p={p} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
          <Clasificacion r={r} cargando={cargando} p={p} />
        </div>
        <div className="space-y-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Sorteo p={p} />
          <ComoSumar p={p} />
          <Niveles p={p} />
        </div>
        <div className="min-w-0 space-y-6 self-start lg:col-start-1 lg:row-start-2">
          <Actividad p={p} />
          <SalonDeLaFama r={r} />
        </div>
      </div>
      <TusInsignias />
    </div>
  )
}
