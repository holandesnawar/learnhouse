'use client'
import { useLoNuevo } from '@services/novedades/novedades'
import InsigniaNivel, { HexIcono } from './InsigniaNivel'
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
 *
 * 01/12/2026, tercera vuelta («medio barata… mete el podio arriba, más clean»,
 * mirando Circle): blanco y tarjetas finas, sin el bloque azul. Arriba, el
 * PODIO del mes con sus pestañas en pastillas; debajo, a la izquierda lo que
 * has sumado y el salón de la fama, y a la derecha TU NIVEL (como la tarjeta
 * de Circle: foto con el nivel, lo que falta, los dos niveles siguientes con
 * candado), el sorteo y cómo sumar.
 * Servidor: apps/api/src/services/puntos/puntos.py.
 */
import React, { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, BookOpen, Check, ChevronRight, Crown, Flame, Gift, GraduationCap, Lock, Mic, Sparkles, Ticket, Trophy, Video } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { getUserAvatarMediaDirectory } from '@services/media/media'
import { diaLargo, type FilaRanking, type MisPuntos, type Ranking, type TablaRanking } from '@services/puntos/puntos'
import { CURSO_FORMACION_UUID } from '@/lib/nawar/cursos'
import { TusInsignias } from '@components/Pages/Insignias/Insignias'
import { usePuntos, useRanking } from './TusPuntos'

export const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }
const AZUL = '#0b2da0'
/** La tarjeta de toda la página: blanca, borde fino y una sombra muy suave. */
export const CAJA = 'rounded-2xl border border-[#EAECF2] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]'

/** Los colores de las medallas: apagados, que no parezcan de feria. */
const MEDALLA: Record<1 | 2 | 3, { fondo: string; borde: string; texto: string; aro: string }> = {
  1: { fondo: '#FBF3D9', borde: '#E7C873', texto: '#7A5D12', aro: '#E2BE5A' },
  2: { fondo: '#EEF1F6', borde: '#C5CDD9', texto: '#4B5565', aro: '#B9C2D0' },
  3: { fondo: '#F6E9DF', borde: '#D9AE8C', texto: '#7A4A26', aro: '#D3A27C' },
}

/** La medalla del puesto: el mismo hexágono que los iconos de las pestañas y
 *  la insignia del nivel (04/12/2026, usuario: «que el icono sea como el de
 *  las pestañas»; antes era una roseta), en oro, plata y bronce apagados. */
const HEX_MEDALLA: Record<1 | 2 | 3, { claro: string; oscuro: string; texto: string; sombra: string }> = {
  1: { claro: '#F2D98C', oscuro: '#B48526', texto: '#3D2A05', sombra: 'none' },
  2: { claro: '#E4E9F1', oscuro: '#8D98AA', texto: '#1F2937', sombra: 'none' },
  3: { claro: '#E9BE9B', oscuro: '#9A5A33', texto: '#fff', sombra: '0 1px 1px rgba(60,25,5,0.35)' },
}

