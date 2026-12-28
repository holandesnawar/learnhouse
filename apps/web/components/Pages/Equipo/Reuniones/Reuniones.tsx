'use client'
/**
 * Reuniones del equipo (28/12/2026). Usuario: «que la plataforma sea mejor para
 * trabajar en equipo: un calendario estilo meetings internos, propuestas de
 * reuniones, llegando por mail la hora propuesta, estilo Nextcloud»; y de la
 * primera versión (solo el mes): «un poco cutre».
 *
 * Arriba, lo que me toca contestar. Debajo, la semana con sus horas (o el mes),
 * con las clases en directo si se quieren ver, y al lado las próximas y un mes
 * pequeño para saltar. En el móvil, el mes en pequeño y el día elegido.
 * `?r=<id>` abre una (campana y correos).
 *
 * Sale en Panel → Equipo → Reuniones y en el panel del closer. Servidor:
 * apps/api/src/services/equipo/reuniones.py.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { CaretLeft, CaretRight, Plus } from '@phosphor-icons/react'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import NoCargo from '@components/Objects/NoCargo'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { ahoraNL, cuandoEs, cuantosFaltan, diaCercano, eventosDeReuniones, horaDe, horaFin, listas, mesDe, nombreMes, nombreSemana, porDia, semanaDe, seEntraYa, sumaDias, sumaMeses, type EventoEquipo } from '@/lib/nawar/reuniones'
import { getReuniones, type DatosReuniones, type Reunion } from '@services/reuniones/reuniones'
import FichaReunion from './FichaReunion'
import NuevaReunion from './NuevaReunion'
import SemanaHoras from './SemanaHoras'
import MesReuniones, { Evento, MesMini } from './MesReuniones'
import { Caras, fotoDe } from './piezas'
import { POPPINS } from '../estilo'
import { useRecordado } from '@/lib/nawar/recordado'

const CLAVE_CLASES = 'nawar.reuniones.clases'
const CLAVE_VISTA = 'nawar.reuniones.vista'
const FLECHA = 'inline-flex h-9 w-8 items-center justify-center text-[#0B1033] hover:text-[#0b2da0]'
const TITULO = 'text-[15px] font-semibold text-[#0B1033]'
const TARJETA = 'rounded-2xl border border-[#E1E6F1] bg-white'
const guardar = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v)
  } catch {}
}
const leer = (k: string) => {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
const pila = (n: string) => n.split(' ')[0]

/** En qué va una propuesta que no espera por mí. */
function comoVa(r: Reunion): string {
  const f = cuantosFaltan(r)
  const otra = r.personas.find((p) => p.propone)
  if (otra) return `${pila(otra.nombre)} propone otra hora`
  if (f) return `Han contestado ${r.personas.length - f} de ${r.personas.length}`
  if (!r.puedo) return 'Han contestado todos'
  return r.opciones.length === 1 ? 'Han contestado todos y alguien no puede' : 'Han contestado todos: elige la hora'
}

