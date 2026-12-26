'use client'
/**
 * Los procesos del equipo, los SOP (08/11/2026 el manual de los profes; desde
 * el 24/11/2026 de TODO el equipo, closers incluidos). A la izquierda los
 * procesos por área, con «Asignados a ti» arriba; a la derecha, el elegido.
 * El administrador los escribe, los asigna a personas y ve quién los ha
 * leído; cada asignado marca «Lo he leído» y, si el proceso cambia, le vuelve
 * a tocar. Sale en el panel (Procesos) y en la sala de profesores.
 * Servidor: apps/api/src/services/equipo/procesos.py.
 */
import React, { useEffect, useMemo, useState } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  Check,
  Search,
  Lock,
  List,
  Network,
  ListChecks,
  ChevronRight,
  Folder,
  FolderOpen,
  FileText,
  FolderPlus,
  FolderInput,
  MoreHorizontal,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { confirmar, preguntarTexto } from '@/lib/nawar/confirmar'
import { bloquesDeTexto, trozosNegrita } from '@/lib/nawar/salaProfes'
import {
  borrarDoc,
  borrarCarpetaProceso,
  cambiarDoc,
  crearCarpetaProceso,
  crearDoc,
  getCarpetasProcesos,
  renombrarCarpetaProceso,
  marcarLeido,
  plantillaManual,
  type DocManual,
  type Miembro,
} from '@services/equipo/equipo'
import { POPPINS } from './estilo'
import dynamic from 'next/dynamic'
import { esJson, paraElEditor, textoPlano } from '@/lib/nawar/textoProceso'
import { PLANTILLA_PROCESO } from '@/lib/nawar/plantillaProceso'
import MapaProcesos from './MapaProcesos'
import { subirImagenNovedad } from '@services/novedades/novedades'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import BotonPdfProceso from './BotonPdfProceso'
import {
  arbol,
  dentroDe,
  limpiarCarpeta,
  nombreDe,
  padreDe,
  rutaDe,
  unirRuta,
  rutasHasta,
  todasLasCarpetas,
  type Carpeta,
} from '@/lib/nawar/carpetasProcesos'

const leerGuardado = (k: string, def: string) => {
  try {
    return localStorage.getItem(k) || def
  } catch {
    return def
  }
}
const guardar = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {}
}

// El editor de la escuela (Tiptap), el mismo de los Tableros (02/12/2026:
// «Procesos parece un juego con 3 líneas, tiene que ser profesional»).
const EditorTexto = dynamic(
  () => import('@components/Pages/Produccion/EditorDescripcion'),
  { ssr: false }
)
const CLASE_PROCESO = 'proceso-texto text-[15px] leading-[1.7] text-[#1F2440]'

/** Los enlaces pegados en el texto (Google Docs, Loom…) se pueden pulsar (09/11/2026). */
function ConEnlaces({ t }: { t: string }) {
  const trozos = t.split(/(https?:\/\/[^\s<>()]+[^\s<>().,;:!?])/g)
  return (
    <>
      {trozos.map((x, i) =>
        i % 2 === 1 ? (
          <a
            key={i}
            href={x}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#0b2da0] underline break-all"
          >
            {x.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60)}
          </a>
        ) : (
          <React.Fragment key={i}>{x}</React.Fragment>
        )
      )}
    </>
  )
}

function Linea({ texto }: { texto: string }) {
  return (
    <>
      {trozosNegrita(texto).map((t, i) =>
        t.negrita ? (
          <strong key={i} className="font-semibold text-[#0B1033]">
            <ConEnlaces t={t.t} />
          </strong>
        ) : (
          <ConEnlaces key={i} t={t.t} />
        )
      )}
    </>
  )
}

export function TextoManual({ texto }: { texto: string }) {
  // Lo escrito con el editor se pinta con el mismo editor, sin poder tocarlo:
  // así se ve igual que al escribirlo (tablas, citas, enlaces…).
  if (esJson(texto))
    return (
      <EditorTexto
        id={texto}
        inicial={texto}
        onCambio={() => {}}
        soloLeer
        clase={CLASE_PROCESO}
      />
    )
  return (
    <div className="text-[14.5px] text-[#1F2440] leading-relaxed">
      {bloquesDeTexto(texto).map((b, i) => {
        if (b.tipo === 'h2')
          return (
            <h3
              key={i}
              className="text-[16px] font-bold text-[#0B1033] mt-5 mb-2 first:mt-0"
              style={POPPINS}
            >
              <Linea texto={b.texto} />
            </h3>
          )
        if (b.tipo === 'h3')
          return (
            <h4
              key={i}
              className="text-[14.5px] font-semibold text-[#0B1033] mt-4 mb-1"
            >
              <Linea texto={b.texto} />
            </h4>
          )
        if (b.tipo === 'ul')
          return (
            <ul key={i} className="space-y-1.5 mb-3">
              {b.items.map((t, j) => (
                <li key={j} className="flex gap-2.5">
                  <span className="mt-[9px] w-1.5 h-1.5 rounded-full bg-[#0b2da0] shrink-0" />
                  <span>
                    <Linea texto={t} />
                  </span>
                </li>
              ))}
            </ul>
          )
        if (b.tipo === 'ol')
          return (
            <ol key={i} className="space-y-2 mb-3">
              {b.items.map((t, j) => (
                <li key={j} className="flex gap-2.5">
                  <span className="shrink-0 w-6 h-6 rounded-full border border-[#C9D4EC] text-[12px] font-semibold text-[#0b2da0] flex items-center justify-center mt-0.5">
                    {j + 1}
                  </span>
                  <span>
                    <Linea texto={t} />
                  </span>
                </li>
              ))}
            </ol>
          )
        return (
          <p key={i} className="mb-3">
            <Linea texto={'texto' in b ? b.texto : ''} />
          </p>
        )
      })}
    </div>
  )
}

const fecha = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'short',
      })
    : ''

