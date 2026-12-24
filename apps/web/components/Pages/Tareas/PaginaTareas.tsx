'use client'

/**
 * La página «Tareas» (24/12/2026). Usuario: «la rúbrica, ¿dónde la encuentro?…
 * cómo pongo la tarea semanal y que el monitor corrija según la rúbrica junto
 * con el progreso de cada alumno». Todo en un sitio, con tres pestañas (`?ver=`):
 *
 * - **Esta semana**: la tarea que toca, tal como la ve el alumno. Se elige del
 *   banco o se escribe. Quien no la pone (el monitor) solo la mira.
 * - **Por corregir**: abrir la entrega, los 4 criterios y el comentario.
 * - **Progreso** (`ProgresoEstandares.tsx`): notas semana a semana y los 12
 *   estándares A1 de cada alumno.
 *
 * Vive en Panel → Alumnos → Tareas y en `/equipo/tareas` (profes y monitor, con
 * la rúbrica encendida). El servidor: apps/api/src/services/tareas/pagina.py.
 */

import React, { useState } from 'react'
import toast from 'react-hot-toast'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import NoCargo from '@components/Objects/NoCargo'
import { AMBAR, BOTON, BOTON_PRINCIPAL, BOTON_TEXTO, ENLACE, Estado, META, TARJETA } from '@components/Dashboard/Pages/Panel/ui'
import { confirmar } from '@lib/nawar/confirmar'
import { diaPropuesto, nombreSemana, sumarDias } from '@/lib/nawar/paginaTareas'
import { semanaCorta } from '@/lib/nawar/reto'
import {
  crearClase,
  diaCorto,
  editarSemana,
  elegirClaseTareas,
  getPaginaTareas,
  getPorCorregir,
  guardarRubricaSemana,
  tieneRubrica,
  type ConfigRubrica,
  type PaginaTareas as Datos,
  type SesionTareas,
  type TareaBanco,
  type TareaRubrica,
} from '@services/tareas/tareas'
import Corrector from './Corrector'
import ProgresoEstandares from './ProgresoEstandares'
import { EditorTareaRubrica, Interruptor, VerTareaRubrica, useRubrica } from './Rubrica'

type Ver = 'semana' | 'corregir' | 'progreso'
const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }
const CAMPO = 'h-9 rounded-lg border border-[#D3D8E2] bg-white px-3 text-[14px] text-[#0B1020] outline-none focus:border-[#0B1020]'
const VACIA: TareaRubrica = { tipo: 'escrita', estandares: [], situacion: '', incluir: [], formato: '', frases: [] }

