'use client'
/**
 * Los procesos, en cuadernos (28/12/2026). Pedido: «procesos en cuadernos, más
 * fácil de tragar y más profesional». Un cuaderno es la carpeta de primer nivel
 * (`seccion` hasta el primer «/»): no hay tabla nueva ni se ha movido nada. Aquí
 * van las tapas, la entrada de todos y la portada de cada uno; el proceso
 * abierto y las carpetas siguen en `ManualEquipo.tsx`.
 */
import React from 'react'
import { Bank, Books, ChalkboardTeacher, ChatsCircle, Globe, Handshake, Megaphone, Notebook, Star, Student, UsersThree } from '@phosphor-icons/react'
import { ChevronLeft, ChevronRight, Lock } from 'lucide-react'
import type { DocManual } from '@services/equipo/equipo'
import { normal, nombreDe, rutaDe, type Carpeta } from '@/lib/nawar/carpetasProcesos'
import { POPPINS } from './estilo'

type Icono = React.ComponentType<any>
export type Tapa = { fondo: string; color: string; Icono: Icono }

const VERDE = { fondo: '#E4F6EC', color: '#1B8A55' }
const TURQUESA = { fondo: '#DFF5F7', color: '#0C7F8D' }
const LILA = { fondo: '#EDE9FE', color: '#6D4AE0' }
const AZUL = { fondo: '#E6F0FE', color: '#2474E5' }
const CREMA = { fondo: '#FDF3DC', color: '#A8730C' }
const MARINO = { fondo: '#E4E4F7', color: '#2A10A8' }
const ROSA = { fondo: '#FDE9EF', color: '#C93B6D' }
const TAPAS: [RegExp, Tapa][] = [
  [/alumn|estudiant/, { ...VERDE, Icono: Student }],
  [/spreek|conversaci/, { ...TURQUESA, Icono: ChatsCircle }],
  [/clase|profe|evaluaci/, { ...LILA, Icono: ChalkboardTeacher }],
  [/venta|llamad|closer/, { ...AZUL, Icono: Handshake }],
  [/contenid|curso|calidad/, { ...CREMA, Icono: Books }],
  [/admin|dinero|legal|gestor|cobro/, { ...MARINO, Icono: Bank }],
  [/marketing|redes|anuncio|campan/, { ...ROSA, Icono: Megaphone }],
  [/equipo|personas/, { ...AZUL, Icono: UsersThree }],
  [/web|app|tecnic/, { ...TURQUESA, Icono: Globe }],
  [/marca|resena/, { ...ROSA, Icono: Star }],
]

/** La tapa sale del nombre: cada cuaderno tiene el mismo color para todo el equipo. */
export function tapaDe(nombre: string): Tapa {
  const n = normal(nombre)
  const suya = TAPAS.find(([r]) => r.test(n))?.[1]
  if (suya) return suya
  const colores = [AZUL, VERDE, LILA, CREMA, ROSA, TURQUESA, MARINO]
  return { ...colores[Array.from(n).reduce((x, l) => x + l.charCodeAt(0), 0) % colores.length], Icono: Notebook }
}

export const esBorrador = (d: DocManual) => d.visible === 'asignados' && !d.asignados?.length
const porLeer = (d: DocManual) => !!d.mio && d.lectura !== 'leido'

/** Todos los procesos de un cuaderno, en el orden en que se leen. */
export function paginasDe(c: Carpeta<DocManual>): DocManual[] {
  return [...c.docs, ...c.carpetas.flatMap(paginasDe)]
}

export const cuantos = (n: number) => (n === 1 ? '1 proceso' : `${n} procesos`)
export const diaDe = (d: DocManual) => {
  const f = d.cambiado_at || d.updated_at
  return f ? new Date(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) : ''
}

