'use client'
/**
 * «Grupos» (08/11/2026; rehecha el 30/12/2026: «puede ser mejor, más profesional como el
 * resto»). Una pregunta, quién ve qué, en dos vistas:
 *
 * - Alumnos: los grupos a la izquierda y, de cada alumno, un ✓ en cada clase en directo
 *   que ve. «Cambiar» abre sus grupos ahí mismo.
 * - Clases: de cada clase, cuándo es, quién la da y qué grupos la ven.
 *
 * Lee `GET /panel/org/{id}/organizar` (el equipo). Cambiar es SOLO de administradores;
 * el monitor la ve igual, sin ningún botón que cambie nada y con «Ver como» («sin poder
 * cambiar permisos ni acceso a nadie, más que nada ver»). El servidor lo comprueba.
 * Ver apps/api/src/services/panel/organizar.py.
 */
import { coincide } from '@/lib/nawar/buscar'
import React, { useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Plus, Search, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useOrg } from '@components/Contexts/OrgContext'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { getAPIUrl, getUriWithOrg } from '@services/config/config'
import { BotonVerComo } from '@components/Objects/VerComo/VerComo'
import CabeceraPagina from '@components/Dashboard/Pages/Panel/Cabecera'
import { BOTON, ENLACE, Segmentado, TABLA, TARJETA, TD, TD_NUM, TH, TH_NUM } from '@components/Dashboard/Pages/Panel/ui'
import { useTramos } from '@components/Dashboard/Pages/Panel/useTramos'

const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }
const DIAS = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

type Clase = {
  uuid: string
  base: string
  nombre: string
  etiqueta: string
  publico: boolean
  publicado: boolean
  grupos: number[]
  profe: string
  hora: string
  dia: string
  alumnos: number
}
type Grupo = { id: number; nombre: string; alumnos: { id: number; nombre: string }[]; otros: number; clases: string[] }
type Alumno = { id: number; nombre: string; email?: string; grupos: number[]; clases: string[]; aviso: string; a_mano?: number }
type Datos = {
  familias: { nombre: string; clases: Clase[] }[]
  grupos: Grupo[]
  alumnos: Alumno[]
  equipo: { id: number; nombre: string; rol: string }[]
  admin: boolean
  ver_como: boolean
}
type Filtro = number | 'todos' | 'avisos'

function useApi() {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const base = `${getAPIUrl()}panel/org/${org?.id}/organizar`
  const llamar = async (ruta: string, metodo: string, cuerpo?: any) => {
    const r = await fetch(base + ruta, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    })
    if (!r.ok) throw new Error((await r.json().catch(() => ({})))?.detail || 'No se pudo guardar')
    return r.json()
  }
  return { org, token, base, llamar }
}

const nombreClase = (c: Clase) => (c.etiqueta ? `${c.base} · ${c.etiqueta}` : c.base)

/** Un grupo que se puede quitar (solo administradores). */
function Chip({ nombre, quitar }: { nombre: string; quitar: () => void }) {
  return (
    <span className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#d9deec] bg-white pl-2.5 pr-1 text-[13px] text-[#0e1330]">
      {nombre}
      <button type="button" onClick={quitar} aria-label={`Quitar ${nombre}`} className="flex h-5 w-5 items-center justify-center text-[#4a5178] hover:text-[#C8322B]">
        <X size={13} />
      </button>
    </span>
  )
}

function Anadir({ grupos, excluir, onElegir }: { grupos: Grupo[]; excluir: number[]; onElegir: (id: number) => void }) {
  const libres = grupos.filter((g) => !excluir.includes(g.id))
  if (!libres.length) return null
  return (
    <label className="relative inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-dashed border-[#b9c3e2] px-2.5 text-[13px] text-[#1F3FD0] hover:border-[#1F3FD0]">
      <Plus size={13} /> Grupo
      <select aria-label="Añadir un grupo" className="absolute inset-0 cursor-pointer opacity-0" value="" onChange={(e) => e.target.value && onElegir(Number(e.target.value))}>
        <option value="">Elegir…</option>
        {libres.map((g) => (
          <option key={g.id} value={g.id}>
            {g.nombre}
          </option>
        ))}
      </select>
    </label>
  )
}

