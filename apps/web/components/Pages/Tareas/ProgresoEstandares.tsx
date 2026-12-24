'use client'

/**
 * El progreso de cada alumno en la página «Tareas» (24/12/2026): sus notas
 * semana a semana y los 12 estándares A1 (gris sin pruebas, ámbar en camino,
 * verde logrado). Al tocar un alumno, qué prueba hay detrás de cada estándar.
 * Las reglas, en apps/api/src/services/tareas/pagina.py.
 */

import React, { useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, Loader2, Search } from 'lucide-react'
import NoCargo from '@components/Objects/NoCargo'
import { BOTON, META, filtro } from '@components/Dashboard/Pages/Panel/ui'
import { losMasFlojos } from '@/lib/nawar/paginaTareas'
import { diaCorto, getProgresoTareas, type ConfigRubrica, type EstadoEstandar, type FilaProgresoTareas, type ProgresoTareas, type PruebaEstandar } from '@services/tareas/tareas'
import Corrector from './Corrector'

const COLOR: Record<EstadoEstandar, string> = {
  logrado: 'bg-[#DDF3E6] text-[#0E6B3D]',
  'en-camino': 'bg-[#FFF1CC] text-[#7A5510]',
  'sin-pruebas': 'bg-[#F0F1F5] text-[#6B7384]',
}
const NOMBRE: Record<EstadoEstandar, string> = { logrado: 'Logrado', 'en-camino': 'En camino', 'sin-pruebas': 'Sin pruebas' }

/** Los nombres de las lecciones viven en el curso, que pesa: se cargan al abrir un alumno. */
function useNombresDeLeccion(): Record<string, string> {
  const [n, setN] = useState<Record<string, string>>({})
  useEffect(() => {
    let vivo = true
    import('@/lib/exercises-app/courseData').then((m) => {
      if (!vivo) return
      const modulos = Object.fromEntries(m.MODULES.map((x: any) => [x.id, x.order]))
      setN(
        Object.fromEntries(
          m.LESSONS.map((l) => [l.id, `${String(l.title).replace(/^\s*les\s*\d+\s*[-–—:.]\s*/i, '').split('|').pop()!.trim()} (módulo ${modulos[l.moduleId] ?? '?'})`])
        )
      )
    })
    return () => {
      vivo = false
    }
  }, [])
  return n
}

function Nota({ x, onAbrir }: { x: FilaProgresoTareas['notas'][string]; onAbrir: (id: number) => void }) {
  if (x.estado === 'no-tocaba') return <span className="text-[#B4BAC6]">·</span>
  if (x.estado === 'pendiente') return <span className="text-[#6B7384]">Pendiente</span>
  if (x.estado === 'sin-entregar') return <span className="text-[#C8322B]">No</span>
  const texto = x.estado === 'entregada' ? 'Corregir' : x.total != null ? `${x.total}` : 'Vista'
  const color = x.estado === 'entregada' ? 'text-[#1F3FD0]' : x.nivel == null ? 'text-[#4B5565]' : x.nivel >= 2 ? 'text-[#0E6B3D]' : 'text-[#7A5510]'
  return (
    <button type="button" onClick={(e) => (e.stopPropagation(), onAbrir(x.entrega_id!))} className={`font-semibold tabular-nums hover:underline ${color}`}>
      {texto}
      {x.total != null ? <span className="font-normal text-[#8A93A3]">/12</span> : null}
    </button>
  )
}

function Cuadros({ a, cfg }: { a: FilaProgresoTareas; cfg: ConfigRubrica }) {
  return (
    <span className="inline-flex gap-1">
      {cfg.estandares.map((e) => {
        const estado = a.estandares[String(e.n)]
        return (
          <span key={e.n} title={`${e.n}. ${e.texto} · ${NOMBRE[estado]}`} className={`inline-flex h-[23px] w-[23px] items-center justify-center rounded-[6px] text-[11.5px] font-semibold ${COLOR[estado]}`}>
            <span className="cifra-centrada">{e.n}</span>
          </span>
        )
      })}
    </span>
  )
}

function textoPrueba(p: PruebaEstandar, lecciones: Record<string, string>): string {
  if (p.de === 'tarea') return `${p.titulo}: ${p.nota}${p.por ? `, corregida por ${p.por.split(' ')[0]}` : ''}`
  return `${p.de === 'lezen' ? 'Lezen' : 'Luisteren'} de ${lecciones[p.leccion || ''] || p.leccion}: ${p.nota}`
}