/** Una tapa: el lomo de color, el icono y qué hay dentro. */
function Cuaderno({ c, tapa, admin, onAbrir }: { c: Carpeta<DocManual>; tapa: Tapa; admin: boolean; onAbrir: () => void }) {
  const docs = paginasDe(c)
  const leer = docs.filter(porLeer).length
  const borradores = admin ? docs.filter(esBorrador).length : 0
  const partes = c.carpetas.map((x) => x.nombre)
  return (
    <button
      onClick={onAbrir}
      className="group relative flex h-[164px] w-full sm:h-[196px] overflow-hidden rounded-l-[6px] rounded-r-2xl text-left outline-offset-4 transition-transform duration-200 hover:-translate-y-1"
      style={{ background: tapa.fondo }}
    >
      <span aria-hidden className="w-3 shrink-0" style={{ background: tapa.color }} />
      <span className="flex min-w-0 flex-1 flex-col px-5 pb-4 pt-5">
        <span className="flex items-start justify-between gap-2">
          <tapa.Icono size={32} weight="duotone" color={tapa.color} />
          {leer ? <span className="rounded-full bg-[#0b2da0] px-2.5 py-1 text-[12px] font-semibold leading-none text-white">{leer} por leer</span> : null}
        </span>
        <span className="mt-3 line-clamp-2 text-[19px] font-bold leading-[1.2] text-[#0B1033]" style={POPPINS}>
          {c.nombre}
        </span>
        <span className="mt-1.5 line-clamp-2 text-[13.5px] leading-snug text-[#2B3152]">{partes.length ? partes.join(', ') : docs.slice(0, 2).map((d) => d.titulo).join(', ')}</span>
        <span className="mt-auto pt-2 text-[13px] font-semibold text-[#0B1033]">
          {c.total ? cuantos(c.total) : 'Vacío'}
          {borradores ? <span className="font-normal"> · {borradores === c.total ? 'en borrador' : `${borradores} en borrador`}</span> : null}
        </span>
      </span>
    </button>
  )
}

