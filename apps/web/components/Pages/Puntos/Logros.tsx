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
import { ArrowRight, BookOpen, Check, ChevronRight, Crown, GraduationCap, Lock, Mic, Sparkles, Ticket, Video } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { getUserAvatarMediaDirectory } from '@services/media/media'
import { diaLargo, type FilaRanking, type MisPuntos, type Ranking } from '@services/puntos/puntos'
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
            {p.puntos_semana > 0 ? (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[13px] font-semibold text-white">
                <Sparkles size={14} className="text-[#9CC9FF]" /> +{p.puntos_semana} esta semana
              </p>
            ) : (
              <p className="mt-3 text-[13px] text-white/70">Esta semana aún nada: una clase ya suma.</p>
            )}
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

// ── La clasificación del mes ────────────────────────────────────────────────

function Escalon({ f, lugar }: { f: FilaRanking | undefined; lugar: 1 | 2 | 3 }) {
  const primero = lugar === 1
  const alto = primero ? 'h-[92px] sm:h-[104px]' : lugar === 2 ? 'h-[68px] sm:h-[76px]' : 'h-[52px] sm:h-[58px]'
  const size = primero ? 76 : 60
  if (!f) {
    return (
      <div className="flex flex-col items-center justify-end">
        <div className="mb-2 flex h-[60px] w-[60px] items-center justify-center rounded-full border-2 border-dashed border-[#D5DDEE] text-[12px] text-[#A3AAC2]">
          ?
        </div>
        <p className="mb-2 text-[12.5px] text-[#A3AAC2]">Libre</p>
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
      <p className="mb-2 text-[12.5px] tabular-nums text-[#5B6382]">{f.puntos} puntos</p>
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

function FilaPuesto({ f }: { f: FilaRanking }) {
  return (
    <li className={`flex items-center gap-3 px-4 py-2.5 sm:px-5 ${f.yo ? 'bg-[#F2F6FE]' : ''}`}>
      <span className="w-6 shrink-0 text-right text-[13.5px] font-semibold tabular-nums text-[#8A91AD]">{f.posicion}</span>
      <ConNivel nivel={f.nivel} size={36}>
        <AvatarPersona nombre={f.nombre} src={fotoDe(f)} size={36} />
      </ConNivel>
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[14px] font-medium ${f.yo ? 'text-[#0b2da0]' : 'text-[#0B1033]'}`}>{f.yo ? `${f.nombre} (tú)` : f.nombre}</span>
        <span className="block text-[12px] text-[#8A91AD]">{f.nivel_nombre}</span>
      </span>
      <span className="shrink-0 text-[14px] font-semibold tabular-nums text-[#0B1033]">{f.puntos}</span>
    </li>
  )
}

function TuPuesto({ r, p }: { r: R; p: P }) {
  const t = r.mes
  const yo = t.yo
  let titulo: React.ReactNode
  let linea: string
  if (!yo) {
    titulo = 'Aún no estás en la clasificación de este mes'
    linea = 'Termina una clase de la formación y entras con tu primer punto.'
  } else if (yo.posicion === 1) {
    titulo = <>¡Vas en el puesto 1 con {yo.puntos} puntos!</>
    linea = 'Sigue sumando para mantenerlo hasta final de mes.'
  } else {
    titulo = (
      <>
        Vas en el puesto {yo.posicion} con {yo.puntos} {yo.puntos === 1 ? 'punto' : 'puntos'}
      </>
    )
    linea = t.subir ? `Te ${t.subir.faltan === 1 ? 'falta' : 'faltan'} ${t.subir.faltan} ${t.subir.faltan === 1 ? 'punto' : 'puntos'} para subir al puesto ${t.subir.puesto}.` : 'Cada punto cuenta.'
  }
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-gradient-to-r from-[#EEF4FF] to-[#F7F9FF] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
      <div className="min-w-0">
        <p className="text-[15px] font-semibold text-[#0B1033]">{titulo}</p>
        <p className="mt-0.5 text-[13.5px] text-[#4B5563]">{linea}</p>
      </div>
      <a href="#sumar" className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg bg-[#0b2da0] px-3.5 py-2 text-[13.5px] font-semibold text-white hover:bg-[#0a2690] sm:self-center">
        Sumar puntos <ArrowRight size={15} />
      </a>
    </div>
  )
}

function Clasificacion({ r, cargando, p }: { r: R | null; cargando: boolean; p: P }) {
  const t = r?.mes
  const top = t?.top || []
  const [a, b, c] = [top[0], top[1], top[2]]
  const resto = top.slice(3)
  const yoFuera = t?.yo && !top.some((f) => f.yo) ? t.yo : null
  const mes = mesCorto(r?.mes_nombre || p.mes_nombre)
  return (
    <section className="rounded-3xl border border-[#E4E8F2] bg-white p-4 sm:p-6">
      <div className="mb-4">
        <h2 className="text-[19px] font-bold text-[#0B1033]" style={POPPINS}>
          Clasificación de {mes}
        </h2>
        <p className="mt-0.5 text-[13.5px] text-[#5B6382]">
          {r?.empieza
            ? `Empieza el ${diaLargo(r.empieza)} y todos salimos desde cero.`
            : `Solo cuenta lo de este mes. ${r?.reinicia ? `El ${diaLargo(r.reinicia)} empezamos todos de cero.` : 'Cada mes empezamos todos de cero.'}`}
        </p>
      </div>
      {r && !r.empieza ? <TuPuesto r={r} p={p} /> : null}
      {cargando && !t ? (
        <div className="mt-5 h-[240px] animate-pulse rounded-2xl bg-[#F3F5FA]" />
      ) : r?.empieza ? (
        <div className="rounded-2xl bg-gradient-to-r from-[#EEF4FF] to-[#F7F9FF] px-5 py-8 text-center">
          <Crown size={26} className="mx-auto text-[#0b2da0]" strokeWidth={2} />
          <p className="mt-2 text-[16px] font-semibold text-[#0B1033]" style={POPPINS}>
            El podio de {mes} está libre
          </p>
          <p className="mx-auto mt-1 max-w-sm text-[13.5px] text-[#4B5563]">
            Desde el {diaLargo(r.empieza)}, cada clase que termines cuenta. Los primeros puntos del mes te ponen arriba del todo.
          </p>
          <a href="#sumar" className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0b2da0] px-3.5 py-2 text-[13.5px] font-semibold text-white hover:bg-[#0a2690]">
            Ver cómo sumar puntos <ArrowRight size={15} />
          </a>
        </div>
      ) : !top.length ? (
        <div className="px-4 py-12 text-center">
          <p className="text-[15px] font-semibold text-[#0B1033]">El mes acaba de empezar</p>
          <p className="mx-auto mt-1 max-w-xs text-[13.5px] text-[#6B7393]">Los primeros puntos del mes te ponen arriba del todo.</p>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-3 items-end gap-2 sm:gap-4 sm:px-6">
            <Escalon f={b} lugar={2} />
            <Escalon f={a} lugar={1} />
            <Escalon f={c} lugar={3} />
          </div>
          {resto.length || yoFuera ? (
            <ul className="-mx-4 mt-1 divide-y divide-[#F1F3F8] border-t border-[#EEF1F7] sm:-mx-6">
              {resto.map((f) => (
                <FilaPuesto key={f.user_id} f={f} />
              ))}
              {yoFuera ? <FilaPuesto f={yoFuera} /> : null}
            </ul>
          ) : null}
        </>
      )}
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
    <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b2da0] to-[#1D0084] p-5 text-white">
      <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#9CC9FF]">
        <Ticket size={15} /> Sorteo de {mes}
      </p>
      <p className="mt-2 text-[19px] font-semibold leading-snug" style={POPPINS}>
        {p.premio}
      </p>
      <p className="mt-1 text-[13px] text-white/75">
        {s.empieza ? `Empieza el ${diaLargo(s.empieza)} · sorteo el ${diaLargo(s.el)}` : `Sorteo el ${diaLargo(s.el)} · ${enDias(s.el)}`}
      </p>
      <div className="mt-4 rounded-2xl bg-white/10 p-3.5">
        <p className="text-[12.5px] text-white/75">Tus papeletas</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {Array.from({ length: Math.max(5, llenas) }).map((_, i) => (
            <span
              key={i}
              className={`flex h-7 w-9 items-center justify-center rounded-md ${i < llenas ? 'bg-white text-[#0b2da0]' : 'border border-dashed border-white/35 text-white/35'}`}
            >
              <Ticket size={14} />
            </span>
          ))}
          {s.papeletas > 10 ? <span className="self-center text-[13px] font-semibold">+{s.papeletas - 10}</span> : null}
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
          <div className="h-full rounded-full bg-[#7FC0FF]" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-1.5 text-[12.5px] text-white/80">
          {s.empieza ? `Desde el ${diaLargo(s.empieza)}, cada ${p.por_papeleta} puntos son una papeleta.` : `Te ${s.para_la_siguiente === 1 ? 'falta' : 'faltan'} ${s.para_la_siguiente} para la siguiente.`}
        </p>
      </div>
      <p className="mt-3 text-[12.5px] leading-relaxed text-white/70">Más papeletas, más posibilidades. No hace falta ir primero para ganar.</p>
    </section>
  )
}

const ICONOS: Record<string, React.ReactNode> = {
  clase: <GraduationCap size={17} />,
  modulo: <Check size={17} />,
  directo: <Video size={17} />,
  tarea: <Mic size={17} />,
  lectura: <BookOpen size={17} />,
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
    <section id="sumar" className="scroll-mt-24 rounded-3xl bg-[#F5F8FE] p-5">
      <h3 className="text-[16px] font-bold text-[#0B1033]" style={POPPINS}>
        Cómo sumar puntos
      </h3>
      <ul className="mt-3 space-y-1.5">
        {p.como.map((c) => (
          <li key={c.tipo}>
            <Link href={ENLACES[c.tipo] || '/'} className="group flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 hover:bg-[#EEF3FD]">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E8EFFD] text-[#0b2da0]">{ICONOS[c.tipo]}</span>
              <span className="min-w-0 flex-1 text-[13.5px] leading-snug text-[#1F2937]">{c.texto}</span>
              <span className="shrink-0 text-[13.5px] font-bold tabular-nums text-[#0b2da0]">+{c.puntos}</span>
              <ChevronRight size={15} className="shrink-0 text-[#A3AAC2] group-hover:text-[#0b2da0]" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Niveles({ p }: { p: P }) {
  return (
    <section className="rounded-3xl bg-[#F5F8FE] p-5">
      <h3 className="text-[16px] font-bold text-[#0B1033]" style={POPPINS}>
        Los niveles
      </h3>
      <ol className="mt-3">
        {p.niveles.map((n, i) => {
          const hecho = p.puntos_total >= n.desde
          const actual = n.numero === p.nivel.numero
          const sigueHecho = i < p.niveles.length - 1 && p.puntos_total >= p.niveles[i + 1].desde
          return (
            <li key={n.numero} className="relative flex items-center gap-3 py-[7px]">
              {i < p.niveles.length - 1 ? (
                <span aria-hidden className="absolute left-[15px] top-[34px] h-[calc(100%-20px)] w-[2px] rounded" style={{ background: sigueHecho ? AZUL : '#DCE3F2' }} />
              ) : null}
              <span
                className="relative z-[1] flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[13px] font-bold tabular-nums"
                style={actual ? { background: AZUL, color: '#fff' } : hecho ? { background: '#DCE6FB', color: AZUL } : { background: '#fff', color: '#A3AAC2' }}
              >
                {hecho && !actual ? <Check size={14} strokeWidth={3.2} /> : hecho ? n.numero : <Lock size={12} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-[14px] leading-tight ${actual ? 'font-semibold text-[#0B1033]' : hecho ? 'text-[#0B1033]' : 'text-[#6B7393]'}`}>{n.nombre}</span>
                <span className="block text-[12px] text-[#8A91AD]">{n.significa}</span>
              </span>
              <span className={`shrink-0 text-[12px] tabular-nums ${actual ? 'font-semibold text-[#0b2da0]' : 'text-[#8A91AD]'}`}>{actual ? 'Tú' : `${n.desde} pts`}</span>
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
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F2F6FE] text-[#0b2da0]">{ICONOS[e.tipo] || <Sparkles size={15} />}</span>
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
      <div className="mx-auto max-w-[1080px] space-y-6 px-4 py-8 sm:px-6">
        <div className="h-[200px] animate-pulse rounded-3xl bg-white" />
        <div className="h-[360px] animate-pulse rounded-3xl bg-white" />
      </div>
    )
  }
  return (
    <div className="mx-auto max-w-[1080px] space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      {p.pruebas ? (
        <p className="text-[12.5px] text-[#8A91AD]">En pruebas: solo lo ven los administradores y las cuentas de «Lo ven en pruebas».</p>
      ) : null}
      <NivelNuevo p={p} />
      <Cabecera p={p} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <Clasificacion r={r} cargando={cargando} p={p} />
        </div>
        <div className="space-y-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Sorteo p={p} />
          <ComoSumar p={p} />
          <Niveles p={p} />
        </div>
        <div className="min-w-0 self-start lg:col-start-1 lg:row-start-2">
          <Actividad p={p} />
        </div>
      </div>
      <TusInsignias />
    </div>
  )
}
