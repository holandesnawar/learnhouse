'use client'
/**
 * Los procesos del equipo, los SOP (08/11/2026 el manual de los profes; desde
 * el 24/11/2026 de TODO el equipo, closers incluidos). Desde el 28/12/2026 en
 * CUADERNOS: la entrada son las tapas (`Cuadernos.tsx`), cada cuaderno es la
 * carpeta de primer nivel y dentro van sus páginas a la izquierda (la abierta,
 * con su índice) y el proceso a la derecha, con anterior y siguiente.
 * El administrador los escribe, los asigna a personas y ve quién los ha
 * leído; cada asignado marca «Lo he leído» y, si el proceso cambia, le vuelve
 * a tocar. Sale en el panel (Procesos) y en la sala de profesores.
 * Desde el 30/12/2026, el que tiene ficha se abre por ella (`FichaProceso.tsx`), con el
 * texto entero plegado debajo, y se busca como se pregunta.
 * Servidor: apps/api/src/services/equipo/procesos.py.
 */
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  ChevronLeft,
  Check,
  Search,
  Lock,
  Network,
  ListChecks,
  ChevronRight,
  Folder,
  FolderPlus,
  FolderInput,
  MoreHorizontal,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { buscarEnProcesos, type FichaProceso, type Respuesta } from '@/lib/nawar/fichaProceso'
