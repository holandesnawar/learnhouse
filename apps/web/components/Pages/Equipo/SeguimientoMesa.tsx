'use client'
/**
 * Seguimiento en el Panel nuevo (28/12/2026, en pruebas): una tabla con todos los
 * alumnos y, al lado, el elegido con sus notas semana a semana. Son los mismos
 * datos y las mismas piezas que `SeguimientoAlumnos` (quien no ve el Panel nuevo,
 * y el móvil, siguen con la lista). Los filtros y el guardado viven allí.
 */
import React, { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Search } from 'lucide-react'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import { FichaDeAlumno } from '@components/Dashboard/Pages/Panel/Ficha'
import { BOTON, SUB, TABLA, TARJETA, TD, TH } from '@components/Dashboard/Pages/Panel/ui'
import { EnTramos } from '@components/Dashboard/Pages/Panel/useTramos'
import { mediaSrc } from '@services/messages/direct'
import type { AlumnoSeguimiento, NotaSeguimiento } from '@services/equipo/equipo'
import { rangoSemana } from './TemaSemana'
import WhatsAppAlumno from './WhatsAppAlumno'
import { colorEstado, diaCorto, Editor, enOrden, esMia, masSemanas, nombreEstado, NotaConQuien, peorEstado, type CamposNota, type FiltroSeguimiento, type Soy } from './SeguimientoAlumnos'

const FILTROS: { id: FiltroSeguimiento; nombre: string }[] = [
  { id: 'todos', nombre: 'Todos' },
  { id: 'atencion', nombre: 'Necesita atención' },
  { id: 'regular', nombre: 'Regular' },
  { id: 'bien', nombre: 'Va bien' },
  { id: 'sin', nombre: 'Sin nota' },
]
/** Lo primero que dice una nota, para leerla sin abrirla. */
const resumen = (n?: NotaSeguimiento) => (n ? n.como_va || n.necesita || n.preocupa || '' : '')
const cara = (a: AlumnoSeguimiento) => (a.avatar ? mediaSrc(a.avatar) : null)

function Lado({ alumno, notas, semana, esta, soy, onGuardar }: { alumno: AlumnoSeguimiento; notas: NotaSeguimiento[]; semana: string; esta: string; soy: Soy; onGuardar: (d: CamposNota) => Promise<void> }) {
  const [editando, setEditando] = useState(false)
  const [ficha, setFicha] = useState(false)
  useEffect(() => setEditando(false), [semana])
  const deEsta = enOrden(notas.filter((n) => n.semana === semana))
  const mia = deEsta.find((n) => esMia(n, soy))
  const antes = Array.from(new Set(notas.filter((n) => n.semana < semana).map((n) => n.semana))).sort((a, b) => (a < b ? 1 : -1))
  const titulo = 'text-[13.5px] font-semibold text-[#0e1330]'
  const trozo = 'px-5 py-4 border-t border-[#eef0f6]'
  return (
    <>
    <aside className={`${TARJETA} overflow-hidden lg:sticky lg:top-[calc(var(--cab)+16px)] lg:max-h-[calc(100dvh-var(--cab)-32px)] lg:overflow-y-auto`}>
      <div className="flex items-center gap-3 px-5 pt-5 pb-4">
        <AvatarPersona nombre={alumno.nombre} src={cara(alumno)} size={42} />
        <div className="min-w-0">
          <p className="text-[16px] font-semibold text-[#0e1330] leading-snug">{alumno.nombre}</p>
          <p className="text-[12.5px] text-[#5a6184]">{alumno.grupos.join(' · ') || 'Sin grupo'}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 px-5 pb-5">
        <WhatsAppAlumno alumno={alumno} yo={soy.nombre || ''} />
        {soy.admin ? (
          <button type="button" onClick={() => setFicha(true)} className={BOTON}>
            Ver ficha
          </button>
        ) : null}
      </div>
      <div className={trozo}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <p className={titulo}>{semana === esta ? 'Esta semana' : rangoSemana(semana)}</p>
          {!editando ? (
            <button type="button" onClick={() => setEditando(true)} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1546d6] hover:underline">
              <Pencil size={13} /> {mia ? 'Cambiar' : 'Escribir'}
            </button>
          ) : null}
        </div>
        <div className="space-y-3">
          {deEsta
            .filter((n) => !(editando && n === mia))
            .map((n) => (
              <NotaConQuien key={`${n.tipo || 'd'}-${n.por_id || 0}`} nota={n} />
            ))}
          {!deEsta.length && !editando ? <p className="text-[14px] text-[#5a6184]">Todavía no hay nota.</p> : null}
        </div>
        {editando ? (
          <Editor
            nota={mia}
            onCerrar={() => setEditando(false)}
            onGuardar={async (d) => {
              await onGuardar(d)
              setEditando(false)
            }}
          />
        ) : null}
      </div>
      {antes.map((sem) => (
        <div key={sem} className={trozo}>
          <p className={`${titulo} mb-2`}>{rangoSemana(sem)}</p>
          <div className="space-y-3">
            {enOrden(notas.filter((n) => n.semana === sem)).map((n) => (
              <NotaConQuien key={`${n.tipo || 'd'}-${n.por_id || 0}`} nota={n} />
            ))}
          </div>
        </div>
      ))}
    </aside>
    {/* Fuera de lo pegajoso: dentro, la barra de arriba tapaba la cabecera de la ficha. */}
    {ficha ? <FichaDeAlumno userId={alumno.user_id} nombre={alumno.nombre} onClose={() => setFicha(false)} /> : null}
    </>
  )
}

