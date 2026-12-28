'use client'
/**
 * «Lo que tienes que hacer», arriba del Inicio del equipo (23/12/2026). Usuario:
 * «no está muy claro lo que tienen que hacer… todos tienen asignado mínimo un
 * módulo de la siguiente formación, debería salir como tarea».
 *
 * Una sola lista: su módulo (con cuánto lleva y qué sigue), sus tareas, los
 * procesos por leer y lo que hay que corregir. Las clases van debajo
 * (`InicioSala`). El administrador ve además «Quién tiene qué»: cada persona,
 * con lo mismo que ella ve al abrirla, y «Asignar» (módulo, tarea, proceso o
 * clase). Servidor: apps/api/src/services/equipo/hoy.py.
 */
import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { Books, BookOpenText, CalendarDots, CaretDown, CaretRight, CheckSquare, PencilSimpleLine, UserCircle, X, Check } from '@phosphor-icons/react'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import { mediaSrc } from '@services/messages/direct'
import { asignarModulo, cambiarDoc, cerrarPaso, getHoy, type DocManual, type HoyEquipo, type Miembro, type TrabajoHoy } from '@services/equipo/equipo'
import { getTodo, type Todo } from '@services/produccion/produccion'
import { NuevaTarea } from './TareasEquipo'
import { POPPINS } from './estilo'
import { FormHecho } from './PasoAlumno'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useRecordado } from '@/lib/nawar/recordado'

