'use client'
/**
 * La página de una clase en directo, rehecha al estilo Circle (04/12/2026,
 * EN PRUEBAS: solo quien ve «lo nuevo»; usuario: «las páginas de las clases en
 * directo son las que menos me gustan»). Lo de siempre, ordenado:
 *
 *  - Arriba, el nombre de la clase con lo que es (clase semanal, masterclass,
 *    conversación) y la etiqueta del grupo para el equipo.
 *  - Una cabecera en una sola tarjeta: la portada (vídeo o foto) a la
 *    izquierda y, a la derecha, la próxima clase con el botón de entrar.
 *  - Pestañas: Esta semana · Clases anteriores · Preguntas. Antes era todo
 *    seguido en una página muy larga.
 *
 * Por dentro usa las mismas piezas (WeeklyClassBanner, SemanasClase,
 * CourseFAQ, SalaEnDirecto): nada cambia en lo que se guarda.
 */
import React, { useEffect, useState } from 'react'
import { useOrg } from '@components/Contexts/OrgContext'
import useAdminStatus from '@components/Hooks/useAdminStatus'
import { getCourseBannerMediaDirectory, getCourseThumbnailMediaDirectory } from '@services/media/media'
import { ajustesDirecto, uuidDeCurso } from '@/lib/nawar/cursos'
import { tipoDeClase } from '@/lib/nawar/visitaGuiada'
import { textosDeClase } from '@/lib/nawar/palabraClase'
import WeeklyClassBanner from './WeeklyClassBanner'
import SalaEnDirecto from './SalaEnDirecto'
import VideoPortada from './VideoPortada'
import SemanasClase from './SemanasClase'
import EtiquetaCurso from './EtiquetaCurso'
import CourseFAQ from '@components/Pages/Activity/CourseFAQ'
import { ChevronDown, Presentation, MessagesSquare, Radio, Settings2 } from 'lucide-react'

const POPPINS = { fontFamily: 'var(--font-poppins), system-ui, sans-serif' }

type Vista = 'semana' | 'anteriores' | 'preguntas'

const QUE_ES: Record<string, { texto: string; icono: React.ReactNode }> = {
  semanal: { texto: 'Clase en directo cada semana', icono: <Radio size={15} /> },
  masterclass: { texto: 'Masterclass en directo', icono: <Presentation size={15} /> },
  conversacion: { texto: 'Conversación en grupo', icono: <MessagesSquare size={15} /> },
}

