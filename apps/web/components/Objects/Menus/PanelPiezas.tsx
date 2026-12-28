'use client'
/**
 * Las piezas del Panel único (24/12/2026): las pestañas de cada sección, los
 * iconos de cada página, el buscador y los favoritos. Qué hay en cada sección y quién lo ve está en
 * `lib/nawar/panel.ts`; la barra la pinta OrgSidebar, que es la misma en la
 * escuela, en /equipo y en /dash.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { navegar } from '@/lib/nawar/navegar'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { getContactos, type Contacto } from '@services/stats/contactos'
import { useRouter } from 'next/navigation'
import {
  AddressBook,
  Archive,
  BookOpenText,
  Books,
  Briefcase,
  CalendarBlank,
  CalendarCheck,
  CalendarDots,
  CaretRight,
  ChalkboardTeacher,
  ChartBar,
  ChartLineUp,
  ChatCircleDots,
  ChatsCircle,
  Coins,
  Compass,
  EnvelopeSimple,
  Eye,
  Flag,
  Gauge,
  GraduationCap,
  GearSix,
  Globe,
  Handshake,
  HandWaving,
  House,
  Kanban,
  Lightbulb,
  Lightning,
  ListChecks,
  ListStar,
  MagnifyingGlass,
  Megaphone,
  Microphone,
  Note,
  NotePencil,
  Package,
  Phone,
  PlayCircle,
  Presentation,
  Pulse,
  Question,
  Receipt,
  ShieldCheck,
  ShieldWarning,
  SlidersHorizontal,
  Sparkle,
  Star,
  Student,
  Trophy,
  UserCircle,
  CalendarPlus,
  UsersThree,
  Wallet,
  Warning,
  X,
  ChartPieSlice,
  FolderOpen,
  Path,
  Target,
} from '@phosphor-icons/react'
import { buscarPaginas, dondeEstoy, type Donde, type PaginaPanel, type SeccionId, type SeccionPanel } from '@/lib/nawar/panel'

export const ICONO_SECCION: Record<SeccionId, React.ElementType> = {
  inicio: House,
  ventas: Handshake,
  marketing: Megaphone,
  alumnos: Student,
  clases: ChalkboardTeacher,
  equipo: UsersThree,
  dinero: Wallet,
  ajustes: GearSix,
}

/** El icono de cada página, para la barra del administrador (`barraAdmin`). */
export const ICONO_PAGINA: Record<string, React.ElementType> = {
  reuniones: CalendarPlus,
  hoy: House,
  seguimiento: CalendarCheck,
  camino: Path,
  'fin-curso': GraduationCap,
  enfoque: Target,
  'recursos-venta': FolderOpen,
  'dinero-resumen': ChartPieSlice,
  cobros: UserCircle,
  'gastos-mes': Coins,
  planificador: CalendarDots,
  estudio: Lightbulb,
  matriculas: Kanban,
  llamadas: Phone,
  'grabaciones-llamadas': Microphone,
  contactos: AddressBook,
  'tareas-ventas': ListChecks,
  guion: Briefcase,
  'para-hoy': HandWaving,
  'progreso-alumnos': ChartLineUp,
  progreso: ChartLineUp,
  'tareas-semana': NotePencil,
  retos: Microphone,
  notas: Note,
  consultas: Question,
  mensajes: ChatCircleDots,
  usuarios: UserCircle,
  grupos: Eye,
  calendario: CalendarBlank,
  temas: ListStar,
  presentaciones: Presentation,
  grabaciones: PlayCircle,
  dadas: Archive,
  organizar: SlidersHorizontal,
  cursos: Books,
  fallos: Warning,
  chat: ChatsCircle,
  'equipo-hoy': UsersThree,
  'tareas-equipo': ListChecks,
  tableros: Kanban,
  procesos: BookOpenText,
  numeros: ChartBar,
  kpis: Gauge,
  vision: Compass,
  anuncios: Megaphone,
  web: Globe,
  clientes: Wallet,
  plazos: CalendarCheck,
  facturas: Receipt,
  gastos: Coins,
  campanas: Flag,
  canales: ChatsCircle,
  puntos: Trophy,
  reto: Microphone,
  resenas: Star,
  reportes: ShieldWarning,
  correos: EnvelopeSimple,
  novedades: Sparkle,
  escuela: GearSix,
  automatizaciones: Lightning,
  estado: Pulse,
  actualizaciones: Package,
  auditoria: ShieldCheck,
}

/* ── Favoritos ─────────────────────────────────────────────────────────────
   Los mismos de antes (17/11/2026: «las importantes salen abajo»), en este
   navegador y con el mismo formato (`dirección|nombre`), así que los que ya
   estaban marcados siguen: de una entrada vieja se busca la página que hoy
   está en esa dirección. */