const TARJETA = 'rounded-2xl border border-[#E4E8F2] bg-white'
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const dia = (iso: string) => {
  const [, m, d] = iso.slice(0, 10).split('-').map(Number)
  return m && d ? `${d} ${MESES[m - 1]}` : ''
}
const cuantos = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`

function Fila({ icono, titulo, detalle, href, onClick, children }: { icono: React.ReactNode; titulo: string; detalle: React.ReactNode; href?: string; onClick?: () => void; children?: React.ReactNode }) {
  const clase = 'group flex w-full items-start gap-3.5 px-4 sm:px-5 py-3.5 text-left'
  const dentro = (
    <>
      <span className="mt-0.5 shrink-0 text-[#0b2da0]">{icono}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15.5px] font-semibold leading-snug text-[#0B1033] transition-colors group-hover:text-[#0b2da0]">{titulo}</span>
        {children}
        <span className="mt-0.5 block text-[13.5px] leading-snug text-[#3B4262]">{detalle}</span>
      </span>
      <CaretRight size={16} weight="bold" className="mt-1 shrink-0 text-[#9AA3BA]" />
    </>
  )
  return <li>{href ? <Link href={href} className={clase}>{dentro}</Link> : <button type="button" onClick={onClick} className={clase}>{dentro}</button>}</li>
}

/** Un paso con un alumno (de Seguimiento): se cierra aquí mismo, con lo que pasó. */
function PasoDeHoy({ p }: { p: NonNullable<TrabajoHoy['pasos']>[number] }) {
  const org = useOrg() as any
  const token = (useLHSession() as any)?.data?.tokens?.access_token as string
  const [abierto, setAbierto] = useState(false)
  const [hecho, setHecho] = useState(false)
  if (hecho) return null
  return (
    <li>
      <div className="flex items-start gap-3.5 px-4 sm:px-5 py-3.5">
        <span className="mt-0.5 shrink-0 text-[#0b2da0]"><UserCircle size={22} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[15.5px] font-semibold leading-snug text-[#0B1033]">{p.que} · {p.alumno}</p>
          <p className={`mt-0.5 text-[13.5px] ${p.vencido ? 'font-semibold text-[#B4413C]' : 'text-[#3B4262]'}`}>
            {p.vencido ? `Era para el ${dia(p.dia)}` : p.es_hoy ? 'Hoy' : `Para el ${dia(p.dia)}`}{p.hora ? ` · ${p.hora}` : ''}
          </p>
          {abierto ? (
            <FormHecho
              onCerrar={() => setAbierto(false)}
              onGuardar={(r) => cerrarPaso(org.id, p.id, r, token).then(() => setHecho(true)).catch((e) => toast.error(e?.message || 'No se ha podido guardar'))}
            />
          ) : null}
        </div>
        {!abierto ? <button type="button" onClick={() => setAbierto(true)} className="shrink-0 text-[14px] font-semibold text-[#0b2da0]">Hecho</button> : null}
      </div>
    </li>
  )
}

function Lista({ d, ruta, abrirProceso }: { d: TrabajoHoy; ruta: (p: string) => string; abrirProceso: (id: number) => void }) {
  return (
    <ul className="divide-y divide-[#EEF1F7]">
      {(d.reuniones || []).map((r) => (
        <Fila
          key={`r${r.id}`}
          icono={<CalendarDots size={22} />}
          titulo={r.titulo}
          href={ruta(`/equipo?vista=reuniones&r=${r.id}`)}
          detalle={r.elegir ? 'Reunión · ya han contestado todos: elige la hora' : r.me_toca ? (r.cuando ? `Reunión · ${r.cuando} · di si vas` : `${r.de} propone una reunión: di qué horas te van`) : `Reunión · ${r.cuando}`}
        />
      ))}
      {(d.pasos || []).map((p) => (
        <PasoDeHoy key={`s${p.id}`} p={p} />
      ))}
      {d.modulos.map((m) => {
        const pct = m.total ? Math.round((m.hechas / m.total) * 100) : 0
        return (
          <Fila
            key={`m${m.id}`}
            icono={<Books size={22} />}
            titulo={m.titulo}
            href={ruta(`/tableros?t=${m.id}`)}
            detalle={
              !m.total ? (
                'Tu módulo. Aún no tiene tarjetas: ábrelo y crea la primera.'
              ) : (
                <>
                  {m.hechas} de {m.total} hechas
                  {m.siguiente ? ` · Sigue: ${m.siguiente.titulo}` : ' · Módulo terminado'}
                  {m.siguiente?.vence ? ` (${dia(m.siguiente.vence)})` : ''}
                  {m.vencidas ? <span className="font-semibold text-[#B4413C]"> · {cuantos(m.vencidas, 'con la fecha pasada', 'con la fecha pasada')}</span> : null}
                </>
              )
            }
          >
            <span className="mt-2 mb-1.5 block h-1.5 max-w-[420px] overflow-hidden rounded-full bg-[#E9EDF5]">
              <span className="block h-full rounded-full bg-[#0b2da0]" style={{ width: `${pct}%` }} />
            </span>
          </Fila>
        )
      })}
      {d.tareas.slice(0, 5).map((t) => (
        <Fila
          key={`t${t.id}`}
          icono={<CheckSquare size={22} />}
          titulo={t.titulo}
          href={ruta(`/equipo?vista=tareas&tarea=${t.id}`)}
          detalle={
            <>
              Tarea · {t.tablero}
              {t.vence ? <span className={t.vencida ? 'font-semibold text-[#B4413C]' : ''}>{t.vencida ? ` · se pasó el ${dia(t.vence)}` : ` · para el ${dia(t.vence)}`}</span> : null}
              {t.estado === 'en_marcha' ? ' · en marcha' : ''}
            </>
          }
        />
      ))}
      {d.tareas.length > 5 ? (
        <li>
          <Link href={ruta('/equipo?vista=tareas')} className="block px-4 sm:px-5 py-3 text-[14px] font-semibold text-[#0b2da0]">
            Ver las {d.tareas.length} tareas
          </Link>
        </li>
      ) : null}
      {(d.corregir || []).map((c) => (
        <Fila
          key={c.que}
          icono={<PencilSimpleLine size={22} />}
          titulo={c.que === 'retos' ? `Corregir ${cuantos(c.n, 'reto', 'retos')}` : `Corregir ${cuantos(c.n, 'tarea', 'tareas')}`}
          href={ruta(c.url)}
          detalle={c.n === 1 ? 'Un alumno espera tu respuesta.' : 'Alumnos que esperan tu respuesta.'}
        />
      ))}
      {d.procesos.map((p) => (
        <Fila
          key={`p${p.id}`}
          icono={<BookOpenText size={22} />}
          titulo={p.titulo}
          onClick={() => abrirProceso(p.id)}
          detalle={p.cambiado ? 'Proceso · ha cambiado: léelo otra vez' : 'Proceso · léelo y marca «Lo he leído»'}
        />
      ))}
    </ul>
  )
}

const vacio = (d: TrabajoHoy) => !(d.pasos || []).length && !(d.reuniones || []).length && !d.modulos.length && !d.tareas.length && !d.procesos.length && !(d.corregir || []).length

type Que = 'modulo' | 'proceso'

/** «Asignar» a una persona: módulo, tarea, proceso o clase. */
function Asignar({
  persona, orgId, token, manual, setManual, onHoy, onTarea, verCalendario, onCerrar, recargar,
}: {
  persona: Miembro & TrabajoHoy
  orgId: number
  token: string
  manual: DocManual[]
  setManual: (d: DocManual[]) => void
  onHoy: (d: HoyEquipo) => void
  onTarea: () => void
  verCalendario: () => void
  onCerrar: () => void
  recargar: () => void
}) {
  const [que, setQue] = useState<Que | ''>('')
  const [todo, setTodo] = useState<Todo | null>(null)
  const [ocupado, setOcupado] = useState(0)
  const pila = persona.nombre.split(' ')[0]
  useEffect(() => {
    if (que === 'modulo' && !todo) getTodo(orgId, token).then(setTodo).catch((e) => toast.error(e?.message || 'No se han podido cargar los tableros'))
  }, [que, todo, orgId, token])
  const suyos = new Set(persona.modulos.map((m) => m.id))
  const cursos = (todo?.cursos || []).filter((c) => !c.archivado).map((c) => ({ ...c, tableros: c.tableros.filter((t) => !t.archivado) })).filter((c) => c.tableros.length)

  async function modulo(id: number) {
    setOcupado(id)
    try {
      onHoy(await asignarModulo(orgId, id, persona.id, !suyos.has(id), token))
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido asignar')
    } finally {
      setOcupado(0)
    }
  }
  async function proceso(p: DocManual) {
    const antes = (p.asignados || []).map((a) => a.id)
    setOcupado(p.id)
    try {
      const nuevo = await cambiarDoc(orgId, p.id, { asignados: antes.includes(persona.id) ? antes.filter((x) => x !== persona.id) : [...antes, persona.id] }, token)
      setManual(manual.map((x) => (x.id === p.id ? nuevo : x)))
      recargar()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido asignar')
    } finally {
      setOcupado(0)
    }
  }
  const opcion = (titulo: string, detalle: string, onClick: () => void) => (
    <li>
      <button type="button" onClick={onClick} className="group flex w-full items-center gap-3 py-3.5 text-left">
        <span className="min-w-0 flex-1">
          <span className="block text-[15.5px] font-semibold text-[#0B1033] group-hover:text-[#0b2da0]">{titulo}</span>
          <span className="block text-[13.5px] text-[#3B4262]">{detalle}</span>
        </span>
        <CaretRight size={16} weight="bold" className="shrink-0 text-[#9AA3BA]" />
      </button>
    </li>
  )
  const marcar = (id: number, titulo: string, si: boolean, onClick: () => void, detalle = '') => (
    <li key={id}>
      <button type="button" role="checkbox" aria-checked={si} disabled={ocupado === id} onClick={onClick} className="flex w-full items-center gap-3 py-2.5 text-left disabled:opacity-50">
        <span className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-md border-2 ${si ? 'border-[#0b2da0] bg-[#0b2da0] text-white' : 'border-[#C9D1E2] bg-white'}`}>{si ? <Check size={13} weight="bold" /> : null}</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] text-[#0B1033]">{titulo}</span>
          {detalle ? <span className="block text-[13px] text-[#5B6382]">{detalle}</span> : null}
        </span>
      </button>
    </li>
  )

  return (
    <EnElCuerpo>
      <div className="ventana-app fixed inset-0 z-[1000] flex items-center justify-center bg-black/35 p-4" onClick={onCerrar}>
        <div role="dialog" aria-modal="true" aria-label={`Asignar a ${pila}`} className="flex max-h-[80vh] w-full max-w-[480px] flex-col rounded-2xl bg-white" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between gap-3 border-b border-[#EEF1F7] px-5 py-4">
            <h2 className="text-[18px] font-semibold text-[#0B1033]" style={POPPINS}>
              {que === 'modulo' ? `Módulos de ${pila}` : que === 'proceso' ? `Procesos de ${pila}` : `Asignar a ${pila}`}
            </h2>
            <button type="button" onClick={onCerrar} aria-label="Cerrar" className="text-[#5B6382] hover:text-[#0B1033]"><X size={22} /></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-2">
            {que === '' ? (
              <ul className="divide-y divide-[#EEF1F7]">
                {opcion('Un módulo', 'Un tablero entero de la formación, con sus lecciones.', () => setQue('modulo'))}
                {opcion('Una tarea', 'Algo suelto: grabar un vídeo, revisar un texto…', onTarea)}
                {opcion('Un proceso', 'Que lo lea y marque «Lo he leído».', () => setQue('proceso'))}
                {opcion('Una clase', 'En el calendario se crea y se dice quién la da.', verCalendario)}
              </ul>
            ) : que === 'modulo' ? (
              !todo ? (
                <p className="py-6 text-[14px] text-[#5B6382]" data-cargando>Cargando los tableros…</p>
              ) : !cursos.length ? (
                <p className="py-6 text-[14.5px] text-[#3B4262]">Aún no hay tableros. Crea el primero en Tableros.</p>
              ) : (
                cursos.map((c) => (
                  <section key={c.id} className="py-2">
                    <h3 className="pt-1 text-[13px] font-semibold text-[#5B6382]">{c.nombre}</h3>
                    <ul>
                      {c.tableros.map((t) => {
                        const otros = (t.compartido_con || []).filter((x) => x.id !== persona.id).map((x) => x.nombre.split(' ')[0])
                        return marcar(t.id, t.titulo, suyos.has(t.id), () => modulo(t.id), otros.length ? `También lo tiene ${otros.join(', ')}` : '')
                      })}
                    </ul>
                  </section>
                ))
              )
            ) : !manual.length ? (
              <p className="py-6 text-[14.5px] text-[#3B4262]">Aún no hay procesos escritos.</p>
            ) : (
              <ul className="py-2">
                {manual.map((p) => marcar(p.id, p.titulo, !!p.asignados?.some((a) => a.id === persona.id), () => proceso(p), p.seccion))}
              </ul>
            )}
          </div>
          {que ? (
            <div className="flex justify-between gap-2 border-t border-[#EEF1F7] px-5 py-3.5">
              <button type="button" onClick={() => setQue('')} className="px-1 text-[14.5px] font-semibold text-[#3B4262]">Atrás</button>
              <button type="button" onClick={onCerrar} className="h-10 rounded-lg bg-[#0b2da0] px-5 text-[14.5px] font-semibold text-white">Listo</button>
            </div>
          ) : null}
        </div>
      </div>
    </EnElCuerpo>
  )
}

