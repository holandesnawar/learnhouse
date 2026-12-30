'use client'
/**
 * La sala de profes (08/11/2026, rama diseno): el Inicio del equipo de clases.
 *
 * Segunda vuelta, el mismo día: "el profe, su única tarea es preparar la clase
 * y darla: eso es lo que tiene que salir bien… y ver de forma fácil el archivo
 * de clases, y poco más… si al profe le toca esa semana x grupo y x clase, que
 * solo vea eso… simple pero útil". Pestañas (`?vista=`):
 *
 * - **Inicio** (10/11/2026, `InicioSala`): SU próxima clase en grande, sus
 *   siguientes y lo pendiente de las anteriores.
 * - **Calendario** (`CalendarioEquipo`): todas las clases de las próximas
 *   semanas, con quién da cada una.
 * - **Temas de clase** (25/12/2026, `Temas/TemasClase`): el tema de cada
 *   semana para todas las clases, el banco y lo que ya se ha visto.
 * - **Presentaciones** (22/11/2026, `PresentacionesEquipo`): qué presentación
 *   tiene cada clase, cuál abre la pizarra, si tiene notas y qué ven los
 *   alumnos; arriba, lo que hay que revisar.
 * - **Clases dadas** (antes «Archivo»): todas las clases dadas, mes a mes,
 *   con quién la dio; cada una abre su ficha (12/11/2026).
 * - **Tareas** (03/12/2026, `TareasEquipo`): las tarjetas de los Tableros de
 *   cada uno en Por hacer · En marcha · Hecho (vídeos de YouTube, encargos…).
 * - **Reuniones** (28/12/2026, `Reuniones/`): el calendario del equipo y las
 *   propuestas de hora.
 * - **Manual**: los SOP (no al monitor).
 *
 * El monitor (grupo «Monitores», `services/equipo/monitores.py`) solo tiene el
 * Spreekclub: el servidor ya le da solo esas clases.
 *
 * Lo demás (seguimiento, consultas, clases y grupos) va como enlaces pequeños
 * abajo, no en la barra de la escuela.
 */
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { getUriWithOrg } from '@services/config/config'
import { mediaSrc } from '@services/messages/direct'
import { getSalaProfes, type DocManual, type Miembro, type TemasSala } from '@services/equipo/equipo'
import TemaSemana from './TemaSemana'
import AlumnosMonitor from './AlumnosMonitor'
import useClasesEquipo from './useClasesEquipo'
import InicioSala from './InicioSala'
import CalendarioEquipo from './CalendarioEquipo'
import ArchivoClases from './ArchivoClases'
import PresentacionesEquipo from './PresentacionesEquipo'
import ManualEquipo from './ManualEquipo'
import TareasEquipo from './TareasEquipo'
import TemasClase from './Temas/TemasClase'
import Reuniones from './Reuniones/Reuniones'
import { minutosDe } from '@/lib/nawar/reuniones'
import LoQueToca from './LoQueToca'
import QuienVeEspacios from './QuienVeEspacios'
import { POPPINS } from './estilo'
import { useEspacio } from '@/lib/nawar/espacioStore'
import { esDe } from '@/lib/nawar/clasesProfes'
import { agendaEquipo, cuando, horaDe as horaClase } from '@/lib/nawar/salaProfes'
import { cambiarVista } from '@/lib/nawar/navegar'
import { useRecordado } from '@/lib/nawar/recordado'

type Vista = 'clases' | 'reuniones' | 'tareas' | 'calendario' | 'temas' | 'presentaciones' | 'archivo' | 'manual' | 'alumnos'

/** En el Panel, una línea debajo del título de cada parte. */
const QUE_ES: Record<Vista, string> = {
  clases: '',
  reuniones: 'Propón horas, que cada uno diga cuáles le van y quedad. Les llega por correo.',
  tareas: 'Lo que no es dar clase: vídeos, encargos y lo que os vais pasando.',
  calendario: 'Todas las clases de las próximas semanas y quién da cada una.',
  temas: 'Un tema por semana para todas las clases: los que vienen, los que se han visto y los que faltan.',
  presentaciones: 'Qué presentación tiene cada clase y qué ven los alumnos.',
  archivo: 'Las clases que ya se han dado, mes a mes, y quién dio cada una.',
  manual: 'Cómo hacemos cada cosa, paso a paso.',
  alumnos: 'Cómo va cada alumno y qué necesita.',
}

