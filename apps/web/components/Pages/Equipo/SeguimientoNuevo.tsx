'use client'
/**
 * Seguimiento en el Panel nuevo (28/12/2026). Usuario: «está guay pero simple, me
 * faltan opciones». Cómo va cada alumno lo dice la escuela; cada uno tiene su
 * próximo paso (qué, quién y qué día), sus tres tutorías y toda su historia junta.
 * Lo calcula el servidor (apps/api/src/services/equipo/pasos.py). La ven los
 * administradores y, desde el 30/12/2026, también el monitor: sin dinero, con su
 * propia ficha (`FichaInstructor`) y «Ver como».
 */
import React, { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { ChevronLeft, ChevronRight, Loader2, Search, X } from 'lucide-react'
import { useMediaQuery } from 'usehooks-ts'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import EnElCuerpo from '@components/Objects/EnElCuerpo'
import { FichaDeAlumno } from '@components/Dashboard/Pages/Panel/Ficha'
import { BOTON, Cifra, CifraFiltro, ROJO, TABLA, TARJETA, TD, TH, Tira } from '@components/Dashboard/Pages/Panel/ui'
import { EnTramos } from '@components/Dashboard/Pages/Panel/useTramos'
import { coincide } from '@/lib/nawar/buscar'
import { confirmar } from '@/lib/nawar/confirmar'
import { useRecordado } from '@/lib/nawar/recordado'
import { cuandoToca, enElFiltro, porUrgencia, type FiltroMesa } from '@/lib/nawar/seguimiento'
import { mediaSrc } from '@services/messages/direct'
import {
  cambiarPaso, cerrarPaso, getMesaSeguimiento, guardarNotaSeguimiento, ponerPaso, quitarPaso,
  type AlumnoMesa, type EstadoComoVa, type MesaSeguimiento, type PasoAlumno, type SemanaMesa,
} from '@services/equipo/equipo'
import { diaCorto, Editor, esMia, type CamposNota } from './SeguimientoAlumnos'
import { rangoSemana } from './TemaSemana'
import WhatsAppAlumno from './WhatsAppAlumno'
import { FormHecho, FormPaso } from './PasoAlumno'
import FichaInstructor from './FichaInstructor'
import { BotonVerComo } from '@components/Objects/VerComo/VerComo'

const ESTADO: Record<EstadoComoVa, { nombre: string; color: string }> = {
  atencion: { nombre: 'Necesita atención', color: '#c8322b' },
  regular: { nombre: 'Regular', color: '#c28a1a' },
  bien: { nombre: 'Va bien', color: '#0e8a4f' },
  nuevo: { nombre: 'Nuevo', color: '#1546d6' },
  pausa: { nombre: 'En pausa', color: '#b4bbd1' },
  terminado: { nombre: 'Ha terminado', color: '#b4bbd1' },
}
const FILTROS: { id: FiltroMesa; nombre: string }[] = [
  { id: 'todos', nombre: 'Todos' },
  { id: 'atencion', nombre: 'Atención' },
  { id: 'regular', nombre: 'Regular' },
  { id: 'bien', nombre: 'Va bien' },
]
const cara = (a: AlumnoMesa) => (a.avatar ? mediaSrc(a.avatar) : null)
const corto = (a: AlumnoMesa) => [a.modulo, a.camino === 'terminado' ? '' : `sem. ${a.semana}`].filter(Boolean).join(' · ')
const donde = (a: AlumnoMesa) => [a.modulo, a.camino === 'terminado' ? '' : `Semana ${a.semana} de 16`].filter(Boolean).join(' · ')

/** Seis barritas, de la semana más vieja a la de ahora. */
function Barritas({ semanas }: { semanas: SemanaMesa[] }) {
  const lista = [...semanas].reverse()
  const max = Math.max(6, ...lista.map((s) => s.total))
  return (
    <span className="flex h-8 items-end gap-1">
      {lista.map((s) => (
        <span
          key={s.lunes}
          title={`${rangoSemana(s.lunes)}: ${s.antes_de_entrar ? 'aún no había entrado' : s.frase}`}
          className="w-[9px] rounded-[2px]"
          style={{ height: s.total ? Math.max(4, Math.round((s.total / max) * 32)) : 2, background: s.total ? '#1546d6' : '#ccd2e4' }}
        />
      ))}
    </span>
  )
}

function Proximo({ a, hoy }: { a: AlumnoMesa; hoy: string }) {
  const p = a.pasos[0]
  if (!p)
    return a.sugerido ? (
      <>
        <span className="block truncate text-[14px] text-[#0e1330]">{a.sugerido.que}</span>
        <span className="block truncate text-[12.5px] text-[#1546d6]">Propuesto: ponle día</span>
      </>
    ) : (
      <span className="text-[13.5px] text-[#5a6184]">Sin paso</span>
    )
  return (
    <>
      <span className="block truncate text-[14px] font-semibold text-[#0e1330]">{p.que}</span>
      <span className="block truncate text-[12.5px]" style={{ color: p.vencido ? ROJO : '#4a5178', fontWeight: p.vencido ? 600 : 400 }}>
        {p.quien.split(' ')[0]} · {cuandoToca(p.dia, hoy)}
      </span>
    </>
  )
}

type Abierto = '' | 'paso' | 'tutoria' | 'nota' | `hecho-${number}` | `cambiar-${number}`

function Lado({ a, d, semana, orgId, token, onCambio, onCerrar }: { a: AlumnoMesa; d: MesaSeguimiento; semana: string; orgId: number; token: string; onCambio: () => Promise<void>; onCerrar?: () => void }) {
  const [abierto, setAbierto] = useState<Abierto>('')
  const [ficha, setFicha] = useState(false)
  const [todo, setTodo] = useState(false)
  const w = a.semanas.find((s) => s.lunes === semana) || a.semanas[0]
  const notas = a.notas.filter((n) => n.semana === w.lunes)
  const mia = notas.find((n) => esMia(n, d.soy))
  const tutoria = a.tutorias.find((t) => !t.hecha)
  const hechas = a.tutorias.filter((t) => t.hecha).length
  const conTutoria = a.pasos.some((p) => p.tipo === 'tutoria')
  const entregadas = w.tareas.filter((t) => t.estado !== 'pendiente').length

  const hacer = async (f: () => Promise<unknown>, dicho: string) => {
    try {
      await f()
      toast.success(dicho)
      setAbierto('')
      await onCambio()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido guardar')
    }
  }
  const quitar = async (p: PasoAlumno) => {
    if (await confirmar(`¿Quitar «${p.que}»?`, { boton: 'Quitar' })) hacer(() => quitarPaso(orgId, p.id, token), 'Quitado')
  }
  const enlace = 'text-[13.5px] font-medium text-[#1546d6] hover:underline'
  const titulo = 'text-[15px] font-semibold text-[#0e1330]'
  const dato = (t: string, v: string, mal = false) => (
    <li key={t} className="flex items-baseline justify-between gap-3 border-t border-[#eef0f6] py-2.5 text-[14px]">
      <span className="text-[#2b3157]">{t}</span>
      <b className="text-right font-semibold tabular-nums" style={{ color: mal ? ROJO : '#0e1330' }}>
        {v}
      </b>
    </li>
  )
  const historia = todo ? a.historia : a.historia.slice(0, 5)

  return (
    <>
      <div className="flex items-start gap-3 px-5 pb-4 pt-5">
        <AvatarPersona nombre={a.nombre} src={cara(a)} size={44} />
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-semibold leading-snug text-[#0e1330]">{a.nombre}</p>
          <p className="text-[13.5px] text-[#4a5178]">{donde(a) || a.grupos.join(' · ')}</p>
        </div>
        {onCerrar ? (
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="p-1 text-[#5a6184] hover:text-[#0e1330]">
            <X size={20} />
          </button>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 px-5 pb-5 [&>button]:!px-2.5">
        <WhatsAppAlumno alumno={a} yo={d.soy.nombre || ''} />
        <button type="button" onClick={() => setAbierto(abierto === 'nota' ? '' : 'nota')} className={BOTON}>
          Nota
        </button>
        {tutoria && !conTutoria ? (
          <button type="button" onClick={() => setAbierto(abierto === 'tutoria' ? '' : 'tutoria')} className={BOTON}>
            Tutoría
          </button>
        ) : null}
        <button type="button" onClick={() => setFicha(true)} className={BOTON}>
          Ficha
        </button>
        <BotonVerComo orgId={orgId} userId={a.user_id} nombre={a.nombre} />
      </div>

      {abierto === 'nota' ? (
        <div className="px-5 pb-5">
          <Editor
            nota={mia}
            onCerrar={() => setAbierto('')}
            onGuardar={(c: CamposNota) => hacer(() => guardarNotaSeguimiento(orgId, a.user_id, w.lunes, c, token), 'Nota guardada')}
          />
        </div>
      ) : null}

      <div className="mx-5 mb-5 space-y-4 rounded-xl bg-[#f0f4ff] p-4">
        {abierto === 'tutoria' && tutoria ? (
          <FormPaso
            titulo={`${tutoria.nombre} (${tutoria.numero} de 3)`}
            conHora
            gente={d.gente}
            soy={d.soy.id}
            hoy={d.hoy}
            onCerrar={() => setAbierto('')}
            onGuardar={(p) => hacer(() => ponerPaso(orgId, a.user_id, { ...p, tipo: 'tutoria' }, token), 'Tutoría puesta')}
          />
        ) : null}
        {a.pasos.map((p) => (
          <div key={p.id}>
            <p className="text-[13px] font-semibold" style={{ color: p.vencido ? ROJO : '#1546d6' }}>
              {cuandoToca(p.dia, d.hoy)}
              {p.hora ? ` · ${p.hora}` : ''}
            </p>
            <p className="mt-0.5 text-[15.5px] font-semibold leading-snug text-[#0e1330]">
              {p.que}
              {p.tipo ? ` (${p.numero} de 3)` : ''}
            </p>
            <p className="text-[13.5px] text-[#4a5178]">Lo lleva {p.quien}</p>
            {abierto === `hecho-${p.id}` ? (
              <FormHecho tutoria={!!p.tipo} onCerrar={() => setAbierto('')} onGuardar={(r) => hacer(() => cerrarPaso(orgId, p.id, r, token), 'Hecho')} />
            ) : abierto === `cambiar-${p.id}` ? (
              <div className="mt-3">
                <FormPaso
                  paso={p}
                  conHora={!!p.tipo}
                  pedirQue={!p.tipo}
                  gente={d.gente}
                  soy={d.soy.id}
                  hoy={d.hoy}
                  onCerrar={() => setAbierto('')}
                  onGuardar={(c) => hacer(() => cambiarPaso(orgId, p.id, c, token), 'Cambiado')}
                />
              </div>
            ) : (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setAbierto(`hecho-${p.id}`)} className="pz-pri h-9 rounded-lg bg-[#1d0084] px-4 text-[14px] font-semibold text-white">
                  Hecho
                </button>
                <button type="button" onClick={() => setAbierto(`cambiar-${p.id}`)} className={`${BOTON} !h-9`}>
                  Cambiar
                </button>
                <button type="button" onClick={() => quitar(p)} className="px-2 text-[13.5px] font-medium text-[#4a5178] hover:text-[#c8322b]">
                  Quitar
                </button>
              </div>
            )}
          </div>
        ))}
        {abierto === 'paso' ? (
          <FormPaso
            pedirQue
            propuesto={a.pasos.length ? '' : a.sugerido?.que || ''}
            gente={d.gente}
            soy={d.soy.id}
            hoy={d.hoy}
            onCerrar={() => setAbierto('')}
            onGuardar={(p) => hacer(() => ponerPaso(orgId, a.user_id, { ...p, motivo: a.sugerido && p.que === a.sugerido.que ? a.sugerido.motivo : '' }, token), 'Paso puesto')}
          />
        ) : abierto !== 'tutoria' && !a.pasos.length ? (
          <div>
            <p className="text-[13px] font-semibold text-[#1546d6]">Próximo paso</p>
            <p className="mt-0.5 text-[15.5px] font-semibold leading-snug text-[#0e1330]">{a.sugerido ? a.sugerido.que : 'Ninguno puesto'}</p>
            {a.sugerido?.por_que ? <p className="text-[13.5px] text-[#4a5178]">{a.sugerido.por_que}</p> : null}
            <button type="button" onClick={() => setAbierto('paso')} className="pz-pri mt-3 h-9 rounded-lg bg-[#1d0084] px-4 text-[14px] font-semibold text-white">
              {a.sugerido ? 'Poner día y persona' : 'Poner uno'}
            </button>
          </div>
        ) : null}
        {a.pasos.length && abierto === '' ? (
          <button type="button" onClick={() => setAbierto('paso')} className={enlace}>
            Añadir otro
          </button>
        ) : null}
      </div>

      <div className="px-5 pb-5">
        <p className={`${titulo} mb-2.5`}>{w === a.semanas[0] ? 'Esta semana' : rangoSemana(w.lunes)}</p>
        <ul>
          {dato('Partes de la formación', String(w.hechas))}
          {dato('Clases en directo', w.directo.posibles ? `${w.directo.fue} de ${w.directo.posibles}` : 'No ha habido', !!w.directo.posibles && !w.directo.fue)}
          {w.tareas.length ? dato('Tareas', `${entregadas} de ${w.tareas.length}`, !entregadas) : null}
          {dato('Tutorías', `${hechas} de 3`)}
          {dato('Entró por última vez', a.ultima_entrada ? diaCorto(a.ultima_entrada) : 'Nunca')}
        </ul>
        {a.objetivo || a.problema ? (
          <p className="border-t border-[#eef0f6] pt-3 text-[14px] leading-relaxed text-[#2b3157]">
            {[a.objetivo_texto || a.objetivo ? `Quiere el holandés para: ${(a.objetivo_texto || a.objetivo).replace(/\.$/, '')}.` : '', a.problema ? `Lo que más le cuesta: ${a.problema.replace(/\.$/, '')}.` : ''].filter(Boolean).join(' ')}
          </p>
        ) : null}
      </div>

      <div className="px-5 pb-6">
        <p className={`${titulo} mb-3`}>Historia</p>
        {historia.length ? (
          <ul className="space-y-4">
            {historia.map((h, i) => (
              <li key={`${h.at}-${i}`} className="grid grid-cols-[52px_minmax(0,1fr)] gap-3 text-[14px]">
                <span className="pt-px text-[13px] text-[#4a5178]">{diaCorto(h.dia)}</span>
                <span className="min-w-0">
                  <span className="block font-semibold text-[#0e1330]">
                    {h.titulo}
                    {h.por ? <span className="font-normal text-[#4a5178]"> · {h.por.split(' ')[0]}</span> : null}
                  </span>
                  {h.texto ? <span className="block whitespace-pre-wrap leading-relaxed text-[#2b3157]">{h.texto}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-[#2b3157]">Aquí saldrán las notas, los WhatsApp, las llamadas y las tutorías.</p>
        )}
        {a.historia.length > 5 ? (
          <button type="button" onClick={() => setTodo(!todo)} className={`${enlace} mt-4`}>
            {todo ? 'Ver menos' : `Ver todo (${a.historia.length})`}
          </button>
        ) : null}
      </div>
      {ficha ? (
        d.soy.admin ? (
          <FichaDeAlumno userId={a.user_id} nombre={a.nombre} onClose={() => setFicha(false)} />
        ) : (
          <EnElCuerpo>
            <FichaInstructor orgId={orgId} token={token} userId={a.user_id} nombre={a.nombre} whatsapp={<WhatsAppAlumno alumno={a} yo={d.soy.nombre || ''} />} onClose={() => setFicha(false)} />
          </EnElCuerpo>
        )
      ) : null}
    </>
  )
}

export default function SeguimientoNuevo({ orgId, token }: { orgId: number; token: string }) {
  const [d, setD] = useRecordado<MesaSeguimiento | null>('seguimiento-mesa', null)
  const [error, setError] = useState('')
  const [i, setI] = useState(0) // cuántas semanas atrás
  const [filtro, setFiltro] = useState<FiltroMesa>('todos')
  const [buscar, setBuscar] = useState('')
  const [grupo, setGrupo] = useState('')
  const [id, setId] = useState(0)
  const ancho = useMediaQuery('(min-width: 1100px)')

  const cargar = useCallback(async () => {
    if (!orgId || !token) return
    try {
      setD(await getMesaSeguimiento(orgId, token))
      setError('')
    } catch (e: any) {
      setError(e?.message || 'No se ha podido cargar el seguimiento')
    }
  }, [orgId, token, setD])
  useEffect(() => {
    cargar()
  }, [cargar])

  if (!d)
    return error ? (
      <p className="text-[14px] text-[#c8322b]">{error}</p>
    ) : (
      <div data-cargando className="flex justify-center py-20">
        <Loader2 className="animate-spin text-gray-400" size={26} />
      </div>
    )

  const semanas = (d.alumnos[0]?.semanas || []).map((s) => s.lunes)
  const semana = semanas[i] || semanas[0] || ''
  const de = (a: AlumnoMesa) => a.semanas.find((s) => s.lunes === semana) || a.semanas[0]
  const grupos = Array.from(new Set(d.alumnos.flatMap((a) => a.grupos))).sort()
  const suyos = d.alumnos.filter((a) => !grupo || a.grupos.includes(grupo))
  const lista = suyos.filter((a) => coincide(buscar, a.nombre) && enElFiltro(a, filtro, d.hoy)).sort(porUrgencia)
  const elegido = lista.find((a) => a.user_id === id) || (ancho ? lista[0] : undefined)
  const conClase = suyos.filter((a) => de(a).directo.posibles)
  const vinieron = conClase.filter((a) => de(a).directo.fue).length
  const cuenta = (f: FiltroMesa) => suyos.filter((a) => enElFiltro(a, f, d.hoy)).length
  const vencidos = suyos.filter((a) => a.pasos.some((p) => p.vencido)).length
  const alternar = (f: FiltroMesa) => setFiltro(filtro === f ? 'todos' : f)
  const flecha = 'w-8 h-8 inline-flex items-center justify-center text-[#5a6184] hover:text-[#0e1330] disabled:opacity-35'
  const lado = elegido ? <Lado key={elegido.user_id} a={elegido} d={d} semana={semana} orgId={orgId} token={token} onCambio={cargar} onCerrar={ancho ? undefined : () => setId(0)} /> : null

  return (
    <div className="space-y-5">
      <Tira>
        <CifraFiltro rotulo="Necesitan atención" valor={cuenta('atencion')} nota={`de ${suyos.length} alumnos`} activo={filtro === 'atencion'} onClick={() => alternar('atencion')} />
        <CifraFiltro rotulo="Pasos para hoy" valor={cuenta('hoy')} nota={vencidos ? `${vencidos} con el día pasado` : 'Ninguno con el día pasado'} activo={filtro === 'hoy'} onClick={() => alternar('hoy')} />
        <Cifra rotulo={i ? 'Vinieron a clase esa semana' : 'Vinieron a clase esta semana'} valor={conClase.length ? `${Math.round((vinieron / conClase.length) * 100)} %` : '—'} nota={conClase.length ? `${vinieron} de ${conClase.length} ${conClase.length === 1 ? 'alumno' : 'alumnos'}` : 'Aún no ha habido clase'} />
        <Cifra rotulo="Tutorías este mes" valor={d.tutorias_mes.hechas} nota={d.tutorias_mes.puestas === 1 ? '1 más con día puesto' : `${d.tutorias_mes.puestas} más con día puesto`} />
      </Tira>
      <div className="grid grid-cols-1 items-start gap-4 min-[1100px]:grid-cols-[minmax(0,1fr)_336px] min-[1500px]:grid-cols-[minmax(0,1fr)_380px]">
        <div className={`${TARJETA} overflow-hidden`}>
          <div className="flex flex-wrap items-center gap-2 border-b border-[#e3e6f0] p-3">
            <div className="pz-seg flex max-w-full overflow-x-auto rounded-[10px] bg-[#e8ebf5] p-[3px]">
              {FILTROS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={filtro === f.id}
                  onClick={() => setFiltro(f.id)}
                  className={`h-[30px] whitespace-nowrap rounded-[7px] px-3 text-[13px] ${filtro === f.id ? 'pz-on bg-white font-semibold text-[#0e1330]' : 'font-medium text-[#5a6184] hover:text-[#0e1330]'}`}
                >
                  {f.nombre} <span className="ml-0.5 text-[12px] font-medium tabular-nums opacity-75">{cuenta(f.id)}</span>
                </button>
              ))}
            </div>
            <div className="flex h-9 items-center sm:ml-auto rounded-lg border border-[#d5d9e8]">
              <button type="button" aria-label="Semana anterior" disabled={i >= semanas.length - 1} onClick={() => setI(i + 1)} className={flecha}>
                <ChevronLeft size={16} />
              </button>
              <span className="whitespace-nowrap px-1 text-[13px] font-semibold text-[#0e1330]">{semana ? rangoSemana(semana) : ''}</span>
              <button type="button" aria-label="Semana siguiente" disabled={!i} onClick={() => setI(i - 1)} className={flecha}>
                <ChevronRight size={16} />
              </button>
            </div>
            <div className="flex w-full items-center gap-2">
            <label className="flex h-9 min-w-[150px] flex-1 items-center gap-2 rounded-lg bg-[#f4f6fb] px-3 text-[#5a6184]">
              <Search size={15} />
              <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar alumno" className="min-w-0 flex-1 bg-transparent text-[14px] text-[#0e1330] outline-none placeholder:text-[#5a6184]" />
            </label>
            {grupos.length ? (
              <select value={grupo} onChange={(e) => setGrupo(e.target.value)} aria-label="Grupo" className="h-9 max-w-[180px] rounded-lg border border-[#d5d9e8] bg-white px-2.5 text-[13.5px] text-[#0e1330]">
                <option value="">Todos los grupos</option>
                {grupos.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            ) : null}
            </div>
          </div>
          {lista.length ? (
            <EnTramos lista={lista} clave={`${buscar}|${grupo}|${filtro}`}>
              {(visibles) => (
                <table className={`${TABLA} table-fixed`}>
                  <thead className="max-sm:hidden">
                    <tr>
                      <th className={`${TH} !pl-4`}>Alumno</th>
                      <th className={`${TH} w-[168px]`}>Cómo va</th>
                      <th className={`${TH} w-[98px] max-md:hidden`}>6 semanas</th>
                      <th className={`${TH} w-[66px] max-md:hidden`}>Clases</th>
                      <th className={`${TH} w-[190px]`}>Próximo paso</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibles.map((a) => {
                      const on = ancho && a.user_id === elegido?.user_id
                      const e = ESTADO[a.como_va.estado]
                      const w = de(a)
                      const va = (
                        <span className="flex gap-2">
                          <span className="mt-[7px] h-2 w-2 shrink-0 rounded-full" style={{ background: e.color }} />
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-[#0e1330]">{e.nombre}</span>
                            <span className="block text-[12.5px] leading-snug text-[#4a5178]">{a.como_va.por_que}</span>
                          </span>
                        </span>
                      )
                      return (
                        <tr key={a.user_id} onClick={() => setId(a.user_id)} className={`cursor-pointer ${on ? 'bg-[#f0f4ff]' : 'hover:bg-[#f9fafd]'}`}>
                          <td className={`${TD} !pl-4`}>
                            <button type="button" aria-pressed={on} className="flex w-full items-center gap-3 text-left">
                              <AvatarPersona nombre={a.nombre} src={cara(a)} size={36} />
                              <span className="min-w-0">
                                <span className="line-clamp-2 font-semibold leading-snug text-[#0e1330]">{a.nombre}</span>
                                <span className="block truncate text-[12.5px] text-[#4a5178]">{corto(a) || 'Aún no ha empezado'}</span>
                              </span>
                            </button>
                            <span className="mt-2 block space-y-1.5 pl-12 sm:hidden">
                              {va}
                              <span className="block pl-4">
                                <Proximo a={a} hoy={d.hoy} />
                              </span>
                            </span>
                          </td>
                          <td className={`${TD} max-sm:hidden`}>{va}</td>
                          <td className={`${TD} max-md:hidden`}>
                            <Barritas semanas={a.semanas} />
                          </td>
                          <td className={`${TD} whitespace-nowrap tabular-nums max-md:hidden`}>{w.directo.posibles ? `${w.directo.fue} de ${w.directo.posibles}` : '—'}</td>
                          <td className={`${TD} max-sm:hidden`}>
                            <Proximo a={a} hoy={d.hoy} />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </EnTramos>
          ) : (
            <p className="px-4 py-10 text-center text-[14px] text-[#2b3157]">Ningún alumno con ese filtro.</p>
          )}
        </div>
        {ancho && lado ? <aside className={`${TARJETA} sticky top-[calc(var(--cab,3.5rem)+16px)] max-h-[calc(100dvh-var(--cab,3.5rem)-32px)] overflow-y-auto`}>{lado}</aside> : null}
      </div>
      {!ancho && lado ? (
        <EnElCuerpo>
          <div className="fixed inset-0 z-[900] flex justify-end bg-[#0B1020]/40" onClick={() => setId(0)}>
            <div className="h-full w-full max-w-[440px] overflow-y-auto bg-white" onClick={(ev) => ev.stopPropagation()} role="dialog" aria-label={elegido?.nombre}>
              {lado}
            </div>
          </div>
        </EnElCuerpo>
      ) : null}
    </div>
  )
}