function Detalle({ a, cfg, onAlumno }: { a: FilaProgresoTareas; cfg: ConfigRubrica; onAlumno?: (id: number, nombre: string) => void }) {
  const lecciones = useNombresDeLeccion()
  return (
    <div className="pb-6 pt-1">
      {onAlumno ? (
        <button className={`${BOTON} mb-3`} onClick={() => onAlumno(a.user_id, a.nombre)}>
          Ver su ficha
        </button>
      ) : null}
      <div className="grid gap-x-10 md:grid-cols-2">
        {cfg.estandares.map((e) => {
          const estado = a.estandares[String(e.n)]
          const pruebas = a.pruebas.filter((p) => p.estandares.includes(e.n))
          return (
            <div key={e.n} className="flex gap-3 border-t border-[#F0F1F5] py-2.5">
              <span className={`mt-0.5 inline-flex h-[23px] w-[23px] shrink-0 items-center justify-center rounded-[6px] text-[11.5px] font-semibold ${COLOR[estado]}`}>
                <span className="cifra-centrada">{e.n}</span>
              </span>
              <div className="min-w-0">
                <p className="text-[14px] text-[#0B1020]">
                  {e.texto} <span className="text-[#6B7384]">· {NOMBRE[estado]}</span>
                </p>
                {pruebas.slice(0, 4).map((p, i) => (
                  <p key={i} className={META}>
                    {textoPrueba(p, lecciones)}
                  </p>
                ))}
                {pruebas.length > 4 ? <p className={META}>y {pruebas.length - 4} más</p> : null}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function ProgresoEstandares({ orgId, token, cfg, onAlumno }: { orgId: number; token: string; cfg: ConfigRubrica; onAlumno?: (id: number, nombre: string) => void }) {
  const qc = useQueryClient()
  const [busca, setBusca] = useState('')
  const [grupo, setGrupo] = useState('')
  const [abierto, setAbierto] = useState<number | null>(null)
  const [entrega, setEntrega] = useState<number | null>(null)
  const { data, error, refetch } = useQuery<ProgresoTareas>({
    queryKey: ['tareas', 'progreso', orgId],
    queryFn: () => getProgresoTareas(orgId, token),
    enabled: !!orgId && !!token,
    retry: 1,
  })
  const grupos = useMemo(() => [...new Set((data?.alumnos || []).flatMap((a) => a.grupos))].sort(), [data])
  if (error && !data) return <NoCargo className="py-16" texto={(error as any)?.message} onReintentar={() => refetch()} />
  if (!data) return <Loader2 size={18} className="mx-auto my-12 animate-spin text-[#8A93A3]" />

  const filas = data.alumnos.filter((a) => a.nombre.toLowerCase().includes(busca.trim().toLowerCase()) && (!grupo || a.grupos.includes(grupo)))
  const flojos = filas.some((a) => Object.entries(a.estandares).some(([n, e]) => Number(n) > 4 && e === 'logrado')) ? losMasFlojos(filas) : []
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] text-[#0B1020]">
        {(['logrado', 'en-camino', 'sin-pruebas'] as EstadoEstandar[]).map((k) => (
          <span key={k} className="inline-flex items-center gap-2">
            <span className={`h-3.5 w-3.5 rounded-[4px] ${COLOR[k]}`} />
            {NOMBRE[k]}
            <span className="text-[#6B7384]">{k === 'logrado' ? '(2 pruebas buenas)' : k === 'en-camino' ? '(alguna prueba)' : ''}</span>
          </span>
        ))}
      </div>
      <p className="max-w-[760px] text-[13.5px] text-[#4B5565]">
        Del 1 al 4 (escuchar y leer) salen solos de los ejercicios de Luisteren y Lezen; del 5 al 12, de las tareas corregidas con la rúbrica.
        {flojos.length ? (
          <>
            {' '}
            Los que menos alumnos tienen logrados: {flojos.map((f) => `${f.n} (${f.logrado} de ${filas.length})`).join(', ')}. Elige la próxima tarea para esos.
          </>
        ) : null}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8A93A3]" />
          <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nombre" className="h-9 w-[230px] rounded-lg border border-[#D3D8E2] pl-9 pr-3 text-[14px] outline-none focus:border-[#0B1020]" />
        </div>
        {grupos.length > 1
          ? ['', ...grupos].map((g) => (
              <button key={g || 'todos'} className={filtro(grupo === g)} onClick={() => setGrupo(g)}>
                {g || 'Todos'}
              </button>
            ))
          : null}
      </div>
      {entrega ? (
        <Corrector
          key={entrega}
          entregaId={entrega}
          onClose={() => setEntrega(null)}
          onHecho={() => {
            setEntrega(null)
            qc.invalidateQueries({ queryKey: ['tareas'] })
          }}
        />
      ) : null}
      {!filas.length ? (
        <p className="py-10 text-center text-[14.5px] text-[#4B5565]">{data.alumnos.length ? 'Nadie con ese filtro.' : 'Aún no hay alumnos en esta clase.'}</p>
      ) : (
        <ul className="border-t border-[#E6E8EE]">
          {filas.map((a) => (
            <li key={a.user_id} className="border-b border-[#F0F1F5]">
              <div className="flex flex-col gap-2.5 py-3 lg:flex-row lg:items-center lg:gap-6">
                <button type="button" onClick={() => setAbierto(abierto === a.user_id ? null : a.user_id)} aria-expanded={abierto === a.user_id} className="flex min-w-0 items-center gap-2 text-left lg:w-[210px]">
                  <ChevronDown size={16} className={`shrink-0 text-[#8A93A3] transition-transform ${abierto === a.user_id ? '' : '-rotate-90'}`} />
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-medium text-[#0B1020]">{a.nombre}</span>
                    <span className={META}>
                      <b className="text-[#0B1020]">{a.logrados}</b> de 12 logrados
                    </span>
                  </span>
                </button>
                <span className="pl-6 lg:pl-0">
                  <Cuadros a={a} cfg={cfg} />
                </span>
                <div className="flex flex-wrap gap-x-5 gap-y-1 pl-6 text-[13.5px] lg:pl-0">
                  {data.semanas.map((s) => (
                    <span key={s.id} title={s.tema || undefined}>
                      <span className="block text-[12px] text-[#6B7384]">{diaCorto(s.fecha)}</span>
                      <Nota x={a.notas[String(s.id)]} onAbrir={setEntrega} />
                    </span>
                  ))}
                  {a.de ? (
                    <span>
                      <span className="block text-[12px] text-[#6B7384]">Entregadas</span>
                      <b className="tabular-nums text-[#0B1020]">{a.entregadas}</b> de {a.de}
                    </span>
                  ) : null}
                </div>
              </div>
              {abierto === a.user_id ? <Detalle a={a} cfg={cfg} onAlumno={onAlumno} /> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