/** Un proceso en una lista: el nombre, para qué sirve y si te toca leerlo. */
export function LineaProceso({ d, donde, onAbrir }: { d: DocManual; donde?: string; onAbrir: () => void }) {
  return (
    <li>
      <button onClick={onAbrir} className="group flex w-full items-center gap-4 py-3.5 text-left">
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-[15.5px] font-semibold leading-snug text-[#0B1033] transition-colors group-hover:text-[#0b2da0]">
            {d.titulo}
            {esBorrador(d) ? <Lock size={13} className="shrink-0 text-[#5B6382]" aria-label="Borrador" /> : null}
          </span>
          {donde || d.resumen ? <span className="mt-0.5 block text-[14px] leading-snug text-[#3B4262]">{donde || d.resumen}</span> : null}
        </span>
        {porLeer(d) ? <span className="shrink-0 text-[13px] font-semibold text-[#0b2da0]">{d.lectura === 'cambiado' ? 'Ha cambiado' : 'Por leer'}</span> : null}
        <ChevronRight size={17} className="shrink-0 text-[#9AA2BC] transition-colors group-hover:text-[#0b2da0]" />
      </button>
    </li>
  )
}

const Titulo = ({ children }: { children: React.ReactNode }) => (
  <h2 className="text-[18px] font-bold text-[#0B1033]" style={POPPINS}>
    {children}
  </h2>
)
const LISTA = 'mt-1 divide-y divide-[#EEF1F7] border-b border-[#EEF1F7]'

/** La entrada: tus procesos por leer, los cuadernos y lo último que ha cambiado. */
export function TodosLosCuadernos({
  cuadernos,
  procesos,
  admin,
  onCuaderno,
  onProceso,
}: {
  cuadernos: Carpeta<DocManual>[]
  procesos: DocManual[]
  admin: boolean
  onCuaderno: (c: Carpeta<DocManual>) => void
  onProceso: (id: number) => void
}) {
  const tuyos = procesos.filter(porLeer)
  const ultimos = [...procesos].sort((a, b) => (b.cambiado_at || b.updated_at || '').localeCompare(a.cambiado_at || a.updated_at || '')).slice(0, 5)
  return (
    <div className="space-y-10">
      {tuyos.length ? (
        <section>
          <Titulo>{tuyos.length === 1 ? 'Tienes uno por leer' : `Tienes ${tuyos.length} por leer`}</Titulo>
          <ul className={LISTA}>
            {tuyos.map((d) => (
              <LineaProceso key={d.id} d={d} onAbrir={() => onProceso(d.id)} />
            ))}
          </ul>
        </section>
      ) : null}
      <section className="grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {cuadernos.filter((c) => admin || c.total).map((c) => (
          <Cuaderno key={c.ruta} c={c} tapa={tapaDe(c.nombre)} admin={admin} onAbrir={() => onCuaderno(c)} />
        ))}
      </section>
      {ultimos.length > 1 ? (
        <section>
          <Titulo>Lo último que ha cambiado</Titulo>
          <ul className={LISTA}>
            {ultimos.map((d) => (
              <LineaProceso key={d.id} d={d} donde={[rutaDe(d.seccion)[0] || 'Otros', diaDe(d)].filter(Boolean).join(' · ')} onAbrir={() => onProceso(d.id)} />
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

/** La portada de un cuaderno: su índice, carpeta a carpeta. */
export function PortadaCuaderno({
  c,
  tapa,
  admin,
  menu,
  onVolver,
  onProceso,
  onNuevo,
}: {
  c: Carpeta<DocManual>
  tapa: Tapa
  admin: boolean
  menu?: (c: Carpeta<DocManual>) => React.ReactNode
  onVolver: () => void
  onProceso: (id: number) => void
  onNuevo?: () => void
}) {
  const parte = (x: Carpeta<DocManual>): React.ReactNode => (
    <section key={x.ruta}>
      <div className="flex items-center gap-2">
        <Titulo>{x.nivel > 1 ? `${nombreDe(rutaDe(x.ruta).slice(0, -1).join(' / '))} · ${x.nombre}` : x.nombre}</Titulo>
        {menu?.(x)}
      </div>
      {x.docs.length ? (
        <ul className={LISTA}>
          {x.docs.map((d) => (
            <LineaProceso key={d.id} d={d} onAbrir={() => onProceso(d.id)} />
          ))}
        </ul>
      ) : !x.carpetas.length ? (
        <p className="mt-1 text-[14px] text-[#3B4262]">Aún no hay ninguno.</p>
      ) : null}
      {x.carpetas.length ? <div className="mt-6 space-y-7">{x.carpetas.map(parte)}</div> : null}
    </section>
  )
  const borradores = admin ? paginasDe(c).filter(esBorrador).length : 0
  return (
    <div>
      <button onClick={onVolver} className="mb-4 inline-flex items-center gap-1 text-[14px] font-semibold text-[#0b2da0] lg:hidden">
        <ChevronLeft size={16} /> Cuadernos
      </button>
      <div className="flex rounded-l-[6px] rounded-r-2xl" style={{ background: tapa.fondo }}>
        <span aria-hidden className="w-3 shrink-0 rounded-l-[6px]" style={{ background: tapa.color }} />
        <div className="flex min-w-0 flex-1 items-center gap-4 px-5 py-6 sm:gap-5 sm:px-7">
          <tapa.Icono size={42} weight="duotone" color={tapa.color} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[24px] font-bold leading-tight text-[#0B1033] sm:text-[28px]" style={POPPINS}>
              {c.nombre}
            </h1>
            <p className="mt-0.5 text-[14.5px] text-[#2B3152]">
              {c.total ? cuantos(c.total) : 'Aún está vacío'}
              {borradores ? ` · ${borradores} en borrador, solo los ves tú` : ''}
            </p>
          </div>
          {menu?.(c)}
        </div>
      </div>
      <div className="mt-8 space-y-9">
        {c.docs.length ? (
          <ul className="divide-y divide-[#EEF1F7] border-y border-[#EEF1F7]">
            {c.docs.map((d) => (
              <LineaProceso key={d.id} d={d} onAbrir={() => onProceso(d.id)} />
            ))}
          </ul>
        ) : null}
        {c.carpetas.map(parte)}
        {onNuevo ? (
          <button onClick={onNuevo} className="h-10 rounded-lg border border-[#DDE3EF] px-4 text-[14px] font-semibold text-[#0B1033] transition-colors hover:border-[#0b2da0] hover:text-[#0b2da0]">
            Escribir un proceso en este cuaderno
          </button>
        ) : null}
      </div>
    </div>
  )
}

/** Al final de cada proceso: el de antes y el de después, como en un libro. */
export function AntesYDespues({ antes, despues, onProceso }: { antes?: DocManual; despues?: DocManual; onProceso: (id: number) => void }) {
  if (!antes && !despues) return null
  const boton = (d: DocManual, sig: boolean) => (
    <button onClick={() => onProceso(d.id)} className={`group flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-[#E4E8F2] px-4 py-3.5 transition-colors hover:border-[#0b2da0] ${sig ? 'justify-end text-right' : 'text-left'}`}>
      {sig ? null : <ChevronLeft size={18} className="shrink-0 text-[#0b2da0]" />}
      <span className="min-w-0">
        <span className="block text-[13px] text-[#3B4262]">{sig ? 'Siguiente' : 'Anterior'}</span>
        <span className="line-clamp-2 text-[14.5px] font-semibold leading-snug text-[#0B1033] group-hover:text-[#0b2da0]">{d.titulo}</span>
      </span>
      {sig ? <ChevronRight size={18} className="shrink-0 text-[#0b2da0]" /> : null}
    </button>
  )
  return (
    <nav aria-label="Más procesos del cuaderno" className="mt-10 flex flex-col gap-3 sm:flex-row">
      {antes ? boton(antes, false) : <span className="hidden flex-1 sm:block" />}
      {despues ? boton(despues, true) : <span className="hidden flex-1 sm:block" />}
    </nav>
  )
}
