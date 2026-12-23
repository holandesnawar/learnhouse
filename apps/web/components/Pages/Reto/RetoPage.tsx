'use client'

/** `/reto` (23/12/2026, EN PRUEBAS): el de esta semana, cómo va y los de antes. */
import Link from 'next/link'
import { ArrowRight, Check } from '@phosphor-icons/react'
import NoCargo from '@components/Objects/NoCargo'
import { cuantoQueda, queHaMejorado, semanaCorta } from '@/lib/nawar/reto'
import { useAccesoReto, useMisRetos } from '@services/opdracht/opdracht'
import Cargando from './Cargando'
import { BOTON } from './RetoDetalle'

const TITULO = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }

export default function RetoPage() {
  const acceso = useAccesoReto()
  const { data, error, refetch } = useMisRetos()
  if (acceso && !acceso.alumno) return <p className="py-24 text-center text-[16px] text-[#3D4560]">Esta página aún no está abierta.</p>
  if (error && !data) return <NoCargo className="py-20" onReintentar={() => refetch()} />
  if (!data) return <Cargando />
  const a = data.actual
  const ult = data.progreso[data.progreso.length - 1]
  return (
    <div className="mx-auto w-full max-w-[720px] px-4 py-6 sm:py-8">
      <h1 className="text-[26px] font-bold tracking-tight text-[#0B1020] sm:text-[30px]" style={TITULO}>Tu reto de la semana</h1>
      <p className="mt-1 text-[15.5px] text-[#3D4560]">Una situación real cada semana. La grabas y un profe nativo te contesta.</p>

      {a ? (
        <div className="mt-6 rounded-2xl border border-[#DCE4F8] bg-[#F7F9FE] p-5">
          <p className="text-[13.5px] font-medium text-[#3D4560]">{a.estado === 'sin-empezar' ? cuantoQueda(data.hoy, a.hasta) : semanaCorta(a.lunes)}</p>
          <p className="mt-1 text-[21px] font-semibold leading-snug text-[#0B1020]" style={TITULO}>{a.titulo}</p>
          <p className="mt-1.5 text-[15.5px] leading-relaxed text-[#0B1020]">{a.situacion}</p>
          <Link href={`/reto/${a.semana_id}`} className={`${BOTON} mt-4 w-full sm:w-auto`}>
            {a.estado === 'sin-empezar' ? 'Hacer mi reto' : a.sin_ver ? `Escuchar a ${a.corregida_por.split(' ')[0] || 'tu profe'}` : a.estado === 'entregada' ? 'Ver lo que entregué' : 'Ver la corrección'}
          </Link>
        </div>
      ) : (
        <p className="mt-6 rounded-2xl border border-[#E4E8F2] px-5 py-5 text-[15.5px] text-[#0B1020]">Esta semana no hay reto. El siguiente llega el lunes.</p>
      )}

      {ult ? (
        <section className="mt-8">
          <h2 className="text-[18px] font-semibold text-[#0B1020]" style={TITULO}>Cómo vas</h2>
          <p className="mt-0.5 text-[15px] text-[#3D4560]">
            {[data.seguidas > 1 ? `${data.seguidas} semanas seguidas` : '', queHaMejorado(ult.cambios, data.criterios)].filter(Boolean).join(' · ') || 'La nota de cada reto, sobre 12. Con 7 o más, logrado.'}
          </p>
          <div className="mt-5 flex items-end gap-2 overflow-x-auto pb-1 sin-barra">
            {data.progreso.slice(-10).map((p) => (
              <Link key={p.semana_id} href={`/reto/${p.semana_id}`} className="flex w-12 shrink-0 flex-col items-center gap-1.5" title={p.titulo} aria-label={`${p.titulo}: ${p.puntos.total} de 12`}>
                <span className="text-[14px] font-semibold tabular-nums text-[#0B1020]">{p.puntos.total}</span>
                <span className="flex h-[96px] w-7 items-end overflow-hidden rounded-lg bg-[#EEF1F7]"><span className="w-full rounded-lg bg-[#0b2da0]" style={{ height: `${((p.puntos.total || 0) / 12) * 100}%` }} /></span>
                <span className="whitespace-nowrap text-[12px] text-[#3D4560]">{semanaCorta(p.lunes).split(' – ')[0].replace(/ .*/, '')}/{Number(p.lunes.slice(5, 7))}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {data.anteriores.length ? (
        <section className="mt-8">
          <h2 className="text-[18px] font-semibold text-[#0B1020]" style={TITULO}>Tus otros retos</h2>
          <ul className="mt-2 divide-y divide-[#EDF0F6]">
            {data.anteriores.map((x) => (
              <li key={x.semana_id}>
                <Link href={`/reto/${x.semana_id}`} className="group flex items-center gap-3 py-3.5">
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-medium text-[#0B1020] group-hover:text-[#0b2da0]">{x.titulo}</span>
                    <span className="block text-[14px] text-[#3D4560]">{semanaCorta(x.lunes)} · {x.nivel === 'completa' ? 'Completa' : 'Fácil'}</span>
                  </span>
                  <span className={`shrink-0 text-[14.5px] font-semibold ${x.sin_ver ? 'text-[#0b2da0]' : 'text-[#0B1020]'}`}>
                    {x.sin_ver ? 'Te ha contestado' : x.puntos.total != null ? `${x.puntos.total} de 12` : <span className="inline-flex items-center gap-1 font-medium text-[#3D4560]"><Check size={15} weight="bold" className="text-[#16A34A]" /> Entregado</span>}
                  </span>
                  <ArrowRight size={17} className="shrink-0 text-[#8A93A3]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