const CLAVE = 'nawar.panel.favoritos'
const EVENTO = 'nawar-favoritos'

export function useFavoritos(secciones: SeccionPanel[]) {
  const [guardados, setGuardados] = useState<string[]>([])
  useEffect(() => {
    const leer = () => {
      try {
        const f = JSON.parse(localStorage.getItem(CLAVE) || '[]')
        setGuardados(Array.isArray(f) ? f.filter((x) => typeof x === 'string') : [])
      } catch {
        setGuardados([])
      }
    }
    leer()
    window.addEventListener(EVENTO, leer)
    return () => window.removeEventListener(EVENTO, leer)
  }, [])
  const deGuardado = (g: string) => {
    const [ruta, q] = g.split('|')[0].split('?')
    return dondeEstoy(secciones, ruta, q ? `?${q}` : '')
  }
  const favoritos = useMemo(() => {
    const vistos = new Set<string>()
    return guardados
      .map(deGuardado)
      .filter((d): d is Donde => !!d && !vistos.has(d.hoja.href) && !!vistos.add(d.hoja.href))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guardados, secciones])
  const alternar = (pg: PaginaPanel) => {
    const es = (g: string) => deGuardado(g)?.hoja.href === pg.href
    const nuevos = guardados.some(es) ? guardados.filter((g) => !es(g)) : [...guardados, `${pg.href}|${pg.label}`]
    setGuardados(nuevos)
    try {
      localStorage.setItem(CLAVE, JSON.stringify(nuevos))
      window.dispatchEvent(new Event(EVENTO))
    } catch {}
  }
  return { favoritos, alternar }
}

/** Una página en la barra o en el buscador: con su sección delante si su
 *  nombre solo no se entiende («Tareas» hay en Ventas, Alumnos y Equipo). */
export const nombreConSeccion = (d: { hoja: PaginaPanel; seccion: SeccionPanel }) => (/^(Tareas|Grabaciones|Recursos|Hoy)$/.test(d.hoja.label) ? `${d.hoja.label} · ${d.seccion.label}` : d.hoja.label)