export default function PaginaTareas({ onAlumno }: { onAlumno?: (id: number, nombre: string) => void }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const cfg = useRubrica()
  const router = useRouter()
  const ruta = usePathname()
  const q = useSearchParams()
  const [lunes, setLunes] = useState('')

  const { data, error, refetch } = useQuery({
    queryKey: ['tareas', 'pagina', org?.id, lunes],
    queryFn: () => getPaginaTareas(org.id, lunes, token),
    enabled: !!org?.id && !!token,
    placeholderData: (antes) => antes,
    retry: 1,
  })
  const { data: pendientes } = useQuery({
    queryKey: ['tareas', 'por-corregir', org?.id],
    queryFn: async () => (await getPorCorregir(org.id, token)).entregas,
    enabled: !!org?.id && !!token,
    retry: 1,
  })

  if (error && !data) return <NoCargo className="py-16" texto={(error as any)?.message} onReintentar={() => refetch()} />
  if (!data || !cfg)
    return (
      <div className="flex justify-center py-16" data-cargando>
        <Loader2 size={20} className="animate-spin text-[#8A93A3]" />
      </div>
    )

  const n = pendientes?.length || 0
  const pedida = q.get('ver')
  // El monitor viene a corregir: es lo primero que ve.
  const ver: Ver = pedida === 'semana' || pedida === 'corregir' || pedida === 'progreso' ? pedida : data.puede.poner ? 'semana' : 'corregir'
  const ir = (v: Ver) => {
    const p = new URLSearchParams(q.toString())
    p.set('ver', v)
    router.replace(`${ruta}?${p}`, { scroll: false })
  }
  const pestanas: { id: Ver; t: string }[] = [
    { id: 'semana', t: 'La tarea de la semana' },
    { id: 'corregir', t: n ? `Por corregir · ${n}` : 'Por corregir' },
    { id: 'progreso', t: 'Progreso' },
  ]
  return (
    <div className="space-y-5 pb-10">
      {cfg.admin && !cfg.activo ? <Interruptor cfg={cfg} /> : null}
      <div className="sin-barra flex gap-5 overflow-x-auto border-b border-[#E6E8EE]" role="tablist">
        {pestanas.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={ver === p.id}
            onClick={() => ir(p.id)}
            className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 text-[14.5px] font-semibold ${ver === p.id ? 'border-[#0B1020] text-[#0B1020]' : 'border-transparent text-[#6B7384] hover:text-[#0B1020]'}`}
          >
            {p.t}
          </button>
        ))}
      </div>
      {ver === 'semana' ? (
        <Semana d={data} cfg={cfg} token={token} orgId={org.id} irA={setLunes} />
      ) : ver === 'corregir' ? (
        <PorCorregirLista lista={pendientes} orgId={org.id} />
      ) : (
        <ProgresoEstandares orgId={org.id} token={token} cfg={cfg} onAlumno={onAlumno} />
      )}
      {cfg.admin && cfg.activo ? <Interruptor cfg={cfg} /> : null}
    </div>
  )
}

// ── La tarea de la semana ───────────────────────────────────────────────────

function Semana({ d, cfg, token, orgId, irA }: { d: Datos; cfg: ConfigRubrica; token: string; orgId: number; irA: (lunes: string) => void }) {
  const qc = useQueryClient()
  const refrescar = () => qc.invalidateQueries({ queryKey: ['tareas'] })
  const nombre = nombreSemana(d.lunes, d.hoy)

  async function cambiarClase(uuid: string) {
    try {
      await elegirClaseTareas(orgId, uuid, token)
      await refrescar()
      toast.success('Las tareas salen ahora de esta clase')
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo cambiar')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-1">
          <button className={BOTON_TEXTO} onClick={() => irA(sumarDias(d.lunes, -7))} aria-label="La semana anterior">
            <ChevronLeft size={17} />
          </button>
          <p className="min-w-[172px] text-center text-[15px] font-semibold text-[#0B1020]">
            {nombre || semanaCorta(d.lunes)}
            {nombre ? <span className="block text-[12.5px] font-normal text-[#6B7384]">{semanaCorta(d.lunes)}</span> : null}
          </p>
          <button className={BOTON_TEXTO} onClick={() => irA(sumarDias(d.lunes, 7))} aria-label="La semana siguiente">
            <ChevronRight size={17} />
          </button>
        </div>
        <label className="flex items-center gap-2 text-[13.5px] text-[#4B5565] sm:ml-auto">
          La reciben los alumnos de
          {d.puede.admin && d.clases.length > 1 ? (
            <select value={d.clase?.uuid || ''} onChange={(e) => cambiarClase(e.target.value)} className={CAMPO}>
              {d.clases.map((c) => (
                <option key={c.uuid} value={c.uuid}>
                  {c.nombre}
                </option>
              ))}
            </select>
          ) : (
            <b className="text-[#0B1020]">{d.clase?.nombre}</b>
          )}
          <span>({d.alumnos})</span>
        </label>
      </div>
      {!d.clase ? (
        <p className="py-10 text-[14px] text-[#4B5565]">Aún no hay ninguna clase en directo de la que colgar las tareas.</p>
      ) : d.sesiones.length ? (
        d.sesiones.map((s) => <Sesion key={s.id} s={s} d={d} cfg={cfg} token={token} onCambio={refrescar} />)
      ) : d.puede.poner ? (
        <CrearSesion key={d.lunes} d={d} token={token} onCreada={refrescar} />
      ) : (
        <p className="py-10 text-[14px] text-[#4B5565]">Esa semana aún no tiene {d.clase.nombre}, así que no hay tarea.</p>
      )}
    </div>
  )
}

function CrearSesion({ d, token, onCreada }: { d: Datos; token: string; onCreada: () => void }) {
  const [fecha, setFecha] = useState(diaPropuesto(d.lunes, d.dia))
  const [creando, setCreando] = useState(false)
  async function crear() {
    setCreando(true)
    try {
      const r = await crearClase(d.clase!.uuid, { fecha }, token)
      if (!r.creadas.length) toast.error('Ese día ya había una creada')
      onCreada()
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo crear')
    } finally {
      setCreando(false)
    }
  }
  return (
    <div className={`${TARJETA} p-5`}>
      <p className="text-[15.5px] font-semibold text-[#0B1020]">Primero, el día de la clase</p>
      <p className="mt-1 text-[14px] text-[#4B5565]">
        Esa semana aún no tiene {d.clase?.nombre}. La tarea se abre ese día y se entrega hasta el domingo.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input type="date" value={fecha} min={d.lunes} max={sumarDias(d.lunes, 6)} onChange={(e) => setFecha(e.target.value)} className={CAMPO} aria-label="Día de la clase" />
        <button onClick={crear} disabled={creando || !fecha} className={BOTON_PRINCIPAL}>
          {creando ? <Loader2 size={14} className="animate-spin" /> : null} Crear y poner la tarea
        </button>
      </div>
    </div>
  )
}

function Sesion({ s, d, cfg, token, onCambio }: { s: SesionTareas; d: Datos; cfg: ConfigRubrica; token: string; onCambio: () => void }) {
  const [modo, setModo] = useState<'ver' | 'banco' | 'escribir'>('ver')
  const [mirando, setMirando] = useState<TareaBanco | null>(null)
  const [guardando, setGuardando] = useState(false)
  const tiene = tieneRubrica(s.rubrica)
  const porCorregir = s.entregadas - s.corregidas
  const eligiendo = d.puede.poner && (modo === 'banco' || (!tiene && modo === 'ver'))

  async function poner(tarea: TareaRubrica, bien: string) {
    if (s.entregadas && !(await confirmar(`Ya la ${s.entregadas === 1 ? 'ha entregado 1 alumno' : `han entregado ${s.entregadas} alumnos`}. Si la cambias, lo que entregaron se queda, pero verán otra tarea. ¿Cambiarla igual?`, { boton: 'Cambiar la tarea' }))) return
    setGuardando(true)
    try {
      await guardarRubricaSemana(s.id, tarea, token)
      toast.success(bien)
      setModo('ver')
      setMirando(null)
      onCambio()
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo guardar')
    } finally {
      setGuardando(false)
    }
  }
  async function quitar() {
    if (await confirmar('¿Quitar la tarea de esta semana?', { boton: 'Quitar la tarea' })) await poner(VACIA, 'Tarea quitada')
  }
  async function cambiarLimite(fecha: string) {
    try {
      await editarSemana(s.id, { fecha_limite: fecha } as any, token)
      onCambio()
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo cambiar')
    }
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-bold text-[#0B1020]" style={POPPINS}>
            {s.tema || `${d.clase?.nombre} del ${diaCorto(s.fecha)}`}
          </h2>
          <p className="mt-0.5 text-[14px] text-[#4B5565]">
            Se abre el {diaCorto(s.fecha)}
            {tiene && !s.abierta ? ' (los alumnos aún no la ven)' : ''}
          </p>
        </div>
        {tiene || s.tiene_tarea ? (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[14px] text-[#0B1020]">
            <span>
              <b>{s.entregadas}</b> de {d.alumnos} la han entregado
            </span>
            {porCorregir ? <Estado tono="ambar">{porCorregir} por corregir</Estado> : s.entregadas ? <Estado tono="verde">Todas corregidas</Estado> : null}
          </div>
        ) : null}
      </div>

      {modo === 'escribir' ? (
        <div className="max-w-[760px] space-y-3">
          <EditorTareaRubrica
            semanaId={s.id}
            sinInterruptor
            onGuardada={() => {
              setModo('ver')
              onCambio()
            }}
          />
          <button className={BOTON_TEXTO} onClick={() => setModo('ver')}>
            Volver
          </button>
        </div>
      ) : eligiendo ? (
        mirando ? (
          <div className={`${TARJETA} max-w-[760px] p-5`}>
            <p className="text-[16px] font-semibold text-[#0B1020]">{mirando.titulo}</p>
            <p className={META}>
              Módulo {mirando.modulo} · {mirando.tema}
            </p>
            <VerTareaRubrica tarea={mirando.tarea} cfg={cfg} />
            {mirando.revisado_por ? null : (
              <p className="mt-4 text-[13.5px]" style={{ color: AMBAR }}>
                Las frases en neerlandés aún no las ha revisado un nativo. Que las mire un profe antes de ponerla.
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button className={BOTON_PRINCIPAL} disabled={guardando} onClick={() => poner(mirando.tarea, 'Tarea puesta')}>
                {guardando ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Poner esta tarea
              </button>
              <button className={BOTON} onClick={() => setMirando(null)}>
                Ver las demás
              </button>
            </div>
          </div>
        ) : (
          <Banco d={d} cfg={cfg} onMirar={setMirando} onEscribir={() => setModo('escribir')} onVolver={tiene ? () => setModo('ver') : undefined} />
        )
      ) : tiene ? (
        <div className={`${TARJETA} max-w-[760px] px-5 pb-5`}>
          <VerTareaRubrica tarea={s.rubrica as TareaRubrica} cfg={cfg} />
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#F0F1F5] pt-4 text-[14px] text-[#0B1020]">
            {d.puede.poner ? (
              <>
                <label className="mr-auto flex items-center gap-2">
                  Se entrega hasta el
                  <input type="date" value={s.limite} min={s.fecha} onChange={(e) => e.target.value && cambiarLimite(e.target.value)} className={CAMPO} />
                </label>
                <button className={BOTON} onClick={() => setModo('escribir')}>
                  Cambiar el texto
                </button>
                <button className={BOTON} onClick={() => setModo('banco')}>
                  Elegir otra
                </button>
                <button className={BOTON_TEXTO} onClick={quitar}>
                  Quitar
                </button>
              </>
            ) : (
              <span>Se entrega hasta el {diaCorto(s.limite)}.</span>
            )}
          </div>
        </div>
      ) : (
        <p className="py-8 text-[14px] text-[#4B5565]">Esta semana aún no tiene tarea.</p>
      )}
    </section>
  )
}

function Banco({ d, cfg, onMirar, onEscribir, onVolver }: { d: Datos; cfg: ConfigRubrica; onMirar: (t: TareaBanco) => void; onEscribir: () => void; onVolver?: () => void }) {
  return (
    <div className="max-w-[860px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[14.5px] text-[#4B5565]">Elige una para verla antes de ponerla, o escribe la tuya.</p>
        <div className="flex gap-2">
          {onVolver ? (
            <button className={BOTON_TEXTO} onClick={onVolver}>
              Volver
            </button>
          ) : null}
          <button className={BOTON} onClick={onEscribir}>
            Escribir una nueva
          </button>
        </div>
      </div>
      <ul className="mt-3 divide-y divide-[#F0F1F5] border-y border-[#E6E8EE]">
        {d.banco.map((t) => (
          <li key={t.clave}>
            <button type="button" onClick={() => onMirar(t)} className="group flex w-full items-center gap-4 py-3 text-left">
              <span className="w-16 shrink-0 text-[12.5px] text-[#6B7384]">Módulo {t.modulo}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium text-[#0B1020] group-hover:text-[#1F3FD0]">{t.titulo}</span>
                <span className={META}>
                  {cfg.tipos[t.tarea.tipo]} · estándares {t.tarea.estandares.join(', ')}
                  {t.usada ? ` · la pusiste el ${diaCorto(t.usada)}` : ''}
                </span>
              </span>
              {t.revisado_por ? <Estado tono="verde" className="hidden sm:inline-flex">Revisada</Estado> : <Estado tono="ambar" className="hidden sm:inline-flex">Sin revisar</Estado>}
              <ChevronRight size={16} className="shrink-0 text-[#8A93A3]" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ── Por corregir ────────────────────────────────────────────────────────────

function PorCorregirLista({ lista, orgId }: { lista?: { entrega: any; nombre: string; tema: string; curso?: string }[]; orgId: number }) {
  const qc = useQueryClient()
  const [abierta, setAbierta] = useState<number | null>(null)
  const hecho = async () => {
    const i = (lista || []).findIndex((x) => x.entrega.id === abierta)
    const siguiente = (lista || [])[i + 1]?.entrega.id ?? (lista || [])[i - 1]?.entrega.id ?? null
    setAbierta(siguiente)
    await qc.invalidateQueries({ queryKey: ['tareas'] })
    qc.invalidateQueries({ queryKey: ['community', 'notifications', orgId] })
  }
  if (!lista) return <Loader2 size={18} className="mx-auto my-12 animate-spin text-[#8A93A3]" />
  if (!lista.length) return <p className="py-12 text-center text-[15px] text-[#4B5565]">Nada por corregir. Todo al día.</p>
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
      <ul className={`divide-y divide-[#F0F1F5] border-y border-[#E6E8EE] ${abierta ? 'hidden lg:block' : ''}`}>
        {lista.map((x) => (
          <li key={x.entrega.id}>
            <button
              type="button"
              onClick={() => setAbierta(x.entrega.id)}
              className={`w-full py-3 pl-3 text-left ${abierta === x.entrega.id ? 'border-l-2 border-[#0b2da0]' : 'border-l-2 border-transparent'}`}
            >
              <span className={`block text-[15px] font-medium ${abierta === x.entrega.id ? 'text-[#0b2da0]' : 'text-[#0B1020]'}`}>{x.nombre}</span>
              <span className={META}>
                {[x.tema || x.curso, `entregó el ${diaCorto(x.entrega.entregada_at)}`, x.entrega.tiene_audio ? 'con nota de voz' : ''].filter(Boolean).join(' · ')}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {abierta ? (
        <div>
          <button className={`${ENLACE} mb-2 lg:hidden`} onClick={() => setAbierta(null)}>
            ‹ Todas las entregas
          </button>
          <Corrector key={abierta} entregaId={abierta} onClose={() => setAbierta(null)} onHecho={hecho} />
        </div>
      ) : (
        <p className="hidden py-12 text-center text-[14.5px] text-[#4B5565] lg:block">Elige una entrega. La más antigua va arriba.</p>
      )}
    </div>
  )
}
