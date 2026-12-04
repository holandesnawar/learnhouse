'use client'
/**
 * La página de una clase en directo, por pestañas: Esta semana · Clases
 * anteriores · Preguntas (04/12/2026; usuario: "lo de dividir en páginas de
 * esta semana o clases anteriores está guay", con la página de siempre).
 * «Clases anteriores» de la franja de arriba abre su pestaña.
 */
import React, { useEffect, useState } from 'react'
import SemanasClase from './SemanasClase'
import CourseFAQ from '@components/Pages/Activity/CourseFAQ'
import { textosDeClase } from '@/lib/nawar/palabraClase'

type Vista = 'semana' | 'anteriores' | 'preguntas'

export default function PestanasClase({
  course,
  courseuuid,
  orgslug,
  grabadas,
  conSala,
}: {
  course: any
  courseuuid: string
  orgslug: string
  grabadas: boolean
  conSala: boolean
}) {
  const [vista, setVista] = useState<Vista>('semana')
  const t = textosDeClase(course?.name)
  useEffect(() => {
    const abrir = () => setVista('anteriores')
    window.addEventListener('nawar:clases-anteriores', abrir)
    if (window.location.hash === '#sesiones-grabadas') abrir()
    return () => window.removeEventListener('nawar:clases-anteriores', abrir)
  }, [])
  const pestanas: { id: Vista; texto: string }[] = [
    { id: 'semana', texto: 'Esta semana' },
    ...(grabadas ? [{ id: 'anteriores' as Vista, texto: t('Clases anteriores') }] : []),
    { id: 'preguntas', texto: 'Preguntas' },
  ]
  return (
    <div id="sesiones-grabadas" className="scroll-mt-24 pt-2">
      <div className="flex items-center gap-6 overflow-x-auto border-b border-[#E6E8EE] sin-barra" role="tablist">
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
      {vista === 'preguntas' ? (
        <div className="mt-6">
          <CourseFAQ courseUuid={course.course_uuid} enDirecto conSala={conSala} conGrabadas={grabadas} nombreCurso={course.name} />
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
  )
}
