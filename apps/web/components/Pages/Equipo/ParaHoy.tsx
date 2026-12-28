'use client'
/**
 * «Para hoy» (24/12/2026): a quién escribir hoy, por qué y qué hacer. La misma
 * pantalla en Panel → Alumnos (administradores: ven también los pagos y lo
 * que pasa a dirección) y en la sala de profesores → Alumnos (el monitor).
 *
 * Usuario: «que los pasos sean fáciles de seguir… qué hizo esta semana, dónde
 * sí asistió y dónde no… delegar el trabajo al monitor con el contexto del
 * alumno… y no estar un jueves de noche viendo quién se queda atrás».
 *
 * La lista la hace el servidor (apps/api/src/services/equipo/para_hoy.py).
 */
import { coincide } from '@/lib/nawar/buscar'
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import toast from 'react-hot-toast'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { mediaSrc } from '@services/messages/direct'
import { encenderAvisoHoy, getParaHoy, type AlumnoHoy, type DatosHoy } from '@services/equipo/equipo'
import { bandejaDe, haceDias, type Bandeja } from '@/lib/nawar/paraHoy'
import { LoQueSabemos, QueHacer, SusSemanas } from './ParaHoyCaso'
import { useRecordado } from '@/lib/nawar/recordado'

const COLOR = { alta: '#C8322B', media: '#D4A017', buena: '#16A34A' } as const
const GRUPO = { alta: 'Primero', media: 'Después', buena: 'Dar una alegría' } as const

const BANDEJAS: { id: Bandeja; titulo: string; vacio: string }[] = [
  { id: 'hoy', titulo: 'Para hoy', vacio: 'Nadie pendiente por hoy. ¡Buen trabajo!' },
  { id: 'esperando', titulo: 'Esperando', vacio: 'No hay nadie esperando respuesta.' },
  { id: 'bien', titulo: 'Van bien', vacio: 'Aquí salen los alumnos a los que no hace falta escribir.' },
]

