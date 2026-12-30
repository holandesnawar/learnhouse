'use client'
/**
 * Temas de clase (25/12/2026): UN tema por semana para la Masterclass, el Spreek
 * Club y las Conversatieles. Pedido: «qué temas ver, cuáles fueron vistos,
 * cuáles no… tener temas con antelación para estar preparado».
 *
 * - **Próximas semanas**: el plan. «Proponer» rellena las vacías con lo que no se
 *   ha visto; no se guarda hasta aceptarlo.
 * - **Banco**: cada tema con la última vez que se dio en cada clase.
 * - **Lo que se ha visto**: las clases dadas; si una no se reconoce, «Es este tema».
 * - **La rueda** (30/12/2026, en pruebas, `Rueda.tsx`): 16 semanas que se repiten,
 *   cada una con su tarea. Solo la ve quien está en pruebas.
 *
 * Lo ve todo el equipo; el plan lo lleva la dirección. Servidor:
 * apps/api/src/services/temas/temas.py.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import toast from 'react-hot-toast'
import { Check, Loader2, Plus, Sparkles } from 'lucide-react'
import { cuandoEs, fechaCorta, lunesDe, sumar } from '@/lib/nawar/planificador'
import { crearTema, getTemas, ponerEnLasClases, ponerSemanas, proponerTemas, unirTema, type PaginaTemas, type Propuesta, type SemanaTema, type Tema } from '@services/temas/temas'
import { POPPINS } from '../estilo'
import { rangoSemana } from '../TemaSemana'
import FichaTema from './FichaTema'
import Rueda from './Rueda'
import { useEnPruebas } from '@services/novedades/novedades'
import { useRecordado } from '@/lib/nawar/recordado'

type Parte = 'plan' | 'banco' | 'visto' | 'rueda'
const AZUL = 'inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#0b2da0] text-white text-[13.5px] font-semibold hover:bg-[#0a2690] disabled:opacity-60'
const BLANCO = 'inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#DDE3EF] bg-white text-[13.5px] font-semibold text-[#0b2da0] hover:border-[#0b2da0] disabled:opacity-60'
const nl = (t: Tema) => t.titulo_nl || t.titulo
const es = (t: Tema) => (t.titulo_nl && t.titulo !== t.titulo_nl ? t.titulo : '')

/** Los temas para elegir, los que no se han visto primero. */
function Elegir({ temas, valor, onChange, vacio, nuevo }: { temas: Tema[]; valor: number; onChange: (id: number) => void; vacio: string; nuevo?: () => void }) {
  const usables = temas.filter((t) => !t.estado || t.id === valor)
  const grupo = (titulo: string, lista: Tema[]) =>
    lista.length ? (
      <optgroup label={titulo}>
        {lista.map((t) => (
          <option key={t.id} value={t.id}>
            {nl(t)}
            {es(t) ? ` · ${es(t)}` : ''}
          </option>
        ))}
      </optgroup>
    ) : null
  return (
    <select value={valor || ''} onChange={(e) => (e.target.value === 'nuevo' ? nuevo?.() : onChange(Number(e.target.value) || 0))} className="max-w-full h-9 rounded-lg border border-[#DDE3EF] bg-white px-2 text-[13.5px] text-[#0B1033] outline-none focus:border-[#0b2da0]">
      <option value="">{vacio}</option>
      {nuevo ? <option value="nuevo">Ninguno: guardarlo como tema nuevo</option> : null}
      {grupo('Sin ver', usables.filter((t) => !t.visto.ultima))}
      {grupo('Ya se han visto', usables.filter((t) => t.visto.ultima))}
    </select>
  )
}