function ElegirPersonas({
  miembros,
  elegidos,
  onCambio,
}: {
  miembros: Miembro[]
  elegidos: number[]
  onCambio: (ids: number[]) => void
}) {
  const grupos = useMemo(() => {
    const g: { rol: string; gente: Miembro[] }[] = []
    for (const m of miembros) {
      const rol = m.rol || 'Equipo'
      const ya = g.find((x) => x.rol === rol)
      if (ya) ya.gente.push(m)
      else g.push({ rol, gente: [m] })
    }
    return g
  }, [miembros])
  if (!miembros.length)
    return (
      <p className="text-[13px] text-[#6B7393]">
        No hay nadie más en el equipo todavía.
      </p>
    )
  return (
    <div className="space-y-2">
      {grupos.map((g) => (
        <div key={g.rol}>
          <p className="text-[12px] text-[#6B7393] mb-1">{g.rol}</p>
          <div className="flex flex-wrap gap-1.5">
            {g.gente.map((m) => {
              const on = elegidos.includes(m.id)
              return (
                <button
                  type="button"
                  key={m.id}
                  onClick={() =>
                    onCambio(
                      on
                        ? elegidos.filter((x) => x !== m.id)
                        : [...elegidos, m.id]
                    )
                  }
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-[13px] ${
                    on
                      ? 'border-[#0b2da0] bg-[#EAF0FE] text-[#0b2da0] font-semibold'
                      : 'border-[#DDE3EF] text-[#3B4262] hover:border-[#0b2da0]'
                  }`}
                >
                  {on ? <Check size={13} /> : null}
                  {m.nombre}
                </button>
              )
            })}
          </div>
        </div>
      ))}
      <div className="flex gap-3 pt-1">
        <button
          type="button"
          onClick={() => onCambio(miembros.map((m) => m.id))}
          className="text-[12.5px] font-semibold text-[#0b2da0]"
        >
          Todo el equipo
        </button>
        {elegidos.length ? (
          <button
            type="button"
            onClick={() => onCambio([])}
            className="text-[12.5px] font-semibold text-[#6B7393]"
          >
            Nadie
          </button>
        ) : null}
      </div>
    </div>
  )
}

function Editor({
  doc,
  secciones,
  miembros,
  onCancelar,
  onGuardar,
}: {
  doc: Partial<DocManual>
  secciones: string[]
  miembros: Miembro[]
  onCancelar: () => void
  onGuardar: (d: Parameters<typeof crearDoc>[1]) => Promise<void>
}) {
  const org = useOrg() as any
  const session = useLHSession() as any
  // Capturas dentro del proceso (24/12/2026): el mismo almacén que las Novedades.
  const subirFoto = async (f: File): Promise<string | null> => {
    const token = session?.data?.tokens?.access_token
    if (!org?.id || !token) return null
    const r = await subirImagenNovedad(org.id, f, token)
    if (!r.ok) toast.error(r.error || 'No se ha podido subir la foto')
    return r.url || null
  }
  const [titulo, setTitulo] = useState(doc.titulo || '')
  const [seccion, setSeccion] = useState(doc.seccion || '')
  const [resumen, setResumen] = useState(doc.resumen || '')
  const [texto, setTexto] = useState(doc.texto || '')
  // Un proceso nuevo empieza con las cinco preguntas (05/12/2026).
  const [inicial, setInicial] = useState(() =>
    doc.id ? paraElEditor(doc.texto || '') : PLANTILLA_PROCESO
  )
  const [vuelta, setVuelta] = useState(0)
  const [visible, setVisible] = useState<'' | 'asignados'>(doc.visible || '')
  const [asignados, setAsignados] = useState<number[]>(
    (doc.asignados || []).map((a) => a.id)
  )
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const campo =
    'w-full rounded-lg border border-[#DDE3EF] bg-white px-3 py-2 text-[14px] text-[#0B1033] outline-none focus:border-[#0b2da0]'
  const etiqueta = 'block text-[12.5px] font-semibold text-[#3B4262] mb-1'
  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-[1fr_240px] gap-3">
        <div>
          <label className={etiqueta}>Nombre del proceso</label>
          <input
            autoFocus
            className={campo}
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Llamar a un lead nuevo"
          />
        </div>
        <div>
          <label className={etiqueta}>Carpeta</label>
          <input
            className={campo}
            list="areas-procesos"
            value={seccion}
            onChange={(e) => setSeccion(e.target.value)}
            placeholder="Alumnos / Consultas"
          />
          <p className="mt-1 text-[11.5px] text-[#6B7393]">
            Con «/» va dentro de otra: «Alumnos / Consultas».
          </p>
          <datalist id="areas-procesos">
            {secciones.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
      </div>
      <div>
        <label className={etiqueta}>Para qué sirve, en una línea</label>
        <input
          className={campo}
          value={resumen}
          onChange={(e) => setResumen(e.target.value)}
          maxLength={300}
          placeholder="Qué consigue este proceso y cuándo se usa"
        />
      </div>
      <div>
        <div className="flex items-end justify-between gap-3 mb-1">
          <label className={etiqueta + ' !mb-0'}>El proceso</label>
          <button
            type="button"
            onClick={async () => {
              if (
                textoPlano(texto).trim() &&
                !(await confirmar(
                  '¿Poner la plantilla? Se cambia lo escrito aquí (si no guardas, no se pierde nada).',
                  { boton: 'Sí, poner la plantilla' }
                ))
              )
                return
              setInicial(PLANTILLA_PROCESO)
              setVuelta((v) => v + 1)
            }}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0b2da0] hover:text-[#1D0084]"
          >
            <ListChecks size={15} /> Poner la plantilla
          </button>
        </div>
        <p className="mb-2 text-[12.5px] text-[#6B7393]">
          Cinco partes: para qué sirve · cuándo se usa · quién hace qué · qué
          pasa si no se hace · paso a paso. Escribe encima del texto de ayuda.
        </p>
        <div className="rounded-xl border border-[#DDE3EF] bg-white px-4 pb-2 focus-within:border-[#0b2da0]">
          <EditorTexto
            id={`${doc.id ?? 'nuevo'}-${vuelta}`}
            inicial={inicial}
            onCambio={setTexto}
            alEmpezar={setTexto}
            clase={`${CLASE_PROCESO} min-h-[360px]`}
            subirImagen={subirFoto}
            placeholder="Escribe los pasos. Usa «Título» para cada parte, la lista numerada para los pasos y la cita para los «ojo con esto»."
          />
        </div>
        <p className="mt-1.5 text-[12px] text-[#6B7393]">
          Títulos, listas, pasos numerados, citas, tablas, fotos y enlaces
          (Google Docs, Loom…). Se guarda al pulsar «Guardar».
        </p>
      </div>
      <div className="rounded-xl border border-[#EEF1F7] p-4 space-y-3">
        <div>
          <p className={etiqueta}>Asignado a</p>
          <p className="text-[12.5px] text-[#6B7393] mb-2">
            A cada persona le sale en la campana y tiene que marcar «Lo he
            leído». Si cambias los pasos, le vuelve a tocar.
          </p>
          <ElegirPersonas
            miembros={miembros}
            elegidos={asignados}
            onCambio={setAsignados}
          />
        </div>
        <div>
          <p className={etiqueta}>Quién lo ve</p>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['', 'Todo el equipo'],
                ['asignados', 'Solo las personas asignadas'],
              ] as const
            ).map(([v, t]) => (
              <button
                type="button"
                key={v}
                onClick={() => setVisible(v)}
                className={`h-8 px-3 rounded-full border text-[13px] ${visible === v ? 'border-[#0b2da0] bg-[#EAF0FE] text-[#0b2da0] font-semibold' : 'border-[#DDE3EF] text-[#3B4262]'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>
      {error ? <p className="text-[13px] text-red-700">{error}</p> : null}
      <div className="flex gap-2 justify-end">
        <button
          onClick={onCancelar}
          className="h-10 px-4 rounded-lg border border-[#DDE3EF] text-[14px] font-semibold text-[#3B4262]"
        >
          Cancelar
        </button>
        <button
          disabled={guardando}
          onClick={async () => {
            if (!titulo.trim()) return setError('Ponle un nombre al proceso')
            if (visible === 'asignados' && !asignados.length)
              return setError(
                'Si solo lo ven las personas asignadas, asígnaselo a alguien'
              )
            setGuardando(true)
            setError('')
            try {
              await onGuardar({
                titulo,
                seccion: limpiarCarpeta(seccion),
                resumen,
                texto,
                visible,
                asignados,
              })
            } catch (e: any) {
              setError(e?.message || 'No se pudo guardar')
              setGuardando(false)
            }
          }}
          className="h-10 px-4 rounded-lg bg-[#0b2da0] text-white text-[14px] font-semibold disabled:opacity-60"
        >
          {guardando ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </div>
  )
}

/** Lo que tiene que hacer quien tiene el proceso asignado. */
function ParaTi({
  doc,
  onLeido,
}: {
  doc: DocManual
  onLeido: (leido: boolean) => Promise<void>
}) {
  const [enviando, setEnviando] = useState(false)
  const pulsar = async (v: boolean) => {
    setEnviando(true)
    try {
      await onLeido(v)
    } finally {
      setEnviando(false)
    }
  }
  if (doc.lectura === 'leido')
    return (
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-[#3B4262]">
        <span className="inline-flex items-center gap-1.5 text-[#16A34A] font-semibold">
          <Check size={15} strokeWidth={3} /> Lo leíste el {fecha(doc.leido_at)}
        </span>
        <button
          disabled={enviando}
          onClick={() => pulsar(false)}
          className="text-[12.5px] text-[#6B7393] underline"
        >
          Deshacer
        </button>
      </div>
    )
  return (
    <div className="mt-4 rounded-xl border border-[#C9D4EC] bg-[#F5F8FF] px-4 py-3 flex flex-wrap items-center gap-3">
      <p className="text-[13.5px] text-[#1F2440] flex-1 min-w-[200px]">
        {doc.lectura === 'cambiado' ? (
          <>
            <strong className="font-semibold">
              Ha cambiado desde que lo leíste
            </strong>{' '}
            ({fecha(doc.leido_at)}). Léelo otra vez.
          </>
        ) : (
          <>
            <strong className="font-semibold">Este proceso es para ti.</strong>{' '}
            Léelo y, cuando lo tengas claro, márcalo.
          </>
        )}
      </p>
      <button
        disabled={enviando}
        onClick={() => pulsar(true)}
        className="h-9 px-4 rounded-lg bg-[#0b2da0] text-white text-[13.5px] font-semibold disabled:opacity-60"
      >
        Lo he leído
      </button>
    </div>
  )
}

/** Para el administrador: quién lo tiene y quién lo ha leído. */
function QuienLoLeyo({ doc }: { doc: DocManual }) {
  const gente = doc.asignados || []
  if (!gente.length)
    return (
      <p className="mt-3 text-[13px] text-[#6B7393]">
        Sin asignar: lo ve el equipo, pero no le sale a nadie como tarea.
      </p>
    )
  const leidos = gente.filter((a) => a.estado === 'leido').length
  return (
    <div className="mt-3">
      <p className="text-[12.5px] text-[#6B7393] mb-1.5">
        Asignado a {gente.length} · lo han leído {leidos}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {gente.map((a) => (
          <span
            key={a.id}
            title={
              a.estado === 'leido'
                ? `Leído el ${fecha(a.leido_at)}`
                : a.estado === 'cambiado'
                  ? `Lo leyó el ${fecha(a.leido_at)}, antes del último cambio`
                  : 'Aún no lo ha leído'
            }
            className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full border border-[#E2E6F0] text-[12.5px] text-[#1F2440]"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${a.estado === 'leido' ? 'bg-[#16A34A]' : a.estado === 'cambiado' ? 'bg-[#E4B252]' : 'bg-[#C3C9D9]'}`}
            />
            {a.nombre}
            <span className="text-[#8A91AD]">
              {a.estado === 'leido'
                ? fecha(a.leido_at)
                : a.estado === 'cambiado'
                  ? 'ha cambiado'
                  : 'sin leer'}
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

/** Lo que se está arrastrando: un proceso o una carpeta entera. */
type Arrastre = { tipo: 'doc'; id: number } | { tipo: 'carpeta'; ruta: string } | null

/** Acciones de las carpetas (solo administradores). */
type AccionesCarpeta = {
  nuevoEn: (ruta: string) => void
  nuevaSubcarpeta: (ruta: string) => void
  renombrar: (c: Carpeta<DocManual>) => void
  mover: (ruta: string) => void
  borrar: (c: Carpeta<DocManual>) => void
  soltar: (destino: string) => void
  arrastre: Arrastre
  setArrastre: (a: Arrastre) => void
}

/** «Otros» sin ser una carpeta de verdad: los procesos que no tienen carpeta. */
const esOtros = (c: Carpeta<DocManual>) =>
  c.nivel === 0 && c.nombre === 'Otros' && c.docs.every((d) => !rutaDe(d.seccion).length) && !c.carpetas.length

/** Una fila de proceso dentro de una carpeta. */
function FilaProceso({
  d,
  activo,
  nivel,
  onElegir,
  acciones,
}: {
  d: DocManual
  activo: boolean
  nivel: number
  onElegir: (id: number) => void
  acciones?: AccionesCarpeta
}) {
  return (
    <button
      onClick={() => onElegir(d.id)}
      title={d.titulo}
      draggable={!!acciones}
      onDragStart={(e) => {
        if (!acciones) return
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', `doc:${d.id}`)
        acciones.setArrastre({ tipo: 'doc', id: d.id })
      }}
      onDragEnd={() => acciones?.setArrastre(null)}
      style={{ paddingLeft: 12 + nivel * 18 }}
      className={`w-full text-left pr-2.5 py-2 rounded-lg text-[14.5px] flex items-center gap-2.5 ${
        activo
          ? 'bg-[#EAF0FE] text-[#0b2da0] font-semibold'
          : 'text-[#1F2440] hover:text-[#0b2da0]'
      }`}
    >
      <FileText
        size={16}
        className={`shrink-0 ${activo ? 'text-[#0b2da0]' : 'text-[#9AA2BC]'}`}
      />
      <span className="flex-1 min-w-0 truncate">{d.titulo}</span>
      {d.visible === 'asignados' ? (
        <Lock size={13} className="shrink-0 text-[#8A91AD]" />
      ) : null}
      {d.mio && d.lectura !== 'leido' ? (
        <span
          className="shrink-0 w-2 h-2 rounded-full bg-[#0b2da0]"
          title="Por leer"
        />
      ) : null}
      {d.mio && d.lectura === 'leido' ? (
        <Check size={14} strokeWidth={3} className="shrink-0 text-[#16A34A]" />
      ) : null}
    </button>
  )
}

/** El menú «⋯» de una carpeta. */
function MenuCarpeta({ c, acciones }: { c: Carpeta<DocManual>; acciones: AccionesCarpeta }) {
  const [abierto, setAbierto] = useState(false)
  const ref = React.useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false)
    }
    document.addEventListener('mousedown', fuera)
    return () => document.removeEventListener('mousedown', fuera)
  }, [abierto])
  const opcion = 'w-full text-left px-3 py-2 text-[14px] text-[#1F2440] hover:text-[#0b2da0] flex items-center gap-2.5'
  const hacer = (f: () => void) => () => {
    setAbierto(false)
    f()
  }
  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={() => setAbierto((v) => !v)}
        title={`Opciones de «${c.nombre}»`}
        aria-label={`Opciones de ${c.nombre}`}
        className={`w-8 h-8 inline-flex items-center justify-center rounded-md text-[#8A91AD] hover:text-[#0b2da0] ${abierto ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-100'}`}
      >
        <MoreHorizontal size={17} />
      </button>
      {abierto ? (
        <div className="absolute right-0 top-9 z-30 w-60 rounded-xl border border-[#E4E8F2] bg-white py-1.5 shadow-lg">
          <button className={opcion} onClick={hacer(() => acciones.nuevoEn(c.ruta))}>
            <Plus size={15} className="text-[#8A91AD]" /> Nuevo proceso aquí
          </button>
          <button className={opcion} onClick={hacer(() => acciones.nuevaSubcarpeta(c.ruta))}>
            <FolderPlus size={15} className="text-[#8A91AD]" /> Nueva carpeta dentro
          </button>
          <button className={opcion} onClick={hacer(() => acciones.renombrar(c))}>
            <Pencil size={15} className="text-[#8A91AD]" /> Cambiar el nombre
          </button>
          <button className={opcion} onClick={hacer(() => acciones.mover(c.ruta))}>
            <FolderInput size={15} className="text-[#8A91AD]" /> Mover a otra carpeta
          </button>
          <div className="my-1 border-t border-[#EEF1F7]" />
          <button
            className={`${opcion} !text-[#B42318]`}
            onClick={hacer(() => acciones.borrar(c))}
          >
            <Trash2 size={15} /> Borrar la carpeta
          </button>
        </div>
      ) : null}
    </div>
  )
}

/** Las carpetas, que se abren como en Drive (16/12/2026). */
function ArbolCarpetas({
  carpetas,
  abiertas,
  todoAbierto,
  onAlternar,
  elegida,
  onElegir,
  acciones,
}: {
  carpetas: Carpeta<DocManual>[]
  abiertas: Set<string>
  todoAbierto: boolean
  onAlternar: (ruta: string) => void
  elegida: number | null
  onElegir: (id: number) => void
  acciones?: AccionesCarpeta
}) {
  const [sobre, setSobre] = useState<string | null>(null)
  return (
    <>
      {carpetas.map((c) => {
        const abierta = todoAbierto || abiertas.has(c.ruta)
        const porLeer = contarPorLeer(c)
        const otros = esOtros(c)
        const destino = otros ? '' : c.ruta
        const a = acciones?.arrastre
        // No se puede soltar una carpeta dentro de sí misma.
        const valido =
          !!a && !(a.tipo === 'carpeta' && (dentroDe(c.ruta, a.ruta) || (otros && !padreDe(a.ruta))))
        return (
          <div key={c.ruta}>
            <div
              className={`group flex items-center rounded-lg ${sobre === c.ruta && valido ? 'bg-[#EAF0FE] ring-1 ring-[#0b2da0]' : ''}`}
              style={{ paddingLeft: 4 + c.nivel * 18 }}
              draggable={!!acciones && !otros}
              onDragStart={(e) => {
                if (!acciones || otros) return
                e.stopPropagation()
                e.dataTransfer.effectAllowed = 'move'
                e.dataTransfer.setData('text/plain', `carpeta:${c.ruta}`)
                acciones.setArrastre({ tipo: 'carpeta', ruta: c.ruta })
              }}
              onDragEnd={() => {
                setSobre(null)
                acciones?.setArrastre(null)
              }}
              onDragOver={(e) => {
                if (!valido) return
                e.preventDefault()
                e.dataTransfer.dropEffect = 'move'
                if (sobre !== c.ruta) setSobre(c.ruta)
              }}
              onDragLeave={() => setSobre((s) => (s === c.ruta ? null : s))}
              onDrop={(e) => {
                e.preventDefault()
                setSobre(null)
                if (valido) acciones?.soltar(destino)
              }}
            >
              <button
                onClick={() => onAlternar(c.ruta)}
                aria-expanded={abierta}
                className={`flex-1 min-w-0 flex items-center gap-2 py-2 pr-1 text-left ${c.nivel === 0 ? 'text-[16px] font-semibold text-[#0B1033]' : 'text-[15px] font-medium text-[#1F2440]'} hover:text-[#0b2da0]`}
              >
                <ChevronRight
                  size={16}
                  className={`shrink-0 text-[#8A91AD] transition-transform ${abierta ? 'rotate-90' : ''}`}
                />
                {abierta ? (
                  <FolderOpen size={19} className="shrink-0 text-[#0b2da0]" />
                ) : (
                  <Folder size={19} className="shrink-0 text-[#0b2da0]" />
                )}
                <span className="flex-1 min-w-0 truncate">{c.nombre}</span>
                {porLeer ? (
                  <span
                    className="shrink-0 w-2 h-2 rounded-full bg-[#0b2da0]"
                    title={`${porLeer} por leer`}
                  />
                ) : null}
                <span className="shrink-0 min-w-[24px] text-center rounded-full bg-[#EEF1F7] px-1.5 py-px text-[12.5px] font-semibold text-[#5B6382] tabular-nums">
                  {c.total}
                </span>
              </button>
              {acciones && !otros ? <MenuCarpeta c={c} acciones={acciones} /> : null}
            </div>
            {abierta ? (
              <div className="relative">
                <span
                  aria-hidden
                  className="absolute top-0 bottom-1 w-px bg-[#E6E9F2]"
                  style={{ left: 12 + c.nivel * 18 }}
                />
                <ArbolCarpetas
                  carpetas={c.carpetas}
                  abiertas={abiertas}
                  todoAbierto={todoAbierto}
                  onAlternar={onAlternar}
                  elegida={elegida}
                  onElegir={onElegir}
                  acciones={acciones}
                />
                {c.docs.map((d) => (
                  <FilaProceso
                    key={d.id}
                    d={d}
                    activo={d.id === elegida}
                    nivel={c.nivel + 1}
                    onElegir={onElegir}
                    acciones={acciones}
                  />
                ))}
                {!c.docs.length && !c.carpetas.length ? (
                  <p
                    className="py-1.5 text-[13.5px] text-[#8A91AD]"
                    style={{ paddingLeft: 12 + (c.nivel + 1) * 18 }}
                  >
                    Carpeta vacía{acciones ? ': arrastra aquí un proceso o crea uno.' : '.'}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        )
      })}
    </>
  )
}

/** Ventana para elegir a qué carpeta va algo. */
function ElegirCarpeta({
  titulo,
  carpetas,
  prohibida,
  actual,
  onElegir,
  onCerrar,
}: {
  titulo: string
  carpetas: string[]
  /** Una carpeta que se mueve no puede ir dentro de sí misma. */
  prohibida?: string
  actual?: string
  onElegir: (ruta: string) => void
  onCerrar: () => void
}) {
  const lista = carpetas.filter((r) => !(prohibida && dentroDe(r, prohibida)))
  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center bg-black/40 p-3"
      onClick={onCerrar}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md max-h-[80vh] flex flex-col rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="px-5 pt-5 pb-3 text-[16px] font-semibold text-[#0B1033]" style={POPPINS}>
          {titulo}
        </p>
        <div className="flex-1 overflow-y-auto px-2 pb-2">
          <button
            onClick={() => onElegir('')}
            className="w-full text-left px-3 py-2.5 rounded-lg text-[15px] text-[#1F2440] hover:text-[#0b2da0] flex items-center gap-2.5"
          >
            <Folder size={17} className="text-[#8A91AD]" /> Fuera de carpetas (arriba del todo)
          </button>
          {lista.map((r) => {
            const nivel = rutaDe(r).length - 1
            const es = actual !== undefined && normalRuta(actual) === normalRuta(r)
            return (
              <button
                key={r}
                disabled={es}
                onClick={() => onElegir(r)}
                style={{ paddingLeft: 12 + nivel * 18 }}
                className="w-full text-left pr-3 py-2.5 rounded-lg text-[15px] text-[#1F2440] hover:text-[#0b2da0] flex items-center gap-2.5 disabled:text-[#9AA2BC]"
              >
                <Folder size={17} className="text-[#0b2da0] shrink-0" />
                <span className="truncate">{nombreDe(r)}</span>
                {es ? <span className="ml-auto text-[12.5px]">aquí está ahora</span> : null}
              </button>
            )
          })}
        </div>
        <div className="px-5 py-3 border-t border-[#EEF1F7] flex justify-end">
          <button
            onClick={onCerrar}
            className="h-9 px-4 rounded-lg border border-[#DDE3EF] text-[14px] font-semibold text-[#3B4262]"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  )
}

const normalRuta = (r: string) => rutaDe(r).map((p) => p.toLowerCase()).join('/')

function contarPorLeer(c: Carpeta<DocManual>): number {
  return (
    c.docs.filter((d) => d.mio && d.lectura !== 'leido').length +
    c.carpetas.reduce((n, x) => n + contarPorLeer(x), 0)
  )
}

export default function ManualEquipo({
  orgId,
  token,
  manual,
  setManual,
  admin,
  abrir,
  miembros = [],
}: {
  orgId: number
  token: string
  manual: DocManual[]
  setManual: React.Dispatch<React.SetStateAction<DocManual[]>>
  admin: boolean
  abrir?: number | null
  /** Todo el equipo, para asignar (solo lo usa el administrador). */
  miembros?: Miembro[]
}) {
  const misPendientes = manual.filter((d) => d.mio && d.lectura !== 'leido')
  const [elegida, setElegida] = useState<number | null>(
    abrir ?? misPendientes[0]?.id ?? manual[0]?.id ?? null
  )
  const [editando, setEditando] = useState<'nueva' | number | null>(null)
  const [verLista, setVerLista] = useState(!abrir)
  const [buscar, setBuscar] = useState('')
  const [error, setError] = useState('')
  // Lista o mapa mental del manual (05/12/2026). Se recuerda en el navegador.
  const [vista, setVista] = useState<'lista' | 'mapa'>(() =>
    abrir
      ? 'lista'
      : (leerGuardado('nawar.procesos.vista', 'lista') as 'lista' | 'mapa')
  )
  const [verFaltan, setVerFaltan] = useState(
    () => leerGuardado('nawar.procesos.faltan', '1') === '1'
  )
  const [nuevoDe, setNuevoDe] = useState<{
    titulo: string
    seccion: string
  } | null>(null)
  // Carpetas creadas a mano (también vacías). Se guardan en la escuela.
  const [vacias, setVacias] = useState<string[]>([])
  const [arrastre, setArrastre] = useState<Arrastre>(null)
  const [moviendo, setMoviendo] = useState<Arrastre>(null)
  useEffect(() => {
    // Sin la escuela cargada pedía `/org/undefined/…` (422).
    if (!orgId || !token) return
    let vivo = true
    getCarpetasProcesos(orgId, token)
      .then((r) => vivo && setVacias(r.carpetas || []))
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [orgId, token])
  const cambiarVista = (v: 'lista' | 'mapa') => {
    setVista(v)
    guardar('nawar.procesos.vista', v)
  }
  // Si los procesos llegan después de abrir la pestaña, se abre el primero.
  useEffect(() => {
    if (elegida === null && manual.length)
      setElegida(
        (manual.find((d) => d.mio && d.lectura !== 'leido') || manual[0]).id
      )
  }, [elegida, manual])
  useEffect(() => {
    if (abrir) {
      setElegida(abrir)
      setVerLista(false)
    }
  }, [abrir])
  const doc = manual.find((d) => d.id === elegida) || null
  const secciones = useMemo(
    () => todasLasCarpetas([...vacias, ...manual.map((d) => d.seccion)]),
    [manual, vacias]
  )
  // Las carpetas abiertas se recuerdan en el navegador; la del proceso
  // abierto se abre sola.
  const [abiertas, setAbiertas] = useState<Set<string>>(() => {
    try {
      return new Set(
        JSON.parse(leerGuardado('nawar.procesos.carpetas', '[]')) as string[]
      )
    } catch {
      return new Set()
    }
  })
  const guardarAbiertas = (n: Set<string>) => {
    setAbiertas(n)
    guardar('nawar.procesos.carpetas', JSON.stringify(Array.from(n)))
  }
  const alternar = (ruta: string) => {
    const n = new Set(abiertas)
    if (n.has(ruta)) n.delete(ruta)
    else n.add(ruta)
    guardarAbiertas(n)
  }
  useEffect(() => {
    if (!doc) return
    const faltan = rutasHasta(doc.seccion).filter((r) => !abiertas.has(r))
    if (faltan.length) guardarAbiertas(new Set([...abiertas, ...faltan]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc?.id, doc?.seccion])
  const filtrados = useMemo(() => {
    const t = buscar.trim().toLowerCase()
    if (!t) return manual
    return manual.filter((d) =>
      `${d.titulo} ${d.seccion} ${d.resumen || ''} ${textoPlano(d.texto)}`
        .toLowerCase()
        .includes(t)
    )
  }, [manual, buscar])
  const carpetas = useMemo(
    () => arbol(filtrados, buscar.trim() ? [] : vacias),
    [filtrados, vacias, buscar]
  )
  const mios = useMemo(
    () => (buscar.trim() ? [] : manual.filter((d) => d.mio)),
    [manual, buscar]
  )
  const elegir = (id: number) => {
    setElegida(id)
    setEditando(null)
    setVerLista(false)
  }

  const poner = (c: DocManual) =>
    setManual((m) => m.map((x) => (x.id === c.id ? c : x)))

  // ── Carpetas: crear, cambiar de nombre, mover y borrar (administradores).
  const alDia = (r: { carpetas: string[]; procesos?: DocManual[] }) => {
    setVacias(r.carpetas || [])
    if (r.procesos) setManual(r.procesos)
  }
  const fallo = (e: any) =>
    toast.error(e?.message || 'No se ha podido hacer. Prueba otra vez.')
  const nuevaCarpeta = async (padre: string) => {
    const nombre = await preguntarTexto(
      padre ? `Nueva carpeta dentro de «${nombreDe(padre)}»` : 'Nueva carpeta',
      { boton: 'Crear la carpeta', ayuda: 'Por ejemplo: Alumnos, Ventas, Clases…' }
    )
    if (!nombre?.trim()) return
    const ruta = unirRuta([...rutaDe(padre), nombre.trim()])
    try {
      alDia(await crearCarpetaProceso(orgId, ruta, token))
      guardarAbiertas(new Set([...abiertas, ...rutasHasta(ruta)]))
      toast.success('Carpeta creada')
    } catch (e) {
      fallo(e)
    }
  }
  const moverCarpeta = async (ruta: string, destino: string) => {
    const nueva = unirRuta([...rutaDe(destino), nombreDe(ruta)])
    if (normalRuta(nueva) === normalRuta(ruta)) return
    try {
      alDia(await renombrarCarpetaProceso(orgId, ruta, nueva, token))
      guardarAbiertas(new Set([...abiertas, ...rutasHasta(nueva)]))
      toast.success('Carpeta movida')
    } catch (e) {
      fallo(e)
    }
  }
  const moverDoc = async (id: number, destino: string) => {
    const d = manual.find((x) => x.id === id)
    if (!d || normalRuta(d.seccion) === normalRuta(destino)) return
    try {
      poner(await cambiarDoc(orgId, id, { seccion: destino }, token))
      if (destino) guardarAbiertas(new Set([...abiertas, ...rutasHasta(destino)]))
      toast.success(destino ? `Movido a «${nombreDe(destino)}»` : 'Movido fuera de las carpetas')
    } catch (e) {
      fallo(e)
    }
  }
  const acciones: AccionesCarpeta = {
    nuevoEn: (ruta) => {
      setNuevoDe({ titulo: '', seccion: ruta })
      setEditando('nueva')
      setVerLista(false)
    },
    nuevaSubcarpeta: (ruta) => nuevaCarpeta(ruta),
    renombrar: async (c) => {
      const nombre = await preguntarTexto('Cambiar el nombre de la carpeta', {
        inicial: c.nombre,
        boton: 'Guardar',
      })
      if (!nombre?.trim() || nombre.trim() === c.nombre) return
      const nueva = unirRuta([...rutaDe(padreDe(c.ruta)), nombre.trim()])
      try {
        alDia(await renombrarCarpetaProceso(orgId, c.ruta, nueva, token))
        guardarAbiertas(new Set([...abiertas, ...rutasHasta(nueva)]))
      } catch (e) {
        fallo(e)
      }
    },
    mover: (ruta) => setMoviendo({ tipo: 'carpeta', ruta }),
    borrar: async (c) => {
      if (c.total > 0) {
        toast.error(
          'Esta carpeta tiene procesos dentro. Muévelos a otra carpeta o bórralos antes.'
        )
        return
      }
      if (
        !(await confirmar(`¿Borrar la carpeta «${c.nombre}»?`, {
          boton: 'Sí, borrar',
        }))
      )
        return
      try {
        alDia(await borrarCarpetaProceso(orgId, c.ruta, token))
      } catch (e) {
        fallo(e)
      }
    },
    soltar: (destino) => {
      const a = arrastre
      setArrastre(null)
      if (!a) return
      if (a.tipo === 'doc') moverDoc(a.id, destino)
      else moverCarpeta(a.ruta, destino)
    },
    arrastre,
    setArrastre,
  }

  const barra = (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <div className="inline-flex rounded-lg border border-[#DDE3EF] bg-white p-0.5">
        {(
          [
            ['lista', 'Procesos', List],
            ['mapa', 'Mapa', Network],
          ] as const
        ).map(([v, t, I]) => (
          <button
            key={v}
            onClick={() => cambiarVista(v)}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-[13px] font-semibold ${vista === v ? 'bg-[#0b2da0] text-white' : 'text-[#3B4262] hover:text-[#0b2da0]'}`}
          >
            <I size={14} /> {t}
          </button>
        ))}
      </div>
      {vista === 'mapa' && admin ? (
        <label className="inline-flex items-center gap-2 text-[13px] text-[#3B4262] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={verFaltan}
            onChange={(e) => {
              setVerFaltan(e.target.checked)
              guardar('nawar.procesos.faltan', e.target.checked ? '1' : '0')
            }}
            className="accent-[#0b2da0]"
          />
          Ver los que faltan por escribir
        </label>
      ) : null}
    </div>
  )

  if (vista === 'mapa' && editando === null) {
    return (
      <div>
        {barra}
        <div className="rounded-2xl border border-[#E4E8F2] bg-white px-4 sm:px-6 py-5 overflow-x-auto">
          {admin && verFaltan ? (
            <p className="mb-2 text-[13px] text-[#6B7393]">
              Los de borde discontinuo están por escribir: toca uno y se abre
              con su nombre, su área y la plantilla. Los que dicen «empieza
              aquí» son por donde empezar.
            </p>
          ) : null}
          <MapaProcesos
            docs={manual.map((d) => ({
              id: d.id,
              titulo: d.titulo,
              seccion: rutaDe(d.seccion)[0] || '',
              mio: d.mio,
              porLeer: d.lectura !== 'leido',
            }))}
            conPropuestos={admin && verFaltan}
            onAbrir={(id) => {
              setElegida(id)
              setEditando(null)
              setVerLista(false)
              cambiarVista('lista')
            }}
            onCrear={
              admin
                ? (titulo, seccion) => {
                    setNuevoDe({ titulo, seccion })
                    setEditando('nueva')
                    setVerLista(false)
                    cambiarVista('lista')
                  }
                : undefined
            }
          />
        </div>
      </div>
    )
  }

  if (!manual.length && editando !== 'nueva') {
    return (
      <div className="rounded-2xl border border-[#E4E8F2] bg-white px-6 py-8 max-w-2xl">
        <h3 className="text-[18px] font-bold text-[#0B1033]" style={POPPINS}>
          {admin ? 'Aún no hay procesos' : 'Aún no hay procesos para ti'}
        </h3>
        <p className="mt-1.5 text-[14.5px] text-[#5B6382] leading-relaxed">
          Aquí va cómo se hace cada cosa en la escuela, por áreas: ventas,
          clases, alumnos, operaciones… Cada proceso con sus pasos, asignado a
          quien lo tiene que hacer. Así nadie tiene que preguntar por WhatsApp.
        </p>
        {admin ? (
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              onClick={() => setEditando('nueva')}
              className="h-10 px-4 rounded-lg bg-[#0b2da0] text-white text-[14px] font-semibold"
            >
              Escribir el primer proceso
            </button>
            <button
              onClick={() => cambiarVista('mapa')}
              className="h-10 px-4 rounded-lg border border-[#DDE3EF] text-[14px] font-semibold text-[#3B4262]"
            >
              Ver el mapa con los procesos propuestos
            </button>
            <button
              onClick={async () => {
                try {
                  const r = await plantillaManual(orgId, token)
                  setManual(r.manual)
                  setElegida(r.manual[0]?.id ?? null)
                } catch (e: any) {
                  setError(e?.message || 'No se pudo crear')
                }
              }}
              className="h-10 px-4 rounded-lg border border-[#DDE3EF] text-[14px] font-semibold text-[#3B4262]"
            >
              Empezar con la plantilla de las clases
            </button>
          </div>
        ) : (
          <p className="mt-4 text-[13.5px] text-[#6B7393]">
            Los escribe la dirección de la escuela.
          </p>
        )}
        {error ? (
          <p className="mt-3 text-[13px] text-red-700">{error}</p>
        ) : null}
      </div>
    )
  }

  return (
    <div>
      {barra}
      <div className="grid lg:grid-cols-[340px_minmax(0,1fr)] gap-4 items-start">
        {/* La lista de procesos. En el móvil, una cosa cada vez. */}
        <aside
          className={`${verLista ? '' : 'hidden'} lg:block rounded-2xl border border-[#E4E8F2] bg-white p-2`}
        >
          <div className="relative m-1 mb-2">
            <Search
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8A91AD]"
            />
            <input
              value={buscar}
              onChange={(e) => setBuscar(e.target.value)}
              placeholder="Buscar un proceso"
              className="w-full h-9 pl-8 pr-2 rounded-lg border border-[#E2E6F0] text-[13.5px] outline-none focus:border-[#0b2da0]"
            />
          </div>
          {mios.length ? (
            <div className="mb-2 pb-2 border-b border-[#EEF1F7]">
              <p className="px-2.5 pt-1.5 pb-1 text-[12px] font-semibold text-[#0b2da0]">
                Asignados a ti
                {misPendientes.length
                  ? ` · ${misPendientes.length} por leer`
                  : ''}
              </p>
              {mios.map((d) => (
                <FilaProceso
                  key={`mio-${d.id}`}
                  d={d}
                  activo={d.id === elegida && editando === null}
                  nivel={0}
                  onElegir={elegir}
                />
              ))}
            </div>
          ) : null}
          <ArbolCarpetas
            carpetas={carpetas}
            abiertas={abiertas}
            todoAbierto={!!buscar.trim()}
            onAlternar={alternar}
            elegida={editando === null ? elegida : null}
            onElegir={elegir}
            acciones={admin ? acciones : undefined}
          />
          {!carpetas.length ? (
            <p className="px-2.5 py-2 text-[13px] text-[#6B7393]">
              Ningún proceso con «{buscar}».
            </p>
          ) : null}
          {admin ? (
            <button
              onClick={() => {
                setNuevoDe(null)
                setEditando('nueva')
                setVerLista(false)
              }}
              className="w-full mt-1 inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-[13.5px] font-semibold text-[#0b2da0]"
            >
              <Plus size={15} /> Nuevo proceso
            </button>
          ) : null}
          {admin ? (
            <button
              onClick={() => nuevaCarpeta('')}
              className="w-full inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-[13.5px] font-semibold text-[#0b2da0]"
            >
              <FolderPlus size={15} /> Nueva carpeta
            </button>
          ) : null}
          {admin ? (
            <p className="px-2.5 pb-1 text-[12px] text-[#8A91AD] leading-snug">
              Arrastra un proceso o una carpeta encima de otra para moverlo.
            </p>
          ) : null}
        </aside>

        <article
          className={`${verLista ? 'hidden' : ''} lg:block rounded-2xl border border-[#E4E8F2] bg-white px-5 sm:px-7 py-5 sm:py-6 min-w-0`}
        >
          <button
            onClick={() => setVerLista(true)}
            className="lg:hidden inline-flex items-center gap-1 text-[13px] font-semibold text-[#0b2da0] mb-3"
          >
            <ChevronLeft size={15} /> Todos los procesos
          </button>
          {editando !== null ? (
            <Editor
              key={
                editando === 'nueva'
                  ? `nueva-${nuevoDe?.titulo || ''}`
                  : editando
              }
              doc={
                editando === 'nueva'
                  ? nuevoDe
                    ? { titulo: nuevoDe.titulo, seccion: nuevoDe.seccion }
                    : {}
                  : doc || {}
              }
              secciones={secciones}
              miembros={miembros}
              onCancelar={() => setEditando(null)}
              onGuardar={async (d) => {
                if (editando === 'nueva') {
                  const nuevo = await crearDoc(orgId, d, token)
                  setManual((m) => [...m, nuevo])
                  setElegida(nuevo.id)
                } else {
                  poner(await cambiarDoc(orgId, editando, d, token))
                }
                setEditando(null)
                toast.success('Proceso guardado')
              }}
            />
          ) : doc ? (
            <>
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  {rutaDe(doc.seccion).length ? (
                    <p className="flex flex-wrap items-center gap-1 text-[12.5px] font-semibold text-[#6B7393]">
                      <Folder size={13} className="text-[#8A91AD]" />
                      {rutaDe(doc.seccion).map((p, i) => (
                        <React.Fragment key={i}>
                          {i ? (
                            <ChevronRight size={12} className="text-[#B0B6CC]" />
                          ) : null}
                          <span>{p}</span>
                        </React.Fragment>
                      ))}
                    </p>
                  ) : null}
                  <h2
                    className="text-[22px] font-bold text-[#0B1033] leading-tight mt-0.5"
                    style={POPPINS}
                  >
                    {doc.titulo}
                  </h2>
                  {doc.resumen ? (
                    <p className="mt-1 text-[14.5px] text-[#4B5565]">
                      {doc.resumen}
                    </p>
                  ) : null}
                  {doc.visible === 'asignados' ? (
                    <p className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] text-[#6B7393]">
                      <Lock size={12} /> Solo lo ven las personas asignadas
                    </p>
                  ) : null}
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <BotonPdfProceso doc={doc} />
                {admin ? (
                  <>
                    <button
                      onClick={() => setMoviendo({ tipo: 'doc', id: doc.id })}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#DDE3EF] text-[13px] font-semibold text-[#3B4262] hover:border-[#0b2da0]"
                    >
                      <FolderInput size={13} /> Mover a…
                    </button>
                    <button
                      onClick={() => setEditando(doc.id)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#DDE3EF] text-[13px] font-semibold text-[#3B4262] hover:border-[#0b2da0]"
                    >
                      <Pencil size={13} /> Editar
                    </button>
                    <button
                      aria-label="Borrar el proceso"
                      onClick={async () => {
                        if (
                          !(await confirmar(
                            `¿Borrar el proceso «${doc.titulo}»?`,
                            { boton: 'Sí, borrar' }
                          ))
                        )
                          return
                        try {
                          await borrarDoc(orgId, doc.id, token)
                          setManual((m) => m.filter((x) => x.id !== doc.id))
                          setElegida(
                            manual.find((x) => x.id !== doc.id)?.id ?? null
                          )
                        } catch (e: any) {
                          setError(e?.message || 'No se pudo borrar')
                        }
                      }}
                      className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-[#DDE3EF] text-[#B42318] hover:border-[#B42318]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                ) : null}
                </div>
              </div>
              {admin ? (
                <QuienLoLeyo doc={doc} />
              ) : doc.asignados?.length ? (
                <p className="mt-2 text-[12.5px] text-[#6B7393]">
                  Asignado a {doc.asignados.map((a) => a.nombre).join(', ')}
                </p>
              ) : null}
              {doc.mio ? (
                <ParaTi
                  doc={doc}
                  onLeido={async (v) => {
                    try {
                      poner(await marcarLeido(orgId, doc.id, v, token))
                    } catch (e: any) {
                      toast.error(e?.message || 'No se pudo guardar')
                    }
                  }}
                />
              ) : null}
              <div className="mt-5">
                <TextoManual texto={doc.texto} />
              </div>
              <p className="mt-6 pt-3 border-t border-[#EEF1F7] text-[12px] text-[#8A91AD]">
                {doc.actualizado_por
                  ? `Última vez cambiado por ${doc.actualizado_por}`
                  : ''}
                {doc.cambiado_at || doc.updated_at
                  ? ` · ${new Date(doc.cambiado_at || doc.updated_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}`
                  : ''}
              </p>
              {error ? (
                <p className="mt-2 text-[13px] text-red-700">{error}</p>
              ) : null}
            </>
          ) : (
            <p className="text-[14px] text-[#6B7393]">Elige un proceso.</p>
          )}
        </article>
      </div>
      {moviendo ? (
        <ElegirCarpeta
          titulo={
            moviendo.tipo === 'doc'
              ? `Mover «${manual.find((d) => d.id === moviendo.id)?.titulo || 'el proceso'}» a…`
              : `Mover la carpeta «${nombreDe(moviendo.ruta)}» a…`
          }
          carpetas={secciones}
          prohibida={moviendo.tipo === 'carpeta' ? moviendo.ruta : undefined}
          actual={
            moviendo.tipo === 'doc'
              ? manual.find((d) => d.id === moviendo.id)?.seccion || ''
              : padreDe(moviendo.ruta)
          }
          onCerrar={() => setMoviendo(null)}
          onElegir={(destino) => {
            const m = moviendo
            setMoviendo(null)
            if (m.tipo === 'doc') moverDoc(m.id, destino)
            else moverCarpeta(m.ruta, destino)
          }}
        />
      ) : null}
    </div>
  )
}
