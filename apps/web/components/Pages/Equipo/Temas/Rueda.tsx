'use client'
/**
 * La rueda de 16 temas (30/12/2026, EN PRUEBAS): qué se ve cada semana en cada
 * clase y la tarea que lo comprueba, vista como la ve el alumno. Solo se mira:
 * no pone nada en el plan ni en las clases. Servidor y reglas:
 * apps/api/src/services/temas/rueda.py.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ChevronRight, Loader2 } from 'lucide-react'
import { fechaCorta, lunesDe, sumar } from '@/lib/nawar/planificador'
import { semanasDeLaRueda } from '@/lib/nawar/rueda'
import { getRueda, type PaginaRueda, type SemanaRueda } from '@services/temas/temas'
import type { ConfigRubrica } from '@services/tareas/tareas'
import { useRubrica, VerTareaRubrica } from '@components/Pages/Tareas/Rubrica'
import { POPPINS } from '../estilo'

const ETIQUETA = 'text-[13px] font-semibold text-[#0b2da0]'

export default function Rueda({ orgId, token, ruta }: { orgId: number; token: string; ruta: (p: string) => string }) {
  const [d, setD] = useState<PaginaRueda | null>(null)
  const [error, setError] = useState('')
  const [n, setN] = useState(1)
  const [enMovil, setEnMovil] = useState(false)
  const [inicio, setInicio] = useState('')
  const cfg = useRubrica()
  const ficha = useRef<HTMLDivElement>(null)

  // Al elegir, la ficha desde su principio (en el móvil sustituye a la lista).
  const elegir = useCallback((x: number) => {
    setN(x)
    setEnMovil(true)
    requestAnimationFrame(() => {
      const el = ficha.current
      if (el && (el.getBoundingClientRect().top < 0 || window.innerWidth < 1024)) el.scrollIntoView({ block: 'start' })
    })
  }, [])

  useEffect(() => {
    let vivo = true
    getRueda(orgId, token)
      .then((r) => {
        if (!vivo) return
        setD(r)
        setInicio(sumar(lunesDe(r.hoy), 7))
      })
      .catch((e: any) => vivo && setError(e?.message || 'No se ha podido cargar'))
    return () => {
      vivo = false
    }
  }, [orgId, token])

  const lunes = useMemo(() => (d && inicio ? semanasDeLaRueda(inicio, d.semanas.length, d.vacaciones) : []), [d, inicio])

  if (error) return <p className="mt-6 text-[14px] text-red-700">{error}</p>
  if (!d || !cfg)
    return (
      <p className="mt-6 flex items-center gap-2 text-[14px] text-[#5B6382]" data-cargando>
        <Loader2 size={15} className="animate-spin" /> Cargando la rueda…
      </p>
    )
  const s = d.semanas[n - 1]

  return (
    <div className="mt-5">
      <p className="max-w-[760px] text-[14.5px] leading-relaxed text-[#0B1033]">
        Un tema por semana y su tarea. Al terminar las 16 se vuelve a empezar, así que da igual en qué semana entre cada alumno. Esto es una propuesta: de momento no cambia nada en las clases.
      </p>
      <label className="mt-3 inline-flex flex-wrap items-center gap-2 text-[14px] text-[#0B1033]">
        Ver las fechas empezando el lunes
        <input
          type="date"
          value={inicio}
          onChange={(e) => e.target.value && setInicio(lunesDe(e.target.value))}
          className="h-9 rounded-lg border border-[#DDE3EF] bg-white px-2 text-[14px] text-[#0B1033] outline-none focus:border-[#0b2da0]"
        />
      </label>

      <div className="mt-6 grid items-start gap-x-10 lg:grid-cols-[300px_minmax(0,1fr)]">
        <ol className={`border-t border-[#E4E8F2] ${enMovil ? 'hidden lg:block' : ''}`}>
          {d.semanas.map((x) => (
            <li key={x.n}>
              <button
                type="button"
                aria-current={x.n === n}
                onClick={() => elegir(x.n)}
                className="group flex w-full items-center gap-3 border-b border-[#EDF0F7] py-2.5 text-left"
              >
                <span className={`w-6 shrink-0 text-[14px] font-semibold tabular-nums ${x.n === n ? 'text-[#0b2da0]' : 'text-[#5B6382]'}`}>{x.n}</span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-[15px] font-semibold group-hover:text-[#0b2da0] ${x.n === n ? 'text-[#0b2da0]' : 'text-[#0B1033]'}`}>{x.tema}</span>
                  <span className="block text-[13px] text-[#5B6382]">{x.tarea?.titulo}</span>
                </span>
                <span className="shrink-0 text-[12.5px] text-[#5B6382]">{lunes[x.n - 1] ? fechaCorta(lunes[x.n - 1]) : ''}</span>
                <ChevronRight size={16} className="shrink-0 text-[#8C93AD] lg:hidden" />
              </button>
            </li>
          ))}
        </ol>
        <div ref={ficha} className={`scroll-mt-28 ${enMovil ? '' : 'hidden lg:block'}`}>
          <button type="button" onClick={() => setEnMovil(false)} className="mb-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0b2da0] lg:hidden">
            <ArrowLeft size={16} /> Las 16 semanas
          </button>
          <Semana key={s.n} s={s} lunes={lunes[n - 1] || ''} niveles={d.niveles} cfg={cfg} ruta={ruta} />
        </div>
      </div>

      <Cobertura d={d} cfg={cfg} onElegir={elegir} />
    </div>
  )
}

function Semana({ s, lunes, niveles, cfg, ruta }: { s: SemanaRueda; lunes: string; niveles: string[]; cfg: ConfigRubrica; ruta: (p: string) => string }) {
  const clases: [string, string, string][] = [
    ['Lunes · Spreek Club', 'Las primeras frases', s.lunes],
    ['Miércoles · Masterclass', 'La regla que hace falta para la tarea', s.masterclass],
    ['Conversatieles', 'La situación, representada', s.conversatieles],
    ['Viernes · Spreek Club', 'Hablar del tema sin guion', s.viernes],
  ]
  return (
    <article>
      <p className="text-[13.5px] text-[#5B6382]">
        Semana {s.n}
        {lunes ? ` · ${fechaCorta(lunes)} al ${fechaCorta(sumar(lunes, 6))}` : ''}
      </p>
      <h2 className="text-[24px] font-bold leading-tight text-[#0B1033]" style={POPPINS}>
        {s.tema}
      </h2>
      <p lang="nl" className="text-[15px] text-[#0b2da0]">
        {s.nl}
      </p>
      <p className="mt-2 text-[14px] text-[#0B1033]">
        Lecciones grabadas que lo explican:{' '}
        {s.lecciones.map((l, i) => (
          <React.Fragment key={l.id}>
            {i ? ' y ' : ''}
            <Link href={ruta(`/leccion/${l.id}`)} className="font-semibold text-[#0b2da0] hover:underline">
              {l.titulo}
            </Link>{' '}
            <span className="text-[#5B6382]">(módulo {l.modulo})</span>
          </React.Fragment>
        ))}
      </p>

      <h3 className="mt-7 text-[17px] font-bold text-[#0B1033]" style={POPPINS}>
        En las clases
      </h3>
      <dl className="mt-1">
        {clases.map(([cuando, que, texto]) => (
          <div key={cuando} className="grid gap-x-6 gap-y-0.5 border-b border-[#EDF0F7] py-3 sm:grid-cols-[210px_minmax(0,1fr)]">
            <dt>
              <span className="block text-[14.5px] font-semibold text-[#0B1033]">{cuando}</span>
              <span className="block text-[13px] text-[#5B6382]">{que}</span>
            </dt>
            <dd className="text-[15px] leading-relaxed text-[#0B1033]">{texto}</dd>
          </div>
        ))}
      </dl>
      <p className={`mt-4 ${ETIQUETA}`}>Lo que se le pide a cada uno en el Spreek Club</p>
      <ul className="mt-1 space-y-1">
        {s.niveles.map((t, i) => (
          <li key={i} className="text-[14.5px] text-[#0B1033]">
            <span className="font-semibold">{niveles[i]}:</span> {t}
          </li>
        ))}
      </ul>

      {s.tarea ? (
        <section className="mt-8">
          <h3 className="text-[17px] font-bold text-[#0B1033]" style={POPPINS}>
            La tarea, como la ve el alumno
          </h3>
          <div className="mt-3 max-w-[760px] rounded-2xl border border-[#E4E8F2] bg-white px-5 pb-5 pt-4">
            <p className="text-[17px] font-bold text-[#0a1656]">{s.tarea.titulo}</p>
            <p className="text-[14px] text-[#1F2937]">
              {lunes ? `Se abre el miércoles ${fechaCorta(sumar(lunes, 2))} y se entrega hasta el lunes ${fechaCorta(sumar(lunes, 7))}` : 'Se abre el miércoles y se entrega hasta el lunes'}
            </p>
            <VerTareaRubrica tarea={s.tarea.tarea} cfg={cfg} />
          </div>
          {s.tarea.revisado_por ? null : <p className="mt-2 text-[13.5px] text-[#8A6A2A]">El neerlandés aún no lo ha revisado un nativo.</p>}
        </section>
      ) : null}
    </article>
  )
}

/** Los 12 estándares y en qué semanas sale cada uno. */
function Cobertura({ d, cfg, onElegir }: { d: PaginaRueda; cfg: ConfigRubrica; onElegir: (n: number) => void }) {
  return (
    <section className="mt-12 border-t border-[#E4E8F2] pt-6">
      <h3 className="text-[17px] font-bold text-[#0B1033]" style={POPPINS}>
        Lo que demuestra quien hace las 16
      </h3>
      <p className="mt-1 text-[14.5px] text-[#0B1033]">Para dar un estándar por logrado hacen falta dos pruebas. Estas son las semanas en las que sale cada uno.</p>
      <ul className="mt-3 max-w-[860px]">
        {cfg.estandares.map((e) => {
          const semanas = d.cobertura[String(e.n)] || []
          return (
            <li key={e.n} className="grid items-baseline gap-x-6 gap-y-0.5 border-b border-[#EDF0F7] py-2 sm:grid-cols-[minmax(0,1fr)_320px]">
              <span className="text-[14.5px] text-[#0B1033]">
                <span className="tabular-nums text-[#5B6382]">{e.n}.</span> {e.texto}
              </span>
              <span className="text-[14px] text-[#0B1033]">
                {!semanas.length
                  ? 'En los ejercicios de Luisteren y Lezen'
                  : semanas.length === d.semanas.length
                    ? 'Todas las semanas'
                    : semanas.map((n, i) => (
                        <React.Fragment key={n}>
                          {i ? ', ' : ''}
                          <button type="button" onClick={() => onElegir(n)} className="font-semibold text-[#0b2da0] hover:underline">
                            {n}
                          </button>
                        </React.Fragment>
                      ))}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
