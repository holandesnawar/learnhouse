'use client'

/**
 * Las semanas de una clase en directo, en la página del curso (28/10/2026).
 *
 * Debajo de la franja (fecha y «Entrar a la clase»): «Esta semana · De
 * kleding» con lo que tiene esa semana (presentación, grabación, ejercicios y
 * la tarea) y si el alumno ya lo ha hecho; antes, la «Próxima clase» si su
 * presentación ya está; y abajo las semanas anteriores, plegadas. Cada semana
 * es un capítulo del curso marcado como semana (apps/api/src/services/tareas).
 * El administrador ve además «Nueva semana», «Editar» y el seguimiento.
 *
 * Desde el 06/11/2026 ya no hay «Sesiones grabadas» por meses debajo (usuario:
 * "debe ser estilo próxima semana y esta semana"): las grabaciones de antes
 * van en su semana y, la que no tiene, sale en «Clases anteriores» como una
 * clase más, con su día y su profe (lo coloca el servidor, `colocar_sueltas`).
 */

import React, { useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  FileText,
  Layers,
  Megaphone,
  Mic,
  PenLine,
  Pencil,
  PlayCircle,
  Plus,
  Users,
  Video,
} from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { pasosDeSemana, FilaPaso } from '@components/Pages/Clases/pasosSemana'
import { Vienes } from '@components/Pages/Clases/Vienes'
import { getUriWithOrg } from '@services/config/config'
import toast from 'react-hot-toast'
import {
  diaCorto,
  editarSemana,
  getSemanas,
  type ClaseArchivo,
  type ClaseSemana,
  type Semana,
  type SemanasClase as DatosSemanas,
} from '@services/tareas/tareas'
import { CasillasCampana, EditarSemana, NuevaSemana } from './SemanaModales'
import { AvisarClase } from './AvisarClase'
import { tipoDeClase } from '@/lib/nawar/visitaGuiada'
import { textosDeClase } from '@/lib/nawar/palabraClase'
import { claveDe, deLaMismaSemana, pendienteDeLaSemana, Reproductor, useMiraTambien, type Grabacion } from './MiraTambien'
import { duracionCorta } from '@/lib/nawar/recorte'
import { tituloDeClase } from '@/lib/nawar/salaProfes'
import GrabacionDeSala from '@components/Pages/Grabaciones/GrabacionDeSala'
import FilaGrabacionAlumno from '@components/Pages/Grabaciones/FilaGrabacionAlumno'
import { claveDeSemana, rutaDeClase, rutaGrabacion } from '@/lib/nawar/verGrabacion'
import { Cargando, Esqueleto } from '@components/Objects/Esqueleto'
import PresentacionesSemana from '@components/Pages/Presentaciones/PresentacionesSemana'

export const claveSemanas = (courseUuid: string) => ['tareas', 'semanas', String(courseUuid || '').replace(/^course_/, '')]

/** Las semanas de la clase (también las usa la página para no repetir esos capítulos en «Sesiones grabadas»). */
export function useSemanasClase(courseUuid: string, activo = true) {
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  return useQuery<DatosSemanas>({
    queryKey: claveSemanas(courseUuid),
    queryFn: () => getSemanas(courseUuid, token),
    enabled: !!courseUuid && !!token && activo,
    staleTime: 30_000,
    retry: 1,
  })
}

const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }

/** «clase» o «sesión» (Spreek Club, 18/11/2026) en todo lo de esta página. */
const Palabra = React.createContext<(t: string) => string>((t) => t)
const usePalabra = () => React.useContext(Palabra)

function Icono({ tipo }: { tipo: string }) {
  const props = { size: 22, strokeWidth: 1.6, className: 'text-[#0b2da0]' }
  return (
    <div className="w-7 flex items-center justify-center shrink-0">
      {tipo === 'presentacion' ? (
        <FileText {...props} />
      ) : tipo === 'grabacion' ? (
        <Video {...props} />
      ) : tipo === 'ejercicios' ? (
        <PenLine {...props} />
      ) : tipo === 'tarea' ? (
        <Mic {...props} />
      ) : (
        <Layers {...props} />
      )}
    </div>
  )
}

function Fila({
  tipo,
  titulo,
  detalle,
  estado,
  href,
}: {
  tipo: string
  titulo: string
  detalle?: string
  estado?: React.ReactNode
  href?: string
}) {
  const dentro = (
    <div className="flex items-center gap-3 px-4 py-3">
      <Icono tipo={tipo} />
      <div className="min-w-0 flex-1">
        <p className="text-[14.5px] font-semibold text-gray-900 truncate">{titulo}</p>
        {detalle ? <p className="text-[12.5px] text-[#6B7280] leading-snug">{detalle}</p> : null}
      </div>
      {estado ? <div className="shrink-0 text-[12.5px] font-bold">{estado}</div> : null}
      {href ? <ChevronRight size={15} className="shrink-0 text-[#B9C6DC]" /> : null}
    </div>
  )
  return href ? (
    <Link href={href} prefetch={false} className="block hover:bg-[#F8FAFF] transition-colors">
      {dentro}
    </Link>
  ) : (
    dentro
  )
}

const Hecho = ({ texto = 'Hecho' }: { texto?: string }) => (
  <span className="inline-flex items-center gap-1 text-[#15803D]">
    <Check size={14} strokeWidth={3} /> {texto}
  </span>
)