function Medalla({ lugar, size = 26, borde = false }: { lugar: 1 | 2 | 3; size?: number; borde?: boolean }) {
  const m = HEX_MEDALLA[lugar]
  const id = React.useId().replace(/:/g, '')
  return (
    <span className="relative inline-flex shrink-0 items-center justify-center leading-none" style={{ width: size, height: size }} title={`${lugar}.º puesto`}>
      <svg viewBox="0 0 100 100" width={size} height={size} className="absolute inset-0" aria-hidden>
        <defs>
          <linearGradient id={`m${id}`} x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor={m.claro} />
            <stop offset="100%" stopColor={m.oscuro} />
          </linearGradient>
        </defs>
        {borde ? <polygon points="50,4 90,27 90,73 50,96 10,73 10,27" fill="#fff" stroke="#fff" strokeWidth={14} strokeLinejoin="round" /> : null}
        <polygon points="50,4 90,27 90,73 50,96 10,73 10,27" fill={`url(#m${id})`} stroke={`url(#m${id})`} strokeWidth={6} strokeLinejoin="round" />
        <polygon points="50,13 82,31.5 82,68.5 50,87 18,68.5 18,31.5" fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={3} strokeLinejoin="round" />
        <path d="M50 13 L82 31.5 L82 40 Q50 30 18 44 L18 31.5 Z" fill="#fff" opacity={0.14} />
      </svg>
      <span
        className="relative font-bold tabular-nums"
        style={{ color: m.texto, textShadow: m.sombra, fontSize: Math.round(size * 0.44), lineHeight: 1, marginTop: Math.round(size * 0.02), ...POPPINS }}
      >
        {lugar}
      </span>
    </span>
  )
}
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
export function FotoConAnillo({ foto, nombre, nivel, pct, size = 84 }: { foto: string; nombre: string; nivel: number; pct: number; size?: number }) {
  const total = size + 16
  const r = total / 2 - 3
  const c = 2 * Math.PI * r
  return (
    <div className="relative shrink-0" style={{ width: total, height: total }}>
      <svg className="absolute inset-0 -rotate-90" width={total} height={total} aria-hidden>
        <circle cx={total / 2} cy={total / 2} r={r} fill="none" stroke="#E6EBF5" strokeWidth={4} />
        <circle
          cx={total / 2}
          cy={total / 2}
          r={r}
          fill="none"
          stroke="#0b2da0"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={`${(c * pct) / 100} ${c}`}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <AvatarPersona nombre={nombre} src={foto} size={size} />
      </div>
      <span className="absolute" style={{ right: -2, bottom: -2 }}>
        <InsigniaNivel nivel={nivel} size={Math.round(size * 0.48)} />
      </span>
    </div>
  )
}