export default function SeguimientoMesa({
  lista,
  cuentas,
  notasDe,
  semana,
  esta,
  onSemana,
  filtro,
  onFiltro,
  buscar,
  onBuscar,
  grupos,
  grupo,
  onGrupo,
  soy,
  onGuardar,
}: {
  lista: AlumnoSeguimiento[]
  cuentas: Record<FiltroSeguimiento, number>
  notasDe: (id: number) => NotaSeguimiento[]
  semana: string
  esta: string
  onSemana: (s: string) => void
  filtro: FiltroSeguimiento
  onFiltro: (f: FiltroSeguimiento) => void
  buscar: string
  onBuscar: (t: string) => void
  grupos: string[]
  grupo: string
  onGrupo: (g: string) => void
  soy: Soy
  onGuardar: (id: number, semana: string, d: CamposNota) => Promise<void>
}) {
  const [id, setId] = useState(0)
  const elegido = lista.find((a) => a.user_id === id) || lista[0]
  const flecha = 'w-8 h-8 inline-flex items-center justify-center rounded-lg text-[#5a6184] hover:text-[#0e1330] disabled:opacity-35'
  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_364px] gap-4 items-start">
      <div className={`${TARJETA} overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-2 p-3 border-b border-[#e3e6f0]">
          <div className="pz-seg flex p-[3px]">
            {FILTROS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filtro === f.id}
                onClick={() => onFiltro(f.id)}
                className={`h-[30px] px-3 rounded-[7px] text-[13px] whitespace-nowrap ${filtro === f.id ? 'pz-on font-semibold' : 'font-medium text-[#5a6184] hover:text-[#0e1330]'}`}
              >
                {f.nombre} <span className="ml-0.5 text-[12px] font-medium tabular-nums opacity-75">{cuentas[f.id]}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 px-3 py-2.5 border-b border-[#eef0f6]">
          <label className="flex-1 min-w-[180px] flex items-center gap-2 h-9 px-3 rounded-lg bg-[#f4f6fb] text-[#5a6184]">
            <Search size={15} />
            <input value={buscar} onChange={(e) => onBuscar(e.target.value)} placeholder="Buscar alumno" className="flex-1 min-w-0 bg-transparent text-[14px] text-[#0e1330] placeholder:text-[#5a6184] outline-none" />
          </label>
          {grupos.length ? (
            <select value={grupo} onChange={(e) => onGrupo(e.target.value)} aria-label="Grupo" className="h-9 max-w-[220px] rounded-lg border border-[#d5d9e8] bg-white px-2.5 text-[13.5px] text-[#0e1330]">
              <option value="">Todos los grupos</option>
              {grupos.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          ) : null}
          <div className="h-9 flex items-center rounded-lg border border-[#d5d9e8]">
            <button type="button" aria-label="Semana anterior" onClick={() => onSemana(masSemanas(semana, -1))} className={flecha}>
              <ChevronLeft size={16} />
            </button>
            <span className="px-1 text-[13px] font-semibold text-[#0e1330] whitespace-nowrap">{rangoSemana(semana)}</span>
            <button type="button" aria-label="Semana siguiente" disabled={semana >= esta} onClick={() => onSemana(masSemanas(semana, 1))} className={flecha}>
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
        {lista.length ? (
          <EnTramos lista={lista} clave={`${buscar}|${grupo}|${filtro}`}>
            {(visibles) => (
              <table className={`${TABLA} table-fixed`}>
                <thead>
                  <tr>
                    <th className={`${TH} w-[40%] !pl-4`}>Alumno</th>
                    <th className={TH}>{semana === esta ? 'Esta semana' : 'Esa semana'}</th>
                    <th className={`${TH} w-[112px]`}>Última vez</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((a) => {
                    const suyas = enOrden(notasDe(a.user_id).filter((n) => n.semana === semana))
                    const estado = peorEstado(suyas)
                    const on = a.user_id === elegido?.user_id
                    return (
                      <tr key={a.user_id} onClick={() => setId(a.user_id)} className={`cursor-pointer ${on ? 'bg-[#f0f4ff]' : 'hover:bg-[#f9fafd]'}`}>
                        <td className={`${TD} !pl-4`}>
                          <button type="button" aria-pressed={on} className="w-full flex items-center gap-3 text-left">
                            <AvatarPersona nombre={a.nombre} src={cara(a)} size={34} />
                            <span className="min-w-0">
                              <span className="block truncate font-semibold text-[#0e1330]">{a.nombre}</span>
                              <span className="block truncate text-[12.5px] text-[#5a6184]">{a.grupos.join(' · ') || 'Sin grupo'}</span>
                            </span>
                          </button>
                        </td>
                        <td className={TD}>
                          <span className="inline-flex items-center gap-2 font-medium">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: colorEstado(estado) }} />
                            {nombreEstado(estado) || (suyas.length ? 'Con nota' : 'Sin nota')}
                          </span>
                          {resumen(suyas[0]) ? <span className={`${SUB} truncate !text-[#5a6184]`}>{resumen(suyas[0])}</span> : null}
                        </td>
                        <td className={`${TD} whitespace-nowrap`}>{a.ultima_vez ? diaCorto(a.ultima_vez) : 'No ha entrado'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </EnTramos>
        ) : (
          <p className="px-4 py-10 text-center text-[14px] text-[#5a6184]">Ningún alumno con ese filtro.</p>
        )}
      </div>
      {elegido ? <Lado key={elegido.user_id} alumno={elegido} notas={notasDe(elegido.user_id)} semana={semana} esta={esta} soy={soy} onGuardar={(d) => onGuardar(elegido.user_id, semana, d)} /> : null}
    </div>
  )
}
