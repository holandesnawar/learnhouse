'use client'
/**
 * La página «Alumnos» de la sala de profesores (09/12/2026), para el monitor y
 * los administradores. Usuario: «necesito que Miguel pueda ver las fichas de
 * alumnos… una página de alumnos con seguimiento, progreso y camino de 16
 * semanas; es importante que no tenga ningún botón de avisar alumnos, dinero,
 * fichas complejas, número de teléfono… nada que haga una acción con peso».
 *
 * Pestañas (`?ver=`): Seguimiento (las notas de cada semana, lo único
 * que escribe), Progreso y Camino de 16 semanas, SOLO PARA MIRAR: aquí no hay
 * ningún botón que mande nada a un alumno ni cambie su cuenta, y el servidor
 * ya ni manda el correo ni el teléfono
 * (apps/api/src/services/equipo/alumnos_monitor.py). Al tocar un alumno se
 * despliega lo suyo, sin ficha aparte.
 *
 * Cambio del 16/12/2026 (lo pidió el usuario): en Seguimiento cada alumno
 * lleva «WhatsApp», con su teléfono y mensajes ya escritos para que el
 * monitor le escriba. Solo abre WhatsApp en su móvil: no manda nada solo.
 *
 * Desde el 24/12/2026 empieza por «Para hoy» (`ParaHoy.tsx`): a quién escribir,
 * por qué y qué hacer. Seguimiento es `?ver=notas`.
 */
import { coincide } from '@/lib/nawar/buscar'
import React, { useEffect, useMemo, useState } from 'react'
import { useTramos } from '@components/Dashboard/Pages/Panel/useTramos'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ChevronDown, Search } from 'lucide-react'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { mediaSrc } from '@services/messages/direct'
import {
  getCaminoMonitor,
  getProgresoMonitor,
  type CaminoMonitor,
  type ProgresoMonitor,
} from '@services/equipo/equipo'
import { textoBienvenida } from '@/lib/nawar/bienvenida'
import { Barra, ModulosPorAvance, cuando, diaCorto, modulo } from '@components/Dashboard/Pages/Panel/AlumnoPiezas'
import SeguimientoAlumnos from './SeguimientoAlumnos'
import ParaHoy from './ParaHoy'
import { useEspacio } from '@/lib/nawar/espacioStore'

type Ver = 'hoy' | 'notas' | 'progreso' | 'camino'
const PESTANAS: { id: Ver; titulo: string }[] = [
  { id: 'hoy', titulo: 'Para hoy' },
  { id: 'notas', titulo: 'Seguimiento' },
  { id: 'progreso', titulo: 'Progreso' },
  { id: 'camino', titulo: 'Camino de 16 semanas' },
]

const COLOR: Record<string, string> = {
  verde: '#16A34A',
  ambar: '#D4A017',
  rojo: '#C8322B',
  gris: '#9AA3B5',
  azul: '#0b2da0',
}

function Punto({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium" style={{ color: COLOR[color] || color }}>
      <span className="h-2 w-2 rounded-full" style={{ background: COLOR[color] || color }} />
      {children}
    </span>
  )
}

