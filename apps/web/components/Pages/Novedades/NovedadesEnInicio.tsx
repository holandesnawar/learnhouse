'use client'
/**
 * «Novedades» en el Inicio (04/12/2026, EN PRUEBAS): una tarjeta pequeña en la
 * columna derecha con las tres últimas; un punto en las que aún no has leído.
 * Al tocar una se abre como un post. Sin novedades que ver, no sale nada.
 *
 * `franja`: una línea para el Inicio del equipo (la sala de profes), solo si
 * hay alguna sin leer.
 *
 * `destacada` (06/12/2026, usuario: "no me gusta del todo este bloque… ¿con
 * miniatura?"): en la columna principal, la última novedad SIN LEER de los
 * últimos 30 días, con su portada. Sin portada, sin imagen (07/12/2026:
 * nada de portadas inventadas, la foto solo si es de verdad). Al abrirla o pulsar «Ahora no» se da por
 * leída y desaparece; las demás siguen en la campana y en /novedades.
 *
 * `enlace` (09/12/2026, usuario: "en la pantalla de inicio, encima de donde
 * sale Empieza aquí, con hacer clic que te lleve a la última novedad"): una
 * tarjeta pequeña en la columna derecha, siempre que haya alguna publicada,
 * con el título de la última; al tocarla abre ESA novedad. Si está sin leer,
 * lo dice con un punto azul.
 */
import React from 'react'
import Link from 'next/link'
import { getUriWithOrg } from '@services/config/config'
import { useNovedades, pedir } from '@services/novedades/novedades'
import { srcDeImagen } from '@components/Pages/Produccion/MediaNode'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { mutate as mutar } from 'swr'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import { Sparkle, ArrowRight, X } from '@phosphor-icons/react'
import { useEsApp } from '@/lib/nawar/app'

export default function NovedadesEnInicio({ orgslug, franja = false, destacada = false, enlace = false }: { orgslug: string; franja?: boolean; destacada?: boolean; enlace?: boolean }) {
  const { lista } = useNovedades()
  const session = useLHSession() as any
  const org = useOrg() as any
  const enApp = useEsApp()
  const pub = (lista?.novedades || []).filter((n) => n.publicada_at)
  if (!pub.length) return null
  const ruta = (p: string) => getUriWithOrg(orgslug, p)

  if (enlace) {
    const n = pub[0]
    // En la app (una sola columna) la novedad sin leer ya sale arriba en su
    // tarjeta: no se repite aquí (19/12/2026, «sale dos veces»).
    if (enApp && !n.leida && Date.now() - new Date(n.publicada_at).getTime() < 30 * 86400_000) return null
    return (
      <Link
        href={ruta(`/novedades/${n.id}`)}
        className="group block rounded-2xl border border-[#E4E8F2] bg-white px-4 py-3.5 hover:border-[#C9D4EC]"
      >
        <span className="flex items-center gap-1.5 text-[14.5px] font-semibold text-[#0B1033]">
          <Sparkle size={15} weight="fill" className="text-[#0b2da0]" />
          Novedades
          {!n.leida ? <span className="ml-1 h-2 w-2 rounded-full bg-[#0b2da0]" aria-label="Sin leer" /> : null}
          <ArrowRight size={14} className="ml-auto text-[#8A93A3] group-hover:text-[#0b2da0]" />
        </span>
        <span className="mt-0.5 block truncate text-[13px] text-[#6B7393] group-hover:text-[#0b2da0]">{n.titulo}</span>
      </Link>
    )
  }

  if (destacada) {
    const hace30 = Date.now() - 30 * 86400_000
    const n = pub.find((x) => !x.leida && new Date(x.publicada_at).getTime() >= hace30)
    if (!n) return null
    const token: string = session?.data?.tokens?.access_token || ''
    const ahoraNo = async () => {
      if (!token || !org?.id) return
      await pedir(`/org/${org.id}/una/${n.id}`, 'GET', null, token)
      mutar(['novedades', org.id])
    }
    const foto = n.portada ? srcDeImagen(n.portada) : ''
    // En la app, una tarjeta corta que se toca entera, con su X (19/12/2026:
    // el bloque grande con «Leer», «Ahora no» y «Todas» parecía una web).
    if (enApp) {
      return (
        <div className="relative">
          <Link href={ruta(`/novedades/${n.id}`)} className="flex items-center gap-3 rounded-2xl border border-[#E4E8F2] bg-white p-3 pr-11 active:bg-[#F7F8FB]">
            {foto ? (
              <img src={foto} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
            ) : (
              <Sparkle size={26} weight="fill" className="ml-1 shrink-0 text-[#0b2da0]" />
            )}
            <span className="min-w-0 flex-1">
              <span className="block text-[12.5px] font-semibold text-[#0b2da0]">Novedad · <span className="font-normal text-[#6B7393]">{haceCuanto(n.publicada_at)}</span></span>
              <span className="mt-0.5 block text-[15px] font-semibold leading-snug text-[#0B1033] line-clamp-2">{n.titulo}</span>
            </span>
          </Link>
          <button type="button" onClick={ahoraNo} aria-label="Quitar" className="absolute right-1.5 top-1.5 p-2 text-[#9AA1B2]">
            <X size={16} weight="bold" />
          </button>
        </div>
      )
    }
    return (
      <section className="overflow-hidden rounded-2xl border border-[#E4E8F2] bg-white sm:flex">
        {foto ? (
          <Link href={ruta(`/novedades/${n.id}`)} className="relative block aspect-[16/9] sm:aspect-auto sm:w-[300px] sm:shrink-0 overflow-hidden">
            <img src={foto} alt="" className="absolute inset-0 h-full w-full object-cover" />
          </Link>
        ) : null}
        <div className="flex min-w-0 flex-1 flex-col p-5">
          <p className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#0b2da0]">
            <Sparkle size={14} weight="fill" /> Novedad en la escuela · <span className="font-normal text-[#6B7393]">{haceCuanto(n.publicada_at)}</span>
          </p>
          <Link href={ruta(`/novedades/${n.id}`)} className="mt-1.5 block text-[18px] font-bold leading-snug text-[#0B1033] hover:text-[#0b2da0]">
            {n.titulo}
          </Link>
          {n.resumen ? <p className="mt-1.5 line-clamp-3 text-[14px] leading-relaxed text-[#4B5370]">{n.resumen}</p> : null}
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
            <Link href={ruta(`/novedades/${n.id}`)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0b2da0] px-4 text-[13.5px] font-semibold text-white hover:bg-[#0a2690]">
              Leer <ArrowRight size={15} />
            </Link>
            <button onClick={ahoraNo} className="inline-flex h-9 items-center rounded-full px-3 text-[13.5px] font-medium text-[#6B7393] hover:text-[#0B1033]">
              Ahora no
            </button>
            <span className="flex-1" />
            <Link href={ruta('/novedades')} className="text-[13px] font-medium text-[#6B7393] hover:text-[#0b2da0]">
              Todas las novedades
            </Link>
          </div>
        </div>
      </section>
    )
  }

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
            <Link href={ruta(`/novedades/${n.id}`)} className="flex items-start gap-2.5 rounded-xl px-2 py-2">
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
