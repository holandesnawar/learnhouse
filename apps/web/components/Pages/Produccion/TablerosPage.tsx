'use client'
/**
 * `/tableros` (19/11/2026): los tableros de producción de la formación, como
 * el Deck de Nextcloud pero dentro de la escuela y separados por curso
 * (A0-A1, A1-A2…). A la izquierda los cursos con sus tableros; a la derecha
 * el tablero en columnas con sus tarjetas, que se arrastran. Cada tarjeta se
 * abre en su ficha (`FichaTarjeta`). Para el equipo: los administradores
 * crean cursos y tableros; los profes trabajan dentro (tarjetas, columnas,
 * enlaces, archivos, comentarios).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { DragDropContext, Draggable, Droppable, type DropResult } from '@hello-pangea/dnd'
import {
  Archive,
  CalendarBlank,
  CaretDown,
  ChatCircle,
  CheckCircle,
  Circle,
  CloudArrowDown,
  Copy,
  DotsThree,
  FunnelSimple,
  GearSix,
  Kanban,
  LinkSimple,
  LockSimple,
  ShareNetwork,
  UsersThree,
  List,
  MagnifyingGlass,
  Paperclip,
  PencilSimple,
  Plus,
  SidebarSimple,
  TextAlignLeft,
  Trash,
  X,
} from '@phosphor-icons/react'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import FotoPersona, { FotosEquipo } from './FotoPersona'
import { confirmar } from '@/lib/nawar/confirmar'
import { estadoFecha, fechaCorta, FILTRO_VACIO, hayFiltro, ordenEntre, pasaFiltro, porColumna, type Filtro } from '@/lib/nawar/produccion'
import {
  borrarColumna,
  borrarTablero,
  buscarTarjetas,
  cambiarColumna,
  cambiarTablero,
  cambiarTarjeta,
  crearColumna,
  crearTarjeta,
  getArchivadas,
  getProximas,
  getTablero,
  getTodo,
  type Curso,
  type Etiqueta,
  type Tarjeta,
  type TarjetaCompleta,
  type TarjetaEnLista,
  type TableroResumen,
  type Todo,
  type VistaTablero,
} from '@services/produccion/produccion'
import FichaTarjeta, { ChipEtiqueta } from './FichaTarjeta'
import { AjustesCurso, CAMPO, Duplicar, ElegirColor, ImportarNextcloud, NuevoCurso, NuevoTablero, PRIMARIO, SECUNDARIO, Ventana } from './Dialogos'
import EnLateral from '@components/Objects/Menus/EnLateral'
import { useHuecoLateral } from '@/lib/nawar/lateral'
import { POPPINS } from '@components/Pages/Equipo/estilo'
import CompartirTablero from './Compartir'
import { useSearchParams } from 'next/navigation'
import { useRecordado } from '@/lib/nawar/recordado'

const hoyNL = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' })

type Dialogo =
  | { tipo: 'curso' }
  | { tipo: 'ajustes'; curso: Curso }
  | { tipo: 'tablero'; cursoId: number }
  | { tipo: 'editar-tablero'; tablero: TableroResumen }
  | { tipo: 'duplicar'; tablero: TableroResumen }
  | { tipo: 'compartir'; tablero: TableroResumen }
  | { tipo: 'nextcloud' }
  | { tipo: 'archivadas' }

type Vista = { tipo: 'tablero'; id: number } | { tipo: 'proximas' } | { tipo: 'buscar'; q: string } | { tipo: 'nada' }

/** Un color por persona con quien se comparte un tablero: rojo, azul, verde… */
const COLORES_COMPARTIDO = ['#DC2626', '#025dc7', '#15803D', '#7C3AED', '#C2410C', '#0E7490', '#BE185D', '#4338CA']

function leerPlegados(): number[] {
  try {
    return JSON.parse(localStorage.getItem('nawar.tableros.plegados') || '[]')
  } catch {
    return []
  }
}

function guardarPlegados(l: number[]) {
  try {
    localStorage.setItem('nawar.tableros.plegados', JSON.stringify(l))
  } catch {
    /* sin almacenamiento */
  }
}

// ── Estilo (07/12/2026): limpio, sin fondos al pasar el ratón; el color solo
// donde dice algo (etiquetas, fecha vencida, el punto de cada columna).

/** El punto de color de cada columna, por su sitio en el tablero. */
const COLOR_COLUMNA = ['#9AA3B5', '#2F6FEB', '#D97706', '#7C3AED', '#16A34A', '#DB2777', '#0891B2']
export const colorColumna = (i: number) => COLOR_COLUMNA[i % COLOR_COLUMNA.length]

function MenuFlotante({ abierto, onCerrar, children, derecha }: { abierto: boolean; onCerrar: () => void; children: React.ReactNode; derecha?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!abierto) return
    const f = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onCerrar()
    }
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar()
    setTimeout(() => document.addEventListener('mousedown', f), 0)
    window.addEventListener('keydown', k)
    return () => {
      document.removeEventListener('mousedown', f)
      window.removeEventListener('keydown', k)
    }
  }, [abierto, onCerrar])
  if (!abierto) return null
  return (
    <div
      ref={ref}
      className={`absolute z-30 top-full mt-1.5 ${derecha ? 'right-0' : 'left-0'} min-w-[220px] rounded-xl border border-[#E6E8EE] bg-white p-1.5 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)]`}
    >
      {children}
    </div>
  )
}