/** La presentación de la clase (la que guardó el profe desde la pizarra): en su propia página. */
function FilaVersionClase({ href, detalle }: { href: string; detalle: string }) {
  const t = usePalabra()
  return (
    <Link href={href} prefetch={false} className="block w-full text-left transition-colors hover:bg-[#F8FAFF]">
      <div className="flex items-center gap-3 px-4 py-3">
        <Icono tipo="presentacion" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14.5px] font-semibold text-gray-900">{t('Presentación de la clase')}</p>
          <p className="text-[12.5px] leading-snug text-[#6B7280]">{detalle}</p>
        </div>
        <div className="shrink-0 text-[12.5px] font-bold text-[#0b2da0]">Ábrela</div>
        <ChevronRight size={15} className="shrink-0 text-[#B9C6DC]" />
      </div>
    </Link>
  )
}

/** Lo que se abre el día de la clase, dicho en una línea: «Ejercicios y tarea». */
function queSeAbre(semana: Semana): string {
  const hay = [(semana.ocultas || 0) > 0 ? 'ejercicios' : '', semana.tiene_tarea ? 'tarea' : ''].filter(Boolean)
  if (!hay.length) return ''
  const texto = hay.join(' y ')
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** Las filas de una semana: presentación, grabación, ejercicios, otras y la tarea.
 * Antes del día de la clase el alumno solo ve la presentación (el servidor ya
 * le quita lo demás) y una línea con lo que se abrirá ese día. */
function ContenidoSemana({
  semana,
  hoy,
  rutaClase,
  orgslug,
  admin,
  onCambio,
}: {
  semana: Semana
  hoy: string
  rutaClase: (c: ClaseSemana) => string
  orgslug: string
  admin: boolean
  /** Al equipo: algo cambió en las presentaciones de la semana. */
  onCambio?: () => void
}) {
  const clases = semana.clases || []
  const presentaciones = clases.filter((c) => c.tipo === 'presentacion')
  const grabaciones = clases.filter((c) => c.tipo === 'grabacion')
  const ejercicios = clases.filter((c) => c.tipo === 'ejercicios')
  const otras = clases.filter((c) => c.tipo === 'otra')
  const hechos = ejercicios.filter((c) => c.hecha).length
  const siguienteEjercicio = ejercicios.find((c) => !c.hecha) || ejercicios[0]
  const estadoTarea = semana.tarea?.estado || 'sin-tarea'
  const cerrada = semana.abierta === false
  const t = usePalabra()

  // Una sola presentación por grupo (18/11/2026): cuando el profe de esta
  // clase la guarda desde la pizarra, el alumno ve esa versión EN LUGAR de la
  // de antes. El equipo ve las dos.
  const notas = semana.notas_clase
  const filasAntes = presentaciones.map((c) => (
    <Fila
      key={c.activity_uuid}
      tipo="presentacion"
      titulo={c.nombre || 'Presentación'}
      detalle={t(admin && notas ? 'La de antes de la clase (los alumnos ya ven la de abajo)' : 'Para mirar antes de la clase')}
      estado={c.hecha ? <Hecho texto="Vista" /> : <span className="text-[#0b2da0]">Ábrela</span>}
      href={getUriWithOrg(orgslug, `/presentacion/${semana.id}`)}
    />
  ))
  const filaClase = notas ? (
    <FilaVersionClase
      key="version-clase"
      href={getUriWithOrg(orgslug, `/presentacion/${semana.id}`)}
      detalle={t(`${admin ? 'La que ven los alumnos de este grupo' : 'La de tu clase'}, con lo que se escribió en ella${notas.limpia ? ' (y también sin notas)' : ''}${notas.paginas ? ` · ${notas.paginas} páginas` : ''}`)}
    />
  ) : null
  // El equipo ve la MISMA lista que en la pizarra y en la ficha de la clase
  // (22/11/2026: «no hay correlación entre la semana y la pizarra»).
  const filasPresentacion = admin
    ? [<PresentacionesSemana key="presentaciones" semana={semana} hoy={hoy} ruta={(x) => getUriWithOrg(orgslug, x)} onCambio={() => onCambio?.()} palabra={t} />]
    : notas
      ? [filaClase]
      : filasAntes

  if (cerrada && !admin) {
    const seAbre = queSeAbre(semana)
    return (
      <div className="divide-y divide-[#EEF2F9]">
        {filasPresentacion.length ? (
          filasPresentacion
        ) : (
          <Fila tipo="presentacion" titulo="Presentación" detalle="Aún no está subida" />
        )}
        {seAbre ? (
          <Fila
            tipo={seAbre === 'Tarea' ? 'tarea' : 'ejercicios'}
            titulo={seAbre}
            detalle={t(`Se ${seAbre === 'Tarea' ? 'abre' : 'abren'} el día de la clase`)}
            estado={<span className="text-[#9CA3AF] font-semibold">Después</span>}
          />
        ) : null}
      </div>
    )
  }

  return (
    <div className="divide-y divide-[#EEF2F9]">
      {cerrada ? (
        <p className="px-4 py-2.5 text-[12.5px] text-[#5A6480] bg-[#F9FAFB]">
          Hasta el {diaCorto(semana.fecha)}, el día de la clase, los alumnos solo ven la presentación.
        </p>
      ) : null}
      {filasPresentacion}
      {grabaciones.length ? (
        grabaciones.map((c) => (
          <Fila
            key={c.activity_uuid}
            tipo="grabacion"
            titulo={c.suelta ? 'Grabación' : c.nombre || 'Grabación'}
            detalle={t(c.profe ? `La clase grabada · con ${c.profe}` : 'La clase grabada')}
            estado={c.hecha ? <Hecho texto="Vista" /> : null}
            href={rutaClase(c)}
          />
        ))
      ) : admin && semana.fecha && semana.fecha <= hoy ? (
        // La grabación que hizo la sala ese día (10/11/2026): el equipo la
        // recorta y la publica desde aquí, sin subir nada.
        <div className="px-4 py-3">
          <GrabacionDeSala semana={semana} courseUuid={semana.course_uuid} hoy={hoy} />
          <p className="mt-1 text-[12px] text-[#8A91AD]">
            {semana.grabacion_sala ? 'Los alumnos la ven en su semana.' : 'Publica lo que grabó la sala o pega el enlace de la grabación. Una semana, una grabación.'}
          </p>
        </div>
      ) : semana.grabacion_sala ? (
        <FilaGrabacionAlumno href={getUriWithOrg(orgslug, '') + rutaGrabacion(semana.course_uuid, claveDeSemana(semana.id))} grabacion={semana.grabacion_sala} />
      ) : (
        <Fila
          tipo="grabacion"
          titulo="Grabación"
          detalle={t(semana.fecha >= hoy ? 'Sale después de la clase' : 'Aún no está subida')}
          estado={<span className="text-[#9CA3AF] font-semibold">{semana.fecha >= hoy ? 'Después' : 'Pronto'}</span>}
        />
      )}
      {ejercicios.length ? (
        <Fila
          tipo="ejercicios"
          titulo="Ejercicios"
          detalle={ejercicios.map((c) => c.nombre).join(' · ')}
          estado={
            hechos >= ejercicios.length ? (
              <Hecho />
            ) : (
              <span className="text-[#0b2da0] tabular-nums">
                {hechos} de {ejercicios.length}
              </span>
            )
          }
          href={siguienteEjercicio ? rutaClase(siguienteEjercicio) : undefined}
        />
      ) : null}
      {otras.map((c) => (
        <Fila key={c.activity_uuid} tipo="otra" titulo={c.nombre} estado={c.hecha ? <Hecho /> : null} href={rutaClase(c)} />
      ))}
      {semana.tiene_tarea ? (
        <Fila
          tipo="tarea"
          titulo="Tarea"
          detalle={
            estadoTarea === 'corregida'
              ? 'Tu profe ya la ha corregido'
              : estadoTarea === 'antes-de-entrar'
                ? 'Era de antes de que entraras: puedes hacerla si quieres'
                : `Entrega hasta el ${diaCorto(semana.limite)}`
          }
          estado={
            estadoTarea === 'antes-de-entrar' ? null : estadoTarea === 'corregida' ? (
              <Hecho texto={semana.tarea?.vista ? 'Corregida' : 'Corregida · nueva'} />
            ) : estadoTarea === 'entregada' ? (
              <span className="text-[#0b2da0]">Entregada</span>
            ) : (
              <span className="text-[#8A6A2A]">{semana.limite < hoy ? 'Sin entregar' : 'Pendiente'}</span>
            )
          }
          href={getUriWithOrg(orgslug, `/tarea/${semana.id}`)}
        />
      ) : null}
      {!admin && !clases.length && !semana.tiene_tarea ? (
        <p className="px-4 py-4 text-[13px] text-[#9CA3AF]">Aún no hay nada en esta semana.</p>
      ) : null}
    </div>
  )
}

function CabeceraAdmin({
  semana,
  courseUuid,
  orgslug,
  onEditar,
  onCambio,
  esAdmin = false,
}: {
  semana: Semana
  courseUuid: string
  orgslug: string
  onEditar: () => void
  onCambio: () => void
  /** El panel (/dash) es solo de administradores: el profe va a /seguimiento (16/11/2026). */
  esAdmin?: boolean
}) {
  const [avisando, setAvisando] = useState(false)
  const limpio = courseUuid.replace(/^course_/, '')
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const [guardando, setGuardando] = useState(false)
  // Las casillas de la campana, a mano desde la propia semana (05/11/2026).
  async function avisar(datos: { avisar_presentacion?: boolean; avisar_grabacion?: boolean }) {
    setGuardando(true)
    try {
      await editarSemana(semana.id, datos, token)
      const marcada = datos.avisar_presentacion ?? datos.avisar_grabacion
      toast.success(marcada ? 'Les saldrá en la campana a los alumnos de esta clase' : 'Ya no les avisa en la campana')
      onCambio()
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo guardar')
    } finally {
      setGuardando(false)
    }
  }
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 bg-[#F9FAFB] border-t border-[#EEF2F9] text-[12.5px] font-semibold">
      <CasillasCampana
        compacto
        presentacion={semana.avisar_presentacion ?? true}
        grabacion={semana.avisar_grabacion ?? false}
        onPresentacion={(v) => avisar({ avisar_presentacion: v })}
        onGrabacion={(v) => avisar({ avisar_grabacion: v })}
        disabled={guardando}
      />
      <button onClick={() => setAvisando(true)} className="inline-flex items-center gap-1 text-[#0b2da0] hover:underline">
        <Megaphone size={12} /> Avisar a la clase
      </button>
      <button onClick={onEditar} className="inline-flex items-center gap-1 text-[#5A6480] hover:text-[#0b2da0]">
        <Pencil size={12} /> Editar semana
      </button>
      <Link
        href={getUriWithOrg(
          orgslug,
          esAdmin ? `/dash/estadisticas?tab=seguimiento&clase=${limpio}&semana=${semana.id}` : `/seguimiento?clase=${limpio}&semana=${semana.id}`
        )}
        prefetch={false}
        className="inline-flex items-center gap-1 text-[#5A6480] hover:text-[#0b2da0]"
      >
        <Users size={12} /> Seguimiento
      </Link>
      <span className="text-[#9CA3AF] font-medium">Solo lo ves tú</span>
      {avisando ? <AvisarClase semana={semana} onClose={() => setAvisando(false)} /> : null}
    </div>
  )
}

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const MESES_LARGOS = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']

/** El día, en texto: «2 nov». Sin ficha de calendario (10/11/2026: "menos
 * cosas que hagan verlo IA"). */
function ChipFecha({ fecha }: { fecha: string }) {
  const [, m, d] = (fecha || '').split('-').map(Number)
  return (
    <span className="w-[52px] shrink-0 text-[13.5px] font-medium text-[#6B7280] tabular-nums">
      {m && d ? `${d} ${MESES[m - 1].toLowerCase()}` : ''}
    </span>
  )
}

/** Lo de la derecha de cada línea: texto suelto, sin pastilla (08/11: «Vista
 * en una pastilla verde es lo que hace todo el mundo»). Hecho = marca verde
 * pequeña y texto gris; pendiente = gris; «Ver» = enlace azul. */
function Etiqueta({ tono, children }: { tono: 'hecho' | 'azul' | 'gris' | 'ambar'; children: React.ReactNode }) {
  const color =
    tono === 'hecho' ? 'text-[#5B6382] [&_svg]:text-[#16A34A]' : tono === 'azul' ? 'text-[#0b2da0]' : tono === 'ambar' ? 'text-[#8A6A2A]' : 'text-[#8A91AD]'
  // Todas con el mismo peso (10/11/2026: «el mes en bold, "Sin entregar" no»).
  return <span className={`shrink-0 inline-flex items-center gap-1.5 text-[13px] font-medium ${color}`}>{children}</span>
}

/** Qué tuvo una semana, en una línea: «Presentación · Grabación · Tarea». */
function queTuvo(s: Semana): string {
  const tipos = new Set((s.clases || []).map((c) => c.tipo))
  const partes = [
    tipos.has('presentacion') ? 'Presentación' : '',
    tipos.has('grabacion') || s.grabacion_sala ? 'Grabación' : '',
    tipos.has('ejercicios') ? 'Ejercicios' : '',
    s.tiene_tarea ? 'Tarea' : '',
  ].filter(Boolean)
  const profe = (s.clases || []).find((c) => c.profe)?.profe
  return [partes.join(' · '), profe ? `con ${profe}` : ''].filter(Boolean).join(' · ')
}

/** Una grabación de antes sin semana, con la misma forma que una semana. */
function FilaArchivo({ c, href }: { c: ClaseArchivo; href: string }) {
  return (
    <Link href={href} prefetch={false} className="flex items-center gap-3.5 px-4 py-3 hover:bg-[#F8FAFF] transition-colors">
      <ChipFecha fecha={c.fecha} />
      <div className="min-w-0 flex-1">
        <p className="text-[14.5px] font-semibold text-gray-900 truncate">{c.tema || c.nombre}</p>
        <p className="text-[12.5px] text-[#6B7280] truncate">{['Grabación', c.profe ? `con ${c.profe}` : ''].filter(Boolean).join(' · ')}</p>
      </div>
      {c.hecha ? (
        <Etiqueta tono="hecho">
          <Check size={14} strokeWidth={3} /> Vista
        </Etiqueta>
      ) : (
        <Etiqueta tono="azul">Ver</Etiqueta>
      )}
      <ChevronRight size={15} className="shrink-0 text-[#B9C6DC]" />
    </Link>
  )
}

/** Mientras llegan las semanas: la forma del bloque «Esta semana» y sus pasos. */
function SemanasCargando() {
  return (
    <Cargando className="mt-6 rounded-2xl border border-[#E4E8F2] bg-white overflow-hidden">
      <div className="px-5 sm:px-6 pt-5 pb-4 space-y-2.5">
        <Esqueleto ancho={150} alto={11} />
        <Esqueleto ancho="48%" alto={20} />
      </div>
      <div className="border-t border-[#EEF1F7] divide-y divide-[#EEF1F7]">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-3 px-5 sm:px-6 py-3.5">
            <Esqueleto ancho={22} alto={22} redondo="circulo" />
            <div className="flex-1 space-y-1.5">
              <Esqueleto ancho={i === 1 ? '46%' : '36%'} alto={12} />
              <Esqueleto ancho="24%" alto={10} />
            </div>
          </div>
        ))}
      </div>
    </Cargando>
  )
}