import { Esqueleto } from '@components/Objects/Esqueleto'
import { confirmar, preguntarTexto } from '@/lib/nawar/confirmar'
import { bloquesDeTexto } from '@/lib/nawar/salaProfes'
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
import EnLateral from '@components/Objects/Menus/EnLateral'
import { useHuecoLateral } from '@/lib/nawar/lateral'
import { POPPINS } from './estilo'
import dynamic from 'next/dynamic'
import { esJson, minutosDe, paraElEditor, textoPlano, titulosDe } from '@/lib/nawar/textoProceso'
import { PLANTILLA_PROCESO } from '@/lib/nawar/plantillaProceso'
import MapaProcesos from './MapaProcesos'
import { subirImagenNovedad } from '@services/novedades/novedades'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import BotonPdfProceso from './BotonPdfProceso'
import { Linea } from './LineaTexto'
import { EditorFicha, FichaDeProceso, RespuestasBuscadas } from './FichaProceso'
import { AntesYDespues, diaDe, LineaProceso, paginasDe, PortadaCuaderno, tapaDe, TodosLosCuadernos } from './Cuadernos'
import {
  arbol,
  cuadernoDe,
  dentroDe,
  normal,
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
const CLASE_PROCESO = 'proceso-texto text-[16px] leading-[1.7] text-[#1F2440]'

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
    <div className="text-[16px] text-[#1F2440] leading-[1.65]">
      {bloquesDeTexto(texto).map((b, i) => {
        if (b.tipo === 'h2')
          return (
            <h3
              key={i}
              className="text-[20px] font-bold leading-tight text-[#0B1033] mt-9 mb-3 first:mt-0"
              style={POPPINS}
            >
              <Linea texto={b.texto} />
            </h3>
          )
        if (b.tipo === 'h3')
          return (
            <h4
              key={i}
              className="text-[16.5px] font-semibold text-[#0B1033] mt-6 mb-1.5"
            >
              <Linea texto={b.texto} />
            </h4>
          )
        if (b.tipo === 'ul')
          return (
            <ul key={i} className="space-y-1.5 mb-3">
              {b.items.map((t, j) => (
                <li key={j} className="flex gap-2.5">
                  <span className="mt-[10px] w-1.5 h-1.5 rounded-full bg-[#0b2da0] shrink-0" />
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
  otros,
  miembros,
  onCancelar,
  onGuardar,
}: {
  doc: Partial<DocManual>
  secciones: string[]
  /** Los títulos de los demás procesos: un paso puede llevar a uno. */
  otros: string[]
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
  const [ficha, setFicha] = useState<FichaProceso | null>(doc.ficha || null)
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
          <label className={etiqueta}>Cuaderno</label>
          <input
            className={campo}
            list="areas-procesos"
            value={seccion}
            onChange={(e) => setSeccion(e.target.value)}
            placeholder="Alumnos / Consultas"
          />
          <p className="mt-1 text-[11.5px] text-[#6B7393]">
            El cuaderno y, con «/», su carpeta: «Alumnos / Consultas».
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
      <EditorFicha ficha={ficha} texto={texto} otros={otros} onCambio={setFicha} />
      <div>
        <div className="flex items-end justify-between gap-3 mb-1">
          <label className={etiqueta + ' !mb-0'}>El proceso entero</label>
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
          {visible === 'asignados' && !asignados.length ? (
            <p className="mt-2 text-[13px] text-[#3B4262]">Sin nadie asignado queda en borrador: solo lo ve la dirección.</p>
          ) : null}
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
            setGuardando(true)
            setError('')
            try {
              await onGuardar({
                titulo,
                seccion: limpiarCarpeta(seccion),
                resumen,
                texto,
                ficha: ficha || undefined,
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
        {doc.visible === 'asignados'
          ? 'Sin asignar. Para que le salga al equipo: Editar → «Asignado a».'
          : 'Sin asignar: lo ve el equipo, pero no le sale a nadie como tarea.'}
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
      aria-current={activo ? 'page' : undefined}
      draggable={!!acciones}
      onDragStart={(e) => {
        if (!acciones) return
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', `doc:${d.id}`)
        acciones.setArrastre({ tipo: 'doc', id: d.id })
      }}
      onDragEnd={() => acciones?.setArrastre(null)}
      style={{ paddingLeft: 10 + nivel * 16 }}
      className={`w-full text-left pr-2.5 py-2 rounded-lg text-[14.5px] leading-snug flex items-center gap-2.5 ${
        activo
          ? 'bg-[#EAF0FE] text-[#0b2da0] font-semibold'
          : 'text-[#1F2440] hover:text-[#0b2da0]'
      }`}
    >
      {/* El título entero, sin cortar y sin los apartados de dentro: «solo título
          y listo» (28/12/2026). */}
      <span className="flex-1 min-w-0">{d.titulo}</span>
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
function MenuCarpeta({ c, acciones, aLaVista }: { c: Carpeta<DocManual>; acciones: AccionesCarpeta; aLaVista?: boolean }) {
  const [abierto, setAbierto] = useState(false)
  const ref = React.useRef<HTMLDivElement>(null)
  const lista = React.useRef<HTMLDivElement>(null)
  const [sitio, setSitio] = useState<React.CSSProperties>({})
  // Cuelga del cuerpo de la página: dentro del lateral salía cortado.
  const abrir = () => {
    const r = ref.current?.getBoundingClientRect()
    if (r) {
      const left = Math.max(8, Math.min(r.left, window.innerWidth - 248))
      setSitio(r.bottom + 230 > window.innerHeight ? { left, bottom: window.innerHeight - r.top + 4 } : { left, top: r.bottom + 4 })
    }
    setAbierto((v) => !v)
  }
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => {
      const t = e.target as Node
      if (!ref.current?.contains(t) && !lista.current?.contains(t)) setAbierto(false)
    }
    const cerrar = () => setAbierto(false)
    document.addEventListener('mousedown', fuera)
    window.addEventListener('scroll', cerrar, true)
    window.addEventListener('resize', cerrar)
    return () => {
      document.removeEventListener('mousedown', fuera)
      window.removeEventListener('scroll', cerrar, true)
      window.removeEventListener('resize', cerrar)
    }
  }, [abierto])
  const opcion = 'w-full text-left px-3 py-2 text-[14px] text-[#1F2440] hover:text-[#0b2da0] flex items-center gap-2.5'
  const hacer = (f: () => void) => () => {
    setAbierto(false)
    f()
  }
  return (
    <div ref={ref} className="relative shrink-0">
      <button
        onClick={abrir}
        title={`Opciones de «${c.nombre}»`}
        aria-label={`Opciones de ${c.nombre}`}
        className={`w-8 h-8 inline-flex items-center justify-center rounded-md text-[#8A91AD] hover:text-[#0b2da0] ${abierto || aLaVista ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus:opacity-100 [@media(hover:none)]:opacity-100'}`}
      >
        <MoreHorizontal size={17} />
      </button>
      {abierto ? (
        <EnElCuerpo>
        <div ref={lista} style={sitio} className="fixed w-60 rounded-xl border border-[#E4E8F2] bg-white py-1.5 shadow-lg">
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
            <FolderInput size={15} className="text-[#8A91AD]" /> {c.nivel ? 'Mover a otro sitio' : 'Meterlo en otro cuaderno'}
          </button>
          <div className="my-1 border-t border-[#EEF1F7]" />
          <button
            className={`${opcion} !text-[#B42318]`}
            onClick={hacer(() => acciones.borrar(c))}
          >
            <Trash2 size={15} /> {c.nivel ? 'Borrar la carpeta' : 'Borrar el cuaderno'}
          </button>
        </div>
        </EnElCuerpo>
      ) : null}
    </div>
  )
}

/** Las carpetas, que se abren como en Drive (16/12/2026). */
function ArbolCarpetas({
  carpetas,
  cerradas,
  onAlternar,
  elegida,
  onElegir,
  acciones,
}: {
  carpetas: Carpeta<DocManual>[]
  cerradas: Set<string>
  onAlternar: (ruta: string) => void
  elegida: number | null
  onElegir: (id: number) => void
  acciones?: AccionesCarpeta
}) {
  const [sobre, setSobre] = useState<string | null>(null)
  // Dentro de un cuaderno, sus carpetas empiezan pegadas a la izquierda.
  const sangria = (n: number) => Math.max(0, n - 1) * 16
  return (
    <>
      {carpetas.map((c) => {
        const abierta = !cerradas.has(c.ruta)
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
              style={{ paddingLeft: sangria(c.nivel) }}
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
                className={`flex-1 min-w-0 flex items-center gap-2 py-2 pr-1 text-left ${c.nivel <= 1 ? 'text-[15px] font-semibold text-[#0B1033]' : 'text-[14.5px] font-medium text-[#1F2440]'} hover:text-[#0b2da0]`}
              >
                <ChevronRight
                  size={16}
                  className={`shrink-0 text-[#8A91AD] transition-transform ${abierta ? 'rotate-90' : ''}`}
                />
                <span className="flex-1 min-w-0 leading-snug">{c.nombre}</span>
                {porLeer ? (
                  <span
                    className="shrink-0 w-2 h-2 rounded-full bg-[#0b2da0]"
                    title={`${porLeer} por leer`}
                  />
                ) : null}
              </button>
              {acciones && !otros ? <MenuCarpeta c={c} acciones={acciones} /> : null}
            </div>
            {abierta ? (
              <div>
                {c.docs.map((d) => (
                  <FilaProceso
                    key={d.id}
                    d={d}
                    activo={d.id === elegida}
                    nivel={c.nivel}
                    onElegir={onElegir}
                    acciones={acciones}
                  />
                ))}
                <ArbolCarpetas
                  carpetas={c.carpetas}
                  cerradas={cerradas}
                  onAlternar={onAlternar}
                  elegida={elegida}
                  onElegir={onElegir}
                  acciones={acciones}
                />
                {!c.docs.length && !c.carpetas.length ? (
                  <p
                    className="py-1.5 text-[13.5px] text-[#8A91AD]"
                    style={{ paddingLeft: 12 + c.nivel * 16 }}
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
            <Folder size={17} className="text-[#8A91AD]" /> {prohibida ? 'Que sea un cuaderno' : 'Fuera de los cuadernos'}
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

/** Dónde estás dentro de Procesos. Sin nada, la entrada con los cuadernos. */
type Sitio = { cuaderno: string | null; pagina: number | null }
function leerSitio(): Sitio {
  if (typeof window === 'undefined') return { cuaderno: null, pagina: null }
  const q = new URLSearchParams(window.location.search)
  return { cuaderno: q.get('cuaderno'), pagina: Number(q.get('pagina') || q.get('doc') || q.get('p')) || null }
}
function escribirSitio(x: Sitio) {
  const u = new URL(window.location.href)
  for (const k of ['cuaderno', 'pagina', 'doc', 'p']) u.searchParams.delete(k)
  if (x.pagina) u.searchParams.set('pagina', String(x.pagina))
  else if (x.cuaderno) u.searchParams.set('cuaderno', x.cuaderno)
  if (u.href !== window.location.href) window.history.pushState(null, '', u)
}

/** Baja hasta un título del texto (lo pinta el editor, sin anclas). Dice si estaba. */
function irAlTitulo(hoja: HTMLElement | null, titulo: string): boolean {
  const limpio = (t: string) => t.replace(/\s+/g, ' ').trim()
  const h = Array.from(hoja?.querySelectorAll<HTMLElement>('[data-texto] :is(h2, h3, h4)') || []).find((x) => limpio(x.textContent || '') === limpio(titulo))
  if (!h) return false
  // Las fotos de encima llegan después y lo empujan: se mantiene en su sitio hasta que
  // la persona mueve la página (o 4 segundos).
  h.style.scrollMarginTop = '120px'
  const colocar = () => h.isConnected && Math.abs(h.getBoundingClientRect().top - 120) > 2 && h.scrollIntoView({ block: 'start' })
  colocar()
  const reloj = setInterval(colocar, 80)
  const gestos = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const
  const soltar = () => {
    clearInterval(reloj)
    gestos.forEach((g) => window.removeEventListener(g, soltar))
  }
  gestos.forEach((g) => window.addEventListener(g, soltar, { passive: true }))
  setTimeout(soltar, 4000)
  return true
}

const BOTON = 'inline-flex h-10 items-center gap-2 rounded-lg border border-[#DDE3EF] bg-white px-4 text-[14px] font-semibold text-[#0B1033] transition-colors hover:border-[#0b2da0] hover:text-[#0b2da0]'

const Esqueletos = () => (
  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
    {[1, 2, 3].map((i) => (
      <Esqueleto key={i} alto={196} redondo={16} />
    ))}
  </div>
)

export default function ManualEquipo({
  orgId,
  token,
  manual,
  setManual,
  admin,
  abrir,
  miembros = [],
  cargando = false,
}: {
  orgId: number
  token: string
  manual: DocManual[]
  setManual: React.Dispatch<React.SetStateAction<DocManual[]>>
  admin: boolean
  abrir?: number | null
  /** Todo el equipo, para asignar (solo lo usa el administrador). */
  miembros?: Miembro[]
  cargando?: boolean
}) {
  const [editando, setEditando] = useState<'nueva' | number | null>(null)
  // Dónde estás: la entrada, un cuaderno o una página suya. Va en la dirección,
  // así el botón de atrás vuelve al cuaderno y un enlace abre lo mismo.
  const [sitio, setSitio] = useState<Sitio>(() => (abrir ? { cuaderno: null, pagina: abrir } : leerSitio()))
  const sitioRef = useRef(sitio)
  sitioRef.current = sitio
  const elegida = sitio.pagina
  const doc = manual.find((d) => d.id === elegida) || null
  const cuaderno = doc ? cuadernoDe(doc.seccion) : sitio.cuaderno
  const arriba = useRef<HTMLDivElement>(null)
  const hoja = useRef<HTMLElement>(null)
  // El texto entero, plegado bajo la ficha; `duda`, la que se abre desde el buscador.
  const [entero, setEntero] = useState(false)
  const [duda, setDuda] = useState('')
  useEffect(() => setEntero(false), [elegida])
  const ir = (cuaderno: string | null, pagina: number | null = null, conDuda = '') => {
    setEditando(null)
    setBuscar('')
    setDuda(conDuda)
    setSitio({ cuaderno, pagina })
    escribirSitio({ cuaderno, pagina })
  }
  // Se empieza por arriba, no por donde iba lo anterior.
  useEffect(() => {
    const e = arriba.current
    if (e && e.getBoundingClientRect().top < 0) e.scrollIntoView({ block: 'start' })
  }, [sitio, editando])
  const [buscar, setBuscar] = useState('')
  const [error, setError] = useState('')
  // Lista o mapa mental del manual (05/12/2026). Se recuerda en el navegador.
  const [vista, setVista] = useState<'lista' | 'mapa'>(() =>
    abrir || leerSitio().cuaderno || leerSitio().pagina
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
  useEffect(() => {
    if (abrir) setSitio({ cuaderno: null, pagina: abrir })
  }, [abrir])
  useEffect(() => {
    const atras = () => {
      setSitio(leerSitio())
      setEditando(null)
    }
    window.addEventListener('popstate', atras)
    // Un enlace de la barra o de la campana, sin volver a montar la página
    // (lib/nawar/navegar.ts). La sala también avisa al cambiar de pestaña.
    const alCambiar = () => {
      const x = leerSitio()
      if (x.pagina !== sitioRef.current.pagina || (!x.pagina && x.cuaderno !== sitioRef.current.cuaderno)) atras()
    }
    window.addEventListener('nawar-vista', alCambiar)
    // Al llegar de otra página, en el primer pintado la dirección era la de antes.
    alCambiar()
    return () => {
      window.removeEventListener('popstate', atras)
      window.removeEventListener('nawar-vista', alCambiar)
    }
  }, [])
  const secciones = useMemo(
    () => todasLasCarpetas([...vacias, ...manual.map((d) => d.seccion)]),
    [manual, vacias]
  )
  // Dentro de un cuaderno todo se ve abierto; lo que se pliega se recuerda en
  // el navegador, y la carpeta de la página abierta se vuelve a abrir.
  const [cerradas, setCerradas] = useState<Set<string>>(() => {
    try {
      return new Set(JSON.parse(leerGuardado('nawar.procesos.cerradas', '[]')) as string[])
    } catch {
      return new Set()
    }
  })
  const guardarCerradas = (n: Set<string>) => {
    setCerradas(n)
    guardar('nawar.procesos.cerradas', JSON.stringify(Array.from(n)))
  }
  const alternar = (ruta: string) => {
    const n = new Set(cerradas)
    if (!n.delete(ruta)) n.add(ruta)
    guardarCerradas(n)
  }
  const abrirRutas = (rutas: string[]) => {
    if (rutas.some((r) => cerradas.has(r))) guardarCerradas(new Set([...cerradas].filter((r) => !rutas.includes(r))))
  }
  useEffect(() => {
    if (doc) abrirRutas(rutasHasta(doc.seccion))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc?.id, doc?.seccion])
  const todos = useMemo(() => arbol(manual, vacias), [manual, vacias])
  const { respuestas, docs: encontrados } = useMemo(() => buscarEnProcesos(buscar.trim(), manual), [manual, buscar])
  const actual = cuaderno === null ? undefined : todos.find((c) => normal(c.nombre) === normal(cuaderno))
  const tapa = tapaDe(cuaderno || '')
  const hueco = useHuecoLateral()
  const paginas = useMemo(() => (actual ? paginasDe(actual) : []), [actual])
  const donde = paginas.findIndex((d) => d.id === elegida)
  const elegir = (id: number, conDuda = '') => ir(cuadernoDe(manual.find((d) => d.id === id)?.seccion), id, conDuda)
  const abrirRespuesta = (r: Respuesta) => {
    elegir(r.doc.id, r.pregunta)
    if (r.ver) verEntero(r.ver)
  }
  /** Despliega el texto y baja a ese apartado (el editor tarda un momento en pintarlo). */
  const verEntero = (apartado = '') => {
    setTimeout(() => setEntero(true))
    const hasta = Date.now() + 4000
    const mirar = () => {
      if (!irAlTitulo(hoja.current, apartado) && Date.now() < hasta) setTimeout(mirar, 60)
    }
    if (apartado) setTimeout(mirar, 60)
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
      padre ? `Nueva carpeta dentro de «${nombreDe(padre)}»` : 'Nuevo cuaderno',
      padre ? { boton: 'Crear la carpeta' } : { boton: 'Crear el cuaderno', ayuda: 'Por ejemplo: Alumnos, Ventas, Clases…' }
    )
    if (!nombre?.trim()) return
    const ruta = unirRuta([...rutaDe(padre), nombre.trim()])
    try {
      alDia(await crearCarpetaProceso(orgId, ruta, token))
      abrirRutas(rutasHasta(ruta))
      toast.success(padre ? 'Carpeta creada' : 'Cuaderno creado')
      if (!padre) ir(nombreDe(ruta))
    } catch (e) {
      fallo(e)
    }
  }
  const moverCarpeta = async (ruta: string, destino: string) => {
    const nueva = unirRuta([...rutaDe(destino), nombreDe(ruta)])
    if (normalRuta(nueva) === normalRuta(ruta)) return
    try {
      alDia(await renombrarCarpetaProceso(orgId, ruta, nueva, token))
      abrirRutas(rutasHasta(nueva))
      toast.success('Movido')
      if (!doc && !padreDe(ruta)) ir(rutaDe(nueva)[0])
    } catch (e) {
      fallo(e)
    }
  }
  const moverDoc = async (id: number, destino: string) => {
    const d = manual.find((x) => x.id === id)
    if (!d || normalRuta(d.seccion) === normalRuta(destino)) return
    try {
      poner(await cambiarDoc(orgId, id, { seccion: destino }, token))
      if (destino) abrirRutas(rutasHasta(destino))
      toast.success(destino ? `Movido a «${nombreDe(destino)}»` : 'Movido fuera de las carpetas')
    } catch (e) {
      fallo(e)
    }
  }
  const acciones: AccionesCarpeta = {
    nuevoEn: (ruta) => {
      setNuevoDe({ titulo: '', seccion: ruta })
      setEditando('nueva')
    },
    nuevaSubcarpeta: (ruta) => nuevaCarpeta(ruta),
    renombrar: async (c) => {
      const nombre = await preguntarTexto(c.nivel ? 'Cambiar el nombre de la carpeta' : 'Cambiar el nombre del cuaderno', {
        inicial: c.nombre,
        boton: 'Guardar',
      })
      if (!nombre?.trim() || nombre.trim() === c.nombre) return
      const nueva = unirRuta([...rutaDe(padreDe(c.ruta)), nombre.trim()])
      try {
        alDia(await renombrarCarpetaProceso(orgId, c.ruta, nueva, token))
        abrirRutas(rutasHasta(nueva))
        if (!doc && !c.nivel) ir(nombreDe(nueva))
      } catch (e) {
        fallo(e)
      }
    },
    mover: (ruta) => setMoviendo({ tipo: 'carpeta', ruta }),
    borrar: async (c) => {
      if (c.total > 0) {
        toast.error(
          'Tiene procesos dentro. Muévelos a otro sitio o bórralos antes.'
        )
        return
      }
      if (
        !(await confirmar(`¿Borrar «${c.nombre}»?`, {
          boton: 'Sí, borrar',
        }))
      )
        return
      try {
        alDia(await borrarCarpetaProceso(orgId, c.ruta, token))
        if (!c.nivel) ir(null)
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

  const nuevo = (seccion: string, titulo = '') => {
    setNuevoDe({ titulo, seccion })
    setEditando('nueva')
  }
  const buscador = (
    <div className="relative">
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5B6382]" />
      <input
        value={buscar}
        onChange={(e) => setBuscar(e.target.value)}
        placeholder={cuaderno === null ? '¿Qué necesitas saber? Por ejemplo: no paga' : 'Buscar o preguntar'}
        aria-label="Buscar en los procesos"
        className="h-10 w-full rounded-lg border border-[#DDE3EF] bg-white pl-9 pr-3 text-[14.5px] text-[#0B1033] outline-none placeholder:text-[#5B6382] focus:border-[#0b2da0]"
      />
    </div>
  )
  const barra = (
    <div className="mb-7 flex flex-wrap items-center gap-2.5">
      {vista === 'lista' ? <div className="w-full sm:w-[380px]">{buscador}</div> : null}
      <button onClick={() => cambiarVista(vista === 'mapa' ? 'lista' : 'mapa')} className={BOTON}>
        {vista === 'mapa' ? <ChevronLeft size={16} /> : <Network size={16} />} {vista === 'mapa' ? 'Cuadernos' : 'Ver el mapa'}
      </button>
      {vista === 'mapa' && admin ? (
        <label className="inline-flex cursor-pointer select-none items-center gap-2 text-[14px] text-[#1F2440]">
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
      {vista === 'lista' && admin ? (
        <span className="flex flex-wrap gap-2.5 sm:ml-auto">
          <button onClick={() => nuevaCarpeta('')} className={BOTON}>
            <FolderPlus size={16} /> Nuevo cuaderno
          </button>
          <button onClick={() => nuevo('')} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0b2da0] px-4 text-[14px] font-semibold text-white">
            <Plus size={16} /> Nuevo proceso
          </button>
        </span>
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
              cambiarVista('lista')
              elegir(id)
            }}
            onCrear={
              admin
                ? (titulo, seccion) => {
                    nuevo(seccion, titulo)
                    cambiarVista('lista')
                  }
                : undefined
            }
          />
        </div>
      </div>
    )
  }

  if (cargando && !manual.length) return <Esqueletos />
  if (!manual.length && !vacias.length && editando !== 'nueva') {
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

  const indice =
    doc && titulosDe(doc.texto).length > 1 ? (
      <ul className="mb-2 ml-3">
        {titulosDe(doc.texto).map((t, i) => (
          <li key={i}>
            <button onClick={() => irAlTitulo(hoja.current, t)} className="w-full py-1 pl-4 pr-2 text-left text-[13.5px] leading-snug text-[#3B4262] transition-colors hover:text-[#0b2da0]">
              {t}
            </button>
          </li>
        ))}
      </ul>
    ) : null
  // Quién lo escribió, los botones y quién lo ha leído. Con ficha van al final: arriba, los pasos.
  const pieDoc = doc ? (
    <>
              <p className="mt-2.5 text-[13.5px] text-[#3B4262]">
                {[doc.ficha ? '' : `${minutosDe(doc.texto)} min de lectura`, diaDe(doc) ? `Cambiado el ${diaDe(doc)}${doc.actualizado_por ? ` por ${doc.actualizado_por}` : ''}` : ''].filter(Boolean).join(' · ')}
              </p>
              {doc.visible === 'asignados' ? (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13.5px] text-[#3B4262]">
                  <Lock size={13} /> {doc.asignados?.length ? 'Solo lo ven las personas asignadas' : 'Borrador: solo lo ve la dirección'}
                </p>
              ) : null}
              <div className="mt-4">
                <div className="flex flex-wrap gap-1.5">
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
                          ir(cuaderno)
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
    </>
  ) : null
  const menuDe = admin ? (c: Carpeta<DocManual>) => (esOtros(c) ? null : <MenuCarpeta c={c} acciones={acciones} aLaVista />) : undefined

  // El índice del cuaderno: a la izquierda de la página o, en el Panel nuevo, en
  // su lateral (28/12/2026, lib/nawar/lateral.ts).
  const indiceCuaderno = (
    <>
      {hueco ? null : (
        <button onClick={() => ir(null)} className="mb-4 inline-flex items-center gap-1 text-[14px] font-semibold text-[#0b2da0]">
          <ChevronLeft size={16} /> Cuadernos
        </button>
      )}
      {buscador}
      {buscar.trim() ? (
        <div className="mt-3">
          {respuestas.slice(0, 5).map((r) => (
            <button key={`${r.doc.id}-${r.pregunta}`} onClick={() => abrirRespuesta(r)} className="block w-full px-2.5 py-2 text-left text-[14.5px] leading-snug text-[#1F2440] transition-colors hover:text-[#0b2da0]">
              <span className="font-semibold">{r.pregunta}</span>
              <span className="block text-[13px] text-[#3B4262]">{r.doc.titulo.split(':')[0]}</span>
            </button>
          ))}
          {respuestas.length && encontrados.length ? <p className="mt-2 border-t border-[#EEF1F7] px-2.5 pt-3 text-[13px] text-[#3B4262]">Procesos</p> : null}
          {encontrados.map((d) => (
            <FilaProceso key={d.id} d={d} activo={d.id === elegida} nivel={0} onElegir={elegir} />
          ))}
          {encontrados.length || respuestas.length ? null : <p className="px-2.5 py-2 text-[14px] text-[#3B4262]">Ningún proceso con «{buscar.trim()}».</p>}
        </div>
      ) : (
        <>
          <button onClick={() => ir(cuaderno)} aria-current={doc ? undefined : 'page'} className="mb-1.5 mt-5 flex w-full items-center gap-2.5 text-left text-[17px] font-bold leading-tight text-[#0B1033]" style={POPPINS}>
            <tapa.Icono size={22} weight="duotone" color={tapa.color} className="shrink-0" /> {cuaderno}
          </button>
          {actual ? (
            <>
              {actual.docs.map((d) => (
                <FilaProceso key={d.id} d={d} activo={d.id === elegida} nivel={0} onElegir={elegir} acciones={admin ? acciones : undefined} />
              ))}
              <ArbolCarpetas carpetas={actual.carpetas} cerradas={cerradas} onAlternar={alternar} elegida={elegida} onElegir={elegir} acciones={admin ? acciones : undefined} />
              {admin ? (
                <button onClick={() => nuevo(esOtros(actual) ? '' : actual.ruta)} className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-2 text-[14px] font-semibold text-[#0b2da0]">
                  <Plus size={15} /> Nuevo proceso
                </button>
              ) : null}
            </>
          ) : null}
        </>
      )}
    </>
  )

  return (
    <div ref={arriba} className="scroll-mt-28">
      {editando !== null ? (
        <article className="mx-auto max-w-[920px]">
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
              otros={manual.filter((d) => d.id !== editando).map((d) => d.titulo)}
              miembros={miembros}
              onCancelar={() => setEditando(null)}
              onGuardar={async (d) => {
                if (editando === 'nueva') {
                  const creado = await crearDoc(orgId, d, token)
                  setManual((m) => [...m, creado])
                  ir(cuadernoDe(creado.seccion), creado.id)
                } else {
                  poner(await cambiarDoc(orgId, editando, d, token))
                }
                setEditando(null)
                toast.success('Proceso guardado')
              }}
            />
        </article>
      ) : cuaderno === null ? (
        <>
          {barra}
          {buscar.trim() ? (
            respuestas.length || encontrados.length ? (
              <>
              <RespuestasBuscadas respuestas={respuestas} onAbrir={abrirRespuesta} />
              {encontrados.length ? <p className="text-[15px] font-semibold text-[#0B1033]">{encontrados.length === 1 ? 'Sale en este proceso' : 'Procesos donde sale'}</p> : null}
              <ul className="divide-y divide-[#EEF1F7] border-b border-[#EEF1F7]">
                {encontrados.map((d) => (
                  <LineaProceso key={d.id} d={d} donde={rutaDe(d.seccion).join(' › ') || 'Otros'} onAbrir={() => elegir(d.id)} />
                ))}
              </ul>
              </>
            ) : (
              <p className="text-[15px] text-[#1F2440]">Ningún proceso con «{buscar.trim()}».</p>
            )
          ) : (
            <TodosLosCuadernos cuadernos={todos} procesos={manual} admin={admin} onCuaderno={(c) => ir(c.nombre)} onProceso={elegir} />
          )}
        </>
      ) : (
        <div className={`grid items-start gap-x-12 ${hueco ? '' : 'lg:grid-cols-[270px_minmax(0,1fr)]'}`}>
          <EnLateral
            titulo="Procesos"
            atras={{ label: 'Cuadernos', volver: () => ir(null) }}
            fuera={<aside className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto lg:pr-1">{indiceCuaderno}</aside>}
          >
            <div className="px-3 pb-6 pt-1">{indiceCuaderno}</div>
          </EnLateral>

          {doc ? (
            <article ref={hoja} className="min-w-0 max-w-[780px]">
              <button onClick={() => ir(cuaderno)} className="mb-4 inline-flex items-center gap-1 text-[14px] font-semibold text-[#0b2da0] lg:hidden">
                <ChevronLeft size={16} /> {cuaderno}
              </button>
              <p className="hidden flex-wrap items-center gap-1 text-[13.5px] font-semibold lg:flex" style={{ color: tapa.color }}>
                <button onClick={() => ir(null)} className="hover:underline">
                  Cuadernos
                </button>
                {(rutaDe(doc.seccion).length ? rutaDe(doc.seccion) : ['Otros']).map((p, i) => (
                  <React.Fragment key={i}>
                    <ChevronRight size={13} />
                    <button onClick={() => ir(cuaderno)} className="hover:underline">
                      {p}
                    </button>
                  </React.Fragment>
                ))}
              </p>
              <h1 className="mt-1 text-[26px] font-bold leading-[1.18] text-[#0B1033] sm:text-[32px]" style={POPPINS}>
                {/* En la ficha, el nombre corto: lo que sigue a los dos puntos ya lo dice el resumen. */}
                {doc.ficha ? doc.titulo.split(':')[0] : doc.titulo}
              </h1>
              {doc.resumen ? <p className="mt-2 text-[17px] leading-snug text-[#1F2440]">{doc.resumen}</p> : null}
              {doc.ficha ? null : pieDoc}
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
              {doc.ficha ? (
                <div className="mt-6">
                  <FichaDeProceso doc={doc} docs={manual} duda={duda} onVer={verEntero} onProceso={(id) => elegir(id)} />
                  <button onClick={() => setEntero((v) => !v)} aria-expanded={entero} className="mt-9 flex w-full items-center gap-3 border-y border-[#E1E6F1] py-4 text-left">
                    <span className="flex-1 text-[16.5px] font-semibold text-[#0B1033]">El proceso entero</span>
                    <span className="text-[14px] text-[#3B4262]">{minutosDe(doc.texto)} min de lectura</span>
                    <ChevronRight size={18} className={`shrink-0 text-[#0b2da0] transition-transform ${entero ? 'rotate-90' : ''}`} />
                  </button>
                </div>
              ) : null}
              {indice && (!doc.ficha || entero) ? (
                <details className="mt-5 rounded-xl border border-[#E4E8F2] px-4 py-3 lg:hidden">
                  <summary className="cursor-pointer text-[14.5px] font-semibold text-[#0B1033]">En esta página</summary>
                  <div className="-ml-4 mt-2">{indice}</div>
                </details>
              ) : null}
              {!doc.ficha || entero ? (
                <div data-texto="" className={doc.ficha ? 'mt-7' : 'mt-7 border-t border-[#EEF1F7] pt-7'}>
                  <TextoManual texto={doc.texto} />
                </div>
              ) : null}
              {doc.ficha ? <div className="mt-8">{pieDoc}</div> : null}
              <AntesYDespues antes={paginas[donde - 1]} despues={donde < 0 ? undefined : paginas[donde + 1]} onProceso={elegir} />
              {error ? <p className="mt-2 text-[13px] text-red-700">{error}</p> : null}
            </article>
          ) : actual ? (
            <PortadaCuaderno c={actual} tapa={tapa} admin={admin} menu={menuDe} onVolver={() => ir(null)} onProceso={elegir} onNuevo={admin && !esOtros(actual) ? () => nuevo(actual.ruta) : undefined} />
          ) : cargando ? (
            <Esqueletos />
          ) : (
            <div>
              <p className="text-[15.5px] text-[#1F2440]">Este cuaderno ya no está.</p>
              <button onClick={() => ir(null)} className={`${BOTON} mt-4`}>
                Ver todos los cuadernos
              </button>
            </div>
          )}
        </div>
      )}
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
