'use client'
/**
 * «Novedades» en el Inicio (04/12/2026, EN PRUEBAS): una tarjeta pequeña en la
 * columna derecha con las tres últimas; un punto en las que aún no has leído.
 * Al tocar una se abre como un post. Sin novedades que ver, no sale nada.
 *
 * `franja`: una línea para el Inicio del equipo (la sala de profes), solo si
 * hay alguna sin leer.
 */
import React from 'react'
import Link from 'next/link'
import { getUriWithOrg } from '@services/config/config'
import { useNovedades } from '@services/novedades/novedades'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import { Sparkle, ArrowRight } from '@phosphor-icons/react'

export default function NovedadesEnInicio({ orgslug, franja = false }: { orgslug: string; franja?: boolean }) {
  const { lista } = useNovedades()
  const pub = (lista?.novedades || []).filter((n) => n.publicada_at)
  if (!pub.length) return null
  const ruta = (p: string) => getUriWithOrg(orgslug, p)

  if (franja) {
    const sin = pub.filter((n) => !n.leida)
    if (!sin.length) return null
    const n = sin[0]
    return (
      <div className="mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-8 pt-5">
        <Link href={ruta(`/novedades/${n.id}`)} className="flex items-center gap-3 rounded-2xl border border-[#EAECF2] bg-white px-4 py-3 hover:bg-[#FAFBFD]">
          <Sparkle size={20} weight="fill" className="text-[#0b2da0] shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-[12.5px] font-semibold text-[#0b2da0]">Novedad{sin.length > 1 ? ` · ${sin.length} sin leer` : ''}</span>
            <span className="block truncate text-[14px] font-medium text-[#0B1020]">{n.titulo}</span>
          </span>
          <ArrowRight size={16} className="text-[#6B7280] shrink-0" />
        </Link>
      </div>
    )
  }

  return (
    <section className="rounded-2xl border border-[#E4E8F2] bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[#0B1033]">
          <Sparkle size={16} weight="fill" className="text-[#0b2da0]" /> Novedades
        </p>
        <Link href={ruta('/novedades')} className="text-[12.5px] font-semibold text-[#0b2da0] hover:underline">
          Ver todas
        </Link>
      </div>
      <ul className="mt-2 -mx-2">
        {pub.slice(0, 3).map((n) => (
          <li key={n.id}>
            <Link href={ruta(`/novedades/${n.id}`)} className="flex items-start gap-2.5 rounded-xl px-2 py-2 hover:bg-[#F7F8FB]">
              <span className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${n.leida ? 'bg-transparent' : 'bg-[#0b2da0]'}`} />
              <span className="min-w-0 flex-1">
                <span className={`block text-[13.5px] leading-snug line-clamp-2 ${n.leida ? 'text-[#2B3040]' : 'font-semibold text-[#0B1020]'}`}>{n.titulo}</span>
                <span className="block text-[12px] text-[#9AA1B2]">{haceCuanto(n.publicada_at)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