export default function Reuniones({ clases = [], tieneClases = false }: { clases?: EventoEquipo[]; tieneClases?: boolean }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const [datos, setDatos] = useRecordado<DatosReuniones | null>('reuniones', null)
  const [error, setError] = useState('')
  const [ahora, setAhora] = useState(ahoraNL())
  const hoy = ahora.slice(0, 10)
  const [dia, setDia] = useState(hoy)
  const [vista, setVista] = useState<'semana' | 'mes'>(() => (leer(CLAVE_VISTA) === 'mes' ? 'mes' : 'semana'))
  const [abierta, setAbierta] = useState<number | null>(() => (typeof window === 'undefined' ? null : Number(new URLSearchParams(window.location.search).get('r')) || null))
  const [ventana, setVentana] = useState<{ dia?: string; hora?: string; editar?: Reunion } | null>(null)
  const [verClases, setVerClases] = useState(() => leer(CLAVE_CLASES) !== '0')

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
  // Un aviso tocado con esta página ya abierta solo cambia la dirección.
  useEffect(() => {
    const mirar = () => {
      const r = Number(new URLSearchParams(window.location.search).get('r'))
      if (r) setAbierta(r)
    }
    window.addEventListener('nawar-vista', mirar)
    return () => window.removeEventListener('nawar-vista', mirar)
  }, [])

  const reuniones = useMemo(() => datos?.reuniones || [], [datos])
  const dias = useMemo(() => porDia([...eventosDeReuniones(reuniones), ...(verClases ? clases : [])]), [reuniones, clases, verClases])
  const l = useMemo(() => listas(reuniones, ahora), [reuniones, ahora])
  const una = reuniones.find((r) => r.id === abierta)
  const poner = (r: Reunion) => setDatos((d) => (d ? { ...d, reuniones: d.reuniones.some((x) => x.id === r.id) ? d.reuniones.map((x) => (x.id === r.id ? r : x)) : [...d.reuniones, r] } : d))
  const abrir = (r: Reunion) => setAbierta(r.id)
  const mes = mesDe(dia)
  const semana = semanaDe(dia)
  const equipo = datos?.equipo || []
  const elegirVista = (v: 'semana' | 'mes') => {
    setVista(v)
    guardar(CLAVE_VISTA, v)
  }
  const mover = (n: number) => {
    if (vista === 'semana') return setDia(sumaDias(dia, 7 * n))
    moverMes(n)
  }
  const moverMes = (n: number) => {
    const m = sumaMeses(mes, n)
    setDia(m === mesDe(hoy) ? hoy : `${m}-01`)
  }

  if (error && !datos) return <NoCargo texto="No se han podido cargar las reuniones" onReintentar={cargar} />
  const delDia = dias[dia] || []
  const proximas = l.proximas.slice(0, 8)
  const fechas = [...new Set(proximas.map((r) => r.inicio.slice(0, 10)))]

  return (
    <div className="@container space-y-5">
      {l.teToca.length ? (
        <section className={`${TARJETA} divide-y divide-[#EEF1F7] px-4 sm:px-5`} aria-label="Falta tu respuesta">
          {l.teToca.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-x-4 gap-y-2.5 py-3.5">
              <AvatarPersona nombre={r.creado_por} src={fotoDe(equipo, r.creado_por_id)} size={38} />
              <button onClick={() => abrir(r)} className="group min-w-0 flex-1 basis-[220px] text-left">
                <span className="block text-[15.5px] font-semibold leading-snug text-[#0B1033] group-hover:text-[#0b2da0]">{r.titulo}</span>
                <span className="block text-[14px] leading-snug text-[#3B4262]">
                  {r.estado === 'confirmada' ? `¿Vienes el ${cuandoEs(r.inicio, r.duracion)}?` : r.opciones.length === 1 ? `${pila(r.creado_por)} propone el ${cuandoEs(r.opciones[0].inicio, r.duracion)}` : `${pila(r.creado_por)} propone ${r.opciones.length} horas`}
                </span>
              </button>
              <span className="flex items-center gap-3">
                {seEntraYa(r, ahora) ? (
                  <a href={r.lugar} target="_blank" rel="noreferrer" className="text-[14px] font-semibold text-[#0b2da0]">
                    Entrar
                  </a>
                ) : null}
                <button onClick={() => abrir(r)} className="h-10 rounded-lg bg-[#0b2da0] px-4 text-[14px] font-semibold text-white">
                  Contestar
                </button>
              </span>
            </div>
          ))}
        </section>
      ) : null}

      <div className="grid items-start gap-6 @5xl:grid-cols-[minmax(0,1fr)_264px]">
        <div className="min-w-0">
          <div className="mb-3.5 flex flex-wrap items-center gap-x-3 gap-y-2.5">
            <span className="-ml-1.5 flex items-center">
              <button onClick={() => mover(-1)} aria-label={vista === 'semana' ? 'Semana anterior' : 'Mes anterior'} className={`${FLECHA} max-md:hidden`}>
                <CaretLeft size={18} weight="bold" />
              </button>
              <button onClick={() => mover(1)} aria-label={vista === 'semana' ? 'Semana siguiente' : 'Mes siguiente'} className={`${FLECHA} max-md:hidden`}>
                <CaretRight size={18} weight="bold" />
              </button>
              <button onClick={() => moverMes(-1)} aria-label="Mes anterior" className={`${FLECHA} md:hidden`}>
                <CaretLeft size={18} weight="bold" />
              </button>
              <button onClick={() => moverMes(1)} aria-label="Mes siguiente" className={`${FLECHA} md:hidden`}>
                <CaretRight size={18} weight="bold" />
              </button>
            </span>
            <h2 className="text-[20px] font-semibold text-[#0B1033]" style={POPPINS}>
              <span className="hidden md:inline">{vista === 'semana' ? nombreSemana(semana) : nombreMes(mes).replace(/^./, (c) => c.toUpperCase())}</span>
              <span className="md:hidden">{nombreMes(mes).replace(/^./, (c) => c.toUpperCase())}</span>
            </h2>
            {dia !== hoy ? (
              <button onClick={() => setDia(hoy)} className="text-[14px] font-semibold text-[#0b2da0]">
                Hoy
              </button>
            ) : null}
            <span className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2">
              {tieneClases ? (
                <button
                  type="button"
                  role="switch"
                  aria-checked={verClases}
                  onClick={() => {
                    guardar(CLAVE_CLASES, verClases ? '0' : '1')
                    setVerClases(!verClases)
                  }}
                  className="inline-flex h-9 items-center gap-2 text-[14px] text-[#0B1033]"
                >
                  <span className={`relative h-5 w-9 rounded-full transition-colors ${verClases ? 'bg-[#0b2da0]' : 'bg-[#C9D0E0]'}`}>
                    <span className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${verClases ? 'translate-x-4' : ''}`} />
                  </span>
                  Clases
                </button>
              ) : null}
              <span className="hidden rounded-lg border border-[#DDE3EF] bg-white p-0.5 md:inline-flex">
                {(['semana', 'mes'] as const).map((v) => (
                  <button key={v} type="button" aria-pressed={vista === v} onClick={() => elegirVista(v)} className={`h-8 rounded-md px-3.5 text-[14px] font-semibold ${vista === v ? 'bg-[#0b2da0] text-white' : 'text-[#0B1033] hover:text-[#0b2da0]'}`}>
                    {v === 'semana' ? 'Semana' : 'Mes'}
                  </button>
                ))}
              </span>
              <button onClick={() => setVentana({})} disabled={!datos} className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0b2da0] px-4 text-[14.5px] font-semibold text-white disabled:opacity-60">
                <Plus size={16} weight="bold" /> Nueva reunión
              </button>
            </span>
          </div>

          <div className="hidden md:block">
            {vista === 'semana' ? (
              <SemanaHoras semana={semana} dias={dias} ahora={ahora} equipo={equipo} onAbrir={abrir} onHueco={(d, hora) => setVentana({ dia: d, hora })} />
            ) : (
              <MesReuniones mes={mes} dias={dias} hoy={hoy} onAbrir={abrir} onDia={(d) => setVentana({ dia: d })} />
            )}
          </div>

          <div className="md:hidden">
            <div className={`${TARJETA} px-2 pb-2 pt-3`}>
              <MesMini mes={mes} dias={dias} hoy={hoy} dia={dia} onDia={setDia} />
            </div>
            <div className="mb-2 mt-5 flex items-center justify-between">
              <h3 className={`${TITULO} first-letter:uppercase`}>{diaCercano(dia, hoy)}</h3>
              {dia >= hoy ? (
                <button onClick={() => setVentana({ dia })} className="text-[14px] font-semibold text-[#0b2da0]">
                  Añadir
                </button>
              ) : null}
            </div>
            {delDia.length ? (
              <div className="space-y-2 [&>*]:!px-3.5 [&>*]:!py-2.5 [&>*]:!text-[15px]">
                {delDia.map((e) => (
                  <Evento key={e.id} e={e} onAbrir={abrir} />
                ))}
              </div>
            ) : (
              <p className="text-[14.5px] text-[#3B4262]">No hay nada ese día.</p>
            )}
          </div>
        </div>

        <aside className="grid gap-6 @2xl:grid-cols-2 @5xl:sticky @5xl:top-20 @5xl:grid-cols-1">
          {vista === 'semana' ? (
            <div className={`${TARJETA} hidden px-3 pb-2.5 pt-3 md:block`}>
              <div className="mb-2 flex items-center justify-between pl-1.5">
                <span className={TITULO}>{nombreMes(mes).replace(/^./, (c) => c.toUpperCase())}</span>
                <span className="flex">
                  <button onClick={() => moverMes(-1)} aria-label="Mes anterior" className={`${FLECHA} !h-7 !w-7`}>
                    <CaretLeft size={15} weight="bold" />
                  </button>
                  <button onClick={() => moverMes(1)} aria-label="Mes siguiente" className={`${FLECHA} !h-7 !w-7`}>
                    <CaretRight size={15} weight="bold" />
                  </button>
                </span>
              </div>
              <MesMini mes={mes} dias={dias} hoy={hoy} dia={dia} semana={semana} onDia={setDia} />
            </div>
          ) : null}

          <div className="space-y-6">
            <section>
              <h3 className={TITULO}>Próximas</h3>
              {fechas.map((f) => (
                <div key={f} className="mt-3">
                  <p className="text-[13.5px] text-[#3B4262] first-letter:uppercase">{diaCercano(f, hoy)}</p>
                  {proximas
                    .filter((r) => r.inicio.startsWith(f))
                    .map((r) => (
                      <div key={r.id} className="mt-1.5 flex items-center gap-3">
                        <button onClick={() => abrir(r)} className="group min-w-0 flex-1 border-l-[3px] border-[#0b2da0] pl-3 text-left">
                          <span className="block text-[15px] font-semibold leading-snug text-[#0B1033] group-hover:text-[#0b2da0]">{r.titulo}</span>
                          <span className="block text-[13.5px] tabular-nums text-[#3B4262]">
                            {horaDe(r.inicio)} a {horaFin(r.inicio, r.duracion)}
                          </span>
                        </button>
                        {seEntraYa(r, ahora) ? (
                          <a href={r.lugar} target="_blank" rel="noreferrer" className="shrink-0 rounded-lg bg-[#0b2da0] px-3 py-1.5 text-[13.5px] font-semibold text-white">
                            Entrar
                          </a>
                        ) : (
                          <Caras r={r} equipo={equipo} max={3} />
                        )}
                      </div>
                    ))}
                </div>
              ))}
              {datos && !fechas.length ? <p className="mt-1.5 text-[14px] text-[#3B4262]">Ninguna confirmada.</p> : null}
            </section>
            {l.propuestas.length ? (
              <section>
                <h3 className={TITULO}>Esperando respuesta</h3>
                {l.propuestas.map((r) => (
                  <button key={r.id} onClick={() => abrir(r)} className="group mt-2.5 flex w-full items-center gap-3 text-left">
                    <span className="min-w-0 flex-1 border-l-[3px] border-dashed border-[#0b2da0] pl-3">
                      <span className="block text-[15px] font-semibold leading-snug text-[#0B1033] group-hover:text-[#0b2da0]">{r.titulo}</span>
                      <span className="block text-[13.5px] leading-snug text-[#3B4262]">{comoVa(r)}</span>
                    </span>
                    <Caras r={r} equipo={equipo} max={3} />
                  </button>
                ))}
              </section>
            ) : null}
          </div>
        </aside>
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
            if (r.estado === 'confirmada' && una.estado === 'propuesta') setDia(r.inicio.slice(0, 10))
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
          hora={ventana.hora}
          editar={ventana.editar}
          onCerrar={() => setVentana(null)}
          onHecho={(r) => {
            poner(r)
            setVentana(null)
            setAbierta(r.id)
            setDia((r.inicio || r.opciones[0]?.inicio || hoy).slice(0, 10))
          }}
        />
      ) : null}
    </div>
  )
}