export function pctNivel(p: P): number {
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

// ── Tu nivel (la tarjeta de la derecha, como la de Circle) ────────────────

export function TuNivel({ p }: { p: P }) {
  const session = useLHSession() as any
  const u = session?.data?.user
  const nombre = [u?.first_name, u?.last_name].filter(Boolean).join(' ') || u?.username || ''
  const foto = fotoDe({ user_uuid: u?.user_uuid, avatar: u?.avatar_image })
  const n = p.nivel
  const pct = pctNivel(p)
  const [todos, setTodos] = useState(false)
  const siguientes = p.niveles.filter((x) => x.numero >= n.numero).slice(0, 3)
  const lista = todos ? p.niveles : siguientes
  return (
    <section className={`${CAJA} p-5`}>
      <div className="flex items-center gap-4">
        <FotoConAnillo foto={foto} nombre={nombre} nivel={n.numero} pct={pct} size={60} />
        <div className="min-w-0">
          <p className="truncate text-[13px] text-[#6B7280]">{nombre}</p>
          <p className="text-[22px] font-bold leading-tight text-[#0B1033]" style={POPPINS}>
            Nivel {n.numero} · {n.nombre}
          </p>
          <p className="text-[13px] text-[#6B7280]">
            {n.hasta ? `${n.faltan} ${n.faltan === 1 ? 'punto' : 'puntos'} para subir de nivel` : 'Has llegado al nivel más alto'}
          </p>
        </div>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#EEF1F6]">
        <div className="h-full rounded-full bg-[#0b2da0]" style={{ width: `${pct}%` }} />
      </div>
      <ol className="mt-4 space-y-1">
        {lista.map((x) => {
          const actual = x.numero === n.numero
          const hecho = p.puntos_total >= x.desde
          return (
            <li key={x.numero} className={`flex items-center gap-3 rounded-xl px-2 py-2 ${actual ? 'bg-[#F3F6FD]' : ''}`}>
              {actual ? (
                <InsigniaNivel nivel={x.numero} size={34} borde={false} />
              ) : (
                <span
                  className={`flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-[13px] font-bold tabular-nums ${
                    hecho ? 'bg-[#ECFDF3] text-[#15803D]' : 'bg-[#F3F4F6] text-[#9CA3AF]'
                  }`}
                  style={POPPINS}
                >
                  {hecho ? <Check size={15} strokeWidth={3} /> : <Lock size={14} strokeWidth={2} />}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className={`block text-[14px] leading-tight ${actual ? 'font-semibold text-[#0B1033]' : hecho ? 'text-[#0B1033]' : 'text-[#6B7280]'}`}>
                  Nivel {x.numero} · {x.nombre}
                </span>
                <span className="block text-[12.5px] text-[#9CA3AF]">{x.significa}</span>
              </span>
              <span className="shrink-0 text-[12.5px] tabular-nums text-[#6B7280]">{x.desde} pts</span>
            </li>
          )
        })}
      </ol>
      <button onClick={() => setTodos((v) => !v)} className="mt-2 text-[13px] font-semibold text-[#0b2da0] hover:underline">
        {todos ? 'Ver menos' : 'Ver todos los niveles'}
      </button>
      <div className="mt-4 flex flex-wrap gap-2 border-t border-[#F1F3F8] pt-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F6FD] py-1 pl-1.5 pr-3 text-[12.5px] font-semibold text-[#0b2da0]">
          <HexIcono size={22} tono={2}>
            <Sparkles size={11} strokeWidth={2.4} />
          </HexIcono>
          {p.puntos_total} puntos en total
        </span>
        {p.puntos_semana > 0 ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF3] px-3 py-1 text-[12.5px] font-semibold text-[#15803D]">
            +{p.puntos_semana} esta semana
          </span>
        ) : null}
        {p.racha ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] py-1 pl-1.5 pr-3 text-[12.5px] font-semibold text-[#374151]" title="Semanas seguidas con algún punto">
            <HexIcono size={22} tono={5}>
              <Flame size={11} strokeWidth={2.4} />
            </HexIcono>
            {p.racha} {p.racha === 1 ? 'semana' : 'semanas'} seguidas
          </span>
        ) : null}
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
      <InsigniaNivel nivel={n.numero} size={38} />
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
// El color del hexágono de cada pestaña (los tonos de los niveles).
const TONO_PREMIO: Record<string, number> = { puntos: 7, dias: 5, directos: 2, siempre: 3 }

type Unidad = [string, string]
const PUNTOS: Unidad = ['punto', 'puntos']

function unidad(u: Unidad, n: number): string {
  return `${n} ${n === 1 ? u[0] : u[1]}`
}

function Escalon({ f, lugar, u }: { f: FilaRanking | undefined; lugar: 1 | 2 | 3; u: Unidad }) {
  const primero = lugar === 1
  const alto = primero ? 'h-[84px] sm:h-[96px]' : lugar === 2 ? 'h-[60px] sm:h-[68px]' : 'h-[44px] sm:h-[50px]'
  const size = primero ? 84 : 64
  const m = MEDALLA[lugar]
  return (
    <div className="flex min-w-0 flex-col items-center justify-end">
      {f ? (
        <>
          <div className="relative flex shrink-0 items-center justify-center rounded-full" style={{ width: size + 8, height: size + 8, background: m.aro }}>
            <div className="flex items-center justify-center rounded-full bg-white" style={{ width: size + 4, height: size + 4 }}>
              <AvatarPersona nombre={f.nombre} src={fotoDe(f)} size={size} />
            </div>
            <span className="absolute -bottom-3 left-1/2 flex -translate-x-1/2 leading-none">
              <Medalla lugar={lugar} size={primero ? 32 : 28} borde />
            </span>
          </div>
          <p className={`mt-5 max-w-full truncate px-1 text-[14px] font-semibold ${f.yo ? 'text-[#0b2da0]' : 'text-[#0B1033]'}`}>{f.yo ? 'Tú' : f.nombre}</p>
          <p className="text-[12px] text-[#9CA3AF]">Nivel {f.nivel}</p>
          <p className="mb-3 mt-1 text-[15px] font-bold tabular-nums text-[#0B1033]" style={POPPINS}>
            {unidad(u, f.puntos)}
          </p>
        </>
      ) : (
        <>
          <div className="flex items-center justify-center rounded-full border-2 border-dashed border-[#E2E6EF] text-[13px] text-[#B4BAC8]" style={{ width: size, height: size }}>
            ?
          </div>
          <p className="mb-3 mt-4 text-[13px] text-[#9CA3AF]">Libre</p>
        </>
      )}
      <div className={`w-full rounded-t-xl border border-b-0 border-[#E6EBF4] bg-gradient-to-b from-[#EEF2FA] to-[#F8FAFD] ${alto}`} />
    </div>
  )
}

function FilaPuesto({ f, u }: { f: FilaRanking; u: Unidad }) {
  return (
    <li className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${f.yo ? 'bg-[#F3F6FD]' : ''}`}>
      <span className="flex w-7 shrink-0 justify-center">
        {f.posicion <= 3 ? (
          <Medalla lugar={f.posicion as 1 | 2 | 3} size={24} />
        ) : (
          <span className="text-[13px] font-semibold tabular-nums text-[#9CA3AF]">{f.posicion}</span>
        )}
      </span>
      <AvatarPersona nombre={f.nombre} src={fotoDe(f)} size={38} />
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[14px] font-semibold ${f.yo ? 'text-[#0b2da0]' : 'text-[#0B1033]'}`}>{f.yo ? `${f.nombre} (tú)` : f.nombre}</span>
        <span className="block text-[12.5px] text-[#9CA3AF]">Nivel {f.nivel} · {f.nivel_nombre}</span>
      </span>
      <span className="shrink-0 text-[15px] font-bold tabular-nums text-[#0B1033]" style={POPPINS}>
        {u === PUNTOS ? `+${f.puntos}` : unidad(u, f.puntos)}
      </span>
    </li>
  )
}

/** Una línea, sin caja: dónde vas tú en esta pestaña. */
function TuPuesto({ t, u, como, hrefSumar = '#sumar' }: { t: TablaRanking; u: Unidad; como: string; hrefSumar?: string }) {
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
    <div className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-xl bg-[#F7F8FB] px-4 py-2.5 sm:mx-6">
      <p className="text-[13.5px] text-[#374151]">{texto}</p>
      <a href={hrefSumar} className="inline-flex shrink-0 items-center gap-1 text-[13.5px] font-semibold text-[#0b2da0] hover:underline">
        Cómo sumar <ArrowRight size={14} />
      </a>
    </div>
  )
}

type Pestana = { clave: string; titulo: string; texto: string; u: Unidad; tabla: TablaRanking | undefined; como: string }

/** El podio sin nadie: bajito, con una sola frase (01/12/2026: antes ocupaba
 *  media pantalla y repetía el aviso dos veces). */
function PodioLibre({ texto }: { texto: string }) {
  return (
    <div className="px-4 pb-5 pt-6 sm:px-6">
      <div className="mx-auto grid max-w-[420px] grid-cols-3 items-end gap-3">
        {([2, 1, 3] as const).map((l) => (
          <div key={l} className="flex flex-col items-center">
            <div className="mb-2 opacity-60">
              <Medalla lugar={l} size={l === 1 ? 30 : 24} />
            </div>
            <div className={`w-full rounded-t-lg bg-gradient-to-b from-[#EEF2FA] to-[#F8FAFD] ${l === 1 ? 'h-12' : l === 2 ? 'h-8' : 'h-6'}`} />
          </div>
        ))}
      </div>
      <p className="mt-4 text-center text-[13.5px] text-[#6B7280]">{texto}</p>
    </div>
  )
}

export function Clasificacion({ r, cargando, p, limite = 10, hrefSumar }: { r: R | null; cargando: boolean; p: P; limite?: number; hrefSumar?: string }) {
  const mes = mesCorto(r?.mes_nombre || p.mes_nombre)
  const comos: Record<string, string> = {
    puntos: 'Una clase de la formación ya suma.',
    dias: 'Cada día que estudies algo, cuenta.',
    directos: 'Ven a una clase en directo y entras.',
  }
  // 01/12/2026 (usuario: "¿para qué sirven constancia y en directo? Más puntos
  // y Hasta ahora no se entiende la diferencia"): nombres que se explican
  // solos y fuera «Hasta ahora» (tus puntos de siempre ya están en «Tu
  // nivel»). Tres formas de ganar el mes, no solo sumar más que nadie.
  const nombres: Record<string, [string, string]> = {
    puntos: ['Más puntos', `Todo lo que haces en ${mes}: clases de la formación, tareas, lecturas y clases en directo.`],
    dias: ['Más días estudiando', `Los días de ${mes} en que haces algo. Un poco cada día gana a hacerlo todo de golpe.`],
    directos: ['Más clases en directo', `Las clases en directo de ${mes} a las que vienes.`],
  }
  const pestanas: Pestana[] = (r?.premios || []).map((pr) => ({
    clave: pr.clave,
    titulo: nombres[pr.clave]?.[0] || pr.titulo,
    texto: nombres[pr.clave]?.[1] || `${pr.texto.replace(' en el mes', '')} en ${mes}`,
    u: (pr.unidad as Unidad) || PUNTOS,
    tabla: pr.tabla,
    como: comos[pr.clave] || '',
  }))
  const [elegida, setElegida] = useState('puntos')
  const pe = pestanas.find((x) => x.clave === elegida) || pestanas[0]
  const t = pe?.tabla
  const top = (t?.top || []).slice(0, limite)
  const [a, b, c] = [top[0], top[1], top[2]]
  const resto = top.slice(3)
  const yoFuera = t?.yo && !top.some((f) => f.yo) ? t.yo : null
  const sinEmpezar = !!r?.empieza

  return (
    <section className={`${CAJA} overflow-hidden`}>
      <div className="px-4 pt-5 sm:px-6 sm:pt-6">
        <h2 className="text-[22px] font-bold text-[#0B1033]" style={POPPINS}>
          Clasificación de {mes}
        </h2>
        {/* Sin subtítulo (06/12/2026, a petición del usuario). Solo se dice
            cuándo empieza si aún no ha empezado. */}
        {r?.empieza ? (
          <p className="mt-0.5 text-[13.5px] text-[#4B5563]">Empieza el {diaLargo(r.empieza)}.</p>
        ) : null}
      </div>
      <div className="mt-4 flex flex-wrap gap-2 px-4 sm:px-6" role="tablist">
        {pestanas.map((x) => {
          const on = x.clave === pe?.clave
          return (
            <button
              key={x.clave}
              role="tab"
              aria-selected={on}
              onClick={() => setElegida(x.clave)}
              className={`inline-flex h-9 shrink-0 items-center gap-2 rounded-full border pl-1.5 pr-3.5 text-[13.5px] font-semibold transition-colors ${
                on ? 'border-[#0B1033] bg-[#0B1033] text-white' : 'border-[#E4E7EE] bg-white text-[#374151] hover:border-[#C9CFDB]'
              }`}
            >
              <HexIcono size={24} tono={TONO_PREMIO[x.clave] || 2}>
                {React.cloneElement(ICONO_PREMIO[x.clave] as React.ReactElement<any>, { size: 12, strokeWidth: 2.4 })}
              </HexIcono>
              {x.titulo}
            </button>
          )
        })}
      </div>
      <p className="px-4 pt-3 text-[13px] text-[#6B7280] sm:px-6">{pe?.texto}</p>

      {cargando && !t ? (
        <div className="m-5 h-[240px] animate-pulse rounded-2xl bg-[#F3F5FA]" />
      ) : sinEmpezar ? (
        <>
          <PodioLibre texto={`El podio de ${mes} está libre: empieza el ${diaLargo(r!.empieza!)}. ${pe?.como}`} />
        </>
      ) : (
        <>
          {t && top.length ? <TuPuesto t={t} u={pe.u} como={pe.como} hrefSumar={hrefSumar} /> : null}
          {!top.length ? (
            <PodioLibre texto={`Aún no hay nadie. ${pe?.como} Lo primero que hagas te pone arriba del todo.`} />
          ) : (
            <>
              <div className="mx-auto mt-8 grid max-w-[620px] grid-cols-3 items-end gap-2 px-4 sm:gap-5">
                <Escalon f={b} lugar={2} u={pe.u} />
                <Escalon f={a} lugar={1} u={pe.u} />
                <Escalon f={c} lugar={3} u={pe.u} />
              </div>
              {resto.length || yoFuera ? (
                <ul className="space-y-0.5 border-t border-[#EEF1F7] px-2 py-3 sm:px-4">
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

export function SalonDeLaFama({ r }: { r: R | null }) {
  const fama = r?.fama || []
  if (!fama.length) return null
  const titulos: Record<string, string> = Object.fromEntries((r?.premios || []).map((x) => [x.clave, x.titulo]))
  return (
    <section className={`${CAJA} p-4 sm:p-6`}>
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

// El sorteo como una papeleta de verdad (01/12/2026; usuario: «tus papeletas
// y salen como 5, no se entiende… "más papeletas, más posibilidades" con un
// check, medio barato»). Arriba el premio; abajo, cortadas por la línea de
// puntos, las papeletas que lleva y lo que le falta para la siguiente. Las
// muescas se recortan con una máscara: valen sobre cualquier fondo.
const MUESCA = 12
function corte(lado: 'arriba' | 'abajo'): React.CSSProperties {
  const y = lado === 'abajo' ? '100%' : '0'
  const m = `radial-gradient(circle ${MUESCA}px at 0 ${y}, #0000 97%, #000) left / 51% 100% no-repeat, radial-gradient(circle ${MUESCA}px at 100% ${y}, #0000 97%, #000) right / 51% 100% no-repeat`
  return { WebkitMask: m, mask: m }
}

function MiniPapeleta({ n, apagada }: { n: number; apagada?: boolean }) {
  const m = `radial-gradient(circle 6px at 0 50%, #0000 97%, #000) left / 51% 100% no-repeat, radial-gradient(circle 6px at 100% 50%, #0000 97%, #000) right / 51% 100% no-repeat`
  return (
    <span
      className={`relative inline-flex h-[54px] w-[78px] shrink-0 items-center justify-center rounded-lg ${apagada ? 'bg-[#E3E9F6] text-[#8A94B0]' : 'bg-gradient-to-br from-[#2563EB] to-[#1D0084] text-white'}`}
      style={{ WebkitMask: m, mask: m }}
    >
      <span className="absolute inset-y-2 left-[22px] border-l-[1.5px] border-dashed border-current opacity-40" />
      <span className="ml-4 text-[26px] font-bold tabular-nums leading-none" style={POPPINS}>
        {n}
      </span>
    </span>
  )
}

export function Sorteo({ p }: { p: P }) {
  const s = p.sorteo
  const mes = mesCorto(s.mes_nombre)
  const hechos = p.por_papeleta - s.para_la_siguiente
  const pct = s.empieza ? 0 : Math.round((hechos / p.por_papeleta) * 100)
  return (
    <section style={{ filter: 'drop-shadow(0 0 0.6px rgba(16,24,40,0.28)) drop-shadow(0 6px 14px rgba(29,0,132,0.07))' }}>
      <div className="relative overflow-hidden rounded-t-2xl bg-[#1D0084] px-5 pb-6 pt-5 text-white" style={corte('abajo')}>
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(255,255,255,0.07) 1px, transparent 1px), radial-gradient(circle 260px at 100% 0%, rgba(77,163,255,0.55), transparent 70%)',
            backgroundSize: '18px 18px, auto',
          }}
        />
        <Gift size={92} strokeWidth={1.2} className="pointer-events-none absolute -bottom-3 -right-2 rotate-[-12deg] text-white/10" />
        <div className="relative flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-[13px] font-semibold text-white/90">
            <Ticket size={18} strokeWidth={2} /> Sorteo de {mes}
          </p>
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[12px] font-semibold text-white">
            {s.empieza ? `Empieza el ${diaLargo(s.empieza)}` : enDias(s.el)}
          </span>
        </div>
        <p className="relative mt-4 text-[13px] font-medium text-[#A9C9FF]">El premio</p>
        <p className="relative mt-0.5 text-[21px] font-bold leading-snug" style={POPPINS}>
          {p.premio}
        </p>
        <p className="relative mt-1.5 text-[13px] text-white/80">Se sortea el {diaLargo(s.el)}.</p>
      </div>

      <div className="rounded-b-2xl bg-white px-5 pb-5 pt-5" style={corte('arriba')}>
        <div className="flex items-center gap-4">
          <MiniPapeleta n={s.papeletas} apagada={!s.papeletas} />
          <div className="min-w-0">
            <p className="text-[16px] font-bold leading-tight text-[#0B1033]" style={POPPINS}>
              {s.papeletas === 0 ? 'Aún sin papeletas' : s.papeletas === 1 ? 'Tienes 1 papeleta' : `Tienes ${s.papeletas} papeletas`}
            </p>
            <p className="mt-0.5 text-[13px] text-[#4B5563]">
              {s.papeletas ? 'Cuantas más, más opciones de ganar.' : 'Con la primera ya entras en el sorteo.'}
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl bg-[#F5F8FE] p-3.5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[13px] font-semibold text-[#0B1033]">{s.empieza ? 'Tu primera papeleta' : 'Tu siguiente papeleta'}</p>
            <p className="text-[13px] font-bold tabular-nums text-[#0b2da0]">
              {s.empieza ? 0 : hechos}/{p.por_papeleta} pts
            </p>
          </div>
          <div className="mt-2 flex gap-1">
            {Array.from({ length: p.por_papeleta }).map((_, i) => (
              <span key={i} className={`h-2 flex-1 rounded-full ${!s.empieza && i < hechos ? 'bg-[#0b2da0]' : 'bg-[#DCE4F4]'}`} />
            ))}
          </div>
          <p className="mt-2.5 flex items-center gap-1.5 text-[12.5px] text-[#4B5563]">
            <span className="rounded-md bg-white px-1.5 py-0.5 font-semibold text-[#0B1033] ring-1 ring-[#E3E8F3]">{p.por_papeleta} pts</span>
            <ArrowRight size={13} className="text-[#8A94B0]" />
            <span className="inline-flex items-center gap-1 rounded-md bg-white px-1.5 py-0.5 font-semibold text-[#0b2da0] ring-1 ring-[#E3E8F3]">
              <Ticket size={13} strokeWidth={2.2} /> 1
            </span>
            <span className="ml-0.5">{s.empieza ? `desde el ${diaLargo(s.empieza)}` : `este mes`}</span>
          </p>
        </div>
        {!s.empieza && pct > 0 && s.para_la_siguiente <= 3 ? (
          <p className="mt-3 text-[13px] font-semibold text-[#0b2da0]">
            ¡Solo {s.para_la_siguiente === 1 ? 'te falta 1 punto' : `te faltan ${s.para_la_siguiente} puntos`}!
          </p>
        ) : null}
        <p className="mt-3 text-[12px] leading-relaxed text-[#6B7390]">
          <a href="/auth/condiciones#sorteo" className="font-semibold text-[#0b2da0]">Bases del sorteo</a>. Apple y Google no participan ni lo patrocinan.
        </p>
      </div>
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
    <section id="sumar" className={`scroll-mt-24 ${CAJA} p-5`}>
      <h3 className="text-[16px] font-bold text-[#0B1033]" style={POPPINS}>
        Cómo sumar puntos
      </h3>
      <ul className="mt-2 divide-y divide-[#F1F3F8]">
        {p.como.map((c) => (
          <li key={c.tipo}>
            <Link href={ENLACES[c.tipo] || '/'} className="group flex items-center gap-3.5 py-3">
              <HexIcono size={34} tono={c.tipo === 'modulo' ? 7 : 2}>
                {React.cloneElement(ICONOS[c.tipo] as React.ReactElement<any>, { size: 16, strokeWidth: 2.2 })}
              </HexIcono>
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

function cuando(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'Europe/Amsterdam' })
}

function Actividad({ p }: { p: P }) {
  const [todo, setTodo] = useState(false)
  const lista = todo ? p.historial : p.historial.slice(0, 8)
  return (
    <section className={`${CAJA} p-4 sm:p-6`}>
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

/**
 * Para quien ve lo nuevo (04/12/2026), «Mis puntos» (la barra lateral) no
 * lleva el podio: el podio vive en «Clasificación», arriba. Aquí, una
 * tarjeta con tu puesto del mes y el enlace.
 */
function MiPuestoBreve({ r, p }: { r: R | null; p: P }) {
  const t = r?.premios?.find((x) => x.clave === 'puntos')?.tabla
  const yo = t?.yo
  const mes = mesCorto(r?.mes_nombre || p.mes_nombre)
  return (
    <section className={`${CAJA} p-5`}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-[#0b2da0]">
          <Trophy size={22} strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[16px] font-bold text-[#0B1033]" style={POPPINS}>
            Tu puesto en {mes}
          </h3>
          <p className="mt-0.5 text-[13.5px] leading-relaxed text-[#4B5563]">
            {r?.empieza
              ? `La clasificación empieza el ${diaLargo(r.empieza)}.`
              : !yo
                ? 'Aún no estás en la clasificación del mes. Una clase de la formación ya te pone en ella.'
                : yo.posicion === 1
                  ? `¡Vas primero con ${yo.puntos} puntos!`
                  : `Vas ${yo.posicion}.º con ${yo.puntos} puntos${t?.subir ? `. Te faltan ${t.subir.faltan} para el ${t.subir.puesto}.º` : ''}.`}
          </p>
        </div>
      </div>
      <Link href="/clasificacion" className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#0b2da0] hover:underline">
        Ver la clasificación <ArrowRight size={14} />
      </Link>
    </section>
  )
}

function Cargando() {
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-[420px] animate-pulse rounded-2xl bg-white" />
      <div className="h-[260px] animate-pulse rounded-2xl bg-white" />
    </div>
  )
}

/**
 * La CLASIFICACIÓN entera (04/12/2026, lo nuevo): la que se abre desde la
 * barra de arriba. El podio del mes con sus tres formas de ganar y la lista
 * hasta el 25.º; al lado, tu nivel y el sorteo; debajo, el salón de la fama.
 */
export function ClasificacionCompleta() {
  const p = usePuntos()
  const { r, cargando } = useRanking()
  if (!p) return <Cargando />
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-[26px] font-bold text-[#0B1033] sm:text-[30px]" style={POPPINS}>
            Clasificación
          </h1>
          <p className="text-[14px] text-[#6B7280]">Quién va arriba este mes. Cada mes empezamos todos de cero.</p>
        </div>
        <Link href="/logros" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0b2da0] hover:underline">
          Mis puntos y cómo sumar <ArrowRight size={15} />
        </Link>
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <Clasificacion r={r} cargando={cargando} p={p} limite={25} hrefSumar="/logros#sumar" />
          <SalonDeLaFama r={r} />
        </div>
        <div className="space-y-6">
          <TuNivel p={p} />
          <Sorteo p={p} />
        </div>
      </div>
    </div>
  )
}

export default function Logros() {
  const p = usePuntos()
  // Para quien ve lo nuevo (04/12/2026) esta página es «Mis puntos» (en la
  // barra lateral) y el podio va en «Clasificación» (barra de arriba).
  const loNuevo = useLoNuevo()
  const { r, cargando } = useRanking()
  if (!p) return <Cargando />
  // «Mis puntos» (lo nuevo): tu nivel, cómo sumar, lo sumado, el sorteo y las
  // insignias. El podio, en Clasificación.
  if (loNuevo) {
    return (
      <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div>
          <h1 className="text-[26px] font-bold text-[#0B1033] sm:text-[30px]" style={POPPINS}>
            Mis puntos
          </h1>
          <p className="text-[14px] text-[#6B7280]">Tu nivel, cómo sumar puntos y el sorteo del mes.</p>
        </div>
        <NivelNuevo p={p} />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            <TuNivel p={p} />
            <ComoSumar p={p} />
            <Actividad p={p} />
            <TusInsignias />
          </div>
          <div className="space-y-6">
            <MiPuestoBreve r={r} p={p} />
            <Sorteo p={p} />
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-[26px] font-bold text-[#0B1033] sm:text-[30px]" style={POPPINS}>
            Logros
          </h1>
          <p className="text-[14px] text-[#6B7280]">Cada clase, tarea y lectura suma. Cada mes empezamos todos de cero.</p>
        </div>
        {p.pruebas ? <p className="text-[12px] text-[#9CA3AF]">En pruebas: solo lo ven los administradores y «Lo ven en pruebas».</p> : null}
      </div>
      <NivelNuevo p={p} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <Clasificacion r={r} cargando={cargando} p={p} />
          <Actividad p={p} />
          <TusInsignias />
          <ComoSumar p={p} />
          <SalonDeLaFama r={r} />
        </div>
        <div className="space-y-6">
          <TuNivel p={p} />
          <Sorteo p={p} />
        </div>
      </div>
    </div>
  )
}