export default function TemasClase({ orgId, token, yo, abrir, ruta }: { orgId: number; token: string; yo: number; abrir?: number | null; ruta: (p: string) => string }) {
  const [datos, setDatos] = useRecordado<PaginaTemas | null>('temas', null)
  const [error, setError] = useState('')
  const [parte, setParte] = useState<Parte>('plan')
  const [abierto, setAbierto] = useState<number | 'nuevo' | null>(abrir || null)
  const [propuesta, setPropuesta] = useState<Record<string, Propuesta>>({})
  const [ocupado, setOcupado] = useState(false)
  const [filtro, setFiltro] = useState<'todos' | 'sin-ver' | 'vistos' | 'por-preparar' | 'propuestos' | 'archivados'>('todos')
  const [cambiando, setCambiando] = useState('')
  const enPruebas = useEnPruebas()

  const cargar = useCallback(async () => {
    if (!orgId || !token) return
    try {
      setDatos(await getTemas(orgId, token))
      setError('')
    } catch (e: any) {
      setError(e?.message || 'No se han podido cargar los temas')
    }
  }, [orgId, token])
  useEffect(() => {
    void cargar()
  }, [cargar])

  const puesto = useCallback((t: Tema) => {
    setDatos((d) => (d ? { ...d, temas: d.temas.some((x) => x.id === t.id) ? d.temas.map((x) => (x.id === t.id ? t : x)) : [...d.temas, t] } : d))
    setAbierto((a) => (a === 'nuevo' ? t.id : a))
  }, [])
  const cerrar = useCallback(() => setAbierto(null), [])
  const hacer = useCallback(
    async (que: () => Promise<unknown>, bien?: string) => {
      setOcupado(true)
      try {
        await que()
        if (bien) toast.success(bien)
        await cargar()
      } catch (e: any) {
        toast.error(e?.message || 'No se ha podido')
      }
      setOcupado(false)
    },
    [cargar]
  )
  const programar = useCallback((semana: string, tema_id: number) => hacer(() => ponerSemanas(orgId, [{ semana, tema_id }], token), 'Puesto'), [hacer, orgId, token])

  const porId = useMemo(() => new Map((datos?.temas || []).map((t) => [t.id, t])), [datos?.temas])

  if (error && !datos)
    return (
      <p className="text-[14px] text-red-700">
        {error}{' '}
        <button onClick={cargar} className="font-semibold underline">
          Reintentar
        </button>
      </p>
    )
  if (!datos)
    return (
      <p className="flex items-center gap-2 text-[14px] text-[#6B7393]" data-cargando>
        <Loader2 size={15} className="animate-spin" /> Cargando los temas…
      </p>
    )

  const { admin } = datos
  const activos = datos.temas.filter((t) => !t.estado)
  const vistos = activos.filter((t) => t.visto.ultima)
  const propuestos = datos.temas.filter((t) => t.estado === 'propuesto')
  const lista = Object.values(propuesta)
  const tema = typeof abierto === 'number' ? porId.get(abierto) || null : null
  const conTema = datos.semanas.filter((s) => s.tema && s.semana > lunesDe(datos.hoy)).length

  const proponer = async () => {
    setOcupado(true)
    try {
      const { semanas } = await proponerTemas(orgId, 8, token)
      if (!semanas.length) toast('Las próximas ocho semanas ya tienen tema')
      setPropuesta(Object.fromEntries(semanas.map((s) => [s.semana, s])))
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido')
    }
    setOcupado(false)
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-[#E4E8F2]">
        {(
          [
            ['plan', 'Próximas semanas'],
            ['banco', `Banco de temas · ${activos.length}`],
            ['visto', 'Lo que se ha visto'],
            ...(enPruebas ? [['rueda', 'La rueda · en pruebas']] : []),
          ] as [Parte, string][]
        ).map(([id, nombre]) => (
          <button key={id} onClick={() => setParte(id)} className={`h-10 -mb-px border-b-2 text-[14.5px] font-semibold ${parte === id ? 'border-[#0b2da0] text-[#0b2da0]' : 'border-transparent text-[#5B6382] hover:text-[#0B1033]'}`}>
            {nombre}
          </button>
        ))}
        <span className="flex-1" />
        <button onClick={() => setAbierto('nuevo')} className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-[#0b2da0] hover:underline">
          <Plus size={15} /> {admin ? 'Tema nuevo' : 'Proponer un tema'}
        </button>
      </div>

      {parte === 'plan' ? (
        <div className="mt-5">
          <div className="flex flex-wrap items-center gap-3">
            <p className="flex-1 min-w-[240px] text-[14.5px] text-[#0B1033]">
              {conTema ? `Hay tema para ${conTema} de las próximas semanas.` : 'Todavía no hay temas puestos para las próximas semanas.'} Se han visto {vistos.length} de {activos.length}.
            </p>
            {admin ? (
              lista.length ? (
                <>
                  <button
                    disabled={ocupado}
                    onClick={() =>
                      hacer(async () => {
                        await ponerSemanas(orgId, lista.map((p) => ({ semana: p.semana, tema_id: p.tema_id })), token)
                        setPropuesta({})
                      }, 'Temas guardados. Ya salen en la sala de profesores.')
                    }
                    className={AZUL}
                  >
                    <Check size={15} /> Guardar estos {lista.length}
                  </button>
                  <button onClick={() => setPropuesta({})} className={BLANCO}>
                    Descartar
                  </button>
                </>
              ) : (
                <button onClick={proponer} disabled={ocupado} className={AZUL}>
                  <Sparkles size={15} /> Proponer las próximas 8 semanas
                </button>
              )
            ) : null}
          </div>

          <ul className="mt-4">
            {datos.semanas.map((s) => (
              <FilaSemana
                key={s.semana}
                s={s}
                datos={datos}
                tema={porId.get(propuesta[s.semana]?.tema_id || s.tema_id) || null}
                propuesta={propuesta[s.semana]}
                cambiando={cambiando === s.semana}
                ocupado={ocupado}
                ruta={ruta}
                abrir={setAbierto}
                onCambiar={() => setCambiando((x) => (x === s.semana ? '' : s.semana))}
                onElegir={(id) => {
                  if (propuesta[s.semana]) {
                    setPropuesta((p) => {
                      const { [s.semana]: suya, ...resto } = p
                      return id ? { ...resto, [s.semana]: { ...suya, tema_id: id, motivo: 'Elegido por ti' } } : resto
                    })
                    return
                  }
                  setCambiando('')
                  void hacer(() => ponerSemanas(orgId, [{ semana: s.semana, tema_id: id }], token), id ? 'Puesto' : 'Quitado')
                }}
                onEnClases={() =>
                  hacer(async () => {
                    const { clases } = await ponerEnLasClases(orgId, s.semana, token)
                    toast.success(`Puesto en ${clases} ${clases === 1 ? 'clase' : 'clases'}`)
                  })
                }
              />
            ))}
          </ul>
        </div>
      ) : null}

      {parte === 'banco' ? (
        <div className="mt-5">
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {(
              [
                ['todos', 'Todos', activos.length],
                ['sin-ver', 'Sin ver', activos.length - vistos.length],
                ['vistos', 'Vistos', vistos.length],
                ['por-preparar', 'Por preparar', activos.filter((t) => !t.preparado).length],
                ['propuestos', 'Propuestos por el equipo', propuestos.length],
                ['archivados', 'Archivados', datos.temas.filter((t) => t.estado === 'archivado').length],
              ] as [typeof filtro, string, number][]
            )
              .filter(([id, , n]) => n || id === 'todos')
              .map(([id, nombre, n]) => (
                <button key={id} onClick={() => setFiltro(id)} className={`text-[14px] ${filtro === id ? 'font-bold text-[#0b2da0]' : 'text-[#5B6382] hover:text-[#0B1033]'}`}>
                  {nombre} <span className="tabular-nums">{n}</span>
                </button>
              ))}
          </div>
          <Banco
            datos={datos}
            temas={datos.temas.filter((t) =>
              filtro === 'propuestos' ? t.estado === 'propuesto' : filtro === 'archivados' ? t.estado === 'archivado' : !t.estado && (filtro === 'todos' || (filtro === 'sin-ver' ? !t.visto.ultima : filtro === 'vistos' ? !!t.visto.ultima : !t.preparado))
            )}
            abrir={setAbierto}
          />
        </div>
      ) : null}

      {parte === 'visto' ? (
        <div className="mt-5">
          {datos.historial.length ? (
            <ul>
              {datos.historial.map((s) => {
                const t = porId.get(s.tema_id)
                return (
                  <li key={s.id} className="grid sm:grid-cols-[170px_minmax(0,1fr)_minmax(0,300px)] items-center gap-x-4 gap-y-1 py-2.5 border-b border-[#EDF0F7]">
                    <p className="text-[13.5px] text-[#5B6382] first-letter:uppercase">{cuandoEs(s.fecha, datos.hoy)}</p>
                    <p className="min-w-0 text-[14.5px] text-[#0B1033]">
                      <span className="font-semibold">{s.tema || 'Sin tema apuntado'}</span> <span className="text-[#5B6382]">· {s.clase}</span>
                    </p>
                    {t ? (
                      <button onClick={() => setAbierto(t.id)} className="justify-self-start inline-flex items-center gap-1.5 text-left text-[13.5px] text-[#15803D] hover:underline">
                        <Check size={15} strokeWidth={3} className="shrink-0" /> {es(t) || nl(t)}
                      </button>
                    ) : admin && s.tema ? (
                      <Elegir temas={datos.temas} valor={0} vacio="¿Qué tema del banco es?" nuevo={() => void hacer(() => crearTema(orgId, { titulo_nl: s.tema }, token), 'Guardado en el banco, ya cuenta como visto')} onChange={(id) => id && void hacer(() => unirTema(orgId, id, s.tema, token), 'Ya cuenta como visto')} />
                    ) : (
                      <span />
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-[14.5px] text-[#5B6382]">Aún no se ha dado ninguna clase con tema.</p>
          )}
        </div>
      ) : null}

      {parte === 'rueda' ? <Rueda orgId={orgId} token={token} ruta={ruta} /> : null}

      {abierto === 'nuevo' || tema ? (
        <FichaTema
          key={tema?.id || 'nuevo'}
          tema={tema}
          datos={datos}
          orgId={orgId}
          token={token}
          yo={yo}
          onCerrar={cerrar}
          onPuesto={puesto}
          onFuera={(id) => {
            setAbierto(null)
            setDatos((d) => (d ? { ...d, temas: d.temas.filter((t) => t.id !== id) } : d))
          }}
          onProgramar={programar}
        />
      ) : null}
    </div>
  )
}

function FilaSemana({
  s,
  datos,
  tema,
  propuesta,
  cambiando,
  ocupado,
  ruta,
  abrir,
  onCambiar,
  onElegir,
  onEnClases,
}: {
  s: SemanaTema
  datos: PaginaTemas
  tema: Tema | null
  propuesta?: Propuesta
  cambiando: boolean
  ocupado: boolean
  ruta: (p: string) => string
  abrir: (id: number) => void
  onCambiar: () => void
  onElegir: (id: number) => void
  onEnClases: () => void
}) {
  const esta = s.semana === lunesDe(datos.hoy)
  const proxima = s.semana === sumar(lunesDe(datos.hoy), 7)
  const sinTema = s.sesiones.filter((x) => !x.tema.trim()).length
  const { admin } = datos
  return (
    <li className={`grid md:grid-cols-[130px_minmax(0,1fr)_minmax(0,270px)] gap-x-6 gap-y-2 py-4 border-b border-[#E4E8F2] ${propuesta ? 'bg-[#F7F9FE] -mx-3 px-3' : ''}`}>
      <div>
        <p className="text-[14px] font-semibold text-[#0B1033]">{rangoSemana(s.semana)}</p>
        <p className="text-[12.5px] text-[#5B6382]">{esta ? 'Esta semana' : proxima ? 'La que viene' : ''}</p>
      </div>
      <div className="min-w-0">
        {tema ? (
          <>
            <button onClick={() => abrir(tema.id)} className="text-left text-[18px] font-bold leading-snug text-[#0B1033] hover:text-[#0b2da0]" style={POPPINS}>
              {nl(tema)}
            </button>
            <p className="text-[13.5px] text-[#5B6382]">
              {es(tema)}
              {tema.modulo ? `${es(tema) ? ' · ' : ''}módulo ${tema.modulo}` : ''}
              {propuesta ? <span className="font-semibold text-[#0b2da0]"> · {propuesta.motivo}</span> : null}
            </p>
            {!propuesta ? (
              tema.preparado ? (
                <p className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-semibold text-[#15803D]">
                  <Check size={14} strokeWidth={3} /> Preparado
                </p>
              ) : (
                <p className="mt-0.5 text-[13px] text-[#8A6A2A]">Por preparar</p>
              )
            ) : null}
          </>
        ) : s.tema ? (
          <p className="text-[18px] font-bold leading-snug text-[#0B1033]" style={POPPINS}>
            {s.tema}
          </p>
        ) : (
          <p className="text-[15px] text-[#8C93AD]">{s.vacaciones ? 'Vacaciones' : 'Sin tema'}</p>
        )}
        {s.nota ? <p className="mt-1 text-[13.5px] text-[#0B1033] whitespace-pre-wrap">{s.nota}</p> : null}
        {admin ? (
          propuesta || cambiando || (!s.tema && !s.vacaciones) ? (
            <div className="mt-2">
              <Elegir temas={datos.temas} valor={propuesta ? propuesta.tema_id : s.tema_id} vacio={s.tema || propuesta ? 'Sin tema esta semana' : 'Elegir un tema…'} onChange={onElegir} />
            </div>
          ) : (
            <button onClick={onCambiar} className="mt-1.5 text-[13px] font-semibold text-[#0b2da0] hover:underline">
              {s.tema ? 'Cambiar' : 'Ponerle tema'}
            </button>
          )
        ) : null}
      </div>
      <div className="text-[13.5px]">
        {s.sesiones.length ? (
          <>
            {s.sesiones.map((x) => (
              <p key={x.id} className="py-0.5 leading-snug text-[#0B1033]">
                {x.clase} <span className="text-[#5B6382]">· {fechaCorta(x.fecha)}</span>
                {!x.tema.trim() ? (
                  <span className="text-[#8A6A2A]"> · sin tema</span>
                ) : x.tema_id && x.tema_id === s.tema_id ? null : (
                  <span className={`block ${s.tema ? 'text-[#8A6A2A]' : 'text-[#5B6382]'}`}>{s.tema ? `Lleva otro tema: ${x.tema}` : x.tema}</span>
                )}
              </p>
            ))}
            {admin && s.tema && sinTema && !propuesta ? (
              <button onClick={onEnClases} disabled={ocupado} className="mt-1 text-[13px] font-semibold text-[#0b2da0] hover:underline disabled:opacity-60">
                Ponerlo en {sinTema === 1 ? 'la clase que no lo tiene' : `las ${sinTema} que no lo tienen`}
              </button>
            ) : null}
          </>
        ) : s.vacaciones ? null : (
          <Link href={ruta('/equipo?vista=calendario')} className="text-[#5B6382] hover:text-[#0b2da0]">
            Clases sin crear todavía
          </Link>
        )}
      </div>
    </li>
  )
}

function Banco({ datos, temas, abrir }: { datos: PaginaTemas; temas: Tema[]; abrir: (id: number) => void }) {
  const grupos = new Map<number, Tema[]>()
  for (const t of temas) grupos.set(t.modulo, [...(grupos.get(t.modulo) || []), t])
  const orden = Array.from(grupos.keys()).sort((a, b) => (a || 99) - (b || 99))
  if (!temas.length) return <p className="mt-6 text-[14.5px] text-[#5B6382]">Aquí no hay ninguno.</p>
  const columnas = 'sm:grid-cols-[minmax(0,1fr)_110px_110px_120px_110px]'
  return (
    <div className="mt-4">
      <div className={`hidden sm:grid ${columnas} gap-x-3 pb-2 border-b border-[#E4E8F2] text-[12.5px] text-[#6B7393]`}>
        <span>Tema</span>
        {datos.tipos.map((t) => (
          <span key={t.id}>{t.nombre}</span>
        ))}
        <span />
      </div>
      {orden.map((m) => (
        <section key={m}>
          <h3 className="pt-5 pb-1 text-[13.5px] font-semibold text-[#0b2da0]">{m ? `Módulo ${m}` : 'Para todo el año y de temporada'}</h3>
          {grupos.get(m)!.map((t) => (
            <button key={t.id} onClick={() => abrir(t.id)} className={`group w-full grid ${columnas} gap-x-3 items-center py-2.5 border-b border-[#EDF0F7] text-left`}>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-[#0B1033] group-hover:text-[#0b2da0]">{nl(t)}</span>
                <span className="block text-[13px] text-[#5B6382]">
                  {es(t)}
                  {t.aportes.length ? `${es(t) ? ' · ' : ''}${t.aportes.length} ${t.aportes.length === 1 ? 'nota' : 'notas'}` : ''}
                </span>
              </span>
              {datos.tipos.map((tipo) => {
                const dias = t.visto.clases[tipo.id] || []
                return (
                  <span key={tipo.id} className={`hidden sm:inline-flex items-center gap-1 text-[13.5px] ${dias.length ? 'text-[#15803D]' : 'text-[#B0B6CA]'}`}>
                    {dias.length ? (
                      <>
                        <Check size={14} strokeWidth={3} /> {fechaCorta(dias[dias.length - 1])}
                      </>
                    ) : (
                      'Sin ver'
                    )}
                  </span>
                )
              })}
              <span className="text-[13px]">
                {t.visto.previsto ? <span className="font-semibold text-[#0b2da0]">{fechaCorta(t.visto.previsto)}</span> : t.preparado ? <span className="text-[#15803D]">Preparado</span> : null}
              </span>
            </button>
          ))}
        </section>
      ))}
    </div>
  )
}