function OpcionMenu({ icono, children, onClick, peligro }: { icono: React.ReactNode; children: React.ReactNode; onClick: () => void; peligro?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13.5px] ${peligro ? 'text-[#B42318] hover:text-[#7A1A12]' : 'text-[#4B5565] hover:text-[#0B1020]'}`}
    >
      <span className="w-4 flex justify-center">{icono}</span>
      {children}
    </button>
  )
}

const COLOR_FECHA: Record<string, string> = {
  vencida: 'bg-[#FEF0EE] text-[#B42318]',
  hoy: 'bg-[#FFF6E5] text-[#93370D]',
  pronto: 'text-[#0b2da0]',
  luego: 'text-[#4B5565]',
  hecha: 'text-[#15803D]',
}

export function ChipFecha({ vence, hecha, hoy }: { vence: string; hecha: string; hoy: string }) {
  const e = estadoFecha(vence, hecha, hoy)
  if (!vence) return null
  const fondo = e === 'vencida' || e === 'hoy'
  return (
    <span className={`inline-flex items-center gap-1 h-[22px] rounded-md text-[12px] font-medium tabular-nums ${fondo ? 'px-1.5' : ''} ${COLOR_FECHA[e] || COLOR_FECHA.luego}`}>
      {e === 'hecha' ? <CheckCircle size={14} weight="fill" /> : <CalendarBlank size={14} />}
      {e === 'hoy' ? 'Hoy' : fechaCorta(vence, hoy)}
    </span>
  )
}

function Avatares({ personas, tam = 22 }: { personas: { id: number; nombre: string }[]; tam?: number }) {
  if (!personas.length) return null
  const vistos = personas.slice(0, 3)
  return (
    <span className="flex -space-x-1.5" title={personas.map((p) => p.nombre).join(', ')}>
      {vistos.map((p) => (
        <span key={`${p.id}-${p.nombre}`} className="rounded-full ring-2 ring-white">
          <FotoPersona id={p.id} nombre={p.nombre} size={tam} />
        </span>
      ))}
      {personas.length > 3 ? (
        <span style={{ width: tam, height: tam }} className="rounded-full ring-2 ring-white bg-[#EEF0F4] text-[10.5px] font-semibold text-[#4B5565] flex items-center justify-center">
          +{personas.length - 3}
        </span>
      ) : null}
    </span>
  )
}

/** Anillo pequeño con lo hecho de un tablero. */
function Anillo({ hechas, total, tam = 16 }: { hechas: number; total: number; tam?: number }) {
  const r = tam / 2 - 2
  const c = 2 * Math.PI * r
  const p = total ? hechas / total : 0
  return (
    <svg width={tam} height={tam} viewBox={`0 0 ${tam} ${tam}`} className="shrink-0 -rotate-90" aria-hidden>
      <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke="#E6E8EE" strokeWidth={2} />
      {p > 0 ? <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke={p >= 1 ? '#16A34A' : '#0b2da0'} strokeWidth={2} strokeDasharray={`${c * p} ${c}`} strokeLinecap="round" /> : null}
    </svg>
  )
}

function TarjetaPequena({ t, etiquetas, hoy }: { t: Tarjeta; etiquetas: Map<number, Etiqueta>; hoy: string }) {
  const suyas = t.etiquetas.map((i) => etiquetas.get(i)).filter(Boolean) as Etiqueta[]
  const iconos = t.tiene_descripcion || t.n_enlaces || t.n_adjuntos || t.n_comentarios
  const hayPie = t.vence || iconos || t.asignados.length
  return (
    <>
      {suyas.length ? (
        <div className="flex flex-wrap gap-1 mb-2">
          {suyas.map((e) => (
            <ChipEtiqueta key={e.id} e={e} pequena />
          ))}
        </div>
      ) : null}
      <p className={`flex items-start gap-1.5 text-[14px] font-medium leading-[1.4] break-words ${t.hecha_at ? 'text-[#8A93A3]' : 'text-[#0B1020]'}`}>
        {t.hecha_at ? <CheckCircle size={16} weight="fill" className="mt-[2px] shrink-0 text-[#16A34A]" /> : null}
        <span className={t.hecha_at ? 'line-through decoration-[#8A93A3]/50' : ''}>{t.titulo}</span>
      </p>
      {hayPie ? (
        <div className="mt-2.5 flex items-center gap-2.5 min-h-[22px]">
          <ChipFecha vence={t.vence} hecha={t.hecha_at} hoy={hoy} />
          {iconos ? (
            <span className="flex items-center gap-2 text-[#8A93A3] text-[12px] tabular-nums">
              {t.tiene_descripcion ? <TextAlignLeft size={14} aria-label="Con descripción" /> : null}
              {t.n_enlaces ? (
                <span className="inline-flex items-center gap-0.5" title="Enlaces">
                  <LinkSimple size={14} />
                  {t.n_enlaces}
                </span>
              ) : null}
              {t.n_adjuntos ? (
                <span className="inline-flex items-center gap-0.5" title="Archivos">
                  <Paperclip size={14} />
                  {t.n_adjuntos}
                </span>
              ) : null}
              {t.n_comentarios ? (
                <span className="inline-flex items-center gap-0.5" title="Comentarios">
                  <ChatCircle size={14} />
                  {t.n_comentarios}
                </span>
              ) : null}
            </span>
          ) : null}
          <span className="ml-auto">
            <Avatares personas={t.asignados} />
          </span>
        </div>
      ) : null}
    </>
  )
}

function AnadirEnLinea({
  texto,
  placeholder,
  onCrear,
  columna,
  abiertaAlInicio,
  onCerrar,
}: {
  texto: string
  placeholder: string
  onCrear: (v: string) => Promise<boolean>
  columna?: boolean
  abiertaAlInicio?: boolean
  onCerrar?: () => void
}) {
  const [abierto, setAbiertoBase] = useState(!!abiertaAlInicio)
  const setAbierto = (v: boolean) => {
    setAbiertoBase(v)
    if (!v) onCerrar?.()
  }
  const [valor, setValor] = useState('')
  const [enviando, setEnviando] = useState(false)
  async function enviar() {
    const v = valor.trim()
    if (!v || enviando) return
    setEnviando(true)
    const ok = await onCrear(v)
    setEnviando(false)
    if (ok) setValor('')
  }
  if (!abierto)
    return (
      <button
        onClick={() => setAbierto(true)}
        className={
          columna
            ? 'w-full h-10 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#D5D9E2] text-[13.5px] font-medium text-[#8A93A3] hover:text-[#0B1020] hover:border-[#B7BDCB]'
            : 'w-full flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-[#8A93A3] hover:text-[#0B1020]'
        }
      >
        <Plus size={14} weight="bold" /> {texto}
      </button>
    )
  return (
    <div className="rounded-[10px] bg-white border border-[#0b2da0]/40 ring-[3px] ring-[#0b2da0]/8 p-2.5">
      <textarea
        autoFocus
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            enviar()
          }
          if (e.key === 'Escape') setAbierto(false)
        }}
        rows={2}
        placeholder={placeholder}
        className="w-full resize-none text-[14px] text-[#0B1020] placeholder:text-[#A0A7B5] outline-none"
      />
      <div className="mt-1.5 flex items-center gap-1.5">
        <button onClick={enviar} disabled={!valor.trim() || enviando} className="h-8 px-3 rounded-lg bg-[#0b2da0] text-white text-[12.5px] font-semibold disabled:opacity-40">
          Añadir
        </button>
        <button onClick={() => setAbierto(false)} className="h-8 px-2.5 text-[12.5px] font-medium text-[#8A93A3] hover:text-[#0B1020]">
          Cancelar
        </button>
        <span className="ml-auto text-[11.5px] text-[#A0A7B5]">Intro para añadir</span>
      </div>
    </div>
  )
}

function CabeceraColumna({
  titulo,
  cuenta,
  color,
  admin,
  arrastre,
  onRenombrar,
  onBorrar,
  onNueva,
  soloVer = false,
}: {
  titulo: string
  cuenta: number
  color: string
  admin: boolean
  soloVer?: boolean
  arrastre: any
  onRenombrar: (t: string) => void
  onBorrar: () => void
  onNueva: () => void
}) {
  const [editando, setEditando] = useState(false)
  const [valor, setValor] = useState(titulo)
  const [menu, setMenu] = useState(false)
  useEffect(() => setValor(titulo), [titulo])
  return (
    <div className="flex items-center gap-2 px-1 pb-2.5" {...arrastre}>
      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
      {editando ? (
        <input
          autoFocus
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          onBlur={() => {
            setEditando(false)
            if (valor.trim() && valor.trim() !== titulo) onRenombrar(valor.trim())
            else setValor(titulo)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
            if (e.key === 'Escape') {
              setValor(titulo)
              setEditando(false)
            }
          }}
          className="flex-1 min-w-0 h-7 rounded-md border border-[#0b2da0] px-2 text-[13.5px] font-semibold outline-none"
        />
      ) : (
        <button onDoubleClick={() => !soloVer && setEditando(true)} className="min-w-0 text-left truncate text-[13.5px] font-semibold text-[#0B1020]" title="Doble clic para cambiar el nombre">
          {titulo}
        </button>
      )}
      {!editando ? <span className="shrink-0 text-[12.5px] font-medium text-[#8A93A3] tabular-nums">{cuenta}</span> : null}
      <span className="flex-1" />
      {soloVer ? null : (
      <>
      <button onClick={onNueva} aria-label="Añadir una tarjeta" title="Añadir una tarjeta" className="w-7 h-7 rounded-md flex items-center justify-center text-[#8A93A3] hover:text-[#0B1020]">
        <Plus size={15} weight="bold" />
      </button>
      <div className="relative shrink-0">
        <button onClick={() => setMenu((v) => !v)} aria-label="Opciones de la columna" className="w-7 h-7 rounded-md flex items-center justify-center text-[#8A93A3] hover:text-[#0B1020]">
          <DotsThree size={18} weight="bold" />
        </button>
        <MenuFlotante abierto={menu} onCerrar={() => setMenu(false)} derecha>
          <OpcionMenu
            icono={<PencilSimple size={16} />}
            onClick={() => {
              setMenu(false)
              setEditando(true)
            }}
          >
            Cambiar el nombre
          </OpcionMenu>
          {admin ? (
            <OpcionMenu
              icono={<Trash size={16} />}
              peligro
              onClick={() => {
                setMenu(false)
                onBorrar()
              }}
            >
              Borrar la columna
            </OpcionMenu>
          ) : null}
        </MenuFlotante>
      </div>
      </>
      )}
    </div>
  )
}

/** Una fila de las listas (Próximas, buscar, archivadas): como una tabla limpia. */
function FilaTarjeta({ t, etiquetas, hoy, onAbrir, donde }: { t: Tarjeta; etiquetas: Map<number, Etiqueta>; hoy: string; onAbrir: () => void; donde?: React.ReactNode }) {
  const suyas = t.etiquetas.map((i) => etiquetas.get(i)).filter(Boolean) as Etiqueta[]
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onAbrir}
      onKeyDown={(e) => e.key === 'Enter' && onAbrir()}
      className="group grid grid-cols-[18px_minmax(0,1fr)_auto] sm:grid-cols-[18px_minmax(0,1fr)_200px_96px_72px] items-center gap-x-3 gap-y-1 px-4 py-3 cursor-pointer focus:outline-none focus-visible:bg-[#F7F8FB]"
    >
      {t.hecha_at ? <CheckCircle size={18} weight="fill" className="text-[#16A34A]" /> : <Circle size={18} className="text-[#C3C8D3]" />}
      <div className="min-w-0">
        <p className={`truncate text-[14px] font-medium group-hover:text-[#0b2da0] ${t.hecha_at ? 'text-[#8A93A3] line-through' : 'text-[#0B1020]'}`}>{t.titulo}</p>
        {suyas.length ? (
          <div className="mt-1 flex flex-wrap gap-1">
            {suyas.map((e) => (
              <ChipEtiqueta key={e.id} e={e} pequena />
            ))}
          </div>
        ) : null}
      </div>
      <span className="hidden sm:flex min-w-0 items-center gap-1.5 text-[12.5px] text-[#4B5565]">{donde}</span>
      <span className="hidden sm:block">
        <ChipFecha vence={t.vence} hecha={t.hecha_at} hoy={hoy} />
      </span>
      <span className="flex justify-end">
        <Avatares personas={t.asignados} />
      </span>
      <span className="sm:hidden col-start-2 flex items-center gap-2 text-[12px] text-[#8A93A3]">
        <ChipFecha vence={t.vence} hecha={t.hecha_at} hoy={hoy} />
        {donde}
      </span>
    </div>
  )
}