// ── Alumnos ─────────────────────────────────────────────────────────────────

function Alumnos({ datos, recargar }: { datos: Datos; recargar: () => void }) {
  const { org, llamar } = useApi()
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [q, setQ] = useState('')
  const [abierto, setAbierto] = useState(0)
  const [cambiando, setCambiando] = useState<Alumno | null>(null)
  const clases = datos.familias.flatMap((f) => f.clases).filter((c) => c.publicado)
  const nombreGrupo = (id: number) => datos.grupos.find((g) => g.id === id)?.nombre || `#${id}`
  // Un grupo sin alumnos ni clases (los del equipo) no dice nada aquí.
  const grupos = datos.grupos.filter((g) => g.alumnos.length || g.clases.length)
  const avisos = datos.alumnos.filter((a) => a.aviso).length
  const grupo = typeof filtro === 'number' ? datos.grupos.find((g) => g.id === filtro) : null
  const cuantos = (g: Grupo) => datos.alumnos.filter((a) => a.grupos.includes(g.id)).length
  const opciones: { id: Filtro; label: string; n: number }[] = [
    { id: 'todos', label: 'Todos los alumnos', n: datos.alumnos.length },
    ...(avisos ? [{ id: 'avisos' as Filtro, label: 'Para revisar', n: avisos }] : []),
    ...grupos.map((g) => ({ id: g.id as Filtro, label: g.nombre, n: cuantos(g) })),
  ]
  const lista = datos.alumnos.filter((a) => (filtro === 'todos' ? true : filtro === 'avisos' ? !!a.aviso : a.grupos.includes(filtro)) && coincide(q, a.nombre, a.email || ''))
  const { visibles, verMas } = useTramos(lista, `${filtro}|${q}`)

  const mover = async (a: Alumno, sacar_de: number[], meter_en: number[], ok: string) => {
    try {
      await llamar('/alumno', 'POST', { user_id: a.id, sacar_de, meter_en })
      toast.success(ok)
      recargar()
    } catch (e: any) {
      toast.error(String(e?.message || 'No se pudo guardar'))
    }
  }
  const edicion = (a: Alumno) => (
    <div className="flex flex-wrap items-center gap-2 pb-3 pt-1">
      <span className="text-[13px] font-semibold text-[#0e1330]">Sus grupos</span>
      {a.grupos.map((g) => (
        <Chip key={g} nombre={nombreGrupo(g)} quitar={() => mover(a, [g], [], `${a.nombre} sale de ${nombreGrupo(g)}`)} />
      ))}
      <Anadir grupos={datos.grupos} excluir={a.grupos} onElegir={(id) => mover(a, [], [id], `${a.nombre} entra en ${nombreGrupo(id)}`)} />
      <button type="button" onClick={() => setCambiando(a)} className={`${ENLACE} ml-2`}>
        Mandar una semana al otro grupo
      </button>
    </div>
  )
  const nota = (a: Alumno) => (
    <>
      {a.aviso ? <span className="block text-[13px] font-medium text-[#9A5B00]">{a.aviso}</span> : null}
      {a.a_mano ? <span className="block text-[13px] text-[#2b3157]">Con algo cambiado a mano en su ficha</span> : null}
    </>
  )
  const botones = (a: Alumno) => (
    <span className="inline-flex flex-wrap items-center justify-end gap-2">
      {datos.admin ? (
        <button type="button" aria-expanded={abierto === a.id} onClick={() => setAbierto(abierto === a.id ? 0 : a.id)} className={BOTON}>
          {abierto === a.id ? 'Cerrar' : 'Cambiar'}
        </button>
      ) : null}
      {datos.ver_como && org?.id ? <BotonVerComo orgId={org.id} userId={a.id} nombre={a.nombre} corto /> : null}
    </span>
  )

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[232px_minmax(0,1fr)]">
      <select
        aria-label="Grupo"
        value={String(filtro)}
        onChange={(e) => setFiltro(e.target.value === 'todos' || e.target.value === 'avisos' ? e.target.value : Number(e.target.value))}
        className="h-11 w-full rounded-lg border border-[#D9DDE8] bg-white px-3 text-[15px] text-[#0e1330] lg:hidden"
      >
        {opciones.map((o) => (
          <option key={String(o.id)} value={String(o.id)}>
            {o.label} ({o.n})
          </option>
        ))}
      </select>
      <nav aria-label="Grupos" className={`${TARJETA} hidden p-2 lg:block`}>
        {opciones.map((o, i) => (
          <React.Fragment key={String(o.id)}>
            {i > 0 && typeof o.id === 'number' && typeof opciones[i - 1].id !== 'number' ? <div className="mx-2 my-1.5 border-t border-[#eef0f6]" /> : null}
            <button
              type="button"
              aria-current={filtro === o.id}
              onClick={() => setFiltro(o.id)}
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[14px] ${filtro === o.id ? 'bg-[#e9edfb] font-semibold text-[#1d0084]' : 'text-[#0e1330] hover:text-[#1F3FD0]'}`}
            >
              <span className={`min-w-0 flex-1 truncate ${o.id === 'avisos' && filtro !== o.id ? 'text-[#9A5B00]' : ''}`}>{o.label}</span>
              <span className="shrink-0 text-[13px] tabular-nums">{o.n}</span>
            </button>
          </React.Fragment>
        ))}
      </nav>

      <section className={`${TARJETA} min-w-0 px-4 py-4 sm:px-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[16px] font-semibold text-[#0e1330]">{opciones.find((o) => o.id === filtro)?.label}</h2>
            {grupo ? (
              <p className="mt-0.5 text-[13.5px] text-[#2b3157]">
                {grupo.clases.length
                  ? `Por estar aquí se ve ${grupo.clases.map((u) => clases.find((c) => c.uuid === u)).filter(Boolean).map((c) => nombreClase(c as Clase)).join(', ') || 'una clase sin publicar'}.`
                  : 'Este grupo no abre ninguna clase en directo.'}
              </p>
            ) : null}
          </div>
          <label className="relative w-full sm:w-[230px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4a5178]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar alumno"
              className="h-9 w-full rounded-lg border border-[#D9DDE8] bg-white pl-9 pr-3 text-[14px] text-[#0e1330] outline-none placeholder:text-[#6b7290] focus:border-[#1F3FD0]"
            />
          </label>
        </div>

        {!lista.length ? <p className="py-8 text-[14px] text-[#2b3157]">Nadie con ese filtro.</p> : null}
        {lista.length ? (
          <>
            <div className="mt-2 hidden overflow-x-auto lg:block">
              <table className={TABLA}>
                <thead>
                  <tr>
                    <th className={TH}>Alumno</th>
                    {clases.map((c) => (
                      <th key={c.uuid} className="border-b border-[#E6E8EE] px-2 py-2 text-center align-bottom text-[12px] font-medium leading-tight text-[#4a5178]">
                        {c.base}
                        {c.etiqueta ? <span className="block">{c.etiqueta}</span> : null}
                      </th>
                    ))}
                    <th className={TH_NUM} aria-label="Acciones" />
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((a) => (
                    <React.Fragment key={a.id}>
                      <tr>
                        <td className={`${TD} ${abierto === a.id ? '!border-b-0' : ''}`}>
                          <span className="block font-medium">{a.nombre}</span>
                          <span className="block text-[13px] text-[#2b3157]">{a.grupos.length ? a.grupos.map(nombreGrupo).join(', ') : 'Sin grupo'}</span>
                          {nota(a)}
                        </td>
                        {clases.map((c) => (
                          <td key={c.uuid} className={`border-b border-[#F0F1F5] px-2 text-center align-middle ${abierto === a.id ? '!border-b-0' : ''}`}>
                            {a.clases.includes(c.uuid) ? (
                              <Check size={18} strokeWidth={2.6} className="mx-auto text-[#0E8A4F]" aria-label="La ve" />
                            ) : (
                              <span className="text-[#b4bad0]" aria-label="No la ve">
                                –
                              </span>
                            )}
                          </td>
                        ))}
                        <td className={`${TD_NUM} ${abierto === a.id ? '!border-b-0' : ''}`}>{botones(a)}</td>
                      </tr>
                      {abierto === a.id && datos.admin ? (
                        <tr>
                          <td colSpan={clases.length + 2} className="border-b border-[#F0F1F5]">
                            {edicion(a)}
                          </td>
                        </tr>
                      ) : null}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="mt-2 divide-y divide-[#eef0f6] lg:hidden">
              {visibles.map((a) => (
                <li key={a.id} className="py-3.5 text-[14px] text-[#0e1330]">
                  <p className="text-[15px] font-semibold">{a.nombre}</p>
                  <p className="mt-0.5">{a.clases.length ? `Ve ${clases.filter((c) => a.clases.includes(c.uuid)).map(nombreClase).join(', ')}` : ''}</p>
                  <p className="text-[13px] text-[#2b3157]">{a.grupos.length ? a.grupos.map(nombreGrupo).join(', ') : 'Sin grupo'}</p>
                  {nota(a)}
                  <div className="mt-2.5">{botones(a)}</div>
                  {abierto === a.id && datos.admin ? <div className="mt-2">{edicion(a)}</div> : null}
                </li>
              ))}
            </ul>
            {verMas}
          </>
        ) : null}
      </section>
      {cambiando ? <CambiarSemana alumno={cambiando} onCerrar={() => setCambiando(null)} /> : null}
    </div>
  )
}

// ── Clases ──────────────────────────────────────────────────────────────────

function Clases({ datos, recargar }: { datos: Datos; recargar: () => void }) {
  const { org, llamar } = useApi()
  const clases = datos.familias.flatMap((f) => f.clases)
  const nombreGrupo = (id: number) => datos.grupos.find((g) => g.id === id)?.nombre || `#${id}`
  const guardar = async (ruta: string, cuerpo: any, ok: string) => {
    try {
      await llamar(ruta, 'PUT', cuerpo)
      toast.success(ok)
      recargar()
    } catch (e: any) {
      toast.error(String(e?.message || 'No se pudo guardar'))
    }
  }
  if (!clases.length) return <p className={`${TARJETA} px-5 py-8 text-[14px] text-[#2b3157]`}>Todavía no hay clases en directo.</p>
  return (
    <div className={`${TARJETA} overflow-x-auto px-5 py-1.5`}>
      <table className={`${TABLA} min-w-[780px]`}>
        <thead>
          <tr>
            {['Clase', 'Cuándo', 'La da', 'La ven'].map((t) => (
              <th key={t} className={TH}>
                {t}
              </th>
            ))}
            <th className={TH_NUM}>Alumnos</th>
          </tr>
        </thead>
        <tbody>
          {clases.map((c) => {
            const dias = String(c.dia || '').split(',').map((d) => DIAS[Number(d)] || '').filter(Boolean).join(' y ')
            const ponerGrupos = (ids: number[]) => guardar(`/clase/${c.uuid}/grupos`, { grupos: ids }, 'Guardado: ya la ven esos grupos')
            const conocido = datos.equipo.some((e) => e.nombre === c.profe)
            return (
              <tr key={c.uuid}>
                <td className={TD}>
                  <Link href={getUriWithOrg(org?.slug || '', `/course/${c.uuid}`)} className="font-medium hover:text-[#1F3FD0]">
                    {nombreClase(c)}
                  </Link>
                  {!c.publicado ? <span className="block text-[13px] text-[#9A5B00]">Sin publicar</span> : null}
                </td>
                <td className={TD}>{[dias, c.hora].filter(Boolean).join(', ') || 'Sin día puesto'}</td>
                <td className={TD}>
                  {datos.admin ? (
                    <select
                      aria-label={`Quién da ${nombreClase(c)}`}
                      value={conocido ? c.profe : c.profe ? '__otro' : ''}
                      onChange={(e) => e.target.value !== '__otro' && guardar(`/clase/${c.uuid}/profe`, { profe: e.target.value }, e.target.value ? `La da ${e.target.value}` : 'Sin asignar')}
                      className="h-9 w-full max-w-[210px] rounded-lg border border-[#D9DDE8] bg-white px-2 text-[14px] text-[#0e1330]"
                    >
                      <option value="">Sin asignar</option>
                      {c.profe && !conocido ? <option value="__otro">{c.profe}</option> : null}
                      {datos.equipo.map((e) => (
                        <option key={e.id} value={e.nombre}>
                          {e.nombre}
                        </option>
                      ))}
                    </select>
                  ) : (
                    c.profe || 'Sin asignar'
                  )}
                </td>
                <td className={TD}>
                  <span className="flex flex-wrap items-center gap-1.5">
                    {c.grupos.length ? (
                      datos.admin ? (
                        c.grupos.map((g) => <Chip key={g} nombre={nombreGrupo(g)} quitar={() => ponerGrupos(c.grupos.filter((x) => x !== g))} />)
                      ) : (
                        c.grupos.map(nombreGrupo).join(', ')
                      )
                    ) : (
                      <span className="text-[#9A5B00]">{c.publico ? 'Todo el mundo: es pública' : 'Todos los alumnos'}</span>
                    )}
                    {datos.admin ? <Anadir grupos={datos.grupos} excluir={c.grupos} onElegir={(id) => ponerGrupos([...c.grupos, id])} /> : null}
                  </span>
                </td>
                <td className={`${TD_NUM} font-semibold`}>{c.alumnos}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ── Una semana en la clase del otro grupo (08/11/2026) ─────────────────────
// services/tareas/cambio_semana.py: sus tareas siguen en su clase; solo ese
// día va a la del otro grupo (lista y sala). La semana siguiente, la suya.

type OpcionSemana = {
  semana_id: number
  curso: string
  fecha: string
  dia: string
  tema: string
  destinos: { id: number; fecha: string; dia: string; tema: string; curso: string }[]
  cambio: number | null
}

function CambiarSemana({ alumno, onCerrar }: { alumno: Alumno; onCerrar: () => void }) {
  const { llamar } = useApi()
  const [lista, setLista] = useState<OpcionSemana[] | null>(null)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(0)
  const cargar = () =>
    llamar(`/alumno/${alumno.id}/semanas`, 'GET')
      .then((d) => setLista(d.semanas || []))
      .catch((e) => setError(e?.message || 'No se ha podido cargar'))
  React.useEffect(() => {
    cargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alumno.id])
  async function poner(semanaId: number, destinoId: number) {
    setOcupado(semanaId)
    try {
      await llamar('/alumno/cambio', 'PUT', { user_id: alumno.id, semana_id: semanaId, destino_id: destinoId })
      toast.success(destinoId ? 'Hecho: esa semana va a la otra clase' : 'Hecho: vuelve a su clase')
      await cargar()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido')
    } finally {
      setOcupado(0)
    }
  }
  return (
    <div className="fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-6" style={{ zIndex: 'var(--z-modal, 1000)' as any }}>
      <div className="absolute inset-0 bg-[#0a1656]/40" onClick={onCerrar} />
      <div className="relative w-full sm:max-w-[560px] max-h-[85dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-[18px] font-bold text-[#0B1033]" style={POPPINS}>
              Cambiar una semana · {alumno.nombre}
            </h3>
            <p className="mt-1 text-[13.5px] text-[#5B6382]">
              Esa semana va a la clase del otro grupo. Sus tareas siguen en su clase y la semana siguiente vuelve a la suya.
            </p>
          </div>
          <button onClick={onCerrar} aria-label="Cerrar" className="p-1.5 rounded-lg text-[#6B7393] hover:bg-[#F2F5FB]">
            <X size={18} />
          </button>
        </div>
        <div className="mt-4 space-y-3">
          {error ? <p className="text-[13.5px] text-[#B42323]">{error}</p> : null}
          {lista === null && !error ? <p className="text-[13.5px] text-[#6B7393]">Cargando…</p> : null}
          {lista && !lista.length ? (
            <p className="text-[13.5px] text-[#6B7393]">
              No hay semanas que vengan con la misma clase en el otro grupo. Hace falta que la semana esté creada en las dos clases.
            </p>
          ) : null}
          {(lista || []).map((o) => (
            <div key={o.semana_id} className="rounded-xl border border-[#E4E8F2] p-3.5">
              <p className="text-[12.5px] text-[#6B7393]">
                {o.curso} · {o.dia}
              </p>
              <p className="text-[14.5px] font-semibold text-[#0B1033]">{o.tema || 'Clase de la semana'}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {o.cambio ? (
                  <>
                    <span className="inline-flex items-center h-8 px-3 rounded-lg bg-[#EAF0FE] text-[13px] font-semibold text-[#0b2da0]">
                      Va a la del {o.destinos.find((d) => d.id === o.cambio)?.dia || 'otro grupo'}
                    </span>
                    <button
                      disabled={ocupado === o.semana_id}
                      onClick={() => poner(o.semana_id, 0)}
                      className="h-8 px-3 rounded-lg border border-[#DDE3F0] text-[13px] font-semibold text-[#3B4262] hover:border-[#0b2da0]"
                    >
                      Deshacer
                    </button>
                  </>
                ) : (
                  o.destinos.map((d) => (
                    <button
                      key={d.id}
                      disabled={ocupado === o.semana_id}
                      onClick={() => poner(o.semana_id, d.id)}
                      className="h-8 px-3 rounded-lg border border-[#DDE3F0] text-[13px] font-semibold text-[#0b2da0] hover:border-[#0b2da0]"
                    >
                      Ir a la del {d.dia}
                    </button>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function OrganizarPage() {
  const { org, token, base } = useApi()
  const qc = useQueryClient()
  const [vista, setVista] = useState<'alumnos' | 'clases'>('alumnos')
  const { data, isError } = useQuery<Datos>({
    queryKey: ['organizar', org?.id],
    queryFn: async () => {
      const r = await fetch(base, { headers: { Authorization: `Bearer ${token}` } })
      if (!r.ok) throw new Error(String(r.status))
      return r.json()
    },
    enabled: !!org?.id && !!token,
    staleTime: 15_000,
  })
  const recargar = () => qc.invalidateQueries({ queryKey: ['organizar', org?.id] })

  return (
    <div className="hoja-panel mx-auto max-w-[1320px] space-y-5 px-4 py-6 pb-24 sm:px-9 sm:py-8">
      <CabeceraPagina titulo="Grupos" descripcion="Qué clases en directo ve cada alumno, y por qué grupo las ve." />
      <Segmentado
        opciones={[
          { id: 'alumnos', label: 'Alumnos' },
          { id: 'clases', label: 'Clases' },
        ]}
        valor={vista}
        onChange={setVista}
      />
      {isError ? (
        <p className="text-[14px] text-[#2b3157]">Esta página es del equipo de la escuela.</p>
      ) : !data ? (
        <div data-cargando className={`${TARJETA} h-[320px] animate-pulse`} />
      ) : vista === 'alumnos' ? (
        <Alumnos datos={data} recargar={recargar} />
      ) : (
        <Clases datos={data} recargar={recargar} />
      )}
    </div>
  )
}