function Pastilla({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 h-8 px-3 rounded-full border text-[13px] font-medium transition-colors ${
        activo ? 'border-[#0b2da0] bg-[#0b2da0] text-white' : 'border-[#E4E8F2] bg-white text-[#3B4261] hover:text-[#0B1033]'
      }`}
    >
      {children}
    </button>
  )
}

function Buscador({ valor, cambiar, grupos, grupo, setGrupo }: { valor: string; cambiar: (v: string) => void; grupos: string[]; grupo: string; setGrupo: (g: string) => void }) {
  return (
    <div className="flex flex-col sm:flex-row gap-2.5">
      <div className="relative flex-1">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA3B5]" />
        <input
          value={valor}
          onChange={(e) => cambiar(e.target.value)}
          placeholder="Buscar por nombre"
          className="w-full h-9 pl-9 pr-3 rounded-lg border border-[#E4E8F2] bg-white text-[13.5px] outline-none focus:border-[#0b2da0]"
        />
      </div>
      {grupos.length > 0 && (
        <select
          value={grupo}
          onChange={(e) => setGrupo(e.target.value)}
          className="h-9 px-2.5 rounded-lg border border-[#E4E8F2] bg-white text-[13.5px] outline-none focus:border-[#0b2da0]"
        >
          <option value="">Todos los grupos</option>
          {grupos.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}

const Dato = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
  <div>
    <dt className="text-[12.5px] text-[#6B7393]">{titulo}</dt>
    <dd className="text-[13.5px] text-[#0B1033]">{children}</dd>
  </div>
)

// ── Progreso ────────────────────────────────────────────────────────────────

const TONO_ESTADO: Record<ProgresoMonitor['estado']['id'], string> = {
  activo: 'verde',
  enfriando: 'ambar',
  descolgado: 'rojo',
  'sin-empezar': 'gris',
  nunca: 'gris',
}
type FiltroProgreso = 'todos' | 'activo' | 'enfriando' | 'descolgado' | 'sin-empezar' | 'atascados'

function DetalleProgreso({ a }: { a: ProgresoMonitor }) {
  const c = a.plan?.conocerte || {}
  return (
    <div className="mt-3 grid gap-5 rounded-xl bg-[#F7F9FD] p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <dl className="space-y-2.5">
        <Dato titulo="Estado">{a.estado.texto}</Dato>
        {a.pausa && (a.pausa.estado === 'activa' || a.pausa.estado === 'programada') ? (
          <Dato titulo="Formación en pausa">
            Del {diaCorto(a.pausa.desde)} al {diaCorto(a.pausa.hasta)}
            {a.pausa.estado === 'programada' ? ' (aún no ha empezado)' : ''}
          </Dato>
        ) : null}
        <Dato titulo="Le falta primero">
          {a.siguiente ? `${modulo(a.siguiente.modulo)} · ${a.siguiente.clase}` : a.total ? 'Nada: ha terminado la formación' : '—'}
        </Dato>
        <Dato titulo="Su objetivo">
          {a.plan ? (
            <>
              {a.plan.texto || a.plan.objetivo}
              {a.plan.dias ? (
                <span className="block text-[#6B7393]">
                  Quiere estudiar {a.plan.dias}
                  {a.plan.hora ? ` a las ${a.plan.hora}` : ''}
                  {a.plan.minutos ? `, ${a.plan.minutos} minutos` : ''}
                </span>
              ) : null}
            </>
          ) : (
            'Aún no lo ha dicho'
          )}
        </Dato>
        {c.de_donde || c.vive_en || c.problema || c.en_4_meses ? (
          <Dato titulo="Al empezar nos contó">
            {c.de_donde || c.vive_en ? (
              <span className="block">{[c.de_donde && `De ${c.de_donde}`, c.vive_en && `vive en ${c.vive_en}`].filter(Boolean).join(', ')}</span>
            ) : null}
            {c.problema ? (
              <span className="block">
                <span className="text-[#6B7393]">Lo que más le cuesta: </span>«{c.problema}»
              </span>
            ) : null}
            {c.en_4_meses ? (
              <span className="block">
                <span className="text-[#6B7393]">Cómo se ve en 4 meses: </span>«{c.en_4_meses}»
              </span>
            ) : null}
          </Dato>
        ) : null}
        <Dato titulo="Constancia">
          Ha entrado {a.dias_que_entro} {a.dias_que_entro === 1 ? 'día' : 'días'} en total
          {a.entradas_7d ? ` · ${a.entradas_7d} esta semana` : ''}
          {a.racha > 1 ? ` · racha de ${a.racha} días` : ''}
        </Dato>
        <Dato titulo="Lecturas de la semana">
          {a.lecturas?.length ? (
            <ul className="space-y-0.5">
              {a.lecturas.slice(0, 5).map((l) => (
                <li key={l.id}>
                  <span lang="nl">{l.titulo}</span>: {l.aciertos} de {l.total}
                </li>
              ))}
            </ul>
          ) : (
            'Aún no ha hecho los ejercicios de ninguna'
          )}
        </Dato>
        <Dato titulo="Vídeo de bienvenida">{textoBienvenida(a.bienvenida)}</Dato>
        <Dato titulo="Alumno desde">{a.alta ? diaCorto(`${a.alta}T12:00:00`) : '—'}</Dato>
      </dl>
      <div>
        <p className="mb-2 text-[12.5px] font-semibold text-[#6B7393]">Por módulo</p>
        {a.por_avance && a.aperturas?.length ? (
          // Sin «Abrir ya» ni «Deshacer»: abrir módulos es de administradores.
          <ModulosPorAvance a={a as any} />
        ) : a.modulos.length ? (
          <ul className="space-y-2">
            {a.modulos.map((m) => {
              const pct = m.total ? Math.round((m.hechas * 100) / m.total) : 0
              return (
                <li key={m.nombre} className="grid grid-cols-[minmax(0,1fr)_96px_44px] items-center gap-3 text-[12.5px]">
                  <span className="truncate text-[#0B1033]">{modulo(m.nombre)}</span>
                  <Barra pct={pct} llena={m.total > 0 && m.hechas === m.total} />
                  <span className="text-right tabular-nums text-[#6B7393]">
                    {m.hechas}/{m.total}
                  </span>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-[13px] text-[#9AA3B5]">El curso no tiene clases publicadas.</p>
        )}
      </div>
    </div>
  )
}

function Progreso({ orgId, token }: { orgId: number; token: string }) {
  const [datos, setDatos] = useState<{ alumnos: ProgresoMonitor[]; total_clases: number } | null>(null)
  const [error, setError] = useState('')
  const [buscar, setBuscar] = useState('')
  const [grupo, setGrupo] = useState('')
  const [ver, setVer] = useState<FiltroProgreso>('todos')
  const [abierto, setAbierto] = useState<number | null>(null)

  useEffect(() => {
    if (!orgId || !token) return
    getProgresoMonitor(orgId, token)
      .then(setDatos)
      .catch((e) => setError(e?.message || 'No se ha podido cargar el progreso'))
  }, [orgId, token])

  const alumnos = datos?.alumnos || []
  const grupos = useMemo(() => Array.from(new Set(alumnos.flatMap((a) => a.grupos))).sort((x, y) => x.localeCompare(y, 'es')), [alumnos])
  const cuenta = useMemo(() => {
    const c: Record<FiltroProgreso, number> = { todos: alumnos.length, activo: 0, enfriando: 0, descolgado: 0, 'sin-empezar': 0, atascados: 0 }
    for (const a of alumnos) {
      const id = a.estado.id === 'nunca' ? 'sin-empezar' : a.estado.id
      c[id as FiltroProgreso]++
      if (a.sin_avanzar?.atascado) c.atascados++
    }
    return c
  }, [alumnos])
  const lista = useMemo(() => {
    const q = buscar.trim().toLowerCase()
    return alumnos.filter((a) => {
      if (!coincide(q, a.nombre)) return false
      if (grupo && !a.grupos.includes(grupo)) return false
      if (ver === 'todos') return true
      if (ver === 'atascados') return !!a.sin_avanzar?.atascado
      return (a.estado.id === 'nunca' ? 'sin-empezar' : a.estado.id) === ver
    })
  }, [alumnos, buscar, grupo, ver])
  const { visibles, verMas } = useTramos(lista, `${buscar}|${ver}|${grupo}`)

  if (error) return <p className="text-[13.5px] text-red-700">{error}</p>
  if (!datos) return <p className="text-[14px] text-[#6B7393]">Cargando el progreso…</p>

  const filtros: { id: FiltroProgreso; titulo: string }[] = [
    { id: 'todos', titulo: 'Todos' },
    { id: 'activo', titulo: 'Activos' },
    { id: 'enfriando', titulo: 'Se enfrían' },
    { id: 'descolgado', titulo: 'Descolgados' },
    { id: 'sin-empezar', titulo: 'Sin empezar' },
    { id: 'atascados', titulo: '2 semanas sin avanzar' },
  ]

  return (
    <div className="space-y-4">
      <p className="text-[13.5px] text-[#5B6382]">
        Por dónde va cada alumno en la formación grabada y cuándo entró por última vez. Toca un alumno para ver lo suyo.
      </p>
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {filtros.map((f) => (
          <Pastilla key={f.id} activo={ver === f.id} onClick={() => setVer(f.id)}>
            {f.titulo} <span className="tabular-nums opacity-70">{cuenta[f.id]}</span>
          </Pastilla>
        ))}
      </div>
      <Buscador valor={buscar} cambiar={setBuscar} grupos={grupos} grupo={grupo} setGrupo={setGrupo} />
      <div className="divide-y divide-[#EEF1F7] border-y border-[#EEF1F7]">
        {lista.length ? (
          visibles.map((a) => {
            const abrir = abierto === a.user_id
            return (
              <div key={a.user_id} className="py-3">
                <button onClick={() => setAbierto(abrir ? null : a.user_id)} className="group w-full text-left">
                  <div className="flex items-center gap-3">
                    <AvatarPersona nombre={a.nombre} src={a.avatar ? mediaSrc(a.avatar) : null} size={36} />
                    <div className="min-w-0 flex-1 grid gap-x-5 gap-y-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.5fr)_minmax(0,0.8fr)_120px] lg:items-center">
                      <div className="min-w-0">
                        <p className="truncate text-[14.5px] font-semibold text-[#0B1033] group-hover:text-[#0b2da0]">{a.nombre}</p>
                        <p className="truncate text-[12.5px] text-[#6B7393]">{a.grupos.join(' · ') || 'Sin grupo'}</p>
                      </div>
                      <p className="min-w-0 truncate text-[13px] text-[#3B4261]">
                        {a.donde ? (
                          <>
                            <span className="text-[#6B7393]">{a.donde.como === 'termino' ? 'Terminó ' : 'Se quedó en '}</span>
                            {modulo(a.donde.modulo)} · {a.donde.clase}
                          </>
                        ) : (
                          <span className="text-[#9AA3B5]">Aún no ha abierto ninguna clase</span>
                        )}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Punto color={TONO_ESTADO[a.estado.id]}>{a.estado.texto}</Punto>
                        {a.pausa?.estado === 'activa' ? <Punto color="azul">En pausa</Punto> : null}
                      </div>
                      <div className="flex items-center gap-2">
                        <Barra pct={a.pct} llena={a.total > 0 && a.hechas >= a.total} />
                        <span className="shrink-0 w-10 text-right text-[12.5px] tabular-nums text-[#6B7393]">{a.pct} %</span>
                      </div>
                    </div>
                    <ChevronDown size={16} className={`shrink-0 text-[#9AA3B5] transition-transform ${abrir ? 'rotate-180' : ''}`} />
                  </div>
                  <p className="mt-1 pl-12 text-[12px] text-[#8A93A3]">Última vez: {cuando(a.ultima_entrada)}</p>
                </button>
                {abrir ? <DetalleProgreso a={a} /> : null}
              </div>
            )
          })
        ) : (
          <p className="py-10 text-center text-[13.5px] text-[#9AA3B5]">{alumnos.length ? 'Nadie coincide con ese filtro.' : 'Todavía no hay alumnos.'}</p>
        )}
        {verMas}
      </div>
    </div>
  )
}