/* ── Las pestañas de la sección, arriba de la página ─────────────────────── */
export function TiraPanel({
  donde,
  dir,
  avisos,
  favorita,
  onFavorita,
  soloEscritorio,
  enLaBarra = null,
}: {
  donde: Donde
  dir: (href: string) => string
  /** Un número junto a una pestaña (el chat sin leer). */
  avisos: Record<string, number>
  favorita: boolean
  onFavorita: () => void
  /** Un chat ocupa la pantalla entera: en el móvil no lleva pestañas. */
  soloEscritorio: boolean
  /** El administrador ve cada página en la barra lateral: en el ordenador no
   *  lleva pestañas, solo las que en la barra van juntas (`juntas`). */
  enLaBarra?: { juntas: boolean } | null
}) {
  const { seccion, pagina, hoja } = donde
  const caja = useRef<HTMLDivElement>(null)
  // El alto, para las páginas que ocupan la pantalla entera (chat, tableros…).
  useEffect(() => {
    const el = caja.current
    if (!el) return
    const html = document.documentElement
    const medir = () => html.style.setProperty('--tira-h', `${el.offsetHeight}px`)
    medir()
    html.classList.add('con-tira')
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => {
      ro.disconnect()
      html.classList.remove('con-tira')
      html.style.removeProperty('--tira-h')
    }
  }, [])
  // En el móvil, la pestaña en la que estás siempre a la vista.
  useEffect(() => {
    const el = caja.current?.querySelector<HTMLElement>('nav [aria-current="page"]')
    const marco = el?.parentElement
    if (el && marco) marco.scrollLeft = Math.max(0, el.offsetLeft - marco.clientWidth / 2 + el.offsetWidth / 2)
  }, [pagina.id, seccion.id])

  return (
    <div ref={caja} className={`bg-white border-b border-[#E6EAF3] ${soloEscritorio ? 'max-md:hidden' : ''} ${enLaBarra && !enLaBarra.juntas ? 'md:hidden' : ''}`}>
      <div className={`flex items-center ${enLaBarra ? 'md:hidden' : ''}`}>
        <nav aria-label={seccion.label} className="relative flex-1 min-w-0 flex gap-6 overflow-x-auto sin-barra px-4 sm:px-9">
          {seccion.paginas.map((pg) => {
            const on = pg.id === pagina.id
            const n = avisos[pg.id] || 0
            return (
              <Link
                key={pg.id}
                prefetch={false}
                href={dir(pg.href)}
                aria-current={on ? 'page' : undefined}
                className={`shrink-0 h-12 flex items-center gap-1.5 text-[14.5px] whitespace-nowrap border-b-2 transition-colors ${
                  on ? 'font-semibold text-[#0b2da0] border-[#0b2da0]' : 'font-medium text-[#5B6382] border-transparent hover:text-[#0B1033]'
                }`}
              >
                {pg.label}
                {n ? (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#0b2da0] text-white text-[10.5px] font-bold flex items-center justify-center">
                    <i className="cifra-centrada">{n > 99 ? '99+' : n}</i>
                  </span>
                ) : null}
              </Link>
            )
          })}
        </nav>
        <button
          type="button"
          onClick={onFavorita}
          aria-pressed={favorita}
          aria-label={favorita ? `Quitar ${hoja.label} de favoritos` : `Poner ${hoja.label} en favoritos`}
          title={favorita ? 'Quitar de favoritos' : 'Poner en favoritos: sale en la barra'}
          className={`shrink-0 max-md:hidden w-10 h-10 mr-6 flex items-center justify-center transition-colors ${favorita ? 'text-[#0b2da0]' : 'text-[#A3AAC2] hover:text-[#0b2da0]'}`}
        >
          <Star size={18} weight={favorita ? 'fill' : 'regular'} />
        </button>
      </div>
      {pagina.sub ? (
        <div className="flex gap-2 overflow-x-auto sin-barra px-4 sm:px-9 pt-2.5 pb-2.5 border-t border-[#EEF1F7]">
          {pagina.sub.map((h) => {
            const on = h.id === hoja.id
            return (
              <Link
                key={h.id}
                prefetch={false}
                href={dir(h.href)}
                aria-current={on ? 'page' : undefined}
                className={`shrink-0 h-8 px-3.5 rounded-full border text-[13.5px] font-medium flex items-center whitespace-nowrap transition-colors ${
                  on ? 'border-[#0b2da0] text-[#0b2da0]' : 'border-[#E1E6F1] text-[#5B6382] hover:text-[#0B1033]'
                }`}
              >
                {h.label}
              </Link>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

/* ── El buscador ───────────────────────────────────────────────────────────
   Arriba en el ordenador; en el móvil, lo primero del menú. */
/** La ficha de una persona, traída solo cuando se abre: pesa y casi nunca hace falta. */
const FichaPersona = dynamic(() => import('@components/Dashboard/Pages/Panel/Ficha'), { ssr: false })

const QUE_ES_PERSONA: Record<string, string> = { alumno: 'Alumno', 'en-pago': 'Llegó al pago', pidio: 'Pidió plaza', lead: 'Lead' }

/** Las personas que encajan con lo escrito, preguntadas al servidor al parar de
 *  escribir (25/12/2026). Solo para quien ve Contactos (los administradores). */
function usePersonas(q: string, puede: boolean) {
  const org = useOrg() as any
  const token = (useLHSession() as any)?.data?.tokens?.access_token
  const [res, setRes] = useState<{ q: string; lista: Contacto[] }>({ q: '', lista: [] })
  const t = q.trim()
  const activo = puede && t.length >= 2 && !!org?.id && !!token
  useEffect(() => {
    if (!activo) return
    let vivo = true
    const id = window.setTimeout(() => {
      getContactos(org.id, t, token, 6).then((r) => vivo && setRes({ q: t, lista: r?.contactos ?? [] }))
    }, 220)
    return () => {
      vivo = false
      window.clearTimeout(id)
    }
  }, [t, activo, org?.id, token])
  return { personas: activo && t.toLowerCase().startsWith(res.q.toLowerCase()) && res.q ? res.lista : [], buscando: activo && res.q !== t }
}

export function BuscadorPanel({ secciones, dir, enMenu = false, sobreAzul = false, estrecho = false }: { secciones: SeccionPanel[]; dir: (href: string) => string; enMenu?: boolean; sobreAzul?: boolean; estrecho?: boolean }) {
  const [q, setQ] = useState('')
  const [abierto, setAbierto] = useState(false)
  const [elegido, setElegido] = useState(0)
  const router = useRouter()
  const caja = useRef<HTMLDivElement>(null)
  const [ficha, setFicha] = useState('')
  const conPersonas = secciones.some((s) => s.id === 'ventas')
  const { personas, buscando } = usePersonas(q, conPersonas)
  const hallados = buscarPaginas(secciones, q).slice(0, personas.length ? 4 : 8)
  const total = hallados.length + personas.length
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false)
    }
    document.addEventListener('mousedown', fuera)
    return () => document.removeEventListener('mousedown', fuera)
  }, [abierto])
  const limpiar = () => {
    setQ('')
    setAbierto(false)
    setElegido(0)
  }
  const claro = !sobreAzul
  const lista = q.trim() ? (
    <div
      className={
        enMenu
          ? 'mt-2 rounded-[14px] overflow-hidden bg-white'
          : `absolute right-0 ${estrecho ? 'w-[340px]' : 'left-0'} top-[calc(100%+6px)] rounded-xl border border-[#E1E6F1] bg-white shadow-[0_12px_32px_rgba(11,16,51,0.12)] py-1.5`
      }
    >
      {hallados.map(({ pagina, seccion }, i) => (
        <Link
          key={pagina.href}
          prefetch={false}
          href={dir(pagina.href)}
          onClick={limpiar}
          onMouseEnter={() => setElegido(i)}
          className={`flex items-center gap-2 px-4 ${enMenu ? 'min-h-[46px]' : 'h-10'} text-[14.5px] ${i === elegido && !enMenu ? 'text-[#0b2da0]' : 'text-[#0B1033]'}`}
        >
          <span className="font-medium truncate">{pagina.label}</span>
          <span className="ml-auto shrink-0 text-[13px] text-[#6B7393]">{seccion.label}</span>
          <CaretRight size={12} weight="bold" className="shrink-0 text-[#A3AAC2]" />
        </Link>
      ))}
      {personas.length ? (
        <p className={`px-4 pb-1 text-[12.5px] text-[#6B7393] ${hallados.length ? 'mt-1.5 border-t border-[#EEF1F7] pt-2.5' : 'pt-1'}`}>Personas</p>
      ) : null}
      {personas.map((c, i) => (
        <button
          key={c.email}
          type="button"
          onClick={() => {
            setFicha(c.email)
            limpiar()
          }}
          onMouseEnter={() => setElegido(hallados.length + i)}
          className={`w-full flex items-center gap-3 px-4 py-1.5 text-left ${enMenu ? 'min-h-[52px]' : ''} ${hallados.length + i === elegido && !enMenu ? 'text-[#0b2da0]' : 'text-[#0B1033]'}`}
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14.5px] font-medium">{c.nombre || c.email}</span>
            <span className="block truncate text-[13px] text-[#5B6382]">{[c.nombre ? c.email : '', c.telefono].filter(Boolean).join(' · ')}</span>
          </span>
          <span className="shrink-0 text-[13px] text-[#6B7393]">{QUE_ES_PERSONA[c.etapa] ?? ''}</span>
        </button>
      ))}
      {!total && buscando ? <p className="px-4 py-2.5 text-[14px] text-[#5B6382]">Buscando…</p> : null}
      {!total && !buscando ? <p className="px-4 py-2.5 text-[14px] text-[#5B6382]">Nada con «{q.trim()}».</p> : null}
    </div>
  ) : null
  return (
    <div ref={caja} className={`relative ${enMenu ? '' : estrecho ? 'w-full max-w-[220px]' : 'w-full max-w-[420px]'}`}>
      <label
        className={`flex items-center gap-2 h-10 px-3 rounded-[10px] border transition-colors ${
          claro ? 'bg-[#F5F7FB] border-[#E6EAF3] text-[#5B6382] focus-within:border-[#0b2da0] focus-within:bg-white' : 'bg-white/[0.12] border-white/15 text-white/85 focus-within:border-white/50'
        }`}
      >
        <MagnifyingGlass size={16} weight="bold" className="shrink-0" />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setAbierto(true)
            setElegido(0)
          }}
          onFocus={() => setAbierto(true)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') limpiar()
            if (e.key === 'ArrowDown') (e.preventDefault(), setElegido((n) => Math.min(n + 1, total - 1)))
            if (e.key === 'ArrowUp') (e.preventDefault(), setElegido((n) => Math.max(n - 1, 0)))
            if (e.key === 'Enter' && hallados[elegido]) {
              navegar(router, dir(hallados[elegido].pagina.href))
              limpiar()
              ;(e.target as HTMLInputElement).blur()
            } else if (e.key === 'Enter' && personas[elegido - hallados.length]) {
              setFicha(personas[elegido - hallados.length].email)
              limpiar()
              ;(e.target as HTMLInputElement).blur()
            }
          }}
          placeholder={conPersonas ? 'Buscar una persona o una página' : 'Buscar en el Panel'}
          aria-label="Buscar en el Panel"
          className={`flex-1 min-w-0 bg-transparent text-[14.5px] outline-none ${claro ? 'text-[#0B1033] placeholder:text-[#6B7393]' : 'text-white placeholder:text-white/75'}`}
        />
        {q ? (
          <button type="button" aria-label="Borrar" onClick={limpiar} className="shrink-0">
            <X size={14} weight="bold" />
          </button>
        ) : null}
      </label>
      {enMenu || abierto ? lista : null}
      {ficha && typeof document !== 'undefined' ? createPortal(<FichaPersona email={ficha} onClose={() => setFicha('')} />, document.body) : null}
    </div>
  )
}
