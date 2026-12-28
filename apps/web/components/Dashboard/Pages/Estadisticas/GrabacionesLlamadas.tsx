'use client'

/**
 * Grabaciones de llamadas (Panel → Ventas, 13/12/2026).
 *
 * "Se acabó eso de pedir llamadas unos a otros": cada llamada de venta que
 * ya se hizo sale aquí sola (lo que no fue «No vino»), con fecha, lead, closer,
 * qué pasó y un hueco para pegar el enlace de la grabación. Lo ve todo el
 * equipo de ventas. Filtros por fechas, nombre, closer y «sin grabación».
 * El servidor: `services/contactos/archivo_llamadas.py`.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Copy, ExternalLink, Link2, MessageSquare, Pencil, Search, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { getGrabaciones, ponerGrabacion, type LlamadaGrabada, type NotaLlamada, type PreguntaLlamada } from '@services/stats/contactos'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import NotasLlamada, { objecionesMas, type Objecion } from './NotasLlamada'
import {
  FILTROS_DE_SERIE,
  type Filtros,
  type Periodo,
  filtrar,
  horaNL,
  nombreDelDia,
  porDia,
} from '@lib/nawar/grabacionesLlamadas'
import { colorCloser } from '@lib/nawar/colorCloser'
import { useReparto, PildoraCloser } from '../Panel/Reparto'
import Ficha from '../Panel/Ficha'
import { BOTON, BOTON_PRINCIPAL, BOTON_TEXTO, Cifra, ENLACE, Estado, Segmentado, Tira, type Tono } from '../Panel/ui'
import { useRecordado } from '@/lib/nawar/recordado'

const TONO: Record<string, Tono> = { pagado: 'verde', compra: 'azul', piensa: 'ambar', 'mas-adelante': 'ambar', 'no-encaja': 'gris' }

const PERIODOS: { id: Periodo; label: string }[] = [
  { id: 'semana', label: 'Esta semana' },
  { id: 'pasada', label: 'La pasada' },
  { id: 'mes', label: 'Este mes' },
  { id: 'todo', label: 'Todas' },
  { id: 'fechas', label: 'Fechas' },
]

function leerFiltros(): Filtros {
  try {
    const g = JSON.parse(localStorage.getItem('nawar.grabaciones.filtros') || 'null')
    if (g && typeof g === 'object') return { ...FILTROS_DE_SERIE, ...g, q: '' }
  } catch {}
  return FILTROS_DE_SERIE
}

function diaCorto(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Amsterdam', day: 'numeric', month: 'short' }).format(d)
}

export default function GrabacionesLlamadas() {
  const org = useOrg() as any
  const session = useLHSession() as any
  const accessToken = session?.data?.tokens?.access_token
  const reparto = useReparto()
  const { isAdmin } = useAdminStatus()
  const [datos, setDatos] = useRecordado<{
    llamadas: LlamadaGrabada[]
    sin_apuntar: LlamadaGrabada[]
    aviso: string
    yo?: number
    preguntas?: PreguntaLlamada[]
    objeciones?: Objecion[]
  } | null>('grabaciones', null)
  // Las notas abiertas (13/12/2026). `?cita=` (la campana) abre esa.
  const [abiertas, setAbiertas] = useState<Set<string>>(new Set())
  const [irA, setIrA] = useState('')
  const [error, setError] = useState('')
  const [f, setF] = useState<Filtros>(FILTROS_DE_SERIE)
  const [ficha, setFicha] = useState<string | null>(null)

  useEffect(() => {
    const leidos = leerFiltros()
    let cita = ''
    try {
      cita = new URLSearchParams(window.location.search).get('cita') || ''
    } catch {}
    if (cita) {
      // Que se vea aunque sea de otra semana.
      setF({ ...leidos, periodo: 'todo', closer: 0, grabacion: 'todas' })
      setAbiertas(new Set([cita]))
      setIrA(cita)
    } else setF(leidos)
  }, [])
  useEffect(() => {
    if (!irA || !datos) return
    const el = document.getElementById(`llamada-${irA}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setIrA('')
  }, [irA, datos])
  const alternarNotas = (cita: string) =>
    setAbiertas((prev) => {
      const n = new Set(prev)
      if (n.has(cita)) n.delete(cita)
      else n.add(cita)
      return n
    })
  const cambiar = (c: Partial<Filtros>) =>
    setF((prev) => {
      const n = { ...prev, ...c }
      try {
        localStorage.setItem('nawar.grabaciones.filtros', JSON.stringify({ ...n, q: '' }))
      } catch {}
      return n
    })

  const cargar = useCallback(async () => {
    if (!org?.id || !accessToken) return
    const r = await getGrabaciones(org.id, accessToken)
    if (r.ok && r.datos) {
      setDatos(r.datos)
      setError('')
    } else setError(r.error || 'No se han podido cargar las llamadas')
  }, [org?.id, accessToken])
  useEffect(() => {
    cargar()
  }, [cargar])

  const actualizar = (cita: string, cambio: Partial<LlamadaGrabada>) =>
    setDatos((d) => (d ? { ...d, llamadas: d.llamadas.map((l) => (l.cita_id === cita ? { ...l, ...cambio } : l)) } : d))

  const todas = datos?.llamadas ?? []
  const vistas = useMemo(() => filtrar(todas, f), [todas, f])
  // Las cifras, con los filtros puestos salvo el de la grabación (si no, «sin
  // grabación» siempre diría cero «con grabación»).
  const base = useMemo(() => filtrar(todas, { ...f, grabacion: 'todas' }), [todas, f])
  const con = base.filter((l) => l.url).length
  const ventas = base.filter((l) => l.resultado === 'pagado').length
  const closers = useMemo(() => {
    const m = new Map<number, string>()
    for (const l of todas) if (l.closer_id) m.set(l.closer_id, l.closer)
    return Array.from(m.entries())
  }, [todas])
  const color = (id: number, nombre: string) => colorCloser(id, reparto.equipo, nombre)
  const objeciones = datos?.objeciones || []
  const masRepetidas = useMemo(() => objecionesMas(base.flatMap((l) => l.notas || []), objeciones), [base, objeciones])
  const conNotas = base.filter((l) => (l.notas || []).length).length

  return (
    <div className="space-y-6">
      <p className="text-[13.5px] text-[#4B5565] max-w-[720px] leading-relaxed">
        Cada llamada que ya se hizo sale aquí sola, con lo apuntado en «¿Qué pasó?» (las de «No vino», no). Al terminar, pega el
        enlace de tu grabación y la tiene todo el equipo. Las de Zoom que copia Drive aparecen solas.
      </p>

      {datos?.aviso ? <p className="text-[13px] text-[#9A6B12]">{datos.aviso}</p> : null}
      {error ? (
        <p className="text-[13px] text-[#C8322B]">
          {error} ·{' '}
          <button type="button" className={ENLACE} onClick={cargar}>
            Reintentar
          </button>
        </p>
      ) : null}

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-2">
        <Segmentado opciones={PERIODOS} valor={f.periodo} onChange={(v) => cambiar({ periodo: v })} className="max-w-full overflow-x-auto" />
        {f.periodo === 'fechas' ? (
          <span className="inline-flex items-center gap-1.5 text-[13px] text-[#4B5565]">
            <input
              type="date"
              value={f.desde}
              onChange={(e) => cambiar({ desde: e.target.value })}
              className="h-8 px-2 rounded-lg border border-[#E6E8EE] text-[13px]"
              aria-label="Desde"
            />
            a
            <input
              type="date"
              value={f.hasta}
              onChange={(e) => cambiar({ hasta: e.target.value })}
              className="h-8 px-2 rounded-lg border border-[#E6E8EE] text-[13px]"
              aria-label="Hasta"
            />
          </span>
        ) : null}
        <label className="relative flex-1 min-w-[200px] max-w-[320px]">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#8A93A3]" />
          <input
            value={f.q}
            onChange={(e) => setF((p) => ({ ...p, q: e.target.value }))}
            placeholder="Buscar por nombre o correo"
            className="w-full h-8 pl-8 pr-2 rounded-lg border border-[#E6E8EE] text-[13px] outline-none focus:border-[#0B1020]"
          />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 -mt-3">
        {closers.length > 1 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => cambiar({ closer: 0 })}
              className={`h-7 px-2.5 rounded-full text-[12.5px] font-medium border ${!f.closer ? 'bg-[#0B1020] text-white border-[#0B1020]' : 'border-[#E6E8EE] text-[#4B5565] hover:text-[#0B1020]'}`}
            >
              Todos
            </button>
            {closers.map(([id, nombre]) => (
              <button
                key={id}
                type="button"
                onClick={() => cambiar({ closer: f.closer === id ? 0 : id })}
                className={`rounded-full ${f.closer === id ? 'ring-2 ring-offset-1' : 'opacity-80 hover:opacity-100'}`}
                style={f.closer === id ? ({ '--tw-ring-color': color(id, nombre) } as React.CSSProperties) : undefined}
              >
                <PildoraCloser nombre={nombre} color={color(id, nombre)} />
              </button>
            ))}
          </div>
        ) : null}
        <Segmentado
          opciones={[
            { id: 'todas', label: 'Todas' },
            { id: 'sin', label: 'Sin grabación' },
            { id: 'con', label: 'Con grabación' },
          ]}
          valor={f.grabacion}
          onChange={(v) => cambiar({ grabacion: v })}
        />
      </div>

      {/* Cifras */}
      {datos ? (
        <Tira>
          <Cifra rotulo="Llamadas hechas" valor={base.length} />
          <Cifra
            rotulo="Con grabación"
            valor={con}
            sufijo={base.length ? `de ${base.length}` : undefined}
            nota={
              base.length ? (
                <span className="block h-1.5 rounded-full bg-[#F0F1F5] overflow-hidden mt-1">
                  <span className="block h-full rounded-full bg-[#0E8A4F]" style={{ width: `${Math.round((100 * con) / base.length)}%` }} />
                </span>
              ) : null
            }
          />
          <Cifra rotulo="Sin grabación" valor={base.length - con} color={base.length - con ? '#C8322B' : undefined} />
          <Cifra rotulo="Acabaron en venta" valor={ventas} />
          <Cifra rotulo="Con notas del equipo" valor={conNotas} sufijo={base.length ? `de ${base.length}` : undefined} />
        </Tira>
      ) : null}

      {/* Lo que más sale en las llamadas (las notas del equipo, con los filtros puestos) */}
      {masRepetidas.length ? (
        <section>
          <h3 className="text-[13px] font-semibold text-[#0B1020] mb-2">Objeciones que más salen</h3>
          <ul className="space-y-1.5 max-w-[560px]">
            {masRepetidas.slice(0, 6).map((o) => (
              <li key={o.id} className="grid grid-cols-[minmax(0,180px)_minmax(0,1fr)_auto] items-center gap-3 text-[13px]">
                <span className="text-[#0B1020] truncate">{o.nombre}</span>
                <span className="h-2 rounded-full bg-[#F0F1F5] overflow-hidden">
                  <span className="block h-full rounded-full bg-[#1D0084]" style={{ width: `${Math.max(6, Math.round((100 * o.llamadas) / masRepetidas[0].llamadas))}%` }} />
                </span>
                <span className="tabular-nums text-[#4B5565]">{o.llamadas === 1 ? '1 llamada' : `${o.llamadas} llamadas`}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Falta apuntar qué pasó */}
      {datos?.sin_apuntar?.length ? (
        <div className="rounded-[10px] border border-[#F2E3C2] bg-[#FFFBF2] px-4 py-3">
          <p className="text-[13.5px] text-[#0B1020] font-medium">
            {datos.sin_apuntar.length === 1 ? '1 llamada' : `${datos.sin_apuntar.length} llamadas`} sin «¿Qué pasó?»
          </p>
          <p className="text-[12.5px] text-[#8A6A2A] mt-0.5">
            Saldrán aquí en cuanto se apunte (salvo si fue «No vino»):{' '}
            {datos.sin_apuntar.slice(0, 6).map((l, i) => (
              <React.Fragment key={l.cita_id}>
                {i ? ', ' : ''}
                <button type="button" className="underline decoration-dotted hover:text-[#0B1020]" onClick={() => setFicha(l.email)}>
                  {l.nombre}
                </button>{' '}
                ({diaCorto(l.inicio)})
              </React.Fragment>
            ))}
            {datos.sin_apuntar.length > 6 ? ` y ${datos.sin_apuntar.length - 6} más` : ''} ·{' '}
            <a href="/dash/estadisticas?tab=llamadas" className="font-medium text-[#0B1020] hover:underline">
              Apuntarlo en Llamadas
            </a>
          </p>
        </div>
      ) : null}

      {/* La lista */}
      {!datos && !error ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-14 rounded-lg bg-[#F7F8FA] animate-pulse" />
          ))}
        </div>
      ) : datos && !vistas.length ? (
        <p className="text-[14px] text-[#8A93A3] py-10 text-center">
          {todas.length ? 'Ninguna llamada con esos filtros.' : 'Aún no hay llamadas hechas con algo apuntado en «¿Qué pasó?».'}
        </p>
      ) : (
        <div className="space-y-7">
          {porDia(vistas).map(([dia, lista]) => (
            <section key={dia}>
              <h3 className="text-[13px] font-semibold text-[#0B1020] pb-2 border-b border-[#E6E8EE]">
                {nombreDelDia(dia)} <span className="font-normal text-[#8A93A3]">· {lista.length}</span>
              </h3>
              <ul>
                {lista.map((l) => (
                  <FilaLlamada
                    key={l.cita_id}
                    l={l}
                    color={color(l.closer_id, l.closer)}
                    onFicha={() => setFicha(l.email)}
                    abierta={abiertas.has(l.cita_id)}
                    onNotas={() => alternarNotas(l.cita_id)}
                    notas={
                      <NotasLlamada
                        orgId={org.id}
                        token={accessToken}
                        citaId={l.cita_id}
                        notas={l.notas || []}
                        preguntas={datos?.preguntas || []}
                        objeciones={objeciones}
                        yo={datos?.yo || 0}
                        admin={!!isAdmin}
                        onCambio={(ns: NotaLlamada[]) => actualizar(l.cita_id, { notas: ns })}
                      />
                    }
                    onGuardar={async (url) => {
                      const r = await ponerGrabacion(org.id, l.cita_id, url, accessToken)
                      if (!r.ok || !r.datos) {
                        toast.error(r.error || 'No se ha podido guardar')
                        return false
                      }
                      actualizar(l.cita_id, {
                        url: r.datos.url,
                        url_donde: r.datos.url_donde,
                        url_por: r.datos.url_por,
                        url_at: r.datos.url_at,
                        url_origen: r.datos.url_origen,
                      })
                      toast.success(url ? 'Grabación guardada' : 'Grabación quitada')
                      return true
                    }}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {ficha ? <Ficha email={ficha} onClose={() => setFicha(null)} onCambio={cargar} /> : null}
    </div>
  )
}

function FilaLlamada({
  l,
  color,
  onFicha,
  onGuardar,
  abierta,
  onNotas,
  notas,
}: {
  l: LlamadaGrabada
  color: string
  onFicha: () => void
  onGuardar: (url: string) => Promise<boolean>
  abierta: boolean
  onNotas: () => void
  notas: React.ReactNode
}) {
  const lasNotas = l.notas || []
  const autores = Array.from(new Set(lasNotas.map((n) => (n.autor || '').split(' ')[0]).filter(Boolean)))
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState('')
  const [guardando, setGuardando] = useState(false)
  const caja = useRef<HTMLInputElement>(null)
  const pedirEnlace = !l.url || editando

  useEffect(() => {
    if (editando) caja.current?.focus()
  }, [editando])

  async function guardar(valor: string) {
    if (guardando) return
    setGuardando(true)
    const ok = await onGuardar(valor.trim())
    setGuardando(false)
    if (ok) {
      setEditando(false)
      setTexto('')
    }
  }

  return (
    <li
      id={`llamada-${l.cita_id}`}
      className="grid grid-cols-[52px_minmax(0,1fr)] md:grid-cols-[56px_minmax(0,1.3fr)_minmax(0,1fr)] gap-x-3 gap-y-2 py-3 border-b border-[#F0F1F5] items-start scroll-mt-24"
    >
      <span className="text-[13px] tabular-nums text-[#4B5565] pt-0.5">{horaNL(l.inicio)}</span>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <button type="button" onClick={onFicha} className="text-[14px] font-semibold text-[#0B1020] hover:underline truncate max-w-full text-left">
            {l.nombre}
          </button>
          {l.closer ? <PildoraCloser nombre={l.closer} color={color} title={`La llevó ${l.closer}`} /> : null}
          <Estado tono={TONO[l.resultado] || 'gris'}>{l.resultado_nombre}</Estado>
          {l.alumno && l.resultado !== 'pagado' ? <Estado tono="verde">Ya es alumno</Estado> : null}
        </div>
        {l.nota ? (
          <p className="text-[12.5px] text-[#6B7384] mt-1 line-clamp-2" title={l.nota}>
            {l.nota}
            {l.apuntado_por ? <span className="text-[#A3AAB8]"> · {l.apuntado_por}</span> : null}
          </p>
        ) : null}
        <button
          type="button"
          onClick={onNotas}
          className={`mt-1.5 inline-flex items-center gap-1.5 text-[12.5px] font-medium ${lasNotas.length ? 'text-[#1D0084]' : 'text-[#6B7384]'} hover:text-[#0B1020]`}
        >
          <MessageSquare size={13} />
          {lasNotas.length
            ? `${lasNotas.length === 1 ? '1 nota' : `${lasNotas.length} notas`} · ${autores.join(', ')}`
            : 'Dejar una nota'}
          <ChevronDown size={13} className={`transition-transform ${abierta ? 'rotate-180' : ''}`} />
        </button>
      </div>

      <div className="col-start-2 md:col-start-auto min-w-0">
        {pedirEnlace ? (
          <form
            className="flex items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault()
              if (texto.trim()) guardar(texto)
            }}
          >
            <div className="relative flex-1 min-w-0">
              <Link2 size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#A3AAB8]" />
              <input
                ref={caja}
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                onPaste={(e) => {
                  // Pegar ya es guardar: un paso menos al colgar.
                  const pegado = e.clipboardData.getData('text')
                  if (/https?:\/\//i.test(pegado)) {
                    e.preventDefault()
                    setTexto(pegado)
                    guardar(pegado)
                  }
                }}
                placeholder="Pega el enlace de la grabación"
                className="w-full h-8 pl-8 pr-2 rounded-lg border border-dashed border-[#D3D8E2] bg-white text-[13px] outline-none focus:border-solid focus:border-[#0B1020]"
                disabled={guardando}
              />
            </div>
            <button type="submit" className={BOTON_PRINCIPAL} disabled={guardando || !texto.trim()}>
              {guardando ? '…' : 'Guardar'}
            </button>
            {editando ? (
              <button type="button" className={BOTON_TEXTO} onClick={() => setEditando(false)} aria-label="Cancelar">
                <X size={15} />
              </button>
            ) : null}
          </form>
        ) : (
          <div className="flex items-center gap-1.5 min-w-0">
            <a href={l.url} target="_blank" rel="noopener noreferrer" className={`${BOTON} min-w-0`}>
              <Check size={14} className="text-[#0E8A4F] shrink-0" />
              <span className="truncate">Ver grabación</span>
              <ExternalLink size={13} className="text-[#8A93A3] shrink-0" />
            </a>
            <button
              type="button"
              className={BOTON_TEXTO}
              title="Copiar el enlace"
              onClick={() => {
                navigator.clipboard?.writeText(l.url).then(
                  () => toast.success('Enlace copiado'),
                  () => toast.error('No se ha podido copiar')
                )
              }}
            >
              <Copy size={14} />
            </button>
            <button type="button" className={BOTON_TEXTO} title="Cambiar el enlace" onClick={() => setEditando(true)}>
              <Pencil size={14} />
            </button>
            <span className="text-[12px] text-[#8A93A3] truncate hidden sm:inline">
              {[l.url_donde, l.url_por].filter(Boolean).join(' · ')}
            </span>
          </div>
        )}
        {editando && l.url ? (
          <button type="button" className="mt-1 text-[12px] text-[#C8322B] hover:underline" onClick={() => guardar('')}>
            Quitar la grabación
          </button>
        ) : null}
      </div>
      {abierta ? <div className="col-span-2 md:col-span-3 md:pl-[68px]">{notas}</div> : null}
    </li>
  )
}
