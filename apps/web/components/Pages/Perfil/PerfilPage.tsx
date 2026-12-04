'use client'
/**
 * Mi perfil (04/12/2026, EN PRUEBAS, estilo Circle): quién soy en la escuela,
 * mi actividad (publicaciones, comentarios y puntos, mezclados por fecha), mis
 * publicaciones, mis comentarios y, al lado, mi nivel. Mismo lenguaje que la
 * clasificación (tarjetas blancas finas, sin colores de feria).
 */
import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import useSWR from 'swr'
import { useLHSession } from '@components/Contexts/LHSessionContext'
import { useOrg } from '@components/Contexts/OrgContext'
import { getUriWithOrg } from '@services/config/config'
import { mediaSrc } from '@services/messages/direct'
import { pedir, useLoNuevoEstado, type Perfil } from '@services/novedades/novedades'
import { haceCuanto } from '@/lib/nawar/haceCuanto'
import AvatarPersona from '@components/Objects/Persona/AvatarPersona'
import InsigniaNivel from '@components/Pages/Puntos/InsigniaNivel'
import { usePuntos } from '@components/Pages/Puntos/TusPuntos'
import { CAJA, POPPINS, TuNivel } from '@components/Pages/Puntos/Logros'
import { CalendarBlank, Clock, PencilSimple, ChatCircle, Article, BookOpen, Star, Trophy, Fire } from '@phosphor-icons/react'

type Pestana = 'actividad' | 'publicaciones' | 'comentarios'