function Fila({ a, hoy, activo, onClick }: { a: AlumnoHoy; hoy: string; activo: boolean; onClick: () => void }) {
  const r = a.recomendacion
  return (
    <li>
      <button type="button" onClick={onClick} className={`group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left ${activo ? 'lg:bg-[#EEF3FF]' : ''}`}>
        <AvatarPersona nombre={a.nombre} src={a.avatar ? mediaSrc(a.avatar) : null} size={38} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold text-[#0B1033] group-hover:text-[#0b2da0]">{a.nombre}</span>
          <span className="block text-[13.5px] leading-snug text-[#1F2433]">
            {r.por_que || (a.ultima_entrada ? `Entró ${haceDias(a.ultima_entrada, hoy)}` : 'Aún no ha entrado')}
          </span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-[#8A93A3] group-hover:text-[#0b2da0]" />
      </button>
    </li>
  )
}

export default function ParaHoy({
  orgId,
  token,
  enlaces,
  cabecera,
}: {
  orgId: number
  token: string
  /** Botones del panel para lo que hay que hacer (sus pagos). El monitor no tiene. */
  enlaces?: (a: AlumnoHoy) => React.ReactNode
  /** Junto al nombre (panel: «Ver su ficha»). */
  cabecera?: (a: AlumnoHoy) => React.ReactNode
}) {
  const [datos, setDatos] = useRecordado<DatosHoy | null>('para-hoy', null)
  const [error, setError] = useState('')
  const [bandeja, setBandeja] = useState<Bandeja>('hoy')
  const [quien, setQuien] = useState<'todos' | 'direccion' | 'monitor'>('todos')
  const [buscar, setBuscar] = useState('')
  const [elegido, setElegido] = useState<number | null>(null)
  /** En el móvil, lista o caso; en el ordenador, los dos a la vez. */
  const [abierto, setAbierto] = useState(false)

  const cargar = useCallback(async () => {
    try {
      setDatos(await getParaHoy(orgId, token))
      setError('')
    } catch (e: any) {
      setError(e?.message || 'No se ha podido cargar la lista')
    }
  }, [orgId, token])
  useEffect(() => {
    if (orgId && token) cargar()
  }, [orgId, token, cargar])

  const q = buscar.trim().toLowerCase()
  const lista = useMemo(() => {
    const todos = datos?.alumnos || []
    if (q) return todos.filter((a) => coincide(q, a.nombre))
    return todos.filter((a) => bandejaDe(a) === bandeja && (bandeja !== 'hoy' || quien === 'todos' || a.recomendacion.para === quien))
  }, [datos, bandeja, quien, q])

  if (error && !datos)
    return (
      <div className="rounded-xl border border-[#E4E8F2] bg-white p-5 text-[14.5px] text-[#1F2433]">
        {error}{' '}
        <button type="button" onClick={cargar} className="font-semibold text-[#0b2da0]">
          Reintentar
        </button>
      </div>
    )
  if (!datos) return <p data-cargando className="py-10 text-[14.5px] text-[#1F2433]">Mirando cómo va cada alumno…</p>

  const { soy, hoy, resultados } = datos
  const cuantos = (b: Bandeja) => datos.alumnos.filter((a) => bandejaDe(a) === b).length
  const alumno = lista.find((a) => a.user_id === elegido) || lista[0] || null
  const deDireccion = datos.alumnos.filter((a) => bandejaDe(a) === 'hoy' && a.recomendacion.para === 'direccion').length

  const elegir = (id: number) => {
    setElegido(id)
    setAbierto(true)
    if (window.innerWidth < 1024) window.scrollTo({ top: 0 })
  }
  // Apuntado: se pasa solo al siguiente de la lista.
  const hecho = async () => {
    const i = lista.findIndex((a) => a.user_id === alumno?.user_id)
    const sig = lista[i + 1] || lista[i - 1]
    if (!q) {
      setElegido(sig ? sig.user_id : null)
      setAbierto(false)
    }
    await cargar()
  }
  const cambiarAviso = async () => {
    try {
      const { aviso } = await encenderAvisoHoy(orgId, !datos.aviso, token)
      setDatos({ ...datos, aviso })
      toast.success(aviso ? 'Encendido: de lunes a viernes a las 9:00' : 'Apagado')
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido cambiar')
    }
  }

  let grupoAnterior = ''
  return (
    <div>
      <div className={`${abierto ? 'hidden lg:block' : ''}`}>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <div className="flex gap-1.5 overflow-x-auto">
            {BANDEJAS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setBandeja(b.id)
                  setElegido(null)
                  setBuscar('')
                }}
                className={`h-9 shrink-0 rounded-full border px-4 text-[14px] font-semibold ${bandeja === b.id && !q ? 'border-[#0b2da0] bg-[#0b2da0] text-white' : 'border-[#DDE3EF] bg-white text-[#0B1033] hover:border-[#0b2da0]'}`}
              >
                {b.titulo} <span className="tabular-nums">{cuantos(b.id)}</span>
              </button>
            ))}
          </div>
          <label className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#5B6382]" />
            <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar un alumno" className="h-9 w-[210px] rounded-full border border-[#DDE3EF] bg-white pl-9 pr-3 text-[14px] text-[#0B1033] outline-none focus:border-[#0b2da0]" />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[13.5px] text-[#1F2433]">
          {resultados.escritos >= 3 || resultados.volvieron ? (
            <p>
              En tres semanas se ha escrito a {resultados.escritos} que no {resultados.escritos === 1 ? 'entraba' : 'entraban'}: <span className="font-semibold">{resultados.volvieron} {resultados.volvieron === 1 ? 'ha vuelto' : 'han vuelto'}</span>.
            </p>
          ) : null}
          {soy.admin && bandeja === 'hoy' && !q && deDireccion ? (
            <p className="flex gap-3">
              {(
                [
                  ['todos', 'Todos'],
                  ['direccion', `Solo lo mío (${deDireccion})`],
                  ['monitor', 'Lo del monitor'],
                ] as const
              ).map(([id, t]) => (
                <button key={id} type="button" onClick={() => setQuien(id)} className={`font-semibold ${quien === id ? 'text-[#0b2da0] underline underline-offset-4' : 'text-[#1F2433] hover:text-[#0b2da0]'}`}>
                  {t}
                </button>
              ))}
            </p>
          ) : null}
          {soy.admin ? (
            <label className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" checked={datos.aviso} onChange={cambiarAviso} className="h-4 w-4 accent-[#0b2da0]" />
              Avisar cada mañana al monitor y a ti (9:00, de lunes a viernes)
            </label>
          ) : null}
        </div>
      </div>

      <div className="mt-4 lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-8">
        <div className={abierto ? 'hidden lg:block' : ''}>
          {lista.length ? (
            <ul className="space-y-0.5">
              {lista.map((a) => {
                const u = !q && bandeja === 'hoy' ? a.recomendacion.urgencia || 'media' : ''
                const cabecera = u && u !== grupoAnterior ? u : ''
                grupoAnterior = u
                return (
                  <React.Fragment key={a.user_id}>
                    {cabecera ? (
                      <li className="flex items-center gap-2 px-3 pb-1 pt-4 text-[13px] font-semibold text-[#0B1033] first:pt-0">
                        <span className="h-2 w-2 rounded-full" style={{ background: COLOR[cabecera] }} /> {GRUPO[cabecera]}
                      </li>
                    ) : null}
                    <Fila a={a} hoy={hoy} activo={alumno?.user_id === a.user_id} onClick={() => elegir(a.user_id)} />
                  </React.Fragment>
                )
              })}
            </ul>
          ) : (
            <p className="px-3 py-8 text-[14.5px] text-[#1F2433]">{q ? 'Nadie con ese nombre.' : BANDEJAS.find((b) => b.id === bandeja)?.vacio}</p>
          )}
        </div>

        {alumno ? (
          <div className={`min-w-0 space-y-7 ${abierto ? '' : 'hidden lg:block'}`}>
            <div>
              <button type="button" onClick={() => setAbierto(false)} className="mb-3 inline-flex items-center gap-1 text-[14px] font-semibold text-[#0b2da0] lg:hidden">
                <ChevronLeft size={16} /> Volver a la lista
              </button>
              <div className="flex items-center gap-3.5">
                <AvatarPersona nombre={alumno.nombre} src={alumno.avatar ? mediaSrc(alumno.avatar) : null} size={52} />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[21px] font-bold leading-tight text-[#0B1033]" style={{ fontFamily: 'var(--font-poppins), Poppins, sans-serif' }}>
                    {alumno.nombre}
                  </h2>
                  <p className="text-[14px] text-[#1F2433]">
                    {[
                      alumno.camino === 'terminado' ? 'Terminó sus 16 semanas' : alumno.semana ? `Semana ${alumno.semana} de 16` : '',
                      `${alumno.pct} % de la formación`,
                      alumno.ultima_entrada ? `entró ${haceDias(alumno.ultima_entrada, hoy)}` : 'aún no ha entrado',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                {cabecera?.(alumno)}
              </div>
            </div>
            <QueHacer alumno={alumno} hoy={hoy} orgId={orgId} token={token} onHecho={hecho} enlaces={enlaces?.(alumno)} />
            <SusSemanas alumno={alumno} />
            <LoQueSabemos alumno={alumno} soy={soy} orgId={orgId} token={token} onCambio={cargar} />
          </div>
        ) : null}
      </div>
    </div>
  )
}