export default function SalaProfes() {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const orgslug: string = org?.slug || ''
  const pathname = usePathname()
  const params = useSearchParams()

  const [miembros, setMiembros] = useRecordado<Miembro[]>('sala-miembros', [])
  const [todoElEquipo, setTodoElEquipo] = useRecordado<Miembro[]>('sala-equipo', [])
  const [manual, setManual] = useRecordado<DocManual[]>('sala-manual', [])
  const [yo, setYo] = useRecordado<{ id: number; admin: boolean; monitor?: boolean }>('sala-yo', { id: 0, admin: false })
  const [cargado, setCargado] = useRecordado('sala-cargado', false)
  const [temas, setTemas] = useRecordado<TemasSala | null>('sala-temas', null)
  const [error, setError] = useState('')
  // `?doc=` lo pone el aviso de la campana («Te han asignado un proceso»).
  const [docAbrir, setDocAbrir] = useState<number | null>(() => Number(params?.get('doc')) || null)
  // `?tarea=` lo pone el aviso «Te han asignado una tarea».
  const tareaAbrir = Number(params?.get('tarea')) || null

  const monitor = !!yo.monitor
  // Los nombres de pila del equipo: para proponer quién da cada clase.
  const nombres = Array.from(new Set(miembros.map((m) => (m.nombre || '').trim().split(/\s+/)[0]).filter(Boolean)))
  const vistas: { id: Vista; titulo: string }[] = [
    { id: 'clases', titulo: 'Inicio' },
    { id: 'reuniones', titulo: 'Reuniones' },
    // Las tareas que no son dar clase (03/12/2026): vídeos de YouTube, encargos…
    { id: 'tareas', titulo: 'Tareas' },
    { id: 'calendario', titulo: 'Calendario' },
    // Un tema por semana para todas las clases, con antelación (25/12/2026).
    { id: 'temas', titulo: 'Temas de clase' },
    // Qué presentación tiene cada clase y cuál abre la pizarra (22/11/2026). También el monitor.
    { id: 'presentaciones', titulo: 'Presentaciones' },
    { id: 'archivo', titulo: 'Clases dadas' },
    // El manual son los procesos de todo el equipo (24/11/2026): también el monitor ve los suyos.
    { id: 'manual' as Vista, titulo: 'Procesos' },
    // Las notas de seguimiento de cada alumno (03/12/2026): solo el monitor y los administradores.
    ...(monitor || yo.admin ? [{ id: 'alumnos' as Vista, titulo: 'Alumnos' }] : []),
  ]
  const pedida = (params?.get('vista') || 'clases') as Vista
  const vista: Vista = vistas.some((v) => v.id === pedida) ? pedida : 'clases'
  // Solo en las partes que enseñan clases: Procesos, Tareas o Alumnos no las usan.
  const { clases, semanas, hoy, recargar } = useClasesEquipo(org, token, !['tareas', 'manual', 'alumnos', 'temas'].includes(vista))

  useEffect(() => {
    window.dispatchEvent(new Event('nawar-vista'))
  }, [vista])

  useEffect(() => {
    if (!org?.id || !token) return
    getSalaProfes(org.id, token)
      .then((d) => {
        setMiembros(d.miembros)
        setManual(d.manual)
        setTodoElEquipo(d.todo_el_equipo || d.miembros)
        setYo(d.yo)
        setTemas(d.tema_semana || null)
        setCargado(true)
      })
      .catch((e) => setError(e?.message || 'No se ha podido cargar la sala de profes'))
  }, [org?.id, token])

  const ruta = (p: string) => getUriWithOrg(orgslug, p)
  const irA = (v: Vista, doc?: number) => {
    setDocAbrir(doc ?? null)
    const q = new URLSearchParams(params?.toString() || '')
    if (v === 'clases') q.delete('vista')
    else q.set('vista', v)
    for (const k of ['doc', 'p', 'pagina', 'cuaderno']) q.delete(k)
    if (doc) q.set('doc', String(doc))
    const s = q.toString()
    cambiarVista(`${pathname}${s ? `?${s}` : ''}`, { sustituir: true, arriba: false })
  }

  // En el Panel (24/12/2026) las pestañas las pone la sección, encima de la
  // página (OrgSidebar + lib/nawar/panel.ts); aquí, solo el título de cada parte.
  const { activo: conEspacios } = useEspacio()
  const ver = params?.get('ver') || ''
  const tituloVista =
    vista === 'alumnos'
      ? { notas: 'Seguimiento', progreso: 'Progreso', camino: 'Camino de 16 semanas' }[ver] || 'Para hoy'
      : vista === 'clases' && yo.admin
        ? 'Quién tiene qué'
        : vistas.find((v) => v.id === vista)?.titulo || ''
  const conTitulo = conEspacios && (vista !== 'clases' || yo.admin)

  const u = session?.data?.user || {}
  const nombre = u.first_name || u.username || ''
  const hora = new Date().getHours()
  const saludo = hora < 13 ? 'Buenos días' : hora < 20 ? 'Buenas tardes' : 'Buenas noches'

  return (
    <div className={`mx-auto px-4 py-6 sm:py-8 ${conEspacios ? 'max-w-[1240px] sm:px-9' : 'max-w-[1180px] sm:px-6'}`}>
      <header>
        {conEspacios ? null : <p className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#0b2da0]">Sala de profesores</p>}
        <div className="mt-1 flex flex-wrap items-end gap-x-6 gap-y-3">
          <div className="min-w-0">
            <h1 className="text-[26px] sm:text-[30px] font-bold text-[#0B1033] tracking-tight leading-tight" style={POPPINS}>
              {conTitulo ? tituloVista : `${saludo}${nombre ? `, ${nombre}` : ''}`}
            </h1>
            <p className="mt-1 text-[14.5px] text-[#5B6382]">
              {conEspacios && vista !== 'clases' ? QUE_ES[vista] : monitor ? 'Lo que tienes que hacer y tus próximas sesiones.' : yo.admin ? 'Lo tuyo, quién tiene qué y las próximas clases.' : 'Tu módulo, tus tareas y tus clases, todo aquí.'}
            </p>
          </div>
          {miembros.length && (!conEspacios || vista === 'clases') ? (
            <div className="ml-auto flex items-center gap-2.5">
              <div className="flex -space-x-2">
                {miembros.slice(0, 6).map((m) => (
                  <span key={m.id} className="rounded-full ring-2 ring-white" title={`${m.nombre} · ${m.rol}`}>
                    <AvatarPersona nombre={m.nombre} src={m.avatar ? mediaSrc(m.avatar) : null} size={32} />
                  </span>
                ))}
              </div>
              <span className="text-[13px] text-[#5B6382]">El equipo · {miembros.length}</span>
            </div>
          ) : null}
        </div>
        {vista === 'clases' || vista === 'temas' || (conEspacios && vista !== 'calendario') ? null : <TemaSemana orgId={org?.id} token={token} admin={yo.admin} temas={temas} onCambio={setTemas} />}
        {conEspacios ? null : <nav className={`mt-5 flex gap-1 overflow-x-auto border-b border-[#E4E8F2] -mx-4 px-4 sm:mx-0 sm:px-0`}>
          {vistas.map((v) => (
            <button
              key={v.id}
              onClick={() => irA(v.id)}
              className={`shrink-0 h-10 px-3 text-[14px] font-semibold border-b-2 -mb-px transition-colors ${
                vista === v.id ? 'border-[#0b2da0] text-[#0b2da0]' : 'border-transparent text-[#5B6382] hover:text-[#0B1033]'
              }`}
            >
              {v.titulo}
            </button>
          ))}
        </nav>}
      </header>

      {error ? <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700">{error}</p> : null}

      <div className="mt-6">
        {vista === 'tareas' ? (
          <TareasEquipo key={tareaAbrir ?? 't'} orgId={org?.id} token={token} admin={yo.admin} abrir={tareaAbrir} />
        ) : vista === 'clases' ? (
          <>
          <LoQueToca
            orgId={org?.id}
            token={token}
            ruta={ruta}
            admin={yo.admin}
            manual={manual}
            setManual={setManual}
            abrirProceso={(id) => irA('manual', id)}
            verCalendario={() => irA('calendario')}
            proximaDe={(n) => {
              const a = semanas ? agendaEquipo(clases, semanas, hoy, (p) => esDe(p, n), 60).find((x) => x.mia) : null
              return a ? `${cuando(a.semana.fecha, hoy).replace(/^el /, '')}${a.hora ? ` · ${a.hora}` : ''}` : ''
            }}
          />
          <div className="mb-6">
            <TemaSemana orgId={org?.id} token={token} admin={yo.admin} temas={temas} onCambio={setTemas} />
          </div>
          <InicioSala
            clases={clases}
            semanas={cargado ? semanas : null}
            hoy={hoy}
            ruta={ruta}
            miNombre={nombre}
            admin={yo.admin}
            monitor={monitor}
            recargar={recargar}
            token={token}
            verCalendario={() => irA('calendario')}
            nombres={nombres}
          />
          </>
        ) : vista === 'reuniones' ? (
          <Reuniones
            tieneClases
            clases={(semanas || [])
              .filter((s) => !s.suelta && s.fecha)
              .map((s) => ({ id: s.key, tipo: 'clase' as const, fecha: s.fecha, hora: horaClase(s.hora), duracion: minutosDe(s.dura || ''), titulo: s.curso, detalle: s.tema, color: s.color, href: ruta(`/course/${s.courseUuid.replace(/^course_/, '')}`) }))}
          />
        ) : vista === 'calendario' ? (
          <CalendarioEquipo
            clases={clases}
            semanas={cargado ? semanas : null}
            hoy={hoy}
            ruta={ruta}
            miNombre={nombre}
            admin={yo.admin}
            monitor={monitor}
            token={token}
            recargar={recargar}
            nombres={nombres}
          />
        ) : vista === 'temas' ? (
          <TemasClase orgId={org?.id} token={token} yo={yo.id} abrir={Number(params?.get('tema')) || null} ruta={ruta} />
        ) : vista === 'presentaciones' ? (
          <PresentacionesEquipo
            clases={clases}
            semanas={cargado ? semanas : null}
            hoy={hoy}
            ruta={ruta}
            miNombre={nombre}
            admin={yo.admin}
            monitor={monitor}
            token={token}
            recargar={recargar}
            nombres={nombres}
          />
        ) : vista === 'archivo' ? (
          semanas === null ? (
            <p className="text-[14px] text-[#6B7393]">Cargando las clases…</p>
          ) : (
            <ArchivoClases orgslug={orgslug} semanas={semanas} clases={clases} hoy={hoy} token={token} admin={yo.admin} nombres={nombres} recargar={recargar} />
          )
        ) : vista === 'alumnos' ? (
          <AlumnosMonitor orgId={org?.id} token={token} />
        ) : (
          <ManualEquipo key={docAbrir ?? 'm'} orgId={org?.id} token={token} manual={manual} setManual={setManual} admin={yo.admin} abrir={docAbrir} miembros={todoElEquipo} cargando={!cargado} />
        )}
      </div>

      {/* Lo demás que hace el equipo, sin llenar la barra de la escuela. */}
      {conEspacios && yo.admin && vista === 'clases' ? <QuienVeEspacios orgId={org?.id} token={token} /> : null}
      {!monitor && cargado && !conEspacios ? (
        <footer className="mt-10 pt-5 border-t border-[#E4E8F2] flex flex-wrap gap-x-5 gap-y-2 text-[13.5px]">
          <span className="text-[#6B7393]">También:</span>
          <Link href={ruta('/seguimiento')} className="font-semibold text-[#0b2da0] hover:underline">
            Seguimiento de alumnos
          </Link>
          <Link href={ruta('/grabaciones')} className="font-semibold text-[#0b2da0] hover:underline">
            Grabaciones de las clases
          </Link>
          <Link href={ruta('/responder-consultas')} className="font-semibold text-[#0b2da0] hover:underline">
            Responder consultas
          </Link>
          <Link href={ruta('/organizar')} className="font-semibold text-[#0b2da0] hover:underline">
            Grupos
          </Link>
          <Link href={ruta('/tableros')} className="font-semibold text-[#0b2da0] hover:underline">
            Tableros de la formación
          </Link>
        </footer>
      ) : null}
    </div>
  )
}
