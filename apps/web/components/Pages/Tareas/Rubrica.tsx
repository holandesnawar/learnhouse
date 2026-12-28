'use client'

/**
 * La rúbrica de las tareas semanales (21/12/2026). Lo explica
 * apps/api/src/services/tareas/rubrica.py.
 *
 * - `EditorTareaRubrica`: las cinco partes de la tarea, en «Editar semana».
 * - `PuntuarRubrica`: los 4 criterios de 0 a 3, en el corrector.
 * - `VerTareaRubrica` y `VerPuntosRubrica`: lo que ve el alumno.
 *
 * Apagada (de serie): solo los administradores ven el editor y la puntuación;
 * profes y alumnos ven la escuela como siempre.
 */

import React, { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Check, Loader2 } from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { confirmar } from '@lib/nawar/confirmar'
import {
  getRubrica,
  getRubricaSemana,
  guardarRubricaSemana,
  ponerRubrica,
  tieneRubrica,
  type ConfigRubrica,
  type CriterioRubrica,
  type PuntosRubrica,
  type TareaRubrica,
  type TipoTareaRubrica,
} from '@services/tareas/tareas'

const CAMPO =
  'w-full rounded-lg border border-[#E2E7F0] bg-white px-3 py-2 text-[14px] text-[#0B1033] outline-none transition-colors placeholder:text-[#9AA1B9] hover:border-[#C9D3E6] focus:border-[#0b2da0] focus:ring-[3px] focus:ring-[#0b2da0]/10'
const ETIQUETA = 'block text-[13px] font-medium text-[#3B4262] mb-1.5'

export function useRubrica(pedir = true): ConfigRubrica | null {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const { data } = useQuery<ConfigRubrica>({
    queryKey: ['tareas', 'rubrica', org?.id],
    queryFn: () => getRubrica(org.id, token),
    enabled: pedir && !!org?.id && !!token,
    staleTime: 60_000,
    retry: 1,
  })
  return data || null
}

const VACIA: TareaRubrica = { tipo: 'escrita', estandares: [], situacion: '', incluir: [], formato: '', frases: [] }

