'use client'
/**
 * «Compartir el tablero» (11/12/2026), como en el Deck de Nextcloud: quién lo
 * ve (todo el equipo, o solo unas personas) y con quién se comparte, con
 * «Puede editar» o solo ver y comentar. Solo administradores. Desde el
 * 14/12/2026 compartir no avisa a nadie, y cada persona se puede marcar
 * «Oculta»: lo ve, pero no sale ni en la lista del tablero ni en el color
 * del título (una revisión extra sin que lo sepa el encargado).
 * El servidor: apps/api/src/services/produccion/compartir.py.
 */
import React, { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { EyeSlash, Globe, LockSimple, MagnifyingGlass, X } from '@phosphor-icons/react'
import { buscarPersonas, compartirTablero, getCompartido, type PersonaTablero, type TableroResumen } from '@services/produccion/produccion'
import FotoPersona from './FotoPersona'
import { PRIMARIO, SECUNDARIO, Ventana } from './Dialogos'

type Elegida = PersonaTablero & { editar: boolean; oculto: boolean }

export default function CompartirTablero({
  orgId,
  token,
  tablero,
  onHecho,
  onCerrar,
}: {
  orgId: number
  token: string
  tablero: TableroResumen
  onHecho: () => void
  onCerrar: () => void
}) {
  const [cargando, setCargando] = useState(true)
  const [visible, setVisible] = useState('')
  const [personas, setPersonas] = useState<Elegida[]>([])
  const [q, setQ] = useState('')
  const [resultados, setResultados] = useState<(PersonaTablero & { email?: string })[]>([])
  const [guardando, setGuardando] = useState(false)
  const reloj = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    getCompartido(orgId, tablero.id, token)
      .then((d) => {
        setVisible(d.visible || '')
        setPersonas(d.personas.map((p) => ({ ...p, editar: p.editar !== false, oculto: !!p.oculto })))
      })
      .catch((e) => toast.error(e?.message || 'No se ha podido abrir'))
      .finally(() => setCargando(false))
  }, [orgId, tablero.id, token])

  useEffect(() => {
    if (reloj.current) clearTimeout(reloj.current)
    if (q.trim().length < 2) {
      setResultados([])
      return
    }
    reloj.current = setTimeout(() => {
      buscarPersonas(orgId, q.trim(), token)
        .then(setResultados)
        .catch(() => setResultados([]))
    }, 250)
  }, [q, orgId, token])

  function anadir(p: PersonaTablero) {
    if (!personas.some((x) => x.id === p.id)) setPersonas([...personas, { ...p, editar: true, oculto: false }])
    setQ('')
    setResultados([])
  }

  async function guardar() {
    setGuardando(true)
    try {
      await compartirTablero(orgId, tablero.id, { visible, personas: personas.map((p) => ({ id: p.id, editar: p.editar, oculto: p.oculto })) }, token)
      toast.success('Guardado')
      onHecho()
      onCerrar()
    } catch (e: any) {
      toast.error(e?.message || 'No se ha podido guardar')
    }
    setGuardando(false)
  }

  const opcion = (activo: boolean) =>
    `flex-1 text-left rounded-xl border px-3.5 py-3 transition-colors ${activo ? 'border-[#0b2da0] bg-[#F5F7FE]' : 'border-[#E6E8EE] hover:border-[#C9CFDB]'}`

  return (
    <Ventana titulo={`Compartir «${tablero.titulo}»`} onCerrar={onCerrar} ancho={560}>
      {cargando ? (
        <p className="text-[14px] text-[#8A93A3]">Cargando…</p>
      ) : (
        <div className="space-y-6">
          <div>
            <p className="text-[13px] font-semibold text-[#0a1656] mb-2">Quién lo ve</p>
            <div className="flex flex-col sm:flex-row gap-2">
              <button onClick={() => setVisible('')} className={opcion(visible !== 'personas')}>
                <span className="flex items-center gap-2 text-[14px] font-semibold text-[#0B1020]">
                  <Globe size={17} /> Todo el equipo
                </span>
                <span className="mt-0.5 block text-[12.5px] text-[#4B5565]">Profes y dirección, y las personas de abajo.</span>
              </button>
              <button onClick={() => setVisible('personas')} className={opcion(visible === 'personas')}>
                <span className="flex items-center gap-2 text-[14px] font-semibold text-[#0B1020]">
                  <LockSimple size={17} /> Solo las personas elegidas
                </span>
                <span className="mt-0.5 block text-[12.5px] text-[#4B5565]">Y los administradores, que lo ven todo.</span>
              </button>
            </div>
          </div>

          <div>
            <p className="text-[13px] font-semibold text-[#0a1656] mb-2">Compartir con</p>
            <div className="relative">
              <MagnifyingGlass size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A0A7B5]" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Busca por nombre o correo"
                className="w-full h-10 rounded-lg border border-[#E6E8EE] pl-9 pr-3 text-[14px] outline-none focus:border-[#0b2da0]/50 focus:ring-[3px] focus:ring-[#0b2da0]/8"
              />
              {resultados.length ? (
                <div className="absolute z-10 left-0 right-0 mt-1.5 rounded-xl border border-[#E6E8EE] bg-white p-1.5 max-h-[260px] overflow-y-auto shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)]">
                  {resultados.map((p) => {
                    const ya = personas.some((x) => x.id === p.id)
                    return (
                      <button key={p.id} disabled={ya} onClick={() => anadir(p)} className="w-full flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-left disabled:opacity-40">
                        <FotoPersona id={p.id} nombre={p.nombre} size={26} />
                        <span className="flex-1 min-w-0">
                          <span className="block truncate text-[13.5px] text-[#0B1020]">{p.nombre}</span>
                          <span className="block truncate text-[12px] text-[#8A93A3]">{p.email}</span>
                        </span>
                        <span className="text-[11.5px] text-[#A0A7B5]">{ya ? 'Ya está' : p.rol}</span>
                      </button>
                    )
                  })}
                </div>
              ) : null}
            </div>

            <div className="mt-3 rounded-xl border border-[#E6E8EE] divide-y divide-[#EEF0F4]">
              {personas.length ? (
                personas.map((p) => (
                  <div key={p.id} className="flex items-center gap-2.5 px-3 py-2.5">
                    <FotoPersona id={p.id} nombre={p.nombre} size={28} />
                    <span className="flex-1 min-w-0">
                      <span className="block truncate text-[13.5px] font-medium text-[#0B1020]">{p.nombre}</span>
                      <span className="block text-[12px] text-[#8A93A3]">
                        {p.oculto ? 'Oculta · solo lo sabes tú' : p.rol}
                      </span>
                    </span>
                    <button
                      onClick={() => setPersonas(personas.map((x) => (x.id === p.id ? { ...x, oculto: !x.oculto } : x)))}
                      title={p.oculto ? 'Oculta: los demás no ven que lo tiene' : 'Ocultar: que no salga en la lista del tablero ni en el color del título'}
                      aria-pressed={p.oculto}
                      className={`h-8 px-2 rounded-lg inline-flex items-center gap-1 text-[12.5px] border ${
                        p.oculto ? 'border-[#1D0084] text-[#1D0084] font-medium' : 'border-[#E6E8EE] text-[#8A93A3] hover:text-[#0B1020]'
                      }`}
                    >
                      <EyeSlash size={14} /> Oculta
                    </button>
                    <select
                      value={p.editar ? 'editar' : 'ver'}
                      onChange={(e) => setPersonas(personas.map((x) => (x.id === p.id ? { ...x, editar: e.target.value === 'editar' } : x)))}
                      className="h-8 rounded-lg border border-[#E6E8EE] px-2 text-[13px] text-[#0B1020]"
                    >
                      <option value="editar">Puede editar</option>
                      <option value="ver">Solo ver y comentar</option>
                    </select>
                    <button onClick={() => setPersonas(personas.filter((x) => x.id !== p.id))} aria-label={`Quitar a ${p.nombre}`} className="w-8 h-8 rounded-lg flex items-center justify-center text-[#A0A7B5] hover:text-[#B42318]">
                      <X size={15} />
                    </button>
                  </div>
                ))
              ) : (
                <p className="px-3 py-3 text-[13px] text-[#8A93A3]">
                  {visible === 'personas' ? 'Aún no lo ve nadie más que los administradores.' : 'Nadie de fuera del equipo. Puedes añadir a cualquier persona de la escuela.'}
                </p>
              )}
            </div>
            <p className="mt-2 text-[12.5px] text-[#8A93A3]">«Oculta»: la persona lo ve, pero el encargado y los demás no ven que lo tiene (ni en la lista del tablero ni en el color del título). Compartir no manda ningún aviso.</p>
          </div>

          <div className="flex justify-end gap-2">
            <button onClick={onCerrar} className={SECUNDARIO}>
              Cancelar
            </button>
            <button onClick={guardar} disabled={guardando} className={PRIMARIO}>
              {guardando ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </div>
      )}
    </Ventana>
  )
}