// ── Camino de 16 semanas ───────────────────────────────────────────────────

const ESTADO_CAMINO: Record<CaminoMonitor['estado'], { texto: string; color: string }> = {
  'en-curso': { texto: 'En curso', color: 'verde' },
  ultimas: { texto: 'Últimas semanas', color: 'ambar' },
  terminado: { texto: 'Terminado', color: 'gris' },
  'sin-empezar': { texto: 'Aún no empieza', color: 'gris' },
  'sin-fecha': { texto: 'Sin fecha', color: 'gris' },
  'en-pausa': { texto: 'En pausa', color: 'azul' },
}
type FiltroCamino = 'todos' | 'en-curso' | 'ultimas' | 'terminado'

function Camino({ orgId, token }: { orgId: number; token: string }) {
  const [datos, setDatos] = useState<Awaited<ReturnType<typeof getCaminoMonitor>> | null>(null)
  const [error, setError] = useState('')
  const [buscar, setBuscar] = useState('')
  const [grupo, setGrupo] = useState('')
  const [ver, setVer] = useState<FiltroCamino>('todos')
  const [abierto, setAbierto] = useState<number | null>(null)

  useEffect(() => {
    if (!orgId || !token) return
    getCaminoMonitor(orgId, token)
      .then(setDatos)
      .catch((e) => setError(e?.message || 'No se ha podido cargar el camino'))
  }, [orgId, token])

  const alumnos = datos?.alumnos || []
  const semanas = datos?.semanas || 16
  const grupos = useMemo(() => Array.from(new Set(alumnos.flatMap((a) => a.grupos))).sort((x, y) => x.localeCompare(y, 'es')), [alumnos])
  const enCurso = (a: CaminoMonitor) => a.estado === 'en-curso' || a.estado === 'en-pausa'
  const cuenta = useMemo(
    () => ({
      todos: alumnos.length,
      'en-curso': alumnos.filter(enCurso).length,
      ultimas: alumnos.filter((a) => a.estado === 'ultimas').length,
      terminado: alumnos.filter((a) => a.estado === 'terminado').length,
    }),
    [alumnos]
  )
  const lista = useMemo(() => {
    const q = buscar.trim().toLowerCase()
    return alumnos
      .filter((a) => {
        if (!coincide(q, a.nombre)) return false
        if (grupo && !a.grupos.includes(grupo)) return false
        if (ver === 'todos') return true
        if (ver === 'en-curso') return enCurso(a)
        return a.estado === ver
      })
      .sort((x, y) => (y.entro || '').localeCompare(x.entro || ''))
  }, [alumnos, buscar, grupo, ver])
  const { visibles, verMas } = useTramos(lista, `${buscar}|${ver}|${grupo}`)

  if (error) return <p className="text-[13.5px] text-red-700">{error}</p>
  if (!datos) return <p className="text-[14px] text-[#6B7393]">Cargando el camino…</p>

  const filtros: { id: FiltroCamino; titulo: string }[] = [
    { id: 'todos', titulo: 'Todos' },
    { id: 'en-curso', titulo: 'En curso' },
    { id: 'ultimas', titulo: 'Últimas semanas' },
    { id: 'terminado', titulo: 'Terminados' },
  ]

  return (
    <div className="space-y-4">
      <p className="text-[13.5px] text-[#5B6382]">
        En qué semana de sus {semanas} va cada alumno, desde el día que entró, y a cuántas clases en directo ha ido.
      </p>
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {filtros.map((f) => (
          <Pastilla key={f.id} activo={ver === f.id} onClick={() => setVer(f.id)}>
            {f.titulo} <span className="tabular-nums opacity-70">{cuenta[f.id]}</span>
          </Pastilla>
        ))}
      </div>
      {datos.aviso ? <p className="rounded-lg bg-[#FFFBF2] px-3 py-2 text-[13px] text-[#8A6A2A]">{datos.aviso}</p> : null}
      <Buscador valor={buscar} cambiar={setBuscar} grupos={grupos} grupo={grupo} setGrupo={setGrupo} />
      <div className="divide-y divide-[#EEF1F7] border-y border-[#EEF1F7]">
        {lista.length ? (
          visibles.map((a) => {
            const abrir = abierto === a.user_id
            const e = ESTADO_CAMINO[a.estado] || ESTADO_CAMINO['sin-fecha']
            const pct = Math.round((Math.max(0, Math.min(a.semana, semanas)) * 100) / semanas)
            return (
              <div key={a.user_id} className="py-3">
                <button onClick={() => setAbierto(abrir ? null : a.user_id)} className="group w-full text-left">
                  <div className="grid gap-x-5 gap-y-1.5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_minmax(0,0.9fr)_minmax(0,0.9fr)_16px] lg:items-center">
                    <div className="min-w-0">
                      <p className="truncate text-[14.5px] font-semibold text-[#0B1033] group-hover:text-[#0b2da0]">{a.nombre}</p>
                      <p className="truncate text-[12.5px] text-[#6B7393]">{a.grupos.join(' · ') || 'Sin grupo'}</p>
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <Barra pct={pct} llena={a.estado === 'terminado'} />
                        <span className="shrink-0 text-[12.5px] tabular-nums text-[#6B7393]">
                          {a.semana ? `Semana ${a.semana} de ${semanas}` : '—'}
                        </span>
                      </div>
                      <Punto color={e.color}>{e.texto}</Punto>
                    </div>
                    <p className="text-[13px] text-[#3B4261]">
                      <span className="tabular-nums font-semibold text-[#0B1033]">{a.clases_directo}</span>
                      <span className="text-[#6B7393]"> clases en directo</span>
                    </p>
                    <p className="text-[13px] text-[#3B4261]">
                      <span className="text-[#6B7393]">Entró </span>
                      {diaCorto(`${a.entro}T12:00:00`) || '—'}
                      <span className="block text-[12px] text-[#8A93A3]">Termina {diaCorto(`${a.termina}T12:00:00`) || '—'}</span>
                    </p>
                    <ChevronDown size={16} className={`hidden lg:block text-[#9AA3B5] transition-transform ${abrir ? 'rotate-180' : ''}`} />
                  </div>
                </button>
                {abrir ? (
                  <div className="mt-3 rounded-xl bg-[#F7F9FD] p-4">
                    <dl className="grid gap-3 sm:grid-cols-2">
                      <Dato titulo="Clases en directo, por clase">
                        {a.clases_por_curso.length ? (
                          <ul className="space-y-0.5">
                            {a.clases_por_curso.map((c) => (
                              <li key={c.curso}>
                                {c.curso}: <span className="tabular-nums font-semibold">{c.n}</span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          'Aún ninguna'
                        )}
                      </Dato>
                      <Dato titulo="Le quedan">
                        {a.dias_quedan != null && a.dias_quedan > 0 ? `${a.dias_quedan} días de camino` : a.estado === 'terminado' ? 'Ya terminó sus semanas' : '—'}
                      </Dato>
                      {a.pausa && (a.pausa.estado === 'activa' || a.pausa.estado === 'programada') ? (
                        <Dato titulo="Formación en pausa">
                          Del {diaCorto(a.pausa.desde)} al {diaCorto(a.pausa.hasta)}: las semanas no corren mientras dura.
                        </Dato>
                      ) : null}
                    </dl>
                  </div>
                ) : null}
              </div>
            )
          })
        ) : (
          <p className="py-10 text-center text-[13.5px] text-[#9AA3B5]">{alumnos.length ? 'Nadie coincide con ese filtro.' : 'Todavía no hay alumnos.'}</p>
        )}
        {verMas}
      </div>
      <p className="text-[12px] leading-relaxed text-[#8A93A3]">
        Las {semanas} semanas cuentan desde el día que entró. Una clase en directo cuenta si la lista del profe dice que vino o
        si estuvo {datos.minimo_min} minutos o más en la sala.
      </p>
    </div>
  )
}

// ── La página ──────────────────────────────────────────────────────────────

export default function AlumnosMonitor({ orgId, token }: { orgId: number; token: string }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const pedida = (params?.get('ver') || 'hoy') as Ver
  const ver: Ver = PESTANAS.some((p) => p.id === pedida) ? pedida : 'hoy'

  const ir = (v: Ver) => {
    const q = new URLSearchParams(params?.toString() || '')
    if (v === 'hoy') q.delete('ver')
    else q.set('ver', v)
    router.replace(`${pathname}?${q.toString()}`, { scroll: false })
    window.dispatchEvent(new Event('nawar-vista'))
  }

  const { activo: enPanel } = useEspacio()
  return (
    <div className="space-y-5">
      {/* En el Panel, estas pestañas están arriba (lib/nawar/panel.ts). */}
      <div className={enPanel ? 'hidden' : 'flex gap-1.5 overflow-x-auto pb-1'}>
        {PESTANAS.map((p) => (
          <Pastilla key={p.id} activo={ver === p.id} onClick={() => ir(p.id)}>
            {p.titulo}
          </Pastilla>
        ))}
      </div>
      {ver === 'progreso' ? (
        <Progreso orgId={orgId} token={token} />
      ) : ver === 'camino' ? (
        <Camino orgId={orgId} token={token} />
      ) : ver === 'notas' ? (
        <SeguimientoAlumnos orgId={orgId} token={token} />
      ) : (
        <ParaHoy orgId={orgId} token={token} />
      )}
    </div>
  )
}