function fechaLarga(iso: string): string {
  if (!iso) return ''
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T12:00:00` : iso.replace(' ', 'T'))
  if (isNaN(d.getTime())) return ''
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
}

function ultimaVez(dia: string): string {
  if (!dia) return ''
  const hoy = new Date()
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  if (dia === iso(hoy)) return 'hoy'
  const ayer = new Date(hoy)
  ayer.setDate(hoy.getDate() - 1)
  if (dia === iso(ayer)) return 'ayer'
  return `el ${fechaLarga(dia)}`
}

export default function PerfilPage() {
  const session = useLHSession() as any
  const org = useOrg() as any
  const token = session?.data?.tokens?.access_token as string | undefined
  const estado = useLoNuevoEstado()
  const puntos = usePuntos()
  const [pestana, setPestana] = useState<Pestana>('actividad')
  const { data, error } = useSWR(org?.id && token && estado?.ve ? ['perfil', org.id] : null, async () => {
    const r = await pedir<Perfil>(`/org/${org.id}/perfil`, 'GET', null, token!)
    if (!r.ok || !r.datos) throw new Error(r.error)
    return r.datos
  })
  const ruta = (p: string) => getUriWithOrg(org?.slug || '', p)

  const actividad = useMemo(() => {
    if (!data) return []
    const xs: { cuando: string; icono: React.ReactNode; texto: React.ReactNode; sub?: string; href?: string; puntos?: number }[] = []
    for (const p of data.publicaciones) {
      xs.push({ cuando: p.fecha, icono: <Article size={18} />, texto: <>Publicó <b className="font-semibold">{p.titulo || 'una publicación'}</b> en {p.canal}</>, sub: p.extracto, href: p.url })
    }
    for (const c of data.comentarios) {
      xs.push({ cuando: c.fecha, icono: <ChatCircle size={18} />, texto: <>Comentó en <b className="font-semibold">{c.en || 'una publicación'}</b></>, sub: c.texto, href: c.url })
    }
    for (const e of puntos?.historial || []) {
      xs.push({ cuando: e.cuando, icono: <Star size={18} />, texto: e.texto, puntos: e.puntos })
    }
    return xs.sort((a, b) => (b.cuando || '').localeCompare(a.cuando || '')).slice(0, 40)
  }, [data, puntos])

  if (estado && !estado.ve) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-[17px] font-semibold text-[#0B1033]">Esta página aún no está abierta</p>
        <Link href={ruta('/account/profile')} className="mt-5 inline-flex h-10 items-center rounded-lg bg-[#0b2da0] px-4 text-[14px] font-semibold text-white">
          Ir a mi cuenta
        </Link>
      </div>
    )
  }
  if (error) {
    return <p className="mx-auto max-w-md px-4 py-16 text-center text-[14px] text-[#6B7280]">No se ha podido cargar tu perfil. Recarga la página.</p>
  }
  if (!data) {
    return (
      <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-[220px] animate-pulse rounded-2xl bg-white" />
        <div className="h-[360px] animate-pulse rounded-2xl bg-white" />
      </div>
    )
  }

  const cifras = [
    { n: data.cuantos.publicaciones, t: data.cuantos.publicaciones === 1 ? 'Publicación' : 'Publicaciones', i: <Article size={18} /> },
    { n: data.cuantos.comentarios, t: data.cuantos.comentarios === 1 ? 'Comentario' : 'Comentarios', i: <ChatCircle size={18} /> },
    { n: data.cuantos.clases, t: data.cuantos.clases === 1 ? 'Clase terminada' : 'Clases terminadas', i: <BookOpen size={18} /> },
    { n: data.racha, t: data.racha === 1 ? 'Día seguido' : 'Días seguidos', i: <Fire size={18} /> },
  ]

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <section className={`${CAJA} overflow-hidden`}>
        <div className="h-24 sm:h-28 bg-[#0b2da0]" style={{ backgroundImage: 'radial-gradient(circle at 85% 0%, rgba(77,163,255,0.55), transparent 55%), radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px)', backgroundSize: 'auto, 22px 22px' }} />
        <div className="px-5 sm:px-7 pb-6">
          <div className="-mt-12 sm:-mt-14 flex items-end justify-between gap-3">
            <span className="relative shrink-0 rounded-full ring-4 ring-white bg-white">
              <AvatarPersona nombre={data.nombre} src={data.avatar ? mediaSrc(data.avatar) : ''} size={104} />
              {puntos ? (
                <span className="absolute -bottom-1 -right-1">
                  <InsigniaNivel nivel={puntos.nivel.numero} size={34} borde />
                </span>
              ) : null}
            </span>
            <Link href={ruta('/account/profile')} className="mb-1 inline-flex h-9 items-center gap-2 rounded-full border border-[#E2E5EC] bg-white px-4 text-[13.5px] font-medium text-[#1F2433] hover:bg-[#F7F8FB]">
              <PencilSimple size={16} /> Editar perfil
            </Link>
          </div>
          <div className="mt-3 min-w-0">
            <h1 className="truncate text-[24px] sm:text-[28px] font-bold text-[#0B1020]" style={POPPINS}>{data.nombre}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#6B7280]">
              {data.ultima_visita ? (
                <span className="inline-flex items-center gap-1.5"><Clock size={15} /> Última vez {ultimaVez(data.ultima_visita)}</span>
              ) : null}
              {data.desde ? (
                <span className="inline-flex items-center gap-1.5"><CalendarBlank size={15} /> En la escuela desde el {fechaLarga(data.desde)}</span>
              ) : null}
            </p>
          </div>
          {data.bio ? <p className="mt-4 max-w-2xl text-[14.5px] leading-relaxed text-[#2B3040]">{data.bio}</p> : null}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 divide-[#EEF0F4] border border-[#EEF0F4] rounded-xl sm:divide-x">
            {cifras.map((c) => (
              <div key={c.t} className="px-4 py-3">
                <p className="flex items-center gap-1.5 text-[12.5px] text-[#6B7280]">{c.i} {c.t}</p>
                <p className="mt-0.5 text-[22px] font-semibold tabular-nums text-[#0B1020]">{c.n}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className={`${CAJA} min-w-0`}>
          <div className="flex items-center gap-2 px-5 pt-4 overflow-x-auto sin-barra">
            {(
              [
                ['actividad', 'Actividad'],
                ['publicaciones', `Publicaciones ${data.cuantos.publicaciones}`],
                ['comentarios', `Comentarios ${data.cuantos.comentarios}`],
              ] as [Pestana, string][]
            ).map(([id, t]) => (
              <button
                key={id}
                onClick={() => setPestana(id)}
                className={`h-9 shrink-0 whitespace-nowrap rounded-full px-3.5 sm:px-4 text-[13px] sm:text-[13.5px] transition-colors ${pestana === id ? 'border border-[#0B1020] font-semibold text-[#0B1020]' : 'border border-[#E2E5EC] text-[#4B5565] hover:bg-[#F7F8FB]'}`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="p-2 sm:p-3">
            {pestana === 'actividad' ? (
              actividad.length ? (
                <ul>
                  {actividad.map((a, i) => {
                    const dentro = (
                      <>
                        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#EAECF2] text-[#4B5565]">{a.icono}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] text-[#1F2433]">{a.texto}</span>
                          {a.sub ? <span className="block truncate text-[13px] text-[#6B7280]">{a.sub}</span> : null}
                          <span className="block text-[12px] text-[#9AA1B2]">{haceCuanto(a.cuando)}</span>
                        </span>
                        {a.puntos ? <span className="shrink-0 text-[13px] font-semibold tabular-nums text-[#15803D]">+{a.puntos}</span> : null}
                      </>
                    )
                    return (
                      <li key={i}>
                        {a.href ? (
                          <Link href={ruta(a.href)} className="flex items-start gap-3 rounded-xl px-3 py-3 hover:bg-[#F7F8FB]">{dentro}</Link>
                        ) : (
                          <div className="flex items-start gap-3 px-3 py-3">{dentro}</div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <Vacio texto="Aún no hay actividad. Publica algo en la comunidad o termina una clase y saldrá aquí." />
              )
            ) : pestana === 'publicaciones' ? (
              data.publicaciones.length ? (
                <ul>
                  {data.publicaciones.map((p) => (
                    <li key={p.uuid}>
                      <Link href={ruta(p.url)} className="block rounded-xl px-3 py-3 hover:bg-[#F7F8FB]">
                        <span className="block text-[12.5px] text-[#6B7280]">{p.canal} · {haceCuanto(p.fecha)}</span>
                        <span className="block text-[15px] font-semibold text-[#0B1020]">{p.titulo || 'Sin título'}</span>
                        {p.extracto ? <span className="block text-[13.5px] text-[#4B5565] line-clamp-2">{p.extracto}</span> : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Vacio texto="Todavía no has publicado nada. Tus publicaciones de la comunidad saldrán aquí." />
              )
            ) : data.comentarios.length ? (
              <ul>
                {data.comentarios.map((c) => (
                  <li key={c.uuid}>
                    <Link href={ruta(c.url)} className="block rounded-xl px-3 py-3 hover:bg-[#F7F8FB]">
                      <span className="block text-[12.5px] text-[#6B7280]">En «{c.en}» · {haceCuanto(c.fecha)}</span>
                      <span className="block text-[14px] text-[#1F2433] line-clamp-2">{c.texto}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <Vacio texto="Todavía no has comentado nada." />
            )}
          </div>
        </section>

        <div className="space-y-6">
          {puntos ? (
            <>
              <TuNivel p={puntos} />
              <Link href={ruta('/logros')} className={`${CAJA} flex items-center gap-3 p-4 hover:bg-[#FAFBFD]`}>
                <Trophy size={22} className="text-[#0b2da0]" />
                <span className="flex-1">
                  <span className="block text-[14px] font-semibold text-[#0B1020]">{puntos.puntos_mes} puntos en {puntos.mes_nombre}</span>
                  <span className="block text-[13px] text-[#6B7280]">Ver la clasificación</span>
                </span>
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </div>
  )
}

function Vacio({ texto }: { texto: string }) {
  return <p className="px-4 py-12 text-center text-[14px] text-[#6B7280]">{texto}</p>
}