function ListaTarjetas({
  titulo,
  vacio,
  tarjetas,
  etiquetas,
  hoy,
  onAbrir,
}: {
  titulo: React.ReactNode
  vacio: string
  tarjetas: TarjetaEnLista[]
  etiquetas: Map<number, Etiqueta>
  hoy: string
  onAbrir: (t: TarjetaEnLista) => void
}) {
  const grupos = useMemo(() => {
    const g: { nombre: string; lista: TarjetaEnLista[] }[] = []
    const add = (n: string, l: TarjetaEnLista[]) => l.length && g.push({ nombre: n, lista: l })
    const conFecha = tarjetas.filter((t) => t.vence)
    const sinFecha = tarjetas.filter((t) => !t.vence)
    if (conFecha.length === tarjetas.length && conFecha.length) {
      const en7 = new Date(Date.parse(hoy) + 7 * 86400000).toISOString().slice(0, 10)
      add('Vencidas', conFecha.filter((t) => !t.hecha_at && t.vence.slice(0, 10) < hoy))
      add('Hoy', conFecha.filter((t) => t.vence.slice(0, 10) === hoy))
      add('Esta semana', conFecha.filter((t) => t.vence.slice(0, 10) > hoy && t.vence.slice(0, 10) <= en7))
      add('Más adelante', conFecha.filter((t) => t.vence.slice(0, 10) > en7))
    } else {
      add('', [...conFecha, ...sinFecha])
    }
    return g
  }, [tarjetas, hoy])
  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-8 py-7">
      {titulo}
      {!tarjetas.length ? (
        <div className="mt-10 text-center">
          <CheckCircle size={30} className="mx-auto text-[#C3C8D3]" />
          <p className="mt-2 text-[14px] text-[#8A93A3]">{vacio}</p>
        </div>
      ) : null}
      {grupos.map((g) => (
        <section key={g.nombre} className="mt-7">
          {g.nombre ? (
            <h3 className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-[#0B1020]">
              {g.nombre === 'Vencidas' ? <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" /> : null}
              {g.nombre}
              <span className="font-medium text-[#8A93A3] tabular-nums">{g.lista.length}</span>
            </h3>
          ) : null}
          <div className="rounded-xl border border-[#E6E8EE] bg-white divide-y divide-[#EEF0F4] overflow-hidden">
            {g.lista.map((t) => (
              <FilaTarjeta
                key={t.id}
                t={t}
                etiquetas={etiquetas}
                hoy={hoy}
                onAbrir={() => onAbrir(t)}
                donde={
                  <>
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: t.tablero_color }} />
                    <span className="truncate">
                      {t.curso} · {t.tablero}
                    </span>
                  </>
                }
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}


export default function TablerosPage() {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const { isStaff, loading } = useAdminStatus() as any
  const orgId: number = org?.id

  const [todo, setTodo] = useRecordado<Todo | null>('tableros', null)
  const [error, setError] = useState('')
  const [vista, setVista] = useState<Vista>({ tipo: 'nada' })
  const [tablero, setTablero] = useState<VistaTablero | null>(null)
  const [cargandoTablero, setCargandoTablero] = useState(false)
  const [lista, setLista] = useState<TarjetaEnLista[] | null>(null)
  const [soloMias, setSoloMias] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [ficha, setFicha] = useState<{ tablero: number; id: number } | null>(null)
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const [archivadas, setArchivadas] = useState<Tarjeta[] | null>(null)
  const [filtro, setFiltro] = useState<Filtro>(FILTRO_VACIO)
  const [menuFiltro, setMenuFiltro] = useState(false)
  const [menuTablero, setMenuTablero] = useState(false)
  const [panel, setPanel] = useState(false)
  // La barra de los tableros se esconde, como la de la escuela (08/12/2026).
  const [escondido, setEscondido] = useState(false)
  const hueco = useHuecoLateral()
  useEffect(() => {
    try {
      setEscondido(localStorage.getItem('nawar.tableros.panel.cerrado') === '1')
    } catch {}
  }, [])
  function esconderPanel(v: boolean) {
    setEscondido(v)
    try {
      localStorage.setItem('nawar.tableros.panel.cerrado', v ? '1' : '0')
    } catch {}
  }
  const [plegados, setPlegados] = useState<number[]>([])
  const [verArchivados, setVerArchivados] = useState(false)
  const [nuevaEn, setNuevaEn] = useState<number | null>(null)
  const hoy = hoyNL()
  const admin = !!todo?.yo.admin
  const yo = todo?.yo.id || 0

  useEffect(() => setPlegados(leerPlegados()), [])

  const cargarTodo = useCallback(async () => {
    if (!orgId || !token) return
    try {
      setTodo(await getTodo(orgId, token))
      setError('')
    } catch (e: any) {
      setError(e?.message || 'No se han podido cargar los tableros')
    }
  }, [orgId, token])

  // Desde el 11/12/2026 también entra quien no es del equipo pero tiene un
  // tablero compartido: la API decide (403 si no ve ninguno).
  useEffect(() => {
    if (!loading && token) cargarTodo()
  }, [loading, token, cargarTodo])

  // Lo que pide la dirección (?t=12, ?ver=proximas) o, si no, el primer tablero.
  useEffect(() => {
    if (!todo || vista.tipo !== 'nada') return
    let pedido: Vista | null = null
    try {
      const p = new URLSearchParams(window.location.search)
      const t = Number(p.get('t'))
      if (t && todo.cursos.some((c) => c.tableros.some((b) => b.id === t))) pedido = { tipo: 'tablero', id: t }
      else if (p.get('ver') === 'proximas') pedido = { tipo: 'proximas' }
    } catch {
      /* sin dirección */
    }
    if (!pedido) {
      const primero = todo.cursos.flatMap((c) => c.tableros).find((b) => !b.archivado)
      if (primero) pedido = { tipo: 'tablero', id: primero.id }
    }
    if (pedido) setVista(pedido)
  }, [todo, vista.tipo])

  // La campana lleva a /tableros?t=3&tarjeta=8 («te han mencionado»): abre
  // ese tablero y esa tarjeta, también si la página ya estaba abierta.
  const params = useSearchParams()
  const pedidoT = Number(params?.get('t') || 0)
  const pedidaTarjeta = Number(params?.get('tarjeta') || 0)
  useEffect(() => {
    if (!todo || !pedidoT) return
    if (!todo.cursos.some((c) => c.tableros.some((b) => b.id === pedidoT))) return
    if (vista.tipo !== 'tablero' || vista.id !== pedidoT) setVista({ tipo: 'tablero', id: pedidoT })
    if (pedidaTarjeta) setFicha({ tablero: pedidoT, id: pedidaTarjeta })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todo, pedidoT, pedidaTarjeta])

  // La dirección sigue a lo que se ve, para poder recargar o compartir.
  useEffect(() => {
    // Hasta saber qué se abre, la dirección no se toca (si no, se perdía ?t=).
    if (vista.tipo === 'nada') return
    try {
      const u = new URL(window.location.href)
      u.searchParams.delete('t')
      u.searchParams.delete('ver')
      u.searchParams.delete('tarjeta')
      if (vista.tipo === 'tablero') u.searchParams.set('t', String(vista.id))
      if (vista.tipo === 'proximas') u.searchParams.set('ver', 'proximas')
      window.history.replaceState(null, '', u.toString())
    } catch {
      /* nada */
    }
  }, [vista])

  const cargarTablero = useCallback(
    async (id: number, silencio = false) => {
      if (!silencio) setCargandoTablero(true)
      try {
        const v = await getTablero(orgId, id, token)
        setTablero(v)
      } catch (e: any) {
        toast.error(e?.message || 'No se ha podido abrir el tablero')
      }
      setCargandoTablero(false)
    },
    [orgId, token]
  )

  useEffect(() => {
    if (vista.tipo === 'tablero') {
      if (tablero?.tablero.id !== vista.id) setTablero(null)
      cargarTablero(vista.id)
      setFiltro(FILTRO_VACIO)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vista.tipo === 'tablero' ? vista.id : 0, cargarTablero])

  useEffect(() => {
    if (vista.tipo === 'proximas') {
      setLista(null)
      getProximas(orgId, soloMias, token)
        .then(setLista)
        .catch((e) => toast.error(e?.message || 'No se han podido cargar'))
    } else if (vista.tipo === 'buscar') {
      setLista(null)
      buscarTarjetas(orgId, vista.q, token)
        .then(setLista)
        .catch((e) => toast.error(e?.message || 'No se ha podido buscar'))
    }
  }, [vista, soloMias, orgId, token])

  const cursos = todo?.cursos || []
  const todosTableros = useMemo(() => cursos.flatMap((c) => c.tableros), [cursos])
  const tableroActual = tablero?.tablero
  const cursoActual = cursos.find((c) => c.id === tableroActual?.curso_id)
  const etiquetasCurso = cursoActual?.etiquetas || []
  const etiquetasPorId = useMemo(() => new Map(cursos.flatMap((c) => c.etiquetas).map((e) => [e.id, e])), [cursos])
  const columnas = tablero?.columnas || []
  const visibles = useMemo(() => (tablero?.tarjetas || []).filter((t) => pasaFiltro(t, filtro, yo)), [tablero, filtro, yo])
  const enColumnas = useMemo(() => porColumna(visibles, columnas), [visibles, columnas])
  const filtrando = hayFiltro(filtro)
  const vencidasTotal = todosTableros.filter((b) => !b.archivado).reduce((n, b) => n + (b.vencidas || 0), 0)

  function irA(v: Vista) {
    setVista(v)
    setPanel(false)
  }

  function abrirDesdeLista(t: TarjetaEnLista) {
    setVista({ tipo: 'tablero', id: t.tablero_id })
    setFicha({ tablero: t.tablero_id, id: t.id })
  }

  function plegar(id: number) {
    const n = plegados.includes(id) ? plegados.filter((x) => x !== id) : [...plegados, id]
    setPlegados(n)
    guardarPlegados(n)
  }

  // ── Arrastrar ──
  async function alSoltar(r: DropResult) {
    if (!tablero || !r.destination) return
    const { source, destination, draggableId, type } = r
    if (source.droppableId === destination.droppableId && source.index === destination.index) return
    if (type === 'COLUMNA') {
      const id = Number(draggableId.slice(2))
      const resto = columnas.filter((c) => c.id !== id)
      const orden = ordenEntre(resto, destination.index)
      setTablero({ ...tablero, columnas: [...resto.slice(0, destination.index), { ...columnas.find((c) => c.id === id)!, orden }, ...resto.slice(destination.index)] })
      try {
        await cambiarColumna(orgId, id, { orden }, token)
      } catch (e: any) {
        toast.error(e?.message || 'No se ha podido mover')
        cargarTablero(tablero.tablero.id, true)
      }
      return
    }
    const id = Number(draggableId.slice(2))
    const col = Number(destination.droppableId.slice(2))
    const destino = (enColumnas[col] || []).filter((t) => t.id !== id)
    const orden = ordenEntre(destino, destination.index)
    setTablero({ ...tablero, tarjetas: tablero.tarjetas.map((t) => (t.id === id ? { ...t, columna_id: col, orden } : t)) })
    try {
      await cambiarTarjeta(orgId, id, { columna_id: col, orden }, token)
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido mover')
      cargarTablero(tablero.tablero.id, true)
    }
  }

  async function nuevaTarjeta(columnaId: number, titulo: string) {
    if (!tablero) return false
    try {
      const t = await crearTarjeta(orgId, tablero.tablero.id, columnaId, titulo, token)
      setTablero((v) => (v ? { ...v, tarjetas: [...v.tarjetas, t] } : v))
      return true
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido crear')
      return false
    }
  }

  async function nuevaColumna(titulo: string) {
    if (!tablero) return false
    try {
      const c = await crearColumna(orgId, tablero.tablero.id, titulo, token)
      setTablero((v) => (v ? { ...v, columnas: [...v.columnas, c] } : v))
      return true
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido crear')
      return false
    }
  }

  async function renombrarColumna(id: number, titulo: string) {
    try {
      const c = await cambiarColumna(orgId, id, { titulo }, token)
      setTablero((v) => (v ? { ...v, columnas: v.columnas.map((x) => (x.id === id ? c : x)) } : v))
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido cambiar')
    }
  }

  async function quitarColumna(id: number, titulo: string) {
    if (!(await confirmar(`¿Borrar la columna «${titulo}»? Solo se puede si no tiene tarjetas.`, { boton: 'Borrar', peligro: true }))) return
    try {
      await borrarColumna(orgId, id, token)
      setTablero((v) => (v ? { ...v, columnas: v.columnas.filter((x) => x.id !== id) } : v))
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido borrar')
    }
  }

  function alCambiarTarjeta(t: TarjetaCompleta) {
    setTablero((v) => {
      if (!v) return v
      const fuera = t.archivada || t.tablero_id !== v.tablero.id
      const esta = v.tarjetas.some((x) => x.id === t.id)
      let tarjetas = v.tarjetas
      if (fuera) tarjetas = tarjetas.filter((x) => x.id !== t.id)
      else if (esta) tarjetas = tarjetas.map((x) => (x.id === t.id ? t : x))
      else tarjetas = [...tarjetas, t]
      const n = v.n_archivadas + (t.archivada && esta ? 1 : !t.archivada && !esta && t.tablero_id === v.tablero.id ? -1 : 0)
      return { ...v, tarjetas, n_archivadas: Math.max(0, n) }
    })
    setArchivadas((l) => (l ? (t.archivada ? l.map((x) => (x.id === t.id ? t : x)) : l.filter((x) => x.id !== t.id)) : l))
  }

  function alEtiquetaNueva(e: Etiqueta) {
    setTodo((v) =>
      v
        ? {
            ...v,
            cursos: v.cursos.map((c) => (c.id === e.curso_id && !c.etiquetas.some((x) => x.id === e.id) ? { ...c, etiquetas: [...c.etiquetas, e] } : c)),
          }
        : v
    )
  }

  async function verLasArchivadas() {
    if (!tablero) return
    setDialogo({ tipo: 'archivadas' })
    setArchivadas(null)
    try {
      setArchivadas(await getArchivadas(orgId, tablero.tablero.id, token))
    } catch (e: any) {
      toast.error(e?.message || 'No se han podido cargar')
      setArchivadas([])
    }
  }

  async function archivarTablero(t: TableroResumen) {
    try {
      await cambiarTablero(orgId, t.id, { archivado: !t.archivado }, token)
      toast.success(t.archivado ? 'Tablero sacado del archivo' : 'Tablero archivado')
      await cargarTodo()
      if (!t.archivado && vista.tipo === 'tablero' && vista.id === t.id) cargarTablero(t.id, true)
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido archivar')
    }
  }

  async function quitarTablero(t: TableroResumen) {
    if (!(await confirmar(`¿Borrar el tablero «${t.titulo}» con sus ${t.total} tarjetas, sus archivos y comentarios? No se puede deshacer. Si solo quieres quitarlo de la vista, archívalo.`, { boton: 'Borrar', peligro: true })))
      return
    try {
      await borrarTablero(orgId, t.id, token)
      setTablero(null)
      setVista({ tipo: 'nada' })
      await cargarTodo()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido borrar')
    }
  }

  // ── Pantallas que no son el tablero ──
  if (loading) return null
  if (error && !todo && !isStaff) return <p className="py-16 text-center text-[14px] text-[#6B7280]">{error}</p>

  // El color de cada persona con tableros compartidos (14/12/2026, usuario:
  // "si está compartido con Miguel, que el título salga en rojo; con otro
  // profe, azul; otro, verde"). Por su orden (id) entre todas ellas.
  const personasCompartidas = todo?.personas_compartidas || []
  const colorDe = (id: number) => {
    const i = personasCompartidas.findIndex((p) => p.id === id)
    return COLORES_COMPARTIDO[(i < 0 ? 0 : i) % COLORES_COMPARTIDO.length]
  }

  const navItem = (activo: boolean) =>
    `w-full flex items-center gap-2.5 rounded-lg px-2.5 h-9 text-left text-[13.5px] ${activo ? 'bg-[#EEF2FD] text-[#0b2da0] font-semibold' : 'text-[#4B5565] hover:text-[#0B1020]'}`

  const panelIzquierdo = (
    <div className="h-full flex flex-col bg-white">
      <div className="px-4 pt-5 pb-3">
        <div className="flex items-center gap-2">
          <h1 className="flex-1 text-[17px] font-semibold text-[#0B1020]" style={POPPINS}>
            Tableros
          </h1>
          {admin ? (
            <button
              onClick={() => (cursos.length ? setDialogo({ tipo: 'tablero', cursoId: cursoActual?.id || cursos[0].id }) : setDialogo({ tipo: 'curso' }))}
              aria-label="Nuevo tablero"
              title="Nuevo tablero"
              className="w-8 h-8 rounded-lg border border-[#E6E8EE] flex items-center justify-center text-[#4B5565] hover:text-[#0B1020] hover:border-[#C9CFDB]"
            >
              <Plus size={15} weight="bold" />
            </button>
          ) : null}
          <button
            onClick={() => esconderPanel(true)}
            aria-label="Esconder la barra"
            title="Esconder la barra"
            className={`hidden ${hueco ? '' : 'md:flex'} w-8 h-8 rounded-lg items-center justify-center text-[#8A93A3] hover:text-[#0B1020]`}
          >
            <SidebarSimple size={18} weight="fill" />
          </button>
          <button onClick={() => setPanel(false)} aria-label="Cerrar" className="md:hidden w-8 h-8 rounded-lg flex items-center justify-center text-[#4B5565]">
            <X size={18} />
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (busqueda.trim().length >= 2) irA({ tipo: 'buscar', q: busqueda.trim() })
          }}
          className="mt-3.5 relative"
        >
          <MagnifyingGlass size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#A0A7B5]" />
          <input
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar tarjetas"
            className="w-full h-9 rounded-lg bg-[#F4F5F8] pl-8 pr-3 text-[13.5px] text-[#0B1020] placeholder:text-[#A0A7B5] outline-none border border-transparent focus:bg-white focus:border-[#0b2da0]/50 focus:ring-[3px] focus:ring-[#0b2da0]/8"
          />
        </form>
      </div>
      <nav className="flex-1 overflow-y-auto px-2.5 pb-4">
        <button onClick={() => irA({ tipo: 'proximas' })} className={navItem(vista.tipo === 'proximas')}>
          <CalendarBlank size={17} weight={vista.tipo === 'proximas' ? 'fill' : 'regular'} />
          <span className="flex-1">Próximas tarjetas</span>
          {vencidasTotal ? <span className="text-[11.5px] font-semibold text-[#DC2626] tabular-nums">{vencidasTotal}</span> : null}
        </button>
        {personasCompartidas.length ? (
          <div className="mt-4 px-2.5">
            <p className="text-[12px] font-semibold text-[#8A93A3] mb-1.5">Compartidos con</p>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {personasCompartidas.map((p) => (
                <span key={p.id} className="inline-flex items-center gap-1.5 text-[12.5px] font-medium" style={{ color: colorDe(p.id) }}>
                  <span className="w-2 h-2 rounded-full" style={{ background: colorDe(p.id) }} />
                  {p.nombre.split(' ')[0]}
                </span>
              ))}
            </div>
          </div>
        ) : null}
        {cursos.map((c) => {
          const plegado = plegados.includes(c.id)
          const suyos = c.tableros.filter((b) => verArchivados || !b.archivado)
          return (
            <div key={c.id} className="mt-5">
              <div className="group flex items-center gap-1 pl-2.5 pr-1 mb-1">
                <button onClick={() => plegar(c.id)} className="flex-1 min-w-0 flex items-center gap-2 text-left h-7">
                  <span className="w-2 h-2 rounded-[3px] shrink-0" style={{ background: c.color }} />
                  <span className="truncate text-[12.5px] font-semibold text-[#8A93A3] group-hover:text-[#4B5565]">{c.nombre}</span>
                  <CaretDown size={11} weight="bold" className={`shrink-0 text-[#A0A7B5] transition-transform ${plegado ? '-rotate-90' : ''}`} />
                </button>
                {admin ? (
                  <span className="flex items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <button onClick={() => setDialogo({ tipo: 'tablero', cursoId: c.id })} aria-label={`Nuevo tablero en ${c.nombre}`} title="Nuevo tablero" className="w-7 h-7 rounded-md flex items-center justify-center text-[#8A93A3] hover:text-[#0B1020]">
                      <Plus size={14} weight="bold" />
                    </button>
                    <button onClick={() => setDialogo({ tipo: 'ajustes', curso: c })} aria-label={`Ajustes de ${c.nombre}`} title="Ajustes del curso" className="w-7 h-7 rounded-md flex items-center justify-center text-[#8A93A3] hover:text-[#0B1020]">
                      <GearSix size={14} />
                    </button>
                  </span>
                ) : null}
              </div>
              {!plegado ? (
                <ul className="space-y-0.5">
                  {suyos.map((b) => {
                    const activo = vista.tipo === 'tablero' && vista.id === b.id
                    return (
                      <li key={b.id}>
                        <button onClick={() => irA({ tipo: 'tablero', id: b.id })} className={`${navItem(activo)} ${b.archivado ? 'opacity-60' : ''}`} title={b.total ? `${b.hechas} de ${b.total} hechas` : undefined}>
                          <Anillo hechas={b.hechas} total={b.total} />
                          <span
                            className={`flex-1 min-w-0 truncate ${b.compartido_con?.length ? 'font-semibold' : ''}`}
                            style={b.compartido_con?.length ? { color: colorDe(b.compartido_con[0].id) } : undefined}
                            title={b.compartido_con?.length ? `Compartido con ${b.compartido_con.map((p) => p.nombre).join(', ')}` : undefined}
                          >
                            {b.titulo}
                          </span>
                          {(b.compartido_con?.length || 0) > 1 ? (
                            <span className="flex items-center gap-0.5 shrink-0" aria-hidden>
                              {b.compartido_con!.slice(1, 4).map((p) => (
                                <span key={p.id} className="w-1.5 h-1.5 rounded-full" style={{ background: colorDe(p.id) }} />
                              ))}
                            </span>
                          ) : null}
                          {b.visible === 'personas' ? (
                            <LockSimple size={13} className="shrink-0 text-[#A0A7B5]" aria-label="Solo personas elegidas" />
                          ) : b.n_compartido ? (
                            <UsersThree size={14} className="shrink-0 text-[#A0A7B5]" aria-label="Compartido" />
                          ) : null}
                          {b.vencidas ? (
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#DC2626] tabular-nums" title={`${b.vencidas} vencida${b.vencidas === 1 ? '' : 's'}`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
                              {b.vencidas}
                            </span>
                          ) : null}
                        </button>
                      </li>
                    )
                  })}
                  {!suyos.length ? <li className="px-2.5 py-1.5 text-[13px] text-[#A0A7B5]">Sin tableros todavía</li> : null}
                </ul>
              ) : null}
            </div>
          )
        })}
      </nav>
      <div className="border-t border-[#EEF0F4] px-2.5 py-2.5 space-y-0.5">
        {admin ? (
          <>
            <button onClick={() => setDialogo({ tipo: 'curso' })} className={navItem(false)}>
              <Plus size={16} /> Nuevo curso
            </button>
            <button
              onClick={() => (cursos.length ? setDialogo({ tipo: 'nextcloud' }) : toast('Crea primero un curso (por ejemplo «A0-A1») para poner ahí los tableros'))}
              className={navItem(false)}
            >
              <CloudArrowDown size={16} /> Traer de Nextcloud
            </button>
          </>
        ) : null}
        {todosTableros.some((b) => b.archivado) ? (
          <button onClick={() => setVerArchivados((v) => !v)} className={navItem(false)}>
            <Archive size={16} /> {verArchivados ? 'Esconder los archivados' : 'Ver los archivados'}
          </button>
        ) : null}
      </div>
    </div>
  )

  const esqueleto = (
    <div className="px-4 sm:px-8 py-6">
      <div className="h-6 w-56 rounded-md bg-[#EEF0F4] animate-pulse" />
      <div className="mt-6 flex gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="w-[296px] shrink-0 space-y-2.5">
            <div className="h-4 w-28 rounded bg-[#EEF0F4] animate-pulse" />
            {[0, 1, 2].slice(0, 3 - (i % 2)).map((j) => (
              <div key={j} className="h-[92px] rounded-[10px] border border-[#EEF0F4] bg-white animate-pulse" />
            ))}
          </div>
        ))}
      </div>
    </div>
  )

  const segmento = (activo: boolean) => `h-7 px-2.5 rounded-md text-[12.5px] font-medium ${activo ? 'bg-white text-[#0B1020] shadow-[0_1px_2px_rgba(15,23,42,0.08)]' : 'text-[#4B5565] hover:text-[#0B1020]'}`

  let principal: React.ReactNode
  if (error && !todo) {
    principal = (
      <div className="p-10 text-center">
        <p className="text-[14px] text-[#B42318]">{error}</p>
        <button onClick={cargarTodo} className={`mt-3 ${SECUNDARIO}`}>
          Volver a intentarlo
        </button>
      </div>
    )
  } else if (!todo) {
    principal = esqueleto
  } else if (!cursos.length) {
    principal = (
      <div className="max-w-[520px] mx-auto px-6 py-20 text-center">
        <Kanban size={40} className="mx-auto text-[#0b2da0]" />
        <h2 className="mt-4 text-[21px] font-semibold text-[#0B1020]" style={POPPINS}>
          Los tableros de la formación
        </h2>
        <p className="mt-2 text-[14.5px] leading-relaxed text-[#4B5565]">
          {admin
            ? 'Como el Deck de Nextcloud, pero dentro de la escuela y separado por curso. Crea el primero (por ejemplo «A0-A1») y luego trae tus tableros de Nextcloud o empieza uno nuevo para el «A1-A2».'
            : 'Aún no hay tableros. Los crea el administrador de la escuela.'}
        </p>
        {admin ? (
          <button onClick={() => setDialogo({ tipo: 'curso' })} className={`mt-6 ${PRIMARIO}`}>
            Crear el primer curso
          </button>
        ) : null}
      </div>
    )
  } else if (vista.tipo === 'proximas') {
    principal = lista ? (
      <ListaTarjetas
        titulo={
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-0">
              <h2 className="text-[22px] font-semibold text-[#0B1020]" style={POPPINS}>
                Próximas tarjetas
              </h2>
              <p className="mt-0.5 text-[13.5px] text-[#8A93A3]">Lo que tiene fecha y aún no está hecho, de todos los tableros.</p>
            </div>
            <div className="inline-flex rounded-lg bg-[#F1F2F6] p-0.5">
              <button onClick={() => setSoloMias(false)} className={segmento(!soloMias)}>
                Todas
              </button>
              <button onClick={() => setSoloMias(true)} className={segmento(soloMias)}>
                Las mías
              </button>
            </div>
          </div>
        }
        vacio={soloMias ? 'No tienes tarjetas con fecha por hacer.' : 'No hay tarjetas con fecha por hacer.'}
        tarjetas={lista}
        etiquetas={etiquetasPorId}
        hoy={hoy}
        onAbrir={abrirDesdeLista}
      />
    ) : (
      <p className="p-8 text-[14px] text-[#8A93A3]">Cargando…</p>
    )
  } else if (vista.tipo === 'buscar') {
    principal = lista ? (
      <ListaTarjetas
        titulo={
          <div>
            <h2 className="text-[22px] font-semibold text-[#0B1020]" style={POPPINS}>
              «{vista.q}»
            </h2>
            <p className="mt-0.5 text-[13.5px] text-[#8A93A3]">
              {lista.length} resultado{lista.length === 1 ? '' : 's'} en el título o la descripción
            </p>
          </div>
        }
        vacio="Ninguna tarjeta lleva eso en el título ni en la descripción."
        tarjetas={lista}
        etiquetas={etiquetasPorId}
        hoy={hoy}
        onAbrir={abrirDesdeLista}
      />
    ) : (
      <p className="p-8 text-[14px] text-[#8A93A3]">Buscando…</p>
    )
  } else if (vista.tipo === 'tablero' && tableroActual) {
    const personas = (() => {
      const m = new Map(todo.miembros.map((x) => [x.id, x]))
      for (const p of tablero.personas || []) if (!m.has(p.id)) m.set(p.id, { id: p.id, nombre: p.nombre, rol: p.rol, avatar: p.avatar })
      return Array.from(m.values())
    })()
    const soloVer = tablero.acceso === 'ver'
    const total = tablero.tarjetas.length
    const hechas = tablero.tarjetas.filter((t) => t.hecha_at).length
    const vencidas = tablero.tarjetas.filter((t) => estadoFecha(t.vence, t.hecha_at, hoy) === 'vencida').length
    const enElTablero = personas.filter((m) => tablero.tarjetas.some((t) => t.asignados.some((a) => a.id === m.id)))
    const nFiltros = filtro.etiquetas.length + filtro.personas.length + (filtro.sinHacer ? 1 : 0)
    principal = (
      <div className="h-full flex flex-col min-w-0">
        {/* Cabecera del tablero */}
        <div className="shrink-0 px-4 sm:px-8 pt-5 pb-4 bg-white border-b border-[#EEF0F4]">
          <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
            <div className="flex-1 min-w-[220px]">
              <p className="flex items-center gap-1.5 text-[12.5px] text-[#8A93A3]">
                <span className="w-2 h-2 rounded-[3px]" style={{ background: cursoActual?.color }} />
                {cursoActual?.nombre}
              </p>
              <h2 className="mt-1 flex items-center gap-2.5 text-[22px] font-semibold leading-tight text-[#0B1020]" style={POPPINS}>
                <span className="truncate">{tableroActual.titulo}</span>
                {tableroActual.archivado ? <span className="shrink-0 text-[12px] font-medium text-[#8A6A2A]">Archivado</span> : null}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#4B5565]">
                <span className="inline-flex items-center gap-2">
                  <span className="w-24 h-1.5 rounded-full bg-[#EEF0F4] overflow-hidden">
                    <span className="block h-full rounded-full bg-[#16A34A]" style={{ width: `${total ? (hechas / total) * 100 : 0}%` }} />
                  </span>
                  <span className="tabular-nums">
                    {hechas} de {total} hechas
                  </span>
                </span>
                {vencidas ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#B42318]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626]" />
                    {vencidas} vencida{vencidas === 1 ? '' : 's'}
                  </span>
                ) : null}
                {soloVer ? <span className="text-[#8A6A2A]">Puedes verlo y comentar, sin cambiarlo</span> : null}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {enElTablero.length ? (
                <span className="hidden sm:flex -space-x-1.5 mr-1">
                  {enElTablero.slice(0, 6).map((m) => {
                    const on = filtro.personas.includes(m.id)
                    return (
                      <button
                        key={m.id}
                        onClick={() => setFiltro({ ...filtro, personas: on ? filtro.personas.filter((x) => x !== m.id) : [...filtro.personas, m.id] })}
                        title={on ? `Quitar el filtro de ${m.nombre}` : `Ver solo las de ${m.nombre}`}
                        className={`rounded-full ring-2 transition-transform hover:-translate-y-0.5 ${on ? 'ring-[#0b2da0] z-10' : 'ring-white'}`}
                      >
                        <FotoPersona id={m.id} nombre={m.nombre} size={28} />
                      </button>
                    )
                  })}
                </span>
              ) : null}
              {tablero.n_archivadas ? (
                <button onClick={verLasArchivadas} className="h-8 px-2.5 rounded-lg text-[13px] font-medium text-[#4B5565] hover:text-[#0B1020] inline-flex items-center gap-1.5">
                  <Archive size={15} /> Archivadas <span className="text-[#8A93A3] tabular-nums">{tablero.n_archivadas}</span>
                </button>
              ) : null}
              {admin ? (
                <button
                  onClick={() => setDialogo({ tipo: 'compartir', tablero: tableroActual })}
                  className="h-8 px-2.5 rounded-lg border border-[#E6E8EE] text-[13px] font-medium text-[#4B5565] hover:text-[#0B1020] hover:border-[#C9CFDB] inline-flex items-center gap-1.5"
                >
                  {tableroActual.visible === 'personas' ? <LockSimple size={15} /> : <ShareNetwork size={15} />} Compartir
                  {tableroActual.n_compartido ? <span className="text-[#8A93A3] tabular-nums">{tableroActual.n_compartido}</span> : null}
                </button>
              ) : null}
              {admin ? (
                <div className="relative">
                  <button onClick={() => setMenuTablero((v) => !v)} aria-label="Opciones del tablero" className="w-8 h-8 rounded-lg border border-[#E6E8EE] flex items-center justify-center text-[#4B5565] hover:text-[#0B1020] hover:border-[#C9CFDB]">
                    <DotsThree size={18} weight="bold" />
                  </button>
                  <MenuFlotante abierto={menuTablero} onCerrar={() => setMenuTablero(false)} derecha>
                    <OpcionMenu
                      icono={<PencilSimple size={16} />}
                      onClick={() => {
                        setMenuTablero(false)
                        setDialogo({ tipo: 'editar-tablero', tablero: tableroActual })
                      }}
                    >
                      Nombre, color y curso
                    </OpcionMenu>
                    <OpcionMenu
                      icono={<ShareNetwork size={16} />}
                      onClick={() => {
                        setMenuTablero(false)
                        setDialogo({ tipo: 'compartir', tablero: tableroActual })
                      }}
                    >
                      Compartir el tablero
                    </OpcionMenu>
                    <OpcionMenu
                      icono={<Copy size={16} />}
                      onClick={() => {
                        setMenuTablero(false)
                        setDialogo({ tipo: 'duplicar', tablero: tableroActual })
                      }}
                    >
                      Duplicar el tablero
                    </OpcionMenu>
                    <OpcionMenu
                      icono={<Archive size={16} />}
                      onClick={() => {
                        setMenuTablero(false)
                        archivarTablero(tableroActual)
                      }}
                    >
                      {tableroActual.archivado ? 'Sacar del archivo' : 'Archivar el tablero'}
                    </OpcionMenu>
                    <div className="my-1 h-px bg-[#EEF0F4]" />
                    <OpcionMenu
                      icono={<Trash size={16} />}
                      peligro
                      onClick={() => {
                        setMenuTablero(false)
                        quitarTablero(tableroActual)
                      }}
                    >
                      Borrar el tablero
                    </OpcionMenu>
                  </MenuFlotante>
                </div>
              ) : null}
            </div>
          </div>

          {/* Barra de filtros */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <div className="relative">
              <MagnifyingGlass size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#A0A7B5]" />
              <input
                value={filtro.texto}
                onChange={(e) => setFiltro({ ...filtro, texto: e.target.value })}
                placeholder="Filtrar este tablero"
                className="w-[150px] sm:w-[210px] h-8 rounded-lg bg-[#F4F5F8] pl-8 pr-2 text-[13px] text-[#0B1020] placeholder:text-[#A0A7B5] outline-none border border-transparent focus:bg-white focus:border-[#0b2da0]/50 focus:ring-[3px] focus:ring-[#0b2da0]/8"
              />
            </div>
            <div className="inline-flex rounded-lg bg-[#F1F2F6] p-0.5">
              <button onClick={() => setFiltro({ ...filtro, soloMias: false })} className={segmento(!filtro.soloMias)}>
                Todas
              </button>
              <button onClick={() => setFiltro({ ...filtro, soloMias: true })} className={segmento(filtro.soloMias)}>
                Las mías
              </button>
            </div>
            <div className="relative">
              <button
                onClick={() => setMenuFiltro((v) => !v)}
                className={`h-8 px-2.5 rounded-lg text-[13px] font-medium inline-flex items-center gap-1.5 border ${
                  nFiltros ? 'border-[#0b2da0]/40 text-[#0b2da0] bg-[#F5F7FE]' : 'border-[#E6E8EE] text-[#4B5565] hover:text-[#0B1020] hover:border-[#C9CFDB]'
                }`}
              >
                <FunnelSimple size={15} /> Filtrar
                {nFiltros ? <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#0b2da0] text-white text-[11px] font-semibold flex items-center justify-center">{nFiltros}</span> : null}
              </button>
              <MenuFlotante abierto={menuFiltro} onCerrar={() => setMenuFiltro(false)}>
                <div className="w-[270px] max-h-[420px] overflow-y-auto p-1.5">
                  <label className="flex items-center gap-2.5 px-1 py-1.5 text-[13.5px] text-[#0B1020] cursor-pointer">
                    <input type="checkbox" className="accent-[#0b2da0]" checked={filtro.sinHacer} onChange={(e) => setFiltro({ ...filtro, sinHacer: e.target.checked })} />
                    Esconder las hechas
                  </label>
                  {etiquetasCurso.length ? <p className="mt-3 mb-1 px-1 text-[12px] font-semibold text-[#8A93A3]">Etiquetas</p> : null}
                  {etiquetasCurso.map((e) => (
                    <label key={e.id} className="flex items-center gap-2.5 px-1 py-1 cursor-pointer">
                      <input
                        type="checkbox"
                        className="accent-[#0b2da0]"
                        checked={filtro.etiquetas.includes(e.id)}
                        onChange={(ev) => setFiltro({ ...filtro, etiquetas: ev.target.checked ? [...filtro.etiquetas, e.id] : filtro.etiquetas.filter((x) => x !== e.id) })}
                      />
                      <ChipEtiqueta e={e} pequena />
                    </label>
                  ))}
                  {personas.length ? <p className="mt-3 mb-1 px-1 text-[12px] font-semibold text-[#8A93A3]">Personas</p> : null}
                  {personas.map((m) => (
                    <label key={m.id} className="flex items-center gap-2.5 px-1 py-1 text-[13.5px] text-[#0B1020] cursor-pointer">
                      <input
                        type="checkbox"
                        className="accent-[#0b2da0]"
                        checked={filtro.personas.includes(m.id)}
                        onChange={(ev) => setFiltro({ ...filtro, personas: ev.target.checked ? [...filtro.personas, m.id] : filtro.personas.filter((x) => x !== m.id) })}
                      />
                      <FotoPersona id={m.id} nombre={m.nombre} size={22} />
                      <span className="truncate">{m.nombre}</span>
                    </label>
                  ))}
                </div>
              </MenuFlotante>
            </div>
            {filtrando ? (
              <>
                <span className="text-[12.5px] text-[#8A93A3]">
                  {visibles.length} de {tablero.tarjetas.length} · sin arrastrar mientras filtras
                </span>
                <button onClick={() => setFiltro(FILTRO_VACIO)} className="text-[12.5px] font-semibold text-[#0b2da0] hover:text-[#0a2690]">
                  Quitar filtros
                </button>
              </>
            ) : null}
          </div>
        </div>

        {/* Columnas */}
        <DragDropContext onDragEnd={alSoltar}>
          <Droppable droppableId="tablero" direction="horizontal" type="COLUMNA">
            {(prov) => (
              <div ref={prov.innerRef} {...prov.droppableProps} className="flex-1 min-h-0 flex items-start gap-4 overflow-x-auto px-4 sm:px-8 pt-5 pb-6 snap-x scroll-pl-4 md:snap-none">
                {columnas.map((c, i) => {
                  const suyas = enColumnas[c.id] || []
                  return (
                    <Draggable key={c.id} draggableId={`c-${c.id}`} index={i} isDragDisabled={filtrando || soloVer}>
                      {(pc) => (
                        <div ref={pc.innerRef} {...pc.draggableProps} className="snap-start shrink-0 w-[84vw] sm:w-[296px] max-h-full flex flex-col">
                          <CabeceraColumna
                            titulo={c.titulo}
                            cuenta={suyas.length}
                            color={colorColumna(i)}
                            admin={admin}
                            arrastre={pc.dragHandleProps}
                            onRenombrar={(t) => renombrarColumna(c.id, t)}
                            onBorrar={() => quitarColumna(c.id, c.titulo)}
                            onNueva={() => setNuevaEn(c.id)}
                            soloVer={soloVer}
                          />
                          <Droppable droppableId={`c-${c.id}`} type="TARJETA">
                            {(pd, sd) => (
                              <div
                                ref={pd.innerRef}
                                {...pd.droppableProps}
                                className={`flex-1 min-h-[56px] overflow-y-auto rounded-xl p-1 -m-1 space-y-2 transition-colors ${sd.isDraggingOver ? 'bg-[#EDF1FA]' : ''}`}
                              >
                                {suyas.map((t, j) => (
                                  <Draggable key={t.id} draggableId={`t-${t.id}`} index={j} isDragDisabled={filtrando || soloVer}>
                                    {(pt, st) => (
                                      <div
                                        ref={pt.innerRef}
                                        {...pt.draggableProps}
                                        {...pt.dragHandleProps}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => setFicha({ tablero: tableroActual.id, id: t.id })}
                                        onKeyDown={(e) => e.key === 'Enter' && setFicha({ tablero: tableroActual.id, id: t.id })}
                                        className={`rounded-[10px] bg-white border px-3.5 py-3 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0b2da0]/30 transition-[border-color,box-shadow] ${
                                          st.isDragging
                                            ? 'border-[#B7C3E3] shadow-[0_16px_32px_-12px_rgba(15,23,42,0.28)] rotate-[1.5deg]'
                                            : 'border-[#E6E8EE] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-[#C9CFDB] hover:shadow-[0_4px_12px_-4px_rgba(15,23,42,0.10)]'
                                        }`}
                                      >
                                        <TarjetaPequena t={t} etiquetas={etiquetasPorId} hoy={hoy} />
                                      </div>
                                    )}
                                  </Draggable>
                                ))}
                                {pd.placeholder}
                                {!suyas.length && !sd.isDraggingOver && nuevaEn !== c.id ? (
                                  <div className="h-[56px] rounded-[10px] border border-dashed border-[#E1E4EB] flex items-center justify-center text-[12.5px] text-[#A0A7B5]">Sin tarjetas</div>
                                ) : null}
                              </div>
                            )}
                          </Droppable>
                          <div className={`pt-2 ${soloVer ? 'hidden' : ''}`}>
                            <AnadirEnLinea
                              key={nuevaEn === c.id ? `abierta-${c.id}` : `c-${c.id}`}
                              abiertaAlInicio={nuevaEn === c.id}
                              onCerrar={() => setNuevaEn(null)}
                              texto="Añadir tarjeta"
                              placeholder="Título de la tarjeta"
                              onCrear={(v) => nuevaTarjeta(c.id, v)}
                            />
                          </div>
                        </div>
                      )}
                    </Draggable>
                  )
                })}
                {prov.placeholder}
                <div className={`snap-start shrink-0 w-[84vw] sm:w-[296px] pt-[34px] ${soloVer ? 'hidden' : ''}`}>
                  <AnadirEnLinea texto="Añadir columna" placeholder="Nombre de la columna" onCrear={nuevaColumna} columna />
                </div>
              </div>
            )}
          </Droppable>
        </DragDropContext>
      </div>
    )
  } else if (vista.tipo === 'tablero' || cargandoTablero) {
    principal = esqueleto
  } else {
    principal = (
      <div className="max-w-[520px] mx-auto px-6 py-20 text-center">
        <Kanban size={36} className="mx-auto text-[#C3C8D3]" />
        <p className="mt-3 text-[14.5px] text-[#4B5565]">Elige un tablero a la izquierda{admin ? ' o crea uno nuevo con el «+».' : '.'}</p>
      </div>
    )
  }

  return (
    <FotosEquipo.Provider value={[...(todo?.miembros || []), ...(tablero?.personas || []).filter((p) => !(todo?.miembros || []).some((m) => m.id === p.id))]}>
    <div className="h-[calc(100dvh-3.5rem)] flex bg-white">
      {hueco ? (
        <EnLateral titulo="Tableros">{panelIzquierdo}</EnLateral>
      ) : escondido ? (
        <aside className="hidden md:flex w-12 shrink-0 flex-col items-center pt-5 border-r border-[#EEF0F4] bg-white">
          <button
            onClick={() => esconderPanel(false)}
            aria-label="Enseñar la barra"
            title="Enseñar la barra de los tableros"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#8A93A3] hover:text-[#0B1020]"
          >
            <SidebarSimple size={18} weight="fill" />
          </button>
        </aside>
      ) : (
        <aside className="hidden md:block w-[264px] shrink-0 border-r border-[#EEF0F4]">{panelIzquierdo}</aside>
      )}
      {panel ? (
        <div className="md:hidden fixed inset-x-0 bottom-0 top-14 z-[60] flex">
          <div className="w-[86vw] max-w-[320px] h-full shadow-xl">{panelIzquierdo}</div>
          <button aria-label="Cerrar" onClick={() => setPanel(false)} className="flex-1 bg-[#0B1033]/30" />
        </div>
      ) : null}
      <main className="flex-1 min-w-0 flex flex-col">
        <div className="md:hidden shrink-0 flex items-center gap-2 px-3 py-2 border-b border-[#EEF0F4]">
          <button onClick={() => setPanel(true)} className="h-9 px-3 rounded-lg border border-[#E6E8EE] inline-flex items-center gap-2 text-[13.5px] font-medium text-[#0B1020]">
            <List size={17} /> Tableros
          </button>
          <span className="min-w-0 truncate text-[13px] text-[#8A93A3]">
            {vista.tipo === 'proximas' ? 'Próximas tarjetas' : vista.tipo === 'buscar' ? 'Búsqueda' : cursoActual ? `${cursoActual.nombre} · ${tableroActual?.titulo || ''}` : ''}
          </span>
        </div>
        <div className={`flex-1 min-h-0 bg-[#F7F8FA] ${vista.tipo === 'tablero' ? 'overflow-hidden' : 'overflow-y-auto'}`}>{principal}</div>
      </main>

      {ficha && tablero && tablero.tablero.id === ficha.tablero && todo ? (
        <FichaTarjeta
          key={ficha.id}
          orgId={orgId}
          token={token}
          tarjetaId={ficha.id}
          etiquetas={etiquetasCurso}
          columnas={columnas}
          tableros={todosTableros}
          miembros={todo.miembros}
          yo={todo.yo}
          cursoId={tablero.tablero.curso_id}
          onCambio={alCambiarTarjeta}
          onBorrada={(id) => setTablero((v) => (v ? { ...v, tarjetas: v.tarjetas.filter((x) => x.id !== id) } : v))}
          onEtiquetaNueva={alEtiquetaNueva}
          onCerrar={() => {
            setFicha(null)
            cargarTodo()
          }}
        />
      ) : null}

      {dialogo?.tipo === 'curso' ? (
        <NuevoCurso
          orgId={orgId}
          token={token}
          onHecho={async () => {
            await cargarTodo()
          }}
          onCerrar={() => setDialogo(null)}
        />
      ) : null}
      {dialogo?.tipo === 'ajustes' ? (
        <AjustesCurso
          orgId={orgId}
          token={token}
          curso={dialogo.curso}
          onCambio={cargarTodo}
          onBorrado={async () => {
            if (cursoActual?.id === dialogo.curso.id) {
              setTablero(null)
              setVista({ tipo: 'nada' })
            }
            await cargarTodo()
          }}
          onCerrar={() => {
            setDialogo(null)
            cargarTodo()
          }}
        />
      ) : null}
      {dialogo?.tipo === 'tablero' ? (
        <NuevoTablero
          orgId={orgId}
          token={token}
          cursos={cursos}
          cursoId={dialogo.cursoId}
          onHecho={async (t) => {
            await cargarTodo()
            setVista({ tipo: 'tablero', id: t.id })
          }}
          onCerrar={() => setDialogo(null)}
        />
      ) : null}
      {dialogo?.tipo === 'compartir' ? (
        <CompartirTablero
          orgId={orgId}
          token={token}
          tablero={dialogo.tablero}
          onHecho={async () => {
            await cargarTodo()
            if (vista.tipo === 'tablero') cargarTablero(vista.id, true)
          }}
          onCerrar={() => setDialogo(null)}
        />
      ) : null}
      {dialogo?.tipo === 'duplicar' ? (
        <Duplicar
          orgId={orgId}
          token={token}
          cursos={cursos}
          tablero={dialogo.tablero}
          onHecho={async (t) => {
            await cargarTodo()
            setVista({ tipo: 'tablero', id: t.id })
          }}
          onCerrar={() => setDialogo(null)}
        />
      ) : null}
      {dialogo?.tipo === 'editar-tablero' ? (
        <EditarTablero
          orgId={orgId}
          token={token}
          cursos={cursos}
          tablero={dialogo.tablero}
          onHecho={async () => {
            await cargarTodo()
            cargarTablero(dialogo.tablero.id, true)
          }}
          onCerrar={() => setDialogo(null)}
        />
      ) : null}
      {dialogo?.tipo === 'nextcloud' ? (
        <ImportarNextcloud
          orgId={orgId}
          token={token}
          cursos={cursos}
          cursoId={cursoActual?.id || cursos[0]?.id || 0}
          onHecho={cargarTodo}
          onCerrar={() => setDialogo(null)}
        />
      ) : null}
      {dialogo?.tipo === 'archivadas' ? (
        <Ventana titulo="Tarjetas archivadas" onCerrar={() => setDialogo(null)} ancho={620}>
          {!archivadas ? (
            <p className="text-[14px] text-[#6B7393]">Cargando…</p>
          ) : !archivadas.length ? (
            <p className="text-[14px] text-[#6B7393]">No hay tarjetas archivadas.</p>
          ) : (
            <div className="rounded-xl border border-[#E6E8EE] divide-y divide-[#EEF0F4] overflow-hidden">
              {archivadas.map((t) => (
                <FilaTarjeta
                  key={t.id}
                  t={t}
                  etiquetas={etiquetasPorId}
                  hoy={hoy}
                  onAbrir={() => tableroActual && setFicha({ tablero: tableroActual.id, id: t.id })}
                  donde={<span className="truncate">{columnas.find((c) => c.id === t.columna_id)?.titulo}</span>}
                />
              ))}
            </div>
          )}
          <p className="mt-3 text-[12.5px] text-[#8A93A3]">Ábrela y, en sus opciones (⋯), «Sacar del archivo» para devolverla al tablero.</p>
        </Ventana>
      ) : null}
    </div>
    </FotosEquipo.Provider>
  )
}

function EditarTablero({
  orgId,
  token,
  cursos,
  tablero,
  onHecho,
  onCerrar,
}: {
  orgId: number
  token: string
  cursos: Curso[]
  tablero: TableroResumen
  onHecho: () => void
  onCerrar: () => void
}) {
  const [titulo, setTitulo] = useState(tablero.titulo)
  const [color, setColor] = useState(tablero.color)
  const [curso, setCurso] = useState(tablero.curso_id)
  const [enviando, setEnviando] = useState(false)
  async function guardar() {
    setEnviando(true)
    try {
      await cambiarTablero(orgId, tablero.id, { titulo, color, curso_id: curso }, token)
      onHecho()
      onCerrar()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido guardar')
    }
    setEnviando(false)
  }
  return (
    <Ventana titulo="El tablero" onCerrar={onCerrar}>
      <label className="block text-[13px] font-semibold text-[#0a1656] mb-1.5">Nombre</label>
      <input autoFocus value={titulo} onChange={(e) => setTitulo(e.target.value)} className={CAMPO} />
      <label className="mt-4 block text-[13px] font-semibold text-[#0a1656] mb-1.5">Color</label>
      <ElegirColor valor={color} onCambio={setColor} />
      <label className="mt-4 block text-[13px] font-semibold text-[#0a1656] mb-1.5">Curso</label>
      <select value={curso} onChange={(e) => setCurso(Number(e.target.value))} className={CAMPO}>
        {cursos.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nombre}
          </option>
        ))}
      </select>
      {curso !== tablero.curso_id ? (
        <p className="mt-2 text-[12.5px] text-[#8A6A2A]">Al pasarlo a otro curso, las etiquetas de sus tarjetas pasan a las de ese curso con el mismo nombre (se crean si no existen).</p>
      ) : null}
      <div className="mt-6 flex justify-end gap-2">
        <button onClick={onCerrar} className={SECUNDARIO}>
          Cancelar
        </button>
        <button onClick={guardar} disabled={!titulo.trim() || enviando} className={PRIMARIO}>
          Guardar
        </button>
      </div>
    </Ventana>
  )
}