/** Cuántas clases anteriores se ven antes de «Ver todas». */
const ANTERIORES_A_LA_VISTA = 6

export default function SemanasClase({
  courseUuid,
  courseuuid,
  orgslug,
  curso,
  conGrabadas = true,
  vista = 'todo',
}: {
  courseUuid: string
  courseuuid: string
  orgslug: string
  curso: any
  /** Si la clase enseña sus grabaciones de antes (Spreekclub y Masterclass, no). */
  conGrabadas?: boolean
  /**
   * La página nueva por pestañas (04/12/2026, lo nuevo): «semana» = esta
   * semana y la próxima; «anteriores» = solo «Clases anteriores». Sin decir
   * nada, todo junto, como siempre.
   */
  vista?: 'todo' | 'semana' | 'anteriores'
}) {
  const { data, isLoading } = useSemanasClase(courseUuid)
  const queryClient = useQueryClient()
  const [abiertas, setAbiertas] = useState<Record<number, boolean>>({})
  const [todas, setTodas] = useState(false)
  const [nueva, setNueva] = useState(false)
  const [editando, setEditando] = useState<Semana | null>(null)
  // La grabación del otro grupo (rood ↔ blauw), al final de cada semana.
  const { data: hermanas } = useMiraTambien(courseUuid, !!data)
  const [viendo, setViendo] = useState<Grabacion | null>(null)

  if (!data) return isLoading ? <SemanasCargando /> : null
  // El equipo (también los profes, 02/11/2026) prepara y cambia las semanas;
  // quitar una semana entera (borra las entregas), solo un administrador.
  const { semanas, hoy, actual, proxima, admin } = data
  const equipo = Boolean(data.equipo || admin)
  // La Masterclass y el Spreekclub (10/11/2026): «Nueva sesión», sin ejercicios ni tarea.
  const sencilla = tipoDeClase(String(curso?.name || '')) !== 'semanal'
  const t = textosDeClase(curso?.name)
  const archivo = conGrabadas ? data.archivo || [] : []
  if (!semanas.length && !archivo.length && !equipo) return null

  // Las grabaciones, a su propia página (23/11/2026); lo demás, a la clase del curso.
  const rutaClase = (c: ClaseSemana) => getUriWithOrg(orgslug, '') + rutaDeClase(courseuuid, c)
  const recargar = () => queryClient.invalidateQueries({ queryKey: claveSemanas(courseUuid) })

  const semanaActual = semanas.find((s) => s.id === actual) || null
  const semanaProxima = semanas.find((s) => s.id === proxima && s.id !== actual) || null
  const masAdelante = semanas.filter((s) => s.fecha > hoy && s.id !== proxima && s.id !== actual)
  const anteriores = semanas.filter((s) => s.id !== actual && s.fecha <= hoy)
  // Las semanas pasadas y las grabaciones de antes, juntas y por día.
  const lineas: ({ semana: Semana } | { suelta: ClaseArchivo })[] = [
    ...anteriores.map((semana) => ({ semana })),
    ...archivo.map((suelta) => ({ suelta })),
  ].sort((a, b) => {
    const fa = 'semana' in a ? a.semana.fecha : a.suelta.fecha
    const fb = 'semana' in b ? b.semana.fecha : b.suelta.fecha
    return (fb || '').localeCompare(fa || '')
  })
  const visibles = todas ? lineas : lineas.slice(0, ANTERIORES_A_LA_VISTA)

  // Para el alumno, la semana es la misma lista que en «Esta semana» y en el
  // Inicio (08/11/2026: «es diferente a esta otra»). El equipo sigue viendo
  // las filas con lo que hay subido y sus botones.
  const rutaOrg = (p: string) => getUriWithOrg(orgslug, p)
  // 09/11/2026: «que ambos grupos puedan ver la grabación del otro grupo…
  // al final de la semana un botón, algo más profesional».
  const otroGrupo = (semana: Semana, enLista = false) => {
    // También al equipo (10/11/2026: «no lo veo»): ve lo mismo que el alumno.
    if (!semana.fecha || semana.fecha > hoy) return null
    const margen = enLista ? 'px-4' : 'px-5'
    const encontradas = deLaMismaSemana(hermanas?.clases, semana.fecha, semana.tema)
    if (!encontradas.length) {
      // Al equipo se le dice POR QUÉ no sale (12/11/2026: «sigo sin verlo»).
      if (!equipo) return null
      if (hermanas?.apagado) {
        return (
          <p className={`border-t border-[#EEF1F7] ${margen} py-3 text-[12.5px] text-[#8A6A2A]`}>
            La clase del otro grupo no se enseña aquí: está apagada en los ajustes de esta clase («Mira también»).
          </p>
        )
      }
      const falta = pendienteDeLaSemana(hermanas?.clases, semana.fecha, semana.tema)
      if (!falta) return null
      return (
        <div className={`border-t border-[#EEF1F7] ${margen} py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4`}>
          <p className="flex-1 min-w-0 text-[12.5px] text-[#8A6A2A] leading-snug">
            La clase del otro grupo ({falta.clase.nombre || 'la otra clase'}, {diaCorto(falta.p.fecha)}) aún no tiene la grabación publicada: por eso
            aquí no sale.
          </p>
          <Link href={rutaOrg('/grabaciones')} className="shrink-0 self-start sm:self-auto text-[13px] font-semibold text-[#0b2da0] hover:underline">
            Publicarla en Grabaciones
          </Link>
        </div>
      )
    }
    return encontradas.map(({ clase, g }) => {
      const detalle = [
        diaCorto(g.fecha),
        clase.profe ? `con ${clase.profe}` : '',
        g.sala?.segundos ? duracionCorta(g.sala.segundos) : '',
      ]
        .filter(Boolean)
        .join(' · ')
      return (
        <button
          type="button"
          key={`h-${semana.id}-${claveDe(g)}`}
          onClick={() => setViendo(g)}
          className={`group w-full border-t border-[#EEF1F7] ${margen} py-3 flex items-center gap-3.5 text-left hover:bg-[#F7F9FD] transition-colors`}
        >
          <span className="w-[22px] flex items-center justify-center shrink-0">
            <Users size={20} strokeWidth={1.7} className="text-[#0b2da0]" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[14.5px] font-medium text-[#0B1033]">La misma clase, con el otro grupo</span>
            <span className="block text-[12.5px] text-[#8A91AD] first-letter:uppercase">{detalle}</span>
          </span>
          <span className="shrink-0 inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#D5DEEE] bg-white text-[13px] font-semibold text-[#0b2da0] group-hover:border-[#0b2da0]">
            <PlayCircle size={15} strokeWidth={2} />
            <span>
              Ver<span className="hidden sm:inline"> la grabación</span>
            </span>
          </span>
        </button>
      )
    })
  }
  const bloque = (titulo: string, semana: Semana) => {
    const pasos = equipo ? [] : pasosDeSemana(semana, courseUuid, rutaOrg, hoy, curso?.name)
    const hechos = pasos.filter((p) => p.estado === 'hecho').length
    return (
      <section key={`b-${semana.id}`} className="mt-6 rounded-2xl border border-[#E4E8F2] bg-white overflow-hidden">
        <div className="px-5 sm:px-6 pt-5 pb-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-[#0b2da0]">
              <span className="uppercase tracking-[0.08em]">{titulo}</span>
              <span className="text-[#8A91AD] font-medium"> · {diaCorto(semana.fecha)}</span>
            </p>
            <h2 className="mt-1.5 text-[21px] sm:text-[23px] font-bold text-[#0B1033] leading-tight" style={POPPINS}>
              {semana.tema || t('Clase de la semana')}
            </h2>
          </div>
          {/* La clase que aún no ha llegado: «¿Vienes?» en lugar de «0 de 4»
              (08/11: una sola página por clase, como «Esta semana»). */}
          {!equipo && (semana.fecha || '') >= hoy ? (
            <div className="shrink-0 flex items-center gap-3">
              <span className="text-[13px] text-[#6B7393]">¿Vienes?</span>
              <Vienes semana={semana} courseUuid={courseUuid} segmento textos={['Asistiré', 'No puedo']} />
            </div>
          ) : pasos.some((p) => p.estado !== 'cerrado') ? (
            <span className="shrink-0 mt-1 text-[13px] font-semibold text-[#8A91AD] tabular-nums">
              {hechos} de {pasos.filter((p) => p.estado !== 'cerrado').length}
            </span>
          ) : null}
        </div>
        {/* Esta semana va a la clase del otro grupo (08/11/2026): sus tareas
            siguen aquí; solo cambia el día de la clase y la sala. */}
        {!equipo && semana.cambio ? (
          <div className="mx-5 sm:mx-6 mb-4 rounded-xl border border-[#CFE0FB] bg-[#F3F7FE] px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <p className="flex-1 text-[14px] text-[#0B1033]">
              Esta semana vas a la clase del <b>{semana.cambio.dia}</b>, con el otro grupo. Tu tarea y tus ejercicios siguen aquí.
            </p>
            {semana.cambio.fecha === hoy ? (
              <Link
                href={rutaOrg(`/sala/${semana.cambio.course_uuid.replace(/^course_/, '')}`)}
                className="shrink-0 inline-flex items-center justify-center h-9 px-4 rounded-lg bg-[#0b2da0] text-white text-[13.5px] font-semibold hover:bg-[#0a2690]"
              >
                Entrar a la sala
              </Link>
            ) : null}
          </div>
        ) : null}
        <div className="border-t border-[#EEF1F7]">
          {equipo ? (
            <>
              <ContenidoSemana semana={semana} hoy={hoy} rutaClase={rutaClase} orgslug={orgslug} admin={equipo} onCambio={recargar} />
              <CabeceraAdmin semana={semana} courseUuid={courseUuid} orgslug={orgslug} onEditar={() => setEditando(semana)} onCambio={recargar} esAdmin={!!admin} />
            </>
          ) : (
            <div className="py-2">
              {pasos.map((p) => (
                <FilaPaso key={p.key} p={p} />
              ))}
            </div>
          )}
        </div>
        {otroGrupo(semana)}
      </section>
    )
  }

  const filaSemana = (s: Semana) => {
    const abierta = !!abiertas[s.id]
    const est = s.tarea?.estado || 'sin-tarea'
    const grabacionVista = (s.clases || []).some((c) => c.tipo === 'grabacion' && c.hecha) || !!s.grabacion_sala?.vista
    return (
      <div key={s.id}>
        <button
          onClick={() => setAbiertas((a) => ({ ...a, [s.id]: !abierta }))}
          className="w-full flex items-center gap-3.5 px-4 py-3 text-left hover:bg-[#F8FAFF] transition-colors"
        >
          <ChipFecha fecha={s.fecha} />
          <div className="min-w-0 flex-1">
            <p className="text-[14.5px] font-semibold text-gray-900 truncate">{t(tituloDeClase(s.tema, s.fecha))}</p>
            <p className="text-[12.5px] text-[#6B7280] truncate">
              {[queTuvo(s) || t('Clase'), deLaMismaSemana(hermanas?.clases, s.fecha, s.tema).length ? 'Grabación del otro grupo' : ''].filter(Boolean).join(' · ')}
            </p>
          </div>
          {/* Un solo estado por línea. Lo de antes de que entrara no cuenta
              como «Sin entregar» (10/11/2026): sale «Ver», como una grabación. */}
          {est === 'corregida' ? (
            <Etiqueta tono="hecho">
              <Check size={14} strokeWidth={3} /> Tarea corregida
            </Etiqueta>
          ) : est === 'entregada' ? (
            <Etiqueta tono="hecho">
              <Check size={14} strokeWidth={3} /> Tarea entregada
            </Etiqueta>
          ) : est === 'pendiente' ? (
            <Etiqueta tono="ambar">{s.limite < hoy ? 'Tarea sin entregar' : 'Tarea pendiente'}</Etiqueta>
          ) : grabacionVista ? (
            <Etiqueta tono="hecho">
              <Check size={14} strokeWidth={3} /> Vista
            </Etiqueta>
          ) : (
            <Etiqueta tono="azul">Ver</Etiqueta>
          )}
          <ChevronDown size={16} className={`shrink-0 text-[#B9C6DC] transition-transform ${abierta ? '' : '-rotate-90'}`} />
        </button>
        {abierta ? (
          <div className="mx-4 mb-3 rounded-xl border border-[#EEF2F9] overflow-hidden">
            <ContenidoSemana semana={s} hoy={hoy} rutaClase={rutaClase} orgslug={orgslug} admin={equipo} onCambio={recargar} />
            {otroGrupo(s, true)}
            {equipo ? <CabeceraAdmin semana={s} courseUuid={courseUuid} orgslug={orgslug} onEditar={() => setEditando(s)} onCambio={recargar} esAdmin={!!admin} /> : null}
          </div>
        ) : null}
      </div>
    )
  }

  const plegables = (titulo: string, lista: Semana[]) =>
    lista.length ? (
      <div key={`p-${titulo}`}>
        <h2 className="text-[18px] font-bold text-gray-900 mt-6 mb-2.5" style={POPPINS}>
          {titulo}
        </h2>
        <div className="rounded-2xl border border-[#DDE6F5] bg-white overflow-hidden divide-y divide-[#EEF2F9]">{lista.map(filaSemana)}</div>
      </div>
    ) : null

  // «Clases anteriores»: las semanas pasadas y las grabaciones de antes, por
  // día. Lleva el ancla de «Clases anteriores» de la franja de arriba.
  // La Masterclass y el Spreek Club (18/11/2026, usuario: "la semana de la
  // masterclass no sirve de nada… mejor no crear semana hasta después, ya que
  // no tienen que ver la presentación antes"): el alumno no ve la semana hasta
  // que la sesión se ha dado; la fecha y «Entrar» ya están en la franja de
  // arriba. Así el profe la puede crear antes (su documento en la pizarra)
  // sin que al alumno le salga nada repetido. El equipo la ve siempre.
  const seVe = (sem: Semana) =>
    equipo ||
    !sencilla ||
    (!!sem.fecha && sem.fecha < hoy) ||
    !!sem.notas_clase ||
    !!sem.grabacion_sala ||
    (sem.clases || []).some((c) => c.tipo === 'grabacion')
  const proximaOculta: Semana | null =
    !equipo && sencilla
      ? [semanaActual, semanaProxima].find((sem): sem is Semana => !!sem && !seVe(sem) && !!sem.fecha && sem.fecha >= hoy) || null
      : null
  const mesDe = (l: (typeof lineas)[number]) => {
    const f = 'semana' in l ? l.semana.fecha : l.suelta.fecha
    return (f || '').slice(0, 7)
  }
  const anterioresBloque = lineas.length ? (
    <div id="sesiones-grabadas" className="scroll-mt-24">
      <div className="flex items-baseline justify-between gap-3 mt-8 mb-2.5">
        <h2 className="text-[18px] font-bold text-gray-900" style={POPPINS}>
          {t('Clases anteriores')}
        </h2>
        <span className="text-[12.5px] font-semibold text-[#6B7280]">
          {lineas.length} {t(lineas.length === 1 ? 'clase' : 'clases')}
        </span>
      </div>
      <div className="rounded-2xl border border-[#DDE6F5] bg-white overflow-hidden">
        {visibles.map((l, i) => {
          const mes = mesDe(l)
          const cambia = i === 0 || mes !== mesDe(visibles[i - 1])
          const [y, m] = mes.split('-').map(Number)
          return (
            <React.Fragment key={'semana' in l ? `s${l.semana.id}` : l.suelta.activity_uuid}>
              {cambia ? (
                <p className={`px-4 pt-4 pb-1 text-[13px] font-medium text-[#8A94A8] ${i ? 'border-t border-[#EEF2F9]' : ''}`}>
                  {m ? `${MESES_LARGOS[m - 1]} ${y}` : 'Otras'}
                </p>
              ) : null}
              {'semana' in l ? filaSemana(l.semana) : <FilaArchivo c={l.suelta} href={rutaClase(l.suelta)} />}
            </React.Fragment>
          )
        })}
        {lineas.length > ANTERIORES_A_LA_VISTA ? (
          <button
            onClick={() => setTodas((v) => !v)}
            className="w-full border-t border-[#EEF2F9] px-4 py-3 text-center text-[13px] font-semibold text-[#0b2da0] hover:bg-[#F8FAFF]"
          >
            {todas ? 'Ver menos' : t(`Ver todas las clases (${lineas.length})`)}
          </button>
        ) : null}
      </div>
    </div>
  ) : null

  return (
    <Palabra.Provider value={t}>
    <div className="w-full">
      {equipo && vista !== 'anteriores' ? (
        <div className="flex flex-wrap items-center justify-between gap-3 mt-6 rounded-xl border border-dashed border-[#9cc7ff] px-4 py-3">
          <p className="text-[13px] text-[#3F4A61]">
            {sencilla
              ? 'Cada sesión: tema, día y, si quieres, la presentación. Sin ejercicios ni tarea.'
              : semanas.length
                ? 'Cada semana: presentación, grabación, ejercicios y tarea.'
                : 'Organiza esta clase por semanas: presentación antes, grabación y ejercicios después, y una tarea para entregar.'}
          </p>
          <button
            onClick={() => setNueva(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0b2da0] px-3.5 py-2 text-[13.5px] font-semibold text-white hover:bg-[#0a2690]"
          >
            <CalendarDays size={15} /> {sencilla ? 'Nueva sesión' : 'Nueva semana'}
          </button>
        </div>
      ) : null}

      {vista === 'anteriores' ? null : (<>
      {semanaActual && seVe(semanaActual) ? bloque('Esta semana', semanaActual) : null}
      {semanaProxima && seVe(semanaProxima) ? bloque(semanaActual && seVe(semanaActual) ? 'La semana que viene' : t('Próxima clase'), semanaProxima) : null}
      {/* La Masterclass y el Spreek Club esconden la sesión hasta que se da
          (arriba, `seVe`), y con ella se iba el «¿Vienes?», que solo salía en
          el Inicio (23/11/2026, la cuenta de pruebas de Belén). Ahora la
          próxima sesión escondida sale en una línea: día, tema y «¿Vienes?»,
          sin la presentación ni nada más de dentro. */}
      {proximaOculta ? (
        <section className="mt-6 rounded-2xl border border-[#E4E8F2] bg-white px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-[#0b2da0]">
              <span className="uppercase tracking-[0.08em]">{t('Próxima clase')}</span>
              <span className="text-[#8A91AD] font-medium"> · {diaCorto(proximaOculta.fecha)}</span>
            </p>
            {proximaOculta.tema ? (
              <h2 className="mt-1 text-[19px] font-bold text-[#0B1033] leading-tight" style={POPPINS}>
                {proximaOculta.tema}
              </h2>
            ) : null}
          </div>
          <div className="shrink-0 flex items-center gap-3">
            <span className="text-[13px] text-[#6B7393]">¿Vienes?</span>
            <Vienes semana={proximaOculta} courseUuid={courseUuid} segmento textos={['Asistiré', 'No puedo']} />
          </div>
        </section>
      ) : null}
      {vista === 'semana' && !equipo && !(semanaActual && seVe(semanaActual)) && !(semanaProxima && seVe(semanaProxima)) && !proximaOculta ? (
        <div className="mt-6 rounded-2xl border border-[#EAECF2] bg-white px-6 py-12 text-center">
          <p className="text-[15px] font-semibold text-[#0B1033]">{t('Aún no hay nada esta semana')}</p>
          <p className="mt-1 text-[13.5px] text-[#6B7280]">{t('Cuando el profe prepare la próxima clase, la verás aquí.')}</p>
        </div>
      ) : null}
      </>)}
      {vista !== 'semana' ? anterioresBloque : null}
      {vista === 'anteriores' && !anterioresBloque ? (
        <div className="mt-6 rounded-2xl border border-[#EAECF2] bg-white px-6 py-12 text-center">
          <p className="text-[15px] font-semibold text-[#0B1033]">{t('Aún no hay clases anteriores')}</p>
          <p className="mt-1 text-[13.5px] text-[#6B7280]">{t('Después de cada clase, aquí tendrás su grabación y su presentación.')}</p>
        </div>
      ) : null}
      {equipo && vista !== 'anteriores' ? plegables('Más adelante', masAdelante) : null}

      {nueva ? (
        <NuevaSemana
          courseUuid={courseUuid}
          curso={curso}
          orgslug={orgslug}
          ultima={semanas[0] || null}
          hermanas={data.hermanas || []}
          sencilla={sencilla}
          onClose={() => setNueva(false)}
          onCreada={() => {
            setNueva(false)
            recargar()
          }}
        />
      ) : null}
      {editando ? (
        <EditarSemana
          semana={editando}
          courseUuid={courseUuid}
          hoy={hoy}
          ruta={rutaOrg}
          onCambio={recargar}
          puedeQuitar={admin}
          onClose={() => setEditando(null)}
          onGuardada={() => {
            setEditando(null)
            recargar()
          }}
        />
      ) : null}
      {viendo ? <Reproductor courseUuid={courseUuid} g={viendo} onClose={() => setViendo(null)} /> : null}
    </div>
    </Palabra.Provider>
  )
}