export default function ClaseEnDirecto({
  course,
  courseuuid,
  orgslug,
  grabadas,
}: {
  course: any
  courseuuid: string
  orgslug: string
  grabadas: boolean
}) {
  const org = useOrg() as any
  const { isStaff: esDelEquipo } = useAdminStatus() as any
  const [vista, setVista] = useState<Vista>('semana')
  // Plegados de serie; se recuerda en el navegador (leído tras montar, para
  // no pintar distinto en el servidor y en el navegador).
  const [ajustesAbiertos, setAbiertos] = useState(false)
  useEffect(() => {
    try {
      if (localStorage.getItem('nawar.clase.ajustes') === '1') setAbiertos(true)
    } catch {}
  }, [])
  const setAjustesAbiertos = (f: (v: boolean) => boolean) =>
    setAbiertos((v) => {
      const n = f(v)
      try {
        localStorage.setItem('nawar.clase.ajustes', n ? '1' : '0')
      } catch {}
      return n
    })
  const t = textosDeClase(course?.name)
  const uuid = uuidDeCurso(course)
  const ajustes = ajustesDirecto(org?.config?.config, course.course_uuid)

  // «Clases anteriores» de la tarjeta de arriba abre su pestaña.
  useEffect(() => {
    const abrir = () => setVista('anteriores')
    window.addEventListener('nawar:clases-anteriores', abrir)
    if (typeof window !== 'undefined' && window.location.hash === '#sesiones-grabadas') abrir()
    return () => window.removeEventListener('nawar:clases-anteriores', abrir)
  }, [])

  const videoPortada = course.thumbnail_video ? getCourseThumbnailMediaDirectory(org?.org_uuid, course?.course_uuid, course?.thumbnail_video) : ''
  const conVideo = course.thumbnail_type !== 'image' && !!videoPortada
  const foto = course.extra_metadata?.banner_image
    ? getCourseBannerMediaDirectory(org?.org_uuid, course.course_uuid, course.extra_metadata.banner_image)
    : course.thumbnail_image
      ? getCourseThumbnailMediaDirectory(org?.org_uuid, course.course_uuid, course.thumbnail_image)
      : ''
  const [sinFoto, setSinFoto] = useState(false)
  const conPortada = conVideo || (!!foto && !sinFoto)
  const que = QUE_ES[tipoDeClase(String(course?.name || ''))] || QUE_ES.semanal

  const pestanas: { id: Vista; texto: string }[] = [
    { id: 'semana', texto: 'Esta semana' },
    ...(grabadas ? [{ id: 'anteriores' as Vista, texto: t('Clases anteriores') }] : []),
    { id: 'preguntas', texto: 'Preguntas' },
  ]

  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* El nombre y lo que es */}
      <div className="mb-5">
        <p className="flex items-center gap-1.5 text-[13px] font-medium text-[#6B7280]">
          <span className="text-[#0b2da0]">{que.icono}</span> {que.texto}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2.5">
          <h1 className="text-[26px] font-bold tracking-tight text-[#0B1020] sm:text-[32px]" style={POPPINS}>
            {course.name}
          </h1>
          {esDelEquipo ? <EtiquetaCurso texto={ajustes.etiqueta} /> : null}
        </div>
      </div>

      {/* La cabecera: portada y próxima clase en una tarjeta */}
      <section
        className={`overflow-hidden rounded-2xl border border-[#EAECF2] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] ${
          conPortada ? 'lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,1fr)]' : ''
        }`}
      >
        {conPortada ? (
          <div className="flex items-center bg-[#0B1033]">
            {conVideo ? (
              <VideoPortada src={videoPortada} poster={foto || undefined} sinMarco />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={foto} alt="" fetchPriority="high" className="block h-auto w-full" onError={() => setSinFoto(true)} />
            )}
          </div>
        ) : null}
        <div className="flex flex-col justify-center px-5 py-6 sm:px-7 lg:py-7">
          <WeeklyClassBanner courseUuid={uuid} grabadas={grabadas} nombreCurso={course.name} enTarjeta={conPortada} />
        </div>
      </section>

      {/* Los ajustes de la sala (solo el equipo), plegados: no son lo
          primero que hay que ver. */}
      {esDelEquipo ? (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setAjustesAbiertos((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#6B7280] transition-colors duration-100 hover:text-[#0B1020]"
          >
            <Settings2 size={15} /> Ajustes de la sala (solo el equipo)
            <ChevronDown size={15} className={`transition-transform ${ajustesAbiertos ? 'rotate-180' : ''}`} />
          </button>
          {ajustesAbiertos ? (
            <div className="mt-3">
              <SalaEnDirecto courseUuid={uuid} soloAjustes />
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Las pestañas */}
      <div className="mt-6 flex items-center gap-6 overflow-x-auto border-b border-[#E6E8EE] sin-barra" role="tablist">
        {pestanas.map((p) => {
          const on = p.id === vista
          return (
            <button
              key={p.id}
              role="tab"
              aria-selected={on}
              onClick={() => setVista(p.id)}
              className={`relative shrink-0 py-3 text-[15px] transition-colors duration-100 ${
                on ? 'font-semibold text-[#0B1020]' : 'font-medium text-[#6B7280] hover:text-[#0B1020]'
              }`}
            >
              {p.texto}
              {on ? <span className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-[#0B1020]" /> : null}
            </button>
          )
        })}
      </div>

      <div className="pb-12">
        {vista === 'preguntas' ? (
          <div className="mt-6">
            <CourseFAQ courseUuid={course.course_uuid} enDirecto conSala={ajustes.activo} conGrabadas={grabadas} nombreCurso={course.name} />
          </div>
        ) : (
          <SemanasClase
            courseUuid={course.course_uuid}
            courseuuid={courseuuid}
            orgslug={orgslug}
            curso={course}
            conGrabadas={grabadas}
            vista={vista === 'anteriores' ? 'anteriores' : 'semana'}
          />
        )}
      </div>
    </div>
  )
}