export default function LoQueToca({
  orgId, token, ruta, admin, manual, setManual, abrirProceso, verCalendario, proximaDe,
}: {
  orgId?: number
  token: string
  ruta: (p: string) => string
  admin: boolean
  manual: DocManual[]
  setManual: (d: DocManual[]) => void
  abrirProceso: (id: number) => void
  verCalendario: () => void
  /** La próxima clase de una persona («lunes 28 dic · 19:00»), o ''. */
  proximaDe: (nombre: string) => string
}) {
  const [d, setD] = useRecordado<HoyEquipo | null>('hoy-equipo', null)
  const [fallo, setFallo] = useState(false)
  const [abierta, setAbierta] = useState(0)
  const [asignar, setAsignar] = useState(0)
  const [tareaPara, setTareaPara] = useState(0)
  const [todo, setTodo] = useState<Todo | null>(null)
  const cargar = useCallback(() => {
    if (!orgId || !token) return
    getHoy(orgId, token).then((x) => { setD(x); setFallo(false) }).catch(() => setFallo(true))
  }, [orgId, token])
  useEffect(cargar, [cargar])

  if (!orgId) return null
  if (!d) {
    return fallo ? (
      <p className={`${TARJETA} mb-6 px-5 py-4 text-[14.5px] text-[#3B4262]`}>
        No se ha podido cargar lo que tienes que hacer. <button type="button" onClick={cargar} className="font-semibold text-[#0b2da0]">Reintentar</button>
      </p>
    ) : (
      <div className={`${TARJETA} mb-6 h-[132px] animate-pulse`} data-cargando />
    )
  }
  // Otro administrador sin nada puesto no hace falta en la lista.
  const equipo = (d.equipo || []).filter((p) => p.rol !== 'Dirección' || !vacio(p))
  const persona = equipo.find((p) => p.id === asignar)

  return (
    <div className="mb-7 space-y-7">
      {admin && vacio(d.yo) ? null : (
        <section>
          <h2 className="mb-2.5 text-[17px] font-bold text-[#0B1033]" style={POPPINS}>Lo que tienes que hacer</h2>
          <div className={TARJETA}>
            {vacio(d.yo) ? (
              <p className="px-5 py-5 text-[14.5px] leading-relaxed text-[#3B4262]">
                No tienes nada pendiente. Aquí te saldrán tu módulo, tus tareas y los procesos que tengas que leer; tus clases, justo debajo.
              </p>
            ) : (
              <Lista d={d.yo} ruta={ruta} abrirProceso={abrirProceso} />
            )}
          </div>
        </section>
      )}

      {admin && equipo.length ? (
        <section>
          <h2 className="text-[17px] font-bold text-[#0B1033]" style={POPPINS}>Quién tiene qué</h2>
          <p className="mb-2.5 mt-0.5 text-[14px] text-[#3B4262]">Toca a una persona para ver lo que le sale en su Hoy.</p>
          <ul className={`${TARJETA} divide-y divide-[#EEF1F7]`}>
            {equipo.map((p) => {
              const clase = proximaDe(p.nombre)
              const partes = [
                ...p.modulos.map((m) => `${m.titulo} (${m.hechas} de ${m.total})`),
                p.tareas.length ? cuantos(p.tareas.length, 'tarea', 'tareas') : '',
                p.procesos.length ? cuantos(p.procesos.length, 'proceso por leer', 'procesos por leer') : '',
                clase ? `Clase: ${clase}` : '',
              ].filter(Boolean)
              const ver = abierta === p.id
              return (
                <li key={p.id}>
                  <div className="flex items-start gap-3 px-4 sm:px-5 py-3.5">
                    <button type="button" aria-expanded={ver} onClick={() => setAbierta(ver ? 0 : p.id)} className="flex min-w-0 flex-1 items-start gap-3 text-left">
                      <AvatarPersona nombre={p.nombre} src={p.avatar ? mediaSrc(p.avatar) : null} size={36} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-[15.5px] font-semibold text-[#0B1033]">
                          {p.nombre}
                          <CaretDown size={13} weight="bold" className={`shrink-0 text-[#9AA3BA] transition-transform ${ver ? 'rotate-180' : ''}`} />
                        </span>
                        <span className={`block text-[13.5px] leading-snug ${partes.length ? 'text-[#3B4262]' : 'text-[#8A6A2A]'}`}>{partes.join(' · ') || 'Sin nada asignado'}</span>
                      </span>
                    </button>
                    <button type="button" onClick={() => setAsignar(p.id)} className="h-9 shrink-0 rounded-lg border border-[#DDE3EF] px-3.5 text-[14px] font-semibold text-[#0b2da0] hover:border-[#0b2da0]">
                      Asignar
                    </button>
                  </div>
                  {ver ? (
                    <div className="border-t border-[#EEF1F7] bg-[#F8FAFE] sm:pl-12">
                      {vacio(p) ? <p className="px-4 sm:px-5 py-3.5 text-[14px] text-[#3B4262]">{clase ? 'Solo le salen sus clases.' : `A ${p.nombre.split(' ')[0]} le sale vacío. Pulsa «Asignar».`}</p> : <Lista d={p} ruta={ruta} abrirProceso={abrirProceso} />}
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}

      {persona ? (
        <Asignar
          persona={persona}
          orgId={orgId}
          token={token}
          manual={manual}
          setManual={setManual}
          onHoy={setD}
          onTarea={() => {
            setAsignar(0)
            getTodo(orgId, token)
              .then((t) => { setTodo(t); setTareaPara(persona.id) })
              .catch((e) => toast.error(e?.message || 'No se han podido cargar los tableros'))
          }}
          verCalendario={verCalendario}
          onCerrar={() => setAsignar(0)}
          recargar={cargar}
        />
      ) : null}
      {tareaPara && todo ? (
        <NuevaTarea
          todo={todo}
          orgId={orgId}
          token={token}
          paraQuien={[tareaPara]}
          onCerrar={() => setTareaPara(0)}
          onHecha={() => { setTareaPara(0); cargar() }}
        />
      ) : null}
    </div>
  )
}