/** El interruptor, solo para administradores. */
export function Interruptor({ cfg }: { cfg: ConfigRubrica }) {
  const org = useOrg() as any
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const qc = useQueryClient()
  const [cambiando, setCambiando] = useState(false)
  if (!cfg.admin) return null

  async function cambiar() {
    const ok = await confirmar(
      cfg.activo
        ? '¿Apagar la rúbrica? Los profes dejan de verla al preparar y corregir, y los alumnos dejan de ver la tarea con sus cinco partes y su nota. Lo guardado se queda.'
        : '¿Encender la rúbrica para todos? El equipo la verá al preparar y corregir (el monitor corrige también las tareas de la Masterclass), y los alumnos verán la tarea con sus cinco partes, «Así se corrige» y su nota.',
      { boton: cfg.activo ? 'Apagar' : 'Encender para todos' }
    )
    if (!ok) return
    setCambiando(true)
    try {
      await ponerRubrica(org.id, !cfg.activo, token)
      await qc.invalidateQueries({ queryKey: ['tareas', 'rubrica'] })
      toast.success(cfg.activo ? 'Rúbrica apagada' : 'Rúbrica encendida para todos')
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo cambiar')
    } finally {
      setCambiando(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F9FAFB] px-3 py-2 text-[12.5px] text-[#5A6480]">
      <span>
        {cfg.activo
          ? 'Rúbrica encendida: la usan todos los profes y la ven los alumnos.'
          : 'En pruebas: la ves tú y las cuentas de prueba (la lista de Novedades). Los alumnos y el resto del equipo no ven nada hasta que la enciendas.'}
      </span>
      <button onClick={cambiar} disabled={cambiando} className="font-semibold text-[#0b2da0] hover:underline disabled:opacity-60">
        {cfg.activo ? 'Apagar' : 'Encender para todos'}
      </button>
    </div>
  )
}

/** Las cinco partes de la tarea de una semana (en «Editar semana»). */
export function EditorTareaRubrica({ semanaId, onGuardada, sinInterruptor = false }: { semanaId: number; onGuardada?: (enunciado: string) => void; sinInterruptor?: boolean }) {
  const cfg = useRubrica()
  const session = useLHSession() as any
  const token: string = session?.data?.tokens?.access_token || ''
  const [t, setT] = useState<TareaRubrica>(VACIA)
  const [incluir, setIncluir] = useState('')
  const [frases, setFrases] = useState('')
  const [cargada, setCargada] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const puede = !!cfg?.puede?.preparar

  useEffect(() => {
    if (!puede || !token) return
    getRubricaSemana(semanaId, token)
      .then((r) => {
        const x = tieneRubrica(r.rubrica) ? (r.rubrica as TareaRubrica) : VACIA
        setT(x)
        setIncluir(x.incluir.join('\n'))
        setFrases(x.frases.join('\n'))
      })
      .catch(() => {})
      .finally(() => setCargada(true))
  }, [semanaId, token, puede])

  if (!cfg || !puede) return null

  const marcar = (n: number) =>
    setT((x) => ({
      ...x,
      estandares: x.estandares.includes(n) ? x.estandares.filter((y) => y !== n) : x.estandares.length >= 4 ? x.estandares : [...x.estandares, n].sort((a, b) => a - b),
    }))

  async function guardar() {
    setGuardando(true)
    try {
      const r = await guardarRubricaSemana(
        semanaId,
        { ...t, incluir: incluir.split('\n').map((x) => x.trim()).filter(Boolean), frases: frases.split('\n').map((x) => x.trim()).filter(Boolean) },
        token
      )
      toast.success(tieneRubrica(r.rubrica) ? 'Tarea con rúbrica guardada' : 'Tarea con rúbrica quitada')
      onGuardada?.(r.enunciado || '')
    } catch (e: any) {
      toast.error(e?.message || 'No se pudo guardar')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="rounded-xl border border-[#DDE6F5] p-3.5 space-y-3">
      <div>
        <p className="text-[14px] font-semibold text-[#0B1033]">Tarea con rúbrica</p>
        <p className="text-[12.5px] text-[#6B7280]">
          Las cinco partes de la tarea y los estándares que trabaja. Si arriba no hay texto, se escribe solo con esto.
        </p>
      </div>
      {sinInterruptor ? null : <Interruptor cfg={cfg} />}
      {!cargada ? (
        <Loader2 size={16} className="animate-spin text-[#9AA1B9]" />
      ) : (
        <>
          <div>
            <label className={ETIQUETA}>Tipo</label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(cfg.tipos) as TipoTareaRubrica[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setT((x) => ({ ...x, tipo: k }))}
                  className={`rounded-full px-3 py-1 text-[13px] font-semibold border ${t.tipo === k ? 'bg-[#0b2da0] text-white border-[#0b2da0]' : 'border-[#E2E7F0] text-[#3B4262] hover:border-[#C9D3E6]'}`}
                >
                  {cfg.tipos[k]}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className={ETIQUETA}>1. La situación</label>
            <textarea value={t.situacion} onChange={(e) => setT((x) => ({ ...x, situacion: e.target.value }))} rows={2} placeholder="La calefacción de tu casa no funciona desde el lunes. Escribe un mensaje a tu casero." className={CAMPO + ' resize-y'} />
          </div>
          <div>
            <label className={ETIQUETA}>2. Lo que tiene que incluir (uno por línea, hasta 8)</label>
            <textarea value={incluir} onChange={(e) => setIncluir(e.target.value)} rows={4} placeholder={'Saludo y quién eres\nQué no funciona\nDesde cuándo\nProponer un día y una hora'} className={CAMPO + ' resize-y'} />
          </div>
          <div>
            <label className={ETIQUETA}>3. Formato y extensión</label>
            <input value={t.formato} onChange={(e) => setT((x) => ({ ...x, formato: e.target.value }))} placeholder="Mensaje escrito, 40-60 palabras" className={CAMPO} />
          </div>
          <div>
            <label className={ETIQUETA}>4. Frases útiles (una por línea)</label>
            <textarea value={frases} onChange={(e) => setFrases(e.target.value)} rows={3} placeholder={'De verwarming doet het niet.\nKunt u langskomen?'} className={CAMPO + ' resize-y'} />
          </div>
          <div>
            <label className={ETIQUETA}>5. Estándares que trabaja (de 1 a 4)</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
              {cfg.estandares.map((e) => (
                <label key={e.n} className="flex items-start gap-2 text-[13px] text-[#3B4262] cursor-pointer">
                  <input type="checkbox" checked={t.estandares.includes(e.n)} onChange={() => marcar(e.n)} className="mt-0.5" />
                  <span>
                    <b className="text-[#0B1033]">{e.n}.</b> {e.texto} <span className="text-[#9AA1B9]">· {e.habilidad}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end">
            <button
              onClick={guardar}
              disabled={guardando}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0b2da0] px-4 py-2 text-[13.5px] font-bold text-white hover:bg-[#0a2690] disabled:opacity-60"
            >
              {guardando ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Guardar la tarea con rúbrica
            </button>
          </div>
        </>
      )}
    </div>
  )
}

/** Los 4 criterios de 0 a 3, en el corrector. Controlado. */
export function PuntuarRubrica({
  cfg,
  estandares,
  valor,
  onChange,
}: {
  cfg: ConfigRubrica
  estandares: number[]
  valor: Partial<Record<CriterioRubrica['id'], number>>
  onChange: (v: Partial<Record<CriterioRubrica['id'], number>>) => void
}) {
  const completos = cfg.criterios.every((c) => typeof valor[c.id] === 'number')
  const total = cfg.criterios.reduce((s, c) => s + (valor[c.id] ?? 0), 0)
  const nivel = !completos ? null : valor.tarea === 0 ? Math.min(nivelDe(total), 1) : nivelDe(total)
  return (
    <div className="rounded-lg border border-[#DDE6F5] p-3 space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[13px] font-semibold text-gray-900">Rúbrica</p>
        <p className="text-[12.5px] text-[#5A6480]">
          {completos ? (
            <>
              <b className="text-gray-900">{total}/12</b> · {cfg.niveles[nivel ?? 0]}
            </>
          ) : (
            'Puntúa los 4 criterios'
          )}
          {estandares.length ? ` · cuenta para los estándares ${estandares.join(', ')}` : ''}
        </p>
      </div>
      {cfg.criterios.map((c) => (
        <div key={c.id}>
          <p className="text-[13.5px] font-semibold text-[#0B1033] mb-1">{c.nombre}</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
            {c.niveles.map((texto, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onChange({ ...valor, [c.id]: i })}
                className={`rounded-md border px-2 py-1.5 text-left text-[13px] leading-snug ${valor[c.id] === i ? 'border-[#0b2da0] bg-[#EEF3FF] text-[#0B1033]' : 'border-[#E5E7EB] text-[#3B4262] hover:border-[#C9D3E6]'}`}
              >
                <b className="block text-[13.5px]">{i}</b>
                {texto}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function nivelDe(total: number): number {
  return total >= 10 ? 3 : total >= 7 ? 2 : total >= 4 ? 1 : 0
}

/** La tarea con sus cinco partes, como la ve el alumno. */
export function VerTareaRubrica({ tarea, cfg }: { tarea: TareaRubrica; cfg: ConfigRubrica }) {
  const est = cfg.estandares.filter((e) => tarea.estandares.includes(e.n))
  return (
    <div className="mt-5 space-y-4">
      <div className="rounded-xl bg-[#F0F5FF] px-4 py-3.5">
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#5A6480]">
          {cfg.tipos[tarea.tipo]} · La situación
        </p>
        <p className="mt-1 text-[15px] leading-relaxed text-[#0a1656] whitespace-pre-wrap">{tarea.situacion}</p>
      </div>
      {tarea.incluir.length ? (
        <div>
          <p className="text-[13px] font-bold text-[#0a1656]">Tiene que incluir</p>
          <ul className="mt-1.5 space-y-1">
            {tarea.incluir.map((x, i) => (
              <li key={i} className="flex items-start gap-2 text-[14.5px] text-[#1F2937]">
                <Check size={15} strokeWidth={3} className="mt-1 shrink-0 text-[#0b2da0]" /> {x}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {tarea.formato ? (
        <p className="text-[14px] text-[#1F2937]">
          <b className="text-[#0a1656]">Formato:</b> {tarea.formato}
        </p>
      ) : null}
      {tarea.frases.length ? (
        <div>
          <p className="text-[13px] font-bold text-[#0a1656]">Frases útiles</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {tarea.frases.map((x, i) => (
              <span key={i} lang="nl" className="rounded-lg border border-[#DDE6F5] px-2.5 py-1 text-[13.5px] text-[#0a1656]">
                {x}
              </span>
            ))}
          </div>
        </div>
      ) : null}
      <details className="rounded-xl border border-[#DDE6F5] px-4 py-3">
        <summary className="cursor-pointer text-[13.5px] font-bold text-[#0a1656]">Así se corrige</summary>
        {est.length ? (
          <p className="mt-2 text-[13.5px] text-[#1F2937]">
            Con esta tarea demuestras: {est.map((e) => e.texto.charAt(0).toLowerCase() + e.texto.slice(1)).join(' · ')}.
          </p>
        ) : null}
        <TablaRubrica cfg={cfg} tarea={tarea} />
      </details>
    </div>
  )
}

/**
 * La rúbrica entera (24/12/2026): qué vale 0, 1, 2 y 3 en cada criterio. Antes
 * solo salía el 2 de cada uno y no parecía una rúbrica («¿se supone que esta es
 * la rúbrica?»). En el móvil, cada criterio con sus cuatro niveles debajo.
 */
export function TablaRubrica({ cfg, tarea }: { cfg: ConfigRubrica; tarea: TareaRubrica }) {
  const que: Partial<Record<CriterioRubrica['id'], string>> = {
    // El 12 es «Pronunciar»: hay tareas que se escriben y además se leen.
    comunicacion:
      tarea.tipo !== 'escrita' ? 'pronunciación y fluidez' : tarea.estandares.includes(12) ? 'ortografía, orden y pronunciación' : 'ortografía y orden del texto',
  }
  return (
    <div className="mt-3 text-[#1F2937]">
      <p className="text-[13.5px]">
        Cada criterio vale de 0 a 3 puntos: en total, 12. Con <b>7 o más</b>, logrado. Si la tarea no responde a lo que se pide, no llega a logrado.
      </p>
      <div className="mt-3 overflow-hidden rounded-lg border border-[#DDE6F5]">
        <div className="hidden sm:grid grid-cols-[1.1fr_repeat(4,1fr)] bg-[#F0F5FF] text-[13px] font-bold text-[#0a1656]">
          <span className="px-3 py-2">Criterio</span>
          {[0, 1, 2, 3].map((n) => (
            <span key={n} className="border-l border-[#DDE6F5] px-3 py-2">
              {n} {n === 1 ? 'punto' : 'puntos'}
            </span>
          ))}
        </div>
        {cfg.criterios.map((c) => (
          <div key={c.id} className="border-t border-[#DDE6F5] first:border-t-0 sm:grid sm:grid-cols-[1.1fr_repeat(4,1fr)]">
            <p className="bg-[#F0F5FF] px-3 py-2 text-[13.5px] font-bold text-[#0a1656] sm:bg-transparent">
              {c.nombre}
              {que[c.id] ? <span className="block text-[12.5px] font-normal text-[#1F2937]">{que[c.id]}</span> : null}
            </p>
            {c.niveles.map((texto, n) => (
              <p key={n} className="flex gap-2 px-3 py-1.5 text-[13px] leading-snug sm:block sm:border-l sm:border-[#DDE6F5] sm:py-2">
                <b className="w-3 shrink-0 sm:hidden">{n}</b>
                {texto}
              </p>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/** La nota de la rúbrica, en la corrección del alumno. */
export function VerPuntosRubrica({ puntos, cfg }: { puntos: PuntosRubrica; cfg: ConfigRubrica }) {
  if (puntos.total == null) return null
  return (
    <div className="mt-3 rounded-xl bg-white/70 px-3 py-2.5">
      <p className="text-[13.5px] font-bold text-[#0a1656]">
        {puntos.total}/12 · {cfg.niveles[puntos.nivel ?? 0]}
      </p>
      <div className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1">
        {cfg.criterios.map((c) => (
          <p key={c.id} className="text-[12.5px] text-[#374151]">
            {c.nombre}: <b>{(puntos as any)[c.id] ?? '—'}</b>/3
          </p>
        ))}
      </div>
    </div>
  )
}
