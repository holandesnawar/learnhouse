'use client'
/**
 * Reuniones del equipo (28/12/2026). Usuario: «que la plataforma sea mejor para
 * trabajar en equipo: un calendario estilo meetings internos, propuestas de
 * reuniones, llegando por mail la hora propuesta, estilo Nextcloud».
 *
 * A la izquierda, lo que me toca contestar, las propuestas y las próximas; a la
 * derecha, el mes, con las clases en directo si se quieren ver. En el móvil, el
 * mes en pequeño y debajo el día elegido. `?r=<id>` abre una (campana y correos).
 *
 * Sale en Panel → Equipo → Reuniones y en el panel del closer. Servidor:
 * apps/api/src/services/equipo/reuniones.py.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { CaretLeft, CaretRight, Plus } from '@phosphor-icons/react'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import NoCargo from '@components/Objects/NoCargo'
import { ahoraNL, cuandoEs, cuantosFaltan, diaLargo, eventosDeReuniones, listas, mesDe, nombreMes, porDia, semanasDelMes, seEntraYa, sumaMeses, type EventoEquipo } from '@/lib/nawar/reuniones'
import { getReuniones, type DatosReuniones, type Reunion } from '@services/reuniones/reuniones'
import FichaReunion from './FichaReunion'
import NuevaReunion from './NuevaReunion'
import { POPPINS } from '../estilo'
import { useRecordado } from '@/lib/nawar/recordado'

const CLAVE_CLASES = 'nawar.reuniones.clases'
const DIAS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']
const FLECHA = 'inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#0B1033] hover:text-[#0b2da0]'

function Evento({ e, onAbrir }: { e: EventoEquipo; onAbrir: (r: Reunion) => void }) {
  const clase =
    e.tipo === 'reunion'
      ? 'bg-[#0b2da0] text-white'
      : e.tipo === 'propuesta'
        ? 'border border-dashed border-[#0b2da0] text-[#0b2da0]'
        : 'text-[#1F2440] hover:text-[#0b2da0]'
  const dentro = (
    <>
      {e.tipo === 'clase' ? <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: e.color }} /> : null}
      <span className="truncate">
        {e.hora ? <b className="mr-1 font-semibold tabular-nums">{e.hora}</b> : null}
        {e.titulo}
      </span>
    </>
  )
  const comun = `flex w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 py-[3px] text-left text-[12.5px] leading-snug ${clase}`
  const titulo = [e.hora, e.titulo, e.detalle].filter(Boolean).join(' · ')
  return e.href ? (
    <Link href={e.href} title={titulo} className={comun} onClick={(ev) => ev.stopPropagation()}>
      {dentro}
    </Link>
  ) : (
    <button
      type="button"
      title={titulo}
      className={comun}
      onClick={(ev) => {
        ev.stopPropagation()
        if (e.reunion) onAbrir(e.reunion)
      }}
    >
      {dentro}
    </button>
  )
}

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-1 text-[14px] font-semibold text-[#0B1033]">{titulo}</h2>
      <ul className="divide-y divide-[#EEF1F7]">{children}</ul>
    </section>
  )
}

function Fila({ r, detalle, entrar, onAbrir }: { r: Reunion; detalle: React.ReactNode; entrar?: boolean; onAbrir: () => void }) {
  return (
    <li className="flex items-center gap-2 py-2.5">
      <button onClick={onAbrir} className="group min-w-0 flex-1 text-left">
        <span className="block truncate text-[15px] font-semibold text-[#0B1033] group-hover:text-[#0b2da0]">{r.titulo}</span>
        <span className="block text-[13px] leading-snug text-[#3B4262] first-letter:uppercase">{detalle}</span>
      </button>
      {entrar ? (
        <a href={r.lugar} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg bg-[#0b2da0] px-3 py-1.5 text-[13px] font-semibold text-white">
          Entrar
        </a>
      ) : null}
    </li>
  )
}

export default function Reuniones({ clases = [], tieneClases = false }: { clases?: EventoEquipo[]; tieneClases?: boolean }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const [datos, setDatos] = useRecordado<DatosReuniones | null>('reuniones', null)
  const [error, setError] = useState('')
  const [ahora, setAhora] = useState(ahoraNL())
  const hoy = ahora.slice(0, 10)
  const [mes, setMes] = useState(mesDe(hoy))
  const [dia, setDia] = useState(hoy)
  const [abierta, setAbierta] = useState<number | null>(() => (typeof window === 'undefined' ? null : Number(new URLSearchParams(window.location.search).get('r')) || null))
  const [ventana, setVentana] = useState<{ dia?: string; editar?: Reunion } | null>(null)
  const [entero, setEntero] = useState('')
  const [verClases, setVerClases] = useState(() => {
    try {
      return localStorage.getItem(CLAVE_CLASES) !== '0'
    } catch {
      return true
    }
  })

  const cargar = useCallback(() => {
    if (!org?.id || !token) return
    getReuniones(org.id, token)
      .then((d) => {
        setDatos(d)
        setError('')
      })
      .catch((e) => setError(e?.message || 'No se han podido cargar las reuniones'))
  }, [org?.id, token])
  useEffect(() => {
    cargar()
    // Las respuestas de los demás, sin tener que recargar.
    const t = setInterval(() => {
      if (document.hidden) return
      setAhora(ahoraNL())
      cargar()
    }, 60000)
    return () => clearInterval(t)
  }, [cargar])

  const reuniones = useMemo(() => datos?.reuniones || [], [datos])
  const dias = useMemo(() => porDia([...eventosDeReuniones(reuniones), ...(verClases ? clases : [])]), [reuniones, clases, verClases])
  const l = useMemo(() => listas(reuniones, ahora), [reuniones, ahora])
  const una = reuniones.find((r) => r.id === abierta)
  const poner = (r: Reunion) => setDatos((d) => (d ? { ...d, reuniones: d.reuniones.some((x) => x.id === r.id) ? d.reuniones.map((x) => (x.id === r.id ? r : x)) : [...d.reuniones, r] } : d))
  const abrir = (r: Reunion) => setAbierta(r.id)
  const irAlDia = (d: string) => {
    setDia(d)
    setMes(mesDe(d))
  }

  if (error && !datos) return <NoCargo texto="No se han podido cargar las reuniones" onReintentar={cargar} />
  const delDia = dias[dia] || []

  return (
    <div className="grid items-start gap-x-10 gap-y-7 lg:grid-cols-[270px_minmax(0,1fr)]">
      <aside className="space-y-6">
        <button onClick={() => setVentana({})} disabled={!datos} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#0b2da0] px-5 text-[15px] font-semibold text-white disabled:opacity-60">
          <Plus size={17} weight="bold" /> Nueva reunión
        </button>
        {l.teToca.length ? (
          <Bloque titulo="Falta tu respuesta">
            {l.teToca.map((r) => (
              <Fila key={r.id} r={r} onAbrir={() => abrir(r)} entrar={seEntraYa(r, ahora)} detalle={r.estado === 'propuesta' ? (r.opciones.length === 1 ? `${r.creado_por.split(' ')[0]} propone el ${cuandoEs(r.opciones[0].inicio, r.duracion)}` : `${r.creado_por.split(' ')[0]} propone ${r.opciones.length} horas`) : `¿Vienes? ${cuandoEs(r.inicio, r.duracion)}`} />
            ))}
          </Bloque>
        ) : null}
        {l.propuestas.length ? (
          <Bloque titulo="Esperando respuesta">
            {l.propuestas.map((r) => {
              const f = cuantosFaltan(r)
              return <Fila key={r.id} r={r} onAbrir={() => abrir(r)} detalle={r.personas.some((p) => p.propone) ? `${r.personas.find((p) => p.propone)!.nombre.split(' ')[0]} propone otra hora` : f ? `Han contestado ${r.personas.length - f} de ${r.personas.length}` : r.puedo ? r.opciones.length === 1 ? 'Han contestado todos y alguien no puede' : 'Han contestado todos: elige la hora' : 'Han contestado todos'} />
            })}
          </Bloque>
        ) : null}
        {l.proximas.length || !l.teToca.length ? (
        <Bloque titulo="Próximas">
          {l.proximas.slice(0, 6).map((r) => (
            <Fila key={r.id} r={r} onAbrir={() => abrir(r)} entrar={seEntraYa(r, ahora)} detalle={r.inicio.startsWith(hoy) ? `Hoy a las ${r.inicio.slice(11, 16)}` : cuandoEs(r.inicio, r.duracion)} />
          ))}
          {datos && !l.proximas.length ? <li className="py-2 text-[14px] text-[#3B4262]">No hay ninguna.</li> : null}
        </Bloque>
        ) : null}
      </aside>

      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-2">
          <h2 className="mr-1 text-[20px] font-bold text-[#0B1033] first-letter:uppercase" style={POPPINS}>
            {nombreMes(mes)}
          </h2>
          <button onClick={() => setMes(sumaMeses(mes, -1))} aria-label="Mes anterior" className={FLECHA}>
            <CaretLeft size={18} weight="bold" />
          </button>
          <button onClick={() => setMes(sumaMeses(mes, 1))} aria-label="Mes siguiente" className={FLECHA}>
            <CaretRight size={18} weight="bold" />
          </button>
          <button onClick={() => irAlDia(hoy)} className="h-9 rounded-lg border border-[#DDE3EF] px-3.5 text-[14px] font-semibold text-[#0B1033] hover:border-[#0b2da0] hover:text-[#0b2da0]">
            Hoy
          </button>
          {tieneClases ? (
            <label className="ml-auto flex cursor-pointer select-none items-center gap-2 text-[14px] text-[#0B1033]">
              <input
                type="checkbox"
                checked={verClases}
                className="h-4 w-4 accent-[#0b2da0]"
                onChange={(e) => {
                  setVerClases(e.target.checked)
                  try {
                    localStorage.setItem(CLAVE_CLASES, e.target.checked ? '1' : '0')
                  } catch {}
                }}
              />
              Ver también las clases
            </label>
          ) : null}
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#E4E8F2] bg-white">
          <div className="grid grid-cols-7 border-b border-[#E4E8F2]">
            {DIAS.map((d) => (
              <span key={d} className="py-2 text-center text-[12.5px] font-semibold text-[#3B4262]">
                {d}
              </span>
            ))}
          </div>
          {semanasDelMes(mes).map((s, i) => (
            <div key={s[0]} className={`grid grid-cols-7 ${i ? 'border-t border-[#EEF1F7]' : ''}`}>
              {s.map((d, j) => {
                const ev = dias[d] || []
                const fuera = mesDe(d) !== mes
                const todos = entero === d
                const caben = ev.length > 3 && !todos ? 2 : ev.length
                return (
                  <div
                    key={d}
                    onClick={() => {
                      setDia(d)
                      if (window.innerWidth >= 768 && d >= hoy) setVentana({ dia: d })
                    }}
                    className={`group min-w-0 cursor-pointer px-1 pb-1.5 pt-1.5 md:min-h-[106px] md:px-1.5 ${j ? 'border-l border-[#EEF1F7]' : ''} ${fuera ? 'bg-[#FAFBFD]' : ''}`}
                  >
                    <span className="flex items-center justify-center md:justify-between">
                      <button
                        type="button"
                        aria-label={diaLargo(d)}
                        aria-pressed={dia === d}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-[14px] tabular-nums md:h-7 md:w-7 md:text-[13px] ${d === hoy ? 'bg-[#0b2da0] font-semibold text-white' : dia === d ? 'font-semibold text-[#0b2da0] max-md:ring-2 max-md:ring-[#0b2da0]' : fuera ? 'text-[#8A91AD]' : 'text-[#0B1033]'}`}
                      >
                        {Number(d.slice(8))}
                      </button>
                      {d >= hoy ? <Plus size={14} weight="bold" className="hidden text-[#0b2da0] opacity-0 group-hover:opacity-100 md:block" aria-hidden /> : null}
                    </span>
                    <span className="mt-1 hidden flex-col gap-1 md:flex">
                      {ev.slice(0, caben).map((e) => (
                        <Evento key={e.id} e={e} onAbrir={abrir} />
                      ))}
                      {ev.length > caben ? (
                        <button
                          type="button"
                          onClick={(x) => {
                            x.stopPropagation()
                            setEntero(d)
                          }}
                          className="px-1.5 text-left text-[12.5px] font-semibold text-[#0b2da0]"
                        >
                          {ev.length - caben} más
                        </button>
                      ) : null}
                    </span>
                    <span className="mt-1 flex h-1.5 justify-center gap-0.5 md:hidden">
                      {ev.slice(0, 3).map((e) => (
                        <span key={e.id} className="h-1.5 w-1.5 rounded-full" style={{ background: e.tipo === 'clase' ? e.color : e.tipo === 'reunion' ? '#0b2da0' : '#8CA2E6' }} />
                      ))}
                    </span>
                  </div>
                )
              })}
            </div>
          ))}
        </div>

        <div className="mt-4 md:hidden">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-[#0B1033] first-letter:uppercase">{dia === hoy ? 'Hoy' : diaLargo(dia)}</h3>
            {dia >= hoy ? (
              <button onClick={() => setVentana({ dia })} className="text-[14px] font-semibold text-[#0b2da0]">
                Añadir
              </button>
            ) : null}
          </div>
          {delDia.length ? (
            <div className="space-y-1.5 [&>*]:!py-2 [&>*]:!px-3 [&>*]:!text-[14.5px]">
              {delDia.map((e) => (
                <Evento key={e.id} e={e} onAbrir={abrir} />
              ))}
            </div>
          ) : (
            <p className="text-[14px] text-[#3B4262]">No hay nada ese día.</p>
          )}
        </div>
      </div>

      {una ? (
        <FichaReunion
          r={una}
          orgId={org.id}
          token={token}
          equipo={datos?.equipo || []}
          ahora={ahora}
          onCambio={(r) => {
            poner(r)
            // Al elegir la hora, el calendario se va a ese día.
            if (r.estado === 'confirmada' && una.estado === 'propuesta') irAlDia(r.inicio.slice(0, 10))
          }}
          onEditar={() => setVentana({ editar: una })}
          onCancelada={() => {
            setAbierta(null)
            setDatos((d) => (d ? { ...d, reuniones: d.reuniones.filter((x) => x.id !== una.id) } : d))
          }}
          onCerrar={() => setAbierta(null)}
        />
      ) : null}
      {ventana && datos ? (
        <NuevaReunion
          orgId={org.id}
          token={token}
          equipo={datos.equipo}
          yo={datos.yo.id}
          lugarHabitual={datos.lugar_habitual}
          dia={ventana.dia}
          editar={ventana.editar}
          onCerrar={() => setVentana(null)}
          onHecho={(r) => {
            poner(r)
            setVentana(null)
            setAbierta(r.id)
            irAlDia((r.inicio || r.opciones[0]?.inicio || hoy).slice(0, 10))
          }}
        />
      ) : null}
    </div>
  )
}
